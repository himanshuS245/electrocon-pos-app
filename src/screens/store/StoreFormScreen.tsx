import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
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
  fetchSingleStore,
  createNewStoreAction,
  updateStoreAction,
  selectSingleStore,
  selectSingleStoreLoading,
  companiesList,
  fetchAllAccountsForCompany,
  clearAccountsLocally,
  fetchStoresPagination,
  fetchCompanies,
  clearSingleStore,
  accountsList,
  accountsListLoading,
  setGlobalLoading,
} from '@store';
import { theme } from '@theme';
import PageContainer from '@components/PageContainer';
import Breadcrumb from '@components/Breadcrumb';
import ROUTES from '@constants/route-constants';
import CustomDropdown from '@/src/components/CustomDropdown';
import { DEFAULT_PAGINATION } from '@/src/constants/common-constants';
import { createValidationSchema, customerGstin } from '@/src/constants/validations';
import useGSTINVerifier, { getCompanyGstins, getDefaultCompanyGstin } from '@/src/hooks/useGSTINVerifier';
import AccountDisplay from '@/src/components/AccountDisplay';
import { CommonStyles } from '@/src/styles/common-styles';

const StoreFormScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const isEdit = !!id;

  const t: any = useSelector(currentScreenLangData('store')) || {};
  const c: any = useSelector(currentScreenLangData('common')) || {};
  const selectedTheme = useSelector(userTheme);

  const storeDetail = useSelector(selectSingleStore);
  const loading = useSelector(selectSingleStoreLoading);
  const companies = useSelector(companiesList) || [];
  const accounts = useSelector(accountsList) || [];
  const accountsLoading = useSelector(accountsListLoading);

  const { gstinValidating, gstinVerified, setGstinVerified, setGstinChecked, resetVerification } = useGSTINVerifier();

  const storeSchema = createValidationSchema(["store_name", "type", "company_id", "stock_account_id"]).shape({
    gstin: customerGstin,
  });

  const onSubmit = async (values: any) => {
    if (gstinValidating) {
      Toast.show({ type: 'info', text1: 'Please wait for GSTIN verification' });
      return;
    }

    if (!gstinVerified && values.gstin) {
      Toast.show({ type: 'error', text1: 'Please verify GSTIN' });
      return;
    }

    try {
      dispatch(setGlobalLoading(true));
      let res;
      if (isEdit) {
        res = await dispatch(updateStoreAction({ id: id as string, data: values }));
      } else {
        res = await dispatch(createNewStoreAction(values));
      }

      if (res.meta.requestStatus === 'fulfilled') {
        Toast.show({ type: 'success', text1: isEdit ? 'Store updated successfully' : 'Store created successfully' });

        if (!isEdit) {
          const newStoreId = (res.payload as any)?.data?.store_id || (res.payload as any)?.data?.[0]?.store_id;
          router.replace({
            pathname: ROUTES.MAIN.STORE_LOCATION_FORM,
            params: { storeId: newStoreId, storeName: values.store_name }
          } as any);
        } else {
          router.replace(ROUTES.MAIN.STORE as any);
          dispatch(fetchStoresPagination(DEFAULT_PAGINATION));
        }
      } else {
        const error = typeof (res?.payload) === 'string' ? res?.payload : (res?.payload?.message || 'Failed to save store');
        Toast.show({ type: 'error', text1: String(error) });
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.message });
    } finally {
      dispatch(setGlobalLoading(false));
    }
  };

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      store_name: storeDetail?.store_name || '',
      type: storeDetail?.type || '',
      gstin: storeDetail?.gstin || '',
      company_id: storeDetail?.company_id || '',
      stock_account_id: storeDetail?.stock_account_id || null,
    },
    validationSchema: storeSchema,
    onSubmit,
  });

  // Handle Company Selection
  const handleCompanyChange = (companyId: any) => {
    formik.setFieldValue('company_id', companyId);
    formik.setFieldValue('stock_account_id', null);
    dispatch(clearAccountsLocally());

    const selectedCompany = companies.find((c: any) => c.company_id === companyId);
    if (selectedCompany) {
      const defaultGstin = getDefaultCompanyGstin(selectedCompany);
      formik.setFieldValue('gstin', defaultGstin);
      if (defaultGstin) {
        setGstinVerified(true);
        setGstinChecked(true);
      } else {
        resetVerification();
      }
      dispatch(fetchAllAccountsForCompany({ company_id: companyId, status: 2 }));
    } else {
      formik.setFieldValue('gstin', '');
      resetVerification();
    }
  };

  useEffect(() => {
    const init = async () => {
      if (id) {
        dispatch(setGlobalLoading(true));
        try {
          await dispatch(fetchSingleStore(id as string));
        } finally {
          dispatch(setGlobalLoading(false));
        }
      }
      dispatch(fetchCompanies());
    };
    init();
  }, [id]);

  useEffect(() => {
    if (isEdit && storeDetail?.company_id) {
      dispatch(fetchAllAccountsForCompany({ company_id: storeDetail.company_id, status: 2 }));
      if (storeDetail.gstin) {
        setGstinVerified(true);
        setGstinChecked(true);
      } else {
        resetVerification();
      }
    } else {
      resetVerification();
    }
  }, [isEdit, storeDetail]);

  useEffect(() => {
    return () => {
      dispatch(clearSingleStore());
      formik.resetForm();
    };
  }, [dispatch]);

  const companyOptions = companies.map((comp: any) => ({
    label: comp.company_name,
    value: comp.company_id,
    gstin: comp.gstin,
    gstins: getCompanyGstins(comp),
  }));

  const selectedCompany = companies.find((c: any) => c.company_id === formik.values.company_id);
  const gstinOptions = useMemo(() => {
    const opts = getCompanyGstins(selectedCompany).map((g) => ({
      label: `${g.gstin}${g.is_default ? ` (${t.default || 'Default'})` : ''}`,
      value: g.gstin,
    }));
    if (formik.values.gstin && !opts.some((o) => o.value === formik.values.gstin)) {
      opts.unshift({ label: formik.values.gstin, value: formik.values.gstin });
    }
    return opts;
  }, [selectedCompany, formik.values.gstin, t.default]);
  const typeOptions = [
    { label: 'Warehouse', value: 'warehouse' },
    { label: 'Branch', value: 'branch' },
  ];
  const accountOptions = accounts.map((acc: any) => ({
    label: acc.account_name,
    value: acc.account_id,
    number: acc.account_number,
  }));

  const breadcrumbPaths = [
    { label: t.master, route: ROUTES.MAIN.DASHBOARD },
    { label: t.stores, route: ROUTES.MAIN.STORE },
    { label: isEdit ? c.edit : c.add },
  ];

  if (loading && isEdit) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={selectedTheme.primary} />
      </View>
    );
  }

  return (
    <PageContainer
      title={isEdit ? t.edit_store : t.new_store}
      onSubmit={formik.handleSubmit}
      isSubmitLoading={formik.isSubmitting}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Breadcrumb paths={breadcrumbPaths} />

          <Surface style={styles.card} elevation={1}>
            <Text style={styles.cardTitle}>{t.store_info}</Text>

          <View style={CommonStyles.formGroupLarge}>
              <Text style={CommonStyles.fieldLabel}>{t.company}</Text>
              <CustomDropdown
                options={companyOptions}
                value={formik.values.company_id}
                onSelect={handleCompanyChange}
                placeholder={t.select_company}
                searchable
                disabled={isEdit}
                dense
                containerStyle={{ marginVertical: 0 }}
              />
              {formik.touched.company_id && formik.errors.company_id && (
                <HelperText type="error">{formik.errors.company_id as string}</HelperText>
              )}
            </View>

            <TextInput
              label={t.store_name}
              value={formik.values.store_name}
              onChangeText={formik.handleChange('store_name')}
              onBlur={formik.handleBlur('store_name')}
              error={formik.touched.store_name && !!formik.errors.store_name}
              mode="outlined"
              style={[styles.input, { marginBottom: 6 }]}
              dense
            />
            {formik.touched.store_name && formik.errors.store_name && (
              <HelperText type="error">{formik.errors.store_name as string}</HelperText>
            )}

          <View style={CommonStyles.formGroupLarge}>
              <Text style={CommonStyles.fieldLabel}>{t.type}</Text>
              <CustomDropdown
                options={typeOptions}
                value={formik.values.type}
                onSelect={(val) => formik.setFieldValue('type', val)}
                placeholder={t.select_type}
                dense
                containerStyle={{ marginVertical: 0 }}
              />
              {formik.touched.type && formik.errors.type && (
                <HelperText type="error">{formik.errors.type as string}</HelperText>
              )}
            </View>

          <View style={CommonStyles.formGroupLarge}>
              <Text style={CommonStyles.fieldLabel}>{t.default_stock_account || 'Default Stock Account'}</Text>
              <CustomDropdown
                options={accountOptions}
                value={formik.values.stock_account_id}
                onSelect={(val) => formik.setFieldValue('stock_account_id', val)}
                placeholder={t.select_default_stock_account}
                searchable
                loading={accountsLoading}
                disabled={!formik.values.company_id || accountsLoading}
                renderItem={(item) => <AccountDisplay name={item.label} number={(item as any).number} />}
                dense
                containerStyle={{ marginVertical: 0 }}
              />
              {formik.touched.stock_account_id && formik.errors.stock_account_id && (
                <HelperText type="error">{formik.errors.stock_account_id as string}</HelperText>
              )}
            </View>

            <View style={[CommonStyles.formGroup, { marginBottom: 6 }]}>
              <Text style={CommonStyles.fieldLabel}>{t.gstin}</Text>
              <CustomDropdown
                options={gstinOptions}
                value={formik.values.gstin}
                onSelect={(val) => {
                  const chosen = val || '';
                  formik.setFieldValue('gstin', chosen);
                  setGstinVerified(Boolean(chosen));
                  setGstinChecked(Boolean(chosen));
                }}
                placeholder={t.select_gstin || 'Select GSTIN'}
                searchable
                showClear
                clearValue=""
                disabled={!formik.values.company_id}
                dense
                containerStyle={{ marginVertical: 0 }}
              />
              {formik.touched.gstin && formik.errors.gstin && (
                <HelperText type="error">{formik.errors.gstin as string}</HelperText>
              )}
            </View>
          </Surface>
        </ScrollView>
      </KeyboardAvoidingView>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, ...CommonStyles.centerContent },
  scrollContent: { ...CommonStyles.screenContent, paddingBottom: 150 },
  card: { ...CommonStyles.formCard },
  cardTitle: { ...CommonStyles.cardTitle },
  input: { ...CommonStyles.input },
});

export default StoreFormScreen;
