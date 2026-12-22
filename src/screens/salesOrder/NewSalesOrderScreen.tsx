import React, { useEffect, useState, useMemo } from 'react';
import { View, ScrollView, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useFormik } from 'formik';
import moment from 'moment';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { TextInput, Surface, Divider, Checkbox, ActivityIndicator } from 'react-native-paper';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import { useGSTINVerifier } from '../../hooks/useGSTINVerifier';
import CommonCustomerSearch from '@components/CommonCustomerSearch';

import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CustomDropdown from '@components/CustomDropdown';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { theme } from '@theme';

import {
  createSalesOrderAction,
  updateSalesOrderAction,
  fetchSingleSalesOrder,
  fetchSalesOrderList,
  fetchCustomerNameSearch,
  fetchCustomerNumberSearch,
  selectCustomerSearchResults,
  selectSingleSalesOrder,
  checkGSTAction,
  clearSalesOrderData,
} from './salesOrderSlice';
import {
  fetchAllStores,
  selectStoresGrouped,
  fetchStoreLocationsByStoreId,
  selectStoreLocation,
} from '../store/storeSlice';
import { user_company, getDefaultCompany, getSalespersonsDropdown, salespersons_list } from '../user/userSlice';
import { selectUser } from '../auth/authSlice';
import { fetchStates, selectStates, fetchCustomers, selectCustomers } from '../customer/customerSlice';
import {
  GetPendingCustomerAmount,
  GetCustomerPaymentHistory,
} from '../accounts/coa/coaSlice';
import { PartyOutstandingSummaryUI } from '@components/Partysummary/PartyOutstandingSummaryUI';
import { DEFAULT_PAGINATION } from '@/src/constants/common-constants';
import { Utils } from '@/src/services';
import { soSchema } from '@/src/constants/validations';
import ROUTES from '@/src/constants/route-constants';
import { PRICE_TYPE_OPTIONS, DEFAULT_PRICE_TYPE } from '@/src/constants/priceType';

const initialAddress = {
  street: '',
  street_line2: '',
  city: '',
  pincode: '',
  state: '',
  phone_no: '',
  store_name: '',
};

const NewSalesOrderScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { id, mode } = useLocalSearchParams<{ id?: string; mode?: 'add' | 'edit' }>();
  const isEditMode = mode === 'edit' && !!id;
  const hasFetchedRef = React.useRef(false);

  const t = useSelector(currentScreenLangData('sales')) || {} as any;
  const tc = useSelector(currentScreenLangData('common')) || {} as any;
  const te = useSelector(currentScreenLangData('purchase_enquiry')) || {} as any;

  const storesGrouped = useSelector(selectStoresGrouped) || [];
  const states = useSelector(selectStates) || [];
  const customers = useSelector(selectCustomers) || [];
  const companiesData = useSelector(user_company) || [];
  const salespersons = useSelector(salespersons_list) || [];
  const loggedInUser = useSelector(selectUser);

  const findStore = (storeId: number | null) => {
    if (!storeId) return null;
    for (const company of storesGrouped) {
      const store = company.items?.find((item: any) => item.store_id === storeId);
      if (store) return store;
    }
    return null;
  };
  const salesOrderData = useSelector(selectSingleSalesOrder);
  const customerSearchResults = useSelector(selectCustomerSearchResults) || [];
  const storeLocation = useSelector(selectStoreLocation);

  const [partyAmountData, setPartyAmountData] = useState<any>(null);
  const [paymentHistory, setPaymentHistory] = useState<any[]>([]);
  const [sameAsBilling, setSameAsBilling] = useState(false);

  const {
    gstinValidating: isGstinLoading,
    gstinVerified,
    gstinChecked,
    extractedPan,
    verifyGSTIN,
    setGstinVerified,
    resetVerification
  } = useGSTINVerifier();

  const [panMismatch, setPanMismatch] = useState(false);

  const stateOptions = useMemo(() => states.map((s: any) => ({ label: s.label, value: s.value })), [states]);
  const storeOptions = useMemo(() => {
    let flat: any[] = [];
    storesGrouped.forEach((group: any) => {
      group.items.forEach((item: any) => {
        flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
      });
    });
    return flat;
  }, [storesGrouped]);

  const salespersonOptions = useMemo(() => {
    return (salespersons || []).map((sp: any) => ({
      label: sp.full_name || `${sp.first_name || ''} ${sp.last_name || ''}`.trim() || sp.email,
      value: sp.user_id
    }));
  }, [salespersons]);

  useEffect(() => {
    dispatch(getSalespersonsDropdown());
  }, [dispatch]);

  const getInitialValues = () => {
    if (isEditMode && salesOrderData) {
      return {
        so_date: salesOrderData.so_date ? moment(salesOrderData.so_date).format("YYYY-MM-DD") : moment().format("YYYY-MM-DD"),
        due_date: salesOrderData.due_date || null,
        store_id: salesOrderData.store_id || null,
        sales_person_id: salesOrderData.sales_person_id || null,
        price_type: salesOrderData.price_type || DEFAULT_PRICE_TYPE,
        customer_id: salesOrderData.customer_id || null,
        customer_name: salesOrderData.customer_name || "",
        phone_no: salesOrderData.phone_no || "",
        gstin: salesOrderData.gstin || "",
        aadhar_no: salesOrderData.aadhar_no || "",
        pan_no: salesOrderData.pan_no || "",
        billing_address: {
          street: salesOrderData.billing_street || "",
          street_line2: salesOrderData.billing_street_line2 || "",
          city: salesOrderData.billing_city || "",
          pincode: salesOrderData.billing_pincode || "",
          state: salesOrderData.billing_state || "",
        },
        shipping_address: {
          street: salesOrderData.shipping_street || "",
          street_line2: salesOrderData.shipping_street_line2 || "",
          city: salesOrderData.shipping_city || "",
          pincode: salesOrderData.shipping_pincode || "",
          state: salesOrderData.shipping_state || "",
        },
      };
    }

    return {
      so_date: moment().format("YYYY-MM-DD"),
      due_date: null,
      store_id: null,
      sales_person_id: null,
      price_type: DEFAULT_PRICE_TYPE,
      customer_name: "",
      customer_id: null,
      phone_no: "",
      gstin: "",
      aadhar_no: "",
      pan_no: "",
      address: { ...initialAddress },
      billing_address: { ...initialAddress },
      shipping_address: { ...initialAddress },
    };
  };

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: getInitialValues(),
    validationSchema: soSchema,
    onSubmit: async (values) => {
      if (isGstinLoading) {
        Toast.show({ type: 'info', text1: 'GSTIN verification in progress. Please wait.' });
        return;
      }

      if (values.gstin && !gstinVerified && !isGstinLoading) {
        Toast.show({ type: 'error', text1: 'Invalid GSTIN. Please verify.' });
        return;
      }

      if (panMismatch) {
        Toast.show({ type: 'error', text1: 'PAN does not match GSTIN. Please correct the PAN number.' });
        return;
      }

      dispatch(setGlobalLoading(true));
      try {
        const payload = {
          ...values,
          due_date: values.due_date ? moment(values.due_date).format('YYYY-MM-DD') : null,
        };

        let res: any;
        if (isEditMode && id) {
          res = await dispatch(updateSalesOrderAction({ so_id: id, data: payload }));
        } else {
          res = await dispatch(createSalesOrderAction(payload));
        }

        if (createSalesOrderAction.fulfilled.match(res) || updateSalesOrderAction.fulfilled.match(res)) {
          const so_id = isEditMode ? id : res?.payload?.data?.so_id;
          Toast.show({ type: 'success', text1: isEditMode ? 'SO Updated successfully' : 'SO Created successfully' });
          router.replace({ pathname: ROUTES.MAIN.SALES_FORM, params: { id: so_id, mode: isEditMode ? mode : 'edit' } } as any);
          if (!isEditMode) formik.resetForm();
        } else {
          Toast.show({ type: 'error', text1: String(res.payload) || (isEditMode ? 'Error in SO Update' : 'Error in SO Submit') });
        }
      } finally {
        dispatch(setGlobalLoading(false));
      }
    },
  });

  useEffect(() => {
    const fetchPartyData = async () => {
      const { customer_id, store_id } = formik.values;
      if (customer_id) {
        let company_id = null;
        if (store_id) {
          const allStores = storesGrouped.flatMap((c: any) => c.items || []);
          const store = allStores.find((s: any) => s.store_id == store_id);
          company_id = store?.company_id;
        }

        const pendingRes = await dispatch(GetPendingCustomerAmount({ id: customer_id, company_id, store_id })) as any;
        if (GetPendingCustomerAmount.fulfilled.match(pendingRes)) {
          setPartyAmountData(pendingRes.payload?.data || {});
        } else {
          setPartyAmountData({});
        }

        const historyRes = await dispatch(GetCustomerPaymentHistory({ id: customer_id, company_id })) as any;
        if (GetCustomerPaymentHistory.fulfilled.match(historyRes)) {
          setPaymentHistory(historyRes.payload?.data || []);
        }
      } else {
        setPartyAmountData(null);
        setPaymentHistory([]);
      }
    };
    fetchPartyData();
  }, [formik.values.customer_id, formik.values.store_id, storesGrouped]);

  const resolvedFyName = useMemo(() => {
    if (isEditMode && salesOrderData) {
      return salesOrderData.fy_name || "-";
    }
    const currentStoreId = formik.values.store_id;
    if (!currentStoreId) return "-";

    const selectedStoreObj = findStore(currentStoreId);
    const selectedCompany = companiesData?.find((comp: any) => comp.company_id === selectedStoreObj?.company_id);
    return selectedCompany?.fy_name || "-";
  }, [formik.values.store_id, companiesData, storesGrouped, isEditMode, salesOrderData]);

  useEffect(() => {
    dispatch(setGlobalLoading(true));
    const promises = [
      dispatch(fetchStates()),
      dispatch(fetchAllStores()),
      dispatch(getDefaultCompany()),
    ];
    if (isEditMode && id && !hasFetchedRef.current) {
      promises.push(dispatch(fetchSingleSalesOrder(id)) as any);
      hasFetchedRef.current = true;
    }
    Promise.all(promises).finally(() => dispatch(setGlobalLoading(false)));

    return () => {
      dispatch(clearSalesOrderData());
      hasFetchedRef.current = false;
    };
  }, [dispatch, id, isEditMode]);

  useEffect(() => {
    if (isEditMode && salesOrderData) {
      if (salesOrderData.store_id) {
        dispatch(fetchStoreLocationsByStoreId({ id: salesOrderData.store_id }));
      }

      // Check if addresses are same
      const b = salesOrderData;
      const isSame = (b.billing_street || "") === (b.shipping_street || "") &&
        (b.billing_city || "") === (b.shipping_city || "") &&
        (b.billing_pincode || "") === (b.shipping_pincode || "") &&
        (b.billing_state || "") === (b.shipping_state || "");
      setSameAsBilling(isSame);
    }
  }, [isEditMode, salesOrderData]);

  const handleStoreChange = async (store_id: number | null) => {
    if (isEditMode) return;
    formik.setFieldValue('store_id', store_id);
    if (!store_id) {
      formik.setFieldValue('address', { ...initialAddress });
      return;
    }
    await dispatch(fetchStoreLocationsByStoreId({ id: store_id }));
  };

  useEffect(() => {
    if (storeLocation && !isEditMode) {
      formik.setFieldValue("address", storeLocation.billing_address);
    }
  }, [storeLocation, isEditMode]);

  const handleCustomerSelect = (customer: any) => {
    if (!customer) {
      formik.setFieldValue('customer_id', null);
      formik.setFieldValue('customer_name', '');
      formik.setFieldValue('phone_no', '');
      formik.setFieldValue('gstin', '');
      formik.setFieldValue('pan_no', '');
      formik.setFieldValue('aadhar_no', '');
      formik.setFieldValue('billing_address', { ...initialAddress });
      formik.setFieldValue('shipping_address', { ...initialAddress });
      setPartyAmountData(null);
      return;
    }

    formik.setFieldValue('customer_id', customer.customer_id);
    formik.setFieldValue('customer_name', customer.customer_name);
    formik.setFieldValue('phone_no', customer.phone_no);
    formik.setFieldValue('gstin', customer.gstin || "");
    formik.setFieldValue('pan_no', customer.pan_no || "");
    formik.setFieldValue('aadhar_no', customer.aadhar_no || "");

    if (customer.gstin) {
      verifyGSTIN(customer.gstin);
    } else {
      resetVerification();
    }

    // Address Resolution Logic matching summary.md
    const billing = customer.billing_address ?? customer.address ?? (customer.street ? {
      street: customer.street || "",
      street_line2: customer.street_line2 || "",
      city: customer.city || "",
      pincode: customer.pincode ? String(customer.pincode) : "",
      state: customer.state || "",
    } : initialAddress);

    const shipping = customer.shipping_address ?? customer.address ?? billing ?? initialAddress;

    // Normalize addresses to ensure pincode is a string for TextInput
    const normalizeAddress = (addr: any) => {
      if (!addr) return initialAddress;
      return {
        ...addr,
        pincode: addr.pincode !== undefined ? String(addr.pincode) : "",
      };
    };

    const finalBilling = normalizeAddress(billing);
    const finalShipping = normalizeAddress(shipping);

    // Replicating the "shipping_street || 'a'" fallback quirk from summary.md
    const hydratedShipping = {
      ...finalShipping,
      street: finalShipping.street || "a"
    };

    formik.setFieldValue('billing_address', finalBilling);
    formik.setFieldValue('shipping_address', hydratedShipping);
  };

  useEffect(() => {
    if (formik.values.gstin) {
      verifyGSTIN(formik.values.gstin);
    } else {
      resetVerification();
    }
  }, [formik.values.gstin]);

  useEffect(() => {
    const customerId = formik.values.customer_id;
    const storeId = formik.values.store_id;
    let companyId = null;

    if (storeId) {
      const selectedStore = storesGrouped.flatMap(c => c.items).find(s => s.store_id === storeId);
      if (selectedStore) companyId = selectedStore.company_id;
    }

    if (customerId) {
      fetchSummary(customerId, companyId, storeId);
    } else {
      setPartyAmountData(null);
    }
  }, [formik.values.customer_id, formik.values.store_id]);

  const fetchSummary = async (c_id: number | null, company_id: number | null, s_id: number | null) => {
    if (!c_id) return;

    const [resAmt, resHist] = await Promise.all([
      dispatch(GetPendingCustomerAmount({ id: c_id, company_id, store_id: s_id })),
      dispatch(GetCustomerPaymentHistory({ id: c_id, company_id })),
    ]);

    if (GetPendingCustomerAmount.fulfilled.match(resAmt)) {
      setPartyAmountData(resAmt.payload?.data || {});
    }
    if (GetCustomerPaymentHistory.fulfilled.match(resHist)) {
      setPaymentHistory(resHist.payload?.data || []);
    }
  };

  useEffect(() => {
    if (sameAsBilling) {
      formik.setFieldValue('shipping_address', { ...formik.values.billing_address });
    }
  }, [sameAsBilling, formik.values.billing_address]);

  return (
    <PageContainer
      title={isEditMode ? t.edit_sale : t.new_sale}
      onSubmit={formik.handleSubmit}
      isSubmitLoading={formik.isSubmitting}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <ScrollView style={styles.formScroll} contentContainerStyle={[styles.formContent, { paddingBottom: 200 }]} keyboardShouldPersistTaps="handled">

          {/* Header Info */}
          <View style={styles.card}>
            <SimpliDateTimePicker
              label={t.so_date || 'SO Date'}
              required
              placeholder={t.select_so_date || 'Select SO Date'}
              value={formik.values.so_date}
              onChange={(date) => formik.setFieldValue('so_date', date)}
              maximumDate={new Date()}
              dense={true}
              containerStyle={{ marginBottom: 4 }}
              outlineStyle={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
              error={formik.touched.so_date && formik.errors.so_date ? String(formik.errors.so_date) : undefined}
            />
            <CustomDropdown
              label={t.store || 'Store'}
              placeholder={t.select_store || 'Select Store'}
              options={storeOptions}
              value={formik.values.store_id}
              onSelect={handleStoreChange}
              searchable
              disabled={isEditMode}
              error={formik.touched.store_id && formik.errors.store_id ? String(formik.errors.store_id) : undefined}
              dense={true}
              containerStyle={{ marginVertical: 0, marginBottom: 4 }}
              style={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
            />
            <View style={{ marginTop: 4 }}>
              <CustomDropdown
                label={t.sales_person || 'Sales Person'}
                placeholder={t.select_sales_person || 'Select Sales Person'}
                options={salespersonOptions}
                value={formik.values.sales_person_id}
                onSelect={(val) => formik.setFieldValue('sales_person_id', val)}
                searchable
                dense={true}
                containerStyle={{ marginVertical: 0, marginBottom: 4 }}
                style={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
              />
            </View>
            <View style={{ marginTop: 4 }}>
              <CustomDropdown
                label={t.price_type || 'Price Type'}
                placeholder={t.select_price_type || 'Select Price Type'}
                options={PRICE_TYPE_OPTIONS}
                value={formik.values.price_type}
                onSelect={(val) => formik.setFieldValue('price_type', val)}
                disabled={isEditMode}
                dense={true}
                containerStyle={{ marginVertical: 0, marginBottom: 4 }}
                style={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
              />
            </View>
            {formik.values.store_id && (
              <View style={{ marginTop: 4, marginBottom: 4 }}>
                <TextInput
                  label={tc.financial_year || "Financial Year"}
                  value={resolvedFyName}
                  mode="outlined"
                  dense
                  style={[styles.compactInput, { backgroundColor: '#f1f5f9', color: '#64748b' }]}
                  outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                  disabled
                />
              </View>
            )}

            {formik.values.store_id && formik.values.address?.street && (
              <View style={styles.addressCard}>
                <Text style={[styles.addressText, { fontWeight: '700', marginBottom: 4 }]}>{formik.values.address.store_name || "Store Address"}</Text>
                <Text style={styles.addressText}>{formik.values.address.street}</Text>
                {formik.values.address.street_line2 && (
                  <Text style={styles.addressText}>{formik.values.address.street_line2}</Text>
                )}
                <Text style={styles.addressText}>
                  {formik.values.address.city} - {formik.values.address.pincode}
                </Text>
                <Text style={styles.addressText}>{formik.values.address.state}</Text>
              </View>
            )}
          </View>
          {partyAmountData && (
            <Surface style={styles.infoCard} elevation={1}>
              <PartyOutstandingSummaryUI
                type="SO"
                data={partyAmountData}
                party_details={false}
                paymentHistory={paymentHistory}
                label={t.customer_summary || tc.customer_summary || te.customer_summary || 'Customer Summary'}
              />
            </Surface>
          )}

          {/* Customer Details */}
          <Surface style={styles.card} elevation={1}>
            <Text style={styles.sectionTitle}>{t.customer_details || 'Customer Details'}</Text>

            <CommonCustomerSearch
              label={t.customer_name || 'Customer Name'}
              value={formik.values.customer_name}
              onChange={(val) => formik.setFieldValue('customer_name', val)}
              onSelect={handleCustomerSelect}
              searchType="name"
              searchByNameAction={fetchCustomerNameSearch}
              placeholder={t.search_by_name || t.search_customer_name || 'Search by Name'}
              error={(formik.touched.customer_name || formik.submitCount > 0) && formik.errors.customer_name ? String(formik.errors.customer_name) : undefined}
              t={t}
              disabled={isEditMode}
              dense={true}
            />

            <CommonCustomerSearch
              label={t.phone_number || t.phone_no || 'Phone Number'}
              value={formik.values.phone_no}
              onChange={(val) => formik.setFieldValue('phone_no', val)}
              onSelect={handleCustomerSelect}
              searchType="phone"
              searchByPhoneAction={fetchCustomerNumberSearch}
              placeholder={t.search_by_phone || t.search_customer_phone || 'Search by Phone'}
              error={(formik.touched.phone_no || formik.submitCount > 0) && formik.errors.phone_no ? String(formik.errors.phone_no) : undefined}
              t={t}
              maxLength={10}
              disabled={isEditMode}
              dense={true}
            />

            <View style={{ marginBottom: 4 }}>
              <TextInput
                label={t.gstin || 'GSTIN'}
                value={formik.values.gstin}
                onChangeText={(val) => {
                  const upper = val.toUpperCase();
                  formik.setFieldValue('gstin', upper);
                  verifyGSTIN(upper, (pan) => {
                    formik.setFieldValue('pan_no', pan);
                    setPanMismatch(false);
                  });
                }}
                mode="outlined"
                dense
                style={styles.compactInput}
                outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                right={isGstinLoading ? <TextInput.Icon icon={() => <ActivityIndicator size="small" color={theme.colors.primary} />} /> : null}
                error={formik.touched.gstin && !!formik.errors.gstin}
              />
              {gstinVerified === true && <Text style={[localStyles.verifiedText, { marginTop: -2, marginBottom: 4 }]}>{t.verified || 'Verified'}</Text>}
              {formik.values.gstin.length > 0 && gstinChecked && gstinVerified === false && <Text style={[localStyles.unverifiedText, { marginTop: -2, marginBottom: 4 }]}>{t.verification_failed || 'Verification Failed'}</Text>}
            </View>

            <View style={{ marginBottom: 4 }}>
              <TextInput
                label={t.pan_no || 'PAN No'}
                value={formik.values.pan_no}
                onChangeText={(val) => {
                  const upper = val.toUpperCase();
                  formik.setFieldValue('pan_no', upper);
                  if (extractedPan) {
                    setPanMismatch(upper.length > 0 && upper !== extractedPan);
                  }
                }}
                mode="outlined"
                dense
                style={styles.compactInput}
                outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                error={(formik.touched.pan_no && !!formik.errors.pan_no) || panMismatch}
              />
              {extractedPan && formik.values.pan_no === extractedPan && (
                <Text style={[localStyles.autoFillText, { marginTop: 2, marginBottom: 4 }]}>PAN auto-filled from GSTIN</Text>
              )}
              {panMismatch && (
                <Text style={[localStyles.unverifiedText, { marginTop: 2, marginBottom: 4 }]}>PAN does not match GSTIN number</Text>
              )}
            </View>

            <View style={{ marginBottom: 4 }}>
              <TextInput
                label={t.aadhar_no || 'Aadhar No'}
                value={formik.values.aadhar_no}
                onChangeText={(val) => formik.setFieldValue('aadhar_no', val)}
                mode="outlined"
                keyboardType="numeric"
                maxLength={12}
                dense
                style={[styles.compactInput, { marginBottom: 0 }]}
                outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                error={formik.touched.aadhar_no && !!formik.errors.aadhar_no}
              />
            </View>

            <View style={{ marginTop: 4, marginBottom: 0 }}>
              <SimpliDateTimePicker
                label={t.due_date || 'Due Date'}
                value={formik.values.due_date}
                placeholder={t.select_due_date || t.due_date}
                onChange={(date) => formik.setFieldValue('due_date', date)}
                minimumDate={new Date(new Date().setDate(new Date().getDate() + 1))}
                dense={true}
                containerStyle={{ marginBottom: 0 }}
                outlineStyle={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
              />
            </View>
          </Surface>

          {/* Addresses */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t.billing_address || 'Billing Address'}</Text>

            <TextInput
              label={t.street || 'Street'}
              value={formik.values.billing_address.street}
              onChangeText={(val) => formik.setFieldValue('billing_address.street', val)}
              mode="outlined"
              dense
              style={styles.compactInput}
              outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
            />

            <TextInput
              label={t.street_line2 || 'Address Line 2'}
              value={formik.values.billing_address.street_line2}
              onChangeText={(val) => formik.setFieldValue('billing_address.street_line2', val)}
              mode="outlined"
              dense
              style={styles.compactInput}
              outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
            />

            <TextInput
              label={t.city || 'City'}
              value={formik.values.billing_address.city}
              onChangeText={(val) => formik.setFieldValue('billing_address.city', val)}
              mode="outlined"
              dense
              style={styles.compactInput}
              outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
            />

            <TextInput
              label={t.pincode || 'Pincode'}
              value={formik.values.billing_address.pincode}
              onChangeText={(val) => formik.setFieldValue('billing_address.pincode', val)}
              mode="outlined"
              keyboardType="numeric"
              maxLength={6}
              dense
              style={styles.compactInput}
              outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
              error={formik.touched.billing_address?.pincode && !!formik.errors.billing_address?.pincode}
            />

            <CustomDropdown
              options={stateOptions}
              value={formik.values.billing_address.state}
              onSelect={(val) => formik.setFieldValue('billing_address.state', val)}
              placeholder={t.select_state || 'Select State'}
              searchable
              dense={true}
              containerStyle={{ marginVertical: 0, marginTop: 4, marginBottom: 4 }}
              style={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
            />

            <View style={styles.checkboxContainer}>
              <TouchableOpacity
                onPress={() => setSameAsBilling(!sameAsBilling)}
                style={styles.row}
              >
                <MaterialCommunityIcons
                  name={sameAsBilling ? 'checkbox-marked' : 'checkbox-blank-outline'}
                  size={24}
                  color={theme.colors.primary}
                />
                <Text style={{ marginLeft: 4, fontWeight: '600', marginTop:4 }}>{t.same_ad || 'Same as billing address'}</Text>
              </TouchableOpacity>
            </View>

            <Divider style={{ marginVertical: 3 }} />

            <Text style={styles.sectionTitle}>{t.shipping_address || 'Shipping Address'}</Text>

            <TextInput
              label={t.street || 'Street'}
              value={formik.values.shipping_address.street}
              onChangeText={(val) => formik.setFieldValue('shipping_address.street', val)}
              mode="outlined"
              dense
              style={styles.compactInput}
              outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
              disabled={sameAsBilling}
            />

            <TextInput
              label={t.street_line2 || 'Address Line 2'}
              value={formik.values.shipping_address.street_line2}
              onChangeText={(val) => formik.setFieldValue('shipping_address.street_line2', val)}
              mode="outlined"
              dense
              style={styles.compactInput}
              outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
              disabled={sameAsBilling}
            />

            <TextInput
              label={t.city || 'City'}
              value={formik.values.shipping_address.city}
              onChangeText={(val) => formik.setFieldValue('shipping_address.city', val)}
              mode="outlined"
              dense
              style={styles.compactInput}
              outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
              disabled={sameAsBilling}
            />

            <TextInput
              label={t.pincode || 'Pincode'}
              value={formik.values.shipping_address.pincode}
              onChangeText={(val) => formik.setFieldValue('shipping_address.pincode', val)}
              mode="outlined"
              keyboardType="numeric"
              maxLength={6}
              dense
              style={styles.compactInput}
              outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
              disabled={sameAsBilling}
              error={formik.touched.shipping_address?.pincode && !!formik.errors.shipping_address?.pincode}
            />

            <CustomDropdown
              options={stateOptions}
              value={formik.values.shipping_address.state}
              onSelect={(val) => formik.setFieldValue('shipping_address.state', val)}
              placeholder={t.select_state || 'Select State'}
              searchable
              disabled={sameAsBilling}
              dense={true}
              containerStyle={{ marginVertical: 0, marginTop: 4, marginBottom: 4 }}
              style={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
            />
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </PageContainer>
  );
};

const localStyles = StyleSheet.create({
  inputContainer: {
    marginBottom: 12,
  },
  verifiedText: {
    color: '#10B981',
    fontSize: 12,
    marginTop: -8,
    marginBottom: 8,
    marginLeft: 4,
    fontWeight: 'bold',
  },
  autoFillText: {
    color: '#2E7D32',
    fontSize: 12,
    marginTop: 2,
    marginBottom: 6,
    marginLeft: 4,
    fontWeight: '600',
  },
  unverifiedText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: -8,
    marginBottom: 8,
    marginLeft: 4,
    fontWeight: 'bold',
  },
});

export default NewSalesOrderScreen;
