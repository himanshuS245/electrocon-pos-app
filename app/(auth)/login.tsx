import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Image, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, Modal } from 'react-native';
import { TextInput, Button, Surface, useTheme, IconButton, Checkbox } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { useRouter } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch, loginAsync, logoutSessionsAsync, currentScreenLangData } from '@store';
import Toast from 'react-native-toast-message';
import { ROUTES } from '@constants/route-constants';
import { CommonStyles as styles } from '@/src/styles/common-styles';
import { getUserNativeDetails } from '@/src/helpers/userNative';
import ActiveSessionsList from '@components/ActiveSessionsList';
import RememberMeService from '@services/rememberMeService';


const loginSchema = Yup.object().shape({
  email: Yup.string()
    .required('Email/Username is required')
    .test('is-email-or-username', 'Invalid email or username format', value => {
      if (!value) return true;
      if (value.includes('@')) {
        return Yup.string().email().isValidSync(value);
      }
      return value.trim().length >= 3;
    }),
  password: Yup.string()
    .min(8, 'Min 8 characters required')
    .required('Password is required'),
});

export default function LoginScreen() {
  const theme = useTheme();
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const tUsers = useSelector(currentScreenLangData('users'));
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const { isLoading } = useSelector((state: RootState) => state.auth);

  // Max concurrent login state
  const [showMaxLoginModal, setShowMaxLoginModal] = useState(false);
  const [maxLoginData, setMaxLoginData] = useState<any>(null);
  const [sessionLogoutLoading, setSessionLogoutLoading] = useState(false);

  const formik = useFormik({
    initialValues: {
      email: '',
      password: '',
    },

    validationSchema: loginSchema,
    onSubmit: async (values) => {
      try {
        const payload = {
          ...values,
          user_native: getUserNativeDetails()
        };
        const resultAction = await dispatch(loginAsync(payload));
        if (loginAsync.fulfilled.match(resultAction)) {
          const data = resultAction.payload;

          // Save or clear 10-day encoded credentials based on Remember Me option
          if (rememberMe) {
            await RememberMeService.saveCredentials(values.email, values.password, 10);
          } else {
            await RememberMeService.clearCredentials();
          }

          // Max login limit reached
          if (data && data.max_login_reached) {
            setMaxLoginData(data);
            setShowMaxLoginModal(true);
            return;
          }

          // Logic for multi-company selection
          if (data.companiesList && data.companiesList.length > 0 &&
            (data.user.default_company_id === null || data.user.default_company_id === undefined || data.user.default_company_id === false)) {
            router.push(ROUTES.AUTH.SELECT_COMPANY as any);
          } else {
            Toast.show({
              type: 'success',
              text1: 'Logged in successfully',
            });
            router.replace(ROUTES.MAIN.DASHBOARD as any);
          }
        } else {
          const errorMsg = (resultAction.payload as any)?.message || String(resultAction.payload || 'Invalid credentials');
          Toast.show({
            type: 'error',
            text1: errorMsg,
          });
        }
      } catch (error) {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: 'An unexpected error occurred',
        });
      }
    },
  });

  // Autofill remembered credentials from 10-day cookie/storage if present and valid
  useEffect(() => {
    const loadRememberedCredentials = async () => {
      const saved = await RememberMeService.getCredentials();
      if (saved) {
        if (saved.email) formik.setFieldValue('email', saved.email);
        if (saved.password) formik.setFieldValue('password', saved.password);
        setRememberMe(true);
      }
    };
    loadRememberedCredentials();
  }, []);

  const handleSessionLogout = async (accesstoken_id: string) => {
    setSessionLogoutLoading(true);
    try {
      const resultAction = await dispatch(logoutSessionsAsync([accesstoken_id]));
      if (logoutSessionsAsync.fulfilled.match(resultAction)) {
        setMaxLoginData((prev: any) => ({
          ...prev,
          sessions: prev?.sessions?.filter((s: any) => s.accesstoken_id !== accesstoken_id),
        }));
        Toast.show({ type: 'success', text1: 'Session ended', text2: 'Session logged out. Tap Try Again to sign in.' });
      } else {
        Toast.show({ type: 'error', text1: 'Failed to logout session' });
      }
    } catch {
      Toast.show({ type: 'error', text1: 'Error logging out session' });
    } finally {
      setSessionLogoutLoading(false);
    }
  };

  const handleTryAgain = async () => {
    setShowMaxLoginModal(false);
    setMaxLoginData(null);
    formik.handleSubmit();
  };


  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.authContainer}
    >
      <ScrollView
        contentContainerStyle={styles.authScrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.authLogoContainer}>
          <Image
            source={require('../../assets/images/logo.png')}
            style={styles.authLogo}
            resizeMode="contain"
          />
        </View>

        <Surface style={styles.authCard} elevation={2}>
          <Text variant="title" style={styles.authTitle}>Welcome Back</Text>
          <Text variant="subtitle" style={styles.authSubtitle}>Sign in to continue</Text>

          <View style={styles.authForm}>
            <TextInput
              label="Email or Username"
              value={formik.values.email}
              onChangeText={formik.handleChange('email')}
              onBlur={formik.handleBlur('email')}
              error={formik.touched.email && Boolean(formik.errors.email)}
              mode="outlined"
              style={styles.authInput}
              outlineColor={theme.colors.outline}
              activeOutlineColor={theme.colors.primary}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
            />
            {formik.touched.email && formik.errors.email && (
              <Text style={styles.authErrorText}>{formik.errors.email}</Text>
            )}

            <TextInput
              label="Password"
              value={formik.values.password}
              onChangeText={formik.handleChange('password')}
              onBlur={formik.handleBlur('password')}
              error={formik.touched.password && Boolean(formik.errors.password)}
              mode="outlined"
              secureTextEntry={!showPassword}
              style={styles.authInput}
              outlineColor={theme.colors.outline}
              activeOutlineColor={theme.colors.primary}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
              right={
                <TextInput.Icon
                  icon={showPassword ? 'eye-off' : 'eye'}
                  onPress={() => setShowPassword(!showPassword)}
                />
              }
            />
            {formik.touched.password && formik.errors.password && (
              <Text style={styles.authErrorText}>{formik.errors.password}</Text>
            )}

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, marginBottom: 8 }}>
              <TouchableOpacity
                style={{ flexDirection: 'row', alignItems: 'center', marginLeft: -8 }}
                onPress={() => setRememberMe(!rememberMe)}
                activeOpacity={0.8}
              >
                <Checkbox.Android
                  status={rememberMe ? 'checked' : 'unchecked'}
                  onPress={() => setRememberMe(!rememberMe)}
                  color={theme.colors.primary}
                />
                <Text variant="bodySmall" style={{ color: theme.colors.onSurface }}>
                  {tUsers.remember_me || 'Remember Me'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => router.push(ROUTES.AUTH.FORGOT_PASSWORD as any)}
              >
                <Text variant="bodySmall" style={{ color: theme.colors.secondary }}>
                  Forgot Password?
                </Text>
              </TouchableOpacity>
            </View>

            <Button
              mode="contained"
              onPress={() => formik.handleSubmit()}
              loading={isLoading}
              disabled={isLoading}
              style={styles.authButton}
              contentStyle={styles.authButtonContent}
            >
              Sign In
            </Button>

            <View style={styles.authDividerContainer}>
              <View style={styles.authDivider} />
              <Text variant="bodySmall" style={styles.authDividerText}>OR</Text>
              <View style={styles.authDivider} />
            </View>

            <Button
              mode="outlined"
              onPress={() => router.push(ROUTES.AUTH.LOGIN_OTP as any)}
              style={styles.authOtpButton}
              textColor={theme.colors.primary}
            >
              Login with OTP
            </Button>
          </View>
        </Surface>

        <View style={styles.authFooter}>
          <Text variant="bodySmall" style={styles.authCopyright}>
            &copy; {new Date().getFullYear()} WeServe Codes Pvt. Ltd.
          </Text>
        </View>
      </ScrollView>

      {/* Max Concurrent Login Modal */}
      <Modal
        visible={showMaxLoginModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowMaxLoginModal(false)}
      >
        <View style={modalStyles.overlay}>
          <Surface style={modalStyles.contentCard} elevation={4}>
            <View style={modalStyles.header}>
              <Text style={modalStyles.title}>{tUsers.login_limit_reached || 'Login Limit Reached'}</Text>
              <TouchableOpacity onPress={() => setShowMaxLoginModal(false)}>
                <IconButton icon="close" size={20} />
              </TouchableOpacity>
            </View>

            <Text style={modalStyles.subtitle}>
              {tUsers.max_login_reached_desc || `You have reached the maximum number of active ${maxLoginData?.is_web ? 'web' : 'app'} sessions. Log out an existing session below, then tap Try Again.`}
            </Text>

            <ScrollView style={{ flexShrink: 1 }} showsVerticalScrollIndicator={false}>
              <ActiveSessionsList
                data={maxLoginData}
                canLogout={true}
                onSessionLogout={handleSessionLogout}
                loading={sessionLogoutLoading}
              />
            </ScrollView>

            <View style={modalStyles.buttonRow}>
              <Button
                mode="outlined"
                onPress={() => setShowMaxLoginModal(false)}
                style={{ flex: 1 }}
              >
                Cancel
              </Button>
              <Button
                mode="contained"
                onPress={handleTryAgain}
                style={{ flex: 1 }}
              >
                {tUsers.try_again || 'Try Again'}
              </Button>
            </View>
          </Surface>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  contentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    gap: 12,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 13,
    color: '#64748B',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
});


