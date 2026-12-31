import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { Surface, Divider, Checkbox, TextInput } from 'react-native-paper';
import moment from 'moment';

import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import ReminderSection from '@components/Reminder/ReminderSection';
import TermsAndConditionSelect from '@components/TermsAndConditionSelect';
import { AppDispatch, currentScreenLangData, getVariantAllowUOM, setGlobalLoading, userTheme } from '@store';
import { theme } from '@theme';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { commonItemCardStyles as cardStyles } from '@/src/styles/common-item-card-styles';
import InputNumber from '@components/InputNumber';
import AppSwitch from '@components/AppSwitch';
import { Utils } from '@services';
import { formatSignedRoundOff, resolveIsRoundOff, resolveVipDiscountOn, toCurrency } from '@/src/helpers/decimalHelper';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';

import {
    fetchSingleSalesOrder,
    fetchSalesOrderItems,
    selectSingleSalesOrder,
    selectSingleSalesOrderLoading,
    updateSalesOrderSummary,
    saveSalesOrderAction,
    finalizeSalesOrderAction,
    generateEinvoiceAction,
    generateEwaybillAction,
    releaseSalesOrderAction,
    deleteSalesOrderAction,
    deleteSalesOrderOrderItemAction as deleteSalesOrderItemAction,
    syncSalesOrderToTally,
} from './salesOrderSlice';
import { useSo } from './useSo';
import AddSoItemModal from './components/AddSoItemModal';
import SalesOrderItemCard from './components/SalesOrderItemCard';
import SalesOrderActivityModal from './components/SalesOrderActivityModal';
import SaleSerialCodeScannerModal from '@/src/components/SaleSerialCodeScannerModal';
import { getSerialCodesBySo } from '@/src/services/serialCodeService';
import GenerateEinvoiceModal from './components/GenerateEinvoiceModal';
import DataTableImage from '@/src/components/DataTableImage';
import CommonDataTableRaw, { GridField } from '@/src/components/CommonDataTable';
const CommonDataTable = CommonDataTableRaw as any;
import { GRID_NAMES, receipt_const } from '@/src/constants/common-constants';
import { useReceiptActions } from '@/src/hooks/useReceiptActions';
import { useImagePreview } from '@/src/hooks/useImagePreview';
import { fetchTermsConditionByType } from '../terms-condition/termsConditionSlice';
import ImagePreviewModal from '@/src/components/ImagePreviewModal';
import ROUTES from '@/src/constants/route-constants';
import { PRICE_TYPE_OPTIONS, DEFAULT_PRICE_TYPE } from '@/src/constants/priceType';
import CustomImageUpload from '@/src/components/CustomImageUpload';
import { useImageUpload } from '@/src/hooks/useImageUpload';
import { fetchUomDD, GetConvertedQuantity } from '../uom/uomSlice';
import { DeleteFile, files, GetFiles } from '../grn/grnSlice';
import { CommonStyles } from '@/src/styles/common-styles';
import BottomModal from '@components/BottomModal';
import CommissionAgentSection from '../commission_person/components/CommissionAgentSection';
import AdditionalChargesModal from '@components/AdditionalChargesModal';
import useAllowNegativeStock from '@/src/hooks/useAllowNegativeStock';
import VipDiscountInfo from '@components/VipDiscountInfo';

const SalesOrderFormScreen: React.FC = () => {
    const { id, mode } = useLocalSearchParams<{ id: string; mode: 'view' | 'edit' }>();
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter() as any;
    const selectedTheme = useSelector(userTheme);
    const t = useSelector(currentScreenLangData('sales')) || {};
    const c = useSelector(currentScreenLangData('common')) || {};

    const singleOrder = useSelector(selectSingleSalesOrder);
    const loading = useSelector(selectSingleSalesOrderLoading);
    const backendFiles = useSelector(files);
    const { imagePreview, handleImageClick, closeImagePreview } = useImagePreview();
    const { hasPermission } = usePermission();
    const { downloadReceipt, isDownloading } = useReceiptActions();

    const [isEdit, setIsEdit] = useState(mode === 'edit');
    const [isAddModalVisible, setIsAddModalVisible] = useState(false);
    const [isActivityVisible, setIsActivityVisible] = useState(false);
    const [scannerVisible, setScannerVisible] = useState(false);
    const [scannerRowIndex, setScannerRowIndex] = useState<number | null>(null);
    const [serialCodesBySoItem, setSerialCodesBySoItem] = useState<Record<string, any[]>>({});

    const getRowSerialCodes = (row: any) => {
        if (Array.isArray(row?.serial_codes)) return row.serial_codes;
        if (row?.so_item_id && Array.isArray(serialCodesBySoItem[row.so_item_id])) {
            return serialCodesBySoItem[row.so_item_id];
        }
        return [];
    };

    useEffect(() => {
        if (!id) return;
        (async () => {
            try {
                const res = await getSerialCodesBySo(id as string);
                setSerialCodesBySoItem(res?.data?.by_so_item || {});
            } catch {
                // ignore non-blocking fetch
            }
        })();
    }, [id]);
    const [headerExpanded, setHeaderExpanded] = useState(false);
    const [includeGst, setIncludeGst] = useState(false);
    const [includeImage, setIncludeImage] = useState(false);
    const [chargesModalVisible, setChargesModalVisible] = useState(false);
    const debounceTimerRef = useRef<any>(null);

    const isSameState = useMemo(() => {
        return (singleOrder?.shipping_state && singleOrder?.store_state)
            ? singleOrder.shipping_state.trim().toLowerCase() === singleOrder.store_state.trim().toLowerCase()
            : true;
    }, [singleOrder]);

    const allowNegativeStock = useAllowNegativeStock();
    const allowNegativeStockRef = useRef(allowNegativeStock);

    useEffect(() => {
        allowNegativeStockRef.current = allowNegativeStock;
    }, [allowNegativeStock]);

    useEffect(() => {
        if (allowNegativeStock && items?.length > 0) {
            setItems((prevItems: any[]) => {
                let changed = false;
                const updated = prevItems.map((item: any) => {
                    if (item.errors?.quantity || item.errors?.stock) {
                        changed = true;
                        const newErrors = { ...item.errors };
                        delete newErrors.quantity;
                        delete newErrors.stock;
                        return { ...item, errors: newErrors };
                    }
                    return item;
                });
                return changed ? updated : prevItems;
            });
        }
    }, [allowNegativeStock]);

    const {
        items,
        setItems,
        soSummary,
        setSoSummary,
        calculationSO,
        handleValueChange,
        handleItemDelete,
        setDataInItems,
        termsId,
        setTermsId,
        buildPayload,
        soSumaryPayload,
        onDiscountChange,
        selectedCommissions,
        setSelectedCommissions,
        addCommissionAgent,
        removeCommissionAgent,
        updateCommissionAgent,
        onChargesChange,
        onRoundOffChange,
    } = useSo({ isSameState, includeGst });

    // When negative stock is toggled ON, clear any existing stock errors on items
    useEffect(() => {
        if (allowNegativeStock && items?.length > 0) {
            setItems((prevItems: any[]) => {
                let changed = false;
                const updated = prevItems.map((item: any) => {
                    if (item.errors?.quantity?.includes?.('Insufficient stock') || item.errors?.stock) {
                        changed = true;
                        const newErrors = { ...item.errors };
                        delete newErrors.quantity;
                        delete newErrors.stock;
                        return { ...item, errors: newErrors };
                    }
                    return item;
                });
                return changed ? updated : prevItems;
            });
        }
    }, [allowNegativeStock]);

    const {
        localImages,
        pickImages,
        removeLocalImage,
        handleUpload,
        clearLocalImages
    } = useImageUpload('sales');

    // GST Action States
    const [activeGstAction, setActiveGstAction] = useState<'einvoice' | 'ewaybill' | 'both' | null>(null);
    const [ewayModalVisible, setEwayModalVisible] = useState(false);
    const [ewayModalType, setEwayModalType] = useState<'ewaybill' | 'both'>('ewaybill');
    const [ewayFormData, setEwayFormData] = useState({ vehNo: "", distanceKm: "" });
    const [ewayFormErrors, setEwayFormErrors] = useState({ vehNo: "", distanceKm: "" });
    const [showEinvoiceModal, setShowEinvoiceModal] = useState(false);
    const [eInvoiceCreationType, setEInvoiceCreationType] = useState<number>(1);

    const loadData = useCallback(async () => {
        if (!id) return;
        dispatch(setGlobalLoading(true));
        try {
            await dispatch(fetchTermsConditionByType('SO'));
            await dispatch(fetchUomDD());
            await dispatch(GetFiles({ id, type: 'sales' }));

            const soRes = await dispatch(fetchSingleSalesOrder(id));
            if (fetchSingleSalesOrder.fulfilled.match(soRes)) {
                const soData = soRes.payload?.data?.[0];
                if (soData) {
                    setTermsId(soData.terms_id);
                    const soIncludeGst = Number(soData.include_gst) === 1;
                    setIncludeGst(soIncludeGst);

                    const resolvedOrderVipOn = soData.very_special_discount_on
                        ? resolveVipDiscountOn(soData, 'before_tax')
                        : (Number(soData.very_special_discount_amt || 0) > 0 || Number(soData.very_special_discount_value || 0) > 0
                            ? 'after_tax'
                            : 'before_tax');

                    if (soData.config?.get_so_items) {
                        const itemsRes = await dispatch(fetchSalesOrderItems(id));
                        if (fetchSalesOrderItems.fulfilled.match(itemsRes)) {
                            const rawItems = itemsRes.payload?.data || [];
                            const transformedItems = await Promise.all(rawItems.map(async (it: any) => {
                                let allowUoms = it.allowUoms || [];
                                if (!allowUoms.length) {
                                    const uomRes = await dispatch(getVariantAllowUOM(it.variant_id));
                                    if (getVariantAllowUOM.fulfilled.match(uomRes)) {
                                        allowUoms = uomRes.payload?.data?.map((u: any) => ({
                                            uom_id: u.uom_id,
                                            uom_code: u.uom_code,
                                            uom_name: u.uom_name,
                                            is_decimal_allow: u.is_decimal_allow
                                        })) || [];
                                    }
                                }
                                const itemGstRate = it.gst_rate !== undefined && it.gst_rate !== null
                                    ? Number(it.gst_rate)
                                    : (Number(it.igst_rate) || (Number(it.cgst_rate) + Number(it.sgst_rate)) || 0);
                                const gstMult = 1 + itemGstRate / 100;
                                const preVipLineTotal = Number(it.total_price || 0) + (resolvedOrderVipOn === 'before_tax' ? Number(it.vip_discount_amt || 0) * gstMult : 0);
                                return {
                                    ...it,
                                    store_stock_id: it.store_stock_id,
                                    variant_id: it.variant_id,
                                    product_variant_name: it.product_variant_name,
                                    hsn_code: it.hsn_code,
                                    quantity: Number(it.quantity || 0),
                                    selling_price: Number(it.unit_price || 0),
                                    discount_type: it.discount_type || 'percent',
                                    discount_value: Number(it.discount_value || 0),
                                    vip_discount_amt: Number(it.vip_discount_amt || 0),
                                    gst_rate: itemGstRate,
                                    uom_id: it.uom_id,
                                    uom_code: it.uom_code,
                                    allowUoms,
                                    is_decimal_allow: it.is_decimal_allow,
                                    store_stock_quantity: Number(it.store_stock_quantity || 0),
                                    converted_qty: Number(it.converted_qty || it.quantity || 0),
                                    // GST-inclusive SO: rebuild the entered inclusive price from the stored pre-VIP line total
                                    ...(soIncludeGst && Number(it.quantity) > 0
                                        && !(it.discount_type !== 'fixed' && Number(it.discount_value) >= 100) && {
                                        price_inclusive: true,
                                        incl_price: Math.round(((it.discount_type === 'fixed'
                                            ? preVipLineTotal + Number(it.discount_value || 0)
                                            : preVipLineTotal / (1 - Number(it.discount_value || 0) / 100)
                                        ) / Number(it.quantity)) * 100) / 100
                                    }),
                                };
                            }));

                            const currentIsSameState = (soData.shipping_state && soData.store_state)
                                ? soData.shipping_state.trim().toLowerCase() === soData.store_state.trim().toLowerCase()
                                : true;

                            const initialSummary = {
                                ...soSummary,
                                very_special_discount_on: resolvedOrderVipOn,
                                very_special_discount_type: soData.very_special_discount_type || 'percent',
                                very_special_discount_value: Number(soData.very_special_discount_value || 0),
                                very_special_discount_amt: Number(soData.very_special_discount_amt || 0),
                                charges: Array.isArray(soData.charges) ? soData.charges : [],
                                total_charge: Number(soData.total_charge || 0),
                                total_charge_gst: Number(soData.total_charge_gst || 0),
                                total_amount: Number(soData.total_charge || 0) + Number(soData.total_charge_gst || 0),
                                round_off: toCurrency(soData.round_off || 0),
                                is_round_off: resolveIsRoundOff(soData, soData.so_net_payable),
                            };
                            setSoSummary(initialSummary);
                            calculationSO(transformedItems, initialSummary, currentIsSameState);
                        }
                    }

                    // Load commissions from API response into state
                    if (soData.commissions && soData.commissions.length > 0) {
                        setSelectedCommissions(
                            soData.commissions.map((c: any) => ({
                                so_commission_id: c.so_commission_id,
                                commission_person_id: c.commission_person_id,
                                name: c.name || c.commission_person_name || '',
                                role: c.role || c.commission_person_role || '',
                                commission_type: c.commission_type || 'Percentage',
                                commission_value: Number(c.commission_value || 0),
                                commission_amount: Number(c.commission_amount || 0),
                                default_rate: Number(c.commission_value || 0),
                            }))
                        );
                    }
                }
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [id, dispatch, calculationSO, setTermsId, setSoSummary, setSelectedCommissions]);

    useEffect(() => {
        loadData();
    }, [id]);

    const handleGetConvertedQTY = async ({ item, uomID, physicalQty, rowIndex }: any) => {
        const variantId = item?.variant_id;
        const uom_id = uomID ?? item?.uom_id;
        const phy_qty = physicalQty ?? item?.quantity;

        if (!uom_id || !phy_qty || !variantId || phy_qty <= 0) {
            return;
        }

        const payload = {
            quantity: phy_qty,
            variant_id: variantId
        };

        const res = await dispatch(GetConvertedQuantity({ id: uom_id, data: payload }) as any);
        if (GetConvertedQuantity.fulfilled.match(res)) {
            const convertedQTY = res.payload?.data?.quantity;
            if (convertedQTY === undefined) return;

            setItems((prevItems: any[]) => {
                const updatedItems = [...prevItems];
                const currentItem = { ...updatedItems[rowIndex] };
                if (!currentItem) return prevItems;

                currentItem.converted_qty = convertedQTY;
                if (!currentItem.errors) currentItem.errors = {};

                if (!allowNegativeStockRef.current && convertedQTY > Number(currentItem.store_stock_quantity)) {
                    currentItem.errors.quantity = `Insufficient stock: Re-check store quantity`;
                } else {
                    delete currentItem.errors.quantity;
                }

                updatedItems[rowIndex] = currentItem;
                return updatedItems;
            });
        }
    };

    const debounceGetConvertedQTY = (args: any) => {
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = setTimeout(() => {
            handleGetConvertedQTY(args);
        }, 300);
    };

    const editColumns = [
        { field: "image", header: t.product_image || t.image || "Image" },
        { field: "product_name", header: t.product_name, required: true },
        { field: "store_qty", header: t.store_qty },
        { field: "uom", header: c.uom },
        { field: "price", header: t.price_excl_gst || "Price (Excl. GST)", required: true },
        { field: "incl_price", header: t.price_incl_gst || "Price (Incl. GST)", required: true },
        { field: "quantity", header: t.quantity, required: true },
        { field: "sub_total", header: t.sub_total },
        { field: "discount", header: t.discount },
        { field: "total_discount", header: t.total_discount },
        { field: "charges", header: t.charges || "Charges" },
        { field: "taxable_amt", header: t.taxable_amt },
        { field: "cgst", header: t.cgst },
        { field: "sgst", header: t.sgst },
        { field: "igst", header: t.igst },
        { field: "item_total", header: t.item_total },
    ];

    const gridColumns: GridField[] = useMemo(() => {
        const baseCols: GridField[] = [
            {
                field: "image",
                header: t.product_image || 'Image',
                isImage: true,
                body: (row) => {
                    const images = [...(row.variant_image || []), ...(row.product_image || [])];
                    return (
                        <DataTableImage
                            images={images}
                            onPress={() => handleImageClick(row)}
                        />
                    );
                }
            },
            {
                field: "product_variant_name",
                header: t.product_name || 'Product',
                isTitle: true,
                required: true,
                body: (rowData) => {
                    const quantity = rowData.converted_qty || 0;
                    const storeStock = rowData.store_stock_quantity || 0;
                    let indicatorColor = theme.colors.success;
                    if (!allowNegativeStock) {
                        if (storeStock === 0) {
                            indicatorColor = theme.colors.error;
                        } else if (storeStock < quantity) {
                            indicatorColor = '#EAB308';
                        }
                    }
                    return (
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <View style={[localStyles.indicator, { backgroundColor: indicatorColor }]} />
                            <View style={{ flex: 1 }}>
                                <Text style={localStyles.itemName}>{rowData.product_variant_name}</Text>
                                <Text style={localStyles.itemSubText}>({rowData.hsn_code || '-'})</Text>
                            </View>
                        </View>
                    );
                }
            },
            {
                field: "store_stock_quantity",
                header: t.store_qty || 'Store Qty',
                body: (rowData) => `${Utils.QUANTITY_DECIMAL(rowData.store_stock_quantity)} ${rowData.base_uom_code || ''}`
            },
            { field: "uom_code", header: c.uom || 'UOM' },
            {
                field: "selling_price",
                header: t.price_excl_gst || 'Price (Excl. GST)',
                required: true,
                body: (rowData) => Utils.RupeesDisplay(rowData.selling_price)
            },
            {
                field: "incl_price",
                header: t.price_incl_gst || 'Price (Incl. GST)',
                body: (rowData) => Utils.RupeesDisplay(rowData.incl_price)
            },
            {
                field: "quantity",
                header: t.quantity || 'Qty',
                required: true,
                body: (rowData) => `${Utils.QUANTITY_DECIMAL(rowData.quantity)} ${rowData.uom_code || ''}`
            },
            {
                field: "sub_total",
                header: t.sub_total || 'Sub Total',
                body: (rowData) => Utils.RupeesDisplay(rowData?.sub_total || 0)
            },
            {
                field: "discount_amt",
                header: t.total_discount || 'Discount',
                body: (rowData) => {
                    const discountAmount = Number(rowData?.discount_amt || 0);
                    if (discountAmount === 0) return "-";

                    const displayAmt = Utils.RupeesDisplay(discountAmount);
                    if (rowData?.discount_type === 'percent') {
                        return `${displayAmt} (${Number(rowData.discount_value).toFixed(2)}%)`;
                    }
                    return displayAmt;
                }
            },
            {
                field: "vip_discount_amt",
                header: t.vip_discount || 'VIP Discount',
                body: (rowData) => Number(rowData?.vip_discount_amt || 0) > 0 ? `-${Utils.RupeesDisplay(rowData.vip_discount_amt)}` : '-'
            },
            {
                field: "charges",
                header: t.charges || 'Charges',
                body: (rowData) => rowData?.charges && Number(rowData.charges) > 0 ? `+${Utils.RupeesDisplay(rowData.charges)}` : '-'
            },
            {
                field: "taxable_amt",
                header: t.taxable_amt || 'Taxable',
                body: (rowData) => Utils.RupeesDisplay(rowData?.taxable_amt || 0)
            }
        ];

        if (isSameState) {
            baseCols.push({
                field: "sgst",
                header: t.sgst || 'SGST',
                body: (rowData) => `${Utils.RupeesDisplay(rowData.sgst_amt)} (${Number(rowData.sgst_rate).toFixed(2)}%)`
            });
            baseCols.push({
                field: "cgst",
                header: t.cgst || 'CGST',
                body: (rowData) => `${Utils.RupeesDisplay(rowData.cgst_amt)} (${Number(rowData.cgst_rate).toFixed(2)}%)`
            });
        } else {
            baseCols.push({
                field: "igst",
                header: t.igst || 'IGST',
                body: (rowData) => `${Utils.RupeesDisplay(rowData.igst_amt)} (${Number(rowData.igst_rate).toFixed(2)}%)`
            });
        }

        baseCols.push({
            field: "total",
            header: t.item_total || 'Total',
            isHeaderRight: true,
            body: (rowData) => rowData?.total && Number(rowData.total) !== 0 ? Utils.RupeesDisplay(rowData.total) : '-'
        });

        return baseCols;
    }, [t, c, isSameState, handleImageClick]);

    const handleSave = async () => {
        if (items.length === 0) {
            Toast.show({ type: 'error', text1: 'Please add at least one item' });
            return;
        }

        const hasErrors = items.some((it: any) => it.errors && Object.keys(it.errors).length > 0);
        if (hasErrors) {
            Toast.show({ type: 'error', text1: 'Please fix item errors before saving' });
            return;
        }

        dispatch(setGlobalLoading(true));
        try {
            const itemPayload = buildPayload(items);
            const summaryPayload = soSumaryPayload(soSummary);

            // 1. Update Items (PUT /sale_order/:id/items)
            const itemsRes = await dispatch(saveSalesOrderAction({
                data: { items: itemPayload },
                so_id: id as string
            }));

            if (saveSalesOrderAction.fulfilled.match(itemsRes)) {
                // 2. Update Summary (POST /sale_order/summary/:id)
                const summaryRes = await dispatch(updateSalesOrderSummary({
                    data: summaryPayload,
                    so_id: id as string
                }));

                if (updateSalesOrderSummary.fulfilled.match(summaryRes)) {
                    if (localImages.length > 0) {
                        await handleUpload(id as any);
                        clearLocalImages();
                    }
                    Toast.show({ type: 'success', text1: 'Sales Order updated successfully' });
                    setIsEdit(false);
                    router.replace(ROUTES.MAIN.SALES as any);
                } else {
                    Toast.show({ type: 'error', text1: String(summaryRes.payload) || 'Failed to update summary' });
                }
            } else {
                Toast.show({ type: 'error', text1: String(itemsRes.payload) || 'Failed to update items' });
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const handleFinalizeFromEdit = async () => {
        if (items.length === 0) {
            Toast.show({ type: 'error', text1: 'Please add at least one item' });
            return;
        }

        const hasErrors = items.some((it: any) => it.errors && Object.keys(it.errors).length > 0);
        if (hasErrors) {
            Toast.show({ type: 'error', text1: 'Please fix item errors before finalizing' });
            return;
        }

        dispatch(setGlobalLoading(true));
        try {
            const itemPayload = buildPayload(items);
            const summaryPayload = soSumaryPayload(soSummary);

            // 1. Update Items
            const itemsRes = await dispatch(saveSalesOrderAction({
                data: { items: itemPayload },
                so_id: id as string
            }));

            if (saveSalesOrderAction.fulfilled.match(itemsRes)) {
                // 2. Update Summary
                const summaryRes = await dispatch(updateSalesOrderSummary({
                    data: summaryPayload,
                    so_id: id as string
                }));

                if (updateSalesOrderSummary.fulfilled.match(summaryRes)) {
                    if (localImages.length > 0) {
                        await handleUpload(id as any);
                        clearLocalImages();
                    }

                    // 3. Finalize
                    const finalizePayload = {
                        so_id: id as string,
                        data: {
                            very_special_discount_on: resolveVipDiscountOn(soSummary, 'before_tax'),
                            very_special_discount_value: soSummary.very_special_discount_value,
                            very_special_discount_type: soSummary.very_special_discount_type,
                            very_special_discount_amt: soSummary.very_special_discount_amt,
                            round_off: toCurrency(soSummary.round_off || 0),
                            is_round_off: soSummary.is_round_off !== undefined ? Boolean(soSummary.is_round_off) : true,
                            so_net_payable: soSummary.discountedAmount,
                            discount_amt: soSummary.total_discount_amt,
                        }
                    };
                    console.log("Finalize Payload (Edit):", JSON.stringify(finalizePayload, null, 2));
                    const finalizeRes = await dispatch(finalizeSalesOrderAction(finalizePayload));
                    if (finalizeSalesOrderAction.fulfilled.match(finalizeRes)) {
                        const status = finalizeRes?.payload?.data?.tempStatus;
                        if (status === "1") {
                            Alert.alert("Error", "There is no item available. Can not finalize SO.");
                            return;
                        }
                        if (!allowNegativeStock && status === "2") {
                            Alert.alert("Error", "Can not finalize SO, items are low in stock.");
                            return;
                        }
                        Toast.show({ type: 'success', text1: 'Sales Order finalized successfully' });
                        router.replace(ROUTES.MAIN.SALES as any);
                    } else {
                        Toast.show({ type: 'error', text1: String(finalizeRes.payload) || 'Failed to finalize' });
                    }
                } else {
                    Toast.show({ type: 'error', text1: String(summaryRes.payload) || 'Failed to update summary' });
                }
            } else {
                Toast.show({ type: 'error', text1: String(itemsRes.payload) || 'Failed to update items' });
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const handleDownload = useCallback(() => {
        downloadReceipt({
            id: id as string,
            type: receipt_const[2].type,
            includeImage: String(includeImage),
            itemKey: 'sales_items',
            productIdKey: 'product_id',
            productNameKey: 'product_variant_name',
            translationKeys: t
        });
    }, [downloadReceipt, includeImage, id, t]);

    const handleEwbDownload = useCallback(() => {
        downloadReceipt({
            id: id as string,
            type: receipt_const[5].type, // ewb
            includeImage: 'false',
            itemKey: 'sales_items',
            productIdKey: 'product_id',
            productNameKey: 'product_variant_name',
            translationKeys: t
        });
    }, [downloadReceipt, id, t]);

    const handleFinalize = async () => {
        dispatch(setGlobalLoading(true));
        try {
            const finalizePayload = {
                so_id: id as string,
                data: {
                    very_special_discount_on: resolveVipDiscountOn(soSummary, 'before_tax'),
                    very_special_discount_value: soSummary.very_special_discount_value,
                    very_special_discount_type: soSummary.very_special_discount_type,
                    very_special_discount_amt: soSummary.very_special_discount_amt,
                    round_off: toCurrency(soSummary.round_off || 0),
                    is_round_off: soSummary.is_round_off !== undefined ? Boolean(soSummary.is_round_off) : true,
                    so_net_payable: soSummary.discountedAmount,
                    discount_amt: soSummary.total_discount_amt,
                }
            };
            console.log("Finalize Payload:", JSON.stringify(finalizePayload, null, 2));
            const res = await dispatch(finalizeSalesOrderAction(finalizePayload));
            if (finalizeSalesOrderAction.fulfilled.match(res)) {
                const status = res?.payload?.data?.tempStatus;
                if (status === "1") {
                    Alert.alert("Error", "There is no item available. Can not finalize SO.");
                    return;
                }
                if (!allowNegativeStock && status === "2") {
                    Alert.alert("Error", "Can not finalize SO, items are low in stock.");
                    return;
                }
                Toast.show({ type: 'success', text1: 'Sales Order finalized successfully' });
                router.replace(ROUTES.MAIN.SALES as any);
            } else {
                Toast.show({ type: 'error', text1: String(res.payload) || 'Failed to finalize' });
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const handleSoReturn = () => {
        router.push({
            pathname: ROUTES.MAIN.NEWSALEORDERRETURN,
            params: { so_id: id, store_id: singleOrder?.store_id, customer_id: singleOrder?.customer_id }
        } as any);
    };

    const handleGenerateEinvoice = () => {
        setEInvoiceCreationType(1);
        setShowEinvoiceModal(true);
    };

    const handleGenerateEwaybill = () => {
        setEwayModalType('ewaybill');
        setEwayModalVisible(true);
    };

    const handleGenerateEinvoiceWithEwaybill = () => {
        setEInvoiceCreationType(2);
        setShowEinvoiceModal(true);
    };

    const handleCloseEwayModal = () => {
        setEwayModalVisible(false);
        setEwayFormData({ vehNo: "", distanceKm: "" });
        setEwayFormErrors({ vehNo: "", distanceKm: "" });
    };

    const onEwaySubmit = async () => {
        // Validation
        const errors = { vehNo: "", distanceKm: "" };
        if (!ewayFormData.vehNo.trim()) errors.vehNo = "Vehicle number is required";
        if (!ewayFormData.distanceKm.trim()) errors.distanceKm = "Distance is required";

        if (errors.vehNo || errors.distanceKm) {
            setEwayFormErrors(errors);
            return;
        }

        setActiveGstAction('ewaybill');
        try {
            const res = await dispatch(generateEwaybillAction({
                so_id: id as string,
                data: {
                    irn: singleOrder?.einvoiceno,
                    vehNo: ewayFormData.vehNo,
                    distanceKm: ewayFormData.distanceKm
                }
            }) as any);
            console.log(ewayFormData.distanceKm, "****",
                res.meta.arg
            );

            if (generateEwaybillAction.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'E-Way Bill generated successfully' });
                handleCloseEwayModal();
                loadData();
            } else {
                Toast.show({ type: 'error', text1: String(res.payload) || 'Generation failed' });
            }
        } finally {
            setActiveGstAction(null);
        }
    };

    const handleDeleteItem = async (itemId: any) => {
        const itemToDelete = items.find((it: any) => (it.store_stock_id || it.variant_id) === itemId);
        if (!itemToDelete) return;

        let updatedItems = [...items];

        if (!itemToDelete.so_item_id) {
            const index = items.indexOf(itemToDelete);
            handleItemDelete(index);
            return;
        }

        try {
            const res = await dispatch(deleteSalesOrderItemAction(itemToDelete.so_item_id));
            if (deleteSalesOrderItemAction.fulfilled.match(res)) {
                updatedItems = updatedItems.filter(item => item.so_item_id !== itemToDelete.so_item_id);
                const summary = calculationSO(updatedItems);
                const payload = soSumaryPayload(summary);
                await dispatch(updateSalesOrderSummary({ data: payload, so_id: id as string }));
                Toast.show({ type: 'success', text1: 'Item Delete Successfully' });
            } else {
                Toast.show({ type: 'error', text1: String(res.payload) || 'Failed to delete' });
            }
        } catch (error: any) {
            Toast.show({ type: 'error', text1: error.message || 'Error deleting item' });
        }
    };

    const renderHeaderDetails = () => {
        if (!singleOrder) return null;

        const config = singleOrder?.config || {};

        return (
            <Surface style={localStyles.headerCard} elevation={1}>
                <View style={[styles.infoCardHeader, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                        <Text style={styles.infoCardTitle} numberOfLines={2}>{singleOrder.customer_name || "N/A"}</Text>
                        <Text style={styles.infoCardSubtitle}>{singleOrder.so_number}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        <Text style={[styles.badge, styles[`badge-${config.severity}` as keyof typeof styles] as any]}>
                            {singleOrder.status}
                        </Text>
                        <Text style={[styles.badge, styles[singleOrder?.tally_task_id ? 'badge-4' : 'badge-3'] as any]}>
                            {singleOrder?.tally_task_id ? (t.tally_sync || 'Tally Sync') : (t.tally_pending || 'Tally Pending')}
                        </Text>
                    </View>
                </View>

                <TouchableOpacity
                    style={localStyles.addressToggle}
                    onPress={() => setHeaderExpanded(!headerExpanded)}
                >
                    <Text style={localStyles.addressToggleText}>
                        {headerExpanded ? (t.hide_details || c.hide_details || 'Hide Details') : (t.show_addresses_and_summary || c.show_addresses_and_summary || 'Show Addresses & Summary')}
                    </Text>
                    <MaterialCommunityIcons
                        name={headerExpanded ? "chevron-up" : "chevron-down"}
                        size={20}
                        color={theme.colors.primary}
                    />
                </TouchableOpacity>

                {headerExpanded && (
                    <View style={{ marginTop: 12 }}>
                        <View style={styles.gridRow}>
                            {/* Section 1: Store Details */}
                            <View style={styles.gridCol}>
                                <Text style={styles.addressLabel}>{t.from_to || 'From/To'}</Text>
                                <Text style={[styles.addressText, { fontWeight: '700' }]}>{singleOrder.store_name || "N/A"}</Text>
                                <Text style={styles.addressText}>
                                    {[
                                        singleOrder.store_line1,
                                        singleOrder.store_line2,
                                        singleOrder.store_city,
                                        singleOrder.store_state && `${singleOrder.store_state}-${singleOrder.store_zipcode || ""}`
                                    ].filter(Boolean).join(", ") || "N/A"}
                                </Text>
                                <Text style={styles.addressText}>{t.phone || 'Phone'}: {singleOrder.store_phone || "N/A"}</Text>
                                <Text style={styles.addressText}>{t.gstin || 'GSTIN'}: {singleOrder.store_gstin || "N/A"}</Text>
                            </View>
                        </View>

                        <Divider style={localStyles.divider} />

                        <View style={styles.gridRow}>
                            {/* Section 2: Bill To */}
                            <View style={styles.gridCol}>
                                <Text style={styles.addressLabel}>{t.bill_to || 'Bill To'}</Text>
                                <Text style={styles.addressText}>
                                    {[
                                        singleOrder.billing_street,
                                        singleOrder.billing_street_line2,
                                        singleOrder.billing_city,
                                        singleOrder.billing_state && `${singleOrder.billing_state}-${singleOrder.billing_pincode || ""}`
                                    ].filter(Boolean).join(", ") || "N/A"}
                                </Text>
                                <Text style={styles.addressText}>{t.phone || 'Phone'}: {singleOrder.phone_no || "N/A"}</Text>
                                <Text style={styles.addressText}>{t.gstin || 'GSTIN'}: {singleOrder.gstin || "N/A"}</Text>
                            </View>

                            {/* Section 3: Ship To */}
                            <View style={styles.gridCol}>
                                <Text style={styles.addressLabel}>{t.ship_to || 'Ship To'}</Text>
                                <Text style={styles.addressText}>
                                    {[
                                        singleOrder.shipping_street,
                                        singleOrder.shipping_street_line2,
                                        singleOrder.shipping_city,
                                        singleOrder.shipping_state && `${singleOrder.shipping_state}-${singleOrder.shipping_pincode || ""}`
                                    ].filter(Boolean).join(", ") || "N/A"}
                                </Text>
                                <Text style={styles.addressText}>{t.phone || 'Phone'}: {singleOrder.phone_no || "N/A"}</Text>
                                <Text style={styles.addressText}>{t.gstin || 'GSTIN'}: {singleOrder.gstin || "N/A"}</Text>
                            </View>
                        </View>

                        <Divider style={localStyles.divider} />

                        <View style={styles.gridRow}>
                            {/* Section 4: Order Details */}
                            <View style={styles.gridCol}>
                                <Text style={styles.addressLabel}>{t.so_date || 'SO Date'}</Text>
                                <Text style={styles.addressText}>{singleOrder.so_date ? moment(singleOrder.so_date).format("DD/MM/YYYY") : "N/A"}</Text>
                            </View>
                            <View style={styles.gridCol}>
                                <Text style={styles.addressLabel}>{c.financial_year || "Financial Year"}</Text>
                                <Text style={styles.addressText}>{singleOrder.fy_name || "N/A"}</Text>
                            </View>
                            <View style={styles.gridCol}>
                                <Text style={styles.addressLabel}>{t.created_by || 'Created By'}</Text>
                                <Text style={styles.addressText}>{singleOrder.created_by_name || "N/A"}</Text>
                            </View>
                            <View style={styles.gridCol}>
                                <Text style={styles.addressLabel}>{t.sales_person || 'Sales Person'}</Text>
                                <Text style={styles.addressText}>{singleOrder.sales_person_name || "N/A"}</Text>
                            </View>
                            <View style={styles.gridCol}>
                                <Text style={styles.addressLabel}>{t.price_type || 'Price Type'}</Text>
                                <Text style={styles.addressText}>{PRICE_TYPE_OPTIONS.find(o => o.value === singleOrder.price_type)?.label || 'Selling Price'}</Text>
                            </View>
                            {(singleOrder.inquiry_no || singleOrder.cart_number) && (
                                <View style={styles.gridCol}>
                                    <Text style={styles.addressLabel}>{singleOrder.inquiry_no ? t.enquiry_number : t.cart_number}</Text>
                                    <Text style={styles.addressText}>{singleOrder.inquiry_no || singleOrder.cart_number}</Text>
                                </View>
                            )}
                        </View>

                        {singleOrder.due_date && (
                            <View style={[styles.gridRow, { marginTop: 8 }]}>
                                <View style={styles.gridCol}>
                                    <Text style={styles.addressLabel}>{t.due_date || 'Due Date'}</Text>
                                    <Text style={styles.addressText}>{moment(singleOrder.due_date).format("DD/MM/YYYY")}</Text>
                                </View>
                                <View style={styles.gridCol}>
                                    <Text style={styles.addressLabel}>{t.interest_percentage || 'Interest %'}</Text>
                                    <Text style={styles.addressText}>
                                        {Number(singleOrder.due_date_charges) !== 0 ? `${Utils.QUANTITY_DECIMAL(singleOrder.due_date_charges)}% (${singleOrder.due_date_interval_name})` : "-"}
                                    </Text>
                                </View>
                            </View>
                        )}
                    </View>
                )}

                {singleOrder?.config?.download_button && hasPermission(permissionModule.SALES, permissionActions.PRINT) && (
                    <View style={styles.receiptActions}>
                        <TouchableOpacity onPress={() => setIncludeImage(!includeImage)} style={styles.checkboxRow}>
                            <Checkbox status={includeImage ? 'checked' : 'unchecked'} color={selectedTheme.primary} />
                            <Text style={styles.checkboxLabel}>{t.include_image}</Text>
                        </TouchableOpacity>

                        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                            {(singleOrder.status === "Completed" || singleOrder.status === "Partial") &&
                                hasPermission(permissionModule.SALES_RETURN, permissionActions.ADD) && (
                                    <TouchableOpacity style={[styles.iconBtn, { borderColor: theme.colors.error }]} onPress={handleSoReturn}>
                                        <MaterialCommunityIcons name="keyboard-return" size={22} color={theme.colors.error} />
                                    </TouchableOpacity>
                                )}

                            {hasPermission(permissionModule.SALES, permissionActions.E_INVOICE) &&
                                config.download_button && singleOrder?.customer_gstin && singleOrder?.store_gstin && (
                                    <>
                                        {singleOrder?.einvoiceno === null && (
                                            <TouchableOpacity
                                                style={styles.iconBtn}
                                                onPress={handleGenerateEinvoice}
                                                disabled={!!activeGstAction}
                                            >
                                                {activeGstAction === 'einvoice' ? (
                                                    <ActivityIndicator size="small" color={selectedTheme.primary} />
                                                ) : (
                                                    <MaterialCommunityIcons name="file-document-outline" size={22} color={selectedTheme.primary} />
                                                )}
                                            </TouchableOpacity>
                                        )}

                                        {singleOrder?.einvoiceno !== null && singleOrder?.einvoiceno !== undefined && singleOrder?.ewaybillno === null && (
                                            <TouchableOpacity
                                                style={[styles.iconBtn, { borderColor: '#64748B' }]}
                                                onPress={handleGenerateEwaybill}
                                                disabled={!!activeGstAction}
                                            >
                                                {activeGstAction === 'ewaybill' ? (
                                                    <ActivityIndicator size="small" color="#64748B" />
                                                ) : (
                                                    <MaterialCommunityIcons name="truck-delivery-outline" size={22} color="#64748B" />
                                                )}
                                            </TouchableOpacity>
                                        )}

                                        {singleOrder?.einvoiceno === null && (
                                            <TouchableOpacity
                                                style={styles.iconBtn}
                                                onPress={handleGenerateEinvoiceWithEwaybill}
                                                disabled={!!activeGstAction}
                                            >
                                                {activeGstAction === 'both' ? (
                                                    <ActivityIndicator size="small" color={selectedTheme.primary} />
                                                ) : (
                                                    <MaterialCommunityIcons name="file-plus-outline" size={22} color={selectedTheme.primary} />
                                                )}
                                            </TouchableOpacity>
                                        )}
                                    </>
                                )}

                            {config.download_button && hasPermission(permissionModule.SALES, permissionActions.PRINT) && (
                                <TouchableOpacity onPress={handleDownload} style={styles.iconBtn} disabled={isDownloading}>
                                    {isDownloading ? (
                                        <ActivityIndicator size="small" color={selectedTheme.primary} />
                                    ) : (
                                        <MaterialCommunityIcons name="download" size={22} color={selectedTheme.primary} />
                                    )}
                                </TouchableOpacity>
                            )}

                            {singleOrder?.ewaybillno && (
                                <TouchableOpacity onPress={handleEwbDownload} style={[styles.iconBtn, { backgroundColor: '#64748B', borderColor: '#64748B' }]} disabled={isDownloading}>
                                    <MaterialCommunityIcons name="file-document-outline" size={22} color="#fff" />
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>
                )}
            </Surface>
        );
    };

    const handleTallySync = async () => {
        if (!singleOrder?.so_id) return;
        Toast.show({
            type: 'info',
            text1: c?.info || 'Info',
            text2: t?.syncing_to_tally || 'Syncing invoice to Tally...'
        });
        const res: any = await dispatch(syncSalesOrderToTally(singleOrder.so_id));
        if (syncSalesOrderToTally.fulfilled.match(res)) {
            Toast.show({
                type: 'success',
                text1: c?.success || 'Success',
                text2: t?.tally_sync_success || 'Sales Order synced to Tally successfully'
            });
            loadData();
        } else {
            const error = typeof res?.payload === 'string'
                ? res?.payload
                : (res?.payload?.message || res?.error?.message || t?.tally_sync_failed || 'Failed to sync to Tally');
            Toast.show({
                type: 'error',
                text1: c?.error || 'Error',
                text2: String(error)
            });
        }
    };

    const config = singleOrder?.config || {};
    return (
        <PageContainer
            title={singleOrder?.so_number || t.sales_order}
            rightAction={
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    {!singleOrder?.tally_task_id && !isEdit && !config.edit && (hasPermission(permissionModule.SALES, permissionActions.EDIT) || hasPermission(permissionModule.SALES, permissionActions.FINALIZE)) && (
                        <TouchableOpacity onPress={handleTallySync}>
                            <MaterialCommunityIcons name="sync" size={24} color={theme.colors.primary} />
                        </TouchableOpacity>
                    )}
                    {config.edit && !isEdit && hasPermission(permissionModule.SALES, permissionActions.EDIT) && (
                        <TouchableOpacity onPress={() => setIsEdit(true)}>
                            <MaterialCommunityIcons name="pencil-outline" size={24} color={theme.colors.primary} />
                        </TouchableOpacity>
                    )}
                    {isEdit && (
                        <>
                            <TouchableOpacity
                                style={[localStyles.headerBtn, { backgroundColor: items.length === 0 ? '#CBD5E1' : selectedTheme.primary }]}
                                onPress={handleSave}
                                disabled={items.length === 0}
                            >
                                <Text style={localStyles.headerBtnText}>{c.submit || 'Submit'}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[localStyles.headerBtn, { backgroundColor: items.length === 0 ? '#CBD5E1' : selectedTheme.primary }]}
                                onPress={handleFinalizeFromEdit}
                                disabled={items.length === 0}
                            >
                                <Text style={localStyles.headerBtnText}>{t.finalize || 'Finalize'}</Text>
                            </TouchableOpacity>
                        </>
                    )}
                    {!isEdit && config.finalize && items.length > 0 && hasPermission(permissionModule.SALES, permissionActions.APPROVE) && (
                        <TouchableOpacity onPress={handleFinalize}>
                            <MaterialCommunityIcons name="check-decagram-outline" size={24} color={theme.colors.primary} />
                        </TouchableOpacity>
                    )}
                </View>
            }
        >
            <CommonDataTable
                gridName={isEdit ? GRID_NAMES.PERFORMA_ITEM_EDIT : GRID_NAMES.PERFORMA_ITEM_VIEW}
                data={items}
                totalRecords={items.length}
                loading={loading}
                gridColumns={isEdit ? editColumns : gridColumns}
                renderCard={(item: any, index: number, config: any) => {
                    const rowCodes = getRowSerialCodes(item);
                    const count = rowCodes.length || Number(item?.scanned_code_count || 0);
                    return (
                        <SalesOrderItemCard
                            item={item}
                            mode={isEdit ? 'edit' : 'view'}
                            onItemChange={(it, field, val) => handleValueChange(it, field, val, index)}
                            onDelete={handleDeleteItem}
                            showScanButton={isEdit || Boolean(item?.so_item_id)}
                            scannedCodeCount={count}
                            onScanPress={() => {
                                setScannerRowIndex(index);
                                setScannerVisible(true);
                            }}
                            isSameState={isSameState}
                            config={config}
                            onGetConvertedQty={(it: any) => debounceGetConvertedQTY({ item: it, rowIndex: index })}
                        />
                    );
                }}
                headerLeftOfNewButton={
                    config.activity ? (
                        <TouchableOpacity
                            style={[styles.iconBtn, { marginLeft: 8 }]}
                            onPress={() => setIsActivityVisible(true)}
                        >
                            <MaterialCommunityIcons name="clock-outline" size={20} color={theme.colors.onSurface} />
                        </TouchableOpacity>
                    ) : null
                }
                onNewPress={isEdit ? () => setIsAddModalVisible(true) : undefined}
                newButtonLabel={c.add}
                showNewButton={isEdit}
                isSelectable={false}
                refreshing={loading}
                onRefresh={loadData}
                ListHeaderComponent={
                    <View style={styles.formContent}>
                        {renderHeaderDetails()}
                    </View>
                }
                ListFooterComponent={
                    <View style={{ padding: 16, paddingBottom: 100 }}>
                        <Surface style={localStyles.summaryCard} elevation={2}>
                            <Text style={localStyles.summaryTitle}>{t.order_summary}</Text>

                            {isEdit && (
                                <>
                                    <View style={[localStyles.summaryRow, { alignItems: 'center', marginBottom: 8 }]}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                            <Text style={localStyles.summaryLabel}>{t.vip_before_tax || 'VIP Before Tax'}</Text>
                                            <Text style={{ fontSize: 11, fontWeight: '600', color: resolveVipDiscountOn(soSummary, 'before_tax') === 'before_tax' ? selectedTheme.primary : '#64748B' }}>
                                                {resolveVipDiscountOn(soSummary, 'before_tax') === 'before_tax' ? (t.before_tax || 'Before Tax') : (t.after_tax || 'After Tax')}
                                            </Text>
                                        </View>
                                        <AppSwitch
                                            value={resolveVipDiscountOn(soSummary, 'before_tax') === 'before_tax'}
                                            onValueChange={(val) => onDiscountChange?.('very_special_discount_on', val ? 'before_tax' : 'after_tax')}
                                        />
                                    </View>
                                    <View style={cardStyles.itemEditRow}>
                                        <View style={[cardStyles.itemEditCol, { flex: 1 }]}>
                                            <Text style={cardStyles.taxLabel}>{t.discount_type || 'Disc. Type'}</Text>
                                            <View style={[cardStyles.discountTypeToggle, { height: 40 }]}>
                                                <TouchableOpacity
                                                    style={[cardStyles.discountTypeBtn, soSummary.very_special_discount_type === 'percent' && { backgroundColor: selectedTheme.primary }]}
                                                    onPress={() => onDiscountChange?.('very_special_discount_type', 'percent')}
                                                >
                                                    <Text style={[cardStyles.discountTypeText, soSummary.very_special_discount_type === 'percent' && cardStyles.discountTypeTextActive]}>%</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    style={[cardStyles.discountTypeBtn, soSummary.very_special_discount_type === 'fixed' && { backgroundColor: selectedTheme.primary }]}
                                                    onPress={() => onDiscountChange?.('very_special_discount_type', 'fixed')}
                                                >
                                                    <Text style={[cardStyles.discountTypeText, soSummary.very_special_discount_type === 'fixed' && cardStyles.discountTypeTextActive]}>₹</Text>
                                                </TouchableOpacity>
                                            </View>
                                        </View>
                                        <View style={[cardStyles.itemEditCol, { flex: 1 }]}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={cardStyles.taxLabel}>{t.vip_discount || 'VIP Discount'}</Text><VipDiscountInfo /></View>
                                            <InputNumber
                                                label=""
                                                value={soSummary.very_special_discount_value}
                                                onChangeText={(val: string) => onDiscountChange?.('very_special_discount_value', val)}
                                                placeholder="0.00"
                                                dense
                                                style={{ height: 40, backgroundColor: '#fff' }}
                                                error={!!soSummary.errors?.very_special_discount_value}
                                            />
                                            {soSummary.errors?.very_special_discount_value && (
                                                <Text style={{ color: theme.colors.error, fontSize: 10, marginTop: 4 }}>
                                                    {soSummary.errors.very_special_discount_value}
                                                </Text>
                                            )}
                                        </View>
                                    </View>
                                    <Divider style={{ marginVertical: 8 }} />
                                </>
                            )}

                            <View style={localStyles.summaryRow}>
                                <Text style={localStyles.summaryLabel}>{t.sub_total || 'Sub Total'}</Text>
                                <Text style={localStyles.summaryValue}>{Utils.RupeesDisplay(soSummary.total)}</Text>
                            </View>

                            {Number(soSummary.total_discount_amt || 0) > 0 && (
                                <View style={localStyles.summaryRow}>
                                    <Text style={[localStyles.summaryLabel, { color: '#10B981' }]}>{t.discount || 'Discount'}</Text>
                                    <Text style={[localStyles.summaryValue, { color: '#10B981' }]}>-{Utils.RupeesDisplay(soSummary.total_discount_amt)}</Text>
                                </View>
                            )}

                            {resolveVipDiscountOn(soSummary, 'before_tax') === 'before_tax' && Number(soSummary.very_special_discount_amt || 0) > 0 && (
                                <View style={localStyles.summaryRow}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                        <Text style={[localStyles.summaryLabel, { color: theme.colors.error }]}>
                                            {t.vip_discount} ({t.before_tax || 'Before Tax'})
                                        </Text>
                                        {!isEdit && <VipDiscountInfo />}
                                    </View>
                                    <Text style={[localStyles.summaryValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(soSummary.very_special_discount_amt)}</Text>
                                </View>
                            )}

                            <View style={localStyles.summaryRow}>
                                <Text style={localStyles.summaryLabel}>{t.taxable_amt || 'Taxable Amount'}</Text>
                                <Text style={localStyles.summaryValue}>{Utils.RupeesDisplay(soSummary.total_taxable_amt)}</Text>
                            </View>

                            {isSameState ? (
                                <>
                                    <View style={localStyles.summaryRow}>
                                        <Text style={localStyles.summaryLabel}>{t.cgst || 'CGST'}</Text>
                                        <Text style={localStyles.summaryValue}>+{Utils.RupeesDisplay(soSummary.cgst)}</Text>
                                    </View>
                                    <View style={localStyles.summaryRow}>
                                        <Text style={localStyles.summaryLabel}>{t.sgst || 'SGST'}</Text>
                                        <Text style={localStyles.summaryValue}>+{Utils.RupeesDisplay(soSummary.sgst)}</Text>
                                    </View>
                                </>
                            ) : (
                                <View style={localStyles.summaryRow}>
                                    <Text style={localStyles.summaryLabel}>{t.igst || 'IGST'}</Text>
                                    <Text style={localStyles.summaryValue}>+{Utils.RupeesDisplay(soSummary.igst)}</Text>
                                </View>
                            )}

                            <View style={localStyles.summaryRow}>
                                <Text style={localStyles.totalLabel}>{t.total || 'Total'}</Text>
                                <Text style={localStyles.totalValue}>{Utils.RupeesDisplay(soSummary.netTotal)}</Text>
                            </View>

                            {resolveVipDiscountOn(soSummary, 'before_tax') !== 'before_tax' && (
                                <View style={localStyles.summaryRow}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                        <Text style={[localStyles.summaryLabel, { color: Number(soSummary.very_special_discount_amt || 0) > 0 ? theme.colors.error : undefined }]}>
                                            {t.vip_discount} ({t.after_tax || 'After Tax'})
                                        </Text>
                                        {!isEdit && <VipDiscountInfo />}
                                    </View>
                                    <Text style={[localStyles.summaryValue, { color: Number(soSummary.very_special_discount_amt || 0) > 0 ? theme.colors.error : undefined }]}>
                                        {Number(soSummary.very_special_discount_amt || 0) > 0 ? `-${Utils.RupeesDisplay(soSummary.very_special_discount_amt)}` : Utils.RupeesDisplay(0)}
                                    </Text>
                                </View>
                            )}

                            {/* Additional Charges Row */}
                            <View style={[localStyles.summaryRow, { alignItems: 'center', marginVertical: 4 }]}>
                                <View>
                                    <Text style={localStyles.summaryLabel}>{t.additional_charges || 'Additional Charges'}</Text>
                                    {Number(soSummary.total_amount || 0) > 0 && (
                                        <Text style={{ fontSize: 11, color: theme.colors.onSurfaceVariant }}>
                                            {t.charges || c.charges || 'Charges'}: {Utils.RupeesDisplay(soSummary.total_charge)} + {t.gst || c.gst || 'GST'}: {Utils.RupeesDisplay(soSummary.total_charge_gst)}
                                        </Text>
                                    )}
                                </View>
                                {isEdit ? (
                                    <TouchableOpacity
                                        onPress={() => setChargesModalVisible(true)}
                                        style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 8, backgroundColor: `${selectedTheme.primary}15`, borderRadius: 6 }}
                                    >
                                        <MaterialCommunityIcons name="plus" size={16} color={selectedTheme.primary} />
                                        <Text style={{ fontSize: 13, fontWeight: '600', color: selectedTheme.primary }}>
                                            {Number(soSummary.total_amount || 0) > 0 ? Utils.RupeesDisplay(soSummary.total_amount) : (c.add || t.add || 'Add')}
                                        </Text>
                                    </TouchableOpacity>
                                ) : (
                                    <Text style={localStyles.summaryValue}>{Utils.RupeesDisplay(soSummary.total_amount || 0)}</Text>
                                )}
                            </View>

                            {/* Round Off Row */}
                            <View style={[localStyles.summaryRow, { alignItems: 'center', marginVertical: 4 }]}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                    {isEdit && (
                                        <AppSwitch
                                            value={soSummary.is_round_off !== undefined ? Boolean(soSummary.is_round_off) : true}
                                            onValueChange={(val) => onRoundOffChange(val)}
                                        />
                                    )}
                                    <Text style={localStyles.summaryLabel}>{t.round_off || 'Round Off'}</Text>
                                </View>
                                <Text style={localStyles.summaryValue}>
                                    {formatSignedRoundOff(soSummary.round_off, Utils.RupeesDisplay)}
                                </Text>
                            </View>

                            <View style={[localStyles.summaryRow, { marginTop: 8 }]}>
                                <Text style={[localStyles.totalLabel, { color: selectedTheme.primary }]}>{t.net_payable}</Text>
                                <Text style={[localStyles.totalValue, { color: selectedTheme.primary }]}>{Utils.RupeesDisplay(soSummary.discountedAmount)}</Text>
                            </View>
                        </Surface>

                        <CommissionAgentSection
                            companyId={singleOrder?.company_id}
                            customerId={singleOrder?.customer_id}
                            selectedCommissions={selectedCommissions}
                            netPayable={soSummary.discountedAmount}
                            taxableAmount={Number(soSummary.total_taxable_amt || soSummary.discountedAmount || 0)}
                            onAdd={addCommissionAgent}
                            onRemove={removeCommissionAgent}
                            onUpdate={updateCommissionAgent}
                            isView={!isEdit}
                        />

                        <TermsAndConditionSelect
                            termsId={termsId}
                            setTermsId={setTermsId}
                            mode={isEdit ? 'edit' : 'view'}
                        />

                        {hasPermission(permissionModule.SALES, permissionActions.REMINDER) && (
                            <ReminderSection
                                referenceId={id}
                                type="SO"
                                listHeading={t.so_reminder_timeline || 'SO Reminder Timeline'}
                            />
                        )}

                        <Surface style={CommonStyles.formCard}>
                            <CustomImageUpload
                                backendImages={backendFiles}
                                title={c.attachments || 'Attachments'}
                                localImages={localImages}
                                onPickImages={pickImages}
                                onRemoveLocal={removeLocalImage}
                                disabled={!isEdit}
                                onBackendDeleteSuccess={() => dispatch(GetFiles({ id, type: 'sales' }))}
                                deleteAction={DeleteFile}
                            />
                        </Surface>

                        <Divider style={{ marginVertical: 8 }} />
                    </View>
                }
            />

            <AddSoItemModal
                visible={isAddModalVisible}
                onClose={() => setIsAddModalVisible(false)}
                onSubmit={(newItems) => setDataInItems(newItems)}
                store_id={singleOrder?.store_id}
                price_type={singleOrder?.price_type || DEFAULT_PRICE_TYPE}
                title={t.add_so_items || 'Add Items'}
            />

            {scannerVisible && scannerRowIndex !== null && items[scannerRowIndex] && (
                <SaleSerialCodeScannerModal
                    visible={scannerVisible}
                    onHide={() => {
                        setScannerVisible(false);
                        setScannerRowIndex(null);
                    }}
                    productName={items[scannerRowIndex]?.product_variant_name || ''}
                    qty={Number(items[scannerRowIndex]?.quantity || 0)}
                    mode="so"
                    storeId={singleOrder?.store_id || null}
                    storeStockId={items[scannerRowIndex]?.store_stock_id || null}
                    variantId={items[scannerRowIndex]?.variant_id || null}
                    soItemId={items[scannerRowIndex]?.so_item_id || null}
                    initialCodes={getRowSerialCodes(items[scannerRowIndex])}
                    initialRemovedCodes={items[scannerRowIndex]?.removed_serial_codes || []}
                    apiMode={!isEdit && Boolean(items[scannerRowIndex]?.so_item_id)}
                    canEdit={hasPermission(permissionModule.SALES, permissionActions.EDIT) && Number(singleOrder?.so_status_id) !== 5}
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
                        const targetId = items[scannerRowIndex]?.so_item_id;
                        if (targetId) {
                            setSerialCodesBySoItem((prev) => ({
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

            <SalesOrderActivityModal
                visible={isActivityVisible}
                onClose={() => setIsActivityVisible(false)}
                soId={id as string}
            />

            <ImagePreviewModal
                visible={imagePreview.visible}
                images={imagePreview.images}
                currentIndex={imagePreview.index}
                onClose={closeImagePreview}
            />

            <BottomModal
                visible={ewayModalVisible}
                onHide={handleCloseEwayModal}
                title="Generate E-Way Bill"
                onSubmit={onEwaySubmit}
                loading={!!activeGstAction}
            >
                <View style={{ gap: 16 }}>
                    <View>
                        <TextInput
                            label="Vehicle Number"
                            value={ewayFormData.vehNo}
                            onChangeText={(val) => {
                                setEwayFormData(prev => ({ ...prev, vehNo: val }));
                                if (ewayFormErrors.vehNo) setEwayFormErrors(prev => ({ ...prev, vehNo: "" }));
                            }}
                            placeholder="e.g. MH01AB1234"
                            error={!!ewayFormErrors.vehNo}
                            mode="outlined"
                            style={{ backgroundColor: '#fff' }}
                            outlineStyle={{ borderRadius: 8 }}
                        />
                        {ewayFormErrors.vehNo ? <Text style={{ color: theme.colors.error, fontSize: 12, marginTop: 4 }}>{ewayFormErrors.vehNo}</Text> : null}
                    </View>
                    <View>
                        <InputNumber
                            label="Distance (KM)"
                            value={ewayFormData.distanceKm}
                            onChangeText={(val) => {
                                setEwayFormData(prev => ({ ...prev, distanceKm: val }));
                                if (ewayFormErrors.distanceKm) setEwayFormErrors(prev => ({ ...prev, distanceKm: "" }));
                            }}
                            placeholder="e.g. 150"
                            error={!!ewayFormErrors.distanceKm}
                        />
                        {ewayFormErrors.distanceKm ? <Text style={{ color: theme.colors.error, fontSize: 12, marginTop: 4 }}>{ewayFormErrors.distanceKm}</Text> : null}
                    </View>
                </View>
            </BottomModal>

            <GenerateEinvoiceModal
                visible={showEinvoiceModal}
                onHide={() => setShowEinvoiceModal(false)}
                sales_order={singleOrder}
                eInvoiceCreationType={eInvoiceCreationType}
                onSuccess={loadData}
            />

            <AdditionalChargesModal
                visible={chargesModalVisible}
                onHide={() => setChargesModalVisible(false)}
                value={soSummary.charges}
                onChange={onChargesChange}
                module="SO"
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
    rowSpaceBetween: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    divider: {
        marginVertical: 12,
        backgroundColor: '#E2E8F0',
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: '#1E293B',
    },
    addItemBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    addItemText: {
        fontSize: 14,
        fontWeight: '700',
        color: theme.colors.primary,
    },
    indicator: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 8,
    },
    itemName: {
        fontSize: 14,
        fontWeight: '800',
        color: '#1E293B',
    },
    itemSubText: {
        fontSize: 11,
        color: '#64748B',
    },
    summaryCard: {
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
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
    typeToggle: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        backgroundColor: '#E2E8F0',
        borderRadius: 4,
    },
    typeToggleText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#475569',
    },
    actionBtn: {
        flex: 1,
        height: 44,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    actionBtnText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 14,
    },
    headerIconBtn: {
        width: 38,
        height: 38,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: theme.colors.outline,
    },
    headerBtn: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerBtnText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 14,
    }
});

export default SalesOrderFormScreen;
