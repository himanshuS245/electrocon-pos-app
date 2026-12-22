import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Image, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { TextInput, Button, Surface, useTheme, ActivityIndicator } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch, verifyTokenAsync, resetPasswordAsync } from '@store';
import Toast from 'react-native-toast-message';
import { ROUTES } from '@constants/route-constants';
import { CommonStyles as styles } from '@/src/styles/common-styles';

const resetSchema = Yup.object().shape({
  newPassword: Yup.string()
    .min(8, 'Min 8 characters required')
    .required('New Password is required'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('newPassword')], 'Passwords must match')
    .required('Confirm Password is required'),
});

export default function ResetPasswordScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const [isTokenValid, setIsTokenValid] = useState<boolean | null>(null);
  const [email, setEmail] = useState('');
  const [showPass, setShowPass] = useState(false);

  const { isLoading } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    if (token) {
      verifyToken();
    } else {
      setIsTokenValid(false);
    }
  }, [token]);

  const verifyToken = async () => {
    try {
      const resultAction = await dispatch(verifyTokenAsync(token!));
      if (verifyTokenAsync.fulfilled.match(resultAction)) {
        setIsTokenValid(true);
        setEmail(resultAction.payload.email || '');
      } else {
        setIsTokenValid(false);
      }
    } catch (err) {
      setIsTokenValid(false);
    }
  };

  const formik = useFormik({
    initialValues: { newPassword: '', confirmPassword: '' },
    validationSchema: resetSchema,
    onSubmit: async (values) => {
      try {
        const resultAction = await dispatch(resetPasswordAsync({
          token,
          email,
          newPassword: values.newPassword
        }));

        if (resetPasswordAsync.fulfilled.match(resultAction)) {
          Toast.show({
            type: 'success',
            text1: 'Password reset successfully',
          });
          router.replace(ROUTES.AUTH.LOGIN as any);
        } else {
          const errorMsg = (resultAction.payload as any)?.message || String(resultAction.payload || 'Failed to reset password');
          Toast.show({
            type: 'error',
            text1: errorMsg,
          });
        }
      } catch (error) {
        Toast.show({
          type: 'error',
          text1: 'An unexpected error occurred',
        });
      }
    },
  });

  if (isTokenValid === null) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={{ marginTop: 20 }}>Verifying token...</Text>
      </View>
    );
  }

  if (isTokenValid === false) {
    return (
      <View style={styles.centerContainer}>
        <Surface style={styles.authCard} elevation={2}>
          <Text variant="headlineSmall" style={[styles.authTitle, { color: theme.colors.error }]}>Link Invalid</Text>
          <Text variant="bodyMedium" style={styles.authSubtitle}>
            This password reset link is invalid or has expired. Please request a new one.
          </Text>
          <Button mode="contained" onPress={() => router.replace(ROUTES.AUTH.LOGIN as any)}>
            Back to Login
          </Button>
        </Surface>
      </View>
    );
  }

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
          <Text variant="title" style={styles.authTitle}>Reset Password</Text>
          <Text variant="subtitle" style={styles.authSubtitle}>
            Enter a new password for your account associated with {email}
          </Text>

          <View style={styles.authForm}>
            <TextInput
              label="New Password"
              value={formik.values.newPassword}
              onChangeText={formik.handleChange('newPassword')}
              onBlur={formik.handleBlur('newPassword')}
              error={formik.touched.newPassword && Boolean(formik.errors.newPassword)}
              mode="outlined"
              secureTextEntry={!showPass}
              style={styles.authInput}
              right={<TextInput.Icon icon={showPass ? "eye-off" : "eye"} onPress={() => setShowPass(!showPass)} />}
            />
            {formik.touched.newPassword && formik.errors.newPassword && (
              <Text style={styles.authErrorText}>{formik.errors.newPassword}</Text>
            )}

            <TextInput
              label="Confirm Password"
              value={formik.values.confirmPassword}
              onChangeText={formik.handleChange('confirmPassword')}
              onBlur={formik.handleBlur('confirmPassword')}
              error={formik.touched.confirmPassword && Boolean(formik.errors.confirmPassword)}
              mode="outlined"
              secureTextEntry={!showPass}
              style={styles.authInput}
            />
            {formik.touched.confirmPassword && formik.errors.confirmPassword && (
              <Text style={styles.authErrorText}>{formik.errors.confirmPassword}</Text>
            )}

            <Button
              mode="contained"
              onPress={() => formik.handleSubmit()}
              loading={isLoading}
              disabled={isLoading}
              style={styles.authButton}
              contentStyle={styles.authButtonContent}
            >
              Update Password
            </Button>
          </View>
        </Surface>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}


