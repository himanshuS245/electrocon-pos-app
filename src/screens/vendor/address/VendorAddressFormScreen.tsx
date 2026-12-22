import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { useFormik } from 'formik';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { TextInput, Button, Card, ActivityIndicator, Surface } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import { AppDispatch, RootState, currentScreenLangData, userTheme, fetchStates, selectStates, setGlobalLoading } from '@store';
import {
  CreatevendorInfo,
  UpdatevendorInfo,
  clearSingleVendorAddress,
  vendors_info_single,
  vendors_info_single_loading,
  getSingleVendor,
  single_vendor,
  single_vendor_loading,
  GetvendorInfoList,
} from '../vendorSlice';
import { createValidationSchema } from '@constants/validations';
import { theme } from '@theme';
import Toast from 'react-native-toast-message';
import Utils from '@constants/utils';
import { CommonStyles as styles } from '@/src/styles/common-styles';
import CustomDropdown from '@/src/components/CustomDropdown';

const VendorAddressFormScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { id, vendorId } = useLocalSearchParams(); // id is vendor_info_id for edit, vendorId for new
  const isEdit = !!id;

  const t = useSelector(currentScreenLangData('vendors'));
  const c = useSelector(currentScreenLangData('common'));
  const selectedTheme = useSelector(userTheme);

  const vendorData = useSelector(single_vendor);
  const vendorLoading = useSelector(single_vendor_loading);
  const addressData = useSelector(vendors_info_single);
  const addressLoading = useSelector(vendors_info_single_loading);
  const states = useSelector(selectStates);


  useEffect(() => {
    return () => {
      dispatch(clearSingleVendorAddress());
      formik.resetForm();
    };
  }, [dispatch]);

  const locationSchema = createValidationSchema(['line1', 'zipcode', 'city', 'state', 'phone_no']);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      line1: isEdit ? addressData?.line1 || '' : '',
      line2: isEdit ? addressData?.line2 || '' : '',
      zipcode: isEdit ? addressData?.zipcode || '' : '',
      city: isEdit ? addressData?.city || '' : '',
      state: isEdit ? addressData?.state || '' : '',
      phone_no: isEdit ? addressData?.phone_no || '' : '',
      vendor_id: vendorId || addressData?.vendor_id,
    },
    validationSchema: locationSchema,
    onSubmit: async (values) => {
      dispatch(setGlobalLoading(true));
      try {
        let res: any;
        if (isEdit) {
          res = await dispatch(UpdatevendorInfo({ id: id as any, data: values }));
        } else {
          res = await dispatch(CreatevendorInfo(values));
        }

        if (
          CreatevendorInfo.fulfilled.match(res) ||
          UpdatevendorInfo.fulfilled.match(res)
        ) {
          Toast.show({
            type: 'success',
            text1: isEdit ? 'Address updated successfully' : 'Address created successfully',
          });
          // Refresh the address list before going back
          if (vendorId || addressData?.vendor_id) {
            await dispatch(GetvendorInfoList((vendorId || addressData?.vendor_id) as any));
          }
          router.back();
        } else {
          const error = typeof (res?.payload) === 'string' ? res?.payload : (res?.payload?.message || 'Action failed');
          Toast.show({ type: 'error', text1: String(error) });
        }
      } catch (error: any) {
        Toast.show({ type: 'error', text1: error.message });
      } finally {
        dispatch(setGlobalLoading(false));
      }
    },
  });

  const renderVendorCard = () => {
    if (vendorLoading) return <ActivityIndicator style={{ margin: 20 }} color={selectedTheme.primary} />;
    if (!vendorData) return null;

    return (
      <Card style={styles.infoCard}>
        <Card.Content>
          <View style={styles.infoCardHeader}>
            <View>
              <Text style={styles.infoCardTitle}>{vendorData.vendor_name}</Text>
              <Text style={styles.infoCardSubtitle}>{vendorData.vendor_number}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: '#E2E8F0' }]}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#475569' }}>{vendorData.entity_type}</Text>
            </View>
          </View>
          <View style={styles.infoCardDetails}>
            <Text style={styles.infoCardDetailText}>
              <Text style={{ fontWeight: 'bold' }}>{t.email}: </Text>
              {vendorData.vendor_email || 'N/A'}
            </Text>
            <Text style={styles.infoCardDetailText}>
              <Text style={{ fontWeight: 'bold' }}>{t.pan_no}: </Text>
              {vendorData.pan_no || 'N/A'}
            </Text>
            <Text style={styles.infoCardDetailText}>
              <Text style={{ fontWeight: 'bold' }}>{t.gstin}: </Text>
              {vendorData.gstin || 'N/A'}
            </Text>
          </View>
        </Card.Content>
      </Card>
    );
  };

  if (isEdit && addressLoading) {
    return (
      <PageContainer title={t.edit_vendor_info}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={selectedTheme.primary} />
          <Text style={{ marginTop: 10 }}>{t.loading_vendor_info}...</Text>
        </View>
      </PageContainer>
    );
  }

  return (
    <PageContainer title={isEdit ? t.edit_vendor_info : t.add_vendor_info} onSubmit={formik.handleSubmit}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <ScrollView
          contentContainerStyle={[styles.filterContent, { paddingBottom: 120 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {renderVendorCard()}

          <Surface style={styles.infoCard} elevation={1}>
            <Text style={styles.sectionTitle}>{t.vendor_info}</Text>

            <TextInput
              label={<Text>{t.add_1} {Utils.StarDisplay()}</Text>}
              value={formik.values.line1}
              onChangeText={formik.handleChange('line1')}
              onBlur={formik.handleBlur('line1')}
              error={formik.touched.line1 && !!formik.errors.line1}
              mode="outlined"
              style={styles.input}
              outlineStyle={{ borderRadius: 10 }}
              dense
            />
            {formik.touched.line1 && formik.errors.line1 && (
              <Text style={styles.errorText}>{formik.errors.line1 as string}</Text>
            )}

            <TextInput
              label={t.add_2}
              value={formik.values.line2}
              onChangeText={formik.handleChange('line2')}
              onBlur={formik.handleBlur('line2')}
              mode="outlined"
              style={styles.input}
              outlineStyle={{ borderRadius: 10 }}
              dense
            />

            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <TextInput
                  label={<Text>{t.zipcode} {Utils.StarDisplay()}</Text>}
                  value={formik.values.zipcode}
                  onChangeText={formik.handleChange('zipcode')}
                  onBlur={formik.handleBlur('zipcode')}
                  error={formik.touched.zipcode && !!formik.errors.zipcode}
                  mode="outlined"
                  keyboardType="numeric"
                  maxLength={6}
                  style={styles.input}
                  outlineStyle={{ borderRadius: 10 }}
                  dense
                />
                {formik.touched.zipcode && formik.errors.zipcode && (
                  <Text style={styles.errorText}>{formik.errors.zipcode as string}</Text>
                )}
              </View>

              <View style={{ flex: 1, marginLeft: 8 }}>
                <TextInput
                  label={<Text>{t.city} {Utils.StarDisplay()}</Text>}
                  value={formik.values.city}
                  onChangeText={formik.handleChange('city')}
                  onBlur={formik.handleBlur('city')}
                  error={formik.touched.city && !!formik.errors.city}
                  mode="outlined"
                  style={styles.input}
                  outlineStyle={{ borderRadius: 10 }}
                  dense
                />
                {formik.touched.city && formik.errors.city && (
                  <Text style={styles.errorText}>{formik.errors.city as string}</Text>
                )}
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.fieldLabel}>{t.state} {Utils.StarDisplay()}</Text>
              <CustomDropdown
                options={(states || []).map((s: any) => ({ label: s.label, value: s.value }))}
                value={formik.values.state}
                onSelect={(val) => formik.setFieldValue('state', val)}
                placeholder={t.select_state}
                searchable
                dense
                containerStyle={{ marginVertical: 0 }}
              />
              {formik.touched.state && formik.errors.state && (
                <Text style={styles.errorText}>{formik.errors.state as string}</Text>
              )}
            </View>

            <TextInput
              label={<Text>{t.phone_no} {Utils.StarDisplay()}</Text>}
              value={formik.values.phone_no}
              onChangeText={formik.handleChange('phone_no')}
              onBlur={formik.handleBlur('phone_no')}
              error={formik.touched.phone_no && !!formik.errors.phone_no}
              mode="outlined"
              keyboardType="phone-pad"
              maxLength={10}
              style={styles.input}
              outlineStyle={{ borderRadius: 10 }}
              dense
            />
            {formik.touched.phone_no && formik.errors.phone_no && (
              <Text style={styles.errorText}>{formik.errors.phone_no as string}</Text>
            )}
          </Surface>
        </ScrollView>
      </KeyboardAvoidingView>
    </PageContainer >
  );
};

export default VendorAddressFormScreen;
