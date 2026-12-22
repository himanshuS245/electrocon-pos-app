import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, Keyboard } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import moment from 'moment';
import Toast from 'react-native-toast-message';
import * as ImagePicker from 'expo-image-picker';
import { TextInput, Checkbox, Button, Surface } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CustomDropdown from '@components/CustomDropdown';
import InputNumber from '@components/InputNumber';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import CustomImageUpload from '@components/CustomImageUpload';
import { PartyOutstandingSummaryUI } from '@components/Partysummary/PartyOutstandingSummaryUI';
import { AppDispatch, currentScreenLangData, setGlobalLoading, userTheme } from '@store';
import {
    AddPayment, UpdatePayment, GetPaymentReceiptByID,
    GetPendingCustomerAmount, GetPendingVendorAmount,
    GetCustomerPaymentHistory, GetVendorPaymentHistory,
    DeleteCheque,
} from './payment_receiptSlice';
import { fetchCustomers, selectCustomers } from '../customer/customerSlice';
import { getAllVendors, vendors_list } from '../vendor/vendorSlice';
import { fetchAllSalesOrders, selectSalesOrders } from '../salesOrder/salesOrderSlice';
import { GetGrnDistinct, grn_distinct } from '../grn/grnSlice';
import { Utils } from '@services';
import { theme } from '@theme';
import { inventoryStyles } from '@styles/inventory-styles';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { paymentModes, paymentTypeJournalVoucher } from '@constants/common-constants';
import usePermission from '@/src/hooks/use-permission';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { selectUser } from '../auth/authSlice';
import { companies, getAllCompany } from '../company/companySlice';
import { createValidationSchema } from '@/src/constants/validations';

const referenceTypeOptions = [
    { label: 'Sales Order', value: 'SO' },
    { label: 'GRN', value: 'GRN' },
];
const partyTypeOptions = [
    { label: 'Customer', value: 'customer' },
    { label: 'Vendor', value: 'vendor' },
];

const NewPaymentReceiptScreen = ({ mode: propMode }: { mode: string }) => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { hasPermission } = usePermission();
    const [submitLoading, setSubmitLoading] = useState(false);
    const [savePaidLoading, setSavePaidLoading] = useState(false);
    const params = useLocalSearchParams();
    const { id } = params;
    const mode = propMode || (params.mode as string);
    const isViewMode = mode === 'view';
    const isEditMode = mode === 'edit';

    const passedRowData = useMemo(() => {
        if (params.rowData) {
            try {
                return JSON.parse(params.rowData as string);
            } catch (e) { return null; }
        }
        return null;
    }, [params.rowData]);

    const t: any = useSelector(currentScreenLangData("payment_receipt"));
    const c: any = useSelector(currentScreenLangData("common"));

    const customers = useSelector(selectCustomers) || [];
    const vendors = useSelector(vendors_list) || [];
    const soList = useSelector(selectSalesOrders) || [];
    const grnList = useSelector(grn_distinct) || [];
    const companiesData = useSelector(companies) || [];
    const user = useSelector(selectUser);
    const selectedTheme = useSelector(userTheme);

    const [partyAmountData, setPartyAmountData] = useState<any>({});
    const [paymentHistory, setPaymentHistory] = useState<any[]>([]);
    const [submitMode, setSubmitMode] = useState<'save' | 'save_paid'>('save');
    const [chequeFiles, setChequeFiles] = useState<any[]>([]);
    const [backendChequeImage, setBackendChequeImage] = useState<any[]>([]);
    const [rowData, setRowData] = useState<any>(null);
    const isFirstMount = React.useRef(true);
    const [keyboardHeight, setKeyboardHeight] = useState(0);

    useEffect(() => {
        const showSub = Keyboard.addListener(
            Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
            (e) => setKeyboardHeight(e.endCoordinates.height)
        );
        const hideSub = Keyboard.addListener(
            Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
            () => setKeyboardHeight(0)
        );
        return () => {
            showSub.remove();
            hideSub.remove();
        };
    }, []);

    // ── Helper: fetch master data for a given company (mirrors web's fetchData) ──
    const fetchData = (company_id: string | number) => {
        dispatch(fetchCustomers());
        dispatch(getAllVendors());
        dispatch(fetchAllSalesOrders({ company_id }));
        dispatch(GetGrnDistinct(company_id));
    };

    // ── Fetch masters on mount ──
    useEffect(() => {
        // Always fetch company list regardless of mode (web calls getDefaultCompany always)
        dispatch(getAllCompany());

        if (!isViewMode && !isEditMode && !id) {
            // New mode: fetch master data using default company
            fetchData(user?.default_company_id || 0);
        }

        if ((isViewMode || isEditMode) && id) {
            // View/Edit mode: also fetch customers/vendors eagerly so dropdowns resolve labels
            dispatch(fetchCustomers());
            dispatch(getAllVendors());
            fetchReceiptDetails(id as string);
        }
    }, [id, mode]);

    const fetchReceiptDetails = async (paymentId: string) => {
        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(GetPaymentReceiptByID(paymentId));
            if (GetPaymentReceiptByID.fulfilled.match(res)) {
                const data = res.payload.data?.[0];
                if (!data) return;
                setRowData(data);

                // Fetch master data for the receipt's company to ensure dropdowns can resolve labels
                fetchData(data.company_id);

                if (data.upload_id && data.cheque_image_path) {
                    setBackendChequeImage([{
                        upload_id: data.upload_id,
                        path: data.cheque_image_path,
                        original_name: data.original_name || 'image.jpg'
                    }]);
                }
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    // ── Formik ──

    const initialValues = useMemo(() => {
        const data = rowData || passedRowData;
        return {
            payment_type: data?.payment_type ?? "Receive",
            reference_type: data?.reference_type ?? "SO",
            reference_id: data?.reference_id ?? null,
            party_id: data?.party_id ?? null,
            party_type: data?.party_type ?? "",
            payment_date: data?.payment_date ? moment(data.payment_date).format("YYYY-MM-DD") : moment().format("YYYY-MM-DD"),
            payment_mode: data?.payment_mode ?? "Cash",
            amount: data ? (parseFloat(data.amount || 0) + parseFloat(data.interest || 0)) : null,
            remarks: data?.remarks ?? "",
            company_id: data?.company_id ?? user?.default_company_id,
            payment_reference_date: data?.payment_reference_date ? moment(data.payment_reference_date).format("YYYY-MM-DD") : moment().format("YYYY-MM-DD"),
            payment_reference: data?.payment_reference ?? "",
            is_advance: data?.is_advance ?? false,
            is_refund: data?.is_refund ?? false,
            use_cn: false,
            cn_id: null,
            use_dn: false,
            dn_id: null,
        };
    }, [rowData, passedRowData, user?.default_company_id]);

    const schemaKeys = ["company_id", 'payment_type', 'reference_type', 'party_id', 'payment_date', 'payment_mode', 'amount'];
    const schemaKeys2 = ["company_id", "payment_type", 'reference_type', 'payment_date', 'payment_mode', 'amount'];

    const [dynamicSchema, setDynamicSchema] = useState(
        createValidationSchema(schemaKeys)
    );
    const formik = useFormik({
        initialValues,
        validationSchema: dynamicSchema,
        enableReinitialize: true,
        onSubmit: async (values) => {
            let payload: any = {};

            const orders_list_sub = partyAmountData?.pending_grn || partyAmountData?.pending_sales_orders || [];
            if (orders_list_sub?.length == 0) {
                Toast.show({ type: 'error', text1: 'Pending orders not found' });
                return;
            }
            if (values.payment_mode === 'Cheque') {
                if (!values.payment_reference || !values.payment_reference_date) {
                    Toast.show({ type: 'error', text1: 'Please provide cheque reference and date' });
                    return;
                }
                if (!values.payment_reference || !values.payment_reference_date) {
                    Toast.show({ type: 'error', text1: 'Please provide cheque reference and date' });
                    return;
                }
                payload.payment_reference = values.payment_reference;
                payload.payment_reference_date = Utils.DateFormate(values.payment_reference_date, 'YYYY-MM-DD');
            }
            if (submitMode === 'save_paid') {
                setSavePaidLoading(true);
            } else {
                setSubmitLoading(true);
            }

            dispatch(setGlobalLoading(true));
            try {
                payload = {
                    payment_type: values.payment_type,
                    reference_type: values.reference_type,
                    reference_id: values.reference_type === "OTHER" ? null : values.reference_id,
                    party_id: values.party_id,
                    party_type: values.party_type,
                    payment_date: moment(values.payment_date).format("YYYY-MM-DD"),
                    payment_mode: values.payment_mode,
                    amount: Number(values.amount || 0),
                    remarks: values.remarks || null,
                    company_id: values.company_id,
                    is_advance: values.is_advance,
                    is_refund: values.is_refund,
                    is_paid: submitMode === 'save_paid',
                    use_cn: values.use_cn || false,
                    cn_id: values.cn_id || null,
                    use_dn: values.use_dn || false,
                    dn_id: values.dn_id || null,
                };

                if (values.payment_mode === 'Cheque') {
                    payload.payment_reference = values.payment_reference;
                    payload.payment_reference_date = values.payment_reference_date ? moment(values.payment_reference_date).format("YYYY-MM-DD") : null;
                }

                const formData = new FormData();
                Object.keys(payload).forEach(key => {
                    const v = payload[key];
                    if (key === 'is_paid' || key === 'is_advance' || key === 'is_refund' || key === 'use_cn' || key === 'use_dn') {
                        if (v) {
                            formData.append(key, '1');
                        }
                    } else if (v !== null && v !== undefined) {
                        formData.append(key, v);
                    }
                });

                if (values.payment_mode === 'Cheque' && chequeFiles.length > 0) {
                    formData.append('cheque_image', {
                        uri: chequeFiles[0].uri,
                        name: chequeFiles[0].name || 'cheque.jpg',
                        type: chequeFiles[0].type || 'image/jpeg'
                    } as any);
                }

                let res;
                if (isEditMode && id) {
                    res = await dispatch(UpdatePayment({ id, data: formData }));
                } else {
                    res = await dispatch(AddPayment(formData));
                }

                if (AddPayment.fulfilled.match(res) || UpdatePayment.fulfilled.match(res)) {
                    Toast.show({ type: 'success', text1: isEditMode ? 'Payment updated' : 'Payment added' });
                    router.back();
                } else {
                    Toast.show({ type: 'error', text1: String(res.payload || 'Action failed') });
                    // FIX: reset loading states on failure (mirrors web's else branch)
                    if (submitMode === 'save_paid') {
                        setSavePaidLoading(false);
                    } else {
                        setSubmitLoading(false);
                    }
                }
            } finally {
                dispatch(setGlobalLoading(false));
            }
        }
    });

    const handleAmountChange = (val: number) => {
        formik.setFieldValue('amount', val);
        const outstanding = partyAmountData?.summary?.total_outstanding_amount || 0;
        if (val > outstanding) {
            formik.setFieldValue('is_refund', true);
        } else {
            formik.setFieldValue('is_refund', false);
        }
    };



    useEffect(() => {
        let keys = [...schemaKeys];
        if (formik.values.reference_type === "OTHER") {
            keys = [...schemaKeys2];
        }

        if (formik.values.payment_type === 'Advance') {
            keys = ["company_id", 'payment_type', 'party_type', 'party_id', 'payment_date', 'payment_mode', 'amount'];
        }

        if (formik.values.is_advance) {
            keys = keys.filter(k => k !== 'amount');
        }

        if (formik.values.payment_mode === "Cheque") {
            keys.push("payment_reference");
        }

        setDynamicSchema(createValidationSchema(keys));
    }, [formik.values.reference_type, formik.values.is_advance, formik.values.payment_type, formik.values.party_type, formik.values.payment_mode]);

    useEffect(() => {
        if (formik.values.is_advance) {
            formik.setFieldValue('amount', 0);
        }
    }, [formik.values.is_advance]);

    // ── Cascading: reference_type → payment_type ──
    useEffect(() => {
        if (isViewMode || isEditMode) return;
        if (!formik.values.reference_type) return;

        if (formik.values.reference_type === 'SO') {
            if (formik.values.payment_type !== 'Receive') {
                formik.setFieldValue('payment_type', 'Receive');
            }
        } else if (formik.values.reference_type === 'GRN') {
            if (formik.values.payment_type !== 'Pay') {
                formik.setFieldValue('payment_type', 'Pay');
            }
        }
    }, [formik.values.reference_type]);

    // ── Cascading: payment_type → reference_type / party_type ──
    useEffect(() => {
        if (isViewMode || isEditMode) return;
        if (formik.values.payment_type === 'Advance') {
            if (formik.values.reference_type !== '') formik.setFieldValue('reference_type', '');
            if (formik.values.party_type !== 'customer') formik.setFieldValue('party_type', 'customer');
            // FIX: only reset is_advance when it's currently true (avoid triggering amount-zero side effect unnecessarily)
            if (formik.values.is_advance !== false) formik.setFieldValue('is_advance', false);
        } else if (formik.values.payment_type === 'Pay') {
            if (formik.values.reference_type !== 'GRN') formik.setFieldValue('reference_type', 'GRN');
            if (formik.values.party_type !== '') formik.setFieldValue('party_type', '');
        } else if (formik.values.payment_type === 'Receive') {
            if (formik.values.reference_type !== 'SO') formik.setFieldValue('reference_type', 'SO');
            if (formik.values.party_type !== '') formik.setFieldValue('party_type', '');
        }
    }, [formik.values.payment_type]);

    // ── Reset party/reference on company change AND re-fetch master data ──
    useEffect(() => {
        if (isViewMode || isEditMode) return;

        // FIX: re-fetch SO/GRN lists for the newly selected company (mirrors web's handleCompanyChange)
        if (formik.values.company_id) {
            fetchData(formik.values.company_id);
        }

        // Only clear fields if it's NOT the first mount (prevents wiping redirected rowData)
        if (isFirstMount.current) {
            isFirstMount.current = false;
            return;
        }

        formik.setFieldValue('party_id', null);
        formik.setFieldValue('reference_id', null);
    }, [formik.values.company_id]);

    // ── Fetch party outstanding on party_id change ──
    useEffect(() => {
        if (formik.values.party_id) {
            // FIX: also handle party_type === 'vendor' for Advance mode (mirrors web's GetPartyAmountData condition)
            const isVendorParty =
                formik.values.reference_type === 'GRN' ||
                formik.values.party_type === 'vendor';
            const type = isVendorParty ? 'GRN' : 'SO';
            fetchPartyData(type, formik.values.party_id);
        } else {
            setPartyAmountData({});
            setPaymentHistory([]);
            formik.setFieldValue('use_cn', false);
            formik.setFieldValue('cn_id', null);
            formik.setFieldValue('use_dn', false);
            formik.setFieldValue('dn_id', null);
        }
    }, [formik.values.party_id, formik.values.company_id]);

    const fetchPartyData = async (type: string, partyId: string) => {
        try {
            let res, histRes;
            const companyId = formik.values.company_id;
            if (type === 'SO') {
                res = await dispatch(GetPendingCustomerAmount({ id: partyId, company_id: companyId }));
                histRes = await dispatch(GetCustomerPaymentHistory({ id: partyId, company_id: companyId }));
            } else {
                res = await dispatch(GetPendingVendorAmount({ id: partyId, type: 'GRN', company_id: companyId }));
                histRes = await dispatch(GetVendorPaymentHistory({ id: partyId, company_id: companyId }));
            }
            if (res?.payload) setPartyAmountData(res.payload.data || {});
            if (histRes?.payload) setPaymentHistory(histRes.payload.data || []);
        } catch (e) { console.error(e); }
    };

    // ── Derived data ──
    const isAdvance = formik.values.payment_type === 'Advance';
    const isVendor = formik.values.reference_type === 'GRN' || formik.values.party_type === 'vendor';

    const cnBalance = useMemo(() => {
        return partyAmountData?.cn_balance || partyAmountData?.summary?.cn_balance || (partyAmountData?.open_credit_notes?.reduce((acc: number, item: any) => acc + Number(item.balance_amount || 0), 0)) || 0;
    }, [partyAmountData]);

    const dnBalance = useMemo(() => {
        return partyAmountData?.dn_balance || partyAmountData?.summary?.dn_balance || (partyAmountData?.open_debit_notes?.reduce((acc: number, item: any) => acc + Number(item.balance_amount || 0), 0)) || 0;
    }, [partyAmountData]);

    const openCnId = useMemo(() => {
        return partyAmountData?.open_credit_notes?.[0]?.cn_id || null;
    }, [partyAmountData]);

    const openDnId = useMemo(() => {
        return partyAmountData?.open_debit_notes?.[0]?.dn_id || null;
    }, [partyAmountData]);

    // FIX: partyOptions now correctly handles party_type === 'vendor' for Advance mode (mirrors web)
    const partyOptions = useMemo(() => {
        if (formik.values.reference_type === 'SO') {
            return customers.map((c: any) => ({ label: c.customer_name, value: c.customer_id }));
        } else if (formik.values.reference_type === 'GRN') {
            return vendors.map((v: any) => ({ label: v.vendor_name, value: v.vendor_id }));
        } else if (isAdvance) {
            if (formik.values.party_type === 'customer') {
                return customers.map((c: any) => ({ label: c.customer_name, value: c.customer_id }));
            }
            if (formik.values.party_type === 'vendor') {
                return vendors.map((v: any) => ({ label: v.vendor_name, value: v.vendor_id }));
            }
        }
        return [];
    }, [customers, vendors, formik.values.reference_type, formik.values.party_type, isAdvance]);

    // FIX: referenceOptions now mirrors web logic exactly:
    //   - no party selected → full master list
    //   - party selected + pending list available → show pending list (filtered by company_id)
    //   - party selected + no pending → filter master list by party
    const referenceOptions = useMemo(() => {
        const partyId = formik.values.party_id;
        const refType = formik.values.reference_type;
        const companyId = formik.values.company_id;

        const mapPendingList = (list: any[], type: string) => {
            if (!Array.isArray(list)) return [];
            return list
                .filter((item: any) => item.company_id == companyId)
                .map((item: any) => ({
                    label: item.number || item[`${type.toLowerCase()}_number`],
                    value: item.id || item[`${type.toLowerCase()}_id`],
                }));
        };

        if (refType === 'SO') {
            if (!partyId) {
                return (soList || []).map((s: any) => ({ label: s.so_number, value: s.so_id }));
            }
            const pendingSOs = partyAmountData?.pending_sales_orders;
            if (pendingSOs?.length > 0) {
                return mapPendingList(pendingSOs, 'SO');
            }
            return (soList || [])
                .filter((s: any) => s.customer_id === partyId)
                .map((s: any) => ({ label: s.so_number, value: s.so_id }));
        } else if (refType === 'GRN') {
            if (!partyId) {
                return (grnList || []).map((g: any) => ({ label: g.grn_number, value: g.grn_id }));
            }
            const pendingGRNs = partyAmountData?.pending_grn;
            if (pendingGRNs?.length > 0) {
                return mapPendingList(pendingGRNs, 'GRN');
            }
            return (grnList || [])
                .filter((g: any) => g.vendor_id === partyId)
                .map((g: any) => ({ label: g.grn_number, value: g.grn_id }));
        }
        return [];
    }, [soList, grnList, partyAmountData, formik.values.reference_type, formik.values.party_id, formik.values.company_id]);

    // ── Edge case: amount > outstanding ──
    const orders_list = partyAmountData?.pending_grn || partyAmountData?.pending_sales_orders || [];
    const idKey = formik.values.reference_type === 'SO' ? 'so_id' : 'grn_id';
    const selectedOrder = orders_list.find((o: any) => o[idKey] == formik.values.reference_id);
    // FIX: changed strict `<` to `<=` to match web's `outstanding_amount <= amount` boundary check
    const checkSubmitEdgeCase = formik.values.reference_id && Number(formik.values.amount) > 0 && selectedOrder && selectedOrder.outstanding_amount <= Number(formik.values.amount);

    // FIX: added explicit paymentTypeJournalVoucher[2] (Advance) guard to match web's isSaveDisabled
    const isSaveDisabled = isViewMode || isAdvance || formik.values.is_advance
        || !formik.values.reference_id
        || (Number(formik.values.amount || 0) <= 0 && !formik.values.use_cn && !formik.values.use_dn)
        || !!checkSubmitEdgeCase
        || formik.values.payment_type === paymentTypeJournalVoucher[2];

    const pickChequeImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsMultipleSelection: false,
            quality: 0.7,
        });
        if (!result.canceled) {
            setChequeFiles([{
                uri: result.assets[0].uri,
                name: result.assets[0].fileName || 'cheque.jpg',
                type: 'image/jpeg'
            }]);
        }
    };

    // ── Auto-select party from reference ──
    const handleReferenceChange = (refId: any) => {
        formik.setFieldValue('reference_id', refId);
        if (!refId) {
            formik.setFieldValue('party_id', null);
            return;
        }
        if (formik.values.reference_type === 'SO') {
            const so = soList.find((s: any) => s.so_id === refId);
            if (so) formik.setFieldValue('party_id', so.customer_id);
        } else if (formik.values.reference_type === 'GRN') {
            const grn = grnList.find((g: any) => g.grn_id === refId);
            if (grn) formik.setFieldValue('party_id', grn.vendor_id);
        }
    };

    const selectedCompany = companiesData?.find((co: any) => co.company_id === formik.values.company_id);
    const resolvedFyName = (isViewMode || isEditMode)
        ? (rowData?.fy_name || "-")
        : (selectedCompany?.fy_name || "-");

    return (
        <PageContainer title={isViewMode ? (t?.view_payment_receipt || 'View Payment Receipt') : isEditMode ? (t?.edit_payment_receipt || 'Edit Payment Receipt') : (t?.new_payment_receipt || 'New Payment Receipt')}
            rightAction={!isViewMode && (
                <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                    {hasPermission(permissionModule.PAYMENT_RECEIPT, permissionActions.ADD) && (
                        <TouchableOpacity
                            onPress={() => { setSubmitMode('save'); formik.handleSubmit(); }}
                            disabled={isSaveDisabled || submitLoading || savePaidLoading}
                            style={[localStyles.headerButton, { backgroundColor: selectedTheme?.primary || theme.colors.primary, opacity: (isSaveDisabled || submitLoading || savePaidLoading) ? 0.6 : 1 }]}
                        >
                            <Text style={localStyles.headerButtonText}>{c.save || 'Save'}</Text>
                        </TouchableOpacity>
                    )}
                    {hasPermission(permissionModule.PAYMENT_RECEIPT, permissionActions.PAY) && (
                        <TouchableOpacity
                            onPress={() => { setSubmitMode('save_paid'); formik.handleSubmit(); }}
                            disabled={isSaveDisabled || isViewMode || submitLoading || savePaidLoading}
                            style={[localStyles.headerButton, { backgroundColor: selectedTheme?.primary || theme.colors.primary, opacity: (isSaveDisabled || isViewMode || submitLoading || savePaidLoading) ? 0.6 : 1 }]}
                        >
                            <Text style={localStyles.headerButtonText}>{c.pay || t?.pay || 'Pay'}</Text>
                        </TouchableOpacity>
                    )}
                </View>
            )}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
            >
                <ScrollView
                    contentContainerStyle={[
                        styles.scrollContainer,
                        { paddingBottom: Math.max(220, keyboardHeight + 80) }
                    ]}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <Surface style={localStyles.card} elevation={1}>
                        {/* Payment Type */}
                        <CustomDropdown
                            label={t?.payment_type || "Payment Type"}
                            options={paymentTypeJournalVoucher.map(v => ({ label: v, value: v }))}
                            value={formik.values.payment_type}
                            onSelect={(v) => formik.setFieldValue('payment_type', v)}
                            disabled={isViewMode || isEditMode}
                            showClear={!isViewMode && !isEditMode}
                            dense={true}
                            containerStyle={{ marginVertical: 0, width: '100%' }}
                            style={{ height: 38, width: '100%' }}
                        />

                        {/* Company */}
                        <CustomDropdown
                            label={c?.company || "Company"}
                            options={companiesData.map((co: any) => ({ label: co.company_name, value: co.company_id }))}
                            value={formik.values.company_id}
                            onSelect={(v) => formik.setFieldValue('company_id', v)}
                            disabled={isViewMode || isEditMode}
                            showClear={!isViewMode && !isEditMode}
                            error={formik.touched.company_id && formik.errors.company_id ? String(formik.errors.company_id) : undefined}
                            searchable
                            dense={true}
                            containerStyle={{ marginVertical: 0, width: '100%' }}
                            style={{ height: 38, width: '100%' }}
                        />

                        {/* Reference Type (hidden for Advance) */}
                        {!isAdvance && (
                            <CustomDropdown
                                label={t?.reference_type || "Reference Type"}
                                options={referenceTypeOptions}
                                value={formik.values.reference_type}
                                onSelect={(v) => {
                                    formik.setFieldValue('reference_type', v);
                                    formik.setFieldValue('reference_id', null);
                                    formik.setFieldValue('party_id', null);
                                }}
                                disabled={true}
                                showClear={false}
                                dense={true}
                                containerStyle={{ marginVertical: 0, width: '100%' }}
                                style={{ height: 38, width: '100%' }}
                            />
                        )}

                        {/* Party Type (only for Advance) */}
                        {isAdvance && (
                            <CustomDropdown
                                label={t?.party_type || "Party Type"}
                                options={partyTypeOptions}
                                value={formik.values.party_type}
                                onSelect={(v) => {
                                    formik.setFieldValue('party_type', v);
                                    formik.setFieldValue('party_id', null);
                                }}
                                disabled={isViewMode}
                                showClear={!isViewMode}
                                dense={true}
                                containerStyle={{ marginVertical: 0, width: '100%' }}
                                style={{ height: 38, width: '100%' }}
                            />
                        )}

                        {/* Party (Customer/Vendor) */}
                        <CustomDropdown
                            label={isAdvance ? (t?.party || 'Party') : isVendor ? (c?.vendor || 'Vendor') : (c?.customer || 'Customer')}
                            placeholder={isAdvance ? (c?.select_party || 'Select Party') : isVendor ? (c?.select_vendor || 'Select Vendor') : (c?.select_customer || 'Select Customer')}
                            options={partyOptions}
                            value={formik.values.party_id}
                            onSelect={(v) => formik.setFieldValue('party_id', v)}
                            searchable
                            disabled={isViewMode || isEditMode || (isAdvance && !formik.values.party_type)}
                            showClear={!isViewMode && !isEditMode && !(isAdvance && !formik.values.party_type)}
                            error={formik.touched.party_id && formik.errors.party_id ? String(formik.errors.party_id) : undefined}
                            dense={true}
                            containerStyle={{ marginVertical: 0, width: '100%' }}
                            style={{ height: 38, width: '100%' }}
                        />

                        {/* Reference ID (SO/GRN selector) */}
                        {!isAdvance && (
                            <CustomDropdown
                                label={formik.values.reference_type === 'SO' ? (c?.so || 'SO') : (c?.grn || 'GRN')}
                                options={referenceOptions}
                                value={formik.values.reference_id}
                                onSelect={handleReferenceChange}
                                searchable
                                showClear={!isViewMode && !isEditMode}
                                placeholder={formik.values.reference_type === 'SO' ? (c?.select_so) : (formik.values.reference_type === 'PO' ? c.select_po : (c?.select_grn))}
                                disabled={isViewMode || isEditMode}
                                dense={true}
                                containerStyle={{ marginVertical: 0, width: '100%' }}
                                style={{ height: 38, width: '100%' }}
                            />
                        )}

                        {/* Financial Year */}
                        <TextInput
                            label={c?.financial_year || "Financial Year"}
                            value={resolvedFyName}
                            mode="outlined"
                            dense={true}
                            disabled={true}
                            style={localStyles.disabledInput}
                            outlineColor="#E2E8F0"
                            outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                        />

                        {/* Payment Date */}
                        <SimpliDateTimePicker
                            label={c?.payment_date || "Payment Date"}
                            value={formik.values.payment_date}
                            onChange={(v) => formik.setFieldValue('payment_date', v)}
                            minimumDate={new Date()}
                            disabled={isViewMode}
                            dense={true}
                            containerStyle={{ marginVertical: 0, width: '100%' }}
                            style={{ height: 38, width: '100%' }}
                            outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                        />

                        {/* Payment Mode */}
                        <CustomDropdown
                            label={c?.payment_mode || "Payment Mode"}
                            options={paymentModes}
                            value={formik.values.payment_mode}
                            onSelect={(v) => formik.setFieldValue('payment_mode', v)}
                            disabled={isViewMode}
                            showClear={!isViewMode}
                            dense={true}
                            containerStyle={{ marginVertical: 0, width: '100%' }}
                            style={{ height: 38, width: '100%' }}
                        />

                        {/* CN Balance Panel */}
                        {!isViewMode && !isEditMode && formik.values.reference_type === 'SO' && parseFloat(partyAmountData?.summary?.cn_balance || 0) > 0 && (
                            <View style={styles.cnBalancePanel}>
                                <View style={styles.cnBalanceHeader}>
                                    <Text style={styles.cnBalanceHeaderText}>{t?.customer_cn_balance || "Customer has Credit Note Balance:"}</Text>
                                    <Text style={styles.cnBalanceValueText}>{Utils.RupeesDisplay(parseFloat(partyAmountData.summary.cn_balance))}</Text>
                                </View>
                                <TouchableOpacity
                                    style={styles.cnCheckboxRow}
                                    onPress={() => formik.setFieldValue('use_cn', !formik.values.use_cn)}
                                    activeOpacity={0.7}
                                >
                                    <Checkbox
                                        status={formik.values.use_cn ? 'checked' : 'unchecked'}
                                        onPress={() => formik.setFieldValue('use_cn', !formik.values.use_cn)}
                                    />
                                    <Text style={styles.cnCheckboxLabel}>{t?.apply_cn_payment || "Apply Credit Note to this payment"}</Text>
                                </TouchableOpacity>
                            </View>
                        )}

                        {/* DN Balance Panel */}
                        {!isViewMode && !isEditMode && formik.values.reference_type === 'GRN' && parseFloat(partyAmountData?.summary?.dn_balance || 0) > 0 && (
                            <View style={styles.cnBalancePanel}>
                                <View style={styles.cnBalanceHeader}>
                                    <Text style={styles.cnBalanceHeaderText}>{t?.vendor_dn_balance || "Vendor has Debit Note Balance:"}</Text>
                                    <Text style={styles.cnBalanceValueText}>{Utils.RupeesDisplay(parseFloat(partyAmountData.summary.dn_balance))}</Text>
                                </View>
                                <TouchableOpacity
                                    style={styles.cnCheckboxRow}
                                    onPress={() => formik.setFieldValue('use_dn', !formik.values.use_dn)}
                                    activeOpacity={0.7}
                                >
                                    <Checkbox
                                        status={formik.values.use_dn ? 'checked' : 'unchecked'}
                                        onPress={() => formik.setFieldValue('use_dn', !formik.values.use_dn)}
                                    />
                                    <Text style={styles.cnCheckboxLabel}>{t?.apply_dn_payment || "Apply Debit Note to this payment"}</Text>
                                </TouchableOpacity>
                            </View>
                        )}

                        {/* Amount */}
                        <InputNumber
                            label={t?.amount || "Amount"}
                            value={formik.values.amount || 0}
                            onChangeText={(v) => handleAmountChange(Number(v))}
                            allowDecimal={true}
                            disabled={isViewMode}
                            dense={true}
                            style={localStyles.input}
                            outlineColor="#E2E8F0"
                            outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                            error={!!formik.errors.amount && !!formik.touched.amount}
                        />

                        {/* Applied Notes Panel */}
                        {isViewMode && rowData?.applied_notes && rowData.applied_notes.length > 0 && (
                            <View style={styles.appliedNotesPanel}>
                                <Text style={styles.appliedNotesTitle}>
                                    <MaterialCommunityIcons name="information" size={16} color="#0f5132" style={{ marginRight: 4 }} />
                                    Note Details:
                                </Text>
                                {rowData.applied_notes.map((note: any, index: number) => (
                                    <Text key={index} style={styles.appliedNoteItem}>
                                        • {note.note_type === 'CN' ? 'Credit Note' : 'Debit Note'}{' '}
                                        <Text style={styles.appliedNoteLink}>
                                            {note.note_number || note.note_id?.slice(-8)}
                                        </Text>{' '}
                                        of amount <Text style={{ fontWeight: 'bold' }}>{Utils.RupeesDisplay(note.applied_amount)}</Text> has been utilized in this transaction.
                                    </Text>
                                ))}
                            </View>
                        )}

                        {/* Cheque Section */}
                        {formik.values.payment_mode === 'Cheque' && (
                            <View style={[styles.chequeSection, { gap: 10 }]}>
                                <TextInput
                                    label={t?.reference || "Cheque Reference"}
                                    value={formik.values.payment_reference}
                                    onChangeText={formik.handleChange('payment_reference')}
                                    mode="outlined"
                                    dense={true}
                                    disabled={isViewMode}
                                    style={localStyles.input}
                                    outlineColor="#E2E8F0"
                                    outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                    error={!!formik.touched.payment_reference && !!formik.errors.payment_reference}
                                />
                                <SimpliDateTimePicker
                                    label={t?.reference_date || "Cheque Date"}
                                    value={formik.values.payment_reference_date}
                                    onChange={(v) => formik.setFieldValue('payment_reference_date', v)}
                                    disabled={isViewMode}
                                    dense={true}
                                    containerStyle={{ marginVertical: 0, width: '100%' }}
                                    style={{ height: 38, width: '100%' }}
                                    outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                />
                                <CustomImageUpload
                                    title={t?.upload_cheque || "Upload Cheque"}
                                    localImages={chequeFiles}
                                    onPickImages={pickChequeImage}
                                    onRemoveLocal={(i) => setChequeFiles(prev => prev.filter((_, idx) => idx !== i))}
                                    backendImages={backendChequeImage}
                                    onBackendDeleteSuccess={(uid: number) => setBackendChequeImage(prev => prev.filter(img => img.upload_id !== uid))}
                                    limit={1}
                                    deleteAction={DeleteCheque}
                                    disabled={isViewMode}
                                />
                            </View>
                        )}

                        {/* Remarks */}
                        <TextInput
                            label={t?.remarks || "Remarks"}
                            value={formik.values.remarks}
                            onChangeText={formik.handleChange('remarks')}
                            mode="outlined"
                            dense={true}
                            disabled={isViewMode}
                            style={localStyles.input}
                            outlineColor="#E2E8F0"
                            outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                        />

                    {/* Use Advance checkbox */}
                    {partyAmountData?.summary?.advance > 0 && !isAdvance && !isEditMode && (
                        <TouchableOpacity
                            style={styles.checkboxRow}
                            onPress={() => !isViewMode && formik.setFieldValue('is_advance', !formik.values.is_advance)}
                            activeOpacity={0.7}
                        >
                            <Checkbox
                                status={formik.values.is_advance ? 'checked' : 'unchecked'}
                                onPress={() => formik.setFieldValue('is_advance', !formik.values.is_advance)}
                                disabled={isViewMode}
                            />
                            <Text style={styles.checkboxLabel}>
                                {t?.use_advance || 'Use Advance'} ({c?.available || 'Available'}: {Utils.RupeesDisplay(Math.abs(partyAmountData.summary.advance))})
                            </Text>
                        </TouchableOpacity>
                    )}

                    {/* Refund checkbox */}
                    {!isViewMode && !isAdvance && (partyAmountData?.summary?.total_outstanding_amount || 0) > 0 && Number(formik.values.amount || 0) > (partyAmountData?.summary?.total_outstanding_amount || 0) && (
                        <TouchableOpacity
                            style={styles.checkboxRow}
                            onPress={() => formik.setFieldValue('is_refund', !formik.values.is_refund)}
                            activeOpacity={0.7}
                        >
                            <Checkbox
                                status={formik.values.is_refund ? 'checked' : 'unchecked'}
                                onPress={() => formik.setFieldValue('is_refund', !formik.values.is_refund)}
                                disabled={isViewMode}
                            />
                            <Text style={styles.checkboxLabel}>
                                {t?.refund || 'Refund'} {formik.values.is_refund && `(${Utils.RupeesDisplay(Math.max(0, Number(formik.values.amount || 0) - (partyAmountData?.summary?.total_outstanding_amount || 0)))})`}
                            </Text>
                        </TouchableOpacity>
                    )}

                    {/* Credit Note Balance Panel for Customer */}
                    {!isVendor && cnBalance > 0 && (
                        <View style={styles.cnBalancePanel}>
                            <View style={styles.cnBalanceHeader}>
                                <Text style={styles.cnBalanceHeaderText}>
                                    {t?.customer_has_cn_balance || "Customer has Credit Note Balance:"}
                                </Text>
                                <Text style={styles.cnBalanceValueText}>
                                    {Utils.RupeesDisplay(cnBalance)}
                                </Text>
                            </View>
                            <TouchableOpacity
                                style={styles.cnCheckboxRow}
                                onPress={() => {
                                    if (isViewMode) return;
                                    const nextVal = !formik.values.use_cn;
                                    formik.setFieldValue('use_cn', nextVal);
                                    formik.setFieldValue('cn_id', nextVal ? openCnId : null);
                                }}
                                activeOpacity={0.7}
                            >
                                <Checkbox
                                    status={formik.values.use_cn ? 'checked' : 'unchecked'}
                                    onPress={() => {
                                        if (isViewMode) return;
                                        const nextVal = !formik.values.use_cn;
                                        formik.setFieldValue('use_cn', nextVal);
                                        formik.setFieldValue('cn_id', nextVal ? openCnId : null);
                                    }}
                                    disabled={isViewMode}
                                />
                                <Text style={styles.cnCheckboxLabel}>
                                    {t?.apply_cn_to_payment || "Apply Credit Note to this payment"}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* Debit Note Balance Panel for Vendor */}
                    {isVendor && dnBalance > 0 && (
                        <View style={styles.cnBalancePanel}>
                            <View style={styles.cnBalanceHeader}>
                                <Text style={styles.cnBalanceHeaderText}>
                                    {t?.vendor_has_dn_balance || "Vendor has Debit Note Balance:"}
                                </Text>
                                <Text style={styles.cnBalanceValueText}>
                                    {Utils.RupeesDisplay(dnBalance)}
                                </Text>
                            </View>
                            <TouchableOpacity
                                style={styles.cnCheckboxRow}
                                onPress={() => {
                                    if (isViewMode) return;
                                    const nextVal = !formik.values.use_dn;
                                    formik.setFieldValue('use_dn', nextVal);
                                    formik.setFieldValue('dn_id', nextVal ? openDnId : null);
                                }}
                                activeOpacity={0.7}
                            >
                                <Checkbox
                                    status={formik.values.use_dn ? 'checked' : 'unchecked'}
                                    onPress={() => {
                                        if (isViewMode) return;
                                        const nextVal = !formik.values.use_dn;
                                        formik.setFieldValue('use_dn', nextVal);
                                        formik.setFieldValue('dn_id', nextVal ? openDnId : null);
                                    }}
                                    disabled={isViewMode}
                                />
                                <Text style={styles.cnCheckboxLabel}>
                                    {t?.apply_dn_to_payment || "Apply Debit Note to this payment"}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* Applied CN/DN view mode banner */}
                    {isViewMode && Number((rowData || passedRowData)?.cn_dn_amount || 0) > 0 && (
                        <View style={styles.appliedNotesPanel}>
                            <Text style={styles.appliedNotesTitle}>
                                {t?.applied_cn_dn || "Applied Credit/Debit Note:"}
                            </Text>
                            <Text style={styles.appliedNoteItem}>
                                {t?.amount_applied || "Amount Applied:"} <Text style={styles.appliedNoteLink}>{Utils.RupeesDisplay((rowData || passedRowData)?.cn_dn_amount)}</Text>
                            </Text>
                        </View>
                    )}
                    </Surface>

                    {/* Party Summary */}
                    {formik.values.party_id && (
                        <View style={styles.summarySection}>
                            <PartyOutstandingSummaryUI
                                type={formik.values.reference_type}
                                data={partyAmountData}
                                paymentHistory={paymentHistory}
                                label={c?.party_summary || "Party Summary"}
                            />
                        </View>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
        </PageContainer>
    );
};

const styles = StyleSheet.create({
    scrollContainer: { padding: 16, paddingBottom: 160 },
    input: { marginBottom: 12, backgroundColor: '#fff' },
    chequeSection: { marginTop: 8, borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 16 },
    checkboxRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
    checkboxLabel: { fontSize: 14, color: 'green', fontWeight: '600' },
    summarySection: { marginTop: 20 },
    footer: { marginTop: 20, paddingBottom: 20 },
    button: { borderRadius: 8 },
    cnBalancePanel: {
        padding: 12,
        marginBottom: 12,
        borderWidth: 1,
        borderRadius: 8,
        borderColor: '#bbdefb',
        backgroundColor: '#e3f2fd',
    },
    cnBalanceHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    cnBalanceHeaderText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#0d47a1',
    },
    cnBalanceValueText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#0d47a1',
    },
    cnCheckboxRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    cnCheckboxLabel: {
        fontSize: 13,
        fontWeight: '500',
        color: '#1565c0',
        marginLeft: 4,
    },
    appliedNotesPanel: {
        padding: 12,
        marginTop: 12,
        marginBottom: 12,
        borderWidth: 1,
        borderRadius: 8,
        borderColor: '#badbcc',
        backgroundColor: '#d1e7dd',
    },
    appliedNotesTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: '#0f5132',
        marginBottom: 6,
    },
    appliedNoteItem: {
        fontSize: 13,
        color: '#0f5132',
        marginBottom: 4,
        lineHeight: 18,
    },
    appliedNoteLink: {
        fontWeight: '700',
        textDecorationLine: 'underline',
    },
});

const localStyles = StyleSheet.create({
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 12,
        gap: 10,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    headerButton: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: 32,
    },
    headerButtonText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 13,
    },
    input: {
        backgroundColor: '#fff',
        height: 38,
        width: '100%',
    },
    disabledInput: {
        backgroundColor: '#f1f5f9',
        color: '#64748b',
        height: 38,
        width: '100%',
    },
});

export default NewPaymentReceiptScreen;