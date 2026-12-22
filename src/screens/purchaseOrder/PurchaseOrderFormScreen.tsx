import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { Surface, Divider, Checkbox } from 'react-native-paper';

import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import ReminderSection from '@components/Reminder/ReminderSection';
import TermsAndConditionSelect from '@components/TermsAndConditionSelect';
import { AppDispatch, currentScreenLangData, getVariantAllowUOM, setGlobalLoading, userTheme } from '@store';
import { theme } from '@theme';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { Utils } from '@services';
import { hasPermission } from '@helpers/permission-helper';
import { permissionActions, permissionModule } from '@constants/permission-constants';

import {
    fetchSinglePurchaseOrder,
    fetchPurchaseOrderItemById,
    selectSinglePurchaseOrder,
    selectSinglePurchaseOrderLoading,
    newPurchaseOrderItemAction,
    fetchPOSummary,
    finalizePurchaseOrderAction,
    poSentAction,
    deletePurchaseOrderItemAction,
} from './purchaseOrderSlice';
import { usePo } from './usePo';
import AddPoItemModal from './components/AddPoItemModal';
import PurchaseOrderItemCard from './components/PurchaseOrderItemCard';
import PurchaseOrderActivityModal from './components/PurchaseOrderActivityModal';
import DataTableImage from '@/src/components/DataTableImage';
import CommonDataTable from '@/src/components/CommonDataTable';
import { GRID_NAMES } from '@/src/constants/common-constants';
import { CommonStyles } from '@/src/styles/common-styles';
import { useImagePreview } from '@/src/hooks/useImagePreview';
import { fetchTermsConditionByType } from '../terms-condition/termsConditionSlice';
import ImagePreviewModal from '@/src/components/ImagePreviewModal';
import ROUTES from '@/src/constants/route-constants';
import usePermission from '@/src/hooks/use-permission';
import { useReceiptActions } from '@/src/hooks/useReceiptActions';
import { receipt_const } from '@/src/constants/common-constants';
import AdditionalChargesModal from '@/src/components/AdditionalChargesModal';

interface PurchaseOrderFormScreenProps {
    id: string;
    mode: 'view' | 'edit';
}

const PurchaseOrderFormScreen: React.FC<PurchaseOrderFormScreenProps> = ({ id, mode }) => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const t = useSelector(currentScreenLangData('purchase')) as any;
    const c = useSelector(currentScreenLangData('common')) as any;
    const selectedTheme = useSelector(userTheme);
    const singleOrder = useSelector(selectSinglePurchaseOrder);
    const loading = useSelector(selectSinglePurchaseOrderLoading);
    const { imagePreview, handleImageClick, closeImagePreview } = useImagePreview();
    const { hasPermission } = usePermission();
    const { downloadReceipt, isDownloading } = useReceiptActions();

    const [isEdit, setIsEdit] = useState(mode === 'edit');
    const [activeTab, setActiveTab] = useState<'items' | 'reminders'>('items');
    const [addModalVisible, setAddModalVisible] = useState(false);
    const [activityVisible, setActivityVisible] = useState(false);
    const [addressExpanded, setAddressExpanded] = useState(false);
    const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
    const [includeImage, setIncludeImage] = useState(false);
    const [chargesModalVisible, setChargesModalVisible] = useState(false);
    const isSameState = useMemo(() => {
        return (singleOrder?.store_state && singleOrder?.vendor_state) ? singleOrder?.store_state === singleOrder?.vendor_state : true
    }, [singleOrder]);

    // usePo hook for calculations
    const { items, setItems, termsId, setTermsId, poSummary, setPoSummary, calculatePO, handleItemChange, handleItemDelete, setDataInItems, itemPayloadGanerate, summaryPayloadGanerate, hasValidationError, fieldValidationErrors, setFieldValidationErrors, onChargesChange
    } = usePo({ isSameState });

    const getAllowUOM = async (variant_id: string) => {
        const res = await dispatch(getVariantAllowUOM(variant_id));
        if (getVariantAllowUOM.fulfilled.match(res)) {
            const data = res?.payload?.data;
            const allowUoms = data.map((uom: any) => ({
                uom_id: uom?.uom_id,
                uom_code: uom?.uom_code,
                uom_name: uom?.uom_name,
                is_decimal_allow: uom?.is_decimal_allow
            }));
            return allowUoms;
        }
    }
    const loadData = useCallback(async () => {
        dispatch(setGlobalLoading(true));
        try {
            await dispatch(fetchTermsConditionByType('PO'));
            const poRes = await dispatch(fetchSinglePurchaseOrder(id));

            const itemsRes = await dispatch(fetchPurchaseOrderItemById(id));
            if (fetchPurchaseOrderItemById.fulfilled.match(itemsRes)) {
                const normalized = await Promise.all(
                    (itemsRes?.payload?.data || []).map(async (it: any) => {
                        const quantity = Number(it.quantity || 0);
                        const price = Number(it.price || 0);
                        const igst = Number(it.igst_rate || 0);
                        const cgst = Number(it.cgst_rate || 0);
                        const sgst = Number(it.sgst_rate || 0);
                        const gst_rate = igst + cgst + sgst;

                        let allowUoms = it.allowUoms || [];
                        if (!allowUoms.length) {
                            allowUoms = await getAllowUOM(it.variant_id);
                        }

                        return {
                            ...it,
                            quantity,
                            price,
                            charges: Number(it.charges || 0),
                            discount_type: it.discount_type || 'percent',
                            discount_value: Number(it.discount_value || 0),
                            gst_rate,
                            allowUoms: allowUoms || []
                        };
                    })
                );

                const poData = poRes?.payload?.data?.[0];
                const poCharges = Array.isArray(poData?.charges) ? poData.charges : [];
                const totalChargesGross = poCharges.reduce((sum: number, c: any) => sum + (Number(c.total_amount) || (Number(c.amount) + Number(c.gst_amount)) || 0), 0);
                const totalChargesNet = poCharges.reduce((sum: number, c: any) => sum + Number(c.amount || 0), 0);
                const totalChargesGst = poCharges.reduce((sum: number, c: any) => sum + Number(c.gst_amount || 0), 0);

                const { updatedItems: calcItems, summary } = calculatePO(normalized);
                setItems(calcItems);

                const finalGrossCharges = totalChargesGross > 0 ? totalChargesGross : (Number(poData?.total_charge || 0) + Number(poData?.total_charge_gst || 0));
                setPoSummary({
                    ...summary,
                    charges: poCharges,
                    total_charge: Number(poData?.total_charge || totalChargesNet),
                    total_charge_gst: Number(poData?.total_charge_gst || totalChargesGst),
                    total_amount: finalGrossCharges,
                    netTotal: Number((summary.netTotal + finalGrossCharges).toFixed(2)),
                } as any);

                // Set termsId from PO data if available
                if (poData?.terms_id) {
                    setTermsId(poData.terms_id);
                }
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [id, calculatePO, setItems, setPoSummary, dispatch]);

    useEffect(() => {
        loadData();
    }, [id]);

    const handleDownload = useCallback(() => {
        downloadReceipt({
            type: receipt_const[0].type,
            id: id,
            includeImage,
            itemKey: 'po_items',
            productIdKey: 'product_id',
            productNameKey: 'product_variant_name',
            translationKeys: t
        });
    }, [downloadReceipt, includeImage, id, t]);

    const handlePoReturn = useCallback(() => {
        router.push({
            pathname: ROUTES.MAIN.NEW_PURCHASE_RETURN as any,
            params: {
                po_id: id,
                vendor_id: singleOrder?.vendor_id,
                store_id: singleOrder?.store_id
            }
        });
    }, [id, singleOrder]);

    const gridColumns = useMemo(() => [
        {
            field: "image",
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
        { field: "uom_code", header: t.uom, },
        { field: "quantity", header: t.request_qty, required: true, body: (row: any) => Utils.QUANTITY_DECIMAL(row?.quantity) },
        { field: "price", header: t.po_price, required: true, body: (row: any) => Utils.RupeesDisplay(row?.price) },
        {
            field: "taxable_amt",
            header: t.taxable_total,
            body: (row: any) => {
                const quantity = parseFloat(row?.quantity ?? 0);
                const price = parseFloat(row?.price ?? 0);
                const taxable = row?.taxable_amt ?? (quantity * price);
                return (
                    <Text>
                        {Utils.RupeesDisplay(taxable)}
                    </Text>
                );
            }
        },
        ...(isSameState ? [
            { field: "cgst", header: t.cgst, body: (row: any) => row?.cgst_amt ? `${Utils.RupeesDisplay(row?.cgst_amt)} (${Number(row?.cgst_rate || 0)}%)` : '-' },
            { field: "sgst", header: t.sgst, body: (row: any) => row?.sgst_amt ? `${Utils.RupeesDisplay(row?.sgst_amt)} (${Number(row?.sgst_rate || 0)}%)` : '-' },
        ] : [
            { field: "igst", header: t.igst, body: (row: any) => row?.igst_amt ? `${Utils.RupeesDisplay(row?.igst_amt)} (${Number(row?.igst_rate || 0)}%)` : '-' },
        ]),
        {
            field: "charges",
            header: t.charges || 'Charges',
            body: (row: any) => Utils.RupeesDisplay(row?.charges || 0)
        },
        {
            field: "total",
            header: t.total,
            body: (row: any) => {
                const total = row?.total ?? (parseFloat(row?.quantity || 0) * parseFloat(row?.price || 0));
                return Utils.RupeesDisplay(total)
            }
        },
    ], [t, isSameState, handleImageClick]);

    const handleSave = async () => {
        const { summary } = calculatePO(items);
        const payloadItems = itemPayloadGanerate(items);
        try {
            dispatch(setGlobalLoading(true));
            const res: any = await dispatch(newPurchaseOrderItemAction({ data: { items: payloadItems }, id }));
            if (newPurchaseOrderItemAction.fulfilled.match(res)) {
                const payload = summaryPayloadGanerate(summary);
                await dispatch(fetchPOSummary({ data: payload, po_id: id }));
                Toast.show({ type: 'success', text1: 'Item Added Successfully' });
                router.push({ pathname: ROUTES.MAIN.PURCHASE } as any);
            } else {
                const errorMessage = typeof (res.payload) === "string" ? res.payload : res.payload?.message || "Failed to add item";
                Toast.show({ type: 'error', text1: errorMessage });
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const handleApprove = async () => {
        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(finalizePurchaseOrderAction(id));
            if (finalizePurchaseOrderAction.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'PO Approved' });
                router.push({ pathname: ROUTES.MAIN.PURCHASE } as any);
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const handleSent = async () => {
        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(poSentAction(id));
            if (poSentAction.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'PO Sent' });
                router.push({ pathname: ROUTES.MAIN.PURCHASE } as any);
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const confirmDelete = async (rowData: any) => {
        if (!rowData?.po_item_id) {
            const updatedErrors: any = { ...fieldValidationErrors };
            delete updatedErrors[`${rowData.variant_id}_price`];
            delete updatedErrors[`${rowData.variant_id}_quantity`];
            setFieldValidationErrors(updatedErrors);
            Toast.show({ type: 'success', text1: 'Item Deleted Successfully' });
            let updatedItems = items.filter((item) => {
                return !(item.variant_id === rowData.variant_id && item.po_item_id === undefined);
            });
            const { updatedItems: calcItems, summary } = calculatePO(updatedItems);
            setItems(calcItems);
            setPoSummary(summary);
            return;
        }

        let res = await dispatch(deletePurchaseOrderItemAction(rowData.po_item_id));
        if (deletePurchaseOrderItemAction.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: 'Item Deleted Successfully' });
            let updatedItems = items.filter((item) => item.po_item_id !== rowData.po_item_id);
            const { updatedItems: calcItems, summary } = calculatePO(updatedItems);
            setItems(calcItems);
            setPoSummary(summary);
            const payload = summaryPayloadGanerate(summary);
            dispatch(fetchPOSummary({ po_id: id, data: payload }));

            const updatedErrors: any = { ...fieldValidationErrors };
            delete updatedErrors[`${rowData.variant_id}_price`];
            delete updatedErrors[`${rowData.variant_id}_quantity`];
            setFieldValidationErrors(updatedErrors);
        } else {
            Toast.show({ type: 'error', text1: res.payload as string || 'Failed to delete' });
        }
    };

    if (loading && !singleOrder) {
        return (
            <View style={[styles.container, { justifyContent: 'center' }]}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
            </View>
        );
    }
    const OnEditClick = async () => {
        setIsEdit(true);
    };
    const config = singleOrder?.config || {};
    let isSubmitDisabled = hasValidationError || items?.length == 0 || items?.some((item) => item?.quantity <= 0 || item?.price <= 0);

    return (
        <PageContainer
            title={singleOrder?.po_number || t.purchase}
            rightAction={
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    {singleOrder?.config?.activity && (
                        <TouchableOpacity onPress={() => setActivityVisible(true)}>
                            <MaterialCommunityIcons name="clock-outline" size={24} color={theme.colors.onSurface} />
                        </TouchableOpacity>
                    )}
                    {items?.length === 0 ? (
                        hasPermission(permissionModule.PURCHASE, permissionActions.EDIT) && (
                            <TouchableOpacity onPress={() => router.push({ pathname: ROUTES.MAIN.PURCHASE + '/new' as any, params: { id, mode: 'edit' } })}>
                                <MaterialCommunityIcons name="pencil-outline" size={24} color={theme.colors.primary} />
                            </TouchableOpacity>
                        )
                    ) : (
                        <>
                            {config.edit && !isEdit && hasPermission(permissionModule.PURCHASE, permissionActions.EDIT) && (
                                <TouchableOpacity onPress={OnEditClick}>
                                    <MaterialCommunityIcons name="pencil-outline" size={24} color={theme.colors.primary} />
                                </TouchableOpacity>
                            )}
                            {isEdit && hasPermission(permissionModule.PURCHASE, permissionActions.EDIT) && (
                                <TouchableOpacity
                                    onPress={handleSave}
                                    style={{
                                        backgroundColor: selectedTheme.primary,
                                        paddingVertical: 8,
                                        paddingHorizontal: 14,
                                        borderRadius: 8,
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        minHeight: 35,
                                    }}
                                    activeOpacity={0.8}
                                >
                                    <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>{c.save}</Text>
                                </TouchableOpacity>
                            )}
                            {!isEdit && config.approve && hasPermission(permissionModule.PURCHASE, permissionActions.APPROVE) && (
                                <TouchableOpacity onPress={handleApprove}>
                                    <MaterialCommunityIcons name="check-decagram-outline" size={24} color={theme.colors.primary} />
                                </TouchableOpacity>
                            )}
                            {!isEdit && config.sent && hasPermission(permissionModule.PURCHASE, permissionActions.SENT) && (
                                <TouchableOpacity onPress={handleSent}>
                                    <MaterialCommunityIcons name="send-outline" size={24} color={theme.colors.primary} />
                                </TouchableOpacity>
                            )}
                        </>
                    )}
                </View>
            }
        >
            <CommonDataTable
                gridName={GRID_NAMES.PURCHASE_ORDER_ITEMS}
                data={items}
                totalRecords={items?.length || 0}
                loading={loading}
                gridColumns={gridColumns}
                renderCard={isEdit ? (item) => (
                    <PurchaseOrderItemCard
                        item={item}
                        mode="edit"
                        onItemChange={handleItemChange}
                        onDelete={confirmDelete}
                        isSameState={isSameState}
                    />
                ) : undefined}
                onNewPress={isEdit ? () => { setAddModalVisible(true) } : undefined}
                newButtonLabel={c.add}
                showNewButton={isEdit}
                isSelectable={false}
                refreshing={loading}
                onRefresh={() => loadData()}
                ListHeaderComponent={
                    <Surface style={styles.headerCard} elevation={1}>
                        <View style={styles.infoCardHeader}>
                            <View style={{ flex: 1, marginRight: 8 }}>
                                <Text style={styles.infoCardTitle} numberOfLines={2}>{singleOrder?.vendor_name}</Text>
                                <Text style={styles.infoCardSubtitle}>{singleOrder?.po_number}</Text>
                            </View>
                            <Text style={[styles.badge, styles[`badge-${config.severity}` as keyof typeof styles] as any, { flexShrink: 0 }]}>
                                {singleOrder?.status}
                            </Text>
                        </View>

                        <TouchableOpacity
                            style={localStyles.addressToggle}
                            onPress={() => setAddressExpanded(!addressExpanded)}
                        >
                            <Text style={localStyles.addressToggleText}>
                                {addressExpanded ? (t.hide_details || 'Hide Details') : (t.show_addresses_and_summary || 'Show Addresses & Summary')}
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
                                                singleOrder?.vendor_street,
                                                singleOrder?.vendor_street_line2,
                                                singleOrder?.vendor_city,
                                                singleOrder?.vendor_state,
                                                singleOrder?.vendor_pincode
                                            ].filter(Boolean).join(", ") || "N/A"}
                                        </Text>
                                        <Text>{t.phone}: {singleOrder?.vendor_phone || "N/A"}</Text>
                                        <Text>{t.gstin}: {singleOrder?.vendor_gstin || "N/A"}</Text>
                                    </View>
                                </View>
                                <Divider style={{ marginBottom: 12 }} />
                                <View style={styles.gridRow}>
                                    <View style={styles.gridCol}>
                                        <Text style={styles.addressLabel}>{singleOrder?.store_name || "N/A"}</Text>
                                        <Text style={styles.addressLabel}>{t.billing_address}</Text>
                                        <Text style={styles.addressText}>
                                            {`${singleOrder?.store_street}, ${singleOrder?.store_street_line2}, ${singleOrder?.store_city}, ${singleOrder?.store_state}, ${singleOrder?.store_pincode}`}
                                        </Text>
                                    </View>
                                    <View style={styles.gridCol}>
                                        <Text style={styles.addressLabel}>{singleOrder?.store_name || "N/A"}</Text>
                                        <Text style={styles.addressLabel}>{t.shipping_address}</Text>
                                        <Text style={styles.addressText}>
                                            {`${singleOrder?.shipping_street}, ${singleOrder?.shipping_street_line2}, ${singleOrder?.shipping_city}, ${singleOrder?.shipping_state}, ${singleOrder?.shipping_pincode}`}
                                        </Text>
                                    </View>
                                </View>
                                <Divider style={{ marginVertical: 8 }} />
                                <View style={styles.gridRow}>
                                    {singleOrder?.quotation_no && <View style={styles.gridCol}>
                                        <Text style={styles.addressLabel}>{t.purchase_enquiry + " #"}</Text>
                                        <Text style={styles.addressText}>{singleOrder?.quotation_no || "N/A"}</Text>
                                    </View>}
                                    <View style={styles.gridCol}>
                                        <Text style={styles.addressLabel}>{t.po_date}</Text>
                                        <Text style={styles.addressText}>{Utils.DateFormate(singleOrder?.po_date, "DD/MM/YYYY")}</Text>
                                    </View>
                                    <View style={styles.gridCol}>
                                        <Text style={styles.addressLabel}>{c.financial_year || "Financial Year"}</Text>
                                        <Text style={styles.addressText}>{singleOrder?.fy_name || "N/A"}</Text>
                                    </View>
                                    <View style={styles.gridCol}>
                                        <Text style={styles.addressLabel}>{t.created_by}</Text>
                                        <Text style={styles.addressText}>{singleOrder?.created_name || "N/A"}</Text>
                                    </View>
                                </View>
                            </View>
                        )}

                        {singleOrder?.config?.download_button && hasPermission(permissionModule.PURCHASE, permissionActions.PRINT) && (
                            <View style={styles.receiptActions}>
                                <TouchableOpacity onPress={() => setIncludeImage(!includeImage)} style={styles.checkboxRow}>
                                    <Checkbox status={includeImage ? 'checked' : 'unchecked'} color={selectedTheme.primary} />
                                    <Text style={styles.checkboxLabel}>{t.include_image}</Text>
                                </TouchableOpacity>
                                <View style={{ flexDirection: 'row', gap: 12 }}>
                                    {((singleOrder?.status == "Completed" || singleOrder?.status == "Partial") && hasPermission(permissionModule.PURCHASE_RETURN, permissionActions.ADD)) && (
                                        <TouchableOpacity onPress={handlePoReturn} style={styles.iconBtn}>
                                            <MaterialCommunityIcons name="keyboard-return" size={22} color={selectedTheme.primary} />
                                        </TouchableOpacity>
                                    )}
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
                }
                ListFooterComponent={
                    <View style={styles.formContent}>
                        <Surface style={localStyles.summaryCard} elevation={2}>
                            <Text style={localStyles.summaryTitle}>{t.order_summary}</Text>
                            <View style={localStyles.summaryRow}>
                                <Text style={localStyles.summaryLabel}>{t.taxable_total}</Text>
                                <Text style={localStyles.summaryValue}>{Utils.RupeesDisplay(poSummary?.total_taxable_amt || 0)}</Text>
                            </View>
                            <View style={localStyles.summaryRow}>
                                <Text style={localStyles.summaryLabel}>{isSameState ? t.cgst : t.igst}</Text>
                                <Text style={localStyles.summaryValue}>{isSameState ? Utils.RupeesDisplay(poSummary?.cgst || 0) : Utils.RupeesDisplay(poSummary?.igst || 0)}
                                </Text>
                            </View>
                            {isSameState && (
                                <View style={localStyles.summaryRow}>
                                    <Text style={localStyles.summaryLabel}>{t.sgst}</Text>
                                    <Text style={localStyles.summaryValue}>{Utils.RupeesDisplay(poSummary?.sgst || 0)}</Text>
                                </View>
                            )}
                            {/* Additional Charges Row */}
                            <View style={[localStyles.summaryRow, { alignItems: 'center', marginVertical: 4 }]}>
                                <View style={{ flex: 1, paddingRight: 8 }}>
                                    <Text style={localStyles.summaryLabel}>{t.additional_charges || 'Additional Charges'}</Text>
                                    {Number(poSummary?.total_amount || 0) > 0 && (
                                        <Text style={{ fontSize: 13, fontWeight: '600', color: theme.colors.secondary, marginTop: 2 }}>
                                            Charges: {Utils.RupeesDisplay(poSummary?.total_charge)} + GST: {Utils.RupeesDisplay(poSummary?.total_charge_gst)}
                                        </Text>
                                    )}
                                </View>
                                {isEdit ? (
                                    <TouchableOpacity
                                        onPress={() => setChargesModalVisible(true)}
                                        style={{ flexDirection: 'row', alignItems: 'center', gap: 3, height: 26, paddingVertical: 2, paddingHorizontal: 7, backgroundColor: `${selectedTheme.primary}15`, borderRadius: 6 }}
                                    >
                                        <MaterialCommunityIcons name="plus-circle-outline" size={13} color={selectedTheme.primary} />
                                        <Text style={{ fontSize: 12, fontWeight: '700', color: selectedTheme.primary }}>
                                            {Number(poSummary?.total_amount || 0) > 0 ? Utils.RupeesDisplay(poSummary?.total_amount) : (t.add || c.add || 'Add')}
                                        </Text>
                                    </TouchableOpacity>
                                ) : (
                                    Number(poSummary?.total_amount || 0) > 0 ? (
                                        <TouchableOpacity
                                            onPress={() => setChargesModalVisible(true)}
                                            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 26, paddingVertical: 2, paddingHorizontal: 7, backgroundColor: `${selectedTheme.primary}15`, borderRadius: 6 }}
                                        >
                                            <MaterialCommunityIcons name="eye-outline" size={14} color={selectedTheme.primary} />
                                            <Text style={{ fontSize: 12, fontWeight: '700', color: selectedTheme.primary }}>
                                                {Utils.RupeesDisplay(poSummary?.total_amount || 0)}
                                            </Text>
                                        </TouchableOpacity>
                                    ) : (
                                        <Text style={localStyles.summaryValue}>{Utils.RupeesDisplay(0)}</Text>
                                    )
                                )}
                            </View>

                            <Divider style={{ marginVertical: 8 }} />
                            <View style={localStyles.summaryRow}>
                                <Text style={localStyles.totalLabel}>{t.grand_total}</Text>
                                <Text style={localStyles.totalValue}>{Utils.RupeesDisplay(poSummary.netTotal)}</Text>
                            </View>
                        </Surface>

                        <TermsAndConditionSelect
                            termsId={termsId}
                            setTermsId={setTermsId}
                            mode={isEdit ? 'edit' : 'view'}
                        />

                        {hasPermission(permissionModule.PURCHASE, permissionActions.REMINDER) && (
                            <ReminderSection
                                referenceId={id}
                                type="PO"
                                listHeading={t.po_reminder_timeline}
                            />
                        )}
                    </View>
                }
            />
            <AddPoItemModal
                visible={addModalVisible}
                onClose={() => setAddModalVisible(false)}
                onSubmit={(newItems) => setDataInItems(newItems)}
                store_id={singleOrder?.store_id}
                title={t.add_po_items}
            />

            <PurchaseOrderActivityModal
                visible={activityVisible}
                onClose={() => setActivityVisible(false)}
                poId={id}
            />

            <ImagePreviewModal
                visible={imagePreview.visible}
                images={imagePreview.images}
                currentIndex={imagePreview.index}
                onClose={closeImagePreview}
            />

            <AdditionalChargesModal
                visible={chargesModalVisible}
                onHide={() => setChargesModalVisible(false)}
                value={poSummary.charges}
                onChange={onChargesChange}
                module="PO"
                cartItems={items}
                readonly={!isEdit}
            />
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
    tabBar: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
    tab: {
        paddingVertical: 12,
        marginRight: 24,
        borderBottomWidth: 2,
        borderBottomColor: 'transparent',
    },
    activeTab: {
        borderBottomColor: theme.colors.primary,
    },
    tabText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#64748B',
    },
    activeTabText: {
        color: theme.colors.primary,
    },
    itemCard: {
        marginBottom: 12,
        backgroundColor: '#fff',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    itemHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    itemName: {
        fontSize: 15,
        fontWeight: '800',
        color: '#1E293B',
    },
    itemSubText: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 2,
    },
    itemTotal: {
        fontSize: 15,
        fontWeight: '900',
        color: theme.colors.primary,
    },
    viewItemGrid: {
        flexDirection: 'row',
        marginTop: 12,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: '#F8FAFC',
    },
    viewItemCol: {
        flex: 1,
    },
    viewLabel: {
        fontSize: 10,
        color: '#94A3B8',
        textTransform: 'uppercase',
        fontWeight: '700',
    },
    viewValue: {
        fontSize: 13,
        color: '#334155',
        fontWeight: '600',
        marginTop: 2,
    },
    summaryCard: {
        padding: theme.spacing.s,
        backgroundColor: theme.colors.surface,
        borderRadius: theme.roundness,
        borderWidth: 1,
        borderColor: theme.colors.outline,
        marginVertical: theme.spacing.s,
    },
    summaryTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: theme.colors.secondary,
        marginBottom: 8,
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
    placeholderSection: {
        padding: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    placeholderText: {
        marginTop: 12,
        color: '#94A3B8',
        fontSize: 14,
    },
    activityItem: {
        flexDirection: 'row',
        paddingVertical: 12,
        paddingHorizontal: 8,
        borderLeftWidth: 2,
        borderLeftColor: '#E2E8F0',
        marginLeft: 8,
        gap: 12,
    },
    activityDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: theme.colors.primary,
        marginLeft: -14,
        marginTop: 4,
    },
    activityAction: {
        fontSize: 14,
        fontWeight: '700',
        color: '#1E293B',
    },
    activityDesc: {
        fontSize: 13,
        color: '#64748B',
        marginTop: 2,
    },
    activityTime: {
        fontSize: 11,
        color: '#94A3B8',
        marginTop: 4,
    },
    bottomActions: {
        padding: 16,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#E2E8F0',
        flexDirection: 'row',
        gap: 12,
    },
    actionBtn: {
        flex: 1,
    }
});

export default PurchaseOrderFormScreen;
