import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { Surface, Divider, Checkbox, ActivityIndicator } from 'react-native-paper';
import moment from 'moment';

import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import DataTableImage from '@components/DataTableImage';
import { AppDispatch, currentScreenLangData, fetchDamageReasons, get_damage_reason, getVariantAllowUOM, GetConvertedQuantity, setGlobalLoading, userTheme } from '@store';
import { theme } from '@theme';
import { inventoryStyles } from '@styles/inventory-styles';
import { Utils } from '@services';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { hasPermission } from '@/src/helpers/permission-helper';
import { GRID_NAMES, receipt_const } from '@/src/constants/common-constants';
import CommonDataTable from '@/src/components/CommonDataTable';
import { useImageUpload } from '@/src/hooks/useImageUpload';
import CustomImageUpload from '@/src/components/CustomImageUpload';
import { GetFiles, files, DeleteFile } from '../grn/grnSlice';
import { CommonStyles } from '@/src/styles/common-styles';
import { useReceiptActions } from '@/src/hooks/useReceiptActions';
import { ROUTES } from '@/src/constants/route-constants';

import {
    fetchSOReturnById,
    fetchSOReturnItemsById,
    selectSOReturnSingle,
    selectSOReturnSingleLoading,
    updateSOReturnAction,
    updateSOReturnItemsAction,
    updateSOReturnSummaryAction,
    approveSOReturnAction,
    deleteSOReturnItemAction
} from '../salesOrder/salesOrderSlice';

import { useSOReturnCalculation, calculateSummary } from './useSOReturnCalculation';
import SOReturnItemCard from './components/SOReturnItemCard';
import AddSOReturnItemModal from './components/AddSOReturnItemModal';
import SOReturnActivityModal from './components/SOReturnActivityModal';
import EditSOReturnModal from '../salesOrder/components/EditSOReturnModal';
import ReturnSerialCodeModal from '@/src/components/ReturnSerialCodeModal';
import { getSerialCodesBySoReturn } from '@/src/services/serialCodeService';

import PermissionGuard from '@components/PermissionGuard';
import VipDiscountInfo from '@components/VipDiscountInfo';
import AppSwitch from '@components/AppSwitch';
import { formatSignedRoundOff, resolveIsRoundOff, resolveVipDiscountOn } from '@/src/helpers/decimalHelper';

const SalesReturnFormScreen = () => {
    const { id, mode: initialMode } = useLocalSearchParams<{ id: string; mode: 'view' | 'edit' }>();
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();

    const t = useSelector(currentScreenLangData('sale_return'));
    const c = useSelector(currentScreenLangData('common'));
    const selectedTheme = useSelector(userTheme);

    const damageReasons = useSelector(get_damage_reason);
    const soReturnData = useSelector(selectSOReturnSingle);
    const isLoading = useSelector(selectSOReturnSingleLoading);
    const backendFiles = useSelector(files);

    const { downloadReceipt, isDownloading } = useReceiptActions();

    const [isEdit, setIsEdit] = useState(initialMode === 'edit');
    const [modalVisible, setModalVisible] = useState(false);
    const [activityVisible, setActivityVisible] = useState(false);
    const [headerExpanded, setHeaderExpanded] = useState(false);
    const [includeImage, setIncludeImage] = useState(false);
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [serialModal, setSerialModal] = useState<{ visible: boolean; rowIndex: number | null }>({ visible: false, rowIndex: null });
    const [serialCodesMap, setSerialCodesMap] = useState<Record<string, any[]>>({});

    const fetchReturnSerialCodes = useCallback(async () => {
        if (!id) {
            setSerialCodesMap({});
            return;
        }
        try {
            const res = await getSerialCodesBySoReturn(id as string);
            setSerialCodesMap(res?.data?.by_so_return_item || {});
        } catch {
            // ignore non-blocking error
        }
    }, [id]);

    useEffect(() => {
        if (id) fetchReturnSerialCodes();
    }, [id, fetchReturnSerialCodes]);

    const getRowSerialCodes = (row: any) => {
        if (Array.isArray(row?.serial_codes)) return row.serial_codes;
        if (row?.so_return_item_id && Array.isArray(serialCodesMap[row.so_return_item_id])) {
            return serialCodesMap[row.so_return_item_id];
        }
        return [];
    };

    const isSameState = useMemo(() => {
        if (!soReturnData) return true;
        return soReturnData.customer_state === soReturnData.store_state;
    }, [soReturnData]);

    const {
        items,
        setItems,
        soReturnSummary,
        handleItemChange,
        handleSOItemsFromPopup,
        prepareItemPayload,
        prepareSummaryPayload,
        deleteLocalItem,
        setSoReturnSummary,
        calculateGST,
        onRoundOffChange,
    } = useSOReturnCalculation(isSameState);

    const {
        localImages,
        pickImages,
        removeLocalImage,
        handleUpload,
        clearLocalImages
    } = useImageUpload('so_return');

    const gridColumns = useMemo(() => {
        const baseColumns = [
            { field: 'product_image', header: t.product_image, required: true },
            { field: 'invoice_number', header: t.invoice_number },
            { field: 'product_name', header: t.product_name, required: true },
            { field: 'uom_code', header: t.uom },
            { field: 'invoiced_qty', header: t.invoiced_qty, body: (row: any) => Utils.QUANTITY_DECIMAL(row.invoiced_qty) },
            { field: 'already_returned_qty', header: t.already_returned_qty, body: (row: any) => Utils.QUANTITY_DECIMAL(row.already_returned_qty) },
            { field: 'quantity', header: t.return_qty, required: true, body: (row: any) => Utils.QUANTITY_DECIMAL(row.quantity) },
            { field: 'reason_id', header: t.reason },
            { field: 'unit_price', header: t.price, body: (row: any) => Utils.RupeesDisplay(row.unit_price) },
            { field: 'nlc', header: t.nlc, body: (row: any) => Utils.RupeesDisplay(row.nlc) },
            { field: 'sub_total', header: t.sub_total, body: (row: any) => Utils.RupeesDisplay(row.sub_total) },
            { field: 'discount_type', header: t.discount_type },
            { field: 'discount_amt', header: t.total_discount, body: (row: any) => Utils.RupeesDisplay(row.discount_amt) },
            { field: 'vip_discount_amt', header: t.vip_discount || 'VIP Discount', body: (row: any) => Number(row.vip_discount_amt || 0) > 0 ? `-${Utils.RupeesDisplay(row.vip_discount_amt)}` : '-' },
            { field: 'taxable_amt', header: t.taxable_amt, body: (row: any) => Utils.RupeesDisplay(row.taxable_amt) },
            { field: 'net_payable', header: t.item_total, body: (row: any) => Utils.RupeesDisplay(row.net_payable) },
        ];

        const taxCols = isSameState ? [
            { field: 'sgst_amt', header: t.sgst, body: (row: any) => Utils.RupeesDisplay(row.sgst_amt) },
            { field: 'cgst_amt', header: t.cgst, body: (row: any) => Utils.RupeesDisplay(row.cgst_amt) }
        ] : [
            { field: 'igst_amt', header: t.igst, body: (row: any) => Utils.RupeesDisplay(row.igst_amt) }
        ];

        baseColumns.splice(15, 0, ...taxCols);
        return baseColumns;
    }, [t, isSameState]);

    const columns = useMemo(() => {
        const baseColumns = [
            {
                field: "product_image",
                header: t.product_image,
                isImage: true,
                body: (row: any) => (
                    <DataTableImage
                        images={[...(row.variant_image || []), ...(row.product_image || [])]}
                    />
                )
            },
            { field: "dc_number", header: t.dc_number, isSubtitle: true },
            {
                field: "product_name",
                header: t.product_name,
                isTitle: true,
                body: (row: any) => (
                    <View>
                        <Text style={{ fontWeight: '700' }}>{row.product_variant_name}</Text>
                        <Text style={{ fontSize: 10, color: '#64748B' }}>({row.hsn_code})</Text>
                    </View>
                )
            },
            { field: "uom_code", header: t.uom },
            {
                field: "received_qty",
                header: t.dc_qty,
                body: (rowData: any) => (
                    <Text>{Utils.QUANTITY_DECIMAL(rowData?.received_qty || 0)} {rowData?.dc_uom_code || ""}</Text>
                )
            },
            {
                field: "already_returned_qty",
                header: t.already_returned_qty,
                body: (rowData: any) => {
                    const alreadyReturned = Number(rowData?.already_returned_qty || 0);
                    return (
                        <Text>
                            {alreadyReturned !== 0 ? `${Utils.QUANTITY_DECIMAL(alreadyReturned)} ${rowData?.base_uom_code}` : "-"}
                        </Text>
                    );
                }
            },
            {
                field: "quantity",
                header: t.return_qty,
                body: (rowData: any) => {
                    const rowCodes = getRowSerialCodes(rowData);
                    const qtyNum = Number(rowData?.quantity || 0);
                    const isIntQty = Number.isFinite(qtyNum) && qtyNum > 0 && Math.abs(qtyNum - Math.round(qtyNum)) < 1e-9;
                    const canEditView = Boolean(soReturnData?.config?.edit);
                    const showBtn = rowCodes.length > 0 || (canEditView && isIntQty);
                    return (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Text>{Utils.QUANTITY_DECIMAL(rowData?.quantity || 0)} {rowData?.uom_code}</Text>
                            {showBtn && (
                                <TouchableOpacity
                                    onPress={() => {
                                        const idx = items.findIndex((x: any) => x.so_return_item_id === rowData?.so_return_item_id);
                                        if (idx >= 0) setSerialModal({ visible: true, rowIndex: idx });
                                    }}
                                    style={{
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        gap: 2,
                                        paddingHorizontal: 5,
                                        paddingVertical: 2,
                                        borderRadius: 6,
                                        borderWidth: 1,
                                        borderColor: rowCodes.length > 0 ? '#93C5FD' : '#CBD5E1',
                                        backgroundColor: rowCodes.length > 0 ? '#EFF6FF' : '#FFFFFF',
                                    }}
                                >
                                    <MaterialCommunityIcons name="qrcode" size={14} color={rowCodes.length > 0 ? '#1D4ED8' : '#475569'} />
                                    {rowCodes.length > 0 && <Text style={{ fontSize: 10, fontWeight: '700', color: '#1D4ED8' }}>{rowCodes.length}</Text>}
                                </TouchableOpacity>
                            )}
                        </View>
                    );
                }
            },
            { field: "reason_name", header: t.reason },
            { field: "unit_price", header: t.price, body: (rowData: any) => Utils.RupeesDisplay(rowData?.unit_price) },
            { field: "sub_total", header: t.sub_total, body: (rowData: any) => Utils.RupeesDisplay(rowData?.sub_total) },
            {
                field: "discount_amt",
                header: t.total_discount,
                body: (rowData: any) => {
                    const discountAmount = Number(rowData?.discount_amt || 0);
                    const discountValue = Number(rowData?.discount_value || 0);

                    if (discountAmount === 0) {
                        return <Text>-</Text>;
                    }
                    if (rowData?.discount_type === 'percent') {
                        return <Text>{Utils.RupeesDisplay(discountAmount)} ({discountValue.toFixed(2)}%)</Text>;
                    }
                    return <Text>{Utils.RupeesDisplay(discountAmount)}</Text>;
                }
            },
            {
                field: "vip_discount_amt",
                header: t.vip_discount || 'VIP Discount',
                body: (rowData: any) => {
                    const vipAmt = Number(rowData?.vip_discount_amt || 0);
                    return <Text>{vipAmt > 0 ? `-${Utils.RupeesDisplay(vipAmt)}` : "-"}</Text>;
                }
            },
            { field: "taxable_amt", header: t.taxable_amt, body: (rowData: any) => Utils.RupeesDisplay(rowData?.taxable_amt || 0) },
            { field: "net_payable", header: t.item_total, isHeaderRight: true, body: (rowData: any) => Utils.RupeesDisplay(rowData?.net_payable) },
        ];

        const taxCols = isSameState ? [
            {
                field: "sgst",
                header: t.sgst,
                body: (rowData: any) => {
                    if (!rowData?.sgst_amt || rowData?.sgst_amt === "0.00") return <Text>-</Text>;
                    return <Text>{Utils.RupeesDisplay(rowData?.sgst_amt)} ({Number(rowData?.sgst_rate).toFixed(2)}%)</Text>;
                }
            },
            {
                field: "cgst",
                header: t.cgst,
                body: (rowData: any) => {
                    if (!rowData?.cgst_amt || rowData?.cgst_amt === "0.00") return <Text>-</Text>;
                    return <Text>{Utils.RupeesDisplay(rowData?.cgst_amt)} ({Number(rowData?.cgst_rate).toFixed(2)}%)</Text>;
                }
            }
        ] : [
            {
                field: "igst",
                header: t.igst,
                body: (rowData: any) => {
                    if (!rowData?.igst_amt || rowData?.igst_amt === "0.00") return <Text>-</Text>;
                    return <Text>{Utils.RupeesDisplay(rowData?.igst_amt)} ({Number(rowData?.igst_rate).toFixed(2)}%)</Text>;
                }
            }
        ];

        baseColumns.splice(13, 0, ...taxCols);
        return baseColumns;
    }, [t, isSameState]);

    const getAllowUOM = useCallback(async (variant_id: number) => {
        try {
            const res = await dispatch(getVariantAllowUOM(variant_id));
            if (getVariantAllowUOM.fulfilled.match(res)) {
                return res?.payload?.data.map((uom: any) => ({
                    uom_id: uom?.uom_id,
                    uom_code: uom?.uom_code,
                    uom_name: uom?.uom_name,
                    is_decimal_allow: uom?.is_decimal_allow
                }));
            }
            return [];
        } catch (error) {
            console.error('Failed to fetch UOM:', error);
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Failed to load UOM options',
            });
            return [];
        }
    }, [dispatch]);

    const mergeSoItemsToItems = useCallback(async (newItemsFromSO: any[], addTime = true, parentData: any = null) => {
        const prevItems = [...items];
        const existingSoReturnItemIds = new Set(prevItems.map(item => item.so_return_item_id));
        const itemsToProcess = newItemsFromSO.filter((item: any) =>
            !existingSoReturnItemIds.has(item.so_return_item_id)
        );

        if (itemsToProcess.length === 0) {
            return;
        }

        const effectiveParent = parentData || soReturnData;

        const transformedNewItems = await Promise.all(
            itemsToProcess.map(async (item: any) => {
                let allowUoms = item.allowUoms || [];
                if (!allowUoms.length && item.so_return_id == id) {
                    allowUoms = await getAllowUOM(item.variant_id);
                }

                const return_qty = addTime ? 0 : Number(item.return_qty ?? 0);
                const received_qty = Number(item.received_qty ?? 0);

                const remaining_qty = received_qty - return_qty;

                const quantity = addTime
                    ? (remaining_qty < 0 ? 0 : remaining_qty)
                    : return_qty;

                const unit_price = Number(item.unit_price ?? 0);
                const charges = Number(item.charges ?? 0);
                const nlc_price = item.nlc_price ?? unit_price;

                const discount_type = item.discount_type || 'percent';
                const discount_value = Number(item.discount_value ?? 0);
                const discount_amt = Number(item.discount_amt ?? 0);
                const gst_rate = addTime ? Number(item.product_gst_rate ?? 0) : (Number(item.igst_rate ?? 0) + Number(item.sgst_rate ?? 0) + Number(item.cgst_rate ?? 0));

                let converted_qty = addTime ? 0 : Number(item.return_qty || 0);

                if (!addTime && converted_qty > 0) {
                    if (item.uom_id && item.base_uom_id && item.uom_id !== item.base_uom_id) {
                        const payload = {
                            quantity: converted_qty,
                            variant_id: item.variant_id
                        };
                        const res = await dispatch(GetConvertedQuantity({ id: item.uom_id, data: payload }));
                        if (GetConvertedQuantity.fulfilled.match(res)) {
                            converted_qty = res.payload?.data?.quantity || 0;
                        }
                    }
                }

                return {
                    ...item,
                    allowUoms: allowUoms || [],
                    received_qty: received_qty,
                    received_quantity: received_qty,
                    remaining_qty: remaining_qty,
                    quantity: quantity,
                    converted_qty: converted_qty,
                    unit_price: unit_price,
                    charges: charges,
                    nlc_price: nlc_price,

                    item_count: Number(item.item_count || 1),
                    so_qty_base: Number(item.so_qty_base || item.delivery_qty || item.received_qty || 0),
                    total_charge: Number(item.total_charge ?? effectiveParent?.total_charge ?? 0),
                    very_special_discount_amt: Number(item.very_special_discount_amt ?? effectiveParent?.very_special_discount_amt ?? 0),
                    very_special_discount_on: item.very_special_discount_on || effectiveParent?.very_special_discount_on || 'after_tax',
                    vip_discount_amt: Number(item.vip_discount_amt || 0),
                    so_vip_discount_amt: Number(item.so_vip_discount_amt ?? item.vip_discount_amt ?? 0),

                    discount_type: discount_type,
                    discount_value: discount_value,
                    discount_amt: discount_amt,

                    total_price: addTime ? 0 : Number(item.total_price ?? 0),
                    taxable_amt: addTime ? 0 : Number(item.taxable_amt ?? 0),
                    sub_total: addTime ? 0 : Number(item.sub_total ?? 0),

                    gst_rate: gst_rate,
                    igst_rate: addTime ? 0 : Number(item.igst_rate ?? 0),
                    sgst_rate: addTime ? 0 : Number(item.sgst_rate ?? 0),
                    cgst_rate: addTime ? 0 : Number(item.cgst_rate ?? 0),
                    igst_amt: addTime ? 0 : Number(item.igst_amt ?? 0),
                    sgst_amt: addTime ? 0 : Number(item.sgst_amt ?? 0),
                    cgst_amt: addTime ? 0 : Number(item.cgst_amt ?? 0),

                    item_total: addTime ? 0 : Number(item.sub_total ?? 0),
                    net_payable: addTime ? 0 : Number(item.sub_total ?? 0),

                    variant_image: item.variant_image || [],
                    product_image: item.product_image || [],
                    errors: {}
                };
            })
        );
        const data = [...prevItems, ...transformedNewItems];
        const hydratedRoundOff = effectiveParent
            ? resolveIsRoundOff(effectiveParent, effectiveParent?.total_amount)
            : undefined;
        calculateGST(data, isSameState, hydratedRoundOff);
    }, [items, id, isSameState, calculateGST, getAllowUOM, soReturnData, dispatch]);

    const loadData = useCallback(async () => {
        if (!id) return;
        if (!damageReasons || damageReasons.length === 0) {
            dispatch(fetchDamageReasons(0));
        }
        dispatch(setGlobalLoading(true));
        try {
            await dispatch(GetFiles({ id, type: 'so_return' }));
            const detailRes = await dispatch(fetchSOReturnById(id));

            if (fetchSOReturnById.fulfilled.match(detailRes)) {
                const data = detailRes.payload?.data;
                if (data) {
                    const itemsRes = await dispatch(fetchSOReturnItemsById(id));
                    if (fetchSOReturnItemsById.fulfilled.match(itemsRes)) {
                        const rawItems = itemsRes.payload?.data || [];
                        await mergeSoItemsToItems(rawItems, false, data);
                    }
                }
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [id, isSameState, dispatch, damageReasons, mergeSoItemsToItems]);

    useEffect(() => {
        loadData();
    }, [id]);

    const handleSave = async (approveAfterSave = false) => {
        if (items.length === 0) {
            Toast.show({ type: 'error', text1: t.add_at_least_one_item || 'Please add at least one item' });
            return;
        }

        const hasErrors = items.some((it: any) => it.errors && Object.keys(it.errors).length > 0);
        if (hasErrors) {
            Toast.show({ type: 'error', text1: t.fix_errors || 'Please fix item errors before saving' });
            return;
        }

        dispatch(setGlobalLoading(true));
        try {
            const itemPayload = prepareItemPayload(items);
            const summaryPayload = prepareSummaryPayload(soReturnSummary);

            const itemRes = await dispatch(updateSOReturnItemsAction({ id: id as string, data: { items: itemPayload } }));
            if (updateSOReturnItemsAction.fulfilled.match(itemRes)) {
                const summaryRes = await dispatch(updateSOReturnSummaryAction({ id: id as string, data: summaryPayload }));
                if (updateSOReturnSummaryAction.fulfilled.match(summaryRes)) {
                    if (localImages.length > 0) {
                        await handleUpload(id as any);
                        clearLocalImages();
                    }

                    if (approveAfterSave) {
                        const approveRes = await dispatch(approveSOReturnAction(id as string));
                        if (approveSOReturnAction.fulfilled.match(approveRes)) {
                            Toast.show({ type: 'success', text1: t.updated_and_approved_successfully || 'SO Return updated and approved successfully' });
                            router.replace(ROUTES.MAIN.SALEORDERRETURN as any);
                            return;
                        }
                    }

                    Toast.show({ type: 'success', text1: t.updated_successfully || 'SO Return updated successfully' });
                    router.replace(ROUTES.MAIN.SALEORDERRETURN as any);
                }
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const handleApprove = async () => {
        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(approveSOReturnAction(id as string));
            if (approveSOReturnAction.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: t.approved_successfully || 'SO Return approved successfully' });
                router.replace(ROUTES.MAIN.SALEORDERRETURN as any);
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const handleDownload = () => {
        if (!id) return;
        downloadReceipt({
            type: receipt_const[7].type, // SR type
            id: id,
            includeImage,
            itemKey: 'so_return_items',
            productIdKey: 'product_id',
            productNameKey: 'product_variant_name',
            translationKeys: t
        });
    };

    const handleHeaderEdit = () => {
        setEditModalVisible(true);
    };

    const handleDeleteItem = async (item: any, index: number) => {
        if (!item.so_return_item_id) {
            deleteLocalItem(item, index);
            return;
        }

        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(deleteSOReturnItemAction(item.so_return_item_id));
            if (deleteSOReturnItemAction.fulfilled.match(res)) {
                const remainingItems = items.filter((_, i) => i !== index);
                const { summary: newSummary } = calculateSummary(remainingItems, isSameState);

                // Update summary on server after deletion to keep in sync
                await dispatch(updateSOReturnSummaryAction({
                    id: id as string,
                    data: prepareSummaryPayload(newSummary)
                }));

                Toast.show({ type: 'success', text1: c.item_deleted || 'Item deleted successfully' });
                loadData();
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const renderHeaderDetails = () => {
        if (!soReturnData) return null;
        const config = soReturnData.config || {};

        return (
            <Surface style={inventoryStyles.infoCard} elevation={1}>
                <View style={inventoryStyles.infoCardHeader}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={inventoryStyles.infoCardTitle}>
                            {soReturnData.so_return_number}
                        </Text>
                        {soReturnData.source === 'ecom' && (
                            <Text style={[inventoryStyles.badge, inventoryStyles['badge-ecom'] as any, { paddingHorizontal: 6, paddingVertical: 2, fontSize: 10 }]}>E-commerce</Text>
                        )}
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                        {hasPermission(permissionModule.SALES_RETURN, permissionActions.EDIT) && config.edit && items.length === 0 && (
                            <TouchableOpacity onPress={handleHeaderEdit} style={{ marginLeft: 4 }}>
                                <MaterialCommunityIcons name="pencil-circle-outline" size={22} color={theme.colors.primary} />
                            </TouchableOpacity>
                        )}
                        <Text style={[inventoryStyles.badge, inventoryStyles[`badge-${config.severity}` as keyof typeof inventoryStyles] as any]}>
                            {soReturnData.status}
                        </Text>
                    </View>
                </View>

                <TouchableOpacity
                    style={inventoryStyles.addressToggle}
                    onPress={() => setHeaderExpanded(!headerExpanded)}
                >
                    <Text style={inventoryStyles.addressToggleText}>
                        {headerExpanded ? c.hide_details || "Hide Details" : c.show_details || "Show Details"}
                    </Text>
                    <MaterialCommunityIcons
                        name={headerExpanded ? "chevron-up" : "chevron-down"}
                        size={20}
                        color={theme.colors.primary}
                    />
                </TouchableOpacity>


                {headerExpanded && (
                    <View style={inventoryStyles.infoCardDetails}>
                        <View style={inventoryStyles.gridRow}>
                            {/* Column 1: Customer (Return From) */}
                            <View style={inventoryStyles.gridCol}>
                                <Text style={inventoryStyles.addressLabel}>{t.customer || 'Customer'}</Text>
                                <Text style={[inventoryStyles.addressText, { fontWeight: '700' }]}>{soReturnData.customer_name || 'N/A'}</Text>
                                <Text style={inventoryStyles.addressText}>
                                    {[
                                        soReturnData.customer_street,
                                        soReturnData.customer_street_line2,
                                        soReturnData.customer_city,
                                        soReturnData.customer_state && `${soReturnData.customer_state}-${soReturnData.customer_pincode || ""}`
                                    ].filter(Boolean).join(", ") || "N/A"}
                                </Text>
                                {soReturnData.customer_gstin && (
                                    <Text style={inventoryStyles.addressText}>{t.gstin}: {soReturnData.customer_gstin}</Text>
                                )}
                            </View>

                            {/* Column 2: Store (Return To) */}
                            <View style={inventoryStyles.gridCol}>
                                <Text style={inventoryStyles.addressLabel}>{t.store || 'Store'}</Text>
                                <Text style={[inventoryStyles.addressText, { fontWeight: '700' }]}>{soReturnData.store_name || "N/A"}</Text>
                                <Text style={inventoryStyles.addressText}>
                                    {[
                                        soReturnData.store_street,
                                        soReturnData.store_street_line2,
                                        soReturnData.store_city,
                                        soReturnData.store_state && `${soReturnData.store_state}-${soReturnData.store_pincode || ""}`
                                    ].filter(Boolean).join(", ") || "N/A"}
                                </Text>
                                {soReturnData.store_phone && (
                                    <Text style={inventoryStyles.addressText}>{t.phone}: {soReturnData.store_phone}</Text>
                                )}
                                {soReturnData.store_gstin && (
                                    <Text style={inventoryStyles.addressText}>{t.gstin}: {soReturnData.store_gstin}</Text>
                                )}
                            </View>
                        </View>

                        <Divider style={localStyles.divider} />

                        <View style={inventoryStyles.gridRow}>
                            <View style={inventoryStyles.gridCol}>
                                <View style={{ marginBottom: 8 }}>
                                    <Text style={inventoryStyles.addressLabel}>{t.return_date || 'Return Date'}</Text>
                                    <Text style={inventoryStyles.addressText}>{Utils.DateFormate(soReturnData.so_return_date, "DD/MM/YYYY")}</Text>
                                </View>
                                <View>
                                    <Text style={inventoryStyles.addressLabel}>{t.remarks || 'Remarks'}</Text>
                                    <Text style={inventoryStyles.addressText}>{soReturnData.remarks || "-"}</Text>
                                </View>
                            </View>
                            <View style={inventoryStyles.gridCol}>
                                <View style={{ marginBottom: 8 }}>
                                    <Text style={inventoryStyles.addressLabel}>{t.created_by || 'Created By'}</Text>
                                    <Text style={inventoryStyles.addressText}>{soReturnData.created_name || "N/A"}</Text>
                                </View>
                                {soReturnData?.fy_name && (
                                    <View>
                                        <Text style={inventoryStyles.addressLabel}>{c?.financial_year || 'Financial Year'}</Text>
                                        <Text style={inventoryStyles.addressText}>{soReturnData.fy_name}</Text>
                                    </View>
                                )}
                            </View>
                        </View>
                    </View>
                )}

                {(hasPermission(permissionModule.SALES_RETURN, permissionActions.PRINT) || false) && soReturnData?.config?.download_button && (
                    <View style={inventoryStyles.receiptActions}>
                        <TouchableOpacity onPress={() => setIncludeImage(!includeImage)} style={inventoryStyles.checkboxRow}>
                            <Checkbox status={includeImage ? 'checked' : 'unchecked'} color={selectedTheme.primary} />
                            <Text style={inventoryStyles.checkboxLabel}>{t.include_image}</Text>
                        </TouchableOpacity>
                        <View style={{ flexDirection: 'row', gap: 12 }}>
                            <TouchableOpacity onPress={handleDownload} style={inventoryStyles.iconBtn} disabled={isDownloading}>
                                {isDownloading ? (
                                    <ActivityIndicator size="small" color={selectedTheme.primary} />
                                ) : (
                                    <MaterialCommunityIcons name="download" size={22} color={selectedTheme.primary} />
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
            </Surface>
        );
    };

    const config = soReturnData?.config || {};

    return (
        <PermissionGuard resource={permissionModule.SALES_RETURN} action={permissionActions.VIEW}>
            <PageContainer
                title={soReturnData?.so_return_number || t.so_return}
                rightAction={
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        {config.activity && !isEdit && (
                            <TouchableOpacity onPress={() => setActivityVisible(true)}>
                                <MaterialCommunityIcons name="clock-outline" size={24} color={theme.colors.onSurface} />
                            </TouchableOpacity>
                        )}
                        {config.edit && !isEdit && hasPermission(permissionModule.SALES_RETURN, permissionActions.EDIT) && (
                            <TouchableOpacity onPress={() => setIsEdit(true)}>
                                <MaterialCommunityIcons name="pencil-outline" size={24} color={theme.colors.primary} />
                            </TouchableOpacity>
                        )}
                        {isEdit && (
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                                <TouchableOpacity onPress={() => handleSave(false)} style={[localStyles.btn, { backgroundColor: selectedTheme.primary }]}>
                                    <Text style={localStyles.btnText}>{c.save || 'Save'}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity onPress={() => handleSave(true)} style={[localStyles.btn, { backgroundColor: selectedTheme.primary }]}>
                                    <Text style={localStyles.btnText}>{t.save_and_approve || 'Save & Approve'}</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                        {!isEdit && config.approve && hasPermission(permissionModule.SALES_RETURN, permissionActions.APPROVE) && (
                            <TouchableOpacity onPress={handleApprove} style={[localStyles.btn, { backgroundColor: selectedTheme.primary }]}>
                                <Text style={localStyles.btnText}>{c.approve || 'Approve'}</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                }
            >
                <CommonDataTable
                    gridName={isEdit ? GRID_NAMES.SO_RETURN_ITEM_DETAILS_EDIT : GRID_NAMES.SO_RETURN_ITEM_DETAILS_VIEW}
                    data={items}
                    totalRecords={items.length}
                    loading={isLoading}
                    gridColumns={isEdit ? gridColumns : columns}
                    renderCard={isEdit ? (item, index) => (
                        <SOReturnItemCard
                            item={item}
                            mode={isEdit ? 'edit' : 'view'}
                            onItemChange={(it, field, val) => handleItemChange(index, it, field, val)}
                            onDelete={() => handleDeleteItem(item, index)}
                            reasons={damageReasons}
                            isSameState={isSameState}
                            serialCount={getRowSerialCodes(item).length}
                            canEditSerial={true}
                            onOpenSerialModal={() => setSerialModal({ visible: true, rowIndex: index })}
                        />
                    ) : undefined}
                    onNewPress={isEdit ? () => setModalVisible(true) : undefined}
                    newButtonLabel={c.add_item || 'Add Item'}
                    showNewButton={isEdit}
                    refreshing={isLoading}
                    onRefresh={loadData}
                    headerLeftOfNewButton={isEdit && config.activity ? (
                        <TouchableOpacity
                            onPress={() => setActivityVisible(true)}
                            style={{
                                width: 38,
                                height: 38,
                                borderRadius: 8,
                                borderWidth: 1,
                                borderColor: theme.colors.outline,
                                justifyContent: 'center',
                                alignItems: 'center',
                                backgroundColor: '#fff',
                                marginRight: 8,
                            }}
                        >
                            <MaterialCommunityIcons name="clock-outline" size={20} color={theme.colors.onSurface} />
                        </TouchableOpacity>
                    ) : undefined}
                    ListHeaderComponent={
                        <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
                            {renderHeaderDetails()}
                        </View>
                    }
                    ListFooterComponent={(() => {
                        const hasItems = items.length > 0;
                        const displaySubTotal = (hasItems && soReturnSummary?.total !== undefined)
                            ? soReturnSummary.total
                            : Number(soReturnData?.sub_total || 0);

                        const displayDiscount = (hasItems && soReturnSummary?.total_discount_amt !== undefined)
                            ? soReturnSummary.total_discount_amt
                            : Number(soReturnData?.discount_amt || 0);

                        const displayTaxable = (hasItems && soReturnSummary?.total_taxable_amt !== undefined)
                            ? soReturnSummary.total_taxable_amt
                            : Number(soReturnData?.total_taxable_amt || 0);

                        const displayCgst = (hasItems && soReturnSummary?.cgst !== undefined)
                            ? soReturnSummary.cgst
                            : Number(soReturnData?.total_cgst_amt || 0);

                        const displaySgst = (hasItems && soReturnSummary?.sgst !== undefined)
                            ? soReturnSummary.sgst
                            : Number(soReturnData?.total_sgst_amt || 0);

                        const displayIgst = (hasItems && soReturnSummary?.igst !== undefined)
                            ? soReturnSummary.igst
                            : Number(soReturnData?.total_igst_amt || 0);

                        const displayGrandTotal = (hasItems && soReturnSummary?.netTotal !== undefined)
                            ? soReturnSummary.netTotal
                            : (displayTaxable + displayCgst + displaySgst + displayIgst);

                        const displayVip = (hasItems && soReturnSummary?.vip !== undefined)
                            ? soReturnSummary.vip
                            : Number(soReturnData?.very_special_discount_amt || 0);

                        const displayVipOn = (hasItems && soReturnSummary?.very_special_discount_on)
                            ? soReturnSummary.very_special_discount_on
                            : resolveVipDiscountOn(soReturnData, 'after_tax');
                        const isBeforeTaxVip = displayVipOn === 'before_tax';

                        const displayTotalCharge = (hasItems && soReturnSummary?.totalCharge !== undefined)
                            ? soReturnSummary.totalCharge
                            : Number(soReturnData?.total_charge || 0);

                        const displayRoundOff = (hasItems && soReturnSummary?.round_off !== undefined)
                            ? soReturnSummary.round_off
                            : Number(soReturnData?.round_off || 0);

                        const displayIsRoundOff = (hasItems && soReturnSummary?.is_round_off !== undefined)
                            ? Boolean(soReturnSummary.is_round_off)
                            : resolveIsRoundOff(soReturnData, soReturnData?.total_amount);

                        const displayNetPayable = (hasItems && soReturnSummary?.finalNetTotal !== undefined)
                            ? soReturnSummary.finalNetTotal
                            : Number(soReturnData?.total_amount || 0);

                        return (
                            <View style={{ padding: 16, paddingBottom: 100 }}>
                                <Surface style={localStyles.summaryCard} elevation={2}>
                                    <Text style={localStyles.summaryTitle}>{t.so_summary || 'Sales Order Return Summary'}</Text>
                                    <View style={localStyles.summaryRow}>
                                        <Text style={localStyles.summaryLabel}>{t.sub_total || 'Sub Total'}</Text>
                                        <Text style={localStyles.summaryValue}>{Utils.RupeesDisplay(displaySubTotal)}</Text>
                                    </View>
                                    {Number(displayDiscount || 0) > 0 && (
                                        <View style={localStyles.summaryRow}>
                                            <Text style={[localStyles.summaryLabel, { color: '#10B981' }]}>{t.discount || 'Discount'}</Text>
                                            <Text style={[localStyles.summaryValue, { color: '#10B981' }]}>-{Utils.RupeesDisplay(displayDiscount)}</Text>
                                        </View>
                                    )}
                                    {isBeforeTaxVip && Number(displayVip || 0) > 0 && (
                                        <View style={localStyles.summaryRow}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                <Text style={[localStyles.summaryLabel, { color: theme.colors.error }]}>
                                                    {t.vip_discount || 'VIP Discount'} ({t.before_tax || 'Before Tax'})
                                                </Text>
                                                <VipDiscountInfo />
                                            </View>
                                            <Text style={[localStyles.summaryValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(displayVip)}</Text>
                                        </View>
                                    )}
                                    <View style={localStyles.summaryRow}>
                                        <Text style={localStyles.summaryLabel}>{t.taxable_amt || 'Taxable Amount'}</Text>
                                        <Text style={localStyles.summaryValue}>{Utils.RupeesDisplay(displayTaxable)}</Text>
                                    </View>
                                    {isSameState ? (
                                        <>
                                            <View style={localStyles.summaryRow}>
                                                <Text style={localStyles.summaryLabel}>{t.cgst || 'CGST'}</Text>
                                                <Text style={localStyles.summaryValue}>+{Utils.RupeesDisplay(displayCgst)}</Text>
                                            </View>
                                            <View style={localStyles.summaryRow}>
                                                <Text style={localStyles.summaryLabel}>{t.sgst || 'SGST'}</Text>
                                                <Text style={localStyles.summaryValue}>+{Utils.RupeesDisplay(displaySgst)}</Text>
                                            </View>
                                        </>
                                    ) : (
                                        <View style={localStyles.summaryRow}>
                                            <Text style={localStyles.summaryLabel}>{t.igst || 'IGST'}</Text>
                                            <Text style={localStyles.summaryValue}>+{Utils.RupeesDisplay(displayIgst)}</Text>
                                        </View>
                                    )}
                                    <View style={localStyles.summaryRow}>
                                        <Text style={[localStyles.summaryLabel, { fontWeight: '600' }]}>{t.total || t.grand_total || 'Total'}</Text>
                                        <Text style={[localStyles.summaryValue, { fontWeight: '600' }]}>{Utils.RupeesDisplay(displayGrandTotal)}</Text>
                                    </View>
                                    {!isBeforeTaxVip && Number(displayVip || 0) > 0 && (
                                        <View style={localStyles.summaryRow}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                <Text style={[localStyles.summaryLabel, { color: theme.colors.error }]}>
                                                    {t.vip_discount || 'VIP Discount'} ({t.after_tax || 'After Tax'})
                                                </Text>
                                                <VipDiscountInfo />
                                            </View>
                                            <Text style={[localStyles.summaryValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(displayVip)}</Text>
                                        </View>
                                    )}
                                    <View style={localStyles.summaryRow}>
                                        <Text style={localStyles.summaryLabel}>{t.total_charge || 'Total Charge'}</Text>
                                        <Text style={localStyles.summaryValue}>{Utils.RupeesDisplay(displayTotalCharge)}</Text>
                                    </View>
                                    <View style={[localStyles.summaryRow, { alignItems: 'center', marginVertical: 2 }]}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                            {isEdit && (
                                                <AppSwitch
                                                    value={displayIsRoundOff}
                                                    onValueChange={(val) => onRoundOffChange(val)}
                                                />
                                            )}
                                            <Text style={localStyles.summaryLabel}>{t.round_off || 'Round Off'}</Text>
                                        </View>
                                        <Text style={localStyles.summaryValue}>
                                            {formatSignedRoundOff(displayRoundOff, Utils.RupeesDisplay)}
                                        </Text>
                                    </View>
                                    <Divider style={{ marginVertical: 8 }} />
                                    <View style={localStyles.summaryRow}>
                                        <Text style={localStyles.totalLabel}>{t.net_payable || 'Net Payable'}</Text>
                                        <Text style={localStyles.totalValue}>{Utils.RupeesDisplay(displayNetPayable)}</Text>
                                    </View>
                                </Surface>

                                <Surface style={[CommonStyles.formCard, { marginTop: 16 }]}>
                                    <CustomImageUpload
                                        backendImages={backendFiles}
                                        title={c.attachments || 'Attachments'}
                                        localImages={localImages}
                                        onPickImages={pickImages}
                                        onRemoveLocal={removeLocalImage}
                                        disabled={!isEdit}
                                        onBackendDeleteSuccess={() => dispatch(GetFiles({ id, type: 'so_return' }))}
                                        skipConfirmation={true}
                                        deleteAction={DeleteFile}
                                    />
                                </Surface>
                            </View>
                        );
                    })()}
                />

                <AddSOReturnItemModal
                    visible={modalVisible}
                    onClose={() => setModalVisible(false)}
                    onSubmit={handleSOItemsFromPopup}
                    store_id={soReturnData?.store_id}
                    customer_id={soReturnData?.customer_id}
                    so_id={soReturnData?.so_id}
                    title={t.add_item || 'Add Item'}
                />

                <SOReturnActivityModal
                    visible={activityVisible}
                    onClose={() => setActivityVisible(false)}
                    soReturnId={id as string}
                />

                <EditSOReturnModal
                    visible={editModalVisible}
                    onClose={() => setEditModalVisible(false)}
                    isEdit={true}
                    editSOReturnId={id}
                    onSuccess={() => loadData()}
                />

                {(() => {
                    const activeRow = serialModal.rowIndex !== null ? items[serialModal.rowIndex] : null;
                    const isApiMode = !isEdit && Boolean(activeRow?.so_return_item_id);
                    const canEditModal = isEdit || Boolean(soReturnData?.config?.edit);
                    return (
                        <ReturnSerialCodeModal
                            visible={serialModal.visible && Boolean(activeRow)}
                            onHide={() => setSerialModal({ visible: false, rowIndex: null })}
                            type="so_return"
                            productName={activeRow?.product_variant_name || ''}
                            qty={Number(activeRow?.quantity || 0)}
                            dcItemId={activeRow?.dc_item_id || null}
                            returnItemId={activeRow?.so_return_item_id || null}
                            initialCodes={activeRow ? getRowSerialCodes(activeRow) : []}
                            initialRemovedCodes={activeRow?.removed_serial_codes || []}
                            apiMode={isApiMode}
                            canEdit={canEditModal}
                            onSaveLocal={({ codes, removedCodes }) => {
                                if (serialModal.rowIndex === null) return;
                                setItems((prev: any[]) =>
                                    prev.map((it: any, i: number) =>
                                        i === serialModal.rowIndex
                                            ? { ...it, serial_codes: codes, removed_serial_codes: removedCodes }
                                            : it
                                    )
                                );
                            }}
                            onSavedApi={() => {
                                fetchReturnSerialCodes();
                            }}
                        />
                    );
                })()}
            </PageContainer>
        </PermissionGuard>
    );
};

const localStyles = StyleSheet.create({
    headerCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    addressToggle: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        marginTop: 8,
        backgroundColor: '#F8FAFC',
        borderRadius: 8,
        gap: 4,
    },
    addressToggleText: {
        fontSize: 13,
        fontWeight: '600',
        color: theme.colors.primary,
    },
    divider: {
        marginVertical: 12,
        backgroundColor: '#E2E8F0',
    },
    summaryCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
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
        marginBottom: 4,
    },
    summaryLabel: {
        fontSize: 14,
        color: '#64748B',
    },
    summaryValue: {
        fontSize: 14,
        fontWeight: '700',
        color: '#1E293B',
    },
    totalLabel: {
        fontSize: 15,
        fontWeight: '800',
        color: '#1E293B',
    },
    totalValue: {
        fontSize: 18,
        fontWeight: '900',
        color: theme.colors.primary,
    },
    btn: {
        backgroundColor: theme.colors.primary,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 6,
        justifyContent: 'center',
        alignItems: 'center',
    },
    btnText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 13,
    },
});

export default SalesReturnFormScreen;
