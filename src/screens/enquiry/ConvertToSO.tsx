import React, { useEffect, useState, useMemo } from 'react';
import { View, TouchableOpacity, StyleSheet, FlatList, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFormik } from 'formik';
import moment from 'moment';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { TextInput, Surface, Divider, ActivityIndicator } from 'react-native-paper';
import { useGSTINVerifier } from '../../hooks/useGSTINVerifier';
import CommonCustomerSearch from '@components/CommonCustomerSearch';
import InputNumber from '@components/InputNumber';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';

import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CustomDropdown from '@components/CustomDropdown';
import ConfirmDialog from '@components/ConfirmDialog';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import { useCart, ConfirmConfig } from '../cart/useCart';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { theme } from '@theme';

import {
  GetInquiryDetails,
  inquiry_details,
  InquiryToSo
} from './enquirySlice';
import {
  fetchAllStores,
  selectStoresGrouped,
  fetchStoreLocationsByStoreId,
  selectStoreLocation,
} from '../store/storeSlice';
import {
  fetchCustomerNameSearch,
  fetchCustomerNumberSearch,
} from '../salesOrder/salesOrderSlice';
import { fetchStates, selectStates } from '../customer/customerSlice';
import ROUTES from '@/src/constants/route-constants';
import { Utils } from '@/src/services';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
import PermissionGuard from '@/src/components/PermissionGuard';
import { soSchema } from '@/src/constants/validations';

const initialAddress = {
  street: '',
  street_line2: '',
  city: '',
  pincode: '',
  state: '',
  phone_no: '',
  store_name: '',
};

const ConvertToSO = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const t = useSelector((state: any) => currentScreenLangData('enquiry')(state)) || {} as any;

  const storesGrouped = useSelector(selectStoresGrouped) || [];
  const states = useSelector(selectStates) || [];
  const storeLocation = useSelector(selectStoreLocation);
  const inquiryData = useSelector(inquiry_details) as any;

  const [sameAsBilling, setSameAsBilling] = useState(false);
  const [originalShippingAddress, setOriginalShippingAddress] = useState<any>(initialAddress);
  const [confirmConfig, setConfirmConfig] = useState<ConfirmConfig>({
    visible: false,
    message: '',
    onConfirm: () => { },
    onCancel: () => { },
    forceItems: []
  });

  const { onSoCreate } = useCart({
    showToast: (config: { text1: string, type: 'success' | 'error' | 'info' }) => Toast.show(config),
    setConfirmConfig,
    setSubmitLoading: (loading: boolean) => formik.setSubmitting(loading)
  });

  const {
    gstinValidating: isGstinLoading,
    gstinVerified,
    gstinChecked,
    extractedPan,
    verifyGSTIN,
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

  const formik = useFormik({
    initialValues: {
      so_date: moment().format("YYYY-MM-DD"),
      due_date: null,
      store_id: null,
      customer_name: "",
      customer_id: null,
      phone_no: "",
      gstin: "",
      aadhar_no: "",
      pan_no: "",
      address: { ...initialAddress },
      billing_address: { ...initialAddress },
      shipping_address: { ...initialAddress },
    },
    validationSchema: soSchema,
    enableReinitialize: true,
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
        const payloadData = {
          validate: true,
          inquiry_id: id as string,
          so_date: values.so_date,
          due_date: values.due_date,
          store_id: values.store_id,
          customer_name: values.customer_name,
          phone_no: values.phone_no,
          gstin: values.gstin,
          aadhar_no: values.aadhar_no,
          pan_no: values.pan_no,
          address: {
            street: values.address.street,
            street_line2: values.address.street_line2,
            city: values.address.city,
            pincode: values.address.pincode ? Number(values.address.pincode) : 0,
            state: values.address.state,
            store_name: values.address.store_name,
          },
          billing_address: {
            street: values.billing_address.street,
            street_line2: values.billing_address.street_line2,
            city: values.billing_address.city,
            pincode: values.billing_address.pincode ? Number(values.billing_address.pincode) : 0,
            state: values.billing_address.state,
          },
          shipping_address: {
            street: values.shipping_address.street,
            street_line2: values.shipping_address.street_line2,
            city: values.shipping_address.city,
            pincode: values.shipping_address.pincode ? Number(values.shipping_address.pincode) : 0,
            state: values.shipping_address.state,
          },
        };

        await onSoCreate(payloadData, id, false);
      } finally {
        dispatch(setGlobalLoading(false));
      }
    },
  });

  useEffect(() => {
    if (id) {
      dispatch(GetInquiryDetails(id as string));
    }
  }, [id]);

  useEffect(() => {
    if (inquiryData && Object.keys(inquiryData).length > 0) {
      const billing = {
        street: inquiryData.billing_street || inquiryData.billing_address?.street || "",
        street_line2: inquiryData.billing_street_line2 || inquiryData.billing_address?.street_line2 || "",
        city: inquiryData.billing_city || inquiryData.billing_address?.city || "",
        pincode: inquiryData.billing_pincode ? String(inquiryData.billing_pincode) : (inquiryData.billing_address?.pincode ? String(inquiryData.billing_address.pincode) : ""),
        state: inquiryData.billing_state || inquiryData.billing_address?.state || "",
        phone_no: inquiryData.phone_no || "",
        store_name: "",
      };

      const shipping = {
        street: inquiryData.shipping_street || inquiryData.shipping_address?.street || "",
        street_line2: inquiryData.shipping_street_line2 || inquiryData.shipping_address?.street_line2 || "",
        city: inquiryData.shipping_city || inquiryData.shipping_address?.city || "",
        pincode: inquiryData.shipping_pincode ? String(inquiryData.shipping_pincode) : (inquiryData.shipping_address?.pincode ? String(inquiryData.shipping_address.pincode) : ""),
        state: inquiryData.shipping_state || inquiryData.shipping_address?.state || "",
        phone_no: inquiryData.phone_no || "",
        store_name: "",
      };

      formik.setValues({
        so_date: moment().format("YYYY-MM-DD"),
        due_date: null,
        store_id: inquiryData.store_id || null,
        customer_id: inquiryData.customer_id || null,
        customer_name: inquiryData.customer_name || "",
        phone_no: inquiryData.phone_no || "",
        gstin: inquiryData.gstin || inquiryData.customer_gstin || "",
        aadhar_no: inquiryData.aadhar_no || "",
        pan_no: inquiryData.pan_no || "",
        address: {
          street: inquiryData.store_line1 || inquiryData.address?.street || "",
          street_line2: inquiryData.store_line2 || inquiryData.address?.street_line2 || "",
          city: inquiryData.store_city || inquiryData.address?.city || "",
          pincode: inquiryData.store_zipcode || inquiryData.address?.pincode || "",
          state: inquiryData.store_state || inquiryData.address?.state || "",
          phone_no: inquiryData.store_phone || inquiryData.address?.phone_no || "",
          store_name: inquiryData.store_name || "",
        },
        billing_address: billing,
        shipping_address: shipping,
      });

      // Check if addresses are the same to set sameAsBilling
      const bKey = billing.street + billing.city + billing.pincode;
      const sKey = shipping.street + shipping.city + shipping.pincode;
      if (bKey === sKey && bKey !== "") {
        setSameAsBilling(true);
      }
      setOriginalShippingAddress(shipping);

      if (inquiryData.gstin || inquiryData.customer_gstin) {
        verifyGSTIN(inquiryData.gstin || inquiryData.customer_gstin);
      }
    }
  }, [inquiryData]);

  useEffect(() => {
    dispatch(setGlobalLoading(true));
    Promise.all([
      dispatch(fetchStates()),
      dispatch(fetchAllStores()),
    ]).finally(() => dispatch(setGlobalLoading(false)));
  }, [dispatch]);

  const handleStoreChange = async (store_id: number | null) => {
    formik.setFieldValue('store_id', store_id);
    if (!store_id) {
      formik.setFieldValue('address', { ...initialAddress });
      return;
    }
    await dispatch(fetchStoreLocationsByStoreId({ id: store_id }));
  };

  useEffect(() => {
    if (storeLocation) {
      formik.setFieldValue("address", {
        street: storeLocation.billing_address?.street || "",
        street_line2: storeLocation.billing_address?.street_line2 || "",
        city: storeLocation.billing_address?.city || "",
        pincode: storeLocation.billing_address?.pincode || "",
        state: storeLocation.billing_address?.state || "",
        phone_no: storeLocation.billing_address?.phone_no || "",
        store_name: storeLocation.billing_address?.store_name || "",
      });
    }
  }, [storeLocation]);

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

    const billing = customer.billing_address ?? customer.address ?? (customer.street ? {
      street: customer.street || "",
      street_line2: customer.street_line2 || "",
      city: customer.city || "",
      pincode: customer.pincode ? String(customer.pincode) : "",
      state: customer.state || "",
    } : initialAddress);

    const shipping = customer.shipping_address ?? customer.address ?? billing ?? initialAddress;

    const normalizeAddress = (addr: any) => {
      if (!addr) return initialAddress;
      return {
        ...addr,
        pincode: addr.pincode !== undefined ? String(addr.pincode) : "",
      };
    };

    const finalBilling = normalizeAddress(billing);
    const finalShipping = normalizeAddress(shipping);

    formik.setFieldValue('billing_address', finalBilling);
    formik.setFieldValue('shipping_address', finalShipping);
    setOriginalShippingAddress(finalShipping);
  };

  useEffect(() => {
    if (sameAsBilling) {
      formik.setFieldValue('shipping_address', { ...formik.values.billing_address });
    }
  }, [sameAsBilling, formik.values.billing_address]);

  const renderForm = () => (
    <View style={styles.formContent}>
      {/* Store Card */}
      <Surface style={[styles.card, { gap: 8 }]} elevation={1}>
        <CustomDropdown
          placeholder={t.select_store || t.store || 'Select Store'}
          options={storeOptions}
          value={formik.values.store_id}
          onSelect={handleStoreChange}
          searchable
          dense={true}
          error={formik.touched.store_id && formik.errors.store_id ? String(formik.errors.store_id) : undefined}
          containerStyle={{ marginVertical: 0 }}
          style={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
        />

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
      </Surface>

      {/* Customer Details Card */}
      <Surface style={[styles.card, { gap: 8 }]} elevation={1}>
        <CommonCustomerSearch
          label={t.customer_name || 'Customer Name'}
          value={formik.values.customer_name}
          onChange={(val) => formik.setFieldValue('customer_name', val)}
          onSelect={handleCustomerSelect}
          searchType="name"
          searchByNameAction={fetchCustomerNameSearch}
          placeholder={t.select_customer || 'Search by Name'}
          error={formik.touched.customer_name && formik.errors.customer_name ? String(formik.errors.customer_name) : undefined}
          t={t}
          dense={true}
        />

        <CommonCustomerSearch
          label={t.customer_no || 'Phone Number'}
          value={formik.values.phone_no}
          onChange={(val) => formik.setFieldValue('phone_no', val)}
          onSelect={handleCustomerSelect}
          searchType="phone"
          searchByPhoneAction={fetchCustomerNumberSearch}
          placeholder={t.select_customer_no || 'Search by Phone'}
          error={formik.touched.phone_no && formik.errors.phone_no ? String(formik.errors.phone_no) : undefined}
          t={t}
          maxLength={10}
          dense={true}
        />

        <View style={localStyles.inputContainer}>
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
            dense={true}
            style={[styles.input, { height: 38, backgroundColor: '#fff', marginBottom: 0 }]}
            outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
            right={isGstinLoading ? <TextInput.Icon icon={() => <ActivityIndicator size="small" color={theme.colors.primary} />} /> : null}
            error={formik.touched.gstin && !!formik.errors.gstin}
          />
          {formik.values.gstin && !isGstinLoading && gstinChecked && gstinVerified === true && (
            <Text style={localStyles.verifiedText}>Verified</Text>
          )}
          {formik.values.gstin && !isGstinLoading && gstinChecked && gstinVerified === false && (
            <Text style={localStyles.unverifiedText}>Verification Failed</Text>
          )}
        </View>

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
          dense={true}
          style={[styles.input, { height: 38, backgroundColor: '#fff', marginBottom: 0 }]}
          outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
          error={(formik.touched.pan_no && !!formik.errors.pan_no) || panMismatch}
        />
        {extractedPan && formik.values.pan_no === extractedPan && (
          <Text style={localStyles.autoFillText}>PAN auto-filled from GSTIN</Text>
        )}
        {panMismatch && (
          <Text style={localStyles.unverifiedText}>PAN does not match GSTIN number</Text>
        )}

        <TextInput
          label={t.aadhar_no || 'Aadhar No'}
          value={formik.values.aadhar_no}
          onChangeText={(val) => formik.setFieldValue('aadhar_no', val)}
          mode="outlined"
          keyboardType="numeric"
          maxLength={12}
          dense={true}
          style={[styles.input, { height: 38, backgroundColor: '#fff', marginBottom: 0 }]}
          outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
          placeholder={t.enter_aadhar_no || "Enter Aadhar No"}
          error={formik.touched.aadhar_no && !!formik.errors.aadhar_no}
        />

        <SimpliDateTimePicker
          label={t.so_date || "SO Date"}
          required
          value={formik.values.so_date || ""}
          onChange={(val) => formik.setFieldValue('so_date', val)}
          mode="date"
          dense={true}
          maximumDate={new Date()}
          error={formik.touched.so_date && formik.errors.so_date ? String(formik.errors.so_date) : undefined}
          placeholder={t.select_so_date || "Select SO Date"}
          containerStyle={{ marginVertical: 0, marginBottom: 0 }}
          outlineStyle={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
        />

        <SimpliDateTimePicker
          label={t.due_date || "Due Date"}
          value={formik.values.due_date || ""}
          onChange={(val) => formik.setFieldValue('due_date', val)}
          mode="date"
          dense={true}
          minimumDate={moment().add(1, 'days').toDate()}
          error={formik.touched.due_date && formik.errors.due_date ? String(formik.errors.due_date) : undefined}
          placeholder={t.select_due_date || t.due_date || "Select Due Date"}
          containerStyle={{ marginVertical: 0 }}
          style={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
        />
      </Surface>

      {/* Addresses Card */}
      <Surface style={[styles.card, { gap: 8 }]} elevation={1}>
        <Text style={styles.sectionTitle}>{t.billing_address || 'Billing Address'}</Text>

        <TextInput
          label={t.street || 'Street'}
          value={formik.values.billing_address.street}
          onChangeText={(val) => formik.setFieldValue('billing_address.street', val)}
          mode="outlined"
          dense={true}
          style={[styles.input, { height: 38, backgroundColor: '#fff', marginBottom: 0 }]}
          outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
          error={formik.touched.billing_address?.street && !!formik.errors.billing_address?.street}
        />

        <TextInput
          label={t.street_line2 || 'Address Line 2'}
          value={formik.values.billing_address.street_line2}
          onChangeText={(val) => formik.setFieldValue('billing_address.street_line2', val)}
          mode="outlined"
          dense={true}
          style={[styles.input, { height: 38, backgroundColor: '#fff', marginBottom: 0 }]}
          outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
        />

        <TextInput
          label={t.city || 'City'}
          value={formik.values.billing_address.city}
          onChangeText={(val) => formik.setFieldValue('billing_address.city', val)}
          mode="outlined"
          dense={true}
          style={[styles.input, { height: 38, backgroundColor: '#fff', marginBottom: 0 }]}
          outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
          error={formik.touched.billing_address?.city && !!formik.errors.billing_address?.city}
        />

        <TextInput
          label={t.pincode || 'Pincode'}
          value={formik.values.billing_address.pincode}
          onChangeText={(val) => formik.setFieldValue('billing_address.pincode', val)}
          mode="outlined"
          keyboardType="numeric"
          maxLength={6}
          dense={true}
          style={[styles.input, { height: 38, backgroundColor: '#fff', marginBottom: 0 }]}
          outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
          placeholder={t.enter_pincode || "Enter Pincode"}
          error={formik.touched.billing_address?.pincode && !!formik.errors.billing_address?.pincode}
        />

        <CustomDropdown
          options={stateOptions}
          value={formik.values.billing_address.state}
          onSelect={(val) => formik.setFieldValue('billing_address.state', val)}
          placeholder={t.select_state || t.state || 'Select State'}
          searchable
          dense={true}
          error={formik.touched.billing_address?.state && formik.errors.billing_address?.state ? String(formik.errors.billing_address?.state) : undefined}
          containerStyle={{ marginVertical: 0 }}
          style={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
        />

        <View style={styles.checkboxContainer}>
          <TouchableOpacity
            onPress={() => {
              const nextValue = !sameAsBilling;
              setSameAsBilling(nextValue);
              if (!nextValue) {
                formik.setFieldValue('shipping_address', { ...originalShippingAddress });
              }
            }}
            style={styles.row}
          >
            <MaterialCommunityIcons
              name={sameAsBilling ? 'checkbox-marked' : 'checkbox-blank-outline'}
              size={24}
              color={theme.colors.primary}
            />
            <Text style={{ marginLeft: 2, fontWeight: '600', marginTop: 4 }}>{t.same_ad || 'Same as billing address'}</Text>
          </TouchableOpacity>
        </View>

        <Divider style={{ marginVertical: 2 }} />

        <Text style={styles.sectionTitle}>{t.shipping_address || 'Shipping Address'}</Text>

        <TextInput
          label={t.street || 'Street'}
          value={formik.values.shipping_address.street}
          onChangeText={(val) => formik.setFieldValue('shipping_address.street', val)}
          mode="outlined"
          dense={true}
          style={[styles.input, { height: 38, backgroundColor: '#fff', marginBottom: 0 }]}
          outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
          disabled={sameAsBilling}
          error={formik.touched.shipping_address?.street && !!formik.errors.shipping_address?.street}
        />

        <TextInput
          label={t.street_line2 || 'Address Line 2'}
          value={formik.values.shipping_address.street_line2}
          onChangeText={(val) => formik.setFieldValue('shipping_address.street_line2', val)}
          mode="outlined"
          dense={true}
          style={[styles.input, { height: 38, backgroundColor: '#fff', marginBottom: 0 }]}
          outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
          disabled={sameAsBilling}
        />

        <TextInput
          label={t.city || 'City'}
          value={formik.values.shipping_address.city}
          onChangeText={(val) => formik.setFieldValue('shipping_address.city', val)}
          mode="outlined"
          dense={true}
          style={[styles.input, { height: 38, backgroundColor: '#fff', marginBottom: 0 }]}
          outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
          disabled={sameAsBilling}
          error={formik.touched.shipping_address?.city && !!formik.errors.shipping_address?.city}
        />

        <TextInput
          label={t.pincode || 'Pincode'}
          value={formik.values.shipping_address.pincode}
          onChangeText={(val) => formik.setFieldValue('shipping_address.pincode', val)}
          mode="outlined"
          keyboardType="numeric"
          maxLength={6}
          disabled={sameAsBilling}
          dense={true}
          style={[styles.input, { height: 38, backgroundColor: '#fff', marginBottom: 0 }]}
          outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
          placeholder={t.enter_pincode || "Enter Pincode"}
          error={formik.touched.shipping_address?.pincode && !!formik.errors.shipping_address?.pincode}
        />

        <CustomDropdown
          options={stateOptions}
          value={formik.values.shipping_address.state}
          onSelect={(val) => formik.setFieldValue('shipping_address.state', val)}
          placeholder={t.select_state || t.state || 'Select State'}
          searchable
          dense={true}
          disabled={sameAsBilling}
          error={formik.touched.shipping_address?.state && formik.errors.shipping_address?.state ? String(formik.errors.shipping_address?.state) : undefined}
          containerStyle={{ marginVertical: 0 }}
          style={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
        />
      </Surface>
    </View>
  );

  return (
    <PermissionGuard resource={permissionModule.SALES_ENQUIRY} action={permissionActions.CONVERT_TO_SO}>
      <PageContainer
        title={t.convert_to_so || 'Convert to SO'}
        onSubmit={formik.handleSubmit}
        isSubmitLoading={formik.isSubmitting}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
        >
          <ScrollView
            style={styles.formScroll}
            contentContainerStyle={{ flexGrow: 1, paddingBottom: 150 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {renderForm()}
          </ScrollView>
        </KeyboardAvoidingView>

        <ConfirmDialog
          visible={confirmConfig.visible}
          message={confirmConfig.message}
          onConfirm={confirmConfig.onConfirm}
          onCancel={confirmConfig.onCancel}
          forceItems={confirmConfig.forceItems}
        />
      </PageContainer>
    </PermissionGuard>
  );
};

const localStyles = StyleSheet.create({
  inputContainer: {
    marginBottom: 0,
  },
  verifiedText: {
    color: '#10B981',
    fontSize: 12,
    marginTop: 5,
    marginBottom: 8,
    marginLeft: 4,
    fontWeight: 'bold',
  },
  autoFillText: {
    color: '#2E7D32',
    fontSize: 12,
    marginTop: 4,
    marginBottom: 6,
    marginLeft: 4,
    fontWeight: '600',
  },
  unverifiedText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: 5,
    marginBottom: 8,
    marginLeft: 4,
    fontWeight: 'bold',
  },
});

export default ConvertToSO;
