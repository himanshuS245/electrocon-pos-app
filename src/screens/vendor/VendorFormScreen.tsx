import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { TextInput, Surface, HelperText, Checkbox } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import BottomModal from '@components/BottomModal';
import userService from '../user/userService';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFormik } from 'formik';
import Toast from 'react-native-toast-message';

import {
  AppDispatch,
  currentScreenLangData,
  fetchTermsConditionByType,
  getAllTerms,
  getAllTermsLoading,
  userTheme,
  setGlobalLoading,
  selectUser,
  GetValidationSettings,
  selectValidationSettings,
  clearValidationSettings,
} from '@store';
import {
  getSingleVendor,
  createNewVendor,
  editVendor,
  clearSingleVendor,
  getAllVendorsPagination,
  single_vendor,
  single_vendor_loading,
} from './vendorSlice';
import Utils from '@/src/constants/utils';
import { theme } from '@theme';
import PageContainer from '@components/PageContainer';
import Breadcrumb from '@components/Breadcrumb';
import ROUTES from '@constants/route-constants';
import SegmentedControl from '@/src/components/SegmentedControl';
import CustomDropdown from '@/src/components/CustomDropdown';
import { getVendorSchema } from '@/src/constants/validations';
import useGSTINVerifier from '@/src/hooks/useGSTINVerifier';
import useIFSCVerifier from '@/src/hooks/useIFSCVerifier';
import { DEFAULT_PAGINATION } from '@/src/constants/common-constants';
import { CommonStyles as styles } from '@/src/styles/common-styles';
import CustomFileUpload from '@components/CustomFileUpload';
import useFileUpload from '@/src/hooks/useFileUpload';
import { fetchVendorUploads, deleteVendorUpload, selectVendorUploads } from './vendorSlice';

const VendorFormScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const isEdit = !!id;

  const t: any = useSelector(currentScreenLangData('vendors')) || {};
  const c: any = useSelector(currentScreenLangData('common')) || {};
  const selectedTheme = useSelector(userTheme);

  const singleVendor = useSelector(single_vendor);
  const vendorLoading = useSelector(single_vendor_loading);
  const vendorTerms = useSelector(getAllTerms);
  const termsLoading = useSelector(getAllTermsLoading);

  const validationSettings = useSelector(selectValidationSettings);
  const vendorSchema = useMemo(() => getVendorValidationSchema(validationSettings), [validationSettings]);
  const vs = validationSettings?.vendor || {};

  const [isSubmitLoading, setIsSubmitLoading] = useState(false);
  const [panMismatch, setPanMismatch] = useState(false);

  // Store-specific vendor (same picker as the user form). No store selected = available to all stores.
  const [storeModalVisible, setStoreModalVisible] = useState(false);
  const [companiesWithStores, setCompaniesWithStores] = useState<any[]>([]);
  const [selectedStores, setSelectedStores] = useState<string[]>([]);
  const allStores = useMemo(() => companiesWithStores.flatMap((company) => company.stores || []), [companiesWithStores]);

  useEffect(() => {
    // loaded up front so the selected store names can be shown on the form
    userService.getCompaniesWithStores()
      .then((res: any) => setCompaniesWithStores(res?.data || res || []))
      .catch((error: any) => console.error('Error fetching companies with stores:', error));
  }, []);

  const toggleStore = (storeId: string) => {
    setSelectedStores((prev) =>
      prev.includes(storeId) ? prev.filter((sid) => sid !== storeId) : [...prev, storeId]
    );
  };

  const user = useSelector(selectUser);
  const companyId = user?.default_company_id || 0;
  const valSettings = useSelector(selectValidationSettings);

  const validationSchema = React.useMemo(() => {
    return getVendorSchema(valSettings);
  }, [valSettings]);

  const { gstinValidating, gstinVerified, gstinChecked, extractedPan, verifyGSTIN, resetVerification: resetGSTIN } = useGSTINVerifier();
  const { ifscValidating, ifscVerified, ifscChecked, bankData, verifyIFSC, resetVerification: resetIFSC } = useIFSCVerifier();

  const {
    localFiles,
    pickFiles,
    pickImages,
    removeLocalFile,
    handleUpload,
    downloadFile,
  } = useFileUpload('vendor');

  const backendFiles = useSelector(selectVendorUploads) || [];

  useEffect(() => {
    if (isEdit && singleVendor?.gstin) {
      verifyGSTIN(singleVendor.gstin);
    } else if (!isEdit) {
      resetGSTIN();
    }
  }, [isEdit, singleVendor?.gstin, verifyGSTIN, resetGSTIN]);

  useEffect(() => {
    if (isEdit && singleVendor?.ifsc_code) {
      verifyIFSC(singleVendor.ifsc_code);
    } else if (!isEdit) {
      resetIFSC();
    }
  }, [isEdit, singleVendor?.ifsc_code, verifyIFSC, resetIFSC]);

  useEffect(() => {
    dispatch(fetchTermsConditionByType("Vendor"));
    if (companyId) {
      dispatch(GetValidationSettings(companyId));
    }
    if (isEdit && id) {
      dispatch(fetchVendorUploads(id as any));
    }
  }, [isEdit, id, dispatch, companyId]);

  useEffect(() => {
    return () => {
      dispatch(clearSingleVendor());
      dispatch(clearValidationSettings());
      resetGSTIN();
      resetIFSC();
      formik.resetForm();
    };
  }, [dispatch, resetGSTIN, resetIFSC]);

  // Fetch validation settings on mount
  useEffect(() => {
    const fetchSettings = async () => {
      const user = await Utils.getStoredUser();
      if (user?.default_company_id) {
        dispatch(GetValidationSettings(user.default_company_id));
      }
    };
    fetchSettings();
  }, [dispatch]);

  // Auto-fill bank name when IFSC is verified
  useEffect(() => {
    if (ifscVerified && bankData?.BANK) {
      formik.setFieldValue('bank_name', bankData.BANK);
    }
  }, [ifscVerified, bankData]);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      vendor_name: singleVendor?.vendor_name || '',
      vendor_email: singleVendor?.vendor_email || '',
      entity_type: singleVendor?.entity_type || 'Individual',
      gstin: singleVendor?.gstin || '',
      pan_no: singleVendor?.pan_no || '',
      msme_number: singleVendor?.msme_number || '',
      bank_name: singleVendor?.bank_name || '',
      bank_account_no: singleVendor?.bank_account_no || '',
      ifsc_code: singleVendor?.ifsc_code || '',
      credit_limit: singleVendor?.credit_limit || 0,
      terms_id: singleVendor?.terms_id || null,
      msme_number: singleVendor?.msme_number || '',
      branches: (singleVendor?.branches || []).map(String),
    },
    validationSchema: validationSchema,
    onSubmit: async (values: any): Promise<void> => {
      if (gstinValidating || ifscValidating) {
        Toast.show({ type: 'info', text1: 'Verification in progress. Please wait.' });
        return;
      }

      if (values.gstin && !gstinVerified) {
        Toast.show({ type: 'error', text1: 'Please verify GSTIN to proceed.' });
        return;
      }

      if (panMismatch) {
        Toast.show({ type: 'error', text1: 'PAN does not match GSTIN. Please correct the PAN number.' });
        return;
      }

      try {
        dispatch(setGlobalLoading(true));
        setIsSubmitLoading(true);
        const payload = {
          ...values,
          vendor_email: (values.vendor_email).trim().toLowerCase(),
          credit_limit: parseFloat(values.credit_limit?.toString() || '0') || 0,
        };

        const res: any = isEdit
          ? await dispatch(editVendor({ id: id as any, data: payload }))
          : await dispatch(createNewVendor(payload));

        if (createNewVendor.fulfilled.match(res) || editVendor.fulfilled.match(res)) {
          const vendorId = isEdit ? id : (res.payload?.data?.vendor_id || res.payload?.vendor_id || res.payload?.id);
          if (vendorId) {
            await handleUpload(vendorId);
          }
          Toast.show({ type: 'success', text1: isEdit ? 'Vendor updated successfully' : 'Vendor created successfully' });
          await dispatch(getAllVendorsPagination(DEFAULT_PAGINATION));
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
    },
  });

  const breadcrumbPaths = [
    { label: c.master || 'Master', route: ROUTES.MAIN.DASHBOARD },
    { label: t.vendors || 'Vendors', route: ROUTES.MAIN.VENDOR },
    { label: isEdit ? t.edit_vendor : t.new_vendor },
  ];

  if (vendorLoading && isEdit) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={selectedTheme.primary} />
      </View>
    );
  }

  return (
    <PageContainer
      title={isEdit ? t.edit_vendor : t.new_vendor}
      onSubmit={formik.handleSubmit}
      isSubmitLoading={isSubmitLoading}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <ScrollView
          contentContainerStyle={[styles.screenContent, { paddingBottom: 120 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Breadcrumb paths={breadcrumbPaths} />

          {/* General Info Card */}
          <Surface style={styles.infoCard} elevation={1}>
            <Text style={styles.sectionTitle}>{t.general_info || 'General Info'}</Text>

            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>{t.entity_type}{Utils.StarDisplay()}</Text>
              <SegmentedControl
                options={[
                  { label: t.individual || 'Individual', value: 'Individual' },
                  { label: t.company || 'Company', value: 'Company' }
                ]}
                value={formik.values.entity_type}
                onSelect={(val) => formik.setFieldValue('entity_type', val)}
                containerStyle={{ height: 38 }}
              />
            </View>

            <TextInput
              label={<Text>{t.vendor_name} {Utils.StarDisplay()}</Text>}
              value={formik.values.vendor_name}
              onChangeText={formik.handleChange('vendor_name')}
              onBlur={formik.handleBlur('vendor_name')}
              error={formik.touched.vendor_name && !!formik.errors.vendor_name}
              mode="outlined"
              style={styles.input}
              dense
            />
            {formik.touched.vendor_name && formik.errors.vendor_name && (
              <HelperText type="error">{formik.errors.vendor_name as string}</HelperText>
            )}

            <TextInput
              label={<Text>{t.email} {Utils.StarDisplay()}</Text>}
              value={formik.values.vendor_email}
              onChangeText={formik.handleChange('vendor_email')}
              onBlur={formik.handleBlur('vendor_email')}
              error={formik.touched.vendor_email && !!formik.errors.vendor_email}
              mode="outlined"
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
              dense
            />
            {formik.touched.vendor_email && formik.errors.vendor_email && (
              <HelperText type="error">{formik.errors.vendor_email as string}</HelperText>
            )}
          </Surface>

          {/* Taxation Info Card */}
          <Surface style={styles.infoCard} elevation={1}>
            <Text style={styles.sectionTitle}>{t.taxation_info || 'Taxation Info'}</Text>

            <View style={styles.formGroup}>
              <TextInput
                label={<Text>{t.gstin} {valSettings?.vendor?.gstin === 1 && Utils.StarDisplay()}</Text>}
                value={formik.values.gstin}
                onChangeText={(val) => {
                  const upperVal = val.toUpperCase();
                  formik.setFieldValue('gstin', upperVal);
                  verifyGSTIN(upperVal, (pan) => {
                    formik.setFieldValue('pan_no', pan);
                    setPanMismatch(false);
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

            <TextInput
              label={<Text>{t.pan_no} {valSettings?.vendor?.pan === 1 && Utils.StarDisplay()}</Text>}
              value={formik.values.pan_no}
              onChangeText={(val) => {
                const upper = val.toUpperCase();
                formik.setFieldValue('pan_no', upper);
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

            <TextInput
              label={<Text>{t.udyam_no || 'MSME/Udyam Registration Number'} {valSettings?.vendor?.msme === 1 && Utils.StarDisplay()}</Text>}
              value={formik.values.msme_number}
              onChangeText={(val) => {
                const upper = val.toUpperCase();
                formik.setFieldValue('msme_number', upper);
              }}
              onBlur={formik.handleBlur('msme_number')}
              error={formik.touched.msme_number && !!formik.errors.msme_number}
              mode="outlined"
              placeholder="UDYAM-XX-00-0000000"
              style={[styles.input, { marginTop: 10 }]}
              dense
            />
            {formik.touched.msme_number && formik.errors.msme_number && (
              <HelperText type="error">{formik.errors.msme_number as string}</HelperText>
            )}
          </Surface>

          {/* Bank Details Card */}
          <Surface style={styles.infoCard} elevation={1}>
            <Text style={styles.sectionTitle}>{t.bank_details || 'Bank Details'}</Text>

            <View style={styles.formGroup}>
              <Text style={styles.fieldLabel}>{t.ifsc_code}</Text>
              <TextInput
                value={formik.values.ifsc_code}
                onChangeText={(val) => {
                  const upperVal = val.toUpperCase();
                  formik.setFieldValue('ifsc_code', upperVal);
                  verifyIFSC(upperVal);
                }}
                onBlur={formik.handleBlur('ifsc_code')}
                error={formik.touched.ifsc_code && !!formik.errors.ifsc_code}
                mode="outlined"
                maxLength={11}
                placeholder="e.g. SBIN0001537"
                style={styles.input}
                right={ifscValidating ? <TextInput.Icon icon={() => <ActivityIndicator size="small" color={selectedTheme.primary} />} /> : null}
                dense
              />
              {ifscChecked && ifscVerified && (
                <Text style={styles.verifiedText}>IFSC verified successfully</Text>
              )}
              {ifscChecked && !ifscVerified && formik.values.ifsc_code?.length === 11 && (
                <Text style={styles.errorText}>IFSC verification failed</Text>
              )}
              {formik.touched.ifsc_code && formik.errors.ifsc_code && (
                <HelperText type="error">{formik.errors.ifsc_code as string}</HelperText>
              )}
            </View>

            <TextInput
              label={t.bank_name}
              value={formik.values.bank_name}
              onChangeText={formik.handleChange('bank_name')}
              onBlur={formik.handleBlur('bank_name')}
              error={formik.touched.bank_name && !!formik.errors.bank_name}
              mode="outlined"
              style={styles.input}
              dense
            />
            {formik.touched.bank_name && formik.errors.bank_name && (
              <HelperText type="error">{formik.errors.bank_name as string}</HelperText>
            )}

            <TextInput
              label={t.bank_account_no}
              value={formik.values.bank_account_no}
              onChangeText={formik.handleChange('bank_account_no')}
              onBlur={formik.handleBlur('bank_account_no')}
              error={formik.touched.bank_account_no && !!formik.errors.bank_account_no}
              mode="outlined"
              keyboardType="numeric"
              style={styles.input}
              dense
            />
            {formik.touched.bank_account_no && formik.errors.bank_account_no && (
              <HelperText type="error">{formik.errors.bank_account_no as string}</HelperText>
            )}
          </Surface>

          {/* Terms & Conditions Card */}
          <Surface style={styles.infoCard} elevation={1}>
            <Text style={styles.sectionTitle}>{t.terms_and_conditions || 'Terms & Conditions'}</Text>

            <TextInput
              label={t.credit_limit}
              value={formik.values.credit_limit?.toString()}
              onChangeText={formik.handleChange('credit_limit')}
              onBlur={formik.handleBlur('credit_limit')}
              error={formik.touched.credit_limit && !!formik.errors.credit_limit}
              mode="outlined"
              keyboardType="numeric"
              style={styles.input}
              dense
            />
            {formik.touched.credit_limit && formik.errors.credit_limit && (
              <HelperText type="error">{formik.errors.credit_limit as string}</HelperText>
            )}

            <View style={styles.formGroup}>
              <Text style={styles.fieldLabel}>{t.terms_and_conditions}</Text>
              <CustomDropdown
                options={(vendorTerms || []).map((term: any) => ({
                  label: term.terms_name,
                  value: term.terms_id,
                }))}
                value={formik.values.terms_id}
                placeholder={t.select_terms_condition}
                onSelect={(val) => formik.setFieldValue('terms_id', val)}
                loading={termsLoading}
                showClear={true}
                dense
                containerStyle={{ marginVertical: 0 }}
              />
            </View>
          </Surface>

          {/* Store Card */}
          <Surface style={styles.infoCard} elevation={1}>
            <Text style={styles.sectionTitle}>{t.store || 'Store'}</Text>
            <TouchableOpacity
              style={[styles.storeSelectTrigger, { height: 40, paddingVertical: 0, paddingHorizontal: 12 }]}
              onPress={() => {
                setSelectedStores(formik.values.branches);
                setStoreModalVisible(true);
              }}
            >
              <Text style={[formik.values.branches.length > 0 ? styles.selectedText : styles.placeholderText, { fontSize: 13, flex: 1 }]} numberOfLines={1}>
                {formik.values.branches.length > 0
                  ? allStores
                    .filter((store: any) => formik.values.branches.includes(String(store.store_id)))
                    .map((store: any) => store.store_name)
                    .join(', ')
                  : (t.all_stores || 'All Stores')}
              </Text>
              <MaterialCommunityIcons name="chevron-right" size={24} color={theme.colors.secondary} />
            </TouchableOpacity>
            <HelperText type="info">{t.vendor_store_hint || 'No store selected = vendor is available to all stores'}</HelperText>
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
                dispatch(fetchVendorUploads(id as any));
              }
            }}
            onDownloadFile={downloadFile}
            deleteAction={deleteVendorUpload}
            title={c.attachments || "Attachments"}
          />

        </ScrollView>
      </KeyboardAvoidingView>

      {/* Store Selection Modal (same as the user form) */}
      <BottomModal
        visible={storeModalVisible}
        onHide={() => setStoreModalVisible(false)}
        title={t.assign_store || 'Assign Stores'}
        onSubmit={() => {
          formik.setFieldValue('branches', selectedStores);
          setStoreModalVisible(false);
        }}
        onCancel={() => setStoreModalVisible(false)}
      >
        <ScrollView style={styles.modalScroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity
            style={styles.checkRow}
            onPress={() => {
              const allIds = allStores.map((store: any) => String(store.store_id));
              setSelectedStores(selectedStores.length === allIds.length ? [] : allIds);
            }}
          >
            <Checkbox.Android
              status={allStores.length > 0 && selectedStores.length === allStores.length ? 'checked' : 'unchecked'}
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



export default VendorFormScreen;
