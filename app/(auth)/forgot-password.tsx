import React from 'react';
import { View, StyleSheet, Image, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { TextInput, Button, Surface, useTheme } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { useRouter } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import Toast from 'react-native-toast-message';
import { RootState, AppDispatch, forgotPasswordAsync } from '@store';
import { CommonStyles as styles } from '@/src/styles/common-styles';

const forgotSchema = Yup.object().shape({
  email: Yup.string()
    .email('Invalid email address')
    .required('Email is required'),
});

export default function ForgotPasswordScreen() {
  const theme = useTheme();
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const { isLoading } = useSelector((state: RootState) => state.auth);

  const formik = useFormik({
    initialValues: { email: '' },
    validationSchema: forgotSchema,
    onSubmit: async (values) => {
      try {
        const resultAction = await dispatch(forgotPasswordAsync(values));
        if (forgotPasswordAsync.fulfilled.match(resultAction)) {
          Toast.show({
            type: 'success',
            text1: 'Password reset link sent to your email',
          });
          router.back();
        } else {
          const errorMsg = (resultAction.payload as any)?.message || String(resultAction.payload || 'Failed to submit request');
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
          <Text variant="title" style={styles.authTitle}>Forgot Password</Text>
          <Text variant="subtitle" style={styles.authSubtitle}>
            Enter your email address and we'll send you a link to reset your password.
          </Text>

          <View style={styles.authForm}>
            <TextInput
              label="Email Address"
              value={formik.values.email}
              onChangeText={formik.handleChange('email')}
              onBlur={formik.handleBlur('email')}
              error={formik.touched.email && Boolean(formik.errors.email)}
              mode="outlined"
              style={styles.authInput}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            {formik.touched.email && formik.errors.email && (
              <Text style={styles.authErrorText}>{formik.errors.email}</Text>
            )}

            <View style={styles.authButtonRow}>
              <Button
                mode="outlined"
                onPress={() => router.back()}
                style={[styles.authButton, { flex: 1, marginRight: 8 }]}
              >
                Back
              </Button>
              <Button
                mode="contained"
                onPress={() => formik.handleSubmit()}
                loading={isLoading}
                disabled={isLoading}
                style={[styles.authButton, { flex: 1 }]}
              >
                Submit
              </Button>
            </View>
          </View>
        </Surface>

        <View style={styles.authFooter}>
          <Text variant="bodySmall" style={styles.authCopyright}>
            &copy; {new Date().getFullYear()} WeServe Codes Pvt. Ltd.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}


