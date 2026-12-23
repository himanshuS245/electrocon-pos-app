import React, { useEffect, useState, useMemo } from 'react';
import { View, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'expo-router';
import { useFormik } from 'formik';
import moment from 'moment';
import * as Yup from 'yup';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { TextInput, Surface, Divider, List } from 'react-native-paper';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CustomDropdown from '@components/CustomDropdown';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { theme } from '@theme';
import { Utils } from '@services';
import { pastOrTodayDateValidation } from '@/src/constants/validations';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';

import {
    directPoAction,
    fetchSinglePurchaseOrder,
    selectSinglePurchaseOrder,
    fetchPurchaseOrderList,
    fetchPurchaseOrderItemById,
    fetchPOSummary,
    CheckUnassignedStockPO,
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
import { usePo } from './usePo';
import AddPoItemModal from './components/AddPoItemModal';
import PurchaseOrderItemCard from './components/PurchaseOrderItemCard';
import SerialCodeScannerModal from '@/src/components/SerialCodeScannerModal';
import AdditionalChargesModal from '@/src/components/AdditionalChargesModal';
import CommonPaymentHandling from '@/src/components/CommonPaymentHandling';
import { fetchTermsConditionByType } from '../terms-condition/termsConditionSlice';
import { getTermsByVendorId } from '../terms-condition/termsConditionSlice';
import ConfirmDialog from '@components/ConfirmDialog';
import SettleStockDialog from '@components/SettleStockDialog';
import ROUTES from '@/src/constants/route-constants';
import { selectedTheme } from '@/src/styles/common-styles';
import { userTheme } from '@store';
import TermsAndConditionSelect from '@components/TermsAndConditionSelect';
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
};

const DirectPurchaseOrderScreen: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();

    const t = useSelector(currentScreenLangData('purchase'));
    const tEnq = useSelector(currentScreenLangData('purchase_enquiry'));
    const c = useSelector(currentScreenLangData('common'));

    const vendorList = useSelector(vendors_list) || [];
    const storesGrouped = useSelector(selectStoresGrouped) || [];
    const states = useSelector(selectStates) || [];
    const vendorInfo = useSelector(vendors_info_list_pagi);
    const storeLocation = useSelector(selectStoreLocation);
    const selectedTheme = useSelector(userTheme);
    const companiesData = useSelector(user_company) || [];

    const findStore = (storeId: string | null) => {
        if (!storeId) return null;
        for (const company of storesGrouped) {
            const store = company.items?.find((item: any) => item.store_id === storeId);
            if (store) return store;
        }
        return null;
    };
    const { hasPermission } = usePermission();
    const [partyAmountData, setPartyAmountData] = useState<any>({});
    const [paymentHistory, setPaymentHistory] = useState<any[]>([]);
    const [sameAsBilling, setSameAsBilling] = useState(false);
    const [originalShipping, setOriginalShipping] = useState(initialAddress);
    const [isTermsDisabled, setIsTermsDisabled] = useState(false);
    const [addItemVisible, setAddItemVisible] = useState(false);
    const [payments, setPayments] = useState<any[]>([]);
    const [totalPaid, setTotalPaid] = useState(0);
    const [paymentBalance, setPaymentBalance] = useState(0);
    const [paymentResetTrigger, setPaymentResetTrigger] = useState(0);
    const [userHasToggledRefund, setUserHasToggledRefund] = useState(false);
    const [chargesModalVisible, setChargesModalVisible] = useState(false);
    const [unassignedSettleVisible, setUnassignedSettleVisible] = useState(false);
    const [unassignedSettleItems, setUnassignedSettleItems] = useState<any[]>([]);
    const [scannerVisible, setScannerVisible] = useState(false);
    const [scannerRowIndex, setScannerRowIndex] = useState<number | null>(null);

    const partySummaryType = 'GRN';

    const [vendorAddressList, setVendorAddressList] = useState<any[]>([]);
    const [selectedVendorAddressId, setSelectedVendorAddressId] = useState<string | null>(null);

    const stateOptions = useMemo(() => states.map((s: any) => ({ label: s.label, value: s.value })), [states]);
    const vendorOptions = useMemo(() => vendorList.map((v: any) => ({ label: v.vendor_name, value: v.vendor_id })), [vendorList]);
    const vendorAddressOptions = useMemo(() => {
        return vendorAddressList.map((addr: any) => {
            const parts = [addr.street, addr.street_line2, addr.city, addr.state, addr.pincode].filter(Boolean);
            const fullAddress = parts.join(', ');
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

    const executeDirectPoSubmit = async (settledChoices: any[] = []) => {
        dispatch(setGlobalLoading(true));
        const values = formik.values;
        const payload = {
            po_date: values.po_date,
            store_id: values.store_id,
            vendor_id: values.vendor_id,
            vendor_location_id: values.vendor_location_id || selectedVendorAddressId || null,
            vendor_address: {
                line1: values.vendor_address.line1 || (values.vendor_address as any).street || "",
                line2: values.vendor_address.line2 || (values.vendor_address as any).street_line2 || "",
                city: values.vendor_address.city || "",
                state: values.vendor_address.state || "",
                zipcode: values.vendor_address.zipcode || (values.vendor_address as any).pincode || "",
                phone_no: values.vendor_address.phone_no || ""
            },
            shipping_address: values.shipping_address,
            terms_id: termsId,
        };

        let itemsPayload = itemPayloadGanerate(items).map((item: any, idx: number) => ({
            ...item,
            serial_codes: Array.isArray(items[idx]?.serial_codes)
                ? items[idx].serial_codes.map((sc: any) => (sc && typeof sc === 'object' ? sc.code : sc))
                : [],
        }));
        if (settledChoices && settledChoices.length > 0) {
            itemsPayload = itemsPayload.map((item: any) => {
                const match = settledChoices.find((s: any) => s.variant_id === item.variant_id);
                return {
                    ...item,
                    is_settle: match !== undefined ? Boolean(match.is_settle) : true
                };
            });
        }

        const summaryPayload = summaryPayloadGanerate(poSummary);

        const data = {
            ...payload,
            ...summaryPayload,
            items: itemsPayload,
            is_refund: values.is_refund,
            payments: payments.filter(p => p.amount > 0).map(p => ({
                ...p,
                payment_reference_date: p.payment_reference_date ? moment(p.payment_reference_date).format("YYYY-MM-DD") : null
            })),
        };

        try {
            const res: any = await dispatch(directPoAction(data));
            if (directPoAction.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Direct Purchase Order Created' });
                router.push({ pathname: ROUTES.MAIN.PURCHASE } as any);
            } else {
                const errorMessage = typeof res?.payload === 'string' ? res?.payload : res?.payload?.message || 'Operation failed';
                Toast.show({ type: 'error', text1: errorMessage });
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const formik = useFormik({
        initialValues: {
            po_date: moment().format('YYYY-MM-DD'),
            vendor_id: null as string | null,
            vendor_location_id: null as string | null,
            store_id: null as string | null,
            vendor_address: { ...vendorInitialAddress },
            billing_address: { ...initialAddress } as any,
            shipping_address: { ...initialAddress },
            is_refund: false,
        },
        validationSchema: Yup.object().shape({
            po_date: pastOrTodayDateValidation,
            vendor_id: Yup.string().nullable().required('Required'),
            store_id: Yup.string().nullable().required('Required'),
            shipping_address: Yup.object().shape({
                street: Yup.string().required('Required'),
                city: Yup.string().required('Required'),
                state: Yup.string().required('Required'),
                pincode: Yup.string().required('Required'),
            }),
        }),
        enableReinitialize: true,
        onSubmit: async (values) => {
            if (hasValidationError || items.length === 0 || items.some(it => (it.quantity || 0) <= 0 || (it.price || 0) <= 0)) {
                Toast.show({ type: 'error', text1: 'Please fix validation errors and add items' });
                return;
            }

            const checkItems = items
                .map(i => ({
                    store_id: values.store_id,
                    vendor_id: values.vendor_id,
                    variant_id: i.variant_id,
                    purchase_price: Number(i.nlc_price || i.unit_price || i.price || 0)
                }))
                .filter(i => i.variant_id);

            if (checkItems.length > 0) {
                dispatch(setGlobalLoading(true));
                try {
                    const checkRes: any = await dispatch(CheckUnassignedStockPO({ items: checkItems }));
                    if (CheckUnassignedStockPO.fulfilled.match(checkRes)) {
                        const unassignedData = checkRes.payload?.data || checkRes.payload || [];
                        if (Array.isArray(unassignedData) && unassignedData.length > 0) {
                            setUnassignedSettleItems(unassignedData);
                            setUnassignedSettleVisible(true);
                            return;
                        }
                    }
                } catch (error) {
                    console.error("Check unassigned stock error:", error);
                } finally {
                    dispatch(setGlobalLoading(false));
                }
            }

            await executeDirectPoSubmit();
        },
    });

    const isSameState = useMemo(() => {
        return (formik.values.vendor_address.state && formik.values.billing_address.state)
            ? formik.values.vendor_address.state === formik.values.billing_address.state
            : true;
    }, [formik.values.vendor_address.state, formik.values.billing_address.state]);

    const resolvedFyName = useMemo(() => {
        const currentStoreId = formik.values.store_id;
        if (!currentStoreId) return "-";

        const selectedStoreObj = findStore(currentStoreId);
        const selectedCompany = companiesData?.find((comp: any) => comp.company_id === selectedStoreObj?.company_id);
        return selectedCompany?.fy_name || "-";
    }, [formik.values.store_id, companiesData, storesGrouped]);

    const { items, setItems, poSummary, setPoSummary, calculatePO, handleItemChange, handleItemDelete, setDataInItems, itemPayloadGanerate, summaryPayloadGanerate, hasValidationError, fieldValidationErrors, setFieldValidationErrors,
        termsId, setTermsId, onChargesChange
    } = usePo({ isSameState });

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
            dispatch(fetchTermsConditionByType('PO')),
        ];
        Promise.all(promises).finally(() => dispatch(setGlobalLoading(false)));
    }, [dispatch]);

    useEffect(() => {
        if (storeLocation) {
            formik.setFieldValue("billing_address", storeLocation.billing_address);
            formik.setFieldValue("shipping_address", storeLocation.shipping_address);
        }
    }, [storeLocation]);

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
            setTermsId(null);
            setIsTermsDisabled(false);
            return;
        }

        const resInfoList = await dispatch(GetvendorInfoList(vendor_id as any) as any);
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
                });
            } else {
                setSelectedVendorAddressId(null);
                formik.setFieldValue('vendor_location_id', null);
                formik.setFieldValue('vendor_address', { ...vendorInitialAddress });
            }
        }

        const resTerms = await dispatch(getTermsByVendorId(Number(vendor_id)) as any);
        if (getTermsByVendorId.fulfilled.match(resTerms) && resTerms.payload?.data?.terms_id) {
            setTermsId(resTerms.payload.data.terms_id);
            setIsTermsDisabled(true);
        } else {
            setTermsId(null);
            setIsTermsDisabled(false);
        }

        fetchSummary(vendor_id, formik.values.store_id);
    };

    const handleStoreChange = async (store_id: string | null) => {
        formik.setFieldValue('store_id', store_id);
        setItems([]);
        if (!store_id) {
            formik.setFieldValue('billing_address', { ...initialAddress, store_name: '' });
            formik.setFieldValue('shipping_address', { ...initialAddress });
            return;
        }

        dispatch(fetchStoreLocationsByStoreId({ id: store_id }));
        fetchSummary(formik.values.vendor_id, store_id);
    };

    const fetchSummary = async (v_id: string | null, s_id: string | null) => {
        if (!v_id) return;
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

    useEffect(() => {
        if (sameAsBilling) {
            setOriginalShipping(formik.values.shipping_address);
            formik.setFieldValue('shipping_address', {
                ...formik.values.billing_address,
                phone_no: formik.values.shipping_address.phone_no // Keep shipping phone if it was different? Usually same as billing too.
            });
        } else {
            formik.setFieldValue('shipping_address', { ...originalShipping });
        }
    }, [sameAsBilling]);

    // If billing address changes while sameAsBilling is checked, update shipping too
    useEffect(() => {
        if (sameAsBilling) {
            formik.setFieldValue('shipping_address', {
                ...formik.values.billing_address,
                phone_no: formik.values.shipping_address.phone_no
            });
        }
    }, [formik.values.billing_address, sameAsBilling]);

    const handleAddItems = (newItems: any[]) => {
        setDataInItems(newItems);
    };

    const handlePaymentChange = (p: any[], total: number, bal: number) => {
        setPayments(p);
        setTotalPaid(total);
        setPaymentBalance(bal);
    };

    if (!hasPermission(permissionModule.DIRECT_PURCHASE, permissionActions.ADD)) {
        return (
            <PageContainer title={t.direct_purchase || 'Direct PO'}>
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
                    <MaterialCommunityIcons name="shield-lock-outline" size={80} color={theme.colors.error} />
                    <Text style={{ fontSize: 20, fontWeight: 'bold', marginTop: 20, color: theme.colors.onSurface }}>
                        Permission Denied
                    </Text>
                    <Text style={{ textAlign: 'center', marginTop: 10, color: '#64748B' }}>
                        You do not have permission to access this screen.
                    </Text>
                </View>
            </PageContainer>
        );
    }

    const isSubmitDisabled = hasValidationError || items.length === 0 || items.some(it => (it.quantity || 0) <= 0 || (it.price || 0) <= 0);

    return (
        <PageContainer
            title={t.direct_purchase || 'Direct PO'}
            onSubmit={formik.handleSubmit}
            isSubmitLoading={formik.isSubmitting}
            submitDisabled={isSubmitDisabled}
        >
            <ScrollView style={styles.formScroll} contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled">
                {/* Header Info */}
                <View style={localStyles.card}>
                    <SimpliDateTimePicker
                        label={t.po_date || 'PO Date'}
                        required
                        placeholder={t.select_po_date || 'Select PO Date'}
                        value={formik.values.po_date}
                        onChange={(val) => formik.setFieldValue('po_date', val)}
                        maximumDate={new Date()}
                        dense={true}
                        containerStyle={{ marginVertical: 2, marginBottom: 4 }}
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
                        showClear
                        containerStyle={{ marginVertical: 2 }}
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
                        showClear
                        containerStyle={{ marginVertical: 2 }}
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
                                style={{ height: 38, backgroundColor: '#f1f5f9', color: '#64748b' }}
                                outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                disabled={true}
                            />
                        </View>
                    )}
                </View>

                {/* Vendor Details Collapsible */}
                {formik.values.vendor_id ? (
                    <List.Accordion
                        title={t.vendor_details || 'Vendor Details'}
                        style={localStyles.accordionHeader}
                        titleStyle={localStyles.accordionTitle}
                        left={props => <MaterialCommunityIcons {...props} name="account-tie" size={20} color={theme.colors.primary} />}
                    >
                        <View style={localStyles.collapsibleContent}>
                            <Surface style={localStyles.nestedCard} elevation={1}>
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
                                        dense
                                        style={localStyles.input}
                                        outlineStyle={{ borderRadius: 10 }}
                                    />
                                    <TextInput
                                        label={t.line2 || 'Address Line 2'}
                                        value={formik.values.vendor_address.line2}
                                        onChangeText={(val) => formik.setFieldValue('vendor_address.line2', val)}
                                        mode="outlined"
                                        dense
                                        style={localStyles.input}
                                        outlineStyle={{ borderRadius: 10 }}
                                    />
                                    <View style={styles.addressGrid}>
                                        <View style={styles.addressGridCol}>
                                            <TextInput
                                                label={t.city || 'City'}
                                                value={formik.values.vendor_address.city}
                                                onChangeText={(val) => formik.setFieldValue('vendor_address.city', val)}
                                                mode="outlined"
                                                dense
                                                style={localStyles.input}
                                                outlineStyle={{ borderRadius: 10 }}
                                            />
                                        </View>
                                        <View style={styles.addressGridCol}>
                                            <TextInput
                                                label={t.pincode || 'Pincode'}
                                                value={formik.values.vendor_address.zipcode}
                                                onChangeText={(val) => formik.setFieldValue('vendor_address.zipcode', val.replace(/[^0-9]/g, '').slice(0, 6))}
                                                keyboardType="numeric"
                                                maxLength={6}
                                                mode="outlined"
                                                dense
                                                style={localStyles.input}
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
                                        dense
                                        style={localStyles.input}
                                        outlineStyle={{ borderRadius: 10 }}
                                    />
                                </View>

                                <View style={{ marginTop: 16 }}>
                                    <PartyOutstandingSummaryUI
                                        type={partySummaryType}
                                        data={partyAmountData}
                                        party_details={false}
                                        paymentHistory={paymentHistory}
                                        label={t.vendor_summary || 'Vendor Summary'}
                                        dense={true}
                                    />
                                </View>
                            </Surface>
                        </View>
                    </List.Accordion>
                ) : null}

                {/* Addresses Collapsible */}
                <List.Accordion
                    title={t.address_details || 'Address Details'}
                    style={localStyles.accordionHeader}
                    titleStyle={localStyles.accordionTitle}
                    left={props => <MaterialCommunityIcons {...props} name="map-marker-radius" size={20} color={theme.colors.primary} />}
                >
                    <View style={localStyles.collapsibleContent}>
                        {/* Billing Address */}
                        <Surface style={localStyles.nestedCard} elevation={1}>
                            <Text style={styles.sectionTitle}>{t.billing_address || 'Billing Address'}</Text>
                            <TextInput
                                label={t.street || 'Street'}
                                value={formik.values.billing_address.street}
                                mode="outlined"
                                disabled={true}
                                dense
                                style={localStyles.input}
                                outlineStyle={{ borderRadius: 10 }}
                            />
                            <TextInput
                                label={t.street_line2 || 'Street Line 2'}
                                value={formik.values.billing_address.street_line2}
                                mode="outlined"
                                disabled={true}
                                dense
                                style={localStyles.input}
                                outlineStyle={{ borderRadius: 10 }}
                            />
                            <View style={styles.addressGrid}>
                                <View style={styles.addressGridCol}>
                                    <TextInput
                                        label={t.city || 'City'}
                                        value={formik.values.billing_address.city}
                                        mode="outlined"
                                        disabled={true}
                                        dense
                                        style={localStyles.input}
                                        outlineStyle={{ borderRadius: 10 }}
                                    />
                                </View>
                                <View style={styles.addressGridCol}>
                                    <TextInput
                                        label={t.pincode || 'Pincode'}
                                        value={formik.values.billing_address.pincode}
                                        mode="outlined"
                                        disabled={true}
                                        dense
                                        style={localStyles.input}
                                        outlineStyle={{ borderRadius: 10 }}
                                    />
                                </View>
                            </View>
                            <View style={{ marginBottom: 8 }}>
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
                                label={t.phone_no || 'Phone No'}
                                value={formik.values.billing_address.phone_no}
                                mode="outlined"
                                disabled={true}
                                dense
                                style={localStyles.input}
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
                                        style={{ marginLeft: 8 }}
                                    />
                                    <Text style={{ marginTop: 4, fontWeight: '600', }}>{t.same_ad || 'Same as billing address'}</Text>
                                </TouchableOpacity>
                            </View>
                        </Surface>

                        {/* Shipping Address */}
                        <Surface style={localStyles.nestedCard} elevation={1}>
                            <Text style={styles.sectionTitle}>{t.shipping_address || 'Shipping Address'}</Text>
                            <TextInput
                                label={t.street || 'Street'}
                                value={formik.values.shipping_address.street}
                                onChangeText={val => formik.setFieldValue('shipping_address.street', val)}
                                mode="outlined"
                                dense
                                style={localStyles.input}
                                outlineStyle={{ borderRadius: 10 }}
                                error={formik.touched.shipping_address?.street && !!formik.errors.shipping_address?.street}
                            />
                            <TextInput
                                label={t.street_line2 || 'Street Line 2'}
                                value={formik.values.shipping_address.street_line2}
                                onChangeText={val => formik.setFieldValue('shipping_address.street_line2', val)}
                                mode="outlined"
                                dense
                                style={localStyles.input}
                                outlineStyle={{ borderRadius: 10 }}
                            />
                            <View style={styles.addressGrid}>
                                <View style={styles.addressGridCol}>
                                    <TextInput
                                        label={t.city || 'City'}
                                        value={formik.values.shipping_address.city}
                                        onChangeText={val => formik.setFieldValue('shipping_address.city', val)}
                                        mode="outlined"
                                        dense
                                        style={localStyles.input}
                                        outlineStyle={{ borderRadius: 10 }}
                                        error={formik.touched.shipping_address?.city && !!formik.errors.shipping_address?.city}
                                    />
                                </View>
                                <View style={styles.addressGridCol}>
                                    <TextInput
                                        label={t.pincode || 'Pincode'}
                                        value={formik.values.shipping_address.pincode}
                                        onChangeText={val => formik.setFieldValue('shipping_address.pincode', val)}
                                        mode="outlined"
                                        dense
                                        style={localStyles.input}
                                        outlineStyle={{ borderRadius: 10 }}
                                        keyboardType="numeric"
                                        maxLength={6}
                                        error={formik.touched.shipping_address?.pincode && !!formik.errors.shipping_address?.pincode}
                                    />
                                </View>
                            </View>
                            <View style={{ marginBottom: 8 }}>
                                <Text style={styles.label}>{t.state || 'State'}</Text>
                                <CustomDropdown
                                    options={stateOptions}
                                    value={formik.values.shipping_address.state}
                                    onSelect={val => formik.setFieldValue('shipping_address.state', val)}
                                    placeholder={t.select_state}
                                    searchable
                                    containerStyle={{ marginVertical: 0 }}
                                    style={{ height: 38 }}
                                    error={formik.touched.shipping_address?.state && formik.errors.shipping_address?.state ? String(formik.errors.shipping_address.state) : undefined}
                                />
                            </View>
                            <TextInput
                                label={t.phone_no || 'Phone No'}
                                value={formik.values.shipping_address.phone_no}
                                onChangeText={val => formik.setFieldValue('shipping_address.phone_no', val)}
                                mode="outlined"
                                dense
                                style={localStyles.input}
                                outlineStyle={{ borderRadius: 10 }}
                                keyboardType="phone-pad"
                                maxLength={10}
                            />
                        </Surface>
                    </View>
                </List.Accordion>

                {/* Items Section */}
                <View style={{ backgroundColor: theme.colors.background, borderColor: theme.colors.outline, gap: 8, borderRadius: 12, borderWidth: 1, paddingVertical: 4 }}>
                    <View style={{ paddingVertical: 4, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>{t.items || 'Items'}</Text>
                        {formik.values.store_id && <TouchableOpacity style={[styles.addBtn, { backgroundColor: selectedTheme.primary, height: 28, paddingVertical: 0, paddingHorizontal: 8 }]} onPress={() => setAddItemVisible(true)}>
                            <MaterialCommunityIcons name="plus" size={18} color="#fff" />
                        </TouchableOpacity>}
                    </View>

                    {items.length > 0 ? (
                        items.map((item, index) => (
                            <PurchaseOrderItemCard
                                key={`${item.variant_id}-${index}`}
                                item={item}
                                mode="edit"
                                isSameState={isSameState}
                                isDirectPo={true}
                                scannedCodeCount={Array.isArray(item?.serial_codes) ? item.serial_codes.length : 0}
                                onScanPress={() => {
                                    setScannerRowIndex(index);
                                    setScannerVisible(true);
                                }}
                                onItemChange={(rowData: any, field: string, val: any) => handleItemChange(rowData, field, val)}
                                onDelete={() => handleItemDelete(item.variant_id)}
                                errors={fieldValidationErrors}
                            />
                        ))
                    ) : (
                        <View style={styles.emptyContainer}>
                            <MaterialCommunityIcons name="package-variant" size={48} color="#CBD5E1" />
                            <Text style={styles.emptyText}>{t.no_items_added || 'No items added'}</Text>
                        </View>
                    )}
                </View>

                {/* Summary Section */}
                <View style={styles.compactSummaryCard}>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: theme.colors.secondary, marginBottom: 6 }}>{t.payment_summary || 'Payment Summary'}</Text>
                    <View style={styles.compactSummaryRow}>
                        <Text style={styles.summaryLabel}>{t.total || 'Total'}</Text>
                        <Text style={styles.summaryValue}>{Utils.RupeesDisplay(poSummary.total)}</Text>
                    </View>
                    <View style={styles.compactSummaryRow}>
                        <Text style={styles.summaryLabel}>{t.discount || 'Discount'}</Text>
                        <Text style={[styles.summaryValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(poSummary.total_discount_amt)}</Text>
                    </View>
                    <View style={styles.compactSummaryRow}>
                        <Text style={styles.summaryLabel}>{t.taxable_amt || 'Taxable Amount'}</Text>
                        <Text style={styles.summaryValue}>{Utils.RupeesDisplay(poSummary.total_taxable_amt)}</Text>
                    </View>
                    {isSameState ? (
                        <>
                            <View style={styles.compactSummaryRow}>
                                <Text style={styles.summaryLabel}>{t.cgst || 'CGST'}</Text>
                                <Text style={styles.summaryValue}>{Utils.RupeesDisplay(poSummary.cgst)}</Text>
                            </View>
                            <View style={styles.compactSummaryRow}>
                                <Text style={styles.summaryLabel}>{t.sgst || 'SGST'}</Text>
                                <Text style={styles.summaryValue}>{Utils.RupeesDisplay(poSummary.sgst)}</Text>
                            </View>
                        </>
                    ) : (
                        <View style={styles.compactSummaryRow}>
                            <Text style={styles.summaryLabel}>{t.igst || 'IGST'}</Text>
                            <Text style={styles.summaryValue}>{Utils.RupeesDisplay(poSummary.igst)}</Text>
                        </View>
                    )}
                    {/* Additional Charges Row */}
                    <View style={[styles.compactSummaryRow, { alignItems: 'center', marginVertical: 2 }]}>
                        <View>
                            <Text style={styles.summaryLabel}>{t.additional_charges || 'Additional Charges'}</Text>
                            {Number(poSummary?.total_amount || 0) > 0 && (
                                <Text style={{ fontSize: 10, color: theme.colors.secondary }}>
                                    Charges: {Utils.RupeesDisplay(poSummary?.total_charge)} + GST: {Utils.RupeesDisplay(poSummary?.total_charge_gst)}
                                </Text>
                            )}
                        </View>
                        <TouchableOpacity
                            onPress={() => setChargesModalVisible(true)}
                            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 2, paddingHorizontal: 6, backgroundColor: `${selectedTheme.primary}15`, borderRadius: 6 }}
                        >
                            <MaterialCommunityIcons name="plus-circle-outline" size={14} color={selectedTheme.primary} />
                            <Text style={{ fontSize: 12, fontWeight: '600', color: selectedTheme.primary }}>
                                {Number(poSummary?.total_amount || 0) > 0 ? Utils.RupeesDisplay(poSummary?.total_amount) : (t.add_charges || '+ Add')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                    <Divider style={{ marginVertical: 4 }} />
                    <View style={styles.compactSummaryRow}>
                        <Text style={styles.netTotalLabel}>{t.net_total || 'Net Total'}</Text>
                        <Text style={styles.netTotalValue}>{Utils.RupeesDisplay(poSummary.netTotal)}</Text>
                    </View>
                </View>

                {/* Payment Section */}
                {formik.values.vendor_id && (
                    <CommonPaymentHandling
                        type="PO"
                        party_id={formik.values.vendor_id}
                        company_id={partyAmountData?.company_id}
                        totalNetPayable={poSummary.netTotal}
                        onPaymentChange={handlePaymentChange}
                        resetTrigger={paymentResetTrigger}
                        is_refund={formik.values.is_refund}
                        setIs_refund={val => formik.setFieldValue('is_refund', val)}
                        initialPayments={payments}
                        userHasToggled={userHasToggledRefund}
                        setUserHasToggled={setUserHasToggledRefund}
                    />
                )}

                {/* Terms and Conditions */}
                <TermsAndConditionSelect
                    termsId={termsId}
                    setTermsId={setTermsId}
                />
            </ScrollView>

            <AddPoItemModal
                visible={addItemVisible}
                onClose={() => setAddItemVisible(false)}
                onSubmit={handleAddItems}
                store_id={formik.values.store_id}
                title={tEnq.add_item || 'Add Items'}
            />

            <AdditionalChargesModal
                visible={chargesModalVisible}
                onHide={() => setChargesModalVisible(false)}
                value={poSummary.charges}
                onChange={onChargesChange}
                module="PO"
                cartItems={items}
            />

            <SettleStockDialog
                visible={unassignedSettleVisible}
                items={unassignedSettleItems}
                onConfirm={(settled) => {
                    setUnassignedSettleVisible(false);
                    executeDirectPoSubmit(settled);
                }}
                onCancel={() => setUnassignedSettleVisible(false)}
            />

            {scannerVisible && scannerRowIndex !== null && items[scannerRowIndex] && (
                <SerialCodeScannerModal
                    visible={scannerVisible}
                    onHide={() => {
                        setScannerVisible(false);
                        setScannerRowIndex(null);
                    }}
                    productName={items[scannerRowIndex]?.product_variant_name || ''}
                    qty={Number(items[scannerRowIndex]?.quantity || 0)}
                    grnItemId={null}
                    storeId={formik.values.store_id || null}
                    initialCodes={items[scannerRowIndex]?.serial_codes || []}
                    apiMode={false}
                    canEdit={true}
                    onSaveLocal={({ codes }) => {
                        setItems((prev) =>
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
    card: {
        backgroundColor: theme.colors.background,
        borderRadius: 12,
        padding: 10,
        borderWidth: 1,
        borderColor: theme.colors.outline,
        gap: 6,
    },
    accordionHeader: {
        backgroundColor: theme.colors.background,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: theme.colors.outline,
        paddingVertical: 0,
        paddingHorizontal: 8,
        minHeight: 32,
        justifyContent: 'center',
        marginBottom: 8,
    },
    accordionTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: theme.colors.onSurface,
    },
    collapsibleContent: {
        backgroundColor: 'transparent',
        padding: 0,
        marginLeft: -40,
        marginRight: 0,
        alignSelf: 'stretch',
    },
    nestedCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        padding: 10,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        marginBottom: 6,
        alignSelf: 'stretch',
    },
    input: {
        backgroundColor: 'white',
        height: 38,
        marginBottom: 8,
    }
});

export default DirectPurchaseOrderScreen;
