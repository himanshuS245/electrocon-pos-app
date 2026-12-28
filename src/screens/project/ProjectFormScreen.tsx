import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    View,
    StyleSheet,
    TouchableOpacity,
    TextInput as RNTextInput,
    ActivityIndicator,
    Alert,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Surface } from 'react-native-paper';
import moment from 'moment';
import Toast from 'react-native-toast-message';

import PageContainer from '@components/PageContainer';
import PermissionGuard from '@components/PermissionGuard';
import CustomDropdown from '@components/CustomDropdown';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import CommonCustomerSearch from '@components/CommonCustomerSearch';
import InputNumber from '@components/InputNumber';
import BottomModal from '@components/BottomModal';
import { AppText as Text } from '@components/AppText';
import { ROUTES } from '@constants/route-constants';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { hasPermission } from '@/src/helpers/permission-helper';
import { useGSTINVerifier } from '@/src/hooks/useGSTINVerifier';
import AddSoItemModal from '../salesOrder/components/AddSoItemModal';
import { fetchStates, selectStates } from '../customer/customerSlice';
import {
    AppDispatch,
    currentScreenLangData,
    fetchAllStores,
    getVariantAllowUOM,
    selectStoresGrouped,
    userTheme,
} from '@store';
import {
    fetchCustomerNameSearch,
    fetchCustomerNumberSearch,
    fetchItemDataBySKU,
} from '../salesOrder/salesOrderSlice';
import {
    approveProject,
    createProject,
    deleteProject,
    getCustomerAddressesByCustomer,
    getProjectActivityList,
    getProjectById,
    rejectProject,
    updateProject,
} from '@/src/services/projectService';
import { Utils } from '@services';

interface ProjectFormScreenProps {
    isNew?: boolean;
}

interface AddressObj {
    street: string;
    street_line2: string;
    city: string;
    pincode: string;
    state: string;
}

const EMPTY_ADDRESS: AddressObj = {
    street: '',
    street_line2: '',
    city: '',
    pincode: '',
    state: '',
};

const formatAddressLabel = (addr: any) => {
    if (!addr) return '';
    return [addr.street, addr.street_line2, addr.city, addr.state, addr.pincode]
        .filter(Boolean)
        .join(', ');
};

const formatStoreAddr = (data: any) => {
    if (!data) return '';
    const sp = data.store_state ? (data.store_zipcode ? `${data.store_state}-${data.store_zipcode}` : data.store_state) : data.store_zipcode;
    return [data.store_line1, data.store_line2, data.store_city, sp].filter(Boolean).join(', ');
};

const getActivityBadge = (type: string) => {
    switch (type) {
        case 'Approved': return { bg: '#EBFAEE', text: '#0A803D' };
        case 'Rejected':
        case 'Deleted': return { bg: '#FFCDD2', text: '#C62828' };
        case 'Item_Deleted': return { bg: '#FFF4E8', text: '#945900' };
        default: return { bg: '#F0F1FA', text: '#3B3E5C' };
    }
};

const SEVERITY_COLORS: Record<number, { bg: string; text: string }> = {
    1: { bg: '#F0F1FA', text: '#66687A' },
    2: { bg: '#E8EAFE', text: '#1630D6' },
    3: { bg: '#FFF4E8', text: '#945900' },
    4: { bg: '#EBFAEE', text: '#0A803D' },
    7: { bg: '#F0F1FA', text: '#3B3E5C' },
    8: { bg: '#FFCDD2', text: '#C62828' },
};

const ProjectFormScreen: React.FC<ProjectFormScreenProps> = ({ isNew = false }) => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const params = useLocalSearchParams();
    const id = params.id ? String(params.id) : null;
    const initialMode = isNew ? 'new' : (params.mode === 'edit' ? 'edit' : 'view');

    const [mode, setMode] = useState<'new' | 'edit' | 'view'>(initialMode);
    const isReadOnly = mode === 'view';

    const t = useSelector(currentScreenLangData('projects'));
    const tSo = useSelector(currentScreenLangData('sale_order'));
    const c = useSelector(currentScreenLangData('common'));
    const selectedTheme = useSelector(userTheme);
    const stores = useSelector(selectStoresGrouped);
    const states = useSelector(selectStates) || [];

    const stateOptions = useMemo(
        () => states.map((s: any) => ({ label: s.label, value: s.value })),
        [states]
    );

    const {
        gstinValidating,
        gstinVerified,
        verifyGSTIN,
        setGstinVerified,
        setGstinChecked,
    } = useGSTINVerifier();

    const [projectData, setProjectData] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const [storeId, setStoreId] = useState<string | null>(null);
    const [projectDate, setProjectDate] = useState<string>(moment().format('YYYY-MM-DD'));
    const [deliveryDate, setDeliveryDate] = useState<string>('');
    const [customerId, setCustomerId] = useState<string | null>(null);
    const [customerName, setCustomerName] = useState('');
    const [phoneNo, setPhoneNo] = useState('');
    const [gstin, setGstin] = useState('');
    const [remarks, setRemarks] = useState('');

    // Collapsible Address Accordion (Billing + Shipping, same as Direct SO)
    const [addressExpanded, setAddressExpanded] = useState(false);
    const [addresses, setAddresses] = useState<any[]>([]);
    const [billingAddressId, setBillingAddressId] = useState<string | null>(null);
    const [shippingAddressId, setShippingAddressId] = useState<string | null>(null);
    const [billingAddress, setBillingAddress] = useState<AddressObj>({ ...EMPTY_ADDRESS });
    const [shippingAddress, setShippingAddress] = useState<AddressObj>({ ...EMPTY_ADDRESS });
    const [sameAsBilling, setSameAsBilling] = useState(false);

    const [items, setItems] = useState<any[]>([]);
    const [itemPopUpFlag, setItemPopUpFlag] = useState(false);

    // Add item search
    const [skuInput, setSkuInput] = useState('');
    const [skuOptions, setSkuOptions] = useState<any[]>([]);
    const [showSkuResults, setShowSkuResults] = useState(false);
    const [searchingSku, setSearchingSku] = useState(false);

    // Activity modal
    const [activityVisible, setActivityVisible] = useState(false);
    const [activityRows, setActivityRows] = useState<any[]>([]);
    const [activityLoading, setActivityLoading] = useState(false);

    useEffect(() => {
        dispatch(fetchAllStores());
        dispatch(fetchStates());
    }, [dispatch]);

    const storeOptions = useMemo(() => {
        const flat: { label: string; value: string }[] = [];
        (stores || []).forEach((group: any) => {
            (group.items || []).forEach((item: any) => {
                flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
            });
        });
        return flat;
    }, [stores]);

    // Auto-select first store on create
    useEffect(() => {
        if (!isNew || storeId) return;
        const firstId = stores?.[0]?.items?.[0]?.store_id;
        if (firstId) setStoreId(firstId);
    }, [isNew, stores, storeId]);

    // Sync Shipping when Same as Billing is checked
    useEffect(() => {
        if (sameAsBilling) {
            setShippingAddress({ ...billingAddress });
            setShippingAddressId(billingAddressId);
        }
    }, [sameAsBilling, billingAddress, billingAddressId]);

    const fetchAllowUOM = useCallback(
        async (variantId: string) => {
            try {
                const res = await dispatch(getVariantAllowUOM(variantId));
                if (getVariantAllowUOM.fulfilled.match(res)) {
                    const data = res.payload?.data || [];
                    return data.map((u: any) => ({
                        uom_id: u.uom_id,
                        uom_code: u.uom_code,
                        is_decimal_allow: u.is_decimal_allow,
                    }));
                }
            } catch {
                // ignore
            }
            return [];
        },
        [dispatch]
    );

    const loadAddresses = useCallback(async (custId: string | null) => {
        if (!custId) {
            setAddresses([]);
            return [];
        }
        try {
            const res = await getCustomerAddressesByCustomer(custId);
            const raw = res?.data;
            const list = Array.isArray(raw)
                ? raw
                : Array.isArray(raw?.addresses)
                    ? raw.addresses
                    : Array.isArray(raw?.data)
                        ? raw.data
                        : [];
            setAddresses(list);
            return list;
        } catch {
            setAddresses([]);
            return [];
        }
    }, []);

    const loadProject = useCallback(async () => {
        if (!id || isNew) return;
        setLoading(true);
        try {
            const res = await getProjectById(id);
            const data = res?.data;
            if (!data) {
                Toast.show({ type: 'error', text1: t.not_found || 'Project not found.' });
                router.back();
                return;
            }
            setProjectData(data);
            setStoreId(data.store_id || null);
            setProjectDate(data.project_date ? moment(data.project_date).format('YYYY-MM-DD') : moment().format('YYYY-MM-DD'));
            setDeliveryDate(data.delivery_date ? moment(data.delivery_date).format('YYYY-MM-DD') : '');
            setCustomerId(data.customer_id || null);
            setCustomerName(data.customer_name || '');
            setPhoneNo(data.phone_no || '');
            setGstin(data.gstin || '');
            setBillingAddressId(data.customer_address_id || null);
            setShippingAddressId(data.shipping_address_id || null);
            setBillingAddress({
                street: data.street || '',
                street_line2: data.street_line2 || '',
                city: data.city || '',
                pincode: data.pincode || '',
                state: data.state || '',
            });
            setShippingAddress({
                street: data.shipping_street || '',
                street_line2: data.shipping_street_line2 || '',
                city: data.shipping_city || '',
                pincode: data.shipping_pincode || '',
                state: data.shipping_state || '',
            });
            setSameAsBilling(false);
            setRemarks(data.remarks || '');
            if (data.gstin) {
                setGstinVerified(true);
                setGstinChecked(true);
            }
            if (data.customer_id) loadAddresses(data.customer_id);
            const loadedItems = await Promise.all(
                (Array.isArray(data.items) ? data.items : []).map(async (it: any) => {
                    const allowUoms = await fetchAllowUOM(it.variant_id);
                    return {
                        project_item_id: it.project_item_id || null,
                        variant_id: it.variant_id,
                        product_variant_name: it.product_variant_name || it.product_name || '-',
                        hsn_code: it.hsn_code || '',
                        uom_id: it.uom_id,
                        uom_code: it.uom_code || '',
                        is_decimal_allow: it.is_decimal_allow,
                        qty: Number(it.qty || 0),
                        allowUoms:
                            allowUoms.length > 0
                                ? allowUoms
                                : it.uom_id
                                    ? [{ uom_id: it.uom_id, uom_code: it.uom_code, is_decimal_allow: it.is_decimal_allow }]
                                    : [],
                    };
                })
            );
            setItems(loadedItems);
        } catch (err: any) {
            Toast.show({ type: 'error', text1: err?.response?.data?.message || err?.message || 'Failed to load project.' });
        } finally {
            setLoading(false);
        }
    }, [id, isNew, fetchAllowUOM, loadAddresses, router, t]);

    useEffect(() => {
        if (!isNew && id) loadProject();
    }, [id, isNew, loadProject]);

    const handleGSTChange = (val: string) => {
        const up = (val || '').toUpperCase();
        setGstin(up);
        if (up) {
            verifyGSTIN(up);
        } else {
            setGstinVerified(false);
            setGstinChecked(false);
        }
    };

    const handleSelectBillingAddress = (addrId: string | null) => {
        const found = addresses.find((a) => a.customer_address_id === addrId);
        if (!found) {
            setBillingAddressId(null);
            setBillingAddress({ ...EMPTY_ADDRESS });
            return;
        }
        setBillingAddressId(found.customer_address_id);
        setBillingAddress({
            street: found.street || '',
            street_line2: found.street_line2 || '',
            city: found.city || '',
            pincode: found.pincode || '',
            state: found.state || '',
        });
    };

    const handleSelectShippingAddress = (addrId: string | null) => {
        const found = addresses.find((a) => a.customer_address_id === addrId);
        if (!found) {
            setShippingAddressId(null);
            setShippingAddress({ ...EMPTY_ADDRESS });
            return;
        }
        setShippingAddressId(found.customer_address_id);
        setShippingAddress({
            street: found.street || '',
            street_line2: found.street_line2 || '',
            city: found.city || '',
            pincode: found.pincode || '',
            state: found.state || '',
        });
    };

    const handleCustomerSelect = async (cust: any) => {
        if (!cust || typeof cust === 'string') return;
        setCustomerId(cust.customer_id || null);
        setCustomerName(cust.customer_name || '');
        setPhoneNo(cust.phone_no || cust.phone || '');
        setBillingAddressId(null);
        setShippingAddressId(null);
        setSameAsBilling(false);

        if (cust.gstin) {
            handleGSTChange(cust.gstin);
        } else {
            setGstin('');
            setGstinVerified(false);
            setGstinChecked(false);
        }

        if (cust.customer_id) {
            const addrList = await loadAddresses(cust.customer_id);
            const defaultBill =
                addrList.find((a: any) => String(a.type || '').toLowerCase() === 'billing' && a.is_default) ||
                addrList.find((a: any) => String(a.type || '').toLowerCase() === 'billing') ||
                addrList[0];
            if (defaultBill) {
                setBillingAddressId(defaultBill.customer_address_id);
                setBillingAddress({
                    street: defaultBill.street || '',
                    street_line2: defaultBill.street_line2 || '',
                    city: defaultBill.city || '',
                    pincode: defaultBill.pincode || '',
                    state: defaultBill.state || '',
                });
            }
            const defaultShip =
                addrList.find((a: any) => String(a.type || '').toLowerCase() === 'shipping' && a.is_default) ||
                addrList.find((a: any) => String(a.type || '').toLowerCase() === 'shipping');
            if (defaultShip) {
                setShippingAddressId(defaultShip.customer_address_id);
                setShippingAddress({
                    street: defaultShip.street || '',
                    street_line2: defaultShip.street_line2 || '',
                    city: defaultShip.city || '',
                    pincode: defaultShip.pincode || '',
                    state: defaultShip.state || '',
                });
            }
        }
    };

    const billingOptions = useMemo(() => {
        const filtered = addresses.filter((a) => !a.type || String(a.type).toLowerCase() === 'billing');
        const list = filtered.length > 0 ? filtered : addresses;
        return list.map((a) => ({ label: formatAddressLabel(a) || a.type || 'Billing', value: a.customer_address_id }));
    }, [addresses]);

    const shippingOptions = useMemo(() => {
        const filtered = addresses.filter((a) => !a.type || String(a.type).toLowerCase() === 'shipping');
        const list = filtered.length > 0 ? filtered : addresses;
        return list.map((a) => ({ label: formatAddressLabel(a) || a.type || 'Shipping', value: a.customer_address_id }));
    }, [addresses]);

    const dedupeByVariant = (list: any[]) => {
        const seen = new Set<string>();
        const res: any[] = [];
        for (const it of list) {
            if (!it?.variant_id || seen.has(it.variant_id)) continue;
            seen.add(it.variant_id);
            res.push(it);
        }
        return res;
    };

    const addVariant = async (option: any) => {
        if (!option?.variant_id) return;
        const allowUoms = await fetchAllowUOM(option.variant_id);
        const defaultUomId = option.uom_id || allowUoms?.[0]?.uom_id || null;
        const defaultUom = allowUoms.find((u: any) => u.uom_id === defaultUomId) || allowUoms?.[0] || null;
        const addQty = Number(option.quantity && Number(option.quantity) > 0 && option.from_popup ? option.quantity : 1);

        setItems((prev) => {
            const existingIdx = prev.findIndex((x) => x.variant_id === option.variant_id);
            if (existingIdx >= 0) {
                return prev.map((x, idx) => (idx === existingIdx ? { ...x, qty: Number(x.qty || 0) + 1 } : x));
            }
            return [
                ...prev,
                {
                    project_item_id: null,
                    variant_id: option.variant_id,
                    product_variant_name: option.product_variant_name || option.product_name || '-',
                    hsn_code: option.hsn_code || '',
                    uom_id: defaultUomId,
                    uom_code: defaultUom?.uom_code || option.base_uom_code || '',
                    is_decimal_allow: defaultUom?.is_decimal_allow ?? 0,
                    qty: addQty > 0 ? addQty : 1,
                    allowUoms:
                        allowUoms.length > 0
                            ? allowUoms
                            : defaultUomId
                                ? [{ uom_id: defaultUomId, uom_code: option.base_uom_code || '', is_decimal_allow: 0 }]
                                : [],
                },
            ];
        });
        setSkuInput('');
        setSkuOptions([]);
        setShowSkuResults(false);
    };

    const handleAddItemsFromPopup = async (data: any) => {
        const list = Array.isArray(data) ? data : data ? [data] : [];
        for (const it of list) {
            await addVariant(it);
        }
        setItemPopUpFlag(false);
    };

    const searchVariant = async () => {
        const q = skuInput.trim();
        if (!q) return;
        if (!storeId) {
            Toast.show({ type: 'info', text1: t.select_store_first || 'Please select a store first.' });
            return;
        }
        setSearchingSku(true);
        try {
            const res = await dispatch(fetchItemDataBySKU({ sku_number: q, store_id: storeId, stock_mode: 0 }));
            if (fetchItemDataBySKU.fulfilled.match(res)) {
                const raw = res.payload?.data;
                const unique = dedupeByVariant(Array.isArray(raw) ? raw : raw ? [raw] : []);
                if (unique.length === 0) {
                    Toast.show({ type: 'info', text1: t.item_not_found || 'Item not found.' });
                    setSkuOptions([]);
                    setShowSkuResults(false);
                } else if (unique.length === 1) {
                    await addVariant(unique[0]);
                } else {
                    setSkuOptions(unique);
                    setShowSkuResults(true);
                }
            }
        } catch {
            setSkuOptions([]);
        } finally {
            setSearchingSku(false);
        }
    };

    const hasAddr = (a: AddressObj) => Boolean(a.street.trim() && a.state.trim());

    const handleSubmit = async () => {
        if (!storeId) {
            Toast.show({ type: 'error', text1: t.store_required || 'Store is required.' });
            return;
        }
        if (!projectDate) {
            Toast.show({ type: 'error', text1: t.project_date_required || 'Project date is required.' });
            return;
        }
        if (deliveryDate && deliveryDate < projectDate) {
            Toast.show({ type: 'error', text1: t.delivery_date_invalid || 'Delivery date cannot be earlier than project date.' });
            return;
        }
        if (!customerName.trim() || !phoneNo.trim()) {
            Toast.show({ type: 'error', text1: t.customer_required || 'Customer name and phone number are required.' });
            return;
        }
        if (gstinValidating) {
            Toast.show({ type: 'info', text1: 'GSTIN verification in progress.' });
            return;
        }
        if (gstin.trim() && !gstinVerified) {
            Toast.show({ type: 'error', text1: 'Invalid GSTIN. Please verify.' });
            return;
        }
        const validItems = items.filter((it) => it.variant_id && it.uom_id && Number(it.qty || 0) > 0);
        if (validItems.length === 0) {
            Toast.show({ type: 'error', text1: t.items_required || 'Add at least one item with qty > 0.' });
            return;
        }

        const bObj = hasAddr(billingAddress) ? billingAddress : null;
        const sObj = sameAsBilling ? bObj : (hasAddr(shippingAddress) ? shippingAddress : null);

        const payload = {
            store_id: storeId,
            project_date: projectDate,
            delivery_date: deliveryDate || null,
            customer_id: customerId || null,
            customer_name: customerName.trim(),
            phone_no: phoneNo.trim(),
            gstin: gstin.trim() ? gstin.trim().toUpperCase() : null,
            customer_address_id: billingAddressId || null,
            shipping_address_id: sameAsBilling ? (billingAddressId || null) : (shippingAddressId || null),
            billing_address: bObj,
            shipping_address: sObj,
            remarks: remarks.trim() || null,
            items: validItems.map((it) => ({
                project_item_id: it.project_item_id || null,
                variant_id: it.variant_id,
                uom_id: it.uom_id,
                qty: Number(it.qty),
            })),
        };

        setSaving(true);
        try {
            if (isNew) {
                const res = await createProject(payload);
                const newId = res?.data?.project_id;
                Toast.show({ type: 'success', text1: t.created_success || 'Project created.' });
                router.replace({
                    pathname: ROUTES.MAIN.PROJECT_FORM as any,
                    params: { id: newId, mode: 'view' },
                });
            } else if (id) {
                await updateProject(id, payload);
                Toast.show({ type: 'success', text1: t.updated_success || 'Project updated.' });
                setMode('view');
                loadProject();
            }
        } catch (err: any) {
            Toast.show({ type: 'error', text1: err?.response?.data?.message || err?.message || 'Failed to save project.' });
        } finally {
            setSaving(false);
        }
    };

    const confirmAction = (type: 'delete' | 'approve' | 'reject') => {
        if (!id) return;
        const msg =
            type === 'delete'
                ? (t.confirm_delete || 'Delete this project?')
                : type === 'approve'
                    ? (t.confirm_approve || 'Approve this project?')
                    : (t.confirm_reject || 'Reject this project?');
        Alert.alert(projectData?.project_number || 'Project', msg, [
            { text: c?.cancel || 'Cancel', style: 'cancel' },
            {
                text: c?.yes || 'Yes',
                onPress: async () => {
                    try {
                        if (type === 'delete') {
                            await deleteProject(id);
                            Toast.show({ type: 'success', text1: t.deleted_success || 'Project deleted.' });
                            router.back();
                        } else if (type === 'approve') {
                            await approveProject(id);
                            Toast.show({ type: 'success', text1: t.approved_success || 'Project approved.' });
                            loadProject();
                        } else {
                            await rejectProject(id);
                            Toast.show({ type: 'success', text1: t.rejected_success || 'Project rejected.' });
                            loadProject();
                        }
                    } catch (err: any) {
                        Toast.show({ type: 'error', text1: err?.response?.data?.message || err?.message || 'Failed.' });
                    }
                },
            },
        ]);
    };

    const openActivity = async () => {
        if (!id) return;
        setActivityVisible(true);
        setActivityLoading(true);
        try {
            const res = await getProjectActivityList({ project_id: id, pageSize: 50, pageIndex: 1 });
            setActivityRows(Array.isArray(res?.data?.data) ? res.data.data : []);
        } catch {
            setActivityRows([]);
        } finally {
            setActivityLoading(false);
        }
    };

    const canEdit = Boolean(projectData?.config?.edit) && hasPermission(permissionModule.PROJECTS, permissionActions.EDIT);
    const canDelete = Boolean(projectData?.config?.delete) && hasPermission(permissionModule.PROJECTS, permissionActions.DELETE);
    const canApprove = Boolean(projectData?.config?.approve) && hasPermission(permissionModule.PROJECTS, permissionActions.APPROVE);
    const canReject = Boolean(projectData?.config?.reject) && hasPermission(permissionModule.PROJECTS, permissionActions.NOTAPPROVE);
    const hasInvalidItem = items.some((it) => !it.variant_id || !it.uom_id || Number(it.qty || 0) <= 0);
    const hasInvalidGstin = Boolean(gstin.trim()) && !gstinVerified;
    const hasInvalidDeliveryDate = Boolean(deliveryDate && projectDate && deliveryDate < projectDate);
    const isSubmitDisabled =
        saving ||
        loading ||
        !storeId ||
        !projectDate ||
        !customerName.trim() ||
        !phoneNo.trim() ||
        gstinValidating ||
        hasInvalidGstin ||
        hasInvalidDeliveryDate ||
        items.length === 0 ||
        hasInvalidItem;
    const sev = Number(projectData?.config?.severity || 1);
    const badgeColors = SEVERITY_COLORS[sev] || SEVERITY_COLORS[1];

    return (
        <PermissionGuard
            resource={permissionModule.PROJECTS}
            action={isNew ? permissionActions.ADD : permissionActions.VIEW}
        >
            <PageContainer
                title={isNew ? (t.new_project || 'New Project') : (projectData?.project_number || t.project_details || 'Project')}
                scroll={true}
            >
                {loading ? (
                    <View style={styles.centerBox}>
                        <ActivityIndicator size="large" color={selectedTheme.primary} />
                    </View>
                ) : (
                    <View style={styles.pagePad}>
                        {/* View Mode Header Actions (matches Web common-info header) */}
                        {!isNew && projectData && (
                            <Surface style={styles.card} elevation={1}>
                                <View style={styles.topRow}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                        <Text style={styles.projTitle}>{projectData.project_number}</Text>
                                        <View style={[styles.badge, { backgroundColor: badgeColors.bg }]}>
                                            <Text style={[styles.badgeText, { color: badgeColors.text }]}>{projectData.status}</Text>
                                        </View>
                                    </View>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                        {isReadOnly && canEdit && (
                                            <TouchableOpacity style={styles.iconCircle} onPress={() => setMode('edit')}>
                                                <MaterialCommunityIcons name="pencil-outline" size={18} color="#334155" />
                                            </TouchableOpacity>
                                        )}
                                        {isReadOnly && canDelete && (
                                            <TouchableOpacity style={styles.iconCircle} onPress={() => confirmAction('delete')}>
                                                <MaterialCommunityIcons name="delete-outline" size={18} color="#C62828" />
                                            </TouchableOpacity>
                                        )}
                                        <TouchableOpacity style={styles.iconCircle} onPress={openActivity}>
                                            <MaterialCommunityIcons name="history" size={18} color="#0F172A" />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </Surface>
                        )}

                        {/* Details Card */}
                        <Surface style={styles.card} elevation={1}>
                            {isReadOnly ? (
                                <View style={{ gap: 10 }}>
                                    {/* Store Card */}
                                    <View style={styles.infoCard}>
                                        <Text style={styles.infoCardTitle}>{t.store || 'Store'}</Text>
                                        <Text style={styles.infoCardBold}>{projectData?.store_name || 'N/A'}</Text>
                                        <Text style={styles.infoCardText}>{formatStoreAddr(projectData) || 'N/A'}</Text>
                                        {!!projectData?.store_phone && <Text style={styles.infoCardText}>{tSo?.phone || 'Phone'}: {projectData.store_phone}</Text>}
                                        {!!projectData?.store_gstin && <Text style={styles.infoCardText}>{t.gstin || 'GSTIN'}: {projectData.store_gstin}</Text>}
                                    </View>

                                    {/* Bill To Card */}
                                    <View style={styles.infoCard}>
                                        <Text style={styles.infoCardTitle}>{tSo?.bill_to || 'Bill To'}</Text>
                                        <Text style={styles.infoCardBold}>{projectData?.customer_name || 'N/A'}</Text>
                                        <Text style={styles.infoCardText}>
                                            {formatAddressLabel({
                                                street: projectData?.street,
                                                street_line2: projectData?.street_line2,
                                                city: projectData?.city,
                                                state: projectData?.state,
                                                pincode: projectData?.pincode,
                                            }) || 'N/A'}
                                        </Text>
                                        <Text style={styles.infoCardText}>{tSo?.phone || 'Phone'}: {projectData?.phone_no || 'N/A'}</Text>
                                        {!!projectData?.gstin && <Text style={styles.infoCardText}>{t.gstin || 'GSTIN'}: {projectData.gstin}</Text>}
                                    </View>

                                    {/* Ship To Card */}
                                    <View style={styles.infoCard}>
                                        <Text style={styles.infoCardTitle}>{tSo?.ship_to || 'Ship To'}</Text>
                                        <Text style={styles.infoCardBold}>{projectData?.customer_name || 'N/A'}</Text>
                                        <Text style={styles.infoCardText}>
                                            {formatAddressLabel({
                                                street: projectData?.shipping_street,
                                                street_line2: projectData?.shipping_street_line2,
                                                city: projectData?.shipping_city,
                                                state: projectData?.shipping_state,
                                                pincode: projectData?.shipping_pincode,
                                            }) || 'N/A'}
                                        </Text>
                                        <Text style={styles.infoCardText}>{tSo?.phone || 'Phone'}: {projectData?.phone_no || 'N/A'}</Text>
                                        {!!projectData?.gstin && <Text style={styles.infoCardText}>{t.gstin || 'GSTIN'}: {projectData.gstin}</Text>}
                                    </View>

                                    {/* Meta Info Card */}
                                    <View style={styles.infoCard}>
                                        <Text style={styles.infoCardText}>
                                            <Text style={styles.roLabel}>{t.project_date || 'Project Date'}: </Text>
                                            {projectData?.project_date ? moment(projectData.project_date).format('DD/MM/YYYY') : '-'}
                                        </Text>
                                        <Text style={styles.infoCardText}>
                                            <Text style={styles.roLabel}>{t.delivery_date || 'Delivery Date'}: </Text>
                                            {projectData?.delivery_date ? moment(projectData.delivery_date).format('DD/MM/YYYY') : '-'}
                                        </Text>
                                        {!!(projectData?.created_name || '').trim() && (
                                            <Text style={styles.infoCardText}>
                                                <Text style={styles.roLabel}>{t.created_by || 'Created By'}: </Text>
                                                {projectData.created_name.trim()}
                                            </Text>
                                        )}
                                        {!!projectData?.fy_name && (
                                            <Text style={styles.infoCardText}>
                                                <Text style={styles.roLabel}>{c?.financial_year || 'Financial Year'}: </Text>
                                                {projectData.fy_name}
                                            </Text>
                                        )}
                                        <Text style={styles.infoCardText}>
                                            <Text style={styles.roLabel}>{t.remarks || 'Remarks'}: </Text>
                                            {projectData?.remarks || '-'}
                                        </Text>
                                    </View>
                                </View>
                            ) : (
                                <View style={{ gap: 10 }}>
                                    <CustomDropdown
                                        label={t.store || 'Store'}
                                        options={storeOptions}
                                        value={storeId}
                                        onSelect={setStoreId}
                                        placeholder={t.select_store || 'Select Store'}
                                        dense
                                        containerStyle={{ marginVertical: 0 }}
                                    />

                                    <CommonCustomerSearch
                                        label={t.customer || 'Customer Name'}
                                        value={customerName}
                                        onChange={(val) => {
                                            setCustomerName(val);
                                            setCustomerId(null);
                                        }}
                                        onSelect={handleCustomerSelect}
                                        searchType="name"
                                        searchByNameAction={fetchCustomerNameSearch}
                                        placeholder={t.enter_customer || 'Search or enter name'}
                                        t={t}
                                        dense
                                    />

                                    <CommonCustomerSearch
                                        label={t.customer_number || 'Customer Number'}
                                        value={phoneNo}
                                        onChange={(val) => {
                                            setPhoneNo(val);
                                            setCustomerId(null);
                                        }}
                                        onSelect={handleCustomerSelect}
                                        searchType="phone"
                                        searchByPhoneAction={fetchCustomerNumberSearch}
                                        placeholder={t.enter_customer_no || 'Enter phone number'}
                                        maxLength={10}
                                        t={t}
                                        dense
                                    />

                                    <View>
                                        <Text style={styles.fieldLabel}>{t.gstin || 'GSTIN'}</Text>
                                        <View style={styles.gstRow}>
                                            <RNTextInput
                                                value={gstin}
                                                onChangeText={handleGSTChange}
                                                placeholder={t.enter_gstin || 'Enter GSTIN (optional)'}
                                                placeholderTextColor="#94A3B8"
                                                autoCapitalize="characters"
                                                style={[styles.textInput, { flex: 1 }]}
                                            />
                                            {gstinValidating && <ActivityIndicator size="small" color={selectedTheme.primary} />}
                                        </View>
                                    </View>

                                    {/* Both Dates Side-by-Side */}
                                    <View style={styles.twoCol}>
                                        <View style={{ flex: 1 }}>
                                            <SimpliDateTimePicker
                                                label={t.project_date || 'Project Date'}
                                                required
                                                value={projectDate}
                                                onChange={setProjectDate}
                                                dense
                                                containerStyle={{ marginBottom: 0 }}
                                            />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <SimpliDateTimePicker
                                                label={t.delivery_date || 'Delivery Date'}
                                                value={deliveryDate}
                                                onChange={setDeliveryDate}
                                                minimumDate={projectDate && moment(projectDate, 'YYYY-MM-DD').isValid() ? moment(projectDate, 'YYYY-MM-DD').toDate() : undefined}
                                                dense
                                                containerStyle={{ marginBottom: 0 }}
                                            />
                                        </View>
                                    </View>

                                    <View>
                                        <Text style={styles.fieldLabel}>{t.remarks || 'Remarks'}</Text>
                                        <RNTextInput
                                            value={remarks}
                                            onChangeText={setRemarks}
                                            placeholder={t.enter_remarks || 'Enter remarks'}
                                            placeholderTextColor="#94A3B8"
                                            style={styles.textInput}
                                        />
                                    </View>
                                </View>
                            )}

                            {/* Collapsible Address Accordion (Create / Edit only, same as Web Direct SO) */}
                            {!isReadOnly && (
                                <TouchableOpacity
                                    style={styles.accordionHeader}
                                    onPress={() => setAddressExpanded((p) => !p)}
                                    activeOpacity={0.7}
                                >
                                    <Text style={styles.accordionTitle}>
                                        {tSo?.address_details || 'Address Details'}
                                    </Text>
                                    <MaterialCommunityIcons
                                        name={addressExpanded ? 'chevron-up' : 'chevron-down'}
                                        size={20}
                                        color="#334155"
                                    />
                                </TouchableOpacity>
                            )}

                            {!isReadOnly && addressExpanded && (
                                <View style={styles.accordionBody}>
                                        {/* Billing Address */}
                                        <Text style={styles.subCardTitle}>{tSo?.billing_address || 'Billing Address'}</Text>
                                        <CustomDropdown
                                            options={billingOptions}
                                            value={billingAddressId}
                                            onSelect={handleSelectBillingAddress}
                                            placeholder={t.select_billing_address || 'Select saved billing address'}
                                            dense
                                            containerStyle={{ marginVertical: 0, marginBottom: 8 }}
                                        />
                                        <RNTextInput
                                            value={billingAddress.street}
                                            onChangeText={(val) => {
                                                setBillingAddressId(null);
                                                setBillingAddress((prev) => ({ ...prev, street: val }));
                                            }}
                                            placeholder={tSo?.enter_street || 'Street'}
                                            placeholderTextColor="#94A3B8"
                                            style={[styles.textInput, { marginBottom: 8 }]}
                                        />
                                        <RNTextInput
                                            value={billingAddress.street_line2}
                                            onChangeText={(val) => {
                                                setBillingAddressId(null);
                                                setBillingAddress((prev) => ({ ...prev, street_line2: val }));
                                            }}
                                            placeholder={tSo?.enter_street_line2 || 'Line 2'}
                                            placeholderTextColor="#94A3B8"
                                            style={[styles.textInput, { marginBottom: 8 }]}
                                        />
                                        <View style={[styles.twoCol, { marginBottom: 8 }]}>
                                            <RNTextInput
                                                value={billingAddress.city}
                                                onChangeText={(val) => {
                                                    setBillingAddressId(null);
                                                    setBillingAddress((prev) => ({ ...prev, city: val }));
                                                }}
                                                placeholder={tSo?.enter_city || 'City'}
                                                placeholderTextColor="#94A3B8"
                                                style={[styles.textInput, { flex: 1 }]}
                                            />
                                            <RNTextInput
                                                value={billingAddress.pincode}
                                                onChangeText={(val) => {
                                                    setBillingAddressId(null);
                                                    setBillingAddress((prev) => ({ ...prev, pincode: val }));
                                                }}
                                                placeholder={tSo?.enter_pincode || 'Pincode'}
                                                placeholderTextColor="#94A3B8"
                                                keyboardType="numeric"
                                                maxLength={6}
                                                style={[styles.textInput, { flex: 1 }]}
                                            />
                                        </View>
                                        <CustomDropdown
                                            options={stateOptions}
                                            value={billingAddress.state}
                                            onSelect={(val) => {
                                                setBillingAddressId(null);
                                                setBillingAddress((prev) => ({ ...prev, state: val }));
                                            }}
                                            placeholder={tSo?.select_state || 'Select State'}
                                            searchable
                                            dense
                                            containerStyle={{ marginVertical: 0, marginBottom: 8 }}
                                        />

                                        {/* Same as Billing */}
                                        <TouchableOpacity
                                            style={styles.checkboxRow}
                                            onPress={() => setSameAsBilling((p) => !p)}
                                        >
                                            <MaterialCommunityIcons
                                                name={sameAsBilling ? 'checkbox-marked' : 'checkbox-blank-outline'}
                                                size={20}
                                                color={selectedTheme.primary}
                                            />
                                            <Text style={{ marginLeft: 8, fontSize: 13 }}>
                                                {tSo?.same_ad || 'Same as Billing Address'}
                                            </Text>
                                        </TouchableOpacity>

                                        {/* Shipping Address */}
                                        {!sameAsBilling && (
                                            <View style={{ marginTop: 10 }}>
                                                <Text style={styles.subCardTitle}>{tSo?.shipping_address || 'Shipping Address'}</Text>
                                                <CustomDropdown
                                                    options={shippingOptions}
                                                    value={shippingAddressId}
                                                    onSelect={handleSelectShippingAddress}
                                                    placeholder={t.select_shipping_address || 'Select saved shipping address'}
                                                    dense
                                                    containerStyle={{ marginVertical: 0, marginBottom: 8 }}
                                                />
                                                <RNTextInput
                                                    value={shippingAddress.street}
                                                    onChangeText={(val) => {
                                                        setShippingAddressId(null);
                                                        setShippingAddress((prev) => ({ ...prev, street: val }));
                                                    }}
                                                    placeholder={tSo?.enter_street || 'Street'}
                                                    placeholderTextColor="#94A3B8"
                                                    style={[styles.textInput, { marginBottom: 8 }]}
                                                />
                                                <RNTextInput
                                                    value={shippingAddress.street_line2}
                                                    onChangeText={(val) => {
                                                        setShippingAddressId(null);
                                                        setShippingAddress((prev) => ({ ...prev, street_line2: val }));
                                                    }}
                                                    placeholder={tSo?.enter_street_line2 || 'Line 2'}
                                                    placeholderTextColor="#94A3B8"
                                                    style={[styles.textInput, { marginBottom: 8 }]}
                                                />
                                                <View style={[styles.twoCol, { marginBottom: 8 }]}>
                                                    <RNTextInput
                                                        value={shippingAddress.city}
                                                        onChangeText={(val) => {
                                                            setShippingAddressId(null);
                                                            setShippingAddress((prev) => ({ ...prev, city: val }));
                                                        }}
                                                        placeholder={tSo?.enter_city || 'City'}
                                                        placeholderTextColor="#94A3B8"
                                                        style={[styles.textInput, { flex: 1 }]}
                                                    />
                                                    <RNTextInput
                                                        value={shippingAddress.pincode}
                                                        onChangeText={(val) => {
                                                            setShippingAddressId(null);
                                                            setShippingAddress((prev) => ({ ...prev, pincode: val }));
                                                        }}
                                                        placeholder={tSo?.enter_pincode || 'Pincode'}
                                                        placeholderTextColor="#94A3B8"
                                                        keyboardType="numeric"
                                                        maxLength={6}
                                                        style={[styles.textInput, { flex: 1 }]}
                                                    />
                                                </View>
                                                <CustomDropdown
                                                    options={stateOptions}
                                                    value={shippingAddress.state}
                                                    onSelect={(val) => {
                                                        setShippingAddressId(null);
                                                        setShippingAddress((prev) => ({ ...prev, state: val }));
                                                    }}
                                                    placeholder={tSo?.select_state || 'Select State'}
                                                    searchable
                                                    dense
                                                    containerStyle={{ marginVertical: 0 }}
                                                />
                                            </View>
                                        )}
                                    </View>
                            )}
                        </Surface>

                        {/* Items Card */}
                        <Surface style={styles.card} elevation={1}>
                            <Text style={styles.sectionTitle}>
                                {t.project_items || 'Project Items'} ({items.length})
                            </Text>

                            {!isReadOnly && (
                                <View style={{ marginBottom: 10 }}>
                                    <View style={styles.searchRow}>
                                        <RNTextInput
                                            value={skuInput}
                                            onChangeText={setSkuInput}
                                            onSubmitEditing={searchVariant}
                                            returnKeyType="search"
                                            placeholder={t.search_item_placeholder || 'Search or SKU Scan'}
                                            placeholderTextColor="#94A3B8"
                                            style={[styles.textInput, { flex: 1 }]}
                                            autoCapitalize="none"
                                        />
                                        <TouchableOpacity
                                            style={[styles.iconBtn, { backgroundColor: selectedTheme.primary }]}
                                            onPress={searchVariant}
                                        >
                                            {searchingSku ? (
                                                <ActivityIndicator size="small" color="#fff" />
                                            ) : (
                                                <MaterialCommunityIcons name="magnify" size={20} color="#fff" />
                                            )}
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[styles.iconBtn, { backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#CBD5E1' }]}
                                            disabled={!storeId}
                                            onPress={() => setItemPopUpFlag(true)}
                                        >
                                            <MaterialCommunityIcons name="plus" size={22} color="#0F172A" />
                                        </TouchableOpacity>
                                    </View>

                                    {showSkuResults && skuOptions.length > 0 && (
                                        <View style={styles.dropdownList}>
                                            {skuOptions.map((opt, idx) => (
                                                <TouchableOpacity
                                                    key={opt.variant_id || idx}
                                                    style={styles.dropdownItem}
                                                    onPress={() => addVariant(opt)}
                                                >
                                                    <Text style={styles.dropdownTitle}>{opt.product_variant_name}</Text>
                                                    <Text style={styles.dropdownSub}>
                                                        {opt.sku_code ? `SKU: ${opt.sku_code}` : ''}
                                                        {opt.hsn_code ? `  HSN: ${opt.hsn_code}` : ''}
                                                    </Text>
                                                </TouchableOpacity>
                                            ))}
                                        </View>
                                    )}
                                </View>
                            )}

                            {items.length === 0 ? (
                                <Text style={styles.emptyItemsText}>{t.no_items_added || 'No items added yet.'}</Text>
                            ) : (
                                items.map((row, idx) => (
                                    <View key={row.project_item_id || `${row.variant_id}_${idx}`} style={styles.itemBox}>
                                        <View style={styles.itemHeader}>
                                            <Text style={styles.itemName} numberOfLines={2}>
                                                {idx + 1}. {row.product_variant_name}
                                            </Text>
                                            {!isReadOnly && (
                                                <TouchableOpacity
                                                    onPress={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                                                    style={{ padding: 4 }}
                                                >
                                                    <MaterialCommunityIcons name="delete-outline" size={20} color="#C62828" />
                                                </TouchableOpacity>
                                            )}
                                        </View>
                                        {isReadOnly ? (
                                            <Text style={styles.roLine}>
                                                {Utils.QUANTITY_DECIMAL(row.qty || 0)} {row.uom_code || ''}
                                            </Text>
                                        ) : (
                                            <View style={styles.twoCol}>
                                                <View style={{ flex: 1 }}>
                                                    <Text style={styles.fieldLabel}>{t.uom || 'UOM'}</Text>
                                                    <CustomDropdown
                                                        options={(row.allowUoms || []).map((u: any) => ({
                                                            label: u.uom_code,
                                                            value: u.uom_id,
                                                        }))}
                                                        value={row.uom_id}
                                                        onSelect={(val) => {
                                                            const matched = (row.allowUoms || []).find((u: any) => u.uom_id === val);
                                                            setItems((prev) =>
                                                                prev.map((it, i) =>
                                                                    i === idx
                                                                        ? {
                                                                            ...it,
                                                                            uom_id: val,
                                                                            uom_code: matched?.uom_code || it.uom_code,
                                                                            is_decimal_allow: matched?.is_decimal_allow ?? it.is_decimal_allow,
                                                                        }
                                                                        : it
                                                                )
                                                            );
                                                        }}
                                                        placeholder={c?.select_uom || 'UOM'}
                                                        dense
                                                        containerStyle={{ marginVertical: 0 }}
                                                    />
                                                </View>
                                                <View style={{ flex: 1 }}>
                                                    <Text style={styles.fieldLabel}>{t.qty || 'Qty'}</Text>
                                                    <InputNumber
                                                        label=""
                                                        value={row.qty}
                                                        onChangeText={(val) =>
                                                            setItems((prev) =>
                                                                prev.map((it, i) => (i === idx ? { ...it, qty: val } : it))
                                                            )
                                                        }
                                                        allowDecimal={Utils.getAllowDecimal(row)}
                                                        dense
                                                        style={{ height: 38, backgroundColor: '#fff' }}
                                                    />
                                                </View>
                                            </View>
                                        )}
                                    </View>
                                ))
                            )}
                        </Surface>

                        {/* View Mode Bottom Actions (Approve / Reject / Quotation) */}
                        {isReadOnly && (canReject || canApprove || Number(projectData?.project_status_id) === 2) && (
                            <View style={styles.footerRow}>
                                {canReject && (
                                    <TouchableOpacity
                                        style={[styles.outlineBtn, { flex: 1, alignItems: 'center' }]}
                                        onPress={() => confirmAction('reject')}
                                    >
                                        <Text style={styles.outlineBtnText}>{t.reject || 'Reject'}</Text>
                                    </TouchableOpacity>
                                )}
                                {canApprove && (
                                    <TouchableOpacity
                                        style={[
                                            styles.primaryBtn,
                                            { flex: 1, alignItems: 'center', backgroundColor: selectedTheme.primary },
                                            items.length === 0 && { opacity: 0.5 },
                                        ]}
                                        onPress={() => confirmAction('approve')}
                                        disabled={items.length === 0}
                                    >
                                        <Text style={styles.primaryBtnText}>{t.approve || 'Approve'}</Text>
                                    </TouchableOpacity>
                                )}
                                {Number(projectData?.project_status_id) === 2 && projectData?.quotation?.project_quotation_id &&
                                    hasPermission(permissionModule.PROJECT_QUOTATIONS, permissionActions.VIEW) && (
                                    <TouchableOpacity
                                        style={[styles.primaryBtn, { flex: 1, alignItems: 'center', backgroundColor: selectedTheme.primary }]}
                                        onPress={() =>
                                            router.push({
                                                pathname: ROUTES.MAIN.PROJECT_QUOTATION_FORM as any,
                                                params: { id: projectData.quotation.project_quotation_id, mode: 'view' },
                                            })
                                        }
                                    >
                                        <Text style={styles.primaryBtnText}>
                                            {t.view_quotation || 'View Quotation'}
                                        </Text>
                                    </TouchableOpacity>
                                )}
                                {Number(projectData?.project_status_id) === 2 && !projectData?.quotation?.project_quotation_id &&
                                    hasPermission(permissionModule.PROJECT_QUOTATIONS, permissionActions.ADD) && (
                                    <TouchableOpacity
                                        style={[styles.primaryBtn, { flex: 1, alignItems: 'center', backgroundColor: selectedTheme.primary }]}
                                        onPress={() =>
                                            router.push({
                                                pathname: ROUTES.MAIN.NEW_PROJECT_QUOTATION as any,
                                                params: { project_id: id },
                                            })
                                        }
                                    >
                                        <Text style={styles.primaryBtnText}>
                                            {t.create_quotation || 'Create Quotation'}
                                        </Text>
                                    </TouchableOpacity>
                                )}
                                {Number(projectData?.quotation?.quotation_status_id) === 3 && projectData?.bom?.bom_id &&
                                    hasPermission(permissionModule.PROJECT_BOM, permissionActions.VIEW) && (
                                    <TouchableOpacity
                                        style={[styles.primaryBtn, { flex: 1, alignItems: 'center', backgroundColor: selectedTheme.primary }]}
                                        onPress={() =>
                                            router.push({
                                                pathname: ROUTES.MAIN.PROJECT_BOM_FORM as any,
                                                params: { id: projectData.bom.bom_id, mode: 'view' },
                                            })
                                        }
                                    >
                                        <Text style={styles.primaryBtnText}>{t.view_bom || 'View BOM'}</Text>
                                    </TouchableOpacity>
                                )}
                                {Number(projectData?.quotation?.quotation_status_id) === 3 && !projectData?.bom?.bom_id &&
                                    hasPermission(permissionModule.PROJECT_BOM, permissionActions.ADD) && (
                                    <TouchableOpacity
                                        style={[styles.primaryBtn, { flex: 1, alignItems: 'center', backgroundColor: selectedTheme.primary }]}
                                        onPress={() =>
                                            router.push({
                                                pathname: ROUTES.MAIN.NEW_PROJECT_BOM as any,
                                                params: { project_id: id },
                                            })
                                        }
                                    >
                                        <Text style={styles.primaryBtnText}>{t.create_bom || 'Create BOM'}</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        )}

                        {/* Submit Footer */}
                        {!isReadOnly && (
                            <View style={styles.footerRow}>
                                <TouchableOpacity
                                    style={[styles.outlineBtn, { flex: 1, alignItems: 'center' }]}
                                    onPress={() => router.back()}
                                    disabled={saving}
                                >
                                    <Text style={styles.outlineBtnText}>{c?.cancel || 'Cancel'}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[
                                        styles.primaryBtn,
                                        { flex: 1, alignItems: 'center', backgroundColor: selectedTheme.primary },
                                        isSubmitDisabled && { opacity: 0.5 },
                                    ]}
                                    onPress={handleSubmit}
                                    disabled={isSubmitDisabled}
                                >
                                    {saving ? (
                                        <ActivityIndicator size="small" color="#fff" />
                                    ) : (
                                        <Text style={styles.primaryBtnText}>{isNew ? (c?.submit || 'Submit') : (c?.update || 'Update')}</Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                )}

                <AddSoItemModal
                    visible={itemPopUpFlag}
                    onClose={() => setItemPopUpFlag(false)}
                    onSubmit={handleAddItemsFromPopup}
                    store_id={storeId}
                    stock_mode={0}
                    title={t.add_item || tSo?.add_item || 'Add Item'}
                />

                <BottomModal
                    visible={activityVisible}
                    onHide={() => setActivityVisible(false)}
                    title={t.activity || 'Project Activity'}
                    showFooter={false}
                >
                    {activityLoading ? (
                        <ActivityIndicator size="small" color={selectedTheme.primary} style={{ marginVertical: 20 }} />
                    ) : activityRows.length === 0 ? (
                        <Text style={styles.emptyItemsText}>{t.no_activity || 'No activity recorded yet.'}</Text>
                    ) : (
                        <View style={{ paddingBottom: 16 }}>
                            {activityRows.map((act, idx) => {
                                const b = getActivityBadge(act.type);
                                return (
                                    <View key={act.project_activity_id || idx} style={styles.timelineItem}>
                                        <View style={styles.timelineTrack}>
                                            <View style={[styles.timelineDot, { backgroundColor: selectedTheme.primary }]} />
                                            {idx < activityRows.length - 1 && <View style={styles.timelineLine} />}
                                        </View>
                                        <View style={{ flex: 1, paddingBottom: 14 }}>
                                            <View style={styles.topRow}>
                                                <View style={[styles.badge, { backgroundColor: b.bg }]}>
                                                    <Text style={[styles.badgeText, { color: b.text }]}>{act.type}</Text>
                                                </View>
                                                <Text style={{ fontSize: 11, color: '#64748B' }}>
                                                    {act.created_on ? moment(act.created_on).format('DD-MM-YYYY HH:mm') : ''}
                                                </Text>
                                            </View>
                                            <Text style={{ fontSize: 12, color: '#334155', marginTop: 6 }}>{act.value}</Text>
                                            {!!(act.created_name || '').trim() && (
                                                <Text style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>
                                                    By {act.created_name.trim()}
                                                </Text>
                                            )}
                                        </View>
                                    </View>
                                );
                            })}
                        </View>
                    )}
                </BottomModal>
            </PageContainer>
        </PermissionGuard>
    );
};

const styles = StyleSheet.create({
    centerBox: { padding: 40, alignItems: 'center', justifyContent: 'center' },
    pagePad: { padding: 12, gap: 12, paddingBottom: 32 },
    card: { backgroundColor: '#fff', borderRadius: 12, padding: 14 },
    topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    projTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
    badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 14 },
    badgeText: { fontSize: 11, fontWeight: '700' },
    btnWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
    outlineBtn: {
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#CBD5E1',
        backgroundColor: '#fff',
    },
    outlineBtnText: { fontSize: 13, fontWeight: '600', color: '#334155' },
    primaryBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 8 },
    primaryBtnText: { fontSize: 13, fontWeight: '700', color: '#fff' },
    roLine: { fontSize: 13, color: '#334155' },
    roLabel: { fontWeight: '700', color: '#0F172A' },
    fieldLabel: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 4 },
    textInput: {
        height: 40,
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 8,
        paddingHorizontal: 10,
        fontSize: 13,
        color: '#0F172A',
        backgroundColor: '#fff',
    },
    gstRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    twoCol: { flexDirection: 'row', gap: 8 },
    accordionHeader: {
        marginTop: 12,
        paddingVertical: 10,
        paddingHorizontal: 12,
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 8,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    accordionTitle: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
    accordionBody: {
        marginTop: 8,
        padding: 10,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 8,
        backgroundColor: '#FCFDFE',
    },
    subCardTitle: { fontSize: 13, fontWeight: '700', color: '#334155', marginBottom: 6 },
    checkboxRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
    sectionTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A', marginBottom: 10 },
    searchRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    iconBtn: { width: 40, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    dropdownList: {
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 8,
        marginTop: 4,
        backgroundColor: '#fff',
    },
    dropdownItem: { padding: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    dropdownTitle: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
    dropdownSub: { fontSize: 11, color: '#64748B', marginTop: 2 },
    emptyItemsText: { textAlign: 'center', color: '#94A3B8', fontSize: 13, paddingVertical: 14 },
    itemBox: {
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 8,
        padding: 10,
        marginBottom: 8,
        backgroundColor: '#F8FAFC',
    },
    itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 },
    itemName: { flex: 1, fontSize: 13, fontWeight: '700', color: '#0F172A' },
    footerRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
    actCard: {
        backgroundColor: '#F8FAFC',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: 8,
        padding: 10,
    },
    iconCircle: {
        width: 34,
        height: 34,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        backgroundColor: '#F8FAFC',
        alignItems: 'center',
        justifyContent: 'center',
    },
    infoCard: {
        backgroundColor: '#F8FAFC',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        padding: 10,
        gap: 3,
    },
    infoCardTitle: {
        fontSize: 11,
        fontWeight: '700',
        color: '#64748B',
        textTransform: 'uppercase',
        marginBottom: 2,
    },
    infoCardBold: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
    infoCardText: { fontSize: 12, color: '#334155' },
    timelineItem: { flexDirection: 'row', gap: 10 },
    timelineTrack: { alignItems: 'center', width: 14 },
    timelineDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
    timelineLine: { flex: 1, width: 2, backgroundColor: '#E2E8F0', marginTop: 4 },
});

export default ProjectFormScreen;
