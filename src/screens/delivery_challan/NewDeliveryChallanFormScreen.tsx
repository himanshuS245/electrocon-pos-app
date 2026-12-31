import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { View, ScrollView, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CustomDropdown from '@components/CustomDropdown';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import CommonCustomerSearch from '@components/CommonCustomerSearch';
import { Card, TextInput, Button, Surface } from 'react-native-paper';
import CommonDataTable from '@components/CommonDataTable';
import { theme } from '@theme';
import { AppDispatch, currentScreenLangData, setGlobalLoading, RootState } from '@store';
import { CreateDC, DCsummary } from './delivery_challanSlice';
import { useDC } from './useDC';
import { ROUTES } from '@constants/route-constants';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import DCItemCard from './components/DCItemCard';
import AddDcItemModal from './components/AddDcItemModal';
import DcPackagingSection from './components/DcPackagingSection';
import { getDeliveryChallanItems } from './delivery_challanService';
import { createDcPackage } from '@/src/services/dcPackageService';
import { userTheme } from '@store/slices/themeSlice';
import moment from 'moment';
import Toast from 'react-native-toast-message';
import { Utils } from '@services';
import { inventoryStyles } from '@styles/inventory-styles';
import { GRID_NAMES } from '@constants/common-constants';
import PermissionGuard from '@components/PermissionGuard';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { fetchAllStores, selectStoresGrouped, selectStoresRaw } from '../store/storeSlice';
import { fetchCustomers, selectCustomers } from '../customer/customerSlice';
import useAllowNegativeStock from '@/src/hooks/useAllowNegativeStock';
import { pastOrTodayDateValidation } from '@/src/constants/validations';

interface DcItem {
    product_image?: any[];
    variant_image?: any[];
    variant_id: number;
    so_item_id: number;
    so_id: number;
    item_name: string;
    price: number;
    so_quantity: number;
    available_quantity: number;
    delivered_quantity: number;
    delivery_qty: number;
    discount_amt: number;
    discount_type: string;
    discount_value: number;
    very_special_discount_amt?: number;
    very_special_discount_on?: string;
    vip_discount_amt?: number;
    so_vip_discount_amt?: number;
    item_count?: number;
    taxable_amt: number;
    igst_rate?: number;
    cgst_rate?: number;
    sgst_rate?: number;
    cgst_amt?: number;
    igst_amt?: number;
    sgst_amt?: number;
    total: number;
    uom_code?: string;
    uom_id?: number;
    hsn_code?: string;
    base_uom_code?: string;
    is_decimal_allow?: boolean;
    is_include_gst?: boolean;
    errors?: any;
}

interface DcBlock {
    customer_id: number | null;
    customer_name: string;
    customer: any;
    store_id: number | null;
    remarks: string;
    vehicle_no: string;
    delivery_by: string;
    items: DcItem[];
    packages?: any[];
    summary: any;
    dc_date: string;
}

interface DcFormValues {
    dcs: DcBlock[];
}

const initialSummary = {
    qty: 0,
    sub_total: 0,
    discount_amt: 0,
    taxable: 0,
    tax: 0,
    igst_amt: 0,
    cgst_amt: 0,
    sgst_amt: 0,
    total_price: 0,
    vip: 0,
    vip_discount_amt: 0,
    very_special_discount_on: 'after_tax',
    total: 0
};

const getEmptyDC = (): DcBlock => ({
    customer_id: null,
    customer_name: "",
    customer: null,
    store_id: null,
    remarks: "",
    vehicle_no: "",
    delivery_by: "",
    items: [],
    packages: [],
    summary: { ...initialSummary },
    dc_date: moment().format("YYYY-MM-DD")
});

const NewDeliveryChallanFormScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const t = useSelector(currentScreenLangData("delivery_challan"));
    const c = useSelector(currentScreenLangData("common"));
    const selectedTheme = useSelector(userTheme);

    const storeList = useSelector(selectStoresGrouped) || [];
    const storesRaw = useSelector(selectStoresRaw) || [];
    // Only active customers, same as the sales customer search (is_active = 1).
    const allCustomers = useSelector(selectCustomers);
    const customersList = useMemo(() => (allCustomers || []).filter((c: any) => Number(c.is_active) === 1), [allCustomers]);

    const allowNegativeStock = useAllowNegativeStock();
    const allowNegativeStockRef = useRef(allowNegativeStock);

    useEffect(() => {
        allowNegativeStockRef.current = allowNegativeStock;
    }, [allowNegativeStock]);

    const { calculateRow, calculateSummary, formatSummaryPayload } = useDC();

    const [popIndex, setPopIndex] = useState<number | null>(null);
    const dataTableRefs = useRef<Record<number, { showConfig?: () => void } | null>>({});

    useEffect(() => {
        dispatch(fetchAllStores());
        dispatch(fetchCustomers());
    }, [dispatch]);

    useEffect(() => {
        if (allowNegativeStock && formik.values.dcs?.length > 0) {
            let changed = false;
            const updatedDcs = formik.values.dcs.map((dc: any) => {
                const updatedItems = (dc.items || []).map((it: any) => {
                    if (it.errors?.delivery_qty?.includes('store quantity') || it.errors?.delivery_qty?.includes('stock')) {
                        changed = true;
                        const newErrors = { ...it.errors };
                        delete newErrors.delivery_qty;
                        return { ...it, errors: Object.keys(newErrors).length ? newErrors : undefined };
                    }
                    return it;
                });
                return { ...dc, items: updatedItems };
            });
            if (changed) {
                formik.setFieldValue('dcs', updatedDcs);
            }
        }
    }, [allowNegativeStock]);

    const formik = useFormik({
        initialValues: { dcs: [getEmptyDC()] },
        validationSchema: Yup.object().shape({
            dcs: Yup.array().of(Yup.object().shape({
                dc_date: pastOrTodayDateValidation,
                store_id: Yup.string().required(c.required || 'Required'),
                customer_id: Yup.string().required(c.required || 'Required'),
                items: Yup.array().min(1, t.add_items_error || 'At least one item required')
            }))
        }),
        onSubmit: async (values) => {
            const toSubmit = values.dcs;

            // 1. Validation (matches web logic)
            for (let dcIdx = 0; dcIdx < toSubmit.length; dcIdx++) {
                const dc = toSubmit[dcIdx];
                if (dc.items.length === 0) {
                    Toast.show({ type: 'error', text1: `DC #${dcIdx + 1}: Please add at least one item.` });
                    return;
                }

                for (const it of dc.items) {
                    const soQty = Number(it.so_quantity || 0);
                    const deliveredQty = Number(it.delivered_quantity || 0);
                    const deliveryQty = Number(it.delivery_qty || 0);
                    const remaining = soQty - deliveredQty;
                    const availableStoreQuantity = Number(it.available_quantity || 0);

                    if (deliveryQty <= 0) {
                        Toast.show({
                            type: 'error',
                            text1: 'Invalid Quantity',
                            text2: `DC ${dcIdx + 1}: "${it.item_name}" qty must be > 0`
                        });
                        return;
                    }

                    if (deliveryQty > remaining) {
                        Toast.show({
                            type: 'error',
                            text1: 'Quantity Exceeded',
                            text2: `DC ${dcIdx + 1}: "${it.item_name}" exceeds remaining (${remaining})`
                        });
                        return;
                    }

                    if (!allowNegativeStockRef.current && deliveryQty > availableStoreQuantity) {
                        Toast.show({
                            type: 'error',
                            text1: 'Insufficient Stock',
                            text2: `DC ${dcIdx + 1}: "${it.item_name}" exceeds available store stock (${availableStoreQuantity})`
                        });
                        return;
                    }
                }
            }

            dispatch(setGlobalLoading(true));
            try {
                let okCount = 0;
                for (const dc of toSubmit) {
                    const payload = {
                        customer_id: dc.customer_id,
                        customer_name: dc.customer_name,
                        store_id: dc.store_id,
                        remarks: dc.remarks || "",
                        vehicle_no: dc.vehicle_no || "",
                        delivery_by: dc.delivery_by || "",
                        dc_date: dc.dc_date,
                        customer: dc.customer,
                        items: dc.items.map(it => {
                            const { errors, ...itemData } = it; // Remove errors object if present
                            return itemData;
                        }),
                        summary: dc.summary
                    };

                    const res = await dispatch(CreateDC(payload));
                    if (CreateDC.fulfilled.match(res)) {
                        okCount++;
                        const dc_id = res.payload.data?.header?.dc_id;
                        if (dc_id && dc.summary) {
                            const summaryPayload = formatSummaryPayload(dc.summary);
                            await dispatch(DCsummary({ dc_id, data: summaryPayload }));
                        }

                        // Persist draft boxes created on NewDeliveryChallanFormScreen
                        const draftPkgs = Array.isArray(dc.packages) ? dc.packages : [];
                        if (dc_id && draftPkgs.length > 0) {
                            try {
                                const itemRes = await getDeliveryChallanItems(dc_id);
                                const createdItems = Array.isArray(itemRes?.data)
                                    ? itemRes.data
                                    : (Array.isArray(itemRes?.data?.items) ? itemRes.data.items : []);
                                const bySoItem: Record<string, string> = {};
                                const byVariant: Record<string, string> = {};
                                createdItems.forEach((ci: any) => {
                                    if (ci.so_item_id) bySoItem[ci.so_item_id] = ci.dc_item_id;
                                    if (ci.variant_id && !byVariant[ci.variant_id]) byVariant[ci.variant_id] = ci.dc_item_id;
                                });
                                for (const pkg of draftPkgs) {
                                    const mappedItems = (pkg.items || [])
                                        .map((pi: any) => {
                                            const realDcItemId = (pi.so_item_id && bySoItem[pi.so_item_id])
                                                || (pi.variant_id && byVariant[pi.variant_id])
                                                || null;
                                            if (!realDcItemId) return null;
                                            return {
                                                dc_item_id: realDcItemId,
                                                qty: Number(pi.qty || 0),
                                                serial_codes: (pi.serial_codes || [])
                                                    .map((sc: any) => (typeof sc === 'object' ? sc.code : sc))
                                                    .filter(Boolean),
                                            };
                                        })
                                        .filter((x: any) => x && x.qty > 0);
                                    if (mappedItems.length > 0) {
                                        await createDcPackage(dc_id, {
                                            package_label: pkg.package_label || null,
                                            weight_kg: pkg.weight_kg !== undefined ? pkg.weight_kg : null,
                                            dimensions: pkg.dimensions || null,
                                            status: pkg.status || 'OPEN',
                                            remarks: pkg.remarks || null,
                                            items: mappedItems,
                                            swap_pairs: [],
                                        });
                                    }
                                }
                            } catch (pkgErr: any) {
                                console.error('Failed to save draft packages for DC:', pkgErr);
                                Toast.show({
                                    type: 'info',
                                    text1: 'Packaging Warning',
                                    text2: pkgErr?.response?.data?.message || 'DC created, but some boxes could not be saved.',
                                });
                            }
                        }
                    } else {
                        const error = res as any;
                        Toast.show({ type: 'error', text1: `DC Error: ${error?.payload || 'Unknown error'}` });
                        // Optionally break here if we don't want to proceed with other DCs
                    }
                }

                if (okCount === toSubmit.length) {
                    Toast.show({ type: 'success', text1: 'All Delivery Challans created successfully' });
                    router.replace(ROUTES.MAIN.DELIVERY_CHALLAN as any);
                } else if (okCount > 0) {
                    Toast.show({ type: 'info', text1: `Created ${okCount} of ${toSubmit.length} DCs` });
                }
            } finally {
                dispatch(setGlobalLoading(false));
            }
        }
    });

    const handlePopupSubmit = (selectedItems: any[]) => {
        if (popIndex === null) return;

        const currentDcs = formik.values.dcs;
        const dc = currentDcs[popIndex];
        const merged = [...dc.items];

        selectedItems.forEach(item => {
            const exIdx = merged.findIndex(m => m.so_item_id === item.so_item_id);
            if (exIdx === -1) {
                let so_quantity = parseFloat(item.ordered_quantity || 0);
                let discount_amt = 0, discount_type = item.discount_type, discount_value;
                if (discount_type == "fixed") {
                    discount_value = item.discount_value / so_quantity;
                } else {
                    discount_value = item.discount_value;
                }

                const newItem = {
                    product_image: item.product_image,
                    variant_image: item.variant_image,
                    variant_id: item.variant_id,
                    so_item_id: item.so_item_id,
                    so_id: item.so_id,
                    item_name: item.item_name || item.product_variant_name || item.variant_name || '',
                    price: Number(item.price || item.unit_price || 0),
                    so_quantity,
                    available_quantity: parseFloat(item.available_quantity || 0),
                    delivered_quantity: parseFloat(item.delivered_quantity || 0),
                    delivery_qty: 0,
                    discount_amt,
                    discount_type,
                    discount_value,
                    very_special_discount_amt: Number(item.very_special_discount_amt || 0),
                    very_special_discount_on: item.very_special_discount_on || item.so_very_special_discount_on || 'after_tax',
                    vip_discount_amt: Number(item.vip_discount_amt || 0),
                    so_vip_discount_amt: Number(item.so_vip_discount_amt ?? item.vip_discount_amt ?? 0),
                    item_count: Number(item.item_count || 1),
                    taxable_amt: 0,
                    igst_rate: Number(item.igst_rate || 0),
                    cgst_rate: Number(item.cgst_rate || 0),
                    sgst_rate: Number(item.sgst_rate || 0),
                    cgst_amt: Number(item.cgst_amt || 0),
                    igst_amt: Number(item.igst_amt || 0),
                    sgst_amt: Number(item.sgst_amt || 0),
                    total: Number(item.net_payable || 0),
                    uom_code: item.uom_code,
                    uom_id: item.uom_id,
                    hsn_code: item.hsn_code,
                    base_uom_code: item.base_uom_code,
                    is_decimal_allow: item.is_decimal_allow,
                    is_include_gst: item.is_include_gst,
                    so_number: item.so_number,
                };

                const calculated = calculateRow(newItem, allowNegativeStockRef.current);
                merged.push({ ...newItem, ...calculated });
            }
        });

        formik.setFieldValue(`dcs.${popIndex}.items`, merged);
        formik.setFieldValue(`dcs.${popIndex}.summary`, calculateSummary(merged));
        setPopIndex(null);
    };

    const handleItemChange = (dcIdx: number, itemIdx: number, field: string, value: any) => {
        const items = [...formik.values.dcs[dcIdx].items];
        const updatedItem = { ...items[itemIdx], [field]: value };
        const calculated = calculateRow(updatedItem, allowNegativeStockRef.current);
        items[itemIdx] = { ...updatedItem, ...calculated };

        formik.setFieldValue(`dcs.${dcIdx}.items`, items);
        formik.setFieldValue(`dcs.${dcIdx}.summary`, calculateSummary(items));
    };

    const handleItemDelete = (dcIdx: number, itemIdx: number) => {
        const items = formik.values.dcs[dcIdx].items.filter((_, i) => i !== itemIdx);
        formik.setFieldValue(`dcs.${dcIdx}.items`, items);
        formik.setFieldValue(`dcs.${dcIdx}.summary`, calculateSummary(items));
    };


    const gridColumns = useMemo(() => [
        { field: "image", header: t.image, required: true },
        { field: "item", header: t.item, required: true },
        { field: "so_number", header: t.so_number },
        { field: "available_quantity", header: t.store_qty },
        { field: "uom_code", header: c.uom },
        { field: "so_quantity", header: t.so_qty },
        { field: "delivered_quantity", header: t.delivered_qty },
        { field: "delivery_qty", header: t.delivery_qty },
        { field: "price", header: t.price },
        { field: "sub_total", header: t.sub_total },
        { field: "discount_amt", header: t.discount },
        { field: "taxable_amt", header: t.taxable_amt },
        { field: "sgst_amt", header: t.sgst },
        { field: "cgst_amt", header: t.cgst },
        { field: "igst_amt", header: t.igst },
        { field: "total", header: t.total, required: true }
    ].filter(Boolean), [t, c]);

    const storeOptions = useMemo(() => {
        return storeList.flatMap((group: any) =>
            group.items.map((item: any) => ({ label: `${group.label} - ${item.store_name}`, value: item.store_id }))
        );
    }, [storeList]);


    return (
        <PermissionGuard resource={permissionModule.DELIVERY_CHALLAN} action={permissionActions.ADD}>
            <PageContainer
                title={t.create_delivery_challan}
                onSubmit={formik.handleSubmit}
                isSubmitLoading={formik.isSubmitting}
                submitDisabled={formik.values.dcs.every(dc => dc.items.length === 0)}
                rightAction={
                    <TouchableOpacity
                        onPress={() => formik.setFieldValue('dcs', [...formik.values.dcs, getEmptyDC()])}
                        activeOpacity={0.75}
                        style={{
                            backgroundColor: selectedTheme.primary,
                            paddingHorizontal: 10,
                            height: 37,
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderRadius: 8
                        }}
                    >
                        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>{t.add_dc || '+ Add DC'}</Text>
                    </TouchableOpacity>
                }
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={{ flex: 1 }}
                    keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
                >
                    <ScrollView style={inventoryStyles.formScroll} contentContainerStyle={[inventoryStyles.formContent, { paddingBottom: 250 }]} keyboardShouldPersistTaps="handled">
                        {formik.values.dcs.map((dc, dcIdx) => {
                            return (
                                <Surface key={dcIdx} style={inventoryStyles.card} elevation={1}>
                                    {/* Compact header row: title | settings | add items | cancel */}
                                    <View style={dcStyles.cardHeader}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                                            <Text style={[inventoryStyles.cardTitle, { marginBottom: 0 }]}>{t.delivery_challan} #{dcIdx + 1}</Text>
                                        </View>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                            <TouchableOpacity
                                                onPress={() => dataTableRefs.current[dcIdx]?.showConfig?.()}
                                                style={{ padding: 4 }}
                                            >
                                                <MaterialCommunityIcons name="cog" size={22} color={selectedTheme.primary} />
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                onPress={() => setPopIndex(dcIdx)}
                                                disabled={!dc.store_id || !dc.customer_id}
                                                style={[
                                                    dcStyles.actionBtn,
                                                    { backgroundColor: (dc.store_id && dc.customer_id) ? selectedTheme.primary : '#CBD5E1' }
                                                ]}
                                            >
                                                <Text style={dcStyles.actionBtnText}>{t.add_dc_items || '+ Items'}</Text>
                                            </TouchableOpacity>
                                            {formik.values.dcs.length > 1 && (
                                                <TouchableOpacity onPress={() => {
                                                    const newDcs = formik.values.dcs.filter((_, i) => i !== dcIdx);
                                                    formik.setFieldValue('dcs', newDcs);
                                                }}>
                                                    <MaterialCommunityIcons name="close-circle" size={22} color={theme.colors.error} />
                                                </TouchableOpacity>
                                            )}
                                        </View>
                                    </View>

                                    <CommonDataTable
                                        gridName={GRID_NAMES.DC_ITEM_DETAILS_EDIT}
                                        data={dc.items}
                                        totalRecords={dc.items.length}
                                        gridColumns={gridColumns}
                                        scrollEnabled={false}
                                        showNewButton={false}
                                        newButtonLabel={t.add_dc_items}
                                        onNewPress={() => setPopIndex(dcIdx)}
                                        hideConfigButton={true}
                                        configRef={{
                                            get current() {
                                                return dataTableRefs.current[dcIdx];
                                            },
                                            set current(val) {
                                                dataTableRefs.current[dcIdx] = val;
                                            }
                                        }}
                                        renderCard={(item, itemIdx, config) => (
                                            <DCItemCard
                                                key={itemIdx}
                                                item={item}
                                                mode="add"
                                                onItemChange={(_, field, val) => handleItemChange(dcIdx, itemIdx, field, val)}
                                                onDelete={() => handleItemDelete(dcIdx, itemIdx)}
                                                config={config}
                                            />
                                        )}
                                        ListHeaderComponent={
                                            <View style={{ gap: theme.spacing.m, marginBottom: theme.spacing.m }}>
                                                <SimpliDateTimePicker
                                                    label={t.dc_date || 'DC Date'}
                                                    required
                                                    placeholder={t.select_dc_date || 'Select DC Date'}
                                                    value={dc.dc_date}
                                                    onChange={(val) => formik.setFieldValue(`dcs.${dcIdx}.dc_date`, val)}
                                                    maximumDate={new Date()}
                                                    dense={true}
                                                    containerStyle={{ marginBottom: 0 }}
                                                    outlineStyle={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
                                                    error={formik.touched.dcs?.[dcIdx]?.dc_date ? (formik.errors.dcs?.[dcIdx] as any)?.dc_date : undefined}
                                                />

                                                <CustomDropdown
                                                    label={t.store || 'Store'}
                                                    placeholder={t.select_store}
                                                    options={storeOptions}
                                                    value={dc.store_id}
                                                    onSelect={(val) => formik.setFieldValue(`dcs.${dcIdx}.store_id`, val)}
                                                    error={formik.touched.dcs?.[dcIdx]?.store_id && (formik.errors.dcs?.[dcIdx] as any)?.store_id}
                                                    searchable
                                                    dense={true}
                                                    containerStyle={{ marginVertical: 0 }}
                                                    style={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
                                                />

                                                <CommonCustomerSearch
                                                    mode="dropdown"
                                                    value={dc.customer}
                                                    onChange={(val: any) => {
                                                        formik.setFieldValue(`dcs.${dcIdx}.customer`, val);
                                                        formik.setFieldValue(`dcs.${dcIdx}.customer_id`, val?.customer_id);
                                                        formik.setFieldValue(`dcs.${dcIdx}.customer_name`, val?.customer_name);
                                                    }}
                                                    list={customersList}
                                                    placeholder={t.select_customer}
                                                    label={t.customer || 'Customer'}
                                                    error={formik.touched.dcs?.[dcIdx]?.customer_id && (formik.errors.dcs?.[dcIdx] as any)?.customer_id}
                                                    dense={true}
                                                />

                                                <TextInput
                                                    label={t.vehicle_no || 'Vehicle No'}
                                                    value={dc.vehicle_no}
                                                    onChangeText={(val) => formik.setFieldValue(`dcs.${dcIdx}.vehicle_no`, val)}
                                                    mode="outlined"
                                                    dense={true}
                                                    style={{ height: 38, backgroundColor: '#fff' }}
                                                    outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                                />

                                                <TextInput
                                                    label={t.delivery_by || 'Delivery By'}
                                                    value={dc.delivery_by}
                                                    onChangeText={(val) => formik.setFieldValue(`dcs.${dcIdx}.delivery_by`, val)}
                                                    mode="outlined"
                                                    dense={true}
                                                    style={{ height: 38, backgroundColor: '#fff' }}
                                                    outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                                />

                                                <TextInput
                                                    label={t.remarks || 'Remarks'}
                                                    value={dc.remarks}
                                                    onChangeText={(val) => formik.setFieldValue(`dcs.${dcIdx}.remarks`, val)}
                                                    mode="outlined"
                                                    dense={true}
                                                    style={{ height: 38, backgroundColor: '#fff' }}
                                                    outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                                />
                                            </View>
                                        }
                                        ListFooterComponent={
                                            dc.items.length > 0 ? (
                                                <View style={{ marginTop: theme.spacing.m }}>
                                                    <DcPackagingSection
                                                        isNew={true}
                                                        dcSingle={dc}
                                                        dcItems={dc.items}
                                                        localPackages={dc.packages || []}
                                                        onLocalPackagesChange={(nextPkgs) =>
                                                            formik.setFieldValue(`dcs.${dcIdx}.packages`, nextPkgs)
                                                        }
                                                    />
                                                </View>
                                            ) : null
                                        }
                                    />
                                </Surface>
                            );
                        })}
                    </ScrollView>
                </KeyboardAvoidingView>

                <AddDcItemModal
                    visible={popIndex !== null}
                    onClose={() => setPopIndex(null)}
                    onSubmit={handlePopupSubmit}
                    store_id={popIndex !== null ? String(formik.values.dcs[popIndex].store_id ?? '') : ''}
                    customer_id={popIndex !== null ? String(formik.values.dcs[popIndex].customer_id ?? '') : ''}
                    title={popIndex !== null ? `${t.add_dc_items} (DC ${popIndex + 1})` : ''}
                />
            </PageContainer>
        </PermissionGuard>
    );
};

const dcStyles = StyleSheet.create({
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: theme.spacing.s,
    },
    actionBtn: {
        paddingHorizontal: 8,
        height: 36,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 8,
    },
    actionBtnText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 12,
    },
});

export default NewDeliveryChallanFormScreen;
