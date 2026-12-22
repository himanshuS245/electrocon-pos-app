import React, { useEffect, useState, useMemo, useRef } from 'react';
import { View, ScrollView, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useFormik } from 'formik';
import moment from 'moment';
import * as Yup from 'yup';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { TextInput, Surface, Divider } from 'react-native-paper';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';

import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CustomDropdown from '@components/CustomDropdown';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { theme } from '@theme';

import {
  createPurchaseOrderAction,
  updatePurchaseOrderAction,
  fetchSinglePurchaseOrder,
  selectSinglePurchaseOrder,
  fetchPurchaseOrderList,
} from './purchaseOrderSlice';
import {
  getAllVendors,
  vendors_list,
  GetDefaultVendorInfoSL,
  GetvendorInfoList,
  vendors_info_list_pagi,
} from '../vendor/vendorSlice';
import {
  fetchAllStores,
  selectStoresGrouped,
  fetchStoreLocationsByStoreId,
  selectStoreLocationsByStoreId,
  selectStoreLocation,
} from '../store/storeSlice';
import { fetchStates, selectStates } from '../customer/customerSlice';
import { user_company, getDefaultCompany } from '../user/userSlice';
import {
  GetPendingVendorAmount,
  GetVendorPaymentHistory,
} from '../accounts/coa/coaSlice';
import { PartyOutstandingSummaryUI } from '@components/Partysummary/PartyOutstandingSummaryUI';
import { DEFAULT_PAGINATION } from '@/src/constants/common-constants';
import { Utils } from '@/src/services';
import { pastOrTodayDateValidation } from '@/src/constants/validations';
import ROUTES from '@/src/constants/route-constants';

const initialAddress = {
  street: '',
  street_line2: '',
  city: '',
  pincode: '',
  state: '',
  phone_no: '',
};

const vendorInitialAddress = {
  vendor_name: '',
  line1: '',
  line2: '',
  city: '',
  zipcode: '',
  state: '',
  phone_no: '',
  vendor_email: '',
  pan_no: '',
  gstin: '',
  vendor_number: '',
  entity_type: '',
};

const NewPurchaseOrderScreen: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { id, mode } = useLocalSearchParams<{ id?: string; mode?: 'add' | 'edit' }>();
  const isEditMode = mode === 'edit' && !!id;

  const t = useSelector(currentScreenLangData('purchase'));
  const te = useSelector(currentScreenLangData('purchase_enquiry'));
  const c = useSelector(currentScreenLangData('common'));

  const vendorList = useSelector(vendors_list) || [];
  const storesGrouped = useSelector(selectStoresGrouped) || [];
  const states = useSelector(selectStates) || [];
  const purchaseOrderData = useSelector(selectSinglePurchaseOrder);
  const vendorInfo = useSelector(vendors_info_list_pagi);
  const storeLocation = useSelector(selectStoreLocation);
  const companiesData = useSelector(user_company) || [];

  const findStore = (storeId: string | null) => {
    if (!storeId) return null;
    for (const company of storesGrouped) {
      const store = company.items?.find((item: any) => item.store_id === storeId);
      if (store) return store;
    }
    return null;
  };

  const [partyAmountData, setPartyAmountData] = useState<any>({});
  const [paymentHistory, setPaymentHistory] = useState<any[]>([]);
  const [sameAsBilling, setSameAsBilling] = useState(false);
  const [originalShipping, setOriginalShipping] = useState(initialAddress);
  const [vendorAddressList, setVendorAddressList] = useState<any[]>([]);
  const [selectedVendorAddressId, setSelectedVendorAddressId] = useState<string | null>(null);
  const partySummaryType = 'GRN';

  const stateOptions = useMemo(() => states.map((s: any) => ({ label: s.label, value: s.value })), [states]);
  const vendorOptions = useMemo(() => vendorList.map((v: any) => ({ label: v.vendor_name, value: v.vendor_id })), [vendorList]);
  const vendorAddressOptions = useMemo(() => {
    return vendorAddressList.map((addr: any) => {
      const fullAddress = [addr.line1, addr.line2, addr.city, addr.state, addr.zipcode].filter(Boolean).join(", ");
      return {
        label: (addr.is_default === 1 || addr.is_default === '1') ? `${fullAddress} (Default)` : fullAddress,
        value: addr.vendor_info_id
      };
    });
  }, [vendorAddressList]);

  const storeOptions = useMemo(() => {
    let flat: any[] = [];
    storesGrouped.forEach((group: any) => {
      group.items.forEach((item: any) => {
        flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
      });
    });
    return flat;
  }, [storesGrouped]);

  const validationSchema = Yup.object().shape({
    po_date: pastOrTodayDateValidation,
    vendor_id: Yup.string().nullable().required('Required'),
    store_id: Yup.string().nullable().required('Required'),
    shipping_address: Yup.object().shape({
      street: Yup.string().required('Required'),
      city: Yup.string().required('Required'),
      state: Yup.string().required('Required'),
      pincode: Yup.string().required('Required'),
    }),
  });

  const getInitialValues = () => {
    if (isEditMode && purchaseOrderData) {
      return {
        po_date: purchaseOrderData.po_date ? moment(purchaseOrderData.po_date).format("YYYY-MM-DD") : moment().format("YYYY-MM-DD"),
        vendor_id: purchaseOrderData.vendor_id || null,
        vendor_location_id: purchaseOrderData.vendor_location_id || null,
        store_id: purchaseOrderData.store_id || null,
        reminder_date: Utils.DateFormate(purchaseOrderData?.reminder_date, "YYYY-MM-DD") || null,
        vendor_address: {
          vendor_name: purchaseOrderData.vendor_name || "",
          line1: purchaseOrderData.vendor_street || "",
          line2: purchaseOrderData.vendor_street_line2 || "",
          city: purchaseOrderData.vendor_city || "",
          zipcode: purchaseOrderData.vendor_pincode || "",
          state: purchaseOrderData.vendor_state || "",
          phone_no: purchaseOrderData.vendor_phone || ""
        },
        billing_address: {
          street: purchaseOrderData.store_street || "",
          street_line2: purchaseOrderData.store_street_line2 || "",
          city: purchaseOrderData.store_city || "",
          pincode: purchaseOrderData.store_pincode || "",
          state: purchaseOrderData.store_state || "",
          phone_no: purchaseOrderData.store_phone || "",
          store_name: purchaseOrderData.store_name || ""
        },
        shipping_address: {
          street: purchaseOrderData.shipping_street || "",
          street_line2: purchaseOrderData.shipping_street_line2 || "",
          city: purchaseOrderData.shipping_city || "",
          pincode: purchaseOrderData.shipping_pincode || "",
          state: purchaseOrderData.shipping_state || "",
          phone_no: purchaseOrderData.shipping_phone || "",
        },
      };
    }

    return {
      po_date: moment().format("YYYY-MM-DD"),
      vendor_id: null,
      vendor_location_id: null,
      store_id: null,
      reminder_date: null,
      vendor_address: { ...initialAddress },
      billing_address: { ...initialAddress },
      shipping_address: { ...initialAddress },
    };
  };

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: getInitialValues(),
    validationSchema,
    onSubmit: async (values) => {
      dispatch(setGlobalLoading(true));
      const payload = {
        po_date: values.po_date,
        vendor_id: values.vendor_id,
        vendor_location_id: values.vendor_location_id || selectedVendorAddressId || null,
        store_id: values.store_id,
        vendor_address: {
          line1: values.vendor_address.line1 || values.vendor_address.street || "",
          line2: values.vendor_address.line2 || values.vendor_address.street_line2 || "",
          city: values.vendor_address.city || "",
          state: values.vendor_address.state || "",
          zipcode: values.vendor_address.zipcode || values.vendor_address.pincode || "",
          phone_no: values.vendor_address.phone_no || ""
        },
        shipping_address: sameAsBilling ? values.billing_address : values.shipping_address,
      };
      try {

        let res: any;
        if (isEditMode && id) {
          res = await dispatch(updatePurchaseOrderAction({ id, data: payload }));
        } else {
          res = await dispatch(createPurchaseOrderAction(payload));
        }

        dispatch(setGlobalLoading(false));
        if (createPurchaseOrderAction.fulfilled.match(res) || updatePurchaseOrderAction.fulfilled.match(res)) {
          Toast.show({ type: 'success', text1: `Purchase Order ${isEditMode ? 'Updated' : 'Created'} Successfully` });
          if (!isEditMode) {
            const newPoId = res.payload?.data?.po_id;
            if (newPoId) {
              router.replace(`${ROUTES.MAIN.PURCHASE_FORM}/?id=${newPoId}&mode=edit` as any);
            } else {
              router.back();
            }
          } else {
            router.back();
          }
        } else {
          const errorMessage = typeof res?.payload === 'string' ? res?.payload : res?.message || 'Operation failed';
          Toast.show({ type: 'error', text1: errorMessage });
        }
      } catch (error: any) {
        const errorMessage = typeof error?.payload === 'string' ? error?.payload : error?.message || 'Operation failed';
        Toast.show({ type: 'error', text1: errorMessage });
      } finally {
        dispatch(setGlobalLoading(false));
        formik.setSubmitting(false);
        formik.resetForm();
        dispatch(fetchPurchaseOrderList(DEFAULT_PAGINATION))
      }
    },
  });

  const resolvedFyName = useMemo(() => {
    const currentStoreId = formik.values.store_id;
    if (!currentStoreId) return "-";

    if (isEditMode && currentStoreId === purchaseOrderData?.store_id) {
      return purchaseOrderData?.fy_name || "-";
    }

    const selectedStoreObj = findStore(currentStoreId);
    const selectedCompany = companiesData?.find((comp: any) => comp.company_id === selectedStoreObj?.company_id);
    return selectedCompany?.fy_name || "-";
  }, [formik.values.store_id, isEditMode, purchaseOrderData, companiesData, storesGrouped]);

  // global vendors + vendors assigned to the selected store
  useEffect(() => {
    dispatch(getAllVendors(formik.values.store_id));
  }, [dispatch, formik.values.store_id]);

  useEffect(() => {
    dispatch(setGlobalLoading(true));
    const promises = [
      dispatch(fetchStates()),
      dispatch(fetchAllStores()),
      dispatch(getDefaultCompany()),
    ];
    if (id) {
      promises.push(dispatch(fetchSinglePurchaseOrder(id)) as any);
      promises.push(dispatch(GetDefaultVendorInfoSL(purchaseOrderData.vendor_id)) as any);
      promises.push(dispatch(fetchStoreLocationsByStoreId({ id: purchaseOrderData.store_id })) as any);
    }
    Promise.all(promises).finally(() => dispatch(setGlobalLoading(false)));
  }, [dispatch, id]);

  // Sync edit data
  useEffect(() => {
    if (isEditMode && purchaseOrderData) {
      formik.setValues(getInitialValues());
    }
  }, [isEditMode, purchaseOrderData]);

  useEffect(() => {
    if (storeLocation && !isEditMode) {
      formik.setFieldValue("billing_address", storeLocation.billing_address);
      formik.setFieldValue("shipping_address", storeLocation.shipping_address);
    }
  }, [storeLocation, isEditMode]);

  // Vendor Logic
  const handleVendorAddressSelect = (vendor_info_id: string | null) => {
    setSelectedVendorAddressId(vendor_info_id);
    formik.setFieldValue('vendor_location_id', vendor_info_id);
    const selectedAddr = vendorAddressList.find((a: any) => a.vendor_info_id === vendor_info_id);
    if (selectedAddr) {
      formik.setFieldValue('vendor_address', {
        vendor_name: selectedAddr.vendor_name || '',
        line1: selectedAddr.line1 || '',
        line2: selectedAddr.line2 || '',
        city: selectedAddr.city || '',
        zipcode: selectedAddr.zipcode || '',
        state: selectedAddr.state || '',
        phone_no: selectedAddr.phone_no || '',
        vendor_email: selectedAddr.vendor_email || '',
        pan_no: selectedAddr.pan_no || '',
        gstin: selectedAddr.gstin || '',
        vendor_number: selectedAddr.vendor_number || '',
        entity_type: selectedAddr.entity_type || '',
      });
    }
  };

  const handleVendorChange = async (vendor_id: string | null) => {
    formik.setFieldValue('vendor_id', vendor_id);
    if (!vendor_id) {
      setVendorAddressList([]);
      setSelectedVendorAddressId(null);
      formik.setFieldValue('vendor_location_id', null);
      formik.setFieldValue('vendor_address', { ...vendorInitialAddress });
      setPartyAmountData({});
      setPaymentHistory([]);
      return;
    }

    const resInfoList = await dispatch(GetvendorInfoList(vendor_id as any));
    if (GetvendorInfoList.fulfilled.match(resInfoList)) {
      const addresses = resInfoList?.payload?.data || resInfoList?.payload || [];
      setVendorAddressList(addresses);
      const defaultAddr = addresses.find((a: any) => a.is_default === 1 || a.is_default === '1') || addresses[0];
      if (defaultAddr) {
        setSelectedVendorAddressId(defaultAddr.vendor_info_id);
        formik.setFieldValue('vendor_location_id', defaultAddr.vendor_info_id);
        formik.setFieldValue('vendor_address', {
          vendor_name: defaultAddr.vendor_name || '',
          line1: defaultAddr.line1 || '',
          line2: defaultAddr.line2 || '',
          city: defaultAddr.city || '',
          zipcode: defaultAddr.zipcode || '',
          state: defaultAddr.state || '',
          phone_no: defaultAddr.phone_no || '',
          vendor_email: defaultAddr.vendor_email || '',
          pan_no: defaultAddr.pan_no || '',
          gstin: defaultAddr.gstin || '',
          vendor_number: defaultAddr.vendor_number || '',
          entity_type: defaultAddr.entity_type || '',
        });
      } else {
        setSelectedVendorAddressId(null);
        formik.setFieldValue('vendor_location_id', null);
        formik.setFieldValue('vendor_address', { ...vendorInitialAddress });
      }
    }

    fetchSummary(vendor_id, formik.values.store_id);
  };

  // Store Logic
  const handleStoreChange = async (store_id: string | null) => {
    formik.setFieldValue('store_id', store_id);
    if (!store_id) {
      formik.setFieldValue('billing_address', { ...initialAddress, store_name: '' });
      formik.setFieldValue('shipping_address', { ...initialAddress });
      return;
    }

    const resLoc = await dispatch(fetchStoreLocationsByStoreId({ id: store_id }))

    fetchSummary(formik.values.vendor_id, store_id);
  };

  const fetchSummary = async (v_id: string | null, s_id: string | null) => {
    if (!v_id) return;

    // Find company_id for the selected store
    let company_id = null;
    if (s_id) {
      const selectedStore = storesGrouped.flatMap(g => g.items).find(i => i.store_id === s_id);
      company_id = selectedStore?.company_id;
    }

    const [resAmt, resHist] = await Promise.all([
      dispatch(GetPendingVendorAmount({ id: v_id, type: partySummaryType, company_id, store_id: s_id })),
      dispatch(GetVendorPaymentHistory({ id: v_id, company_id })),
    ]);

    if (GetPendingVendorAmount.fulfilled.match(resAmt)) {
      setPartyAmountData(resAmt.payload?.data || {});
    }
    if (GetVendorPaymentHistory.fulfilled.match(resHist)) {
      setPaymentHistory(resHist.payload?.data || []);
    }
  };

  // Handle same as billing checkbox
  useEffect(() => {
    if (sameAsBilling) {
      setOriginalShipping(formik.values.shipping_address);
      formik.setFieldValue('shipping_address', { ...formik.values.billing_address });
    } else {
      formik.setFieldValue('shipping_address', { ...originalShipping });
    }
  }, [sameAsBilling]);

  return (
    <PageContainer title={isEditMode ? t.edit_purchase : t.new_purchase} onSubmit={formik.handleSubmit} isSubmitLoading={formik.isSubmitting}>
      <ScrollView style={styles.formScroll} contentContainerStyle={[styles.formContent, { paddingBottom: 350 }]} keyboardShouldPersistTaps="handled">

        {/* Header Info */}
        <View style={styles.compactCard}>
          <SimpliDateTimePicker
            label={t.po_date || 'PO Date'}
            required
            placeholder={t.select_po_date || 'Select PO Date'}
            value={formik.values.po_date}
            onChange={(val) => formik.setFieldValue('po_date', val)}
            maximumDate={new Date()}
            dense={true}
            containerStyle={{ marginBottom: 4 }}
            outlineStyle={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
            error={formik.touched.po_date && formik.errors.po_date ? String(formik.errors.po_date) : undefined}
          />
          <CustomDropdown
            label={t.vendor}
            placeholder={t.select_vendor}
            options={vendorOptions}
            value={formik.values.vendor_id}
            onSelect={handleVendorChange}
            searchable
            disabled={isEditMode}
            showClear={!isEditMode}
            style={{ height: 38 }}
            error={formik.touched.vendor_id && formik.errors.vendor_id ? String(formik.errors.vendor_id) : undefined}
          />
          <CustomDropdown
            label={t.store}
            placeholder={t.select_store}
            options={storeOptions}
            value={formik.values.store_id}
            onSelect={handleStoreChange}
            searchable
            disabled={isEditMode}
            showClear={!isEditMode}
            style={{ height: 38 }}
            error={formik.touched.store_id && formik.errors.store_id ? String(formik.errors.store_id) : undefined}
          />
          {formik.values.store_id && (
            <View style={{ marginTop: 4, marginBottom: 4 }}>
              <TextInput
                label={c.financial_year || "Financial Year"}
                value={resolvedFyName}
                mode="outlined"
                dense={true}
                style={[styles.input, { height: 38, backgroundColor: '#f1f5f9', color: '#64748b' }]}
                outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                disabled={true}
              />
            </View>
          )}
        </View>

        {/* Vendor Details & Address Selection */}
        {formik.values.vendor_id && (
          <Surface style={[styles.infoCard, { padding: 12, marginBottom: 12 }]} elevation={1}>
            <View style={styles.infoCardHeader}>
              <View>
                <Text style={styles.infoCardTitle}>{formik.values.vendor_address.vendor_name || 'Vendor Details'}</Text>
              </View>
            </View>

            {vendorAddressOptions.length > 0 && (
              <View style={{ marginTop: 8, marginBottom: 8 }}>
                <Text style={styles.label}>{t.vendor_address || 'Vendor Address Location'}</Text>
                <CustomDropdown
                  options={vendorAddressOptions}
                  value={selectedVendorAddressId}
                  onSelect={handleVendorAddressSelect}
                  placeholder={t.select_vendor_address || 'Select Vendor Address'}
                  containerStyle={{ marginVertical: 0 }}
                  style={{ height: 38 }}
                />
              </View>
            )}

            <View style={{ marginTop: 8, marginBottom: 8, gap: 8 }}>
              <Text style={styles.sectionTitle}>{t.vendor_address_details || 'Vendor Address Details'}</Text>

              <TextInput
                label={t.line1 || 'Address Line 1'}
                value={formik.values.vendor_address.line1}
                onChangeText={(val) => formik.setFieldValue('vendor_address.line1', val)}
                mode="outlined"
                dense={true}
                style={[styles.input, { height: 38, marginBottom: 8 }]}
                outlineStyle={{ borderRadius: 10 }}
              />
              <TextInput
                label={t.line2 || 'Address Line 2'}
                value={formik.values.vendor_address.line2}
                onChangeText={(val) => formik.setFieldValue('vendor_address.line2', val)}
                mode="outlined"
                dense={true}
                style={[styles.input, { height: 38, marginBottom: 8 }]}
                outlineStyle={{ borderRadius: 10 }}
              />
              <View style={styles.gridRow}>
                <View style={styles.gridCol}>
                  <TextInput
                    label={t.city || 'City'}
                    value={formik.values.vendor_address.city}
                    onChangeText={(val) => formik.setFieldValue('vendor_address.city', val)}
                    mode="outlined"
                    dense={true}
                    style={[styles.input, { height: 38, marginBottom: 8 }]}
                    outlineStyle={{ borderRadius: 10 }}
                  />
                </View>
                <View style={styles.gridCol}>
                  <TextInput
                    label={t.pincode || 'Pincode'}
                    value={formik.values.vendor_address.zipcode}
                    onChangeText={(val) => formik.setFieldValue('vendor_address.zipcode', val.replace(/[^0-9]/g, '').slice(0, 6))}
                    keyboardType="numeric"
                    maxLength={6}
                    mode="outlined"
                    dense={true}
                    style={[styles.input, { height: 38, marginBottom: 8 }]}
                    outlineStyle={{ borderRadius: 10 }}
                  />
                </View>
              </View>

              <View style={{ marginBottom: 8 }}>
                <Text style={styles.label}>{t.state || 'State'}</Text>
                <CustomDropdown
                  options={stateOptions}
                  value={formik.values.vendor_address.state}
                  onSelect={(val) => formik.setFieldValue('vendor_address.state', val)}
                  placeholder={t.select_state || 'Select State'}
                  containerStyle={{ marginVertical: 0 }}
                  style={{ height: 38 }}
                  searchable={true}
                />
              </View>

              <TextInput
                label={t.phone_no || 'Phone Number'}
                value={formik.values.vendor_address.phone_no}
                onChangeText={(val) => formik.setFieldValue('vendor_address.phone_no', val.replace(/[^0-9]/g, '').slice(0, 10))}
                keyboardType="phone-pad"
                maxLength={10}
                mode="outlined"
                dense={true}
                style={[styles.input, { height: 38, marginBottom: 8 }]}
                outlineStyle={{ borderRadius: 10 }}
              />
            </View>

            <View style={{ marginTop: 16 }}>
              <PartyOutstandingSummaryUI
                type={partySummaryType}
                data={partyAmountData}
                party_details={false}
                paymentHistory={paymentHistory}
                label={te.vendor_summary}
              />
            </View>
          </Surface>
        )}

        {/* Addresses */}
        <View style={[styles.card, { padding: 12, gap: 8 }]}>
          <Text style={styles.sectionTitle}>{t.billing_address || 'Billing Address'}</Text>

          <TextInput
            label={t.street || 'Street'}
            value={formik.values.billing_address.street}
            mode="outlined"
            disabled={true}
            dense={true}
            style={[styles.input, { height: 38, marginBottom: 8 }]}
            outlineStyle={{ borderRadius: 10 }}
          />
          <TextInput
            label={t.street_line2 || 'Street Line 2'}
            value={formik.values.billing_address.street_line2}
            mode="outlined"
            disabled={true}
            dense={true}
            style={[styles.input, { height: 38, marginBottom: 8 }]}
            outlineStyle={{ borderRadius: 10 }}
          />
          <View style={styles.gridRow}>
            <View style={styles.gridCol}>
              <TextInput
                label={t.city || 'City'}
                value={formik.values.billing_address.city}
                mode="outlined"
                disabled={true}
                dense={true}
                style={[styles.input, { height: 38, marginBottom: 8 }]}
                outlineStyle={{ borderRadius: 10 }}
              />
            </View>
            <View style={styles.gridCol}>
              <TextInput
                label={t.pincode || 'Pincode'}
                value={formik.values.billing_address.pincode}
                mode="outlined"
                disabled={true}
                dense={true}
                style={[styles.input, { height: 38, marginBottom: 8 }]}
                outlineStyle={{ borderRadius: 10 }}
              />
            </View>
          </View>

          <View style={{ marginBottom: 12 }}>
            <Text style={styles.label}>{t.state || 'State'}</Text>
            <CustomDropdown
              options={stateOptions}
              value={formik.values.billing_address.state}
              onSelect={() => { }}
              placeholder={t.select_state}
              disabled={true}
              containerStyle={{ marginVertical: 0 }}
              style={{ height: 38 }}
            />
          </View>

          <TextInput
            label={t.phone_no || 'Phone Number'}
            value={formik.values.billing_address.phone_no}
            mode="outlined"
            disabled={true}
            dense={true}
            style={[styles.input, { height: 38, marginBottom: 8 }]}
            outlineStyle={{ borderRadius: 10 }}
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
              <Text style={{  fontWeight: '600',marginTop:3 }}>{t.same_ad || 'Same as billing address'}</Text>
            </TouchableOpacity>
          </View>

          <Divider style={{ marginVertical: 16 }} />

          <Text style={styles.sectionTitle}>{t.shipping_address || 'Shipping Address'}</Text>

          <TextInput
            label={t.street || 'Street'}
            value={formik.values.shipping_address.street}
            onChangeText={(val) => formik.setFieldValue('shipping_address.street', val)}
            mode="outlined"
            dense={true}
            style={[styles.input, { height: 38, marginBottom: 8 }]}
            outlineStyle={{ borderRadius: 10 }}
            error={formik.touched.shipping_address?.street && !!formik.errors.shipping_address?.street}
          />
          {formik.touched.shipping_address?.street && formik.errors.shipping_address?.street && (
            <Text style={{ color: theme.colors.error, fontSize: 12, marginTop: -8, marginBottom: 8, marginLeft: 4 }}>{String(formik.errors.shipping_address.street)}</Text>
          )}

          <TextInput
            label={t.street_line2 || 'Street Line 2'}
            value={formik.values.shipping_address.street_line2}
            onChangeText={(val) => formik.setFieldValue('shipping_address.street_line2', val)}
            mode="outlined"
            dense={true}
            style={[styles.input, { height: 38, marginBottom: 8 }]}
            outlineStyle={{ borderRadius: 10 }}
          />

          <View style={styles.gridRow}>
            <View style={styles.gridCol}>
              <TextInput
                label={t.city || 'City'}
                value={formik.values.shipping_address.city}
                onChangeText={(val) => formik.setFieldValue('shipping_address.city', val)}
                mode="outlined"
                dense={true}
                style={[styles.input, { height: 38, marginBottom: 8 }]}
                outlineStyle={{ borderRadius: 10 }}
                error={formik.touched.shipping_address?.city && !!formik.errors.shipping_address?.city}
              />
              {formik.touched.shipping_address?.city && formik.errors.shipping_address?.city && (
                <Text style={{ color: theme.colors.error, fontSize: 12, marginTop: -8, marginBottom: 8, marginLeft: 4 }}>{String(formik.errors.shipping_address.city)}</Text>
              )}
            </View>
            <View style={styles.gridCol}>
              <TextInput
                label={t.pincode || 'Pincode'}
                value={formik.values.shipping_address.pincode}
                onChangeText={(val) => formik.setFieldValue('shipping_address.pincode', val)}
                mode="outlined"
                dense={true}
                style={[styles.input, { height: 38, marginBottom: 8 }]}
                outlineStyle={{ borderRadius: 10 }}
                keyboardType="numeric"
                maxLength={6}
                error={formik.touched.shipping_address?.pincode && !!formik.errors.shipping_address?.pincode}
              />
              {formik.touched.shipping_address?.pincode && formik.errors.shipping_address?.pincode && (
                <Text style={{ color: theme.colors.error, fontSize: 12, marginTop: -8, marginBottom: 8, marginLeft: 4 }}>{String(formik.errors.shipping_address.pincode)}</Text>
              )}
            </View>
          </View>

          <View style={{ marginBottom: 12 }}>
            <CustomDropdown
              options={stateOptions}
              value={formik.values.shipping_address.state}
              onSelect={(val) => formik.setFieldValue('shipping_address.state', val)}
              placeholder={t.select_state}
              searchable
              error={formik.touched.shipping_address?.state && formik.errors.shipping_address?.state ? String(formik.errors.shipping_address.state) : undefined}
              containerStyle={{ marginVertical: 0 }}
              style={{ height: 38 }}
            />
          </View>

          <TextInput
            label={t.phone_no || 'Phone Number'}
            value={formik.values.shipping_address.phone_no}
            onChangeText={(val) => formik.setFieldValue('shipping_address.phone_no', val)}
            mode="outlined"
            dense={true}
            style={[styles.input, { height: 38, marginBottom: 8 }]}
            outlineStyle={{ borderRadius: 10 }}
            keyboardType="phone-pad"
            maxLength={10}
          />
        </View>
      </ScrollView>
    </PageContainer>
  );
};

export default NewPurchaseOrderScreen;
