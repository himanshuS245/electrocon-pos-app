import React, { useEffect, useState, useMemo } from 'react';
import { View, StyleSheet, Image, ScrollView, TouchableOpacity } from 'react-native';
import { TextInput, Button, Checkbox, Surface, HelperText } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import * as ImagePicker from 'expo-image-picker';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import { currentScreenLangData, uploadUserProfileLogo, AppDispatch, setGlobalLoading } from '@store';
import { useSelector, useDispatch } from 'react-redux';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import userService from '../userService';
import RoleEditModal from '../../role/components/RoleEditModal';
import { theme as globalTheme } from '@theme';
import { useFormik } from 'formik';
import { createValidationSchema } from '@/src/constants/validations';
import Toast from 'react-native-toast-message';
import { CommonStyles as styles } from '@/src/styles/common-styles';

interface UserEditModalProps {
  visible: boolean;
  onDismiss: () => void;
  onCancel: () => void;
  onSubmit: (payload: any) => void;
  isSaving: boolean;
  userData: any;
  roles: any[];
  permissionTemplates: any[];
  stores: any[];
  onRefreshMeta?: () => void;
}

const UserEditModal = ({ visible, onDismiss, onCancel, onSubmit, isSaving, userData, roles, permissionTemplates, stores, onRefreshMeta }: UserEditModalProps) => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('users'));
  const c = useSelector(currentScreenLangData('common'));

  const isEdit = !!userData;
  const [roleModalVisible, setRoleModalVisible] = useState(false);
  const [storeModalVisible, setStoreModalVisible] = useState(false);
  const [companiesWithStores, setCompaniesWithStores] = useState<any[]>([]);
  const [selectedImage, setSelectedImage] = useState<ImagePicker.ImagePickerAsset | null>(null);

  const getLogoUrl = (logoPath: string) => {
    if (logoPath.startsWith('http')) return logoPath;
    const baseURL = process.env.EXPO_PUBLIC_MINIO_BUCKET_PATH || '';
    return `${baseURL.replace(/\/$/, '')}/${logoPath.replace(/^\//, '')}`;
  };

  const logoPreviewUri = useMemo(() => {
    if (selectedImage?.uri) return selectedImage.uri;
    if (userData?.user_logo_path) return getLogoUrl(userData.user_logo_path);
    return null;
  }, [selectedImage, userData]);

  const validationFields = [
    'first_name', 'last_name', 'email', 'role_id', 'user_name', 'phone_no', 'branches', 'permission_template_id'
  ];
  if (!isEdit) validationFields.push('password');
  const validationSchema = createValidationSchema(validationFields);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      first_name: userData?.first_name || '',
      last_name: userData?.last_name || '',
      user_name: userData?.user_name || '',
      email: userData?.email || '',
      phone_no: userData?.phone_no || '',
      password: '',
      role_id: userData?.role_id ? String(userData.role_id) : (!isEdit && roles && roles.length > 0 ? String(roles[0].role_id) : ''),
      permission_template_id: userData?.permission_template_id ? String(userData.permission_template_id) : (!isEdit && permissionTemplates && permissionTemplates.length > 0 ? String(permissionTemplates[0].id) : ''),
      branches: userData?.branches ? (Array.isArray(userData.branches) ? userData.branches.map(String) : JSON.parse(userData.branches).map(String)) : [],
    },
    validationSchema,
    onSubmit: async (values) => {
      let finalValues: any = { ...values, branches: values.branches.map(Number) };
      if (isEdit) delete finalValues.password;

      if (selectedImage) {
        const formData = new FormData();
        const uri = selectedImage.uri;
        const uriParts = uri.split('.');
        const fileType = uriParts[uriParts.length - 1];

        formData.append('user_id', String(userData?.user_id));
        formData.append('logo', {
          uri: uri,
          name: selectedImage.fileName || `photo.${fileType}`,
          type: selectedImage.mimeType || `image/${fileType === 'png' ? 'png' : 'jpeg'}`,
        } as any);

        const logoAction = await dispatch(uploadUserProfileLogo(formData));
        if (uploadUserProfileLogo.fulfilled.match(logoAction)) {
          finalValues.user_logo_path = logoAction.payload?.data?.path;
        } else {
          const errorMsg = (logoAction.payload as any)?.message || String(logoAction.payload || 'Logo upload failed');
          Toast.show({ type: 'error', text1: errorMsg });
          return;
        }
      }

      onSubmit(finalValues);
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

  const [selectedStores, setSelectedStores] = useState<string[]>([]);
  useEffect(() => {
    if (visible) {
      const branches = formik.values.branches || [];
      setSelectedStores(branches);
      setSelectedImage(null);
    }
  }, [visible, userData, formik.values.branches]);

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
    onRefreshMeta?.();
    if (newRoleId) {
      formik.setFieldValue('role_id', String(newRoleId));
    }
  };

  const handleStoreSubmit = async () => {
    await formik.setFieldValue('branches', selectedStores);
    formik.setFieldTouched('branches', true);
    setStoreModalVisible(false);
  };

  const handleSubmit = () => {
    formik.handleSubmit();
  };

  return (
    <BottomModal
      visible={visible}
      onHide={onDismiss}
      showFooter={true}
      title={isEdit ? t.edit_user : t.new_user}
      onSubmit={handleSubmit}
      onCancel={onCancel}
      loading={isSaving}
    >
      <>
        <View style={[styles.fieldContainer, { marginBottom: 8 }]}>
          <View style={[styles.rowSpaceBetween, { marginBottom: 3 }]}>
            <Text style={[styles.labelStyle, { marginBottom: 0, color: globalTheme.colors.primary }]}>{t.select_role}</Text>
            <TouchableOpacity onPress={() => setRoleModalVisible(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <MaterialCommunityIcons name="plus-circle" size={16} color={globalTheme.colors.primary} />
              <Text style={{ fontSize: 12, color: globalTheme.colors.primary, fontWeight: '600' }}>
                {t.new_role || 'New Role'}
              </Text>
            </TouchableOpacity>
          </View>
          <CustomDropdown
            options={roles.map((role) => ({ label: role.role_name, value: String(role.role_id) }))}
            value={formik.values.role_id}
            onSelect={async (val) => {
              await formik.setFieldValue('role_id', val);
              formik.setFieldTouched('role_id', true);
            }}

          />
          {formik.touched.role_id && formik.errors.role_id && (
            <HelperText type="error" style={styles.errorText}>{formik.errors.role_id as string}</HelperText>
          )}
        </View>

        <View style={[styles.formGroupLarge, { marginBottom: 8 }]}>
          <Text style={[styles.labelStyle, { marginBottom: 3, color: globalTheme.colors.primary }]}>{t.select_permission_template}</Text>
          <CustomDropdown
            options={permissionTemplates.map((template) => ({
              label: template.template_name,
              value: String(template.id),
            }))}
            value={formik.values.permission_template_id}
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
          style={[styles.input, { height: 38, fontSize: 13, marginBottom: 8 }]}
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
          style={[styles.input, { height: 38, fontSize: 13, marginBottom: 8 }]}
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
          style={[styles.input, { height: 38, fontSize: 13, marginBottom: 8 }]}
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
          style={[styles.input, { height: 38, fontSize: 13, marginBottom: 8 }]}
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
          style={[styles.input, { height: 38, fontSize: 13, marginBottom: 8 }]}
          keyboardType="numeric"
          maxLength={10}
          dense
        />
        {formik.touched.phone_no && formik.errors.phone_no && (
          <HelperText type="error" style={styles.errorText}>{formik.errors.phone_no as string}</HelperText>
        )}

        <View style={[styles.fieldContainer, { marginTop: 12, marginBottom: 8 }]}>
          <Text style={[styles.labelStyle, { marginBottom: 3, color: globalTheme.colors.primary }]}>{t.select_stores}</Text>
          <TouchableOpacity
            style={[styles.storeSelectTrigger, { height: 34, paddingVertical: 0, paddingHorizontal: 12 }, formik.touched.branches && !!formik.errors.branches && styles.inputError]}
            onPress={() => setStoreModalVisible(true)}
          >
            <Text style={[formik.values.branches.length > 0 ? styles.selectedText : styles.placeholderText, { fontSize: 12 }]}>
              {formik.values.branches.length > 0
                ? `${formik.values.branches.length} ${t.stores_selected || 'Stores Selected'}`
                : t.select_stores}
            </Text>
            <MaterialCommunityIcons name="chevron-right" size={20} color={globalTheme.colors.secondary} />
          </TouchableOpacity>
          {formik.touched.branches && formik.errors.branches && (
            <HelperText type="error" style={styles.errorText}>{formik.errors.branches as string}</HelperText>
          )}
        </View>

        <Surface style={[styles.logoCard, { marginBottom: 8 }]} elevation={0}>
          <Text style={[styles.labelStyle, { marginBottom: 3, color: globalTheme.colors.primary }]}>{t.user_logo}</Text>
          <TouchableOpacity
            style={[styles.logoBox, { minHeight: 60, padding: 8 }]}
            activeOpacity={0.8}
            onPress={handlePickImage}
          >
            {logoPreviewUri ? (
              <Image source={{ uri: logoPreviewUri }} style={[styles.logoPreview, { height: 50, marginBottom: 4 }]} resizeMode="contain" />
            ) : (
              <MaterialCommunityIcons name="account-circle-outline" size={40} color={globalTheme.colors.primary} />
            )}
            <Text style={[styles.logoHint, { marginTop: 4, fontSize: 11 }]} numberOfLines={2}>
              {selectedImage ? 'New photo selected' : t.tap_to_choose_photo || 'Tap to choose a photo'}
            </Text>
          </TouchableOpacity>
        </Surface>

        {!isEdit && (
          <View style={[styles.fieldContainer, { marginBottom: 8 }]}>
            <TextInput
              label={t.password}
              value={formik.values.password}
              onChangeText={formik.handleChange('password')}
              onBlur={formik.handleBlur('password')}
              error={formik.touched.password && !!formik.errors.password}
              mode="outlined"
              secureTextEntry
              style={[styles.input, { height: 38, fontSize: 13, marginBottom: 8 }]}
              dense
            />
            <View style={styles.rulesContainer}>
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
        )}

      </>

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
    </BottomModal>
  );
};



export default UserEditModal;
