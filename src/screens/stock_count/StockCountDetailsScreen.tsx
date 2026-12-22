import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { View, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Surface, TextInput } from 'react-native-paper';
import Toast from 'react-native-toast-message';

import PageContainer from '@components/PageContainer';
import { AppText as Text } from '@components/AppText';
import { AppDispatch, currentScreenLangData, setGlobalLoading, userTheme } from '@store';
import { theme } from '@theme';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { Utils } from '@/src/services';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import CustomDropdown from '@components/CustomDropdown';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import { GRID_NAMES } from '@constants/common-constants';

import {
    getSingleStockCounting,
    single_stock_counting,
    single_stock_counting_loading,
    upsertStockCountingItem,
    FinalizeStockCounting,
    deleteStockCountingItemById,
} from './stock_countSlice';
import { GetConvertedQuantity } from '../uom/uomSlice';
import { getVariantAllowUOM } from '../product/Variant/variantSlice';

import StockCountItemCard from './components/StockCountItemCard';
import AddStockCountingItemModal from './components/AddStockCountingItemModal';
import StockCountActivityModal from './components/StockCountActivityModal';
import NewStockCountForm from './components/NewStockCountForm';
import DataTableImage from '@/src/components/DataTableImage';
import { useImagePreview } from '@/src/hooks/useImagePreview';
import ImagePreviewModal from '@/src/components/ImagePreviewModal';
interface StockCountDetailsScreenProps {
    id?: string;
    mode?: 'view' | 'edit' | 'add';
}

const StockCountDetailsScreen: React.FC<StockCountDetailsScreenProps> = ({ id, mode = 'view' }) => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { hasPermission } = usePermission();
    const selectedTheme = useSelector(userTheme)
    const t = useSelector(currentScreenLangData("stock_counting")) as any;
    const c = useSelector(currentScreenLangData("common")) as any;
    const { imagePreview, handleImageClick, closeImagePreview } = useImagePreview();

    const singleData = useSelector(single_stock_counting);
    const loading = useSelector(single_stock_counting_loading);

    const [isEdit, setIsEdit] = useState(mode === 'edit');
    const [items, setItems] = useState<any[]>([]);
    const [addModalVisible, setAddModalVisible] = useState(false);
    const [activityVisible, setActivityVisible] = useState(false);
    const [headerExpanded, setHeaderExpanded] = useState(false);
    const [fieldValidationErrors, setFieldValidationErrors] = useState<any>({});

    const debounceTimerRef = useRef<any>(null);

    const getAllowUOM = async (variant_id: any) => {
        const res = await dispatch(getVariantAllowUOM(variant_id));
        if (getVariantAllowUOM.fulfilled.match(res)) {
            const data = res?.payload?.data;
            const allowUoms = (data || []).map((uom: any) => ({
                uom_id: uom?.uom_id,
                uom_code: uom?.uom_code,
                uom_name: uom?.uom_name,
                is_decimal_allow: uom?.is_decimal_allow
            }));
            return allowUoms;
        }
        return [];
    }

    const loadData = useCallback(async () => {
        if (mode === 'add') return;
        dispatch(setGlobalLoading(true));
        try {
            if (id) {
                const res = await dispatch(getSingleStockCounting(id));
                if (getSingleStockCounting.fulfilled.match(res)) {
                    const data = res.payload?.data;
                    if (data?.items) {
                        const hydratedItems = await Promise.all(data.items.map(async (it: any) => {
                            let allowUoms = it.allowUoms || [];
                            if (allowUoms.length === 0) {
                                allowUoms = await getAllowUOM(it.variant_id);
                            }
                            return {
                                ...it,
                                item_remarks: it.remarks || "",
                                physical_qty: Number(it.physical_qty || 0),
                                converted_qty: Number(it.converted_qty || it.physical_qty || 0),
                                difference: Number(it.difference || 0),
                                allowUoms: allowUoms || []
                            };
                        }));
                        setItems(hydratedItems);
                    }
                }
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [id, mode, dispatch]);

    useEffect(() => {
        loadData();
        return () => {
            if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        };
    }, [loadData]);

    const handleItemChange = async (rowData: any, field: string, value: any) => {
        const index = items.findIndex(it => it.store_stock_id === rowData.store_stock_id);
        if (index === -1) return;

        const updatedItems = [...items];
        const item = { ...updatedItems[index], [field]: value };

        if (field === 'uom_id') {
            item.physical_qty = 0;
            item.difference = 0 - Number(item.stock_qty || 0);
        }

        updatedItems[index] = item;
        setItems(updatedItems);

        if (field === 'physical_qty' || field === 'uom_id') {
            if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
            debounceTimerRef.current = setTimeout(async () => {
                const uomId = field === 'uom_id' ? value : item.uom_id || item.base_uom_id;
                const qty = field === 'physical_qty' ? value : item.physical_qty;

                const res = await dispatch(GetConvertedQuantity({
                    id: uomId,
                    data: { quantity: qty, variant_id: item.variant_id }
                }));

                if (GetConvertedQuantity.fulfilled.match(res)) {
                    const convQty = res.payload?.data?.quantity || 0;
                    setItems(prev => {
                        const next = [...prev];
                        const idx = next.findIndex(it => it.store_stock_id === rowData.store_stock_id);
                        if (idx !== -1) {
                            next[idx] = {
                                ...next[idx],
                                converted_qty: convQty,
                                difference: convQty - Number(next[idx].stock_qty || 0)
                            };
                        }
                        return next;
                    });
                }
            }, 100);
        }
    };

    const handleDeleteItem = async (storeStockId: string) => {
        const index = items.findIndex(it => it.store_stock_id === storeStockId);
        if (index === -1) return;

        const item = items[index];
        if (item.stock_count_item_id) {
            const res = await dispatch(deleteStockCountingItemById(item.stock_count_item_id));
            if (deleteStockCountingItemById.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Item deleted successfully' });
                setItems(prev => prev.filter(it => it.store_stock_id !== storeStockId));
            }
        } else {
            setItems(prev => prev.filter(it => it.store_stock_id !== storeStockId));
        }
    };

    const handleSave = async (verify = false) => {
        if (items.length === 0) {
            Toast.show({ type: 'info', text1: 'No items to save' });
            return;
        }

        const invalid = items.some(it => {
            const difference = (it.converted_qty || 0) - (it.stock_qty || 0);
            return difference < 0 && !it.item_remarks?.trim();
        });
        if (invalid) {
            Toast.show({ type: 'error', text1: 'Remarks required for negative difference items' });
            return;
        }

        dispatch(setGlobalLoading(true));
        try {
            const payload = {
                items: items.map(it => ({
                    stock_count_item_id: it.stock_count_item_id,
                    variant_id: it.variant_id,
                    store_stock_id: it.store_stock_id,
                    vendor_id: it.vendor_id || 0,
                    uom_id: it.uom_id || it.base_uom_id,
                    purchase_price: Number(it.purchase_price || 0),
                    stock_qty: Number(it.stock_qty || 0),
                    physical_qty: Number(it.physical_qty || 0),
                    converted_qty: Number(it.converted_qty || 0),
                    remarks: it.item_remarks || "",
                    difference: it?.difference || 0
                }))

            };

            const res: any = await dispatch(upsertStockCountingItem({ id: id || 0, data: payload }));
            if (upsertStockCountingItem.fulfilled.match(res)) {
                if (verify) {
                    const vRes = await dispatch(FinalizeStockCounting(id || 0));
                    if (FinalizeStockCounting.fulfilled.match(vRes)) {
                        Toast.show({ type: 'success', text1: 'Stock Count Verified' });
                        router.back();
                    } else {
                        Toast.show({ type: 'error', text1: String(vRes.payload || 'Failed to verify') });
                    }
                } else {
                    Toast.show({ type: 'success', text1: 'Stock Count Saved' });
                    router.back();
                }
            } else {
                const errorMessage = typeof res.payload == "string" ? res.payload : res?.payload?.message || "Failed to save stock count";
                Toast.show({ type: 'error', text1: errorMessage });
            }
        } catch (error: any) {
            const errorMessage = typeof error == "string" ? error : error?.message || "Failed to save stock count";
            Toast.show({ type: 'error', text1: errorMessage });

        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const columns: GridField[] = [
        {
            field: "image",
            header: t.sc_image,
            isImage: true,
            body: (item: any) => {
                const images = [...(item.variant_image || []), ...(item.product_image || [])];
                return (
                    <DataTableImage
                        images={images}
                        onPress={() => handleImageClick(images)}
                    />
                );
            },
        },
        {
            field: "product_name",
            header: t.product_name,
            isTitle: true,
            required: true,
            body: (row) => (
                <View>
                    <Text>{row.product_variant_name}</Text>
                    <Text variant="caption" style={{ color: '#64748B' }}>({row.hsn_code || 'N/A'})</Text>
                </View>
            )
        },
        {
            field: "vendor",
            header: t.vendor,
            body: (row) => (
                <Text>{row.vendor_name || '-'}</Text>
            )
        },
        { field: "purchase_price", header: t.purchase_price, body: (rowData) => <Text>{Utils.RupeesDisplay(rowData.purchase_price)}</Text> },
        {
            field: "stock_qty", header: t.stock_qty, body: (rowData) => {
                return <Text>
                    {Utils.QUANTITY_DECIMAL(rowData.stock_qty)} {rowData.base_uom_code}
                </Text>
            }
        },
        { field: "uom_code", header: c.uom },
        {
            field: "physical_qty", header: t.physical_qty, required: true, body: (rowData) => {
                return (
                    rowData.physical_qty > 0 ?
                        <Text>
                            {Utils.QUANTITY_DECIMAL(rowData.physical_qty)} {rowData.uom_code}
                        </Text> : <Text>
                            0.00 {rowData.uom_code}
                        </Text>
                )
            }
        },
        {
            field: "difference", header: t.difference, body: (rowData) => (
                <Text style={{
                    color: (rowData?.difference) > 0 ? 'green' :
                        (rowData?.difference) < 0 ? 'red' : 'black',
                    fontWeight: 'bold'
                }}>
                    {(rowData?.difference) > 0 ? '+' : ''}
                    {Utils.QUANTITY_DECIMAL(rowData?.difference)} {rowData.base_uom_code}
                </Text>
            )
        },
        { field: "remarks", header: t.item_remarks, required: true },
    ];
    const gridColumns = [
        { field: "image", header: t.image },
        { field: "product_name", header: t.product_name, required: true },
        { field: "vendor", header: t.vendor },
        { field: "purchase_price", header: t.purchase_price },
        { field: "stock_qty", header: t.stock_qty },
        { field: "uom", header: c.uom },
        { field: "physical_qty", header: t.physical_qty, required: true },
        { field: "difference", header: t.difference },
        { field: "remarks", header: t.remarks, required: true },
    ];
    if (mode === 'add') {
        return <NewStockCountForm />;
    }

    const data = singleData || {};
    const config = (singleData as any)?.config || {};

    const isEditable = data && (config?.edit || false) && mode !== "view";
    const isVerified = data && (config?.verify || false);
    const canEdit = hasPermission(permissionModule.STOCK_COUNTING, permissionActions.EDIT);
    const canVerify = hasPermission(permissionModule.STOCK_COUNTING, permissionActions.VERIFY);

    return (
        <PageContainer
            title={(singleData as any)?.sc_number || 'Stock Count'}
            rightAction={
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                    {config.activity && (
                        <TouchableOpacity onPress={() => setActivityVisible(true)}>
                            <MaterialCommunityIcons name="clock-outline" size={24} color={theme.colors.onSurface} />
                        </TouchableOpacity>
                    )}
                    {isEdit && !isVerified && canEdit && items.length > 0 && (
                        <>
                            <TouchableOpacity
                                onPress={() => handleSave(false)}
                                style={[localStyles.button, { backgroundColor: selectedTheme.primary }]}
                            >
                                <Text style={localStyles.buttonText}>{c.save || 'Save'}</Text>
                            </TouchableOpacity>
                            {canVerify && (
                                <TouchableOpacity
                                    onPress={() => handleSave(true)}
                                    style={[localStyles.button, { backgroundColor: selectedTheme.primary }]}
                                >
                                    <Text style={localStyles.buttonText}>{t.save_verify || 'Save & Verify'}</Text>
                                </TouchableOpacity>
                            )}
                        </>
                    )}
                    {!isEdit && !isVerified && canVerify && (
                        <TouchableOpacity
                            onPress={() => handleSave(true)}
                            style={[localStyles.button, { backgroundColor: selectedTheme.primary }]}
                        >
                            <Text style={localStyles.buttonText}>{t.verify || 'Verify'}</Text>
                        </TouchableOpacity>
                    )}
                </View>
            }
        >
            <CommonDataTable
                gridName={isEdit ? GRID_NAMES.STOCK_COUNT_DETAILS_EDIT : GRID_NAMES.STOCK_COUNT_DETAILS_VIEW}
                data={items}
                totalRecords={items.length}
                loading={loading}
                gridColumns={!isEdit ? columns : gridColumns}
                renderCard={isEdit ? (item, index, config) => (
                    <StockCountItemCard
                        item={item}
                        mode="edit"
                        onItemChange={(field, val) => handleItemChange(item, field, val)}
                        onDelete={() => handleDeleteItem(item.store_stock_id)}
                        config={config}
                        gridColumns={gridColumns}
                    />
                ) : undefined}
                onNewPress={() => setAddModalVisible(true)}
                newButtonLabel={t.add_items}
                showNewButton={isEdit}
                refreshing={loading}
                onRefresh={() => loadData()}
                ListFooterComponent={isEdit ? <View style={{ height: 300 }} /> : undefined}
                ListHeaderComponent={
                    <Surface style={styles.headerCard} elevation={1}>
                        <View style={styles.infoCardHeader}>
                            <View>
                                <Text style={styles.infoCardTitle}>{(data as any)?.sc_number}</Text>
                                <Text style={styles.infoCardSubtitle}>{(data as any)?.store_name}</Text>
                            </View>
                            <Text style={[styles.badge, (styles as any)[`badge-${config.severity || 1}`]]}>
                                {(data as any)?.stock_count_status_name}
                            </Text>
                        </View>

                        <TouchableOpacity
                            style={styles.toggleBtn}
                            onPress={() => setHeaderExpanded(!headerExpanded)}
                        >
                            <Text style={styles.toggleText}>{headerExpanded ? (t.hide_details || c.hide_details || 'Hide Details') : (t.show_details || c.show_details || 'Show Details')}</Text>
                            <MaterialCommunityIcons name={headerExpanded ? 'chevron-up' : 'chevron-down'} size={20} color={theme.colors.primary} />
                        </TouchableOpacity>

                        {headerExpanded && (
                            <View style={{ marginTop: 16 }}>
                                <View style={styles.gridRow}>
                                    <View style={styles.gridCol}>
                                        <Text style={styles.addressLabel}>{t.sc_start_date}</Text>
                                        <Text style={styles.headerValue}>{Utils.DateFormate((data as any)?.stock_count_date)}</Text>
                                    </View>
                                    <View style={styles.gridCol}>
                                        <Text style={styles.addressLabel}>{t.remarks}</Text>
                                        <Text style={styles.headerValue}>{(data as any)?.remarks || 'N/A'}</Text>
                                    </View>
                                </View>
                                <View style={[styles.gridRow, { marginTop: 12 }]}>
                                    <View style={styles.gridCol}>
                                        <Text style={styles.addressLabel}>{t.created_by}</Text>
                                        <Text style={styles.headerValue}>{(data as any)?.created_by_name}</Text>
                                    </View>
                                    {(data as any)?.stock_count_verified_date && <View style={styles.gridCol}>
                                        <Text style={styles.addressLabel}>{t.sc_verified_by}</Text>
                                        <Text style={styles.headerValue}>{(data as any)?.verified_by_name}</Text>
                                    </View>}
                                </View>
                                {(data as any)?.stock_count_verified_date && <View style={[styles.gridRow, { marginTop: 12 }]}>
                                    <View style={styles.gridCol}>
                                        <Text style={styles.addressLabel}>{t.sc_verified_date}</Text>
                                        <Text style={styles.headerValue}>{Utils.DateFormate((data as any)?.stock_count_verified_date, "DD/MM/YYYY hh:mm A") || "N/A"}</Text>
                                    </View>
                                </View>}
                                {(data as any)?.assign_to_name && <View style={[styles.gridRow, { marginTop: 12 }]}>
                                    <View style={styles.gridCol}>
                                        <Text style={styles.addressLabel}>{t.assign_for_approve}</Text>
                                        <Text style={styles.headerValue}>{(data as any)?.assign_to_name || t.not_assigned}</Text>
                                    </View>
                                </View>}
                            </View>
                        )}
                    </Surface>
                }
            />

            <AddStockCountingItemModal
                visible={addModalVisible}
                onClose={() => setAddModalVisible(false)}
                onSubmit={(newItems) => {
                    const existingIds = new Set(items.map(it => it.store_stock_id));
                    const filtered = newItems.filter(it => {
                        if (existingIds.has(it.store_stock_id)) {
                            Toast.show({ type: 'info', text1: `${it.product_variant_name} already exists` });
                            return false;
                        }
                        return true;
                    });
                    if (filtered.length > 0) {
                        setItems(prev => [...prev, ...filtered]);
                    }
                }}
                store_id={(singleData as any)?.store_id}
            />

            <StockCountActivityModal
                visible={activityVisible}
                onClose={() => setActivityVisible(false)}
                stockCountId={id || ""}
            />

            <ImagePreviewModal
                visible={imagePreview.visible}
                images={imagePreview.images}
                currentIndex={imagePreview.index}
                onClose={closeImagePreview}
            />
        </PageContainer>
    );
};

const localStyles = StyleSheet.create({
    listTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#475569',
    },
    button: {
        paddingHorizontal: 12,
        paddingVertical: 9,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: 10,
    },
    buttonText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 13,
    },
});

export default StockCountDetailsScreen;
