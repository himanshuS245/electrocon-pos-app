import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { Surface, Divider, Checkbox } from 'react-native-paper';

import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import { AppDispatch, currentScreenLangData, setGlobalLoading, userTheme } from '@store';
import { theme } from '@theme';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { Utils } from '@services';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';

import {
    GetGrnSingle,
    GetGRNItems,
    SubmitGRNItems,
    GRNSummaryAdd,
    GrnApprove,
    CheckUnassignedStock,
    GRNCheckIn,
    grn as selectGrnSingle,
    grn_loading as selectGrnSingleLoading,
    grn_items as selectGrnItems,
    grn_items_loading as selectGrnItemsLoading,
    RemoveGRNItem,
    files as selectGrnUploads,
    GetFiles,
    makeFileEmpty
} from './grnSlice';
import { useGrn } from './useGrn';
import AddGRNItemModal from './components/AddGRNItemModal';
import GRNItemCard from './components/GRNItemCard';
import GRNActivityModal from './components/GRNActivityModal';
import DataTableImage from '@/src/components/DataTableImage';
import CommonDataTable from '@/src/components/CommonDataTable';
import { GRID_NAMES } from '@/src/constants/common-constants';
import { useImagePreview } from '@/src/hooks/useImagePreview';
import ImagePreviewModal from '@/src/components/ImagePreviewModal';
import ROUTES from '@/src/constants/route-constants';
import ConfirmDialog from '@components/ConfirmDialog';
import SettleStockDialog from '@components/SettleStockDialog';
import useImageUpload from '@/src/hooks/useImageUpload';
import CustomImageUpload from '@/src/components/CustomImageUpload';
import { CommonStyles } from '@/src/styles/common-styles';
import { useReceiptActions } from '@/src/hooks/useReceiptActions';
import { receipt_const } from '@/src/constants/common-constants';
import SerialCodeScannerModal from '@/src/components/SerialCodeScannerModal';
import { getSerialCodesByGrn } from '@/src/services/serialCodeService';

interface GRNFormScreenProps {
    id: string;
    mode: 'view' | 'edit';
}

const GRNFormScreen: React.FC<GRNFormScreenProps> = ({ id, mode }) => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const t = useSelector(currentScreenLangData('grn'));
    const c = useSelector(currentScreenLangData('common'));
    const selectedTheme = useSelector(userTheme);

    const grnSingle = useSelector(selectGrnSingle);
    const loading = useSelector(selectGrnSingleLoading);
    const itemsLoading = useSelector(selectGrnItemsLoading);
    const { imagePreview, handleImageClick, closeImagePreview } = useImagePreview();
    const { hasPermission } = usePermission();
    const { downloadReceipt, isDownloading } = useReceiptActions();

    const [isEdit, setIsEdit] = useState(mode === 'edit');
    const [addModalVisible, setAddModalVisible] = useState(false);
    const [activityVisible, setActivityVisible] = useState(false);
    const [addressExpanded, setAddressExpanded] = useState(false);
    const [confirmVisible, setConfirmVisible] = useState(false);
    const [unassignedSettleVisible, setUnassignedSettleVisible] = useState(false);
    const [unassignedSettleItems, setUnassignedSettleItems] = useState<any[]>([]);
    const [settleLoading, setSettleLoading] = useState(false);
    const [includeImage, setIncludeImage] = useState(false);
    const [scannerVisible, setScannerVisible] = useState(false);
    const [scannerRowIndex, setScannerRowIndex] = useState<number | null>(null);
    const [serialCodesByGrnItem, setSerialCodesByGrnItem] = useState<Record<string, any[]>>({});
    const canEditSerialCodes = hasPermission(permissionModule.GRN, permissionActions.EDIT);

    const getRowSerialCodes = (row: any) => {
        if (Array.isArray(row?.serial_codes)) return row.serial_codes;
        if (row?.grn_item_id && Array.isArray(serialCodesByGrnItem[row.grn_item_id])) {
            return serialCodesByGrnItem[row.grn_item_id];
        }
        return [];
    };

    const isSameState = useMemo(() => {
        return (grnSingle?.vendor_state && grnSingle?.store_billing_state) ? grnSingle?.vendor_state === grnSingle?.store_billing_state : true;
    }, [grnSingle]);

    const grnUploads = useSelector(selectGrnUploads);
    const { localImages, pickImages, removeLocalImage, handleUpload, clearLocalImages } = useImageUpload('grn');
    const [backendImages, setBackendImages] = useState<any[]>([]);

    useEffect(() => {
        if (grnUploads && grnUploads.length > 0 && JSON.stringify(grnUploads) !== JSON.stringify(backendImages)) {
            setBackendImages(grnUploads);
        }
    }, [grnUploads, backendImages]);

    useEffect(() => {
        return () => {
            setBackendImages([]);
            clearLocalImages();
            dispatch(makeFileEmpty());
        };
    }, [clearLocalImages, dispatch]);

    const handleBackendImageDeleteSuccess = (uploadId: number) => {
        setBackendImages(prev => prev.filter(img => img.upload_id !== uploadId));
    };

    const handleDownload = useCallback(() => {
        downloadReceipt({
            type: receipt_const[1].type,
            id: id,
            includeImage,
            itemKey: 'grn_items',
            productIdKey: 'product_id',
            productNameKey: 'product_variant_name',
            translationKeys: t
        });
    }, [downloadReceipt, includeImage, id, t]);

    const {
        items,
        setItems,
        grnSummary,
        setGRNSummary,
        calculateGRN,
        handleItemChange,
        handleItemDelete,
        setDataInItems,
        itemPayloadGanerate,
        summaryPayloadGanerate,
        hasValidationError,
        fieldValidationErrors,
        setFieldValidationErrors,
        removeErrorsForItem
    } = useGrn({ isSameState });

    const mergePoItemsToItems = (newItemsFromPO: any[], addTime = true) => {
        const prevItems = [...items];
        const existingPoIds = new Set(prevItems.map(item => item.po_id));

        const transformedNewItems = newItemsFromPO
            .filter((item) => !existingPoIds.has(item.po_id))
            .map((item) => {
                const received_quantity = addTime ? 0 : Number(item.received_qty ?? 0);
                const remaining_qty = Number(item.remaining_qty);
                const quantity = addTime ? remaining_qty < 0 ? 0 : remaining_qty : received_quantity;//if remaining is minus then do it zero

                const unit_price = item.unit_price !== undefined ? Number(item.unit_price) : 0;
                const charges = item.charges !== undefined ? Number(item.charges) : 0;
                const nlc_price = item.nlc_price !== undefined ? Number(item.nlc_price) : 0;
                const po_price = item.po_price !== undefined ? Number(item.po_price) : 0;
                let gst_rate = !addTime ? Number(item.igst_rate) + Number(item.sgst_rate) + Number(item.cgst_rate) : Number(item.gst_rate);

                return {
                    ...item,
                    gst_rate,
                    variant_name: item.product_variant_name,
                    received_quantity,
                    remaining_qty,
                    quantity,
                    unit_price,
                    po_price,
                    charges,
                    nlc_price,
                    sub_total: 0,
                    igst_rate: 0,
                    sgst_rate: 0,
                    cgst_rate: 0,
                    igst_amt: 0,
                    sgst_amt: 0,
                    cgst_amt: 0,
                    item_total: 0,
                    net_payable: 0,
                };
            });

        const data = [...prevItems, ...transformedNewItems];
        const { updatedItems } = calculateGRN(data);
        setItems(updatedItems);
    };
    const gridColumns = useMemo(() => [
        { field: "product_image", header: t.product_image, required: true },
        { field: "po_number", header: t.po_number },
        { field: "product_name", header: t.product_name, required: true },
        { field: "uom_code", header: t.uom },
        { field: "ordered_quantity", header: t.order_qty },
        { field: "po_price", header: t.po_price },
        { field: "received_quantity", header: t.receive_qty },
        { field: "nlc_price", header: t.nlc },
        { field: "total_price", header: t.sub_total },
        { field: "unit_price", header: t.price },
        { field: "charges", header: t.charges },
        { field: "quantity", header: t.receiving_qty, required: isEdit },
        { field: "discount_type", header: t.discount_type, required: isEdit },
        { field: "discount_amt", header: t.total_discount },
        { field: "taxable_amt", header: t.taxable_amt },
        { field: "igst", header: t.igst },
        { field: "sgst", header: t.sgst },
        { field: "cgst", header: t.cgst },
        { field: "net_payable", header: t.item_total, required: true }
    ].filter(Boolean), [t, isEdit]);

    const loadData = useCallback(async () => {
        dispatch(setGlobalLoading(true));
        try {
            await dispatch(GetFiles({ type: "grn", id: id as string }));
            await dispatch(GetGrnSingle(id));
            const itemsRes = await dispatch(GetGRNItems(id));

            if (GetGRNItems.fulfilled.match(itemsRes)) {
                const data = itemsRes.payload.data || [];
                mergePoItemsToItems(data, false);
            }
            try {
                const scRes = await getSerialCodesByGrn(id);
                setSerialCodesByGrnItem(scRes?.data?.by_grn_item || {});
            } catch {
                // ignore non-blocking fetch error
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [id, calculateGRN, dispatch]);

    useEffect(() => {
        if (id) {
            loadData();
        }
    }, [id]);

    const columns = [
        {
            field: "product_image",
            header: t.product_image,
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
        { field: "po_number", header: t.po_number, isSubtitle: true },
        {
            field: "product_name",
            required: true,
            header: t.product_name,
            isTitle: true,
            body: (row: any) => (
                <View>
                    <Text style={{ fontWeight: '700' }}>{row.product_variant_name}</Text>
                    <Text variant="caption" style={{ color: '#64748B' }}>({row.hsn_code})</Text>
                </View>
            )
        },
        { field: "uom_code", header: t.uom },
        { field: "ordered_quantity", header: t.order_qty, body: (rowData: any) => `${Utils.QUANTITY_DECIMAL(rowData?.ordered_quantity || 0)} ${rowData?.uom_code || ""}` },
        { field: "po_price", header: t.po_price, body: (rowData: any) => `${Utils.RupeesDisplay(rowData?.unit_price)}` },
        { field: "received_quantity", header: t.receive_qty, body: (rowData: any) => `${Utils.QUANTITY_DECIMAL(rowData?.received_qty || 0)} ${rowData?.uom_code}` },
        { field: "unit_price", header: t.price, required: true, body: (row: any) => `${Utils.RupeesDisplay(row?.unit_price)}` },
        { field: "charges", header: t.charges, body: (rowData: any) => `${Utils.RupeesDisplay(rowData?.charges)}` },
        { field: "nlc_price", header: t.nlc, body: (row: any) => `${Utils.RupeesDisplay(row?.nlc_price)}` },
        { field: "total_price", header: t.sub_total, body: (row: any) => `${Utils.RupeesDisplay(row?.total_price)}` },
        {
            field: "discount_amt", header: t.total_discount, body: (rowData: any) => {
                const discountAmount = Number(rowData?.discount_amt || 0).toFixed(2);
                const discountValue = Number(rowData?.discount_value || 0).toFixed(2);

                if (!discountAmount || discountAmount == "0.00" || discountAmount == "0") {
                    return "-";
                }
                if (rowData?.discount_type == 'percent') {
                    return Utils.RupeesDisplay(`${discountAmount} (${discountValue}%)`);
                }
                let ans = Utils.RupeesDisplay(discountAmount);
                return ans;
            }
        },
        { field: "taxable_amt", header: t.taxable_amt, body: (row: any) => `${Utils.RupeesDisplay(row?.taxable_amt)}` },
        ...(isSameState ? [
            {
                field: "cgst",
                header: t.cgst,
                body: (row: any) => (
                    `${row?.cgst_amt && row?.cgst_amt !== "0.00" ? `${Utils.RupeesDisplay(row?.cgst_amt)} (${Number(row?.cgst_rate || 0).toFixed(2)}%)` : '-'}`
                )
            },
            {
                field: "sgst",
                header: t.sgst,
                body: (row: any) => (
                    `${row?.sgst_amt && row?.sgst_amt !== "0.00" ? `${Utils.RupeesDisplay(row?.sgst_amt)} (${Number(row?.sgst_rate || 0).toFixed(2)}%)` : '-'}`
                )
            },
        ] : [
            {
                field: "igst",
                header: t.igst,
                body: (row: any) => (
                    `${row?.igst_amt && row?.igst_amt !== "0.00" ? `${Utils.RupeesDisplay(row?.igst_amt)} (${Number(row?.igst_rate || 0).toFixed(2)}%)` : '-'}`
                )
            },
        ]),
        { field: "net_payable", header: t.net_total, required: true, body: (row: any) => `${Utils.RupeesDisplay(row?.net_payable)}` },
    ];

    const handleSave = async (shouldNavigate = true) => {
        const payloadItems = itemPayloadGanerate(
            items.map((row: any) => ({
                ...row,
                serial_codes: getRowSerialCodes(row),
            }))
        );
        const payloadSummary = summaryPayloadGanerate(grnSummary);

        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(SubmitGRNItems({ id, data: { items: payloadItems } }));
            if (SubmitGRNItems.fulfilled.match(res)) {
                await dispatch(GRNSummaryAdd({ id, data: payloadSummary }));
                await handleUpload(id as string);
                if (shouldNavigate) {
                    Toast.show({ type: 'success', text1: 'GRN Saved Successfully' });
                    router.push(ROUTES.MAIN.GRN as any);
                }
                return true;
            } else {
                Toast.show({ type: 'error', text1: res.payload as string || 'Failed to save GRN' });
                return false;
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const onApproveClick = async () => {
        try {
            const checkRes = await dispatch(CheckUnassignedStock({ grn_id: id }));
            if (CheckUnassignedStock.fulfilled.match(checkRes)) {
                const unassignedData = checkRes.payload?.data || checkRes.payload || [];
                if (Array.isArray(unassignedData) && unassignedData.length > 0) {
                    setUnassignedSettleItems(unassignedData);
                    setUnassignedSettleVisible(true);
                    return;
                }
            }
        } catch (error) {
            console.error("Check unassigned stock error:", error);
        }
        setConfirmVisible(true);
    };

    const handleApprove = async () => {
        dispatch(setGlobalLoading(true));
        try {
            // Save if in edit mode (or just always save as per web)
            if (isEdit) {
                const saved = await handleSave(false);
                if (!saved) return;
            }

            // Check-in first
            const checkInRes = await dispatch(GRNCheckIn(id));
            if (GRNCheckIn.fulfilled.match(checkInRes)) {
                // Then Approve
                const approveRes = await dispatch(GrnApprove(id));
                if (GrnApprove.fulfilled.match(approveRes)) {
                    Toast.show({ type: 'success', text1: 'GRN Save and Approve Successfully' });
                    router.push(ROUTES.MAIN.GRN as any);
                } else {
                    Toast.show({ type: 'error', text1: approveRes.payload as string || 'Failed to approve' });
                }
            } else {
                Toast.show({ type: 'error', text1: checkInRes.payload as string || 'Error in Save and Approve GRN' });
            }
        } finally {
            dispatch(setGlobalLoading(false));
            setConfirmVisible(false);
        }
    };

    const handleConfirmSettleApprove = async (settledChoices: any[]) => {
        setSettleLoading(true);
        try {
            if (isEdit) {
                const saved = await handleSave(false);
                if (!saved) return;
            }

            const checkInRes = await dispatch(GRNCheckIn(id));
            if (GRNCheckIn.fulfilled.match(checkInRes)) {
                const settle_items = (settledChoices || []).map((s: any) => ({
                    variant_id: s.variant_id,
                    is_settle: Boolean(s.is_settle)
                }));
                const approveRes = await dispatch(GrnApprove({ id, settle_items }));
                if (GrnApprove.fulfilled.match(approveRes)) {
                    Toast.show({ type: 'success', text1: 'GRN Save and Approve Successfully' });
                    setUnassignedSettleVisible(false);
                    router.push(ROUTES.MAIN.GRN as any);
                } else {
                    Toast.show({ type: 'error', text1: approveRes.payload as string || 'Failed to approve' });
                }
            } else {
                Toast.show({ type: 'error', text1: checkInRes.payload as string || 'Error in Save and Approve GRN' });
            }
        } finally {
            setSettleLoading(false);
        }
    };

    const handleCheckIn = async () => {
        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(GRNCheckIn(id));
            if (GRNCheckIn.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'GRN Checked In' });
                router.push(ROUTES.MAIN.GRN as any);
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const confirmDelete = async (rowData: any, index: number) => {
        let updatedItems = [...items];

        // Check if it's a direct GRN item (no grn_item_id) or existing GRN item
        if (!rowData?.grn_item_id) {
            // Direct item - just remove from local state
            updatedItems.splice(index, 1);
            calculateGRN(updatedItems);
            removeErrorsForItem(rowData?.po_id || 'direct', rowData?.variant_id, index);
        } else {
            // Existing GRN item - call API to remove
            dispatch(setGlobalLoading(true));
            try {
                const result = await dispatch(RemoveGRNItem(rowData?.grn_item_id));
                if (RemoveGRNItem.fulfilled.match(result)) {
                    updatedItems = updatedItems.filter(item => item.grn_item_id !== rowData?.grn_item_id);
                    let summary = calculateGRN(updatedItems);
                    const payloadSummary = summaryPayloadGanerate(summary);
                    await dispatch(GRNSummaryAdd({ id: id, data: payloadSummary }));
                    Toast.show({ type: "success", text1: "GRN Item Deleted Successfully" });
                    removeErrorsForItem(rowData?.po_id || 'direct', rowData?.variant_id, index);
                } else {
                    Toast.show({ type: "error", text1: result.payload as string || "Failed to delete item" });
                }
            } finally {
                dispatch(setGlobalLoading(false));
            }
        }
    };

    if (loading && !grnSingle) {
        return (
            <View style={[styles.container, { justifyContent: 'center' }]}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
            </View>
        );
    }

    const config = grnSingle?.config || {};
    const isSubmitDisabled = hasValidationError || items?.length === 0 || items?.some((item) => Number(item?.quantity) <= 0);

    return (
        <PageContainer
            title={grnSingle?.grn_number || t.grn}
            rightAction={
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    {config.activity && (
                        <TouchableOpacity onPress={() => setActivityVisible(true)}>
                            <MaterialCommunityIcons name="clock-outline" size={24} color={theme.colors.onSurface} />
                        </TouchableOpacity>
                    )}
                    {config.edit && !isEdit && hasPermission(permissionModule.GRN, permissionActions.EDIT) && (
                        <TouchableOpacity onPress={() => setIsEdit(true)}>
                            <MaterialCommunityIcons name="pencil-outline" size={24} color={theme.colors.primary} />
                        </TouchableOpacity>
                    )}
                    {isEdit && (
                        <TouchableOpacity
                            onPress={() => handleSave()}
                            disabled={isSubmitDisabled}
                            style={[
                                localStyles.saveBtn,
                                { backgroundColor: isSubmitDisabled ? '#94A3B8' : selectedTheme.primary }
                            ]}
                        >
                            <Text style={localStyles.saveBtnText}>{c.save}</Text>
                        </TouchableOpacity>
                    )}
                    {!isEdit && config.approve && hasPermission(permissionModule.GRN, permissionActions.APPROVE) && (
                        <TouchableOpacity onPress={onApproveClick}>
                            <MaterialCommunityIcons name="check-decagram-outline" size={24} color={theme.colors.primary} />
                        </TouchableOpacity>
                    )}
                    {!isEdit && config.check_in && hasPermission(permissionModule.GRN, permissionActions.CHECK_IN) && (
                        <TouchableOpacity onPress={handleCheckIn}>
                            <MaterialCommunityIcons name="import" size={24} color={theme.colors.primary} />
                        </TouchableOpacity>
                    )}
                </View>
            }
        >
            <CommonDataTable
                gridName={isEdit ? GRID_NAMES.GRN_ITEM_DETAILS_EDIT : GRID_NAMES.GRN_ITEM_DETAILS_VIEW}
                data={items}
                totalRecords={items?.length || 0}
                loading={itemsLoading}
                gridColumns={gridColumns}
                renderCard={(item, index, config) => {
                    const rowCodes = getRowSerialCodes(item);
                    const count = rowCodes.length || Number(item?.scanned_code_count || 0);
                    return (
                        <GRNItemCard
                            item={item}
                            mode={isEdit ? 'edit' : 'view'}
                            onItemChange={handleItemChange}
                            onDelete={() => confirmDelete(item, index)}
                            showScanButton={isEdit || Boolean(item?.grn_item_id)}
                            scannedCodeCount={count}
                            onScanPress={() => {
                                setScannerRowIndex(index);
                                setScannerVisible(true);
                            }}
                            isSameState={isSameState}
                            gridColumns={gridColumns}
                            config={config}
                            errors={fieldValidationErrors}
                        />
                    );
                }}
                onNewPress={isEdit ? () => setAddModalVisible(true) : undefined}
                newButtonLabel={c.add}
                showNewButton={isEdit && config.add_item_section}
                isSelectable={false}
                refreshing={loading}
                onRefresh={() => loadData()}
                ListHeaderComponent={
                    <View style={styles.formContent}>
                        <Surface style={localStyles.headerCard} elevation={1}>
                            <View style={styles.infoCardHeader}>
                                <View style={{ flex: 1, marginRight: 8 }}>
                                    <Text style={styles.infoCardTitle}>{grnSingle?.vendor_name}</Text>
                                    <Text style={styles.infoCardSubtitle}>{grnSingle?.grn_number}</Text>
                                </View>
                                <View style={{ flexShrink: 0 }}>
                                    <Text style={[styles.badge, styles[`badge-${config.severity}` as keyof typeof styles] as any]}>
                                        {grnSingle?.status}
                                    </Text>
                                </View>
                            </View>

                            <TouchableOpacity
                                style={localStyles.addressToggle}
                                onPress={() => setAddressExpanded(!addressExpanded)}
                            >
                                <Text style={localStyles.addressToggleText}>
                                    {addressExpanded ? (t.hide_details || 'Hide Details') : (t.show_addresses_and_info || 'Show Addresses & Info')}
                                </Text>
                                <MaterialCommunityIcons
                                    name={addressExpanded ? 'chevron-up' : 'chevron-down'}
                                    size={20}
                                    color={theme.colors.primary}
                                />
                            </TouchableOpacity>

                            {addressExpanded && (
                                <View style={{ marginTop: 12 }}>
                                    <View style={styles.gridRow}>
                                        <View style={styles.gridCol}>
                                            <Text style={styles.addressLabel}>{t.from_to}</Text>
                                            <Text style={styles.addressText}>
                                                {[
                                                    grnSingle?.vendor_line1,
                                                    grnSingle?.vendor_line2,
                                                    grnSingle?.vendor_city,
                                                    grnSingle?.vendor_state,
                                                    grnSingle?.vendor_zipcode
                                                ].filter(Boolean).join(", ") || "N/A"}
                                            </Text>
                                            <Text variant="caption">{t.phone}: {grnSingle?.vendor_phone || "N/A"}</Text>
                                            <Text variant="caption">{t.gstin}: {grnSingle?.vendor_gstin || "N/A"}</Text>
                                        </View>
                                    </View>
                                    <Divider style={{ marginVertical: 12 }} />
                                    <View style={styles.gridRow}>
                                        <View style={styles.gridCol}>
                                            <Text style={styles.addressText}>{grnSingle?.store_name || "N/A"}</Text>
                                            <Text style={styles.addressLabel}>{t.bill_to}</Text>
                                            <Text style={styles.addressText}>
                                                {[
                                                    grnSingle?.store_billing_line1,
                                                    grnSingle?.store_billing_line2,
                                                    grnSingle?.store_billing_city,
                                                    grnSingle?.store_billing_state,
                                                    grnSingle?.store_billing_zipcode
                                                ].filter(Boolean).join(", ")}
                                            </Text>
                                        </View>
                                        <View style={styles.gridCol}>
                                            <Text style={styles.addressText}>{grnSingle?.store_name || "N/A"}</Text>
                                            <Text style={styles.addressLabel}>{t.ship_to}</Text>
                                            <Text style={styles.addressText}>
                                                {[
                                                    grnSingle?.store_shipping_line1,
                                                    grnSingle?.store_shipping_line2,
                                                    grnSingle?.store_shipping_city,
                                                    grnSingle?.store_shipping_state,
                                                    grnSingle?.store_shipping_zipcode
                                                ].filter(Boolean).join(", ")}
                                            </Text>
                                        </View>
                                    </View>
                                    <Divider style={{ marginVertical: 8 }} />
                                    <View style={styles.gridRow}>
                                        <View style={styles.gridCol}>
                                            <Text style={styles.addressLabel}>{t.grn_date}</Text>
                                            <Text style={styles.addressText}>{Utils.DateFormate(grnSingle?.grn_date, "DD/MM/YYYY")}</Text>
                                        </View>
                                        <View style={styles.gridCol}>
                                            <Text style={styles.addressLabel}>{t.bill_no}</Text>
                                            <Text style={styles.addressText}>{grnSingle?.bill_no || "N/A"}</Text>
                                        </View>
                                        <View style={styles.gridCol}>
                                            <Text style={styles.addressLabel}>{c.financial_year || "Financial Year"}</Text>
                                            <Text style={styles.addressText}>{grnSingle?.fy_name || "N/A"}</Text>
                                        </View>
                                        <View style={styles.gridCol}>
                                            <Text style={styles.addressLabel}>{t.created_by}</Text>
                                            <Text style={styles.addressText}>{grnSingle?.created_name || "N/A"}</Text>
                                        </View>
                                        <View style={styles.gridCol}>
                                            <Text style={styles.addressLabel}>{t.remarks}</Text>
                                            <Text style={styles.addressText}>{grnSingle?.remarks || "N/A"}</Text>
                                        </View>
                                    </View>
                                </View>
                            )}

                            {config?.download_button && hasPermission(permissionModule.GRN, permissionActions.PRINT) && (
                                <View style={styles.receiptActions}>
                                    <TouchableOpacity onPress={() => setIncludeImage(!includeImage)} style={styles.checkboxRow}>
                                        <Checkbox status={includeImage ? 'checked' : 'unchecked'} color={selectedTheme.primary} />
                                        <Text style={styles.checkboxLabel}>{t.include_image || 'Include Image'}</Text>
                                    </TouchableOpacity>
                                    <View style={{ flexDirection: 'row', gap: 12 }}>
                                        <TouchableOpacity onPress={handleDownload} style={styles.iconBtn} disabled={isDownloading}>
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
                    </View>
                }
                ListFooterComponent={
                    <View style={styles.formContent}>
                        <Surface style={localStyles.summaryCard} elevation={2}>
                            <Text style={localStyles.summaryTitle}>{t.grn_summary}</Text>
                            <View style={localStyles.summaryRow}>
                                <Text style={localStyles.summaryLabel}>{t.taxable_amt}</Text>
                                <Text style={localStyles.summaryValue}>{Utils.RupeesDisplay(grnSummary?.total_taxable_amt || 0)}</Text>
                            </View>
                            <View style={localStyles.summaryRow}>
                                <Text style={localStyles.summaryLabel}>{isSameState ? t.cgst : t.igst}</Text>
                                <Text style={localStyles.summaryValue}>{isSameState ? Utils.RupeesDisplay(grnSummary?.cgst || 0) : Utils.RupeesDisplay(grnSummary?.igst || 0)}</Text>
                            </View>
                            {isSameState && (
                                <View style={localStyles.summaryRow}>
                                    <Text style={localStyles.summaryLabel}>{t.sgst}</Text>
                                    <Text style={localStyles.summaryValue}>{Utils.RupeesDisplay(grnSummary?.sgst || 0)}</Text>
                                </View>
                            )}
                            <View style={localStyles.summaryRow}>
                                <Text style={localStyles.summaryLabel}>{t.total_discount}</Text>
                                <Text style={[localStyles.summaryValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(grnSummary?.total_discount_amt || 0)}</Text>
                            </View>
                            <Divider style={{ marginVertical: 8 }} />
                            <View style={localStyles.summaryRow}>
                                <Text style={localStyles.totalLabel}>{t.net_payable}</Text>
                                <Text style={localStyles.totalValue}>{Utils.RupeesDisplay(grnSummary?.netTotal || 0)}</Text>
                            </View>
                        </Surface>

                        {/* Attachment Section */}
                        <Surface style={[CommonStyles.formCard, { marginTop: 16 }]} elevation={1}>
                            <CustomImageUpload
                                backendImages={backendImages}
                                title={c.attachments}
                                localImages={localImages}
                                onPickImages={pickImages}
                                onRemoveLocal={removeLocalImage}
                                onBackendDeleteSuccess={handleBackendImageDeleteSuccess}
                                limit={10}
                                disabled={!isEdit}
                            />
                        </Surface>
                    </View>
                }
            />

            <AddGRNItemModal
                visible={addModalVisible}
                onClose={() => setAddModalVisible(false)}
                onSubmit={(newItems) => setDataInItems(newItems)}
                vendor_id={grnSingle?.vendor_id}
                store_id={grnSingle?.store_id}
                grn_id={id}
                title={t.add_po_items}
            />

            <GRNActivityModal
                visible={activityVisible}
                onClose={() => setActivityVisible(false)}
                grnId={id}
            />

            <ConfirmDialog
                visible={confirmVisible}
                type="confirm"
                message={t.approve_grn}
                onConfirm={handleApprove}
                onCancel={() => setConfirmVisible(false)}
            />

            <SettleStockDialog
                visible={unassignedSettleVisible}
                items={unassignedSettleItems}
                onConfirm={handleConfirmSettleApprove}
                onCancel={() => setUnassignedSettleVisible(false)}
                loading={settleLoading}
            />

            <ImagePreviewModal
                visible={imagePreview.visible}
                images={imagePreview.images}
                currentIndex={imagePreview.index}
                onClose={closeImagePreview}
            />

            {scannerVisible && scannerRowIndex !== null && items[scannerRowIndex] && (
                <SerialCodeScannerModal
                    visible={scannerVisible}
                    onHide={() => {
                        setScannerVisible(false);
                        setScannerRowIndex(null);
                    }}
                    productName={items[scannerRowIndex]?.product_variant_name || ''}
                    qty={
                        !isEdit
                            ? Number(items[scannerRowIndex]?.received_qty || items[scannerRowIndex]?.quantity || 0)
                            : Number(items[scannerRowIndex]?.quantity || 0)
                    }
                    grnItemId={items[scannerRowIndex]?.grn_item_id || null}
                    storeId={grnSingle?.store_id || null}
                    initialCodes={getRowSerialCodes(items[scannerRowIndex])}
                    initialRemovedIds={items[scannerRowIndex]?.removed_serial_code_ids || []}
                    apiMode={!isEdit && Boolean(items[scannerRowIndex]?.grn_item_id)}
                    canEdit={canEditSerialCodes}
                    onSaveLocal={({ codes, removedIds }) => {
                        setItems((prev) =>
                            prev.map((row, idx) =>
                                idx === scannerRowIndex
                                    ? {
                                        ...row,
                                        serial_codes: codes,
                                        removed_serial_code_ids: removedIds,
                                        scanned_code_count: codes.length,
                                    }
                                    : row
                            )
                        );
                    }}
                    onSavedApi={(data) => {
                        const updatedCodes = Array.isArray(data?.codes) ? data.codes : [];
                        const targetId = items[scannerRowIndex]?.grn_item_id;
                        if (targetId) {
                            setSerialCodesByGrnItem((prev) => ({
                                ...prev,
                                [targetId]: updatedCodes,
                            }));
                        }
                        setItems((prev) =>
                            prev.map((row, idx) =>
                                idx === scannerRowIndex
                                    ? {
                                        ...row,
                                        serial_codes: updatedCodes,
                                        removed_serial_code_ids: [],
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

const localStyles = StyleSheet.create({
    headerCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
    },
    addressToggle: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 12,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    addressToggleText: {
        fontSize: 12,
        color: theme.colors.primary,
        fontWeight: '700',
        marginRight: 4,
    },
    summaryCard: {
        marginTop: 16,
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    summaryTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: theme.colors.secondary,
        marginBottom: 12,
    },
    saveBtn: {
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 8,
        minHeight: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    saveBtnText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 14,
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    summaryLabel: {
        fontSize: 14,
        color: '#64748B',
    },
    summaryValue: {
        fontSize: 14,
        color: '#1E293B',
        fontWeight: '600',
    },
    totalLabel: {
        fontSize: 16,
        fontWeight: '900',
        color: '#1E293B',
    },
    totalValue: {
        fontSize: 18,
        fontWeight: '900',
        color: theme.colors.primary,
    },
});

export default GRNFormScreen;
