import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';
import { currentScreenLangData, userTheme } from '@/src/store';
import { Utils } from '@services';
import { Badge, Divider, Surface } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ROUTES } from '@/src/constants/route-constants';
import PageContainer from '@/src/components/PageContainer';
import CommonDataTable from '@/src/components/CommonDataTable';
import { GRID_NAMES } from '@/src/constants/common-constants';
import AddPoItemModal from '../purchaseOrder/components/AddPoItemModal';
import QuotationItemCard from './components/QuotationItemCard';
import EditQuotationModal from './components/EditQuotationModal';
import {
    GetQuotationDetails,
    quotation_details,
    quotation_details_loading,
    SaveQuotation,
    GetQuotationItems,
    DeleteQuotationItem
} from './quotationSlice';
import { getVariantAllowUOM } from '../product/Variant/variantSlice';
import { setGlobalLoading } from '@/src/store/slices/themeSlice';
import { useCallback, useMemo } from 'react';
import { inventoryStyles } from '@/src/styles/inventory-styles';
import useImageUpload from '@/src/hooks/useImageUpload';
import CustomImageUpload from '@/src/components/CustomImageUpload';
import { CommonStyles } from '@/src/styles/common-styles';
import { files, GetFiles, makeFileEmpty } from '../grn/grnSlice';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
import PermissionGuard from '@/src/components/PermissionGuard';

const QuotationDetailsScreen = () => {
    const { id, mode: initialMode } = useLocalSearchParams();
    const dispatch = useDispatch();
    const router = useRouter();
    const t = useSelector(currentScreenLangData("purchase_enquiry"));

    const [mode, setMode] = useState<'view' | 'edit'>(initialMode === 'edit' ? 'edit' : 'view');
    const [items, setItems] = useState<any[]>([]);
    const [submitLoading, setSubmitLoading] = useState(false);
    const [saveAndConvertLoading, setSaveAndConvertLoading] = useState(false);
    const [itemPopUpFlag, setItemPopUpFlag] = useState(false);
    const [editQuotationVisible, setEditQuotationVisible] = useState(false);

    const quotationData = useSelector(quotation_details) as any;
    const isLoading = useSelector(quotation_details_loading);
    const selectedTheme = useSelector(userTheme);
    const c = useSelector(currentScreenLangData("common"));

    const quotationUploads = useSelector(files);
    const vendors = useMemo(() => Array.isArray(quotationData?.vendors) ? quotationData.vendors : [], [quotationData]);

    const { localImages, pickImages, removeLocalImage, handleUpload, clearLocalImages } = useImageUpload('quotation');
    const [backendImages, setBackendImages] = useState<any[]>([]);

    useEffect(() => {
        if (quotationUploads?.length > 0) {
            setBackendImages(quotationUploads);
        }
    }, [quotationUploads]);

    useEffect(() => {
        return () => {
            setBackendImages([]);
            clearLocalImages();
            dispatch(makeFileEmpty());
        };
    }, [id]);

    const handleBackendImageDeleteSuccess = (uploadId: number) => {
        setBackendImages(prev => prev.filter(img => img.upload_id !== uploadId));
    };

    const configColumns = useMemo(() => [
        { field: "item", header: t.item, required: true },
        { field: "uom", header: t.uom },
        { field: "qty", header: t.qty, required: true },
        { field: "price", header: t.price, required: true },
        { field: "sub_total", header: t.sub_total },
        { field: "gst", header: t.gst },
        { field: "total", header: t.total },
    ], [t]);

    const calculateAllItems = useCallback((currentItems: any[], vendorsList: any[] = vendors) => {
        return currentItems.map(row => {
            const qty = Number(row.quantity || 0);
            const gst_rate = Number(row.gst_rate || 0);

            const updatedVendors = (vendorsList || []).map((v: any) => {
                const vp = row.vendors?.find((x: any) => x.vendor_id === v.vendor_id) || {};
                const price = Number(vp.price || 0);
                const sub_total = qty * price;
                const gst_amt = (sub_total * gst_rate) / 100;
                const total = sub_total + gst_amt;
                return { ...vp, vendor_id: v.vendor_id, price, sub_total, gst_amt, total };
            });

            return {
                ...row,
                quantity: qty,
                vendors: updatedVendors,
            };
        });
    }, [vendors]);

    const getAllowUOM = async (variant_id: number) => {
        const res = await dispatch(getVariantAllowUOM(variant_id) as any);
        if (getVariantAllowUOM.fulfilled.match(res)) {
            const data = res?.payload?.data;
            return (data || []).map((uom: any) => ({
                uom_id: uom?.uom_id,
                uom_code: uom?.uom_code,
                uom_name: uom?.uom_name,
                is_decimal_allow: uom?.is_decimal_allow
            }));
        }
        return [];
    };

    const fetchItems = async (loadedVendors?: any[]) => {
        const vendorsToUse = loadedVendors || vendors;
        dispatch(setGlobalLoading(true));
        try {
            await dispatch(GetFiles({ type: "quotation", id: id as string }) as any);
            const res = await dispatch(GetQuotationItems(id as string) as any);
            if (GetQuotationItems.fulfilled.match(res)) {
                const apiItems = Array.isArray(res.payload?.data) ? res.payload.data : [];
                const normalizedItems = await Promise.all(
                    apiItems.map(async (it: any) => {
                        const qty = Number(it.quantity || 0);
                        const gst_rate = Number(it.gst_rate || 0);
                        let allowUoms = it?.allowUoms || [];
                        if (allowUoms?.length === 0) {
                            allowUoms = await getAllowUOM(it.variant_id);
                        }

                        return {
                            variant_id: it.variant_id,
                            hsn_code: it.hsn_code || '',
                            quotation_item_id: it.quotation_item_id,
                            product_variant_name: it.product_variant_name || it.variant_name || '',
                            item: it.product_variant_name || it.variant_name || '',
                            uom: it.uom_code || it.uom || '',
                            uom_code: it.uom_code || it.uom || '',
                            uom_id: it.uom_id || null,
                            quantity: qty,
                            gst_rate,
                            allowUoms: allowUoms || [],
                            vendors: Array.isArray(it.vendors)
                                ? it.vendors.map((v: any) => ({
                                    vendor_id: v.vendor_id,
                                    price: v.price !== undefined ? v.price : 0,
                                    sub_total: Number(v.sub_total || 0),
                                    gst_amt: Number(v.gst_amt || 0),
                                    total: Number(v.total || 0),
                                }))
                                : [],
                        };
                    })
                );
                setItems(calculateAllItems(normalizedItems, vendorsToUse));
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    useEffect(() => {
        const loadData = async () => {
            if (id) {
                dispatch(setGlobalLoading(true));
                try {
                    const detailsResult = await dispatch(GetQuotationDetails(id as string) as any);
                    let loadedVendors: any[] = [];
                    if (GetQuotationDetails.fulfilled.match(detailsResult)) {
                        const payloadData = detailsResult.payload?.data;
                        const header = Array.isArray(payloadData) ? payloadData[0] : payloadData;
                        loadedVendors = Array.isArray(header?.vendors) ? header.vendors : [];
                    }
                    await fetchItems(loadedVendors);
                } finally {
                    dispatch(setGlobalLoading(false));
                }
            }
        };
        loadData();
    }, [id]);

    // Recalculate items when vendors are loaded to ensure grid is correctly populated
    useEffect(() => {
        if (vendors.length > 0 && items.length > 0) {
            // Check if any item has empty vendors or mismatch with current vendors
            const needsUpdate = items.some(it => it.vendors.length !== vendors.length);
            if (needsUpdate) {
                setItems(calculateAllItems(items));
            }
        }
    }, [vendors, items.length, calculateAllItems]);

    const handleQtyChange = (rowIdx: number, value: any) => {
        if (mode === 'view') return;
        const updated = [...items];
        // Keep value as is (string) to allow decimal typing
        updated[rowIdx] = { ...updated[rowIdx], quantity: value, qty: value };
        setItems(calculateAllItems(updated));
    };

    const handleUomChange = (rowIdx: number, value: any) => {
        if (mode === 'view' || value == null) return;
        const updated = [...items];
        updated[rowIdx] = {
            ...updated[rowIdx],
            uom_id: value,
            quantity: 0,
        };
        setItems(calculateAllItems(updated));
    };

    const handleVendorPriceChange = (rowIdx: number, vendorId: string, value: any) => {
        if (mode === 'view') return;
        const updated = [...items];
        const row = { ...updated[rowIdx] };
        const vendorsArr = Array.isArray(row.vendors) ? [...row.vendors] : [];
        const idx = vendorsArr.findIndex((v: any) => v.vendor_id === vendorId);

        if (idx === -1) {
            vendorsArr.push({ vendor_id: vendorId, price: value });
        } else {
            vendorsArr[idx] = { ...vendorsArr[idx], price: value };
        }

        row.vendors = vendorsArr;
        updated[rowIdx] = row;
        setItems(calculateAllItems(updated));
    };

    const setDataInItems = (data: any) => {
        const dataArray = Array.isArray(data) ? data : [data];
        let updatedItems = [...items];

        dataArray.forEach((item) => {
            const index = updatedItems.findIndex(
                (existingItem) => existingItem.variant_id === item.variant_id
            );

            if (index !== -1) {
                updatedItems[index] = {
                    ...updatedItems[index],
                    quantity: Number(updatedItems[index].quantity) + 1,
                };
            } else {
                const defaultVendors = vendors.map((v: any) => ({ vendor_id: v.vendor_id, price: 0, total: 0 }));
                updatedItems = [
                    ...updatedItems,
                    {
                        quotation_item_id: null,
                        variant_id: item.variant_id,
                        product_variant_name: item.product_variant_name || item.variant_name || '',
                        item: item.product_variant_name || item.variant_name || '',
                        uom_code: item.uom_code || item.uom || '-',
                        uom: item.uom_code || item.uom || '-',
                        uom_id: item.uom_id || item.base_uom_id || null,
                        quantity: 0,
                        gst_rate: item.gst_rate,
                        vendors: defaultVendors,
                        allowUoms: item.allowUoms,
                        hsn_code: item.hsn_code
                    }
                ];
            }
        });

        setItems(calculateAllItems(updatedItems));
    };

    const handleItemDelete = async (rowData: any, index: number) => {
        if (!rowData.quotation_item_id) {
            const updatedItems = items.filter((_, i) => i !== index);
            setItems(updatedItems);
        } else {
            dispatch(setGlobalLoading(true));
            const result = await dispatch(DeleteQuotationItem(rowData.quotation_item_id) as any);
            dispatch(setGlobalLoading(false));
            if (DeleteQuotationItem.fulfilled.match(result)) {
                const updatedItems = items.filter(item => item.quotation_item_id != rowData.quotation_item_id);
                setItems(updatedItems);
            }
        }
    };

    const vendorTotals = useMemo(() => {
        return vendors.map((v: any) => {
            let total = 0;
            items.forEach((row) => {
                const vp = row.vendors?.find((x: any) => x.vendor_id === v.vendor_id);
                total += Number(vp?.total || 0);
            });
            return {
                vendor_id: v.vendor_id,
                vendor_name: v.vendor_name || v.name || '',
                total
            };
        });
    }, [vendors, items]);

    const submitValidation = !items.length || items.some(item => Number(item.quantity) === 0);

    const handleSave = async () => {
        if (!id) return;
        setSubmitLoading(true);
        try {
            const res = await dispatch(SaveQuotation({ id: id as string, data: { items } }) as any);
            if (SaveQuotation.fulfilled.match(res)) {
                await handleUpload(id as string);
                if (router.canGoBack()) {
                    router.back();
                } else {
                    router.replace(ROUTES.MAIN.PURCHASE_ENQUIRY as any);
                }
            }
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleSaveAndConvert = async () => {
        if (!id) return;
        setSaveAndConvertLoading(true);
        try {
            const res = await dispatch(SaveQuotation({ id: id as string, data: { items } }) as any);
            if (SaveQuotation.fulfilled.match(res)) {
                await handleUpload(id as string);
                router.push({ pathname: ROUTES.MAIN.CONVERT_TO_PO as any, params: { id } });
            }
        } finally {
            setSaveAndConvertLoading(false);
        }
    };

    if (isLoading && !quotationData?.quotation_id) {
        return (
            <View style={styles.loadingContainer}>
                <Text>{t.loading || 'Loading...'}</Text>
            </View>
        );
    }

    return (
        <PermissionGuard resource={permissionModule.PURCHASE_ENQUIRY} action={permissionActions.VIEW}>
            <PageContainer
                title={`#${quotationData?.quotation_no || ''}`}
                rightAction={
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        {mode === 'view' && quotationData?.config?.edit && hasPermission(permissionModule.PURCHASE_ENQUIRY, permissionActions.EDIT) && (
                            <TouchableOpacity onPress={() => setMode('edit')}>
                                <MaterialCommunityIcons name="pencil-outline" size={24} color={theme.colors.primary} />
                            </TouchableOpacity>
                        )}
                        {mode === 'edit' && hasPermission(permissionModule.PURCHASE_ENQUIRY, permissionActions.EDIT) && (
                            <>
                                {!quotationData?.po_id && !quotationData?.config?.reason && hasPermission(permissionModule.PURCHASE_ENQUIRY, permissionActions.CONVERT_TO_PO) && (
                                    <TouchableOpacity
                                        onPress={handleSaveAndConvert}
                                        disabled={submitValidation || submitLoading || saveAndConvertLoading}
                                        style={[styles.headerButton, { backgroundColor: selectedTheme.primary, opacity: (submitValidation || submitLoading || saveAndConvertLoading) ? 0.6 : 1, flexDirection: 'row', alignItems: 'center', gap: 6 }]}
                                    >
                                        <MaterialCommunityIcons name="file-replace-outline" size={18} color="#fff" />
                                  
                                    </TouchableOpacity>
                                )}
                                <TouchableOpacity
                                    onPress={handleSave}
                                    disabled={submitValidation || submitLoading || saveAndConvertLoading}
                                    style={[styles.headerButton, { backgroundColor: selectedTheme.primary, opacity: (submitValidation || submitLoading || saveAndConvertLoading) ? 0.6 : 1 }]}
                                >
                                    <Text style={styles.headerButtonText}>{c.submit || 'Submit'}</Text>
                                </TouchableOpacity>
                            </>
                        )}
                        {mode === 'view' && !quotationData?.po_id && !quotationData?.config?.reason && hasPermission(permissionModule.PURCHASE_ENQUIRY, permissionActions.CONVERT_TO_PO) && (
                            <TouchableOpacity
                                onPress={handleSaveAndConvert}
                                disabled={submitValidation || submitLoading}
                                style={{ opacity: (submitValidation || submitLoading) ? 0.6 : 1 }}
                            >
                                <MaterialCommunityIcons name="file-replace-outline" size={24} color={selectedTheme.primary} />
                            </TouchableOpacity>
                        )}
                    </View>
                }>
                <CommonDataTable
                    gridName={mode === 'edit' ? GRID_NAMES.QUOTATION_ITEM_DETAILS_EDIT : GRID_NAMES.QUOTATION_ITEM_DETAILS_VIEW}
                    data={items}
                    totalRecords={items.length}
                    loading={isLoading}
                    gridColumns={configColumns}
                    renderCard={(item, index, config) => (
                        <QuotationItemCard
                            key={index}
                            item={item}
                            vendors={vendors}
                            mode={mode}
                            onQtyChange={(val) => handleQtyChange(index, val)}
                            onUomChange={(val) => handleUomChange(index, val)}
                            onVendorPriceChange={(vId, val) => handleVendorPriceChange(index, vId, val)}
                            onDelete={() => handleItemDelete(item, index)}
                            config={config}
                        />
                    )}
                    onNewPress={() => setItemPopUpFlag(true)}
                    newButtonLabel={t.add_item || 'Add Item'}
                    showNewButton={mode === 'edit' && !!quotationData?.store_id && !!vendors.length}
                    refreshing={isLoading}
                    onRefresh={() => {
                        dispatch(GetQuotationDetails(id as string) as any);
                        fetchItems();
                    }}
                    ListHeaderComponent={
                        <>
                            <Surface style={styles.headerCard} elevation={1}>
                                <View style={styles.headerTop}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.billToLabel}>{t.bill_to || 'Bill To'}</Text>
                                        <Text style={styles.storeName}>{quotationData?.store_name || 'N/A'}</Text>
                                    </View>
                                    <View style={styles.statusSection}>
                                        {quotationData?.status ? <Text style={[inventoryStyles.badge, inventoryStyles[`badge-2`] as any]}>
                                            {quotationData?.status}
                                        </Text> : <Text style={[inventoryStyles.badge, inventoryStyles[`badge-4`] as any]}>
                                            {t.converted_to_po}
                                        </Text>}
                                        {mode === 'edit' && items.length === 0 && (
                                            <TouchableOpacity onPress={() => setEditQuotationVisible(true)} style={{ marginTop: 8 }}>
                                                <MaterialCommunityIcons name="pencil-outline" size={20} color={selectedTheme.primary} />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                </View>

                                <View style={styles.addressBlock}>
                                    <Text style={styles.addressText}>
                                        {[
                                            quotationData?.billing_street,
                                            quotationData?.billing_street_line2,
                                            quotationData?.billing_city,
                                            [quotationData?.billing_state, quotationData?.billing_pincode].filter(Boolean).join("-")
                                        ].filter(Boolean).join(", ") || "N/A"}
                                    </Text>
                                    <Text style={styles.contactText}>{t.phone || 'Phone'}: {quotationData.billing_phone || "N/A"}</Text>
                                    <Text style={styles.contactText}>{t.gstin || 'GSTIN'}: {quotationData?.store_gstin || "N/A"}</Text>
                                </View>

                                <Divider style={styles.divider} />

                                <View style={styles.headerGrid}>
                                    <View style={styles.gridItem}>
                                        <Text style={styles.label}>{t.quotation_date || t.created_date || 'Date'}</Text>
                                        <Text style={styles.value}>{Utils.DateFormate(quotationData?.quotation_date, "DD/MM/YYYY")}</Text>
                                    </View>
                                    <View style={styles.gridItem}>
                                        <Text style={styles.label}>{t.created_by || 'Created By'}</Text>
                                        <Text style={styles.value}>{quotationData?.created_by_name || 'N/A'}</Text>
                                    </View>
                                    <View style={styles.gridItem}>
                                        <Text style={styles.label}>{c.financial_year || 'Financial Year'}</Text>
                                        <Text style={styles.value}>{quotationData?.fy_name || 'N/A'}</Text>
                                    </View>
                                    {quotationData?.po_id && (
                                        <View style={styles.gridItem}>
                                            <Text style={styles.label}>{t.po_number || 'PO'}</Text>
                                            <TouchableOpacity
                                                onPress={() => router.push(`${ROUTES.MAIN.PURCHASE_FORM}?id=${quotationData.po_id}` as any)}
                                            >
                                                <Text style={[styles.value, { color: theme.colors.primary, textDecorationLine: 'underline' }]}>
                                                    {quotationData.po_number}
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                    )}
                                </View>
                            </Surface>
                        </>
                    }
                    ListFooterComponent={
                        <View style={{ paddingHorizontal: 16, paddingBottom: 40 }}>
                            {/* Summary Section */}
                            {vendorTotals.length > 0 && (
                                <View style={styles.summaryContainer}>
                                    <Text style={styles.summaryTitle}>{t.summary || 'Summary'}</Text>
                                    {vendorTotals.map((v: any) => (
                                        <View key={v.vendor_id} style={styles.summaryRow}>
                                            <Text style={styles.summaryLabel}>{v.vendor_name}</Text>
                                            <Text style={styles.summaryValue}>{Utils.RupeesDisplay(v.total)}</Text>
                                        </View>
                                    ))}
                                </View>
                            )}

                            {/* Attachment Section */}
                            <Surface style={CommonStyles.formCard} elevation={1}>
                                <CustomImageUpload
                                    backendImages={backendImages}
                                    localImages={localImages}
                                    onPickImages={pickImages}
                                    onRemoveLocal={removeLocalImage}
                                    onBackendDeleteSuccess={handleBackendImageDeleteSuccess}
                                    limit={10}
                                    title={c.attachments || 'Attachments'}
                                    disabled={mode === 'view'}
                                />
                            </Surface>
                        </View>
                    }
                />

                <AddPoItemModal
                    visible={itemPopUpFlag}
                    title={t.add_item || 'Add Item'}
                    onClose={() => setItemPopUpFlag(false)}
                    onSubmit={setDataInItems}
                    store_id={quotationData?.store_id}
                />

                <EditQuotationModal
                    visible={editQuotationVisible}
                    onClose={() => setEditQuotationVisible(false)}
                    quotationData={quotationData}
                />
            </PageContainer>
        </PermissionGuard>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.surface,
    },
    content: {
        flex: 1,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerCard: {
        margin: 16,
        padding: 16,
        backgroundColor: '#fff',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        elevation: 1,
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 16,
    },
    billToLabel: {
        fontSize: 11,
        fontWeight: '800',
        color: '#94A3B8',
        textTransform: 'uppercase',
        marginBottom: 4,
    },
    storeName: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1E293B',
    },
    statusSection: {
        alignItems: 'flex-end',
    },
    badge: {
        height: 24,
        paddingHorizontal: 8,
        borderRadius: 12,
    },
    headerGrid: {
        flexDirection: 'row',
        gap: 16,
        marginTop: 8,
    },
    gridItem: {
        flex: 1,
    },
    label: {
        fontSize: 11,
        color: '#64748B',
        fontWeight: '600',
        marginBottom: 2,
    },
    value: {
        fontSize: 14,
        color: '#1E293B',
        fontWeight: '600',
    },
    poLink: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 16,
        padding: 8,
        backgroundColor: '#F0F9FF',
        borderRadius: 8,
        gap: 8,
    },
    poLinkText: {
        fontSize: 14,
        fontWeight: '700',
        color: theme.colors.primary,
    },
    summaryContainer: {
        backgroundColor: '#F1F5F9',
        padding: 16,
        borderRadius: 12,
        marginTop: 16,
        marginBottom: 16,
    },
    summaryTitle: {
        fontSize: 14,
        fontWeight: '800',
        color: theme.colors.secondary,
        marginBottom: 12,
        textTransform: 'uppercase',
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
        gap: 16,
    },
    summaryLabel: {
        fontSize: 14,
        color: '#64748B',
        flex: 1,
        flexShrink: 1,
    },
    summaryValue: {
        fontSize: 14,
        fontWeight: '700',
        color: '#1E293B',
    },
    actions: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 24,
    },
    posButton: {
        flex: 1,
        height: 48,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 2,
    },
    posButtonText: {
        color: '#fff',
        fontSize: 15,
        fontWeight: '700',
    },
    sectionLabel: {
        fontSize: 14,
        fontWeight: '700',
        color: '#475569',
    },
    addressBlock: {
        marginTop: 4,
        gap: 2,
    },
    addressText: {
        fontSize: 13,
        color: '#475569',
        lineHeight: 18,
    },
    contactText: {
        fontSize: 12,
        color: '#64748B',
        fontWeight: '500',
    },
    divider: {
        marginVertical: 12,
        backgroundColor: '#E2E8F0',
    },
    headerActions: {
        flexDirection: 'row',
        gap: 8,
    },
    headerButton: {
        paddingHorizontal: 12,
        paddingVertical: 9,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerButtonText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '700',
    }
});

export default QuotationDetailsScreen;
