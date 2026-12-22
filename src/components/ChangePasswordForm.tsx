import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { TextInput, Button, HelperText } from 'react-native-paper';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@theme';
import { useSelector } from 'react-redux';
import { currentScreenLangData } from '@store';

interface ChangePasswordFormProps {
  onSubmit: (values: any) => Promise<void>;
  onCancel: () => void;
  isLoading: boolean;
}

const ChangePasswordForm: React.FC<ChangePasswordFormProps> = ({
  onSubmit,
  onCancel,
  isLoading,
}) => {
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const t = useSelector(currentScreenLangData('profile')) || {};
  const c = useSelector(currentScreenLangData('common')) || {};

  const validationSchema = Yup.object().shape({
    oldPassword: Yup.string().required('Old password is required'),
    newPassword: Yup.string()
      .required('New password is required')
      .min(8, 'Password must be at least 8 characters')
      .max(15, 'Password must not exceed 15 characters')
      .matches(/[A-Z]/, 'Must contain at least one uppercase letter')
      .matches(/[a-z]/, 'Must contain at least one lowercase letter')
      .matches(/[0-9]/, 'Must contain at least one number')
      .matches(/[#$^+=!*()@%&]/, 'Must contain at least one special character')
      .notOneOf([Yup.ref('oldPassword')], 'New password must not be the same as old password'),
    confirmPassword: Yup.string()
      .required('Confirmation is required')
      .oneOf([Yup.ref('newPassword')], 'Passwords must match'),
  });

  const formik = useFormik({
    initialValues: {
      oldPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
    validationSchema,
    onSubmit: async (values) => {
      await onSubmit(values);
    },
  });

  return (
    <View style={styles.container}>
      <Text style={styles.title} variant="title">{t.change_password || "Change Password"}</Text>

      <View style={styles.inputGroup}>
        <TextInput
          label={t.old_password || "Old Password"}
          value={formik.values.oldPassword}
          onChangeText={formik.handleChange('oldPassword')}
          onBlur={formik.handleBlur('oldPassword')}
          secureTextEntry={!showOldPassword}
          mode="outlined"
          error={formik.touched.oldPassword && !!formik.errors.oldPassword}
          dense
          right={
            <TextInput.Icon
              icon={showOldPassword ? 'eye-off' : 'eye'}
              onPress={() => setShowOldPassword(!showOldPassword)}
            />
          }
        />
        {formik.touched.oldPassword && formik.errors.oldPassword && (
          <HelperText type="error">{formik.errors.oldPassword as string}</HelperText>
        )}
      </View>

      <View style={styles.inputGroup}>
        <TextInput
          label={t.new_password || "New Password"}
          value={formik.values.newPassword}
          onChangeText={formik.handleChange('newPassword')}
          onBlur={formik.handleBlur('newPassword')}
          secureTextEntry={!showNewPassword}
          mode="outlined"
          error={formik.touched.newPassword && !!formik.errors.newPassword}
          dense
          right={
            <TextInput.Icon
              icon={showNewPassword ? 'eye-off' : 'eye'}
              onPress={() => setShowNewPassword(!showNewPassword)}
            />
          }
        />
        {formik.touched.newPassword && formik.errors.newPassword && (
          <HelperText type="error">{formik.errors.newPassword as string}</HelperText>
        )}
      </View>

      <View style={styles.inputGroup}>
        <TextInput
          label={t.confirm_new_password || "Confirm New Password"}
          value={formik.values.confirmPassword}
          onChangeText={formik.handleChange('confirmPassword')}
          onBlur={formik.handleBlur('confirmPassword')}
          secureTextEntry={!showConfirmPassword}
          mode="outlined"
          error={formik.touched.confirmPassword && !!formik.errors.confirmPassword}
          dense
          right={
            <TextInput.Icon
              icon={showConfirmPassword ? 'eye-off' : 'eye'}
              onPress={() => setShowConfirmPassword(!showConfirmPassword)}
            />
          }
        />
        {formik.touched.confirmPassword && formik.errors.confirmPassword && (
          <HelperText type="error">{formik.errors.confirmPassword as string}</HelperText>
        )}
      </View>

      <View style={styles.actions}>
        <Button
          mode="outlined"
          onPress={onCancel}
          style={styles.button}
          contentStyle={{ height: 38 }}
          disabled={isLoading}
        >
          {c.cancel || "Cancel"}
        </Button>
        <Button
          mode="contained"
          onPress={() => formik.handleSubmit()}
          style={styles.button}
          contentStyle={{ height: 38 }}
          loading={isLoading}
          disabled={isLoading}
        >
          {t.update || "Update"}
        </Button>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: theme.spacing.m,
    backgroundColor: theme.colors.background,
    borderRadius: theme.roundness,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginBottom: theme.spacing.m,
  },
  inputGroup: {
    marginBottom: theme.spacing.s,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: theme.spacing.s,
    marginTop: theme.spacing.m,
  },
  button: {
    minWidth: 100,
  },
});

export default ChangePasswordForm;
