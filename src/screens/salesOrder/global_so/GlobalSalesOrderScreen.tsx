// Global Sales Order Screen
import React, { useEffect, useState, useMemo } from 'react';
import { View, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'expo-router';
import { useFormik } from 'formik';
import * as Yup from 'yup';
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
import TermsAndConditionSelect from '@components/TermsAndConditionSelect';
import CommonPaymentHandling from '@components/CommonPaymentHandling';
import SegmentedControl from '@components/SegmentedControl';
import CommonDataTable from '@components/CommonDataTable';
import CommonProductSearch from '@components/CommonProductSearch';
import AddSoItemModal from '../components/AddSoItemModal';
import SalesOrderItemCard from '../components/SalesOrderItemCard';
import SaleSerialCodeScannerModal from '@/src/components/SaleSerialCodeScannerModal';
import AdditionalChargesModal from '@components/AdditionalChargesModal';
import AppSwitch from '@components/AppSwitch';
import { formatSignedRoundOff, resolveVipDiscountOn, toCurrency } from '@/src/helpers/decimalHelper';

import { AppDispatch, currentScreenLangData, setGlobalLoading, userTheme } from '@store';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { theme } from '@theme';
import { useGlobalSo } from './useGlobalSo';
import { useGSTINVerifier } from '@/src/hooks/useGSTINVerifier';
import { fetchTermsConditionByType } from '../../terms-condition/termsConditionSlice';
import { fetchUomDD, GetConvertedQuantity } from '../../uom/uomSlice';
import { Utils } from '@/src/services';
import { pastOrTodayDateValidation } from '@/src/constants/validations';
import ROUTES from '@/src/constants/route-constants';
import { PRICE_TYPE_OPTIONS, DEFAULT_PRICE_TYPE } from '@/src/constants/priceType';
import { GRID_NAMES } from '@/src/constants/common-constants';
import useAllowNegativeStock from '@/src/hooks/useAllowNegativeStock';

import {
    fetchCustomerNameSearch,
    fetchCustomerNumberSearch,
    createGlobalSaleOrderAction,
} from '../salesOrderSlice';
import {
    fetchAllStores,
    selectStoresGrouped,
} from '../../store/storeSlice';
import { fetchStates, selectStates } from '../../customer/customerSlice';
import VipDiscountInfo from '@components/VipDiscountInfo';
import {
    GetPendingCustomerAmount,
    GetCustomerPaymentHistory,
} from '../../accounts/coa/coaSlice';

const initialAddress = {
    street: '',
    street_line2: '',
    city: '',
    pincode: '',
    state: '',
};

const GlobalSalesOrderScreen: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const selectedTheme = useSelector(userTheme);
    const t = useSelector(currentScreenLangData('sales')) || {} as any;
    const c = useSelector(currentScreenLangData('common')) || {} as any;
    const te = useSelector(currentScreenLangData('purchase_enquiry')) || {} as any;

    const storesGrouped = useSelector(selectStoresGrouped) || [];
    const states = useSelector(selectStates) || [];

    // Flat list of all stores for auto-assignment in useGlobalSo
    const allStores = useMemo(() =>
        storesGrouped.flatMap((group: any) => group.items || []),
        [storesGrouped]
    );

    const allStoreOptions = useMemo(() =>
        storesGrouped.flatMap((group: any) =>
            (group.items || []).map((item: any) => ({
                label: `${group.label} - ${item.store_name}`,
                value: item.store_id,
                store_name: item.store_name,
                company_id: item.company_id,
            }))
        ), [storesGrouped]);

    const [partyAmountData, setPartyAmountData] = useState<any>(null);
    const [paymentHistory, setPaymentHistory] = useState<any[]>([]);
    const [sameAsBilling, setSameAsBilling] = useState(false);
    const [itemPopUpFlag, setItemPopUpFlag] = useState(false);
    const [scannerVisible, setScannerVisible] = useState(false);
    const [scannerRowIndex, setScannerRowIndex] = useState<number | null>(null);
    const [chargesModalVisible, setChargesModalVisible] = useState(false);
    const [payments, setPayments] = useState<any[]>([]);
    const [paymentResetTrigger, setPaymentResetTrigger] = useState(0);
    const [userHasToggledRefund, setUserHasToggledRefund] = useState(false);

    const {
        gstinValidating: isGstinLoading,
        gstinVerified,
        gstinChecked,
        extractedPan,
        verifyGSTIN,
        resetVerification,
    } = useGSTINVerifier();

    const [panMismatch, setPanMismatch] = useState(false);
    // Customer category include_gst: product price is treated as GST-inclusive
    const [includeGst, setIncludeGst] = useState(0);

    const {
        items,
        setItems,
        soSummary,
        setSoSummary,
        handleValueChange,
        setDataInItems,
        termsId,
        setTermsId,
        onDiscountChange,
        onChargesChange,
        onRoundOffChange,
        calculationGlobalSO,
    } = useGlobalSo(includeGst === 1);

    const allowNegativeStock = useAllowNegativeStock();
    const allowNegativeStockRef = React.useRef(allowNegativeStock);

    useEffect(() => {
        allowNegativeStockRef.current = allowNegativeStock;
    }, [allowNegativeStock]);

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

    const formik = useFormik({
        initialValues: {
            so_date: moment().format('YYYY-MM-DD'),
            customer_name: '',
            customer_id: null as string | null,
            phone_no: '',
            gstin: '',
            aadhar_no: '',
            pan_no: '',
            billing_address: { ...initialAddress },
            shipping_address: { ...initialAddress },
            is_refund: false,
            price_type: DEFAULT_PRICE_TYPE,
        },
        validationSchema: Yup.object().shape({
            so_date: pastOrTodayDateValidation,
        }),
        onSubmit: async (values) => {
            if (isGstinLoading) {
                Toast.show({ type: 'info', text1: t.gstin_verifying || 'GSTIN verification in progress. Please wait.' });
                return;
            }
            if (values.gstin && !gstinVerified) {
                Toast.show({ type: 'error', text1: t.invalid_gstin || 'Invalid GSTIN. Please verify.' });
                return;
            }
            if (panMismatch) {
                Toast.show({ type: 'error', text1: 'PAN does not match GSTIN. Please correct.' });
                return;
            }

            const hasItemErrors = items.some((item: any) => item.errors && Object.keys(item.errors).length > 0);
            if (items.length === 0) {
                Toast.show({ type: 'error', text1: t.please_add_item || 'Please add at least one item' });
                return;
            }
            if (hasItemErrors) {
                Toast.show({ type: 'error', text1: 'Please fix item errors before submitting' });
                return;
            }

            // Validate each item has a store_id assigned
            const missingStoreItem = items.find((it: any) => !it.store_id);
            if (missingStoreItem) {
                Toast.show({
                    type: 'error',
                    text1: `${t.store_id_missing || 'Store ID missing for'}: ${missingStoreItem.product_variant_name}`,
                });
                return;
            }

            dispatch(setGlobalLoading(true));
            try {
                const itemPayload = items.map((item: any) => ({
                    store_stock_id: item.store_stock_id,
                    store_id: item.store_id,
                    variant_id: item.variant_id,
                    uom_id: item.uom_id,
                    so_item_id: item.so_item_id || null,
                    unit_price: Number(item.selling_price),   // backend expects unit_price
                    quantity: Number(item.quantity),
                    discount_type: item.discount_type || 'percent',
                    discount_value: Number(item.discount_value || 0),
                    discount_amt: Number(item.discount_amt || 0),
                    vip_discount_amt: toCurrency(item.vip_discount_amt || 0),
                    gst_rate: Number(item.gst_rate || 0),
                    converted_qty: item.converted_qty || 0,
                    is_include_gst: item.is_include_gst || 0,
                    // Backend splits GST-inclusive lines from incl_price so the line total stays exact
                    price_inclusive: !!item.price_inclusive,
                    incl_price: item.incl_price,
                    serial_codes: Array.isArray(item.serial_codes)
                        ? item.serial_codes.map((sc: any) => (sc && typeof sc === 'object' ? sc.code : sc))
                        : [],
                }));

                const payload = {
                    so_date: values.so_date || moment().format('YYYY-MM-DD'),
                    price_type: values.price_type,
                    customer_name: values.customer_name,
                    customer_id: values.customer_id,
                    include_gst: includeGst,
                    phone_no: values.phone_no,
                    gstin: values.gstin,
                    aadhar_no: values.aadhar_no,
                    pan_no: values.pan_no,
                    billing_address: values.billing_address,
                    shipping_address: values.shipping_address,
                    items: itemPayload,
                    so_total_price: soSummary?.total || 0,
                    total_taxable_amt: soSummary?.total_taxable_amt || 0,
                    total_gst_amt: soSummary?.total_gst || 0,
                    so_sub_total: soSummary?.netTotal || 0,
                    round_off: toCurrency(soSummary?.round_off || 0),
                    is_round_off: soSummary?.is_round_off !== undefined ? Boolean(soSummary.is_round_off) : true,
                    so_net_payable: soSummary?.discountedAmount || 0,
                    discount_amt: soSummary?.total_discount_amt || 0,
                    very_special_discount_on: resolveVipDiscountOn(soSummary, 'before_tax'),
                    very_special_discount_type: soSummary?.very_special_discount_type,
                    very_special_discount_value: soSummary?.very_special_discount_value,
                    very_special_discount_amt: soSummary?.very_special_discount_amt,
                    charges: soSummary?.charges || [],
                    total_charge: soSummary?.total_charge || 0,
                    total_charge_gst: soSummary?.total_charge_gst || 0,
                    terms_id: termsId,
                    is_refund: values.is_refund,
                    payments: payments
                        .filter((p) => Number(p.amount) > 0)
                        .map((p) => ({
                            ...p,
                            payment_reference_date: p.payment_reference_date
                                ? moment(p.payment_reference_date).format('YYYY-MM-DD')
                                : null,
                        })),
                };

                const res = await dispatch(createGlobalSaleOrderAction(payload));
                if (createGlobalSaleOrderAction.fulfilled.match(res)) {
                    Toast.show({ type: 'success', text1: t.global_so_created_successfully || 'Global Sales Order created successfully' });
                    const createdOrders = res?.payload?.data || [];
                    const soIds = Array.isArray(createdOrders)
                        ? createdOrders.map((so: any) => so.so_id).filter(Boolean)
                        : (createdOrders?.so_id ? [createdOrders.so_id] : []);
                    handleCancel();
                    if (soIds.length > 0) {
                        router.replace({ pathname: ROUTES.MAIN.GLOBAL_SO_DETAILS, params: { so_ids: soIds.join(',') } } as any);
                    } else {
                        router.replace(ROUTES.MAIN.SALES as any);
                    }
                } else {
                    Toast.show({ type: 'error', text1: String(res.payload) || t.error || 'Error creating Global SO' });
                }
            } finally {
                dispatch(setGlobalLoading(false));
            }
        },
    });

    const isSameState = useMemo(() => {
        const billingState = formik.values.billing_address?.state;
        const shippingState = formik.values.shipping_address?.state;
        if (!billingState || !shippingState) return true;
        return billingState.trim().toLowerCase() === shippingState.trim().toLowerCase();
    }, [formik.values.billing_address?.state, formik.values.shipping_address?.state]);

    const debounceTimerRef = React.useRef<any>(null);

    const handleGetConvertedQTY = async ({ item, rowIndex }: any) => {
        const variantId = item?.variant_id;
        const uom_id = item?.uom_id;
        const phy_qty = item?.quantity;
        if (!uom_id || !phy_qty || !variantId || phy_qty <= 0) return;

        const payload = { quantity: phy_qty, variant_id: variantId };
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
                    currentItem.errors.quantity = 'Insufficient stock: Re-check store quantity';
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
        debounceTimerRef.current = setTimeout(() => handleGetConvertedQTY(args), 300);
    };

    const stateOptions = useMemo(() => states.map((s: any) => ({ label: s.label, value: s.value })), [states]);

    const handleCancel = () => {
        formik.resetForm();
        setIncludeGst(0);
        setItems([]);
        setSoSummary({
            total: 0,
            total_gst: 0,
            netTotal: 0,
            net_amount: 0,
            total_discount_amt: 0,
            total_taxable_amt: 0,
            very_special_discount_on: 'before_tax',
            very_special_discount_type: 'percent',
            very_special_discount_value: 0,
            very_special_discount_amt: 0,
            discountedAmount: 0,
            charges: [],
            total_charge: 0,
            total_charge_gst: 0,
            total_amount: 0,
            rawNetPayable: 0,
            round_off: 0,
            is_round_off: true,
        });
        setPartyAmountData(null);
        setPaymentHistory([]);
        resetVerification();
        setPanMismatch(false);
        setPayments([]);
        setPaymentResetTrigger((prev) => prev + 1);
    };

    useEffect(() => {
        dispatch(setGlobalLoading(true));
        Promise.all([
            dispatch(fetchStates()),
            dispatch(fetchAllStores(true)),
            dispatch(fetchTermsConditionByType('SO')),
            dispatch(fetchUomDD()),
        ]).finally(() => dispatch(setGlobalLoading(false)));
    }, [dispatch]);

    useEffect(() => {
        if (sameAsBilling) {
            formik.setFieldValue('shipping_address', { ...formik.values.billing_address });
        }
    }, [sameAsBilling, formik.values.billing_address]);

    useEffect(() => {
        const fetchPartyData = async () => {
            const { customer_id } = formik.values;
            if (customer_id) {
                const pendingRes = await dispatch(GetPendingCustomerAmount({ id: customer_id }) as any);
                if (GetPendingCustomerAmount.fulfilled.match(pendingRes)) {
                    setPartyAmountData(pendingRes.payload?.data || {});
                }
                const historyRes = await dispatch(GetCustomerPaymentHistory({ id: customer_id }) as any);
                if (GetCustomerPaymentHistory.fulfilled.match(historyRes)) {
                    setPaymentHistory(historyRes.payload?.data || []);
                }
            } else {
                setPartyAmountData(null);
                setPaymentHistory([]);
            }
        };
        fetchPartyData();
    }, [formik.values.customer_id]);

    const handleCustomerSelect = (customer: any) => {
        if (!customer) {
            formik.setFieldValue('customer_id', null);
            setIncludeGst(0);
            formik.setFieldValue('customer_name', '');
            formik.setFieldValue('phone_no', '');
            formik.setFieldValue('gstin', '');
            formik.setFieldValue('pan_no', '');
            formik.setFieldValue('aadhar_no', '');
            formik.setFieldValue('billing_address', { ...initialAddress });
            formik.setFieldValue('shipping_address', { ...initialAddress });
            setPartyAmountData(null);
            resetVerification();
            return;
        }
        formik.setFieldValue('customer_id', customer.customer_id);
        setIncludeGst(Number(customer.include_gst) === 1 ? 1 : 0);
        formik.setFieldValue('customer_name', customer.customer_name);
        formik.setFieldValue('phone_no', customer.phone_no);
        formik.setFieldValue('gstin', customer.gstin || '');
        formik.setFieldValue('pan_no', customer.pan_no || '');
        formik.setFieldValue('aadhar_no', customer.aadhar_no || '');
        if (customer.gstin) {
            verifyGSTIN(customer.gstin);
        } else {
            resetVerification();
        }
        const billing = customer.billing_address ?? customer.address ?? (customer.street ? {
            street: customer.street || '',
            street_line2: customer.street_line2 || '',
            city: customer.city || '',
            pincode: customer.pincode ? String(customer.pincode) : '',
            state: customer.state || '',
        } : initialAddress);
        const shipping = customer.shipping_address ?? customer.address ?? billing ?? initialAddress;
        formik.setFieldValue('billing_address', billing);
        formik.setFieldValue('shipping_address', shipping);
    };

    const handleItemDelete = (index: number) => {
        const updatedItems = items.filter((_: any, i: number) => i !== index);
        calculationGlobalSO(updatedItems);
    };

    const isSubmitDisabled = formik.isSubmitting || items.length === 0 || !formik.values.customer_name;

    const gridColumns = [
        { field: 'image', header: t.image || 'Image' },
        { field: 'product_name', header: t.product_name || 'Product Name', required: true },
        { field: 'store_name', header: t.store_name || 'Store' },
        { field: 'store_qty', header: t.store_qty || 'Store Qty' },
        { field: 'uom', header: c.uom || 'UOM' },
        { field: 'price', header: t.price_excl_gst || 'Price (Excl. GST)', required: true },
        { field: 'incl_price', header: t.price_incl_gst || 'Price (Incl. GST)', required: true },
        { field: 'quantity', header: t.quantity || 'Quantity', required: true },
        { field: 'sub_total', header: t.sub_total || 'Subtotal' },
        { field: 'discount', header: t.discount || 'Disc. Type' },
        { field: 'total_discount', header: t.total_discount || 'Discount' },
        { field: 'taxable_amt', header: t.taxable_amt || 'Taxable' },
        { field: 'gst', header: t.gst || 'GST', required: true },
        { field: 'item_total', header: t.item_total || 'Total' },
    ];

    const listHeader = useMemo(() => (
        <View style={styles.formContent}>
            <Surface style={[styles.compactNestedCard, { padding: 10 }]} elevation={1}>
                <SimpliDateTimePicker
                    label={t.so_date || 'SO Date'}
                    required
                    placeholder={t.select_so_date || 'Select SO Date'}
                    value={formik.values.so_date}
                    onChange={(date) => formik.setFieldValue('so_date', date)}
                    maximumDate={new Date()}
                    dense={true}
                    containerStyle={{ marginBottom: 0 }}
                    outlineStyle={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
                    error={formik.touched.so_date && formik.errors.so_date ? String(formik.errors.so_date) : undefined}
                />
            </Surface>

            {/* Customer Details */}
            <List.Accordion
                title={t.customer_details || 'Customer Details'}
                style={styles.compactAccordionHeader}
                titleStyle={styles.compactAccordionTitle}
                left={(props) => (
                    <MaterialCommunityIcons {...props} name="account-tie" size={20} color={selectedTheme.primary} />
                )}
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
                            t={t}
                            dense={true}
                        />
                        <CommonCustomerSearch
                            label={t.customer_number || 'Phone No'}
                            value={formik.values.phone_no}
                            onChange={(val) => formik.setFieldValue('phone_no', val)}
                            onSelect={handleCustomerSelect}
                            searchType="phone"
                            searchByPhoneAction={fetchCustomerNumberSearch}
                            placeholder={t.enter_customer_no || 'Search by Phone'}
                            t={t}
                            maxLength={10}
                            dense={true}
                        />
                        {/* GSTIN */}
                        <View style={{ marginBottom: 0 }}>
                            <TextInput
                                label={t.gstin || 'GSTIN'}
                                value={formik.values.gstin}
                                onChangeText={(val) => {
                                    const upper = val.toUpperCase();
                                    formik.setFieldValue('gstin', upper);
                                    verifyGSTIN(upper, (pan: string) => {
                                        formik.setFieldValue('pan_no', pan);
                                        setPanMismatch(false);
                                    });
                                }}
                                mode="outlined"
                                dense
                                style={styles.compactInput}
                                outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                right={isGstinLoading
                                    ? <TextInput.Icon icon={() => <ActivityIndicator size="small" color={selectedTheme.primary} />} />
                                    : null}
                            />
                            {formik.values.gstin && gstinChecked && gstinVerified === true && (
                                <Text style={localStyles.verifiedText}>{t.verified || 'Verified'}</Text>
                            )}
                            {formik.values.gstin && gstinChecked && gstinVerified === false && (
                                <Text style={localStyles.unverifiedText}>{t.verification_failed || 'Verification Failed'}</Text>
                            )}
                        </View>
                        {/* PAN */}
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
                            error={panMismatch}
                        />
                        {panMismatch && (
                            <Text style={localStyles.unverifiedText}>PAN does not match GSTIN number</Text>
                        )}
                        {/* Aadhar */}
                        <TextInput
                            label={t.aadhar_no || 'Aadhar No'}
                            value={formik.values.aadhar_no}
                            onChangeText={(val) => formik.setFieldValue('aadhar_no', val)}
                            mode="outlined"
                            keyboardType="numeric"
                            maxLength={12}
                            dense
                            style={styles.compactInput}
                            outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                        />
                    </Surface>
                </View>
            </List.Accordion>

            {/* Customer Summary */}
            {partyAmountData && (
                <List.Accordion
                    title={te.customer_summary || 'Customer Summary'}
                    style={styles.compactAccordionHeader}
                    titleStyle={styles.compactAccordionTitle}
                    left={(props) => (
                        <MaterialCommunityIcons {...props} name="chart-pie" size={20} color={selectedTheme.primary} />
                    )}
                >
                    <View style={styles.fullWidthCollapsibleContent}>
                        <Surface style={styles.compactNestedCard} elevation={1}>
                            <PartyOutstandingSummaryUI
                                type="SO"
                                data={partyAmountData}
                                party_details={false}
                                paymentHistory={paymentHistory}
                                label={te.customer_summary || ''}
                                dense={true}
                            />
                        </Surface>
                    </View>
                </List.Accordion>
            )}

            {/* Address Details */}
            <List.Accordion
                title={t.address_details || 'Address Details'}
                style={styles.compactAccordionHeader}
                titleStyle={styles.compactAccordionTitle}
                left={(props) => (
                    <MaterialCommunityIcons {...props} name="map-marker-radius" size={20} color={selectedTheme.primary} />
                )}
            >
                <View style={styles.fullWidthCollapsibleContent}>
                    <Surface style={styles.compactNestedCard} elevation={1}>
                        <Text style={styles.sectionTitle}>{t.billing_address || 'Billing Address'}</Text>
                        <TextInput
                            label={t.street || 'Street'}
                            value={formik.values.billing_address.street}
                            onChangeText={(val) => formik.setFieldValue('billing_address.street', val)}
                            mode="outlined" dense style={styles.compactInput} outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                        />
                        <TextInput
                            label={t.street_line2 || 'Line 2'}
                            value={formik.values.billing_address.street_line2}
                            onChangeText={(val) => formik.setFieldValue('billing_address.street_line2', val)}
                            mode="outlined" dense style={styles.compactInput} outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                        />
                        <TextInput
                            label={t.city || 'City'}
                            value={formik.values.billing_address.city}
                            onChangeText={(val) => formik.setFieldValue('billing_address.city', val)}
                            mode="outlined" dense style={styles.compactInput} outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                        />
                        <TextInput
                            label={t.pincode || 'Pincode'}
                            value={formik.values.billing_address.pincode}
                            onChangeText={(val) => formik.setFieldValue('billing_address.pincode', val)}
                            mode="outlined" keyboardType="numeric" maxLength={6}
                            dense style={styles.compactInput} outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                        />
                        <CustomDropdown
                            options={stateOptions}
                            value={formik.values.billing_address.state}
                            onSelect={(val) => formik.setFieldValue('billing_address.state', val)}
                            placeholder={t.select_state || 'Select State'}
                            searchable
                            dense={true}
                            containerStyle={{ marginVertical: 0, marginTop: 0, marginBottom: 4 }}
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
                                mode="outlined" dense style={styles.compactInput} outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                            />
                            <TextInput
                                label={t.city || 'City'}
                                value={formik.values.shipping_address.city}
                                onChangeText={(val) => formik.setFieldValue('shipping_address.city', val)}
                                mode="outlined" dense style={styles.compactInput} outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                            />
                            <TextInput
                                label={t.pincode || 'Pincode'}
                                value={formik.values.shipping_address.pincode}
                                onChangeText={(val) => formik.setFieldValue('shipping_address.pincode', val)}
                                mode="outlined" keyboardType="numeric" maxLength={6}
                                dense style={styles.compactInput} outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                            />
                            <CustomDropdown
                                options={stateOptions}
                                value={formik.values.shipping_address.state}
                                onSelect={(val) => formik.setFieldValue('shipping_address.state', val)}
                                placeholder={t.select_state || 'Select State'}
                                searchable
                                dense={true}
                                containerStyle={{ marginVertical: 0, marginTop: 0, marginBottom: 4 }}
                                style={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
                            />
                        </Surface>
                    )}
                </View>
            </List.Accordion>

            <CustomDropdown
                label={t.price_type || 'Price Type'}
                placeholder={t.select_price_type || 'Select Price Type'}
                options={PRICE_TYPE_OPTIONS}
                value={formik.values.price_type}
                onSelect={(val) => formik.setFieldValue('price_type', val)}
                disabled={items.length > 0}
                dense={true}
                containerStyle={{ marginVertical: 0, marginTop: 8, marginBottom: 4 }}
                style={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
            />

            {/* Search / Scan & Add Item button */}
            <View style={{ paddingVertical: 4, paddingHorizontal: 0 }}>
                <CommonProductSearch
                    storeId={null}
                    onSelect={(item) => setDataInItems({ ...item, selling_price: item[formik.values.price_type] ?? item.selling_price }, allStores)}
                    onPlusPress={() => setItemPopUpFlag(true)}
                    t={t}
                />
            </View>
        </View>
    ), [
        formik.values, partyAmountData, paymentHistory, sameAsBilling,
        stateOptions, t, te, c, selectedTheme, isGstinLoading, gstinVerified, gstinChecked,
        panMismatch, extractedPan, allStores, items.length,
    ]);

    const listFooter = useMemo(() => (
        <View style={styles.formContent}>
            {items.length > 0 && (
                <Surface style={styles.card} elevation={1}>
                    <Text style={[styles.sectionTitle, { marginBottom: 4 }]}>{t.discounts_and_charges || 'Discounts & Charges'}</Text>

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
                    <View style={[localStyles.summaryRow, { alignItems: 'center' }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={localStyles.summaryLabel}>{t.vip_discount || 'VIP Discount'}</Text><VipDiscountInfo /></View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <TextInput
                                value={soSummary.very_special_discount_value?.toString()}
                                onChangeText={(val) => onDiscountChange('very_special_discount_value', val)}
                                mode="outlined"
                                dense
                                style={{ width: 80, height: 32, backgroundColor: '#fff', fontSize: 13 }}
                                outlineStyle={{ borderRadius: 8 }}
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
                        <Text style={{ color: theme.colors.error, fontSize: 10, marginTop: 2 }}>
                            {soSummary.errors.very_special_discount_value}
                        </Text>
                    )}

                    {/* Additional Charges */}
                    <View style={[localStyles.summaryRow, { alignItems: 'center', marginVertical: 4 }]}>
                        <View>
                            <Text style={localStyles.summaryLabel}>{t.additional_charges || 'Additional Charges'}</Text>
                            {Number(soSummary.total_amount || soSummary.total_charge || 0) > 0 && (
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

                    <Divider style={{ marginVertical: 4 }} />

                    <Text style={[styles.sectionTitle, { marginBottom: 2 }]}>{t.global_sales_summary || 'Global Sales Summary'}</Text>

                    {/* Summary breakdown */}
                    <View style={localStyles.summaryRow}>
                        <Text style={localStyles.summaryLabel}>{t.sub_total || 'Subtotal'}</Text>
                        <Text style={localStyles.summaryLabel}>{Utils.RupeesDisplay(soSummary.total)}</Text>
                    </View>
                    {Number(soSummary.total_discount_amt) > 0 && (
                        <View style={localStyles.summaryRow}>
                            <Text style={[localStyles.summaryLabel, { color: '#10B981' }]}>{t.item_discount || 'Item Discount'}</Text>
                            <Text style={[localStyles.summaryLabel, { color: '#10B981' }]}>-{Utils.RupeesDisplay(soSummary.total_discount_amt)}</Text>
                        </View>
                    )}
                    {resolveVipDiscountOn(soSummary, 'before_tax') === 'before_tax' && Number(soSummary.very_special_discount_amt) > 0 && (
                        <View style={localStyles.summaryRow}>
                            <Text style={[localStyles.summaryLabel, { color: theme.colors.error }]}>
                                {t.vip_discount || 'VIP Discount'} ({t.before_tax || 'Before Tax'})
                            </Text>
                            <Text style={[localStyles.summaryLabel, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(soSummary.very_special_discount_amt)}</Text>
                        </View>
                    )}
                    <View style={localStyles.summaryRow}>
                        <Text style={localStyles.summaryLabel}>{t.taxable_amt || 'Taxable Amt'}</Text>
                        <Text style={localStyles.summaryLabel}>{Utils.RupeesDisplay(soSummary.total_taxable_amt)}</Text>
                    </View>
                    <View style={localStyles.summaryRow}>
                        <Text style={localStyles.summaryLabel}>{t.total_gst || 'Total GST'}</Text>
                        <Text style={localStyles.summaryLabel}>+{Utils.RupeesDisplay(soSummary.total_gst)}</Text>
                    </View>
                    <View style={localStyles.summaryRow}>
                        <Text style={[localStyles.summaryLabel, { fontWeight: '600' }]}>{t.net_total || 'Net Total'}</Text>
                        <Text style={[localStyles.summaryLabel, { fontWeight: '600' }]}>{Utils.RupeesDisplay(soSummary.netTotal)}</Text>
                    </View>

                    {resolveVipDiscountOn(soSummary, 'before_tax') !== 'before_tax' && Number(soSummary.very_special_discount_amt) > 0 && (
                        <View style={localStyles.summaryRow}>
                            <Text style={[localStyles.summaryLabel, { color: theme.colors.error }]}>
                                {t.vip_discount || 'VIP Discount'} ({t.after_tax || 'After Tax'})
                            </Text>
                            <Text style={[localStyles.summaryLabel, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(soSummary.very_special_discount_amt)}</Text>
                        </View>
                    )}

                    {Number(soSummary.total_amount || 0) > 0 && (
                        <View style={localStyles.summaryRow}>
                            <Text style={localStyles.summaryLabel}>{t.additional_charges || 'Additional Charges'}</Text>
                            <Text style={localStyles.summaryLabel}>+{Utils.RupeesDisplay(soSummary.total_amount)}</Text>
                        </View>
                    )}

                    {/* Round Off */}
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

                    <View style={[localStyles.summaryRow, { marginTop: 4, paddingTop: 6, borderTopWidth: 1, borderTopColor: '#F1F5F9' }]}>
                        <Text style={{ fontWeight: '700', fontSize: 15 }}>{t.net_payable || 'Net Payable'}</Text>
                        <Text style={{ fontWeight: '700', fontSize: 15, color: selectedTheme.primary }}>
                            {Utils.RupeesDisplay(soSummary.discountedAmount)}
                        </Text>
                    </View>

                    <Divider style={{ marginVertical: 4 }} />

                    {/* Payment */}
                    <CommonPaymentHandling
                        type="SO"
                        party_id={formik.values.customer_id}
                        totalNetPayable={soSummary.discountedAmount}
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

            {/* Terms & Conditions */}
            <Surface style={styles.card} elevation={1}>
                <TermsAndConditionSelect
                    termsId={termsId}
                    setTermsId={(val: any) => setTermsId(val)}
                />
            </Surface>

            {/* Additional Charges Modal */}
            <AdditionalChargesModal
                visible={chargesModalVisible}
                onHide={() => setChargesModalVisible(false)}
                value={soSummary.charges}
                onChange={onChargesChange}
                module="SO"
                cartItems={items}
            />
        </View>
    ), [items, soSummary, termsId, formik.values.customer_id, formik.values.is_refund,
        t, c, selectedTheme, paymentResetTrigger, userHasToggledRefund, chargesModalVisible]);

    return (
        <PageContainer
            title={t.global_so || t.global_sales || 'Global Sales Order'}
            onSubmit={formik.handleSubmit}
            isSubmitLoading={formik.isSubmitting}
            submitDisabled={isSubmitDisabled}
        >
            <CommonDataTable
                gridName={GRID_NAMES.GLOBAL_SALE_ITEM}
                data={items}
                totalRecords={items.length}
                gridColumns={gridColumns}
                renderCard={(item: any, index: number, config: any) => {
                    const itemStoreOptions = (allStores || [])
                        .filter((s: any) => item.company_id ? String(s.company_id) === String(item.company_id) : true)
                        .map((s: any) => ({
                            label: s.store_name,
                            value: s.store_id,
                            store_name: s.store_name,
                            company_id: s.company_id,
                            company_name: s.company_name,
                        }));

                    return (
                        <SalesOrderItemCard
                            key={item.store_stock_id ? `ss_${item.store_stock_id}` : `item_${item.variant_id}_${item.store_id || index}`}
                            item={item}
                            mode="edit"
                            onItemChange={(it, field, val) => handleValueChange(it, field, val, index)}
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
                            isGlobalSo
                            storeOptions={itemStoreOptions.length > 0 ? itemStoreOptions : allStoreOptions}
                        />
                    );
                }}
                ListHeaderComponent={listHeader}
                ListFooterComponent={listFooter}
                emptyMessage={t.no_items || 'No items added yet'}
                showNewButton={false}
            />

            <AddSoItemModal
                visible={itemPopUpFlag}
                onClose={() => setItemPopUpFlag(false)}
                onSubmit={(data: any[]) => {
                    setDataInItems(data, allStores);
                    setItemPopUpFlag(false);
                }}
                store_id={null}
                price_type={formik.values.price_type}
                title={t.add_so_item || 'Add Item'}
                zeroStock={false}
                stock_mode={0}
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
                    mode="global_so"
                    storeId={items[scannerRowIndex]?.store_id || null}
                    storeStockId={items[scannerRowIndex]?.store_stock_id || null}
                    variantId={items[scannerRowIndex]?.variant_id || null}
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
        paddingVertical: 8,
        borderRadius: 8,
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginVertical: 1.5,
    },
    summaryLabel: {
        fontSize: 13,
        color: '#64748B',
    },
});

export default GlobalSalesOrderScreen;
