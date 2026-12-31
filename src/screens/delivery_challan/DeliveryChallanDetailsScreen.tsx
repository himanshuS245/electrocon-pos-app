import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import { Badge, Divider, Surface, Checkbox, TextInput, Button, ActivityIndicator } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

import { AppDispatch, RootState, currentScreenLangData, setGlobalLoading, userTheme } from '@store';
import { GetDC, GetDCItems, SaveDCItems, DCsummary, CompleteDc, dc_single, dc_single_loading } from './delivery_challanSlice';
import { useDC } from './useDC';
import { Utils } from '@services';
import { theme } from '@theme';
import { inventoryStyles } from '@styles/inventory-styles';
import { commonItemCardStyles as cardStyles } from '@/src/styles/common-item-card-styles';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { ROUTES } from '@constants/route-constants';
import usePermission from '@/src/hooks/use-permission';
import DCItemCard from './components/DCItemCard';
import AddDcItemModal from './components/AddDcItemModal';
import DeliveryChallanActivityModal from './components/DeliveryChallanActivityModal';
import SaleSerialCodeScannerModal from '@/src/components/SaleSerialCodeScannerModal';
import ConfirmDialog from '@components/ConfirmDialog';
import DcPackagingSection, { DcPackingSummary } from './components/DcPackagingSection';
import { getSerialCodesByDc } from '@/src/services/serialCodeService';
import CommonDataTable from '@/src/components/CommonDataTable';
import { GRID_NAMES, receipt_const } from '@/src/constants/common-constants';
import { useReceiptActions } from '@/src/hooks/useReceiptActions';
import VipDiscountInfo from '@components/VipDiscountInfo';

const DeliveryChallanDetailsScreen = () => {
    const { id, mode: queryMode } = useLocalSearchParams();
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { hasPermission } = usePermission();
    const selectedTheme = useSelector(userTheme);

    const t = useSelector(currentScreenLangData("delivery_challan")) as any;
    const c = useSelector(currentScreenLangData("common")) as any;

    const dcData = useSelector(dc_single) || {};
    const isLoading = useSelector(dc_single_loading);

    // Derived mode: Force view if status is -1
    const mode = dcData?.dc_status_id == -1 ? "view" : (queryMode || "view");
    const isEdit = mode === "edit";

    const [items, setItems] = useState<any[]>([]);
    const [summary, setSummary] = useState({
        qty: 0,
        sub_total: 0,
        discount_amt: 0,
        vip_discount_amt: 0,
        taxable: 0,
        tax: 0,
        igst_amt: 0,
        cgst_amt: 0,
        sgst_amt: 0,
        total_price: 0,
        vip: 0,
        very_special_discount_on: 'after_tax',
        total: 0
    });

    const [includeImage, setIncludeImage] = useState(false);
    const [visible, setVisible] = useState(false);
    const [activityFlag, setActivityFlag] = useState(false);
    const [scannerVisible, setScannerVisible] = useState(false);
    const [scannerRowIndex, setScannerRowIndex] = useState<number | null>(null);
    const [serialCodesByDcItem, setSerialCodesByDcItem] = useState<Record<string, any[]>>({});

    const isDcCompleted = Number(dcData?.is_reduce) === 1 || Number(dcData?.dc_status_id) === -1;

    const getRowSerialCodes = (row: any) => {
        if (Array.isArray(row?.serial_codes)) return row.serial_codes;
        if (row?.dc_item_id && Array.isArray(serialCodesByDcItem[row.dc_item_id])) {
            return serialCodesByDcItem[row.dc_item_id];
        }
        return [];
    };

    useEffect(() => {
        if (!id) return;
        (async () => {
            try {
                const res = await getSerialCodesByDc(id as string);
                setSerialCodesByDcItem(res?.data?.by_dc_item || {});
            } catch {
                // ignore non-blocking fetch
            }
        })();
    }, [id]);
    const [detailsExpanded, setDetailsExpanded] = useState(false);
    const [completeLoading, setCompleteLoading] = useState(false);
    const [packingSummary, setPackingSummary] = useState<DcPackingSummary>({
        total_boxes: 0,
        total_weight_kg: 0,
        has_unpacked: false,
    });
    const [unpackedConfirmVisible, setUnpackedConfirmVisible] = useState(false);

    const { calculateRow, calculateSummary, formatSummaryPayload } = useDC();
    const { downloadReceipt, isDownloading } = useReceiptActions();

    const loadData = useCallback(async () => {
        if (!id) return;
        dispatch(setGlobalLoading(true));
        try {
            await dispatch(GetDC(id as string));
            const res = await dispatch(GetDCItems(id as string));
            if (GetDCItems.fulfilled.match(res)) {
                const data = Array.isArray(res.payload?.data) ? res.payload.data : [];
                const calculatedItems = data.map((it: any) => {
                    const baseItem = {
                        ...it,
                        price: Number(it.price || it.unit_price || 0),
                        so_quantity: parseFloat(it.ordered_quantity || 0),
                        delivery_qty: parseFloat(it.delivery_qty || 0),
                        delivered_quantity: parseFloat(it.delivered_quantity || 0),
                        discount_value: Number(it.discount_value || 0),
                        discount_type: it.discount_type || "percent",
                        very_special_discount_amt: Number(it.very_special_discount_amt || 0),
                        very_special_discount_on: it.very_special_discount_on || dcData?.very_special_discount_on || dcData?.so_very_special_discount_on || "after_tax",
                        vip_discount_amt: Number(it.vip_discount_amt || 0),
                        so_vip_discount_amt: Number(it.so_vip_discount_amt ?? it.vip_discount_amt ?? 0),
                        item_count: Number(it.item_count || 1),
                        igst_rate: Number(it.igst_rate || 0),
                        cgst_rate: Number(it.cgst_rate || 0),
                        sgst_rate: Number(it.sgst_rate || 0),
                    };
                    return calculateRow(baseItem);
                });
                setItems(calculatedItems);
                const summary = calculateSummary(calculatedItems);
                setSummary(summary);
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [id, dispatch, calculateSummary]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handlePopupSubmit = (selectedItems: any[]) => {
        const merged = [...items];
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
                    ...item,
                    product_image: item.product_image,
                    variant_image: item.variant_image,
                    variant_id: item.variant_id,
                    so_item_id: item.so_item_id,
                    so_id: item.so_id,
                    item_name: item.item_name || item.product_variant_name || item.variant_name || '',
                    price: Number(item.price || item.unit_price || 0),
                    so_quantity,
                    available_quantity: parseFloat(item.available_quantity || 0),
                    delivery_qty: 0,
                    discount_amt,
                    discount_type,
                    discount_value,
                    very_special_discount_amt: Number(item.very_special_discount_amt || 0),
                    very_special_discount_on: item.very_special_discount_on || dcData?.very_special_discount_on || dcData?.so_very_special_discount_on || "after_tax",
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
                    is_decimal_allow: item.is_decimal_allow,
                    is_include_gst: item.is_include_gst,
                };
                merged.push(calculateRow(newItem));
            }
        });
        setItems(merged);
        setSummary(calculateSummary(merged));
        setVisible(false);
    };

    const handleItemChange = (itemIdx: number, field: string, value: any) => {
        const newItems = [...items];
        const updatedItem = { ...newItems[itemIdx], [field]: value };
        const calculated = calculateRow(updatedItem);
        newItems[itemIdx] = calculated;
        setItems(newItems);
        setSummary(calculateSummary(newItems));
    };

    const handleItemDelete = (item: any) => {
        const newItems = items.filter((it) => it.so_item_id !== item.so_item_id);
        setItems(newItems);
        const summary = calculateSummary(newItems);
        setSummary(summary);
    };

    const handleSubmitItems = async () => {
        if (!id) return false;

        // Validation
        for (const it of items) {
            const soQty = Number(it.so_quantity || 0);
            const deliveredQty = Number(it.delivered_quantity || 0);
            const deliveryQty = Number(it.delivery_qty || 0);
            const remaining = soQty - deliveredQty;

            if (deliveryQty <= 0) {
                Toast.show({ type: 'error', text1: `"${it.item_name}" qty must be > 0` });
                return false;
            }
            if (deliveryQty > remaining) {
                Toast.show({ type: 'error', text1: `"${it.item_name}" exceeds remaining (${remaining})` });
                return false;
            }
        }

        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(SaveDCItems({ id: id as string, data: { items } }));
            if (SaveDCItems.fulfilled.match(res)) {
                const summaryPayload = formatSummaryPayload(summary);
                await dispatch(DCsummary({ dc_id: id as string, data: summaryPayload }));
                Toast.show({ type: 'success', text1: 'Delivery Challan Updated' });
                if (mode === 'edit') {
                    router.replace(ROUTES.MAIN.DELIVERY_CHALLAN as any);
                }
                return true;
            } else {
                Toast.show({ type: 'error', text1: String(res.payload || 'Update failed') });
                return false;
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const handleDownload = () => {
        downloadReceipt({
            type: receipt_const[4].type,
            id: id as string,
            includeImage,
            itemKey: 'items',
            productIdKey: 'product_id',
            productNameKey: 'item_name',
            translationKeys: t
        });
    };

    const executeSaveAndComplete = async () => {
        setCompleteLoading(true);
        try {
            if (mode != "view") {
                const success = await handleSubmitItems();
                if (!success) {
                    setCompleteLoading(false);
                    return;
                }
            }
            const res = await dispatch(CompleteDc({ dc_id: id as string, dc_status_id: -1 }));
            if (CompleteDc.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Delivery Challan Completed' });
                router.replace(ROUTES.MAIN.DELIVERY_CHALLAN as any);
            } else {
                Toast.show({ type: 'error', text1: String(res.payload || 'Completion failed') });
            }
        } finally {
            setCompleteLoading(false);
        }
    };

    const handleSaveAndComplete = async () => {
        if (packingSummary.total_boxes > 0 && packingSummary.has_unpacked) {
            setUnpackedConfirmVisible(true);
            return;
        }
        await executeSaveAndComplete();
    };

    const isSaveAndApproveVisible = dcData.dc_status_id != -1;

    const gridColumns = useMemo(() => [
        { field: "image", header: t.image, required: true },
        { field: "item_name", header: t.item, required: true },
        { field: "so_number", header: t.so_number },
        { field: "available_quantity", header: t.store_qty },
        { field: "so_quantity", header: t.so_qty },
        { field: "delivered_quantity", header: t.delivered_qty },
        { field: "delivery_qty", header: t.delivery_qty },
        { field: "price", header: t.price },
        { field: "sub_total", header: t.sub_total },
        { field: "discount_amt", header: t.discount },
        { field: "vip_discount_amt", header: t.vip_discount || 'VIP Discount' },
        { field: "taxable_amt", header: t.taxable_amt },
        { field: "sgst_amt", header: t.sgst },
        { field: "cgst_amt", header: t.cgst },
        { field: "igst_amt", header: t.igst },
        { field: "total", header: t.total, required: true }
    ], [t]);

    const renderSummary = () => {
        if (items.length === 0) return null;
        const isBeforeTaxVip = (summary.very_special_discount_on || dcData?.very_special_discount_on || dcData?.so_very_special_discount_on) === 'before_tax';

        return (
            <View style={{ paddingBottom: 100 }}>
                <Surface style={inventoryStyles.summaryCard} elevation={1}>
                    <Text style={inventoryStyles.summaryTitle}>{t.summary || 'Summary'}</Text>

                    <View style={inventoryStyles.summaryRow}>
                        <Text style={inventoryStyles.summaryLabel}>{t.sub_total || 'Sub Total'}</Text>
                        <Text style={inventoryStyles.summaryValue}>{Utils.RupeesDisplay(summary.sub_total)}</Text>
                    </View>

                    {Number(summary.discount_amt || 0) > 0 && (
                        <View style={inventoryStyles.summaryRow}>
                            <Text style={[inventoryStyles.summaryLabel, { color: '#10B981' }]}>{t.discount || 'Discount'}</Text>
                            <Text style={[inventoryStyles.summaryValue, { color: '#10B981' }]}>-{Utils.RupeesDisplay(summary.discount_amt)}</Text>
                        </View>
                    )}

                    {isBeforeTaxVip && Number(summary.vip || 0) > 0 && (
                        <View style={inventoryStyles.summaryRow}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Text style={[inventoryStyles.summaryLabel, { color: theme.colors.error }]}>
                                    {t.vip_discount || 'VIP Discount'} ({t.before_tax || 'Before Tax'})
                                </Text>
                                <VipDiscountInfo />
                            </View>
                            <Text style={[inventoryStyles.summaryValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(summary.vip)}</Text>
                        </View>
                    )}

                    <View style={inventoryStyles.summaryRow}>
                        <Text style={inventoryStyles.summaryLabel}>{t.taxable_amt || 'Taxable Amount'}</Text>
                        <Text style={inventoryStyles.summaryValue}>{Utils.RupeesDisplay(summary.taxable)}</Text>
                    </View>

                    {Number(summary.cgst_amt || 0) > 0 && (
                        <View style={inventoryStyles.summaryRow}>
                            <Text style={inventoryStyles.summaryLabel}>{t.cgst || 'CGST'}</Text>
                            <Text style={inventoryStyles.summaryValue}>+{Utils.RupeesDisplay(summary.cgst_amt)}</Text>
                        </View>
                    )}

                    {Number(summary.sgst_amt || 0) > 0 && (
                        <View style={inventoryStyles.summaryRow}>
                            <Text style={inventoryStyles.summaryLabel}>{t.sgst || 'SGST'}</Text>
                            <Text style={inventoryStyles.summaryValue}>+{Utils.RupeesDisplay(summary.sgst_amt)}</Text>
                        </View>
                    )}

                    {Number(summary.igst_amt || 0) > 0 && (
                        <View style={inventoryStyles.summaryRow}>
                            <Text style={inventoryStyles.summaryLabel}>{t.igst || 'IGST'}</Text>
                            <Text style={inventoryStyles.summaryValue}>+{Utils.RupeesDisplay(summary.igst_amt)}</Text>
                        </View>
                    )}

                    <View style={inventoryStyles.summaryRow}>
                        <Text style={[inventoryStyles.summaryLabel, { fontWeight: '600' }]}>{t.total || t.grand_total || 'Total'}</Text>
                        <Text style={[inventoryStyles.summaryValue, { fontWeight: '600' }]}>{Utils.RupeesDisplay(summary.total_price)}</Text>
                    </View>

                    {!isBeforeTaxVip && Number(summary.vip || 0) > 0 && (
                        <View style={inventoryStyles.summaryRow}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Text style={[inventoryStyles.summaryLabel, { color: theme.colors.error }]}>
                                    {t.vip_discount || 'VIP Discount'} ({t.after_tax || 'After Tax'})
                                </Text>
                                <VipDiscountInfo />
                            </View>
                            <Text style={[inventoryStyles.summaryValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(summary.vip)}</Text>
                        </View>
                    )}

                    <Divider style={{ marginVertical: 8 }} />

                    <View style={inventoryStyles.summaryRow}>
                        <Text style={inventoryStyles.totalLabel}>{t.net_payable || 'Net Payable'}</Text>
                        <Text style={inventoryStyles.totalValue}>{Utils.RupeesDisplay(summary.total)}</Text>
                    </View>
                </Surface>
            </View>
        );
    };

    return (
        <PageContainer
            title={dcData?.dc_number ? `#${dcData.dc_number}` : t.delivery_challan}
            rightAction={
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    {dcData?.config?.activity && (
                        <TouchableOpacity onPress={() => setActivityFlag(true)}>
                            <MaterialCommunityIcons name="clock-outline" size={24} color={theme.colors.onSurface} />
                        </TouchableOpacity>
                    )}
                    {!isEdit && dcData?.config?.edit && hasPermission(permissionModule.DELIVERY_CHALLAN, permissionActions.EDIT) && (
                        <TouchableOpacity onPress={() => router.setParams({ mode: 'edit' })}>
                            <MaterialCommunityIcons name="pencil-outline" size={24} color={selectedTheme.primary} />
                        </TouchableOpacity>
                    )}
                    {isEdit && (
                        <TouchableOpacity
                            onPress={handleSubmitItems}
                            style={{ backgroundColor: selectedTheme.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }}
                        >
                            <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>{c.save}</Text>
                        </TouchableOpacity>
                    )}
                    {(hasPermission(permissionModule.DELIVERY_CHALLAN, permissionActions.COMPLETE)) && isSaveAndApproveVisible && (
                        <TouchableOpacity
                            onPress={handleSaveAndComplete}
                            disabled={completeLoading}
                            style={{ backgroundColor: selectedTheme.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, opacity: completeLoading ? 0.6 : 1 }}
                        >
                            {completeLoading ? (
                                <ActivityIndicator size="small" color="#fff" />
                            ) : (
                                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>Save & Complete</Text>
                            )}
                        </TouchableOpacity>
                    )}
                </View>
            }
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
            >
                <CommonDataTable
                    gridName={GRID_NAMES.DC_ITEM_DETAILS_VIEW}
                    data={items}
                    totalRecords={items.length}
                    loading={isLoading}
                    gridColumns={gridColumns}
                    showNewButton={isEdit}
                    newButtonLabel={t.add_dc_items || 'Add DC Items'}
                    onNewPress={() => isEdit && setVisible(true)}
                    renderCard={(item, index, config) => {
                        const rowCodes = getRowSerialCodes(item);
                        const count = rowCodes.length || Number(item?.scanned_code_count || 0);
                        return (
                            <DCItemCard
                                key={index}
                                item={item}
                                mode={mode as any}
                                showScanButton={isEdit || Boolean(item?.dc_item_id)}
                                scannedCodeCount={count}
                                onScanPress={() => {
                                    setScannerRowIndex(index);
                                    setScannerVisible(true);
                                }}
                                onItemChange={(_, field, val) => handleItemChange(index, field, val)}
                                onDelete={handleItemDelete}
                                config={config}
                            />
                        );
                    }}
                    ListHeaderComponent={
                        <Surface style={inventoryStyles.headerCard} elevation={1}>
                            <View style={inventoryStyles.infoCardHeader}>
                                <View>
                                    <Text style={inventoryStyles.infoCardTitle}>{dcData.customer_name || "N/A"}</Text>
                                    <Text style={inventoryStyles.infoCardSubtitle}>{dcData.dc_number}</Text>
                                </View>
                                {dcData?.dc_status_name && <Badge style={[inventoryStyles.badge, inventoryStyles[`badge-2`]]}>
                                    {dcData.dc_status_name || "N/A"}
                                </Badge>}
                            </View>

                            <TouchableOpacity
                                style={inventoryStyles.addressToggle}
                                onPress={() => setDetailsExpanded(!detailsExpanded)}
                            >
                                <Text style={inventoryStyles.addressToggleText}>
                                    {detailsExpanded ? 'Hide Details' : 'Show Addresses & Summary'}
                                </Text>
                                <MaterialCommunityIcons
                                    name={detailsExpanded ? "chevron-up" : "chevron-down"}
                                    size={20}
                                    color={theme.colors.primary}
                                />
                            </TouchableOpacity>

                            {detailsExpanded && (
                                <View style={inventoryStyles.infoCardDetails}>
                                    <View style={inventoryStyles.gridRow}>
                                        {/* Section 1: Customer Details */}
                                        <View style={inventoryStyles.gridCol}>
                                            <Text style={inventoryStyles.addressLabel}>{t.customer}</Text>
                                            <Text style={[inventoryStyles.addressText, { fontWeight: '700' }]}>{dcData.customer_name || "N/A"}</Text>
                                            {dcData.phone_no && <Text style={inventoryStyles.addressText}>{t.phone_no || 'Phone'}: {dcData.phone_no}</Text>}
                                            {dcData.customer_gstin && <Text style={inventoryStyles.addressText}>{t.gstin || 'GSTIN'}: {dcData.customer_gstin}</Text>}
                                        </View>

                                        {/* Section 2: Store Details */}
                                        <View style={inventoryStyles.gridCol}>
                                            <Text style={inventoryStyles.addressLabel}>{t.store}</Text>
                                            <Text style={[inventoryStyles.addressText, { fontWeight: '700' }]}>{dcData.store_name || "N/A"}</Text>
                                            {dcData.store_gstin && <Text style={inventoryStyles.addressText}>{t.gstin || 'GSTIN'}: {dcData.store_gstin}</Text>}
                                        </View>
                                    </View>

                                    <Divider style={{ marginVertical: 12 }} />

                                    <View style={inventoryStyles.gridRow}>
                                        {/* Section 3: Delivery Details */}
                                        <View style={inventoryStyles.gridCol}>
                                            <View style={{ marginBottom: 8 }}>
                                                <Text style={inventoryStyles.addressLabel}>{t.vehicle_no}</Text>
                                                <Text style={inventoryStyles.addressText}>{dcData.vehicle_no || "-"}</Text>
                                            </View>
                                            <View style={{ marginBottom: 8 }}>
                                                <Text style={inventoryStyles.addressLabel}>{t.delivery_by}</Text>
                                                <Text style={inventoryStyles.addressText}>{dcData.delivery_by || "-"}</Text>
                                            </View>
                                            <View>
                                                <Text style={inventoryStyles.addressLabel}>{t.remarks}</Text>
                                                <Text style={inventoryStyles.addressText}>{dcData.remarks || "-"}</Text>
                                            </View>
                                        </View>

                                        {/* Section 4: Metadata */}
                                        <View style={inventoryStyles.gridCol}>
                                            <View style={{ marginBottom: 8 }}>
                                                <Text style={inventoryStyles.addressLabel}>{t.dc_date || t.date}</Text>
                                                <Text style={inventoryStyles.addressText}>{Utils.DateFormate(dcData.dc_date, "DD/MM/YYYY")}</Text>
                                            </View>
                                            <View style={{ marginBottom: 8 }}>
                                                <Text style={inventoryStyles.addressLabel}>{t.created_by}</Text>
                                                <Text style={inventoryStyles.addressText}>{dcData.created_name || "N/A"}</Text>
                                            </View>
                                            {dcData?.fy_name && (
                                                <View>
                                                    <Text style={inventoryStyles.addressLabel}>{c?.financial_year || "Financial Year"}</Text>
                                                    <Text style={inventoryStyles.addressText}>{dcData.fy_name}</Text>
                                                </View>
                                            )}
                                        </View>
                                    </View>
                                </View>
                            )}

                            {(dcData?.config?.print || dcData.dc_status_id == -1) && hasPermission(permissionModule.DELIVERY_CHALLAN, permissionActions.PRINT) && (
                                <View style={inventoryStyles.receiptActions}>
                                    <TouchableOpacity onPress={() => setIncludeImage(!includeImage)} style={inventoryStyles.checkboxRow}>
                                        <Checkbox status={includeImage ? 'checked' : 'unchecked'} color={selectedTheme.primary} />
                                        <Text style={inventoryStyles.checkboxLabel}>{t.include_image}</Text>
                                    </TouchableOpacity>
                                    <View style={{ flexDirection: 'row', gap: 12 }}>
                                        <TouchableOpacity onPress={handleDownload} style={inventoryStyles.iconBtn} disabled={isDownloading}>
                                            {isDownloading ? <ActivityIndicator size={20} color={selectedTheme.primary} /> : <MaterialCommunityIcons name="download" size={22} color={selectedTheme.primary} />}
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            )}
                        </Surface>
                    }
                    ListFooterComponent={
                        <View style={{ paddingHorizontal: 16, paddingBottom: 100 }}>
                            {items.length > 0 && (
                                <DcPackagingSection
                                    dcId={id as string}
                                    dcSingle={dcData}
                                    dcItems={items}
                                    isDcCompleted={isDcCompleted}
                                    onSummaryChange={setPackingSummary}
                                />
                            )}
                            {renderSummary()}
                        </View>
                    }
                    onRefresh={loadData}
                    refreshing={isLoading}
                />
            </KeyboardAvoidingView>

            <AddDcItemModal
                visible={visible}
                onClose={() => setVisible(false)}
                onSubmit={handlePopupSubmit}
                store_id={dcData.store_id}
                customer_id={dcData.customer_id}
                title={t.add_dc_items}
            />

            <DeliveryChallanActivityModal
                visible={activityFlag}
                onClose={() => setActivityFlag(false)}
                dcId={id as string}
            />

            <ConfirmDialog
                visible={unpackedConfirmVisible}
                message={t?.packaging?.unpacked_complete_warning || 'Some items on this Delivery Challan are not packed into boxes yet. Do you want to continue and complete this Delivery Challan anyway?'}
                onConfirm={async () => {
                    setUnpackedConfirmVisible(false);
                    await executeSaveAndComplete();
                }}
                onCancel={() => setUnpackedConfirmVisible(false)}
            />

            {scannerVisible && scannerRowIndex !== null && items[scannerRowIndex] && (
                <SaleSerialCodeScannerModal
                    visible={scannerVisible}
                    onHide={() => {
                        setScannerVisible(false);
                        setScannerRowIndex(null);
                    }}
                    productName={items[scannerRowIndex]?.item_name || items[scannerRowIndex]?.product_variant_name || ''}
                    qty={Number(items[scannerRowIndex]?.delivery_qty || 0)}
                    mode="dc"
                    storeId={dcData?.store_id || null}
                    storeStockId={items[scannerRowIndex]?.store_stock_id || null}
                    variantId={items[scannerRowIndex]?.variant_id || null}
                    soItemId={items[scannerRowIndex]?.so_item_id || null}
                    dcItemId={items[scannerRowIndex]?.dc_item_id || null}
                    initialCodes={getRowSerialCodes(items[scannerRowIndex])}
                    initialRemovedCodes={items[scannerRowIndex]?.removed_serial_codes || []}
                    apiMode={!isEdit && !isDcCompleted && Boolean(items[scannerRowIndex]?.dc_item_id)}
                    canEdit={!isDcCompleted && hasPermission(permissionModule.DELIVERY_CHALLAN, permissionActions.EDIT)}
                    onSaveLocal={({ codes, removedCodes }) => {
                        setItems((prev: any[]) =>
                            prev.map((row, idx) =>
                                idx === scannerRowIndex
                                    ? {
                                        ...row,
                                        serial_codes: codes,
                                        removed_serial_codes: removedCodes,
                                        scanned_code_count: codes.length,
                                    }
                                    : row
                            )
                        );
                    }}
                    onSavedApi={(data) => {
                        const updatedCodes = Array.isArray(data?.codes) ? data.codes : [];
                        const targetId = items[scannerRowIndex]?.dc_item_id;
                        if (targetId) {
                            setSerialCodesByDcItem((prev) => ({
                                ...prev,
                                [targetId]: updatedCodes,
                            }));
                        }
                        setItems((prev: any[]) =>
                            prev.map((row, idx) =>
                                idx === scannerRowIndex
                                    ? {
                                        ...row,
                                        serial_codes: updatedCodes,
                                        removed_serial_codes: [],
                                        scanned_code_count: updatedCodes.length,
                                    }
                                    : row
                            )
                        );
                    }}
                />
            )}
        </PageContainer>
    );
};

const localStyles = StyleSheet.create({});

export default DeliveryChallanDetailsScreen;
