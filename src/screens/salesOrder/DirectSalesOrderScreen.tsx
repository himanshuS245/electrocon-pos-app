// Direct Sales Order Screen
import React, { useEffect, useState, useMemo } from 'react';
import { View, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFormik } from 'formik';
import moment from 'moment';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { TextInput, Surface, Divider, List } from 'react-native-paper';

import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CustomDropdown from '@components/CustomDropdown';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import CommonCustomerSearch from '@components/CommonCustomerSearch';
import { PartyOutstandingSummaryUI } from '@components/Partysummary/PartyOutstandingSummaryUI';
import CustomImageUpload from '@components/CustomImageUpload';
import TermsAndConditionSelect from '@components/TermsAndConditionSelect';
import CommonPaymentHandling from '@components/CommonPaymentHandling';
import SegmentedControl from '@components/SegmentedControl';
import CommonDataTable from '@components/CommonDataTable';
import CommonProductSearch from '@components/CommonProductSearch';
import AddSoItemModal from './components/AddSoItemModal';
import SalesOrderItemCard from './components/SalesOrderItemCard';
import SaleSerialCodeScannerModal from '@/src/components/SaleSerialCodeScannerModal';
import CommissionAgentSection from '../commission_person/components/CommissionAgentSection';
import AdditionalChargesModal from '@components/AdditionalChargesModal';
import AppSwitch from '@components/AppSwitch';
import { formatSignedRoundOff, resolveVipDiscountOn } from '@/src/helpers/decimalHelper';

import { AppDispatch, currentScreenLangData, getVariantAllowUOM, setGlobalLoading, userTheme } from '@store';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { theme } from '@theme';
import { useSo } from './useSo';
import { useGSTINVerifier } from '../../hooks/useGSTINVerifier';
import { useImageUpload } from '../../hooks/useImageUpload';
import { fetchTermsConditionByType } from '../terms-condition/termsConditionSlice';
import { fetchUomDD, GetConvertedQuantity } from '../uom/uomSlice';
import { soSchema } from '@/src/constants/validations';
import { Utils } from '@/src/services';
import ROUTES from '@/src/constants/route-constants';
import { PRICE_TYPE_OPTIONS, DEFAULT_PRICE_TYPE } from '@/src/constants/priceType';
import { GRID_NAMES } from '@/src/constants/common-constants';
import useAllowNegativeStock from '@/src/hooks/useAllowNegativeStock';

import {
  fetchCustomerNameSearch,
  fetchCustomerNumberSearch,
  directSalesOrderAction,
  fetchItemDataBySKU,
} from './salesOrderSlice';
import {
  fetchAllStores,
  selectStoresGrouped,
  fetchStoreLocationsByStoreId,
  selectStoreLocation,
} from '../store/storeSlice';
import { user_company, getDefaultCompany, getSalespersonsDropdown, salespersons_list } from '../user/userSlice';
import { selectUser } from '../auth/authSlice';
import { fetchStates, selectStates } from '../customer/customerSlice';
import VipDiscountInfo from '@components/VipDiscountInfo';
import { createDirectSoDraft, finalizeDirectSoDraft, getDirectSoDraft, updateDirectSoDraft } from './salesOrderService';
import { DeleteFile, files, GetFiles, makeFileEmpty } from '../grn/grnSlice';
import DirectSoDraftActivityModal from './components/DirectSoDraftActivityModal';
import { usePermission } from '@hooks/use-permission';
import { permissionModule, permissionActions } from '@constants/permission-constants';
import {
  GetPendingCustomerAmount,
  GetCustomerPaymentHistory,
} from '../accounts/coa/coaSlice';

const initialAddress = {
  street: '',
  street_line2: '',
  city: '',
  pincode: '',
  state: '',
};

const DirectSalesOrderScreen: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const selectedTheme = useSelector(userTheme);
  const t = useSelector(currentScreenLangData('sales')) || {} as any;
  const c = useSelector(currentScreenLangData('common')) || {} as any;
  const te = useSelector(currentScreenLangData('purchase_enquiry')) || {} as any;

  const allowNegativeStock = useAllowNegativeStock();
  const allowNegativeStockRef = React.useRef(allowNegativeStock);

  // Sync ref so async handlers always read the latest value
  useEffect(() => {
    allowNegativeStockRef.current = allowNegativeStock;
  }, [allowNegativeStock]);

  const storesGrouped = useSelector(selectStoresGrouped) || [];
  const states = useSelector(selectStates) || [];
  const storeLocation = useSelector(selectStoreLocation);
  const companiesData = useSelector(user_company) || [];
  const salespersons = useSelector(salespersons_list) || [];
  const loggedInUser = useSelector(selectUser);

  const findStore = (storeId: string | null) => {
    if (!storeId) return null;
    for (const company of storesGrouped) {
      const store = company.items?.find((item: any) => item.store_id === storeId);
      if (store) return store;
    }
    return null;
  };

  const salespersonOptions = useMemo(() => {
    return (salespersons || []).map((sp: any) => ({
      label: sp.full_name || `${sp.first_name || ''} ${sp.last_name || ''}`.trim() || sp.email,
      value: sp.user_id
    }));
  }, [salespersons]);

  useEffect(() => {
    dispatch(getSalespersonsDropdown());
  }, [dispatch]);

  const [partyAmountData, setPartyAmountData] = useState<any>(null);
  const [paymentHistory, setPaymentHistory] = useState<any[]>([]);
  const [sameAsBilling, setSameAsBilling] = useState(false);
  const [itemPopUpFlag, setItemPopUpFlag] = useState(false);
  const [scannerVisible, setScannerVisible] = useState(false);
  const [scannerRowIndex, setScannerRowIndex] = useState<number | null>(null);

  const [payments, setPayments] = useState<any[]>([]);
  const [paymentResetTrigger, setPaymentResetTrigger] = useState(0);
  const [userHasToggledRefund, setUserHasToggledRefund] = useState(false);
  const [expandedCustomer, setExpandedCustomer] = useState(true);
  const [expandedAddress, setExpandedAddress] = useState(false);
  const [chargesModalVisible, setChargesModalVisible] = useState(false);

  // Direct Sale draft: ?draft_id= reopens a saved draft to edit or finalize it
  const { draft_id } = useLocalSearchParams<{ draft_id?: string }>();
  const draftId = draft_id ? String(draft_id) : null;
  const [draftInfo, setDraftInfo] = useState<any>(null);
  const [isActivityVisible, setIsActivityVisible] = useState(false);
  const { hasPermission } = usePermission();
  const canAddDraft = hasPermission(permissionModule.DIRECT_SALE_DRAFT, permissionActions.ADD);
  const canEditDraft = hasPermission(permissionModule.DIRECT_SALE_DRAFT, permissionActions.EDIT);
  const canFinalizeDraft = hasPermission(permissionModule.DIRECT_SALE_DRAFT, permissionActions.FINALIZE);
  const canViewDraft = hasPermission(permissionModule.DIRECT_SALE_DRAFT, permissionActions.HISTORY);
  const saveModeRef = React.useRef<'submit' | 'draft'>('submit');
  const draftLoadedRef = React.useRef(false);

  const {
    gstinValidating: isGstinLoading,
    gstinVerified,
    gstinChecked,
    extractedPan,
    verifyGSTIN,
    resetVerification
  } = useGSTINVerifier();

  const [panMismatch, setPanMismatch] = useState(false);

  const formik = useFormik({
    initialValues: {
      so_date: moment().format("YYYY-MM-DD"),
      store_id: null as string | null,
      sales_person_id: null as string | null,
      price_type: DEFAULT_PRICE_TYPE,
      customer_name: "",
      customer_id: null as string | null,
      include_gst: 0,
      phone_no: "",
      gstin: "",
      aadhar_no: "",
      pan_no: "",
      due_date: "" as string,
      address: { ...initialAddress, store_name: "" },
      billing_address: { ...initialAddress },
      shipping_address: { ...initialAddress },
      is_refund: false,
    },
    validationSchema: soSchema,
    onSubmit: async (values) => {
      if (isGstinLoading) {
        Toast.show({ type: 'info', text1: 'GSTIN verification in progress. Please wait.' });
        return;
      }

      if (values.gstin && !gstinVerified) {
        Toast.show({ type: 'error', text1: 'Invalid GSTIN. Please verify.' });
        return;
      }

      if (panMismatch) {
        Toast.show({ type: 'error', text1: 'PAN does not match GSTIN. Please correct the PAN number.' });
        return;
      }

      const hasItemErrors = items.some((item: any) => item.errors && Object.keys(item.errors).length > 0) || items.length === 0;
      if (hasItemErrors) {
        Toast.show({ type: 'error', text1: items.length === 0 ? 'Please add at least one item' : 'Please fix item errors' });
        return;
      }

      dispatch(setGlobalLoading(true));
      try {
        const itemPayload = buildPayload(items);
        const summary = soSumaryPayload(soSummary);
        const payload = {
          ...values,
          is_refund: values.is_refund,
          due_date: values.due_date ? moment(values.due_date).format('YYYY-MM-DD') : null,
          items: itemPayload,
          ...summary,
          payments: payments.filter(p => p.amount > 0).map(p => ({
            ...p,
            payment_reference_date: p.payment_reference_date ? moment(p.payment_reference_date).format('YYYY-MM-DD') : null
          })),
        };

        const mode = saveModeRef.current;
        saveModeRef.current = 'submit';

        // Save as Draft / Update Draft: only the draft is saved, stock gets reserved
        if (mode === 'draft') {
          try {
            const body = { ...payload, form_json: { values, items, soSummary, termsId, selectedCommissions, payments } };
            const draftRes = draftId ? await updateDirectSoDraft(draftId, body) : await createDirectSoDraft(body);
            const savedDraftId = draftId || draftRes?.data?.draft_id;
            if (savedDraftId && localImages.length > 0) {
              await handleUpload(savedDraftId, 'direct_so_draft');
            }
            Toast.show({ type: 'success', text1: `${t.draft_saved || 'Draft saved'}: ${draftRes?.data?.draft_number || ''}` });
            handleCancel();
            router.replace(ROUTES.MAIN.DIRECT_SALE_DRAFTS as any);
          } catch (error: any) {
            Toast.show({ type: 'error', text1: error?.message || 'Error saving draft' });
          }
          return;
        }

        // Finalize Draft: save the latest changes, then run the direct sale flow
        if (draftId) {
          try {
            await updateDirectSoDraft(draftId, { ...payload, form_json: { values, items, soSummary, termsId, selectedCommissions, payments } });
            const finalRes = await finalizeDirectSoDraft(draftId);
            const so_id = finalRes?.data?.so_id;
            Toast.show({ type: 'success', text1: 'Direct SO Created successfully' });
            if (localImages.length > 0) {
              await handleUpload(so_id, 'sales');
            }
            handleCancel();
            router.replace({ pathname: ROUTES.MAIN.SALES_FORM, params: { id: so_id, mode: 'view' } } as any);
          } catch (error: any) {
            Toast.show({ type: 'error', text1: error?.message || 'Error finalizing draft' });
          }
          return;
        }

        const res = await dispatch(directSalesOrderAction(payload));
        if (directSalesOrderAction.fulfilled.match(res)) {
          const so_id = res?.payload?.data?.so_id;
          Toast.show({ type: 'success', text1: 'Direct SO Created successfully' });
          if (localImages.length > 0) {
            await handleUpload(so_id, 'sales');
          }
          handleCancel();
          router.replace({ pathname: ROUTES.MAIN.SALES_FORM, params: { id: so_id, mode: 'view' } } as any);
        } else {
          Toast.show({ type: 'error', text1: String(res.payload) || 'Error in SO Submit' });
        }
      } finally {
        dispatch(setGlobalLoading(false));
      }
    },
  });

  const isSameState = useMemo(() => {
    const storeState = formik.values.address?.state;
    const shippingState = formik.values.shipping_address?.state;
    if (!storeState || !shippingState) return true;
    return storeState.trim().toLowerCase() === shippingState.trim().toLowerCase();
  }, [formik.values.address?.state, formik.values.shipping_address?.state]);

  const {
    items,
    setItems,
    soSummary,
    setSoSummary,
    calculationSO,
    handleValueChange,
    handleItemDelete,
    setDataInItems,
    termsId,
    setTermsId,
    buildPayload,
    soSumaryPayload,
    onDiscountChange,
    selectedCommissions,
    setSelectedCommissions,
    addCommissionAgent,
    removeCommissionAgent,
    updateCommissionAgent,
    onChargesChange,
    onRoundOffChange,
  } = useSo({ isSameState, includeGst: formik.values.include_gst === 1 });

  // Load the draft once the stores are there (the default store effect would overwrite store_id otherwise)
  useEffect(() => {
    if (!draftId || draftLoadedRef.current || storesGrouped.length === 0) return;
    draftLoadedRef.current = true;
    (async () => {
      try {
        const res = await getDirectSoDraft(draftId);
        const draft = res?.data;
        if (!draft || draft.status !== 'DRAFT') {
          Toast.show({ type: 'info', text1: t.draft_not_editable || 'This draft can no longer be edited' });
          router.replace(ROUTES.MAIN.DIRECT_SALE_DRAFTS as any);
          return;
        }
        const state = draft.form_json || {};
        const values = { ...formik.initialValues, ...(state.values || {}) };
        formik.setValues(values);
        if (values.store_id) dispatch(fetchStoreLocationsByStoreId({ id: values.store_id }));
        if (values.gstin) verifyGSTIN(values.gstin);
        setItems(state.items || []);
        if (state.soSummary) {
          const restoredVipOn = state.soSummary.very_special_discount_on
            ? resolveVipDiscountOn(state.soSummary, 'before_tax')
            : (Number(state.soSummary.very_special_discount_amt || 0) > 0 || Number(state.soSummary.very_special_discount_value || 0) > 0
              ? 'after_tax'
              : 'before_tax');
          setSoSummary({ ...state.soSummary, very_special_discount_on: restoredVipOn });
        }
        setTermsId(state.termsId || null);
        setSelectedCommissions(state.selectedCommissions || []);
        setPayments(state.payments || []);
        setPaymentResetTrigger(prev => prev + 1);
        setDraftInfo({ draft_number: draft.draft_number, status: draft.status });
        dispatch(GetFiles({ id: draftId, type: 'direct_so_draft' }));
      } catch (error: any) {
        Toast.show({ type: 'error', text1: error?.message || 'Error loading draft' });
      }
    })();
  }, [draftId, storesGrouped]);

  // When negative stock is toggled ON, clear any existing stock errors on items
  useEffect(() => {
    if (allowNegativeStock && items?.length > 0) {
      setItems((prevItems: any[]) => {
        let changed = false;
        const updated = prevItems.map((item: any) => {
          if (item.errors?.quantity?.includes?.('Insufficient stock') || item.errors?.stock) {
            changed = true;
            const newErrors = { ...item.errors };
            delete newErrors.quantity;
            delete newErrors.stock;
            return { ...item, errors: newErrors };
          }
          return item;
        });
        return changed ? updated : prevItems;
      });
    }
  }, [allowNegativeStock]);

  const debounceTimerRef = React.useRef<any>(null);

  const handleGetConvertedQTY = async ({ item, uomID, physicalQty, rowIndex }: any) => {
    const variantId = item?.variant_id;
    const uom_id = uomID ?? item?.uom_id;
    const phy_qty = physicalQty ?? item?.quantity;

    if (!uom_id || !phy_qty || !variantId || phy_qty <= 0) {
      return;
    }

    const payload = {
      quantity: phy_qty,
      variant_id: variantId
    };

    const res = await dispatch(GetConvertedQuantity({ id: uom_id, data: payload }) as any);
    if (GetConvertedQuantity.fulfilled.match(res)) {
      const convertedQTY = res.payload?.data?.quantity;
      if (convertedQTY === undefined) return;

      setItems((prevItems: any[]) => {
        const updatedItems = [...prevItems];
        const currentItem = { ...updatedItems[rowIndex] };
        if (!currentItem) return prevItems;

        currentItem.converted_qty = convertedQTY;
        if (!currentItem.errors) currentItem.errors = {};

        if (!allowNegativeStockRef.current && convertedQTY > Number(currentItem.store_stock_quantity)) {
          currentItem.errors.quantity = `Insufficient stock: Re-check store quantity`;
        } else {
          delete currentItem.errors.quantity;
        }

        updatedItems[rowIndex] = currentItem;
        return updatedItems;
      });
    }
  };

  const debounceGetConvertedQTY = (args: any) => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      handleGetConvertedQTY(args);
    }, 300);
  };

  const handleItemValueChange = (rowData: any, field: string, value: any, rowIndex: number) => {
    handleValueChange(rowData, field, value, rowIndex);
  };



  const backendFiles = useSelector(files) || [];
  const {
    localImages,
    pickImages: handleFileSelect,
    removeLocalImage: removeFile,
    clearLocalImages,
    handleUpload
  } = useImageUpload(draftId ? 'direct_so_draft' : 'sales');

  useEffect(() => {
    if (!draftId) {
      dispatch(makeFileEmpty());
    }
    return () => {
      dispatch(makeFileEmpty());
    };
  }, [dispatch, draftId]);

  const stateOptions = useMemo(() => states.map((s: any) => ({ label: s.label, value: s.value })), [states]);
  const storeOptions = useMemo(() => {
    return storesGrouped.flatMap((group: any) =>
      group.items.map((item: any) => ({ label: `${group.label} - ${item.store_name}`, value: item.store_id }))
    );
  }, [storesGrouped]);

  const resolvedFyName = useMemo(() => {
    const currentStoreId = formik.values.store_id;
    if (!currentStoreId) return "-";

    const selectedStoreObj = findStore(currentStoreId);
    const selectedCompany = companiesData?.find((comp: any) => comp.company_id === selectedStoreObj?.company_id);
    return selectedCompany?.fy_name || "-";
  }, [formik.values.store_id, companiesData, storesGrouped]);

  const handleCancel = () => {
    formik.resetForm();
    setItems([]);
    setSoSummary({
      total: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      netTotal: 0,
      total_taxable_amt: 0,
      total_discount_amt: 0,
      very_special_discount_on: 'before_tax',
      very_special_discount_type: 'percent',
      very_special_discount_value: 0,
      very_special_discount_amt: 0,
      discountedAmount: 0,
      net_amount: 0,
      charges: [],
      total_charge: 0,
      total_charge_gst: 0,
      total_amount: 0,
      rawNetPayable: 0,
      round_off: 0,
      is_round_off: true,
      errors: {}
    });
    setPartyAmountData(null);
    setPaymentHistory([]);
    resetVerification();
    setPaymentResetTrigger(prev => prev + 1);
    clearLocalImages();
    dispatch(makeFileEmpty());
  };

  useEffect(() => {
    dispatch(setGlobalLoading(true));
    Promise.all([
      dispatch(fetchStates()),
      dispatch(fetchAllStores()),
      dispatch(fetchTermsConditionByType("SO")),
      dispatch(fetchUomDD()),
      dispatch(getDefaultCompany()),
    ]).finally(() => dispatch(setGlobalLoading(false)));
  }, [dispatch]);

  useEffect(() => {
    if (storesGrouped.length > 0 && !formik.values.store_id) {
      const firstStore = storesGrouped[0]?.items?.[0];
      if (firstStore) {
        formik.setFieldValue("store_id", firstStore.store_id);
        dispatch(fetchStoreLocationsByStoreId({ id: firstStore.store_id }));
      }
    }
  }, [storesGrouped]);

  useEffect(() => {
    if (storeLocation) {
      formik.setFieldValue("address", storeLocation.billing_address);
    }
  }, [storeLocation]);

  const handleStoreChange = async (store_id: string | null) => {
    formik.setFieldValue('store_id', store_id);
    if (!store_id) {
      formik.setFieldValue('address', { ...initialAddress, store_name: "" });
      return;
    }
    dispatch(fetchStoreLocationsByStoreId({ id: store_id }));
  };

  const handleCustomerSelect = (customer: any) => {
    if (!customer) {
      formik.setFieldValue('customer_id', null);
      formik.setFieldValue('include_gst', 0);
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
    formik.setFieldValue('include_gst', Number(customer.include_gst) === 1 ? 1 : 0);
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

    formik.setFieldValue('billing_address', billing);
    formik.setFieldValue('shipping_address', shipping);
  };

  useEffect(() => {
    if (formik.values.gstin) {
      verifyGSTIN(formik.values.gstin);
    }
  }, [formik.values.gstin]);

  useEffect(() => {
    const fetchPartyData = async () => {
      const { customer_id, store_id } = formik.values;
      if (customer_id) {
        let company_id = null;
        if (store_id) {
          const selectedStore = storesGrouped.flatMap(c => c.items).find(s => s.store_id == store_id);
          if (selectedStore) company_id = selectedStore.company_id;
        }

        const pendingRes = await dispatch(GetPendingCustomerAmount({ id: customer_id, company_id, store_id })) as any;
        if (GetPendingCustomerAmount.fulfilled.match(pendingRes)) {
          setPartyAmountData(pendingRes.payload?.data || {});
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
  }, [formik.values.customer_id, formik.values.store_id]);

  useEffect(() => {
    if (sameAsBilling) {
      formik.setFieldValue('shipping_address', { ...formik.values.billing_address });
    }
  }, [sameAsBilling, formik.values.billing_address]);

  const isSubmitDisabled = formik.isSubmitting || items.length === 0 || !formik.values.store_id || !formik.values.customer_name;

  const gridColumns = [
    { field: "image", header: t.image || "Image" },
    { field: "product_name", header: t.product_name, required: true },
    { field: "store_qty", header: t.store_qty },
    { field: "uom", header: c.uom },
    { field: "price", header: t.price_excl_gst || "Price (Excl. GST)", required: true },
    { field: "incl_price", header: t.price_incl_gst || "Price (Incl. GST)", required: true },
    { field: "quantity", header: t.quantity, required: true },
    { field: "sub_total", header: t.sub_total },
    { field: "discount", header: t.discount },
    { field: "total_discount", header: t.total_discount },
    { field: "taxable_amt", header: t.taxable_amt },
    { field: "cgst", header: t.cgst },
    { field: "sgst", header: t.sgst },
    { field: "igst", header: t.igst },
    { field: "item_total", header: t.item_total },
  ];

  const listHeader = useMemo(() => (
    <View style={styles.formContent}>
      {/* Basic Info Card */}
      <Surface style={[styles.compactNestedCard, { padding: 10 }]} elevation={1}>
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
            disabled={items.length > 0}
            dense={true}
            containerStyle={{ marginVertical: 0, marginBottom: 4 }}
            style={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
          />
        </View>
        {formik.values.store_id && (
          <View style={{ marginTop: 4, marginBottom: 4 }}>
            <TextInput
              label={c.financial_year || "Financial Year"}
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
          <View style={[styles.addressCard, { marginTop: 4, padding: 6 }]}>
            <Text style={{ fontWeight: '700', marginBottom: 2, fontSize: 12 }}>{(formik.values.address as any).store_name || t.store_address || "Store Address"}</Text>
            <Text style={[styles.addressText, { fontSize: 12, lineHeight: 16 }]}>{formik.values.address.street}</Text>
            {formik.values.address.street_line2 && <Text style={[styles.addressText, { fontSize: 12, lineHeight: 16 }]}>{formik.values.address.street_line2}</Text>}
            <Text style={[styles.addressText, { fontSize: 12, lineHeight: 16 }]}>{formik.values.address.city} - {formik.values.address.pincode}</Text>
            <Text style={[styles.addressText, { fontSize: 12, lineHeight: 16 }]}>{formik.values.address.state}</Text>
          </View>
        )}

        <View style={{ marginTop: 4, marginBottom: 0 }}>
          <SimpliDateTimePicker
            label={t.due_date || 'Due Date'}
            placeholder={t.select_due_date}
            value={formik.values.due_date}
            onChange={(date) => formik.setFieldValue('due_date', date)}
            minimumDate={new Date()}
            dense={true}
            containerStyle={{ marginBottom: 0 }}
            outlineStyle={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
          />
        </View>
      </Surface>

      {/* Customer Info Card - Collapsible */}
      <List.Accordion
        title={
          <Text style={styles.compactAccordionTitle}>
            {t.customer_details || 'Customer Details'} <Text style={{ color: theme.colors.error }}>*</Text>
          </Text>
        }
        style={styles.compactAccordionHeader}
        titleStyle={styles.compactAccordionTitle}
        left={props => <MaterialCommunityIcons {...props} name="account-tie" size={20} color={selectedTheme.primary} />}
      >
        <View style={styles.fullWidthCollapsibleContent}>
          <Surface style={styles.compactNestedCard} elevation={1}>
            <CommonCustomerSearch
              label={t.customer_name || 'Customer Name'}
              value={formik.values.customer_name}
              onChange={(val) => formik.setFieldValue('customer_name', val)}
              onSelect={handleCustomerSelect}
              searchType="name"
              searchByNameAction={fetchCustomerNameSearch}
              placeholder={t.search_customer_name || 'Search by Name'}
              error={(formik.touched.customer_name || formik.submitCount > 0) && formik.errors.customer_name ? String(formik.errors.customer_name) : undefined}
              t={t}
              dense={true}
            />

            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <CommonCustomerSearch
                  label={t.customer_number}
                  value={formik.values.phone_no}
                  onChange={(val) => formik.setFieldValue('phone_no', val)}
                  onSelect={handleCustomerSelect}
                  searchType="phone"
                  searchByPhoneAction={fetchCustomerNumberSearch}
                  placeholder={t.enter_customer_no || 'Search by Phone'}
                  error={(formik.touched.phone_no || formik.submitCount > 0) && formik.errors.phone_no ? String(formik.errors.phone_no) : undefined}
                  t={t}
                  maxLength={10}
                  dense={true}
                />
              </View>
              {!!draftId && canViewDraft && (
                <TouchableOpacity style={[styles.iconBtn, { marginTop: 6 }]} onPress={() => setIsActivityVisible(true)}>
                  <MaterialCommunityIcons name="clock-outline" size={20} color={theme.colors.onSurface} />
                </TouchableOpacity>
              )}
            </View>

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
                right={isGstinLoading ? <TextInput.Icon icon={() => <ActivityIndicator size="small" color={selectedTheme.primary} />} /> : null}
                error={formik.touched.gstin && !!formik.errors.gstin}
              />
              {formik.values.gstin && gstinChecked && gstinVerified === true && <Text style={[localStyles.verifiedText, { marginTop: -2, marginBottom: 4 }]}>{t.verified || 'Verified'}</Text>}
              {formik.values.gstin && gstinChecked && gstinVerified === false && <Text style={[localStyles.unverifiedText, { marginTop: -2, marginBottom: 4 }]}>{t.verification_failed || 'Verification Failed'}</Text>}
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
              dense
              style={styles.compactInput}
              outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
              error={(formik.touched.pan_no && !!formik.errors.pan_no) || panMismatch}
            />
            {extractedPan && formik.values.pan_no === extractedPan && (
              <Text style={[localStyles.verifiedText, { marginTop: 2, marginBottom: 4 }]}>PAN auto-filled from GSTIN</Text>
            )}
            {panMismatch && (
              <Text style={[localStyles.unverifiedText, { marginTop: 2, marginBottom: 4 }]}>PAN does not match GSTIN number</Text>
            )}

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
          </Surface>
        </View>
      </List.Accordion>

      {partyAmountData && (
        <List.Accordion
          title={t.customer_summary || c.customer_summary || te.customer_summary || 'Customer Summary'}
          style={styles.compactAccordionHeader}
          titleStyle={styles.compactAccordionTitle}
          left={props => <MaterialCommunityIcons {...props} name="account-tie" size={20} color={selectedTheme.primary} />}
        >
          <View style={styles.fullWidthCollapsibleContent}>
            <Surface style={styles.compactNestedCard} elevation={1}>
              <PartyOutstandingSummaryUI
                type="SO"
                data={partyAmountData}
                party_details={false}
                paymentHistory={paymentHistory}
                label={t.customer_summary || c.customer_summary || te.customer_summary || 'Customer Summary'}
              />
            </Surface>
          </View>
        </List.Accordion>
      )}

      {/* Addresses - Collapsible */}
      <List.Accordion
        title={t.address_details || 'Address Details'}
        style={styles.compactAccordionHeader}
        titleStyle={styles.compactAccordionTitle}
        left={props => <MaterialCommunityIcons {...props} name="map-marker-radius" size={20} color={selectedTheme.primary} />}
      >
        <View style={styles.fullWidthCollapsibleContent}>
          <Surface style={styles.compactNestedCard} elevation={1}>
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
              label={t.street_line2 || 'Line 2'}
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

            <TouchableOpacity
              style={[styles.row, { marginTop: 12, alignItems: 'center' }]}
              onPress={() => setSameAsBilling(!sameAsBilling)}
            >
              <MaterialCommunityIcons
                name={sameAsBilling ? 'checkbox-marked' : 'checkbox-blank-outline'}
                size={20}
                color={selectedTheme.primary}
              />
              <Text style={{ marginLeft: 8, fontSize: 13 }}>{t.same_ad || 'Same as billing'}</Text>
            </TouchableOpacity>
          </Surface>

          {!sameAsBilling && (
            <Surface style={styles.compactNestedCard} elevation={1}>
              <Text style={styles.sectionTitle}>{t.shipping_address || 'Shipping Address'}</Text>
              <TextInput
                label={t.street || 'Street'}
                value={formik.values.shipping_address.street}
                onChangeText={(val) => formik.setFieldValue('shipping_address.street', val)}
                mode="outlined"
                dense
                style={styles.compactInput}
                outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
              />
              <TextInput
                label={t.city || 'City'}
                value={formik.values.shipping_address.city}
                onChangeText={(val) => formik.setFieldValue('shipping_address.city', val)}
                mode="outlined"
                dense
                style={styles.compactInput}
                outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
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
              />
              <CustomDropdown
                options={stateOptions}
                value={formik.values.shipping_address.state}
                onSelect={(val) => formik.setFieldValue('shipping_address.state', val)}
                placeholder={t.select_state || 'Select State'}
                searchable
                dense={true}
                containerStyle={{ marginVertical: 0, marginTop: 4, marginBottom: 4 }}
                style={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
              />
            </Surface>
          )}
        </View>
      </List.Accordion>

      <View style={{ paddingVertical: 0, paddingHorizontal: 0 }}>
        <CommonProductSearch
          storeId={formik.values.store_id}
          onSelect={(item) => setDataInItems({ ...item, selling_price: item[formik.values.price_type] ?? item.selling_price })}
          onPlusPress={() => setItemPopUpFlag(true)}
          disabled={!formik.values.store_id}
          t={t}
        />
      </View>
    </View>
  ), [formik.values, storeOptions, partyAmountData, paymentHistory, sameAsBilling, t, te, c, selectedTheme, isGstinLoading, gstinVerified, expandedCustomer, expandedAddress, resolvedFyName, stateOptions, salespersonOptions, items.length, draftId, canViewDraft]);

  const listFooter = useMemo(() => (
    <View style={styles.formContent}>
      {/* Merged Summary and Payments Card */}
      {items.length > 0 && (
        <Surface style={styles.card} elevation={1}>
          {/* Discounts & Charges Controls */}
          <Text style={[styles.sectionTitle, { marginBottom: 6 }]}>{t.discounts_and_charges || 'Discounts & Charges'}</Text>

          {/* VIP Tax Mode Toggle */}
          <View style={[localStyles.summaryRow, { alignItems: 'center', marginBottom: 6 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={localStyles.summaryLabel}>{t.vip_before_tax || 'VIP Before Tax'}</Text>
              <Text style={{ fontSize: 11, fontWeight: '600', color: resolveVipDiscountOn(soSummary, 'before_tax') === 'before_tax' ? selectedTheme.primary : '#64748B' }}>
                {resolveVipDiscountOn(soSummary, 'before_tax') === 'before_tax' ? (t.before_tax || 'Before Tax') : (t.after_tax || 'After Tax')}
              </Text>
            </View>
            <AppSwitch
              value={resolveVipDiscountOn(soSummary, 'before_tax') === 'before_tax'}
              onValueChange={(val) => onDiscountChange('very_special_discount_on', val ? 'before_tax' : 'after_tax')}
            />
          </View>

          {/* Special Discount */}
          <View style={[localStyles.summaryRow, { alignItems: 'center', marginBottom: 4 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={localStyles.summaryLabel}>{t.vip_discount}</Text><VipDiscountInfo /></View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <TextInput
                value={soSummary.very_special_discount_value?.toString()}
                onChangeText={(val) => onDiscountChange('very_special_discount_value', val)}
                mode="outlined"
                dense
                style={{ width: 80, height: 32, backgroundColor: '#fff', fontSize: 13 }}
                outlineStyle={{ borderRadius: 8, borderColor: '#E2E8F0' }}
                keyboardType="numeric"
              />
              <SegmentedControl
                options={[
                  { label: '%', value: 'percent' },
                  { label: '₹', value: 'fixed' },
                ]}
                value={soSummary.very_special_discount_type}
                onSelect={(val) => onDiscountChange('very_special_discount_type', val)}
                containerStyle={{ width: 80, height: 32 }}
              />
            </View>
          </View>
          {soSummary.errors?.very_special_discount_value && (
            <Text style={{ color: theme.colors.error, fontSize: 10, marginTop: 2, marginBottom: 4 }}>{soSummary.errors.very_special_discount_value}</Text>
          )}

          {/* Additional Charges */}
          <View style={[localStyles.summaryRow, { alignItems: 'center', marginBottom: 6 }]}>
            <View>
              <Text style={localStyles.summaryLabel}>{t.additional_charges || 'Additional Charges'}</Text>
              {Number(soSummary.total_amount || 0) > 0 && (
                <Text style={{ fontSize: 11, color: theme.colors.onSurfaceVariant }}>
                  {t.charges || c.charges || 'Charges'}: {Utils.RupeesDisplay(soSummary.total_charge)} + {t.gst || c.gst || 'GST'}: {Utils.RupeesDisplay(soSummary.total_charge_gst)}
                </Text>
              )}
            </View>
            <TouchableOpacity
              onPress={() => setChargesModalVisible(true)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 8, backgroundColor: `${selectedTheme.primary}15`, borderRadius: 6 }}
            >
              <MaterialCommunityIcons name="plus" size={16} color={selectedTheme.primary} />
              <Text style={{ fontSize: 13, fontWeight: '600', color: selectedTheme.primary }}>
                {Number(soSummary.total_amount || 0) > 0 ? Utils.RupeesDisplay(soSummary.total_amount) : (c.add || t.add || 'Add')}
              </Text>
            </TouchableOpacity>
          </View>

          <Divider style={{ marginVertical: 6 }} />

          <Text style={[styles.sectionTitle, { marginBottom: 4 }]}>{t.direct_so_summary || 'Direct Sales Summary'}</Text>

          <View style={[localStyles.summaryRow, { marginBottom: 3 }]}>
            <Text style={localStyles.summaryLabel}>{t.sub_total || 'Sub Total'}</Text>
            <Text style={localStyles.summaryLabel}>{Utils.RupeesDisplay(soSummary.total)}</Text>
          </View>

          {Number(soSummary.total_discount_amt || 0) > 0 && (
            <View style={[localStyles.summaryRow, { marginBottom: 3 }]}>
              <Text style={[localStyles.summaryLabel, { color: '#10B981' }]}>{t.discount || 'Discount'}</Text>
              <Text style={[localStyles.summaryLabel, { color: '#10B981' }]}>-{Utils.RupeesDisplay(soSummary.total_discount_amt)}</Text>
            </View>
          )}

          {resolveVipDiscountOn(soSummary, 'before_tax') === 'before_tax' && Number(soSummary.very_special_discount_amt || 0) > 0 && (
            <View style={[localStyles.summaryRow, { marginBottom: 3 }]}>
              <Text style={[localStyles.summaryLabel, { color: theme.colors.error }]}>
                {t.vip_discount || 'VIP Discount'} ({t.before_tax || 'Before Tax'})
              </Text>
              <Text style={[localStyles.summaryLabel, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(soSummary.very_special_discount_amt)}</Text>
            </View>
          )}

          <View style={[localStyles.summaryRow, { marginBottom: 3 }]}>
            <Text style={localStyles.summaryLabel}>{t.taxable_amt || 'Taxable Amount'}</Text>
            <Text style={localStyles.summaryLabel}>{Utils.RupeesDisplay(soSummary.total_taxable_amt)}</Text>
          </View>

          {isSameState ? (
            <>
              <View style={[localStyles.summaryRow, { marginBottom: 3 }]}>
                <Text style={localStyles.summaryLabel}>{t.cgst || 'CGST'}</Text>
                <Text style={localStyles.summaryLabel}>+{Utils.RupeesDisplay(soSummary.cgst)}</Text>
              </View>
              <View style={[localStyles.summaryRow, { marginBottom: 3 }]}>
                <Text style={localStyles.summaryLabel}>{t.sgst || 'SGST'}</Text>
                <Text style={localStyles.summaryLabel}>+{Utils.RupeesDisplay(soSummary.sgst)}</Text>
              </View>
            </>
          ) : (
            <View style={[localStyles.summaryRow, { marginBottom: 3 }]}>
              <Text style={localStyles.summaryLabel}>{t.igst || 'IGST'}</Text>
              <Text style={localStyles.summaryLabel}>+{Utils.RupeesDisplay(soSummary.igst)}</Text>
            </View>
          )}

          <View style={[localStyles.summaryRow, { marginBottom: 3 }]}>
            <Text style={[localStyles.summaryLabel, { fontWeight: '600' }]}>{t.total || 'Total'}</Text>
            <Text style={[localStyles.summaryLabel, { fontWeight: '600' }]}>{Utils.RupeesDisplay(soSummary.netTotal)}</Text>
          </View>

          {resolveVipDiscountOn(soSummary, 'before_tax') !== 'before_tax' && Number(soSummary.very_special_discount_amt || 0) > 0 && (
            <View style={[localStyles.summaryRow, { marginBottom: 3 }]}>
              <Text style={[localStyles.summaryLabel, { color: theme.colors.error }]}>
                {t.vip_discount || 'VIP Discount'} ({t.after_tax || 'After Tax'})
              </Text>
              <Text style={[localStyles.summaryLabel, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(soSummary.very_special_discount_amt)}</Text>
            </View>
          )}

          {Number(soSummary.total_amount || 0) > 0 && (
            <View style={[localStyles.summaryRow, { marginBottom: 3 }]}>
              <Text style={localStyles.summaryLabel}>{t.additional_charges || 'Additional Charges'}</Text>
              <Text style={localStyles.summaryLabel}>+{Utils.RupeesDisplay(soSummary.total_amount)}</Text>
            </View>
          )}

          {/* Round Off - Applied at very last */}
          <View style={[localStyles.summaryRow, { alignItems: 'center', marginVertical: 4 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <AppSwitch
                value={soSummary.is_round_off !== undefined ? Boolean(soSummary.is_round_off) : true}
                onValueChange={(val) => onRoundOffChange(val)}
              />
              <Text style={localStyles.summaryLabel}>{t.round_off || 'Round Off'}</Text>
            </View>
            <Text style={localStyles.summaryLabel}>
              {formatSignedRoundOff(soSummary.round_off, Utils.RupeesDisplay)}
            </Text>
          </View>

          {/* Net Payable - Below Extra Charges & Round Off */}
          <View style={[localStyles.summaryRow, { marginTop: 4, marginBottom: 8, paddingTop: 6, borderTopWidth: 1, borderTopColor: '#F1F5F9' }]}>
            <Text style={{ fontWeight: '700', fontSize: 16 }}>{t.net_payable || 'Net Payable'}</Text>
            <Text style={{ fontWeight: '700', fontSize: 16, color: selectedTheme.primary }}>
              {Utils.RupeesDisplay(soSummary.discountedAmount)}
            </Text>
          </View>

          <CommonPaymentHandling
            type="SO"
            party_id={formik.values.customer_id}
            totalNetPayable={soSummary.discountedAmount}
            company_id={storesGrouped.flatMap(c => c.items).find(s => s.store_id == formik.values.store_id)?.company_id}
            onPaymentChange={(p) => setPayments(p)}
            resetTrigger={paymentResetTrigger}
            is_refund={formik.values.is_refund}
            setIs_refund={(val) => formik.setFieldValue('is_refund', val)}
            initialPayments={payments}
            userHasToggled={userHasToggledRefund}
            setUserHasToggled={setUserHasToggledRefund}
          />
        </Surface>
      )}

      {/* Commission Agents Section */}
      <CommissionAgentSection
        companyId={storesGrouped.flatMap(c => c.items).find(s => s.store_id == formik.values.store_id)?.company_id}
        customerId={formik.values.customer_id}
        selectedCommissions={selectedCommissions}
        netPayable={soSummary.discountedAmount}
        taxableAmount={Number(soSummary.total_taxable_amt || soSummary.discountedAmount || 0)}
        onAdd={addCommissionAgent}
        onRemove={removeCommissionAgent}
        onUpdate={updateCommissionAgent}
      />

      {/* Terms & Conditions Card (Below payments card) */}
      <Surface style={styles.card} elevation={1}>
        <TermsAndConditionSelect
          termsId={termsId}
          setTermsId={(val: any) => setTermsId(val)}
        />
      </Surface>

      {/* File Upload */}
      <Surface style={styles.card} elevation={1}>
        <CustomImageUpload
          backendImages={draftId ? backendFiles : []}
          title={c.attachments || 'Attachments'}
          localImages={localImages}
          onPickImages={handleFileSelect}
          onRemoveLocal={removeFile}
          onBackendDeleteSuccess={() => {
            if (draftId) dispatch(GetFiles({ id: draftId, type: 'direct_so_draft' }));
          }}
          deleteAction={DeleteFile}
        />
      </Surface>

      <AdditionalChargesModal
        visible={chargesModalVisible}
        onHide={() => setChargesModalVisible(false)}
        value={soSummary.charges}
        onChange={onChargesChange}
        module="SO"
        cartItems={items}
      />
    </View>
  ), [items, soSummary, termsId, backendFiles, localImages, draftId, formik.values.customer_id, formik.values.store_id, storesGrouped, t, c, selectedTheme, isSameState, formik.values.is_refund, paymentResetTrigger, userHasToggledRefund, selectedCommissions, chargesModalVisible]);

  return (
    <PageContainer
      title={draftInfo ? `${t.direct_sales} - ${draftInfo.draft_number}` : t.direct_sales}
      headerTitleLines={draftInfo ? 2 : 1}
      onSubmit={() => {
        saveModeRef.current = 'submit';
        formik.handleSubmit();
      }}
      submitLabel={draftId ? (t.finalize || 'Finalize') : undefined}
      isSubmitLoading={formik.isSubmitting}
      submitDisabled={isSubmitDisabled || (!!draftId && !canFinalizeDraft)}
      rightAction={(draftId ? canEditDraft : canAddDraft) ? (
        <TouchableOpacity
          onPress={() => {
            saveModeRef.current = 'draft';
            formik.handleSubmit();
          }}
          disabled={formik.isSubmitting || isSubmitDisabled}
          activeOpacity={0.75}
          style={[localStyles.draftBtn, { borderColor: selectedTheme.primary, opacity: (formik.isSubmitting || isSubmitDisabled) ? 0.5 : 1 }]}
        >
          <Text style={{ color: selectedTheme.primary, fontWeight: '700', fontSize: 14 }}>
            {draftId ? (c.submit || 'Submit') : (t.save_draft || 'Save Draft')}
          </Text>
        </TouchableOpacity>
      ) : undefined}
    >
      {draftInfo && (
        <View style={localStyles.draftBanner}>
          <Text style={{ color: '#92400E', fontSize: 12 }}>
            {t.draft_auto_finalize_note || 'Stock is reserved. The scheduler finalizes it automatically if it is not finalized before.'}
          </Text>
        </View>
      )}
      <CommonDataTable
        gridName={GRID_NAMES.DIRECT_SALE_ITEM}
        data={items}
        totalRecords={items.length}
        gridColumns={gridColumns}
        renderCard={(item, index, config) => (
          <SalesOrderItemCard
            key={item.store_stock_id || item.variant_id}
            item={item}
            mode="edit"
            onItemChange={(it, field, val) => handleItemValueChange(it, field, val, index)}
            onGetConvertedQty={(it) => debounceGetConvertedQTY({ item: it, rowIndex: index })}
            onDelete={() => handleItemDelete(index)}
            showScanButton={true}
            scannedCodeCount={Array.isArray(item?.serial_codes) ? item.serial_codes.length : 0}
            onScanPress={() => {
              setScannerRowIndex(index);
              setScannerVisible(true);
            }}
            isSameState={isSameState}
            errors={item.errors}
            config={config}
          />
        )}
        ListHeaderComponent={listHeader}
        ListFooterComponent={listFooter}
        emptyMessage={t.no_items || t.no_items_added_yet || c.no_items || c.no_items_added_yet || 'No items added yet'}
        showNewButton={false}
      />

      {!!draftId && (
        <DirectSoDraftActivityModal
          visible={isActivityVisible}
          onClose={() => setIsActivityVisible(false)}
          draftId={draftId}
        />
      )}

      <AddSoItemModal
        visible={itemPopUpFlag}
        onClose={() => setItemPopUpFlag(false)}
        onSubmit={(data) => {
          setDataInItems(data);
          setItemPopUpFlag(false);
        }}
        store_id={formik.values.store_id}
        price_type={formik.values.price_type}
        title={t.add_item || 'Add Item'}
      />

      {scannerVisible && scannerRowIndex !== null && items[scannerRowIndex] && (
        <SaleSerialCodeScannerModal
          visible={scannerVisible}
          onHide={() => {
            setScannerVisible(false);
            setScannerRowIndex(null);
          }}
          productName={items[scannerRowIndex]?.product_variant_name || ''}
          qty={Number(items[scannerRowIndex]?.quantity || 0)}
          mode="direct_so"
          storeId={formik.values.store_id || null}
          storeStockId={items[scannerRowIndex]?.store_stock_id || null}
          variantId={items[scannerRowIndex]?.variant_id || null}
          draftId={draftId || null}
          initialCodes={items[scannerRowIndex]?.serial_codes || []}
          apiMode={false}
          canEdit={true}
          onSaveLocal={({ codes }) => {
            setItems((prev: any[]) =>
              prev.map((row, idx) =>
                idx === scannerRowIndex
                  ? { ...row, serial_codes: codes }
                  : row
              )
            );
          }}
        />
      )}
    </PageContainer>
  );
};

const localStyles = StyleSheet.create({
  draftBtn: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  draftBanner: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FCD34D',
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
    marginHorizontal: 12,
    marginTop: 8,
  },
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
  unverifiedText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: -8,
    marginBottom: 8,
    marginLeft: 4,
    fontWeight: 'bold',
  },
  addItemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  emptyItems: {
    alignItems: 'center',
    padding: 32,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#64748B',
  },
  accordionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },
});

export default DirectSalesOrderScreen;
