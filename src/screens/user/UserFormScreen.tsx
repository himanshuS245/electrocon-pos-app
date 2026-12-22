import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { View, StyleSheet, Image, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator, Keyboard } from 'react-native';
import { TextInput, HelperText, Checkbox, Surface } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import * as ImagePicker from 'expo-image-picker';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import { currentScreenLangData, AppDispatch, setGlobalLoading, userTheme } from '@store';
import { useSelector, useDispatch } from 'react-redux';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFormik } from 'formik';
import Toast from 'react-native-toast-message';

import { getClientUser, createClientUser, updateClientUser, selectSingleUser, uploadUserProfileLogo } from './userSlice';
import userService from './userService';
import RoleEditModal from '../role/components/RoleEditModal';
import { theme as globalTheme } from '@theme';
import { createValidationSchema } from '@/src/constants/validations';
import { CommonStyles as styles } from '@/src/styles/common-styles';
import PageContainer from '@components/PageContainer';
import Breadcrumb from '@components/Breadcrumb';
import ROUTES from '@constants/route-constants';
import AppSwitch from '@components/AppSwitch';

const initialAddress = {
  street: '',
  street_line2: '',
  city: '',
  pincode: '',
  state: '',
};

const UserFormScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const isEdit = !!id;

  const t = useSelector(currentScreenLangData('users')) || {};
  const c = useSelector(currentScreenLangData('common')) || {};
  const selectedTheme = useSelector(userTheme);
  const singleUser = useSelector(selectSingleUser);

  const [secureText, setSecureText] = useState(true);
  const passwordInputRef = useRef<any>(null);

  const handleToggleSecureText = () => {
    setSecureText((prev) => !prev);
    Keyboard.dismiss();
  };

  const [roleModalVisible, setRoleModalVisible] = useState(false);
  const [storeModalVisible, setStoreModalVisible] = useState(false);
  const [companiesWithStores, setCompaniesWithStores] = useState<any[]>([]);
  const [selectedImage, setSelectedImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [roles, setRoles] = useState<any[]>([]);
  const [permissionTemplates, setPermissionTemplates] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [isSubmitLoading, setIsSubmitLoading] = useState(false);
  const [selectedStores, setSelectedStores] = useState<string[]>([]);

  const loadMeta = useCallback(async () => {
    try {
      const [rolesResponse, permissionTemplateResponse, storesResponse] = await Promise.all([
        userService.getRoles(),
        userService.getPermissionTemplates(),
        userService.getStores(),
      ]);

      setRoles(rolesResponse?.data || rolesResponse || []);
      setPermissionTemplates(permissionTemplateResponse?.data || permissionTemplateResponse || []);
      setStores(storesResponse?.data || storesResponse || []);
    } catch (error) {
      console.error('Error loading user metadata:', error);
    }
  }, []);

  useEffect(() => {
    loadMeta();
    if (isEdit && id) {
      dispatch(setGlobalLoading(true));
      dispatch(getClientUser(id as string)).finally(() => {
        dispatch(setGlobalLoading(false));
      });
    }
  }, [isEdit, id, dispatch, loadMeta]);

  const getLogoUrl = (logoPath: string) => {
    if (logoPath.startsWith('http')) return logoPath;
    const baseURL = process.env.EXPO_PUBLIC_MINIO_BUCKET_PATH || '';
    return `${baseURL.replace(/\/$/, '')}/${logoPath.replace(/^\//, '')}`;
  };

  const logoPreviewUri = useMemo(() => {
    if (selectedImage?.uri) return selectedImage.uri;
    if (isEdit && singleUser?.user_logo_path) return getLogoUrl(singleUser.user_logo_path);
    return null;
  }, [selectedImage, singleUser, isEdit]);

  const validationFields = [
    'first_name', 'last_name', 'email', 'role_id', 'user_name', 'phone_no', 'branches', 'permission_template_id', 'quick_pin'
  ];
  if (!isEdit) validationFields.push('password');
  const validationSchema = createValidationSchema(validationFields);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      first_name: isEdit ? (singleUser?.first_name || '') : '',
      last_name: isEdit ? (singleUser?.last_name || '') : '',
      user_name: isEdit ? (singleUser?.user_name || '') : '',
      email: isEdit ? (singleUser?.email || '') : '',
      phone_no: isEdit ? (singleUser?.phone_no || '') : '',
      quick_pin: isEdit ? (singleUser?.quick_pin || '') : '',
      password: '',
      is_salesperson: isEdit ? Boolean(singleUser?.is_salesperson) : false,

      // Remove default first selection
      role_id: isEdit && singleUser?.role_id
        ? String(singleUser.role_id)
        : '',

      permission_template_id: isEdit && singleUser?.permission_template_id
        ? String(singleUser.permission_template_id)
        : '',

      branches: isEdit && singleUser?.branches
        ? (Array.isArray(singleUser.branches)
          ? singleUser.branches.map(String)
          : JSON.parse(singleUser.branches).map(String))
        : [],
    },
    validationSchema,
    onSubmit: async (values) => {
      let finalValues: any = { ...values, branches: values.branches.map(String) };
      if (!finalValues.quick_pin || finalValues.quick_pin.trim() === '') {
        finalValues.quick_pin = null;
      }
      if (isEdit) delete finalValues.password;

      setIsSubmitLoading(true);
      dispatch(setGlobalLoading(true));
      try {
        let res;
        if (isEdit && id) {
          res = await dispatch(updateClientUser({ id: id as string, data: finalValues }));
        } else {
          res = await dispatch(createClientUser(finalValues));
        }

        if (updateClientUser.fulfilled.match(res) || createClientUser.fulfilled.match(res)) {
          const targetUserId = isEdit ? id : res.payload?.data?.user_id || res.payload?.user_id;

          if (selectedImage && targetUserId) {
            const formData = new FormData();
            const uri = selectedImage.uri;
            const uriParts = uri.split('.');
            const fileType = uriParts[uriParts.length - 1];

            formData.append('user_id', String(targetUserId));
            formData.append('logo', {
              uri: uri,
              name: selectedImage.fileName || `photo.${fileType}`,
              type: selectedImage.mimeType || `image/${fileType === 'png' ? 'png' : 'jpeg'}`,
            } as any);

            const logoAction = await dispatch(uploadUserProfileLogo(formData));
            if (uploadUserProfileLogo.rejected.match(logoAction)) {
              const errorMsg = (logoAction.payload as any)?.message || String(logoAction.payload || 'Logo upload failed');
              Toast.show({ type: 'error', text1: errorMsg });
            }
          }

          Toast.show({
            type: 'success',
            text1: isEdit ? 'User updated successfully' : 'User created successfully',
          });
          router.back();
        } else {
          const errorMsg = (res.payload as any)?.message || String(res.payload || 'Something went wrong');
          Toast.show({
            type: 'error',
            text1: errorMsg,
          });
        }
      } catch (error) {
        Toast.show({ type: 'error', text1: 'Failed to save user' });
      } finally {
        setIsSubmitLoading(false);
        dispatch(setGlobalLoading(false));
      }
    },
  });

  const passwordRules = useMemo(() => {
    const val = formik.values.password;
    return [
      { key: 'length', label: '8-15 characters', valid: val.length >= 8 && val.length <= 15 },
      { key: 'upper', label: 'Required 1 uppercase letter', valid: /[A-Z]/.test(val) },
      { key: 'lower', label: 'Required 1 lowercase letter', valid: /[a-z]/.test(val) },
      { key: 'number', label: 'Required 1 number', valid: /[0-9]/.test(val) },
      { key: 'special', label: 'Required 1 special character', valid: /[#$^+=!*()@%&]/.test(val) },
    ];
  }, [formik.values.password, t]);

  useEffect(() => {
    const branches = formik.values.branches || [];
    setSelectedStores(branches);
    setSelectedImage(null);
  }, [id, singleUser, formik.values.branches]);

  useEffect(() => {
    if (storeModalVisible) {
      loadCompaniesWithStores();
    }
  }, [storeModalVisible]);

  const loadCompaniesWithStores = async () => {
    dispatch(setGlobalLoading(true));
    try {
      const res = await userService.getCompaniesWithStores();
      setCompaniesWithStores(res?.data || res || []);
    } catch (error) {
      console.error('Error fetching companies with stores:', error);
    } finally {
      dispatch(setGlobalLoading(false));
    }
  };

  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permission.granted === false) {
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled && result.assets?.length) {
      const asset = result.assets[0];
      setSelectedImage(asset);
    }
  };

  const toggleStore = (storeId: string) => {
    setSelectedStores((prev) =>
      prev.includes(storeId) ? prev.filter((id) => id !== storeId) : [...prev, storeId]
    );
  };

  const handleSelectAllStores = (selectAll: boolean) => {
    if (selectAll) {
      const allIds = companiesWithStores.flatMap((company) =>
        company.stores?.map((store: any) => String(store.store_id)) || []
      );
      setSelectedStores(allIds);
    } else {
      setSelectedStores([]);
    }
  };

  const handleRoleSuccess = (newRoleId?: any) => {
    loadMeta();
    if (newRoleId) {
      formik.setFieldValue('role_id', String(newRoleId));
    }
  };

  const handleStoreSubmit = async () => {
    await formik.setFieldValue('branches', selectedStores);
    formik.setFieldTouched('branches', true);
    setStoreModalVisible(false);
  };

  const breadcrumbPaths = [
    { label: t.master || 'Master', route: ROUTES.MAIN.DASHBOARD },
    { label: t.users || 'Users', route: ROUTES.MAIN.USERS },
    { label: isEdit ? t.edit_user : t.new_user },
  ];

  return (
    <PageContainer
      title={isEdit ? t.edit_user : t.new_user}
      onSubmit={formik.handleSubmit}
      isSubmitLoading={isSubmitLoading}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <ScrollView contentContainerStyle={styles.screenContent} showsVerticalScrollIndicator={false}>
          <Breadcrumb paths={breadcrumbPaths} />

          <Surface style={styles.card} elevation={1}>
            <Text style={styles.cardTitle}>{t.user_info || 'User Info'}</Text>

            <View style={[styles.fieldContainer, { marginBottom: 12 }]}>
              <View style={[styles.rowSpaceBetween, { marginBottom: 4 }]}>
                <Text style={[styles.labelStyle, { marginBottom: 0 }]}>{t.select_role}</Text>
                <TouchableOpacity onPress={() => setRoleModalVisible(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <MaterialCommunityIcons name="plus-circle" size={16} color={globalTheme.colors.primary} />
                  <Text style={{ fontSize: 12, color: globalTheme.colors.primary, fontWeight: '600' }}>
                    {t.new_role || 'New Role'}
                  </Text>
                </TouchableOpacity>
              </View>
              <CustomDropdown
                options={roles.map((role) => ({
                  label: role.role_name,
                  value: String(role.role_id),
                }))}
                value={formik.values.role_id}
                placeholder={t.select_role || "Select Role"}
                searchable={true}
                onSelect={async (val) => {
                  await formik.setFieldValue('role_id', val);
                  formik.setFieldTouched('role_id', true);
                }}
              />
              {formik.touched.role_id && formik.errors.role_id && (
                <HelperText type="error" style={styles.errorText}>{formik.errors.role_id as string}</HelperText>
              )}
            </View>

            <View style={[styles.formGroupLarge, { marginBottom: 12 }]}>
              <Text style={[styles.labelStyle, { marginBottom: 4 }]}>{t.select_permission_template}</Text>
              <CustomDropdown
                options={permissionTemplates.map((template) => ({
                  label: template.template_name,
                  value: String(template.id),
                }))}
                value={formik.values.permission_template_id}
                placeholder={t.select_permission_template || "Select Permission Template"}
                searchable={true}
                onSelect={async (val) => {
                  await formik.setFieldValue('permission_template_id', val);
                  formik.setFieldTouched('permission_template_id', true);
                }}
              />
              {formik.touched.permission_template_id && formik.errors.permission_template_id && (
                <HelperText type="error" style={styles.errorText}>{formik.errors.permission_template_id as string}</HelperText>
              )}
            </View>

            <TextInput
              label={t.first_name}
              value={formik.values.first_name}
              onChangeText={formik.handleChange('first_name')}
              onBlur={formik.handleBlur('first_name')}
              error={formik.touched.first_name && !!formik.errors.first_name}
              mode="outlined"
              style={[styles.input, { marginBottom: 4 }]}
              dense
            />
            {formik.touched.first_name && formik.errors.first_name && (
              <HelperText type="error" style={styles.errorText}>{formik.errors.first_name as string}</HelperText>
            )}

            <TextInput
              label={t.last_name}
              value={formik.values.last_name}
              onChangeText={formik.handleChange('last_name')}
              onBlur={formik.handleBlur('last_name')}
              error={formik.touched.last_name && !!formik.errors.last_name}
              mode="outlined"
              style={[styles.input, { marginBottom: 4 }]}
              dense
            />
            {formik.touched.last_name && formik.errors.last_name && (
              <HelperText type="error" style={styles.errorText}>{formik.errors.last_name as string}</HelperText>
            )}

            <TextInput
              label={t.username}
              value={formik.values.user_name}
              onChangeText={formik.handleChange('user_name')}
              onBlur={formik.handleBlur('user_name')}
              error={formik.touched.user_name && !!formik.errors.user_name}
              mode="outlined"
              style={[styles.input, { marginBottom: 4 }]}
              dense
            />
            {formik.touched.user_name && formik.errors.user_name && (
              <HelperText type="error" style={styles.errorText}>{formik.errors.user_name as string}</HelperText>
            )}

            <TextInput
              label={t.email}
              value={formik.values.email}
              onChangeText={formik.handleChange('email')}
              onBlur={formik.handleBlur('email')}
              error={formik.touched.email && !!formik.errors.email}
              mode="outlined"
              style={[styles.input, { marginBottom: 4 }]}
              dense
            />
            {formik.touched.email && formik.errors.email && (
              <HelperText type="error" style={styles.errorText}>{formik.errors.email as string}</HelperText>
            )}

            <TextInput
              label={t.number}
              value={formik.values.phone_no}
              onChangeText={formik.handleChange('phone_no')}
              onBlur={formik.handleBlur('phone_no')}
              error={formik.touched.phone_no && !!formik.errors.phone_no}
              mode="outlined"
              style={[styles.input, { marginBottom: 4 }]}
              keyboardType="numeric"
              maxLength={10}
              dense
            />
            {formik.touched.phone_no && formik.errors.phone_no && (
              <HelperText type="error" style={styles.errorText}>{formik.errors.phone_no as string}</HelperText>
            )}

            <TextInput
              label={t.quick_pin || 'Quick PIN'}
              value={formik.values.quick_pin}
              onChangeText={formik.handleChange('quick_pin')}
              onBlur={formik.handleBlur('quick_pin')}
              error={formik.touched.quick_pin && !!formik.errors.quick_pin}
              mode="outlined"
              style={[styles.input, { marginBottom: 4 }]}
              keyboardType="numeric"
              maxLength={6}
              dense
            />
            {formik.touched.quick_pin && formik.errors.quick_pin && (
              <HelperText type="error" style={styles.errorText}>{formik.errors.quick_pin as string}</HelperText>
            )}

            <View style={[styles.fieldContainer, { marginTop: 12, marginBottom: 8 }]}>
              <Text style={[styles.labelStyle, { marginBottom: 4 }]}>{t.select_stores}</Text>
              <TouchableOpacity
                style={[styles.storeSelectTrigger, { height: 40, paddingVertical: 0, paddingHorizontal: 12 }, formik.touched.branches && !!formik.errors.branches && styles.inputError]}
                onPress={() => setStoreModalVisible(true)}
              >
                <Text style={[formik.values.branches.length > 0 ? styles.selectedText : styles.placeholderText, { fontSize: 13 }]}>
                  {formik.values.branches.length > 0
                    ? `${formik.values.branches.length} ${t.stores_selected || 'Stores Selected'}`
                    : t.select_stores}
                </Text>
                <MaterialCommunityIcons name="chevron-right" size={24} color={globalTheme.colors.secondary} />
              </TouchableOpacity>
              {formik.touched.branches && formik.errors.branches && (
                <HelperText type="error" style={styles.errorText}>{formik.errors.branches as string}</HelperText>
              )}
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingVertical: 4 }}>
              <Text style={[styles.labelStyle, { marginBottom: 0, fontSize: 14, fontWeight: '600' }]}>
                {t.is_salesperson || 'Is Sales Person'}
              </Text>
              <AppSwitch
                value={Boolean(formik.values.is_salesperson)}
                onValueChange={(val) => {
                  formik.setFieldValue('is_salesperson', val);
                }}
              />
            </View>
          </Surface>

          <Surface style={[styles.card, { marginBottom: isEdit ? 60 : 16 }]} elevation={1}>
            <Text style={styles.cardTitle}>{t.user_logo || 'Profile Photo'}</Text>
            <TouchableOpacity
              style={[styles.logoBox, { minHeight: 80, padding: 12 }]}
              activeOpacity={0.8}
              onPress={handlePickImage}
            >
              {logoPreviewUri ? (
                <Image source={{ uri: logoPreviewUri }} style={[styles.logoPreview, { height: 60, marginBottom: 4 }]} resizeMode="contain" />
              ) : (
                <MaterialCommunityIcons name="account-circle-outline" size={50} color={globalTheme.colors.primary} />
              )}
              <Text style={[styles.logoHint, { marginTop: 4, fontSize: 12 }]} numberOfLines={2}>
                {selectedImage ? 'New photo selected' : t.tap_to_choose_photo || 'Tap to choose a photo'}
              </Text>
            </TouchableOpacity>
          </Surface>

          {!isEdit && (
            <Surface style={[styles.card, { marginBottom: 150 }]} elevation={1}>
              <Text style={styles.cardTitle}>{t.password || 'Password'}</Text>
              <View style={[styles.fieldContainer, { marginBottom: 12 }]}>
                <TextInput
                  ref={passwordInputRef}
                  label={t.password}
                  value={formik.values.password}
                  onChangeText={formik.handleChange('password')}
                  onBlur={formik.handleBlur('password')}
                  error={formik.touched.password && !!formik.errors.password}
                  mode="outlined"
                  secureTextEntry={secureText}
                  right={
                    <TextInput.Icon
                      icon={secureText ? "eye-off" : "eye"}
                      onPress={handleToggleSecureText}
                    />
                  }
                  style={[styles.input, { marginBottom: 16 }]}
                  dense
                />
                <View style={[styles.rulesContainer, { marginBottom: 12 }]}>
                  {passwordRules.map((rule) => (
                    <View key={rule.key} style={styles.ruleRow}>
                      <MaterialCommunityIcons
                        name={rule.valid ? "check-circle" : "close-circle"}
                        size={16}
                        color={rule.valid ? "#10B981" : "#EF4444"}
                      />
                      <Text style={[styles.ruleText, { color: rule.valid ? "#10B981" : "#EF4444" }]}>
                        {rule.label}
                      </Text>
                    </View>
                  ))}
                </View>
                {formik.touched.password && formik.errors.password && (
                  <HelperText type="error" style={styles.errorText}>{formik.errors.password as string}</HelperText>
                )}
              </View>
            </Surface>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Role Addition Modal */}
      <RoleEditModal
        visible={roleModalVisible}
        onClose={() => setRoleModalVisible(false)}
        onSuccess={handleRoleSuccess}
      />

      {/* Advanced Store Selection Modal */}
      <BottomModal
        visible={storeModalVisible}
        onHide={() => setStoreModalVisible(false)}
        title={t.assign_store || 'Assign Stores'}
        onSubmit={handleStoreSubmit}
        onCancel={() => setStoreModalVisible(false)}
      >
        <ScrollView
          style={styles.modalScroll}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity
            style={styles.checkRow}
            onPress={() => {
              const allIds = companiesWithStores.flatMap(c => c.stores?.map((s: any) => String(s.store_id)) || []);
              handleSelectAllStores(selectedStores.length !== allIds.length);
            }}
          >
            <Checkbox.Android
              status={
                companiesWithStores.length > 0 &&
                  selectedStores.length === companiesWithStores.flatMap(c => c.stores || []).length
                  ? 'checked' : 'unchecked'
              }
            />
            <Text style={styles.selectAllText}>{t.assign_all_stores || 'Assign All Stores'}</Text>
          </TouchableOpacity>

          {companiesWithStores.map((company) => (
            <View key={company.company_id} style={styles.companySection}>
              <View style={styles.subtleDivider}>
                <Text style={styles.companyNameText}>{company.company_name}</Text>
              </View>
              {company.stores && company.stores.length > 0 ? (
                company.stores.map((store: any) => (
                  <TouchableOpacity
                    key={store.store_id}
                    style={styles.checkRow}
                    onPress={() => toggleStore(String(store.store_id))}
                  >
                    <Checkbox.Android
                      status={selectedStores.includes(String(store.store_id)) ? 'checked' : 'unchecked'}
                    />
                    <Text>{store.store_name}</Text>
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={styles.noStoresText}>{t.no_stores || 'No Stores'}</Text>
              )}
            </View>
          ))}
        </ScrollView>
      </BottomModal>
    </PageContainer>
  );
};

export default UserFormScreen;
