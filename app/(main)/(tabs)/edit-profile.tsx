import React, { useCallback, useMemo, useState } from 'react';
import {
  ScrollView,
  View,
  Modal,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import ConfirmDialog from '@/src/components/ConfirmDialog';
import { AppText as Text } from '@components/AppText';
import { Button, Surface, TextInput, HelperText } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { useFocusEffect, useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import {
  AppDispatch,
  RootState,
  fetchProfile,
  changePasswordAsync,
  updateClientUserProfile,
  currentScreenLangData,
} from '@store';
import { theme } from '@theme';
import ProfileImagePicker from '@components/ProfileImagePicker';
import ChangePasswordForm from '@components/ChangePasswordForm';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { CommonStyles as commonStyles } from '@/src/styles/common-styles';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function EditProfileScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { profile, user } = useSelector((state: RootState) => state.auth);
  const [isEditMode, setIsEditMode] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState<any>(null);

  const t = useSelector(currentScreenLangData('profile'));
  const c = useSelector(currentScreenLangData('common'));

  const profileData = profile?.data || user;

  const loadProfile = useCallback(() => {
    dispatch(fetchProfile());
  }, [dispatch]);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
      return () => {
        setIsEditMode(false);
        setSelectedImage(null);
      };
    }, [loadProfile])
  );

  const profileSchema = Yup.object().shape({
    first_name: Yup.string().required('First name is required'),
    last_name: Yup.string().required('Last name is required'),
    email: Yup.string().email('Invalid email').required('Email is required'),
    user_name: Yup.string().required('Username is required'),
    phone_no: Yup.string().required('Phone number is required').min(10, 'Invalid phone number'),
  });

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      first_name: profileData?.first_name || '',
      last_name: profileData?.last_name || '',
      user_name: profileData?.user_name || '',
      email: profileData?.email || '',
      phone_no: profileData?.phone_no || '',
      user_logo_path: profileData?.user_logo_path || '',
    },
    validationSchema: profileSchema,
    onSubmit: async (values) => {
      try {
        const formData = new FormData();
        formData.append('user_id', String(profileData?.user_id));
        if (selectedImage) {
          formData.append('logo', {
            uri: (selectedImage as any).uri,
            name: (selectedImage as any).fileName || 'profile.jpg',
            type: (selectedImage as any).mimeType || 'image/jpeg',
          } as any);
        }
        formData.append('first_name', values.first_name);
        formData.append('last_name', values.last_name);
        formData.append('email', values.email);
        formData.append('user_name', values.user_name);
        formData.append('phone_no', values.phone_no);

        const resultAction = await dispatch(updateClientUserProfile(formData));
        if (updateClientUserProfile.fulfilled.match(resultAction)) {
          Toast.show({ type: 'success', text1: 'Profile updated successfully' });
          setIsEditMode(false);
          setSelectedImage(null);
          loadProfile();
        } else {
          throw new Error(resultAction.payload as string);
        }
      } catch (error: any) {
        Toast.show({ type: 'error', text1: error.message || 'Failed to update profile' });
      }
    },
  });

  const initials = useMemo(() => {
    const first = formik.values.first_name?.[0] || '';
    const last = formik.values.last_name?.[0] || '';
    return `${first}${last}`.toUpperCase() || 'U';
  }, [formik.values.first_name, formik.values.last_name]);

  const handlePasswordChange = async (values: any) => {
    try {
      const resultAction = await dispatch(changePasswordAsync({
        oldPassword: values.oldPassword,
        newPassword: values.newPassword,
      }));
      if (changePasswordAsync.fulfilled.match(resultAction)) {
        Toast.show({ type: 'success', text1: 'Password changed successfully' });
        setShowPasswordModal(false);
      } else {
        throw new Error(resultAction.payload as string);
      }
    } catch (error: any) {  
      Toast.show({ type: 'error', text1: error.message || 'Failed to change password' });
    }
  };

  const avatarUri = useMemo(() => {
    if (selectedImage) return selectedImage.uri;
    if (profileData?.logo) {
      const baseURL = process.env.EXPO_PUBLIC_MINIO_BUCKET_PATH || '';
      return `${baseURL}/${profileData.logo}`.replace(/([^:])\/\//g, '$1/');
    }
    return null;
  }, [selectedImage, profileData?.logo]);

  if (profile?.isLoading && !profile?.data) {
    return (
      <View style={styles.centerContent}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
    >
      {/* Mini header without back button */}
      <View style={styles.topBar}>
        <Text style={styles.topBarTitle}>{t.personal_info || 'Personal Information'}</Text>
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
          {isEditMode ? (
            <>
              <Button
                mode="outlined"
                onPress={() => {
                  setIsEditMode(false);
                  setSelectedImage(null);
                  formik.resetForm();
                }}
                compact
                disabled={profile?.isLoading || false}
                style={{ borderRadius: 8 }}
                contentStyle={{ height: 36, paddingHorizontal: 6 }}
              >
                {c.cancel}
              </Button>
              <Button
                mode="contained"
                onPress={() => formik.handleSubmit()}
                compact
                loading={profile?.isLoading || false}
                disabled={profile?.isLoading || false}
                style={{ borderRadius: 8 }}
                contentStyle={{ height: 36, paddingHorizontal: 6 }}
              >
                {c.submit}
              </Button>
            </>
          ) : (
            <Button
              mode="contained"
              onPress={() => setIsEditMode(true)}
              compact
              icon="pencil"
              style={{ borderRadius: 8 }}
              contentStyle={{ height: 36, paddingHorizontal: 6 }}
            >
              {t.edit_profile}
            </Button>
          )}
        </View>
      </View>

      <ScrollView
        style={commonStyles.screenContainer}
        contentContainerStyle={commonStyles.screenContent}
        keyboardShouldPersistTaps="handled"
      >
        <Surface style={commonStyles.headerCard} elevation={1}>
          <ProfileImagePicker
            imageUri={avatarUri}
            initials={initials}
            isEditMode={isEditMode}
            onImageSelected={setSelectedImage}
          />
          <View style={commonStyles.headerText}>
            <Text style={commonStyles.name} numberOfLines={2}>
              {`${profileData?.first_name || ''} ${profileData?.last_name || ''}`.trim() || t.user}
            </Text>
            <Text style={commonStyles.metaText} numberOfLines={1}>{profileData?.email || c.no_email}</Text>
          </View>
        </Surface>

        <Surface style={commonStyles.card} elevation={1}>
          <Text style={commonStyles.cardTitle}>{t.personal_info}</Text>

          <View style={commonStyles.wrapGrid}>
            <View style={commonStyles.profileField}>
              <TextInput
                label={t.first_name}
                value={formik.values.first_name}
                onChangeText={formik.handleChange('first_name')}
                onBlur={formik.handleBlur('first_name')}
                mode="outlined"
                disabled={!isEditMode}
                error={formik.touched.first_name && !!formik.errors.first_name}
                dense
              />
              {formik.touched.first_name && formik.errors.first_name && (
                <HelperText type="error">{formik.errors.first_name as string}</HelperText>
              )}
            </View>

            <View style={commonStyles.profileField}>
              <TextInput
                label={t.last_name}
                value={formik.values.last_name}
                onChangeText={formik.handleChange('last_name')}
                onBlur={formik.handleBlur('last_name')}
                mode="outlined"
                disabled={!isEditMode}
                error={formik.touched.last_name && !!formik.errors.last_name}
                dense
              />
              {formik.touched.last_name && formik.errors.last_name && (
                <HelperText type="error">{formik.errors.last_name as string}</HelperText>
              )}
            </View>

            <View style={commonStyles.profileField}>
              <TextInput
                label={t.username}
                value={formik.values.user_name}
                onChangeText={formik.handleChange('user_name')}
                onBlur={formik.handleBlur('user_name')}
                mode="outlined"
                disabled={!isEditMode}
                error={formik.touched.user_name && !!formik.errors.user_name}
                dense
              />
              {formik.touched.user_name && formik.errors.user_name && (
                <HelperText type="error">{formik.errors.user_name as string}</HelperText>
              )}
            </View>

            <View style={commonStyles.profileField}>
              <TextInput
                label={t.phone_number}
                value={formik.values.phone_no}
                onChangeText={formik.handleChange('phone_no')}
                onBlur={formik.handleBlur('phone_no')}
                mode="outlined"
                disabled={!isEditMode}
                keyboardType="phone-pad"
                error={formik.touched.phone_no && !!formik.errors.phone_no}
                dense
              />
              {formik.touched.phone_no && formik.errors.phone_no && (
                <HelperText type="error">{formik.errors.phone_no as string}</HelperText>
              )}
            </View>

            <View style={commonStyles.profileField}>
              <TextInput
                label={t.email}
                value={formik.values.email}
                onChangeText={formik.handleChange('email')}
                onBlur={formik.handleBlur('email')}
                mode="outlined"
                disabled={!isEditMode}
                keyboardType="email-address"
                error={formik.touched.email && !!formik.errors.email}
                dense
              />
              {formik.touched.email && formik.errors.email && (
                <HelperText type="error">{formik.errors.email as string}</HelperText>
              )}
            </View>
          </View>
        </Surface>

        {/* Action buttons below the personal information card */}
        {!isEditMode && (
          <View style={styles.actionButtonsContainer}>
            <Button
              mode="outlined"
              onPress={() => setShowPasswordModal(true)}
              icon="lock-reset"
              style={{ borderRadius: 8, borderColor: theme.colors.outline }}
              contentStyle={{ height: 40, justifyContent: 'center' }}
            >
              {t.change_password}
            </Button>
          </View>
        )}

        <Modal
          visible={showPasswordModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowPasswordModal(false)}
        >
          <View style={commonStyles.modalOverlay}>
            <View style={commonStyles.modalContent}>
              <ChangePasswordForm
                onSubmit={handlePasswordChange}
                onCancel={() => setShowPasswordModal(false)}
                isLoading={profile?.isLoading || false}
              />
            </View>
          </View>
        </Modal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F4F6FA',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: theme.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.outline,
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.onSurface,
  },
  actionButtonsContainer: {
    marginTop: 16,
    paddingHorizontal: 4,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
});
