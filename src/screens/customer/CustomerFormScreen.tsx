import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Switch as RNSwitch, KeyboardAvoidingView, Platform } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { TextInput, Surface, HelperText } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFormik } from 'formik';
import Toast from 'react-native-toast-message';

import {
  AppDispatch,
  RootState,
  currentScreenLangData,
  userTheme,
  fetchSingleCustomer,
  createCustomer,
  updateCustomer,
  clearSingleCustomer,
  fetchCustomerList,
  setGlobalLoading,
  selectUser,
  GetValidationSettings,
  selectValidationSettings,
  clearValidationSettings,
} from '@store';
import { fetchDueIntervals } from '../company/companySlice';
import Utils from '@/src/constants/utils';
import { theme } from '@theme';
import PageContainer from '@components/PageContainer';
import Breadcrumb from '@components/Breadcrumb';
import ROUTES from '@constants/route-constants';
import SegmentedControl from '@/src/components/SegmentedControl';
import { getCustomerValidationSchema } from '@/src/constants/validations';
import { CommonStyles as styles } from '@/src/styles/common-styles';
import ChargesConfiguration from './components/ChargesConfiguration';
import useGSTINVerifier from '@/src/hooks/useGSTINVerifier';
import { DEFAULT_PAGINATION } from '@/src/constants/common-constants';
import CustomFileUpload from '@components/CustomFileUpload';
import useFileUpload from '@/src/hooks/useFileUpload';
import { fetchCustomerUploads, deleteCustomerUpload, selectCustomerUploads } from './customerSlice';
import CustomDropdown from '@components/CustomDropdown';
import { getActiveCustomerCategories, selectActiveCustomerCategories, selectActiveCustomerCategoriesLoading } from '../customer_category/customerCategorySlice';

const CustomerFormScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const isEdit = !!id;

  const t: any = useSelector(currentScreenLangData('customers')) || {};
  const c: any = useSelector(currentScreenLangData('common')) || {};
  const selectedTheme = useSelector(userTheme);

  const validationSettings = useSelector(selectValidationSettings);

  const singleCustomer = useSelector((state: RootState) => state.customer.customer.data);
  const customerLoading = useSelector((state: RootState) => state.customer.customer.isLoading);

  const [isSubmitLoading, setIsSubmitLoading] = useState(false);
  const [panMismatch, setPanMismatch] = useState(false);

  const user = useSelector(selectUser);
  const companyId = user?.default_company_id || 0;
  const valSettings = useSelector(selectValidationSettings);

  const validationSchema = React.useMemo(() => {
    return getCustomerValidationSchema(valSettings);
  }, [valSettings]);

  const { gstinValidating, gstinVerified, gstinChecked, extractedPan, verifyGSTIN, resetVerification } = useGSTINVerifier();

  const {
    localFiles,
    pickFiles,
    pickImages,
    removeLocalFile,
    handleUpload,
    downloadFile,
  } = useFileUpload('customer');

  const backendFiles = useSelector(selectCustomerUploads) || [];
  const customerCategories = useSelector(selectActiveCustomerCategories);
  const customerCategoriesLoading = useSelector(selectActiveCustomerCategoriesLoading);

  useEffect(() => {
    const init = async () => {
      dispatch(fetchDueIntervals());
      dispatch(getActiveCustomerCategories());
      if (companyId) {
        dispatch(GetValidationSettings(companyId));
      }
      if (isEdit && id) {
        dispatch(setGlobalLoading(true));
        try {
          await dispatch(fetchSingleCustomer(id as string));
          await dispatch(fetchCustomerUploads(id as string));
        } finally {
          dispatch(setGlobalLoading(false));
        }
      }
    }
    init();
  }, [isEdit, id, dispatch, companyId]);

  useEffect(() => {
    if (isEdit && singleCustomer?.gstin) {
      verifyGSTIN(singleCustomer.gstin);
    } else {
      resetVerification();
    }
  }, [isEdit, singleCustomer]);

  useEffect(() => {
    return () => {
      dispatch(clearSingleCustomer());
      dispatch(clearValidationSettings());
      resetVerification();
      formik.resetForm();
    };
  }, [dispatch]);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      customer_name: singleCustomer?.customer_name || '',
      phone_no: singleCustomer?.phone_no || '',
      entity_type: singleCustomer?.entity_type || 'Individual',
      gstin: singleCustomer?.gstin || '',
      aadhar_no: singleCustomer?.aadhar_no || '',
      pan_no: singleCustomer?.pan_no || '',
      msme_number: singleCustomer?.msme_number || '',
      discount: !!singleCustomer?.discount,
      is_commission_person: isEdit ? (singleCustomer?.is_commission_person ? !!singleCustomer.is_commission_person : false) : false,
      commission_value: isEdit ? (singleCustomer?.commission_value !== undefined && singleCustomer?.commission_value !== null ? String(singleCustomer.commission_value) : '') : '',
      commission_role: isEdit ? (singleCustomer?.commission_role || '') : '',
      customer_category_id: isEdit ? (singleCustomer?.customer_category_id || null) : null,
      // Charges Config
      due_date_charges: singleCustomer?.due_date_charges || 5,
      due_date_interval_id: singleCustomer?.due_date_interval_id || null,
      is_compound_interest: singleCustomer?.is_compound_interest || 0,
    },
    validationSchema: validationSchema,
    onSubmit: async (values: any): Promise<void> => {
      if (gstinValidating) {
        Toast.show({ type: 'info', text1: 'GSTIN verification is in progress. Please wait.' });
        return;
      }

      const gstinValue = values.gstin || '';
      if (gstinValue && !gstinVerified) {
        Toast.show({ type: 'error', text1: 'Please verify GSTIN to proceed.' });
        return;
      }

      if (panMismatch) {
        Toast.show({ type: 'error', text1: 'PAN does not match GSTIN. Please correct the PAN number.' });
        return;
      }

      if (values.is_commission_person && (!values.commission_value || parseFloat(values.commission_value) < 0 || parseFloat(values.commission_value) > 100)) {
        Toast.show({ type: 'error', text1: 'Please enter a valid commission percentage between 0 and 100.' });
        return;
      }

      try {
        dispatch(setGlobalLoading(true));
        setIsSubmitLoading(true);
        const payload = {
          ...values,
          discount: !!values.discount,
          is_commission_person: !!values.is_commission_person,
          commission_value: values.is_commission_person ? (parseFloat(values.commission_value?.toString() || '0') || 0) : 0,
          commission_role: values.is_commission_person ? (values.commission_role || '') : '',
          due_date_charges: parseFloat(values.due_date_charges?.toString() || '0') || 0,
        };

        const res: any = isEdit
          ? await dispatch(updateCustomer({ id: id as string, data: payload }))
          : await dispatch(createCustomer(payload));

        if (createCustomer.fulfilled.match(res) || updateCustomer.fulfilled.match(res)) {
          const customerId = isEdit ? (id as string) : (res.payload?.data?.customer_id || res.payload?.customer_id);
          if (customerId) {
            await handleUpload(customerId);
          }
          Toast.show({ type: 'success', text1: isEdit ? 'Customer updated successfully' : 'Customer created successfully' });
          await dispatch(fetchCustomerList(DEFAULT_PAGINATION));
          router.back();
        } else {
          const error = typeof (res?.payload) === 'string' ? res?.payload : (res?.payload?.message || 'Action failed');
          Toast.show({ type: 'error', text1: String(error) });
        }
      } catch (error: any) {
        Toast.show({ type: 'error', text1: error.message || 'An error occurred' });
      } finally {
        setIsSubmitLoading(false);
        dispatch(setGlobalLoading(false));
      }
      return;
    },
  });

  const breadcrumbPaths = [
    { label: t.master || 'Master', route: ROUTES.MAIN.DASHBOARD },
    { label: t.customers || 'Customers', route: ROUTES.MAIN.CUSTOMER },
    { label: isEdit ? t.edit_customer : t.new_customer },
  ];

  if (customerLoading && isEdit) {
    return (
      <View style={[styles.screenContainer, styles.centerContent]}>
        <ActivityIndicator size="large" color={selectedTheme.primary} />
      </View>
    );
  }

  return (
    <PageContainer
      title={isEdit ? t.edit_customer : t.new_customer}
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

          {/* Primary Info Card */}
          <Surface style={styles.card} elevation={1}>
            <Text style={styles.cardTitle}>{t.customer_add || 'Customer Info'}</Text>

            <View style={styles.formGroup}>
              <Text style={styles.fieldLabel}>{t.entity_type}{Utils.StarDisplay()}</Text>
              <SegmentedControl
                options={[
                  { label: t.individual, value: 'Individual' },
                  { label: t.company, value: 'Company' }
                ]}
                value={formik.values.entity_type}
                onSelect={(val) => formik.setFieldValue('entity_type', val)}
                containerStyle={{ height: 38 }}
              />
            </View>

            <TextInput
              label={<Text>{t.customer_name} {Utils.StarDisplay()}</Text>}
              value={formik.values.customer_name}
              onChangeText={formik.handleChange('customer_name')}
              onBlur={formik.handleBlur('customer_name')}
              error={formik.touched.customer_name && !!formik.errors.customer_name}
              mode="outlined"
              style={styles.input}
              dense
            />
            {formik.touched.customer_name && formik.errors.customer_name && (
              <HelperText type="error">{formik.errors.customer_name as string}</HelperText>
            )}

            <TextInput
              label={<Text>{t.customer_number} {Utils.StarDisplay()}</Text>}
              value={formik.values.phone_no}
              onChangeText={formik.handleChange('phone_no')}
              onBlur={formik.handleBlur('phone_no')}
              error={formik.touched.phone_no && !!formik.errors.phone_no}
              mode="outlined"
              keyboardType="phone-pad"
              maxLength={10}
              style={styles.input}
              dense
            />
            {formik.touched.phone_no && formik.errors.phone_no && (
              <HelperText type="error">{formik.errors.phone_no as string}</HelperText>
            )}

            <View style={styles.formGroup}>
              <Text style={styles.fieldLabel}>{t.customer_category || 'Customer Category'}</Text>
              <CustomDropdown
                options={customerCategories}
                optionLabel="category_name"
                optionValue="customer_category_id"
                value={formik.values.customer_category_id}
                onSelect={(val: any) => formik.setFieldValue('customer_category_id', (typeof val === 'object' && val !== null ? val.value : val) ?? null)}
                placeholder={t.select_customer_category || 'Select Customer Category'}
                loading={customerCategoriesLoading}
                searchable
                showClear
                dense
                containerStyle={{ marginVertical: 0 }}
              />
            </View>
          </Surface>

          {/* Taxation Info Card */}
          <Surface style={styles.card} elevation={1}>
            <Text style={styles.cardTitle}>{t.taxation_info || 'Taxation Info'}</Text>

            <View style={styles.formGroup}>
              <TextInput
                label={<Text>{t.aadhar_no} {valSettings?.customer?.aadhar === 1 && Utils.StarDisplay()}</Text>}
                value={formik.values.aadhar_no}
                onChangeText={formik.handleChange('aadhar_no')}
                onBlur={formik.handleBlur('aadhar_no')}
                error={formik.touched.aadhar_no && !!formik.errors.aadhar_no}
                mode="outlined"
                keyboardType="numeric"
                maxLength={12}
                style={styles.input}
                dense
              />
              {formik.touched.aadhar_no && formik.errors.aadhar_no && (
                <HelperText type="error">{formik.errors.aadhar_no as string}</HelperText>
              )}
            </View>

            <View style={styles.formGroup}>
              <TextInput
                label={<Text>{t.gstin} {valSettings?.customer?.gstin === 1 && Utils.StarDisplay()}</Text>}
                value={formik.values.gstin}
                onChangeText={(val) => {
                  const upperVal = val.toUpperCase();
                  formik.setFieldValue('gstin', upperVal);
                  verifyGSTIN(upperVal, (pan) => {
                    formik.setFieldValue('pan_no', pan);
                  });
                }}
                onBlur={formik.handleBlur('gstin')}
                error={formik.touched.gstin && !!formik.errors.gstin}
                mode="outlined"
                maxLength={15}
                placeholder={t.enter_gstin}
                style={styles.input}
                right={gstinValidating ? <TextInput.Icon icon={() => <ActivityIndicator size="small" color={selectedTheme.primary} />} /> : null}
                dense
              />
              {gstinChecked && gstinVerified && (
                <Text style={styles.verifiedText}>GSTIN verified successfully</Text>
              )}
              {gstinChecked && !gstinVerified && formik.values.gstin?.length === 15 && (
                <Text style={styles.errorText}>GSTIN verification failed</Text>
              )}
              {formik.touched.gstin && formik.errors.gstin && (
                <HelperText type="error">{formik.errors.gstin as string}</HelperText>
              )}
            </View>

            <View style={styles.formGroup}>
              <TextInput
                label={<Text>{t.pan_no} {valSettings?.customer?.pan === 1 && Utils.StarDisplay()}</Text>}
                value={formik.values.pan_no}
                onChangeText={(val) => {
                  const upper = val.toUpperCase();
                  formik.setFieldValue('pan_no', upper);
                  // If GSTIN was verified, check that PAN still matches
                  if (extractedPan) {
                    setPanMismatch(upper.length > 0 && upper !== extractedPan);
                  }
                }}
                onBlur={formik.handleBlur('pan_no')}
                error={(formik.touched.pan_no && !!formik.errors.pan_no) || panMismatch}
                mode="outlined"
                autoCapitalize="characters"
                maxLength={10}
                style={styles.input}
                dense
              />
              {extractedPan && formik.values.pan_no === extractedPan && (
                <HelperText type="info" style={{ color: '#2E7D32' }}>
                  PAN auto-filled from GSTIN
                </HelperText>
              )}
              {panMismatch && (
                <HelperText type="error">
                  PAN does not match GSTIN number
                </HelperText>
              )}
              {!panMismatch && formik.touched.pan_no && formik.errors.pan_no && (
                <HelperText type="error">{formik.errors.pan_no as string}</HelperText>
              )}
            </View>

            <View style={styles.formGroup}>
              <TextInput
                label={<Text>{t.udyam_no || 'MSME/Udyam Registration Number'} {valSettings?.customer?.msme === 1 && Utils.StarDisplay()}</Text>}
                value={formik.values.msme_number}
                onChangeText={(val) => {
                  const upper = val.toUpperCase();
                  formik.setFieldValue('msme_number', upper);
                }}
                onBlur={formik.handleBlur('msme_number')}
                error={formik.touched.msme_number && !!formik.errors.msme_number}
                mode="outlined"
                placeholder="UDYAM-XX-00-0000000"
                style={styles.input}
                dense
              />
              {formik.touched.msme_number && formik.errors.msme_number && (
                <HelperText type="error">{formik.errors.msme_number as string}</HelperText>
              )}
            </View>

            <View style={styles.rowSpaceBetween}>
              <Text style={styles.fieldLabel}>{t.discount}</Text>
              <RNSwitch
                value={formik.values.discount}
                onValueChange={(val) => { formik.setFieldValue('discount', val); }}
                trackColor={{ false: '#E5E7EB', true: `${selectedTheme.primary}50` }}
                thumbColor={formik.values.discount ? selectedTheme.primary : '#9CA3AF'}
              />
            </View>

            {/* Commission Agent Section */}
            <View style={[styles.rowSpaceBetween, { marginTop: 12 }]}>
              <Text style={styles.fieldLabel}>{t.commission_agent || 'Commission Agent'}</Text>
              <RNSwitch
                value={formik.values.is_commission_person}
                onValueChange={(val) => {
                  formik.setFieldValue('is_commission_person', val);
                  if (!val) {
                    formik.setFieldValue('commission_value', '');
                    formik.setFieldValue('commission_role', '');
                  }
                }}
                trackColor={{ false: '#E5E7EB', true: `${selectedTheme.primary}50` }}
                thumbColor={formik.values.is_commission_person ? selectedTheme.primary : '#9CA3AF'}
              />
            </View>

            {formik.values.is_commission_person && (
              <View style={{ marginTop: 12, gap: 12 }}>
                <View style={styles.formGroup}>
                  <TextInput
                    label={<Text>{t.commission_percentage || 'Commission %'} {Utils.StarDisplay()}</Text>}
                    value={formik.values.commission_value?.toString()}
                    onChangeText={(val) => formik.setFieldValue('commission_value', val)}
                    onBlur={formik.handleBlur('commission_value')}
                    error={formik.touched.commission_value && !!formik.errors.commission_value}
                    keyboardType="decimal-pad"
                    mode="outlined"
                    placeholder="0.00"
                    style={styles.input}
                    dense
                  />
                  {formik.touched.commission_value && formik.errors.commission_value && (
                    <HelperText type="error">{formik.errors.commission_value as string}</HelperText>
                  )}
                </View>

                <View style={styles.formGroup}>
                  <TextInput
                    label={<Text>{t.commission_role || 'Commission Role'}</Text>}
                    value={formik.values.commission_role}
                    onChangeText={(val) => formik.setFieldValue('commission_role', val)}
                    onBlur={formik.handleBlur('commission_role')}
                    mode="outlined"
                    placeholder="e.g. Sales Agent, Broker"
                    style={styles.input}
                    dense
                  />
                </View>
              </View>
            )}
          </Surface>

          {/* Attachments Section */}
          <CustomFileUpload
            backendFiles={isEdit ? backendFiles : []}
            localFiles={localFiles}
            onPickFiles={pickFiles}
            onPickImages={pickImages}
            onRemoveLocal={removeLocalFile}
            onBackendDeleteSuccess={() => {
              if (id) {
                dispatch(fetchCustomerUploads(id as string));
              }
            }}
            onDownloadFile={downloadFile}
            deleteAction={deleteCustomerUpload}
            title={c.attachments || "Attachments"}
          />

          {/* Charges Configuration Component */}
          <Surface style={styles.card} elevation={1}>
            <ChargesConfiguration formik={formik} />
          </Surface>

        </ScrollView>
      </KeyboardAvoidingView>
    </PageContainer>
  );
};



export default CustomerFormScreen;
