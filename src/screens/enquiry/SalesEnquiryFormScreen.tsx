import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';
import { currentScreenLangData, userTheme, AppDispatch, getVariantAllowUOM } from '@/src/store';
import { Utils } from '@services';
import { Divider, Surface } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ROUTES } from '@/src/constants/route-constants';
import { DEFAULT_PRICE_TYPE } from '@/src/constants/priceType';
import PageContainer from '@/src/components/PageContainer';
import CommonDataTable from '@/src/components/CommonDataTable';
import { GRID_NAMES, receipt_const } from '@/src/constants/common-constants';
import AddSoItemModal from '../salesOrder/components/AddSoItemModal';
import SalesEnquiryItemCard from './components/SalesEnquiryItemCard';
import CustomDropdown from '@components/CustomDropdown';
import InputNumber from '@components/InputNumber';
import { Checkbox } from 'react-native-paper';
import { useReceiptActions } from '@/src/hooks/useReceiptActions';
import { ActivityIndicator } from 'react-native';
import {
    GetInquiryDetails,
    inquiry_details,
    inquiry_details_loading,
    GetInquiryItems,
    inquiry_items,
    inquiry_items_loading,
    SaveInquiry,
    DeleteInquiryItem,
    SaveInquirySummary
} from './enquirySlice';
import { GetConvertedQuantity } from '../uom/uomSlice';
import { useEnquiry } from '@/src/hooks/useEnquiry';
import { setGlobalLoading } from '@/src/store/slices/themeSlice';
import useImageUpload from '@/src/hooks/useImageUpload';
import CustomImageUpload from '@/src/components/CustomImageUpload';
import { DeleteFile, files, GetFiles, makeFileEmpty } from '../grn/grnSlice';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
import PermissionGuard from '@/src/components/PermissionGuard';
import ReminderSection from '@/src/components/Reminder/ReminderSection';
import { inventoryStyles } from '@/src/styles/inventory-styles';
import { CommonStyles } from '@/src/styles/common-styles';
import { commonItemCardStyles as cardStyles } from '@/src/styles/common-item-card-styles';
import Toast from 'react-native-toast-message';
import VipDiscountInfo from '@components/VipDiscountInfo';
import AppSwitch from '@components/AppSwitch';
import { resolveVipDiscountOn } from '@/src/helpers/decimalHelper';

const SalesEnquiryFormScreen = () => {
    const { id, mode: initialMode } = useLocalSearchParams();
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const t = useSelector(currentScreenLangData("enquiry"));
    const c = useSelector(currentScreenLangData("common"));
    const selectedTheme = useSelector(userTheme);

    const [mode, setMode] = useState<'view' | 'edit'>(initialMode === 'edit' ? 'edit' : 'view');
    const [itemPopUpFlag, setItemPopUpFlag] = useState(false);
    const [addressExpanded, setAddressExpanded] = useState(false);

    const inquiryData = useSelector(inquiry_details) as any;
    const isDataLoading = useSelector(inquiry_details_loading);
    const inquiryItemsData = useSelector(inquiry_items);
    const isItemsLoading = useSelector(inquiry_items_loading);
    const inquiryUploads = useSelector(files);

    const isSameState = useMemo(() => {
        if (!inquiryData?.billing_state || !inquiryData?.store_state) return true;
        return inquiryData.billing_state === inquiryData.store_state;
    }, [inquiryData]);

    // Customer category snapshot: product price is treated as GST-inclusive for newly added items
    const includeGst = Number(inquiryData?.include_gst) === 1;

    const {
        items,
        setItems,
        enquirySummury,
        setEnquirySummury,
        onDiscountChange,
        handleValueChange,
        calculateEnquiry,
        calculateEnquirySummaryForDelete,
        setDataInItems,
        buildPayload,
        enquirySummaryPayload,
        discountArray
    } = useEnquiry({ isSameState, includeGst });

    const debounceTimerRef = useRef<any>(null);

    const { localImages, pickImages, removeLocalImage, handleUpload, clearLocalImages } = useImageUpload('inquiry');
    const [backendImages, setBackendImages] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const { downloadReceipt, isDownloading } = useReceiptActions();
    const [includeImage, setIncludeImage] = useState(false);

    useEffect(() => {
        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
        };
    }, []);

    const onGetConvertedQty = useCallback((args: { data: any, uomID?: any, physicalQty?: any, rowIndex: number }) => {
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }
        debounceTimerRef.current = setTimeout(async () => {
            const { data, uomID, physicalQty, rowIndex } = args;
            const variantId = data?.variant_id;
            const uom_id = uomID || data?.uom_id;
            const phy_qty = physicalQty ?? data?.quantity;

            if (uom_id === null || phy_qty === null || variantId === null) return;

            const payload = {
                quantity: phy_qty,
                variant_id: variantId
            };

            const res = await dispatch(GetConvertedQuantity({ id: uom_id, data: payload }));
            if (GetConvertedQuantity.fulfilled.match(res)) {
                const convertedQTY = res.payload?.data?.quantity;
                if (convertedQTY !== undefined) {
                    setItems((prevItems: any[]) => {
                        const updatedItems = [...prevItems];
                        const currentItem = { ...updatedItems[rowIndex] };
                        currentItem.converted_qty = convertedQTY;
                        if (!currentItem.errors) currentItem.errors = {};
                        if (currentItem.quantity > 0) {
                            delete currentItem.errors.quantity;
                        }
                        updatedItems[rowIndex] = currentItem;
                        return updatedItems;
                    });
                }
            }
        }, 100);
    }, [items]);

    const handleDelete = async (indexToRemove: number, rowData: any) => {
        let updatedItems = [...items];

        if (!rowData.inquiry_item_id) {
            updatedItems.splice(indexToRemove, 1);
            calculateEnquiry(updatedItems);
            return;
        } else {
            dispatch(setGlobalLoading(true));
            try {
                let res = await dispatch(DeleteInquiryItem(rowData.inquiry_item_id));

                if (DeleteInquiryItem.fulfilled.match(res)) {
                    updatedItems = updatedItems.filter(item => item.inquiry_item_id !== rowData.inquiry_item_id);
                    let summury = calculateEnquirySummaryForDelete(updatedItems);
                    calculateEnquiry(updatedItems);
                    // Dispatching summary update
                    await dispatch(SaveInquirySummary({ id: rowData.inquiry_id, data: enquirySummaryPayload(summury) }));
                    Toast.show({ type: 'success', text1: 'Item Deleted Successfully' });
                } else {
                    Toast.show({ type: 'error', text1: String(res.payload) });
                }
            } finally {
                dispatch(setGlobalLoading(false));
            }
        }
    };

    const handleRefresh = useCallback(async () => {
        if (!id) return;
        setRefreshing(true);
        try {
            await Promise.all([
                dispatch(GetInquiryDetails(id as string)),
                dispatch(GetInquiryItems(id as string)),
                dispatch(GetFiles({ type: 'inquiry', id: id as string }))
            ]);
        } finally {
            setRefreshing(false);
        }
    }, [dispatch, id]);

    const handleSaveAndConvert = async (id: string) => {
        dispatch(setGlobalLoading(true));
        try {
            // 1. Save Items
            const itemsPayloadData = { items: buildPayload(items) };
            const itemsRes = await dispatch(SaveInquiry({ id: id as string, data: itemsPayloadData }));

            if (SaveInquiry.fulfilled.match(itemsRes)) {
                // 2. Save Summary
                const summaryPayloadData = {
                    inquiry_id: id as string,
                    ...enquirySummaryPayload(enquirySummury)
                };
                const summaryRes = await dispatch(SaveInquirySummary({ id: id as string, data: summaryPayloadData }));

                if (SaveInquirySummary.fulfilled.match(summaryRes)) {
                    // 3. Upload Images
                    await handleUpload(id as string);

                    Toast.show({ type: 'success', text1: 'Enquiry saved successfully' });
                    router.replace({
                        pathname: ROUTES.MAIN.SALES_ENQUIRY_CONVERT_TO_SALE,
                        params: { type: 'inquiry', id: id }
                    } as any);
                } else {
                    Toast.show({ type: 'error', text1: String(summaryRes.payload) || 'Failed to save enquiry summary' });
                }
            } else {
                Toast.show({ type: 'error', text1: String(itemsRes.payload) || 'Failed to save enquiry items' });
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const handleDownload = useCallback(() => {
        downloadReceipt({
            type: receipt_const[3].type,
            id: id as string,
            includeImage: String(includeImage),
            itemKey: 'inquiry_items',
            productIdKey: 'product_id',
            productNameKey: 'product_variant_name',
            translationKeys: t
        });
    }, [downloadReceipt, includeImage, id, t]);

    useEffect(() => {
        if (inquiryUploads?.length > 0) {
            setBackendImages(inquiryUploads);
        }
    }, [inquiryUploads]);

    useEffect(() => {
        return () => {
            setBackendImages([]);
            clearLocalImages();
            dispatch(makeFileEmpty());
        };
    }, [id]);

    const handleBackendImageDeleteSuccess = (uploadId: any) => {
        setBackendImages(prev => prev.filter(img => img.upload_id !== uploadId));
    };

    useEffect(() => {
        if (!Array.isArray(inquiryItemsData) || inquiryItemsData.length === 0) {
            setItems([]);
            return;
        }

        let cancelled = false;
        (async () => {
            const resolvedInqVipOn = inquiryData?.very_special_discount_on
                ? resolveVipDiscountOn(inquiryData, 'before_tax')
                : (Number(inquiryData?.very_special_discount_amt || 0) > 0 || Number(inquiryData?.very_special_discount_value || 0) > 0
                    ? 'after_tax'
                    : 'before_tax');

            const processed = await Promise.all(
                inquiryItemsData.map(async (item: any) => {
                    let allowUoms = item.allowUoms || [];

                    if (!allowUoms.length) {
                        const res = await dispatch(getVariantAllowUOM(item.variant_id));
                        if (getVariantAllowUOM.fulfilled.match(res)) {
                            allowUoms = res.payload?.data || [];
                        }
                    }

                    const igst = Number(item.igst_rate || 0);
                    const cgst = Number(item.cgst_rate || 0);
                    const sgst = Number(item.sgst_rate || 0);
                    const gst_rate = item.gst_rate !== undefined && item.gst_rate !== null
                        ? Number(item.gst_rate)
                        : (igst + cgst + sgst);
                    const gstMult = 1 + gst_rate / 100;
                    const preVipLineTotal = Number(item.net_payable || 0) + (resolvedInqVipOn === 'before_tax' ? Number(item.vip_discount_amt || 0) * gstMult : 0);

                    return {
                        ...item,
                        allowUoms,
                        converted_qty: item.quantity,
                        selling_price: Number(item.unit_price),
                        total_price: Number(item.total_price),
                        igst_rate: igst,
                        cgst_rate: cgst,
                        sgst_rate: sgst,
                        gst_rate,
                        sgst_amt: Number(item.sgst_amt),
                        cgst_amt: Number(item.cgst_amt),
                        igst_amt: Number(item.igst_amt),
                        discount_amt: Number(item.discount_amt || 0),
                        vip_discount_amt: Number(item.vip_discount_amt || 0),
                        discount_type: item.discount_type || 'percent',
                        discount_value: Number(item.discount_value || 0),
                        taxable_amt: Number(item.taxable_amt) || 0,
                        net_payable: Number(item.net_payable),
                        on_demand_flag: Number(item.on_demand_flag ?? 0),
                        on_demand_qty: Number(item.on_demand_qty ?? 0),
                        // GST-inclusive inquiry: rebuild the entered inclusive price from the stored pre-VIP line total
                        // (unit_price is rounded ex-GST, so unit_price x (1 + GST) can be off by a paisa)
                        ...(includeGst && Number(item.quantity) > 0
                            && !(item.discount_type !== 'fixed' && Number(item.discount_value) >= 100) && {
                            price_inclusive: true,
                            incl_price: Math.round(((item.discount_type === 'fixed'
                                ? preVipLineTotal + Number(item.discount_value || 0)
                                : preVipLineTotal / (1 - Number(item.discount_value || 0) / 100)
                            ) / Number(item.quantity)) * 100) / 100
                        }),
                        errors: {}
                    };
                })
            );

            if (!cancelled) {
                const summaryOverrides = inquiryData ? {
                    inquiry_id: inquiryData?.inquiry_id || null,
                    very_special_discount_on: resolvedInqVipOn,
                    very_special_discount_value: Number(inquiryData?.very_special_discount_value || 0),
                    very_special_discount_type: inquiryData?.very_special_discount_type || 'percent',
                } : undefined;
                calculateEnquiry(processed, summaryOverrides);
            }
        })();

        return () => { cancelled = true; };
        // includeGst: inquiry details load separately; rebuild inclusive prices once the flag is known
    }, [inquiryItemsData, includeGst, inquiryData?.very_special_discount_on, inquiryData?.very_special_discount_type, inquiryData?.very_special_discount_value]);

    useEffect(() => {
        if (inquiryData) {
            const resolvedVipOn = inquiryData?.very_special_discount_on
                ? resolveVipDiscountOn(inquiryData, 'before_tax')
                : (Number(inquiryData?.very_special_discount_amt || 0) > 0 || Number(inquiryData?.very_special_discount_value || 0) > 0
                    ? 'after_tax'
                    : 'before_tax');
            const updatedEnquirySummury = {
                inquiry_id: inquiryData?.inquiry_id || null,
                total: inquiryData?.enquiry_total_price || 0,
                cgst: inquiryData?.total_cgst_amt || 0,
                sgst: inquiryData?.total_sgst_amt || 0,
                igst: inquiryData?.total_igst_amt || 0,
                netTotal: inquiryData?.enquiry_sub_total || 0,
                total_taxable_amt: inquiryData?.total_taxable_amt || 0,
                very_special_discount_on: resolvedVipOn,
                very_special_discount_amt: inquiryData?.very_special_discount_amt || 0,
                very_special_discount_value: inquiryData?.very_special_discount_value || 0,
                very_special_discount_type: inquiryData?.very_special_discount_type || "percent",
                total_discount_amt: inquiryData?.discount_amt || 0,
                discountedAmount: inquiryData?.enquiry_net_payable || 0,
            }

            setEnquirySummury(updatedEnquirySummury);
        }
    }, [inquiryData]);

    const fetchDetails = async () => {
        if (!id) return;
        dispatch(setGlobalLoading(true));
        try {
            await dispatch(GetInquiryDetails(id as string));
            await dispatch(GetFiles({ type: "inquiry", id: id as string }));
            await dispatch(GetInquiryItems(id as string));
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    useEffect(() => {
        fetchDetails();
    }, [id, isSameState]);

    const handleSave = async (isConvert = false) => {
        if (!id) return;
        if (isConvert) {
            await handleSaveAndConvert(id as string);
            return;
        }
        dispatch(setGlobalLoading(true));
        setIsLoading(true);
        try {
            // 1. Save Items
            const itemsPayloadData = { items: buildPayload(items) };
            const itemsRes = await dispatch(SaveInquiry({ id: id as string, data: itemsPayloadData }));

            if (SaveInquiry.fulfilled.match(itemsRes)) {
                // 2. Save Summary
                const summaryPayloadData = {
                    inquiry_id: id as string,
                    ...enquirySummaryPayload(enquirySummury)
                };
                const summaryRes = await dispatch(SaveInquirySummary({ id: id as string, data: summaryPayloadData }));

                if (SaveInquirySummary.fulfilled.match(summaryRes)) {
                    // 3. Upload Images
                    await handleUpload(id as string);

                    Toast.show({ type: 'success', text1: 'Enquiry updated successfully' });
                    router.replace(ROUTES.MAIN.SALES_ENQUIRY as any);
                } else {
                    Toast.show({ type: 'error', text1: String(summaryRes.payload) || 'Failed to save enquiry summary' });
                }
            } else {
                Toast.show({ type: 'error', text1: String(itemsRes.payload) || 'Failed to save enquiry items' });
            }
        } finally {
            dispatch(setGlobalLoading(false));
            setIsLoading(false);
        }
    };

    const gridColumns = React.useMemo(() => {
        const baseColumns = [
            { field: 'product_image', header: t.product_image, required: true },
            { field: 'product_name', header: t.product_name, required: true },
            { field: 'store_stock_quantity', header: t.store_qty },
            { field: 'uom_code', header: c.uom },
            { field: 'selling_price', header: t.price_excl_gst || "Price (Excl. GST)" },
            { field: 'incl_price', header: t.price_incl_gst || "Price (Incl. GST)" },
            { field: 'quantity', header: t.quantity },
            { field: 'on_demand_flag', header: t.on_demand },
            { field: 'on_demand_qty', header: t.on_demand_qty },
            { field: 'total_price', header: t.total },
            { field: 'discount_value', header: t.discount || "Discount" },
            { field: 'discount_amt', header: t.total_discount },
            { field: 'vip_discount_amt', header: t.vip_discount || 'VIP Discount' },
            { field: 'taxable_amt', header: t.taxable_amt },
            { field: 'netTotal', header: t.item_total },
        ];

        if (isSameState) {
            baseColumns.splice(13, 0,
                { field: 'sgst_amt', header: t.sgst },
                { field: 'cgst_amt', header: t.cgst }
            );
        } else {
            baseColumns.splice(13, 0, { field: 'igst_amt', header: t.igst });
        }

        return baseColumns;
    }, [t, c, isSameState]);

    return (
        <PermissionGuard resource={permissionModule.SALES_ENQUIRY} action={permissionActions.VIEW}>
            <PageContainer
                title={inquiryData?.inquiry_no || t.sales_enquiry_details || "Enquiry Details"}
                onSubmit={mode === 'edit' ? () => handleSave(false) : undefined}
                isSubmitLoading={isLoading}
                submitDisabled={!items || items.length === 0}
                rightAction={
                    <View style={styles.headerActions}>
                        {mode === 'view' && inquiryData?.config?.edit && hasPermission(permissionModule.SALES_ENQUIRY, permissionActions.EDIT) && (
                            <TouchableOpacity onPress={() => setMode('edit')}>
                                <MaterialCommunityIcons name="pencil-outline" size={24} color={theme.colors.primary} />
                            </TouchableOpacity>
                        )}
                        {mode === 'view' && inquiryData?.inquiry_id && !inquiryData?.so_id && hasPermission(permissionModule.SALES_ENQUIRY, permissionActions.CONVERT_TO_SO) && (
                            <TouchableOpacity
                                onPress={() => router.push({
                                    pathname: ROUTES.MAIN.SALES_ENQUIRY_CONVERT_TO_SALE,
                                    params: { type: 'inquiry', id: id }
                                } as any)}
                                style={{
                                    backgroundColor: selectedTheme.primary,
                                    paddingVertical: 9,
                                    paddingHorizontal: 8,
                                    borderRadius: 8,
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                }}
                            >
                                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>{t.convert_to_so || 'Convert'}</Text>
                            </TouchableOpacity>
                        )}
                        {mode === 'edit' && hasPermission(permissionModule.SALES_ENQUIRY, permissionActions.CONVERT_TO_SO) && (
                            <TouchableOpacity
                                onPress={() => handleSave(true)}
                                disabled={!items || items.length === 0}
                                style={{
                                    backgroundColor: (!items || items.length === 0) ? theme.colors.outline : selectedTheme.primary,
                                    opacity: (!items || items.length === 0) ? 0.6 : 1,
                                    paddingVertical: 9,
                                    paddingHorizontal: 8,
                                    borderRadius: 8,
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                }}
                            >
                                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>{t?.save_and_convert || c?.save_and_convert || t?.save_and_convert_so || 'Save & Convert'}</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                }
            >
                <CommonDataTable
                    gridName={mode === 'edit' ? GRID_NAMES.INQUIRY_ITEM_DETAILS_EDIT : GRID_NAMES.INQUIRY_ITEM_DETAILS_VIEW}
                    data={items}
                    totalRecords={items.length}
                    loading={isDataLoading || isItemsLoading}
                    refreshing={refreshing}
                    onRefresh={handleRefresh}
                    gridColumns={gridColumns}
                    renderCard={(item, index, config) => (
                        <SalesEnquiryItemCard
                            key={index}
                            item={item}
                            index={index}
                            mode={mode}
                            onValueChange={handleValueChange}
                            onGetConvertedQty={onGetConvertedQty}
                            onDelete={() => handleDelete(index, item)}
                            isSameState={isSameState}
                            config={config}
                        />
                    )}
                    onNewPress={() => setItemPopUpFlag(true)}
                    newButtonLabel={t.add_item || 'Add Item'}
                    showNewButton={mode === 'edit'}
                    ListHeaderComponent={
                        <View style={[inventoryStyles.formContent, { padding: 0 }]}>
                            <Surface style={styles.headerCard} elevation={1}>
                                <View style={inventoryStyles.infoCardHeader}>
                                    <View style={{ flex: 1, marginRight: 8 }}>
                                        <Text style={inventoryStyles.infoCardTitle}>{inquiryData?.customer_name || t.sales_enquiry || 'Sales Enquiry'}</Text>
                                        <Text style={inventoryStyles.infoCardSubtitle}>{inquiryData?.inquiry_no || 'N/A'}</Text>
                                    </View>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 0 }}>
                                        <Text style={[inventoryStyles.badge, inventoryStyles[`badge-${inquiryData?.config?.severity || 2}` as keyof typeof inventoryStyles] as any]}>
                                            {inquiryData?.status || 'Draft'}
                                        </Text>
                                        {!items?.length && hasPermission(permissionModule.SALES_ENQUIRY, permissionActions.EDIT) && (
                                            <TouchableOpacity
                                                onPress={() => router.push({
                                                    pathname: ROUTES.MAIN.NEW_SALES_ENQUIRY,
                                                    params: { id: id, edit: 'true' }
                                                } as any)}
                                                style={{ marginLeft: 8 }}
                                            >
                                                <MaterialCommunityIcons name="pencil" size={20} color={theme.colors.primary} />
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                </View>

                                <TouchableOpacity
                                    style={inventoryStyles.addressToggle}
                                    onPress={() => setAddressExpanded(!addressExpanded)}
                                >
                                    <Text style={inventoryStyles.addressToggleText}>
                                        {addressExpanded
                                            ? (t?.hide_details || c?.hide_details || 'Hide Details')
                                            : (t?.show_addresses_summary || t?.show_address_summary || c?.show_addresses_summary || c?.show_address_summary || c?.show_addresses_and_summary || 'Show Addresses & Summary')}
                                    </Text>
                                    <MaterialCommunityIcons
                                        name={addressExpanded ? 'chevron-up' : 'chevron-down'}
                                        size={20}
                                        color={theme.colors.primary}
                                    />
                                </TouchableOpacity>

                                {addressExpanded && (
                                    <View style={{ marginTop: 12 }}>
                                        <View style={inventoryStyles.gridRow}>
                                            <View style={inventoryStyles.gridCol}>
                                                <Text style={styles.addressTitle}>{t.from_to}</Text>
                                                <Text style={styles.storeName}>{inquiryData?.store_name || 'N/A'}</Text>
                                                <Text style={inventoryStyles.addressText}>
                                                    {[
                                                        inquiryData?.store_line1,
                                                        inquiryData?.store_line2,
                                                        inquiryData?.store_city,
                                                        inquiryData?.store_state && `${inquiryData.store_state}-${inquiryData?.store_zipcode || ""}`
                                                    ].filter(Boolean).join(", ") || "N/A"}
                                                </Text>
                                                <Text style={inventoryStyles.addressText}>{t.phone || 'Phone'}: {inquiryData?.store_phone || "N/A"}</Text>
                                                <Text style={inventoryStyles.addressText}>{t.gstin || 'GSTIN'}: {inquiryData?.store_gstin || "N/A"}</Text>
                                            </View>
                                        </View>

                                        <Divider style={styles.divider} />

                                        <View style={inventoryStyles.gridRow}>
                                            <View style={inventoryStyles.gridCol}>
                                                <Text style={styles.addressTitle}>{t.bill_to || 'Bill To'}</Text>
                                                <Text style={styles.customerName}>{inquiryData?.customer_name || 'N/A'}</Text>
                                                <Text style={inventoryStyles.addressText}>
                                                    {[
                                                        inquiryData?.billing_street,
                                                        inquiryData?.billing_street_line2,
                                                        inquiryData?.billing_city,
                                                        inquiryData?.billing_state && `${inquiryData.billing_state}-${inquiryData?.billing_pincode || ""}`
                                                    ].filter(Boolean).join(", ") || "N/A"}
                                                </Text>
                                                <Text style={inventoryStyles.addressText}>{t.phone || 'Phone'}: {inquiryData?.phone_no || "N/A"}</Text>
                                                <Text style={inventoryStyles.addressText}>{t.gstin || 'GSTIN'}: {inquiryData?.customer_gstin || "N/A"}</Text>
                                            </View>
                                            <View style={inventoryStyles.gridCol}>
                                                <Text style={styles.addressTitle}>{t.ship_to || 'Ship To'}</Text>
                                                <Text style={styles.customerName}>{inquiryData?.customer_name || 'N/A'}</Text>
                                                <Text style={inventoryStyles.addressText}>
                                                    {[
                                                        inquiryData?.shipping_street,
                                                        inquiryData?.shipping_street_line2,
                                                        inquiryData?.shipping_city,
                                                        inquiryData?.shipping_state && `${inquiryData.shipping_state}-${inquiryData?.shipping_pincode || ""}`
                                                    ].filter(Boolean).join(", ") || "N/A"}
                                                </Text>
                                                <Text style={inventoryStyles.addressText}>{t.phone || 'Phone'}: {inquiryData?.phone_no || "N/A"}</Text>
                                                <Text style={inventoryStyles.addressText}>{t.gstin || 'GSTIN'}: {inquiryData?.customer_gstin || "N/A"}</Text>
                                            </View>
                                        </View>

                                        <Divider style={styles.divider} />

                                        <View style={inventoryStyles.gridRow}>
                                            <View style={inventoryStyles.gridCol}>
                                                <Text style={styles.addressTitle}>{t.enquiry_date || 'Date'}</Text>
                                                <Text style={styles.metaValue}>{Utils.DateFormate(inquiryData?.inquiry_date, "DD/MM/YYYY")}</Text>
                                            </View>
                                            <View style={inventoryStyles.gridCol}>
                                                <Text style={styles.addressTitle}>{t.created_by || 'Created By'}</Text>
                                                <Text style={styles.metaValue}>{inquiryData?.created_by_name || 'N/A'}</Text>
                                            </View>
                                            <View style={inventoryStyles.gridCol}>
                                                <Text style={styles.addressTitle}>{c.financial_year || 'Financial Year'}</Text>
                                                <Text style={styles.metaValue}>{inquiryData?.fy_name || 'N/A'}</Text>
                                            </View>
                                            {inquiryData?.so_id && (
                                                <View style={inventoryStyles.gridCol}>
                                                    <Text style={styles.addressTitle}>{t.so_number || 'SO #'}</Text>
                                                    <TouchableOpacity onPress={() => router.push(`${ROUTES.MAIN.SALES_FORM}?id=${inquiryData.so_id}` as any)}>
                                                        <Text style={styles.soLink}>{inquiryData.so_number}</Text>
                                                    </TouchableOpacity>
                                                </View>
                                            )}
                                        </View>
                                    </View>
                                )}

                                {items.length > 0 && hasPermission(permissionModule.SALES_ENQUIRY, permissionActions.PRINT) && (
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
                        </View>
                    }
                    ListFooterComponent={
                        <View style={styles.footerContainer}>
                            <Surface style={inventoryStyles.summaryCard} elevation={1}>
                                <Text style={[inventoryStyles.summaryTitle, { color: theme.colors.secondary }]}>{t.order_summary}</Text>

                                {mode === 'edit' && (
                                    <>
                                        <View style={[inventoryStyles.summaryRow, { alignItems: 'center', marginBottom: 8 }]}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                                <Text style={inventoryStyles.summaryLabel}>{t.vip_before_tax || 'VIP Before Tax'}</Text>
                                                <Text style={{ fontSize: 11, fontWeight: '600', color: resolveVipDiscountOn(enquirySummury, 'before_tax') === 'before_tax' ? selectedTheme.primary : '#64748B' }}>
                                                    {resolveVipDiscountOn(enquirySummury, 'before_tax') === 'before_tax' ? (t.before_tax || 'Before Tax') : (t.after_tax || 'After Tax')}
                                                </Text>
                                            </View>
                                            <AppSwitch
                                                value={resolveVipDiscountOn(enquirySummury, 'before_tax') === 'before_tax'}
                                                onValueChange={(val) => onDiscountChange?.('very_special_discount_on', val ? 'before_tax' : 'after_tax')}
                                            />
                                        </View>
                                        <View style={cardStyles.itemEditRow}>
                                            <View style={cardStyles.itemEditCol}>
                                                <Text style={cardStyles.taxLabel}>{t.discount_type || 'Disc. Type'}</Text>
                                                <View style={[cardStyles.discountTypeToggle, { height: 38 }]}>
                                                    <TouchableOpacity
                                                        style={[cardStyles.discountTypeBtn, enquirySummury.very_special_discount_type === 'percent' && { backgroundColor: selectedTheme.primary }]}
                                                        onPress={() => onDiscountChange?.('very_special_discount_type', 'percent')}
                                                    >
                                                        <Text style={[cardStyles.discountTypeText, enquirySummury.very_special_discount_type === 'percent' && cardStyles.discountTypeTextActive]}>%</Text>
                                                    </TouchableOpacity>
                                                    <TouchableOpacity
                                                        style={[cardStyles.discountTypeBtn, enquirySummury.very_special_discount_type === 'fixed' && { backgroundColor: selectedTheme.primary }]}
                                                        onPress={() => onDiscountChange?.('very_special_discount_type', 'fixed')}
                                                    >
                                                        <Text style={[cardStyles.discountTypeText, enquirySummury.very_special_discount_type === 'fixed' && cardStyles.discountTypeTextActive]}>₹</Text>
                                                    </TouchableOpacity>
                                                </View>
                                            </View>
                                            <View style={cardStyles.itemEditCol}>
                                                <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={cardStyles.taxLabel}>{t.vip_discount || 'VIP Discount'}</Text><VipDiscountInfo /></View>
                                                <InputNumber
                                                    label=""
                                                    value={enquirySummury.very_special_discount_value}
                                                    onChangeText={(val: string) => onDiscountChange?.('very_special_discount_value', val)}
                                                    placeholder="0.00"
                                                    allowDecimal={true}
                                                    dense={true}
                                                    style={{ height: 38, backgroundColor: '#fff' }}
                                                    error={!!enquirySummury.errors?.very_special_discount_value}
                                                />
                                                {enquirySummury.errors?.very_special_discount_value && (
                                                    <Text style={{ color: theme.colors.error, fontSize: 10, marginTop: 4 }}>
                                                        {enquirySummury.errors.very_special_discount_value}
                                                    </Text>
                                                )}
                                            </View>
                                        </View>
                                        <Divider style={{ marginVertical: 8 }} />
                                    </>
                                )}

                                <View style={inventoryStyles.summaryRow}>
                                    <Text style={inventoryStyles.summaryLabel}>{t.sub_total || 'Sub Total'}</Text>
                                    <Text style={inventoryStyles.summaryValue}>{Utils.RupeesDisplay(enquirySummury.total)}</Text>
                                </View>

                                {Number(enquirySummury.total_discount_amt || 0) > 0 && (
                                    <View style={inventoryStyles.summaryRow}>
                                        <Text style={[inventoryStyles.summaryLabel, { color: '#10B981' }]}>{t.discount || 'Discount'}</Text>
                                        <Text style={[inventoryStyles.summaryValue, { color: '#10B981' }]}>-{Utils.RupeesDisplay(enquirySummury.total_discount_amt)}</Text>
                                    </View>
                                )}

                                {resolveVipDiscountOn(enquirySummury, 'before_tax') === 'before_tax' && Number(enquirySummury.very_special_discount_amt || 0) > 0 && (
                                    <View style={inventoryStyles.summaryRow}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                            <Text style={[inventoryStyles.summaryLabel, { color: theme.colors.error }]}>
                                                {t.vip_discount || 'VIP Discount'} ({t.before_tax || 'Before Tax'})
                                            </Text>
                                            {mode !== 'edit' && <VipDiscountInfo />}
                                        </View>
                                        <Text style={[inventoryStyles.summaryValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(enquirySummury.very_special_discount_amt)}</Text>
                                    </View>
                                )}

                                <View style={inventoryStyles.summaryRow}>
                                    <Text style={inventoryStyles.summaryLabel}>{t.taxable_amt || 'Taxable Amount'}</Text>
                                    <Text style={inventoryStyles.summaryValue}>{Utils.RupeesDisplay(enquirySummury.total_taxable_amt)}</Text>
                                </View>

                                {isSameState ? (
                                    <>
                                        <View style={inventoryStyles.summaryRow}>
                                            <Text style={inventoryStyles.summaryLabel}>{t.cgst || 'CGST'}</Text>
                                            <Text style={inventoryStyles.summaryValue}>+{Utils.RupeesDisplay(enquirySummury.cgst)}</Text>
                                        </View>
                                        <View style={inventoryStyles.summaryRow}>
                                            <Text style={inventoryStyles.summaryLabel}>{t.sgst || 'SGST'}</Text>
                                            <Text style={inventoryStyles.summaryValue}>+{Utils.RupeesDisplay(enquirySummury.sgst)}</Text>
                                        </View>
                                    </>
                                ) : (
                                    <View style={inventoryStyles.summaryRow}>
                                        <Text style={inventoryStyles.summaryLabel}>{t.igst || 'IGST'}</Text>
                                        <Text style={inventoryStyles.summaryValue}>+{Utils.RupeesDisplay(enquirySummury.igst)}</Text>
                                    </View>
                                )}

                                <View style={inventoryStyles.summaryRow}>
                                    <Text style={[inventoryStyles.summaryLabel, { fontWeight: '600' }]}>{t.total || 'Total'}</Text>
                                    <Text style={[inventoryStyles.summaryValue, { fontWeight: '600' }]}>{Utils.RupeesDisplay(enquirySummury.netTotal)}</Text>
                                </View>

                                {resolveVipDiscountOn(enquirySummury, 'before_tax') !== 'before_tax' && Number(enquirySummury.very_special_discount_amt || 0) > 0 && (
                                    <View style={inventoryStyles.summaryRow}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                            <Text style={[inventoryStyles.summaryLabel, { color: theme.colors.error }]}>
                                                {t.vip_discount || 'VIP Discount'} ({t.after_tax || 'After Tax'})
                                            </Text>
                                            {mode !== 'edit' && <VipDiscountInfo />}
                                        </View>
                                        <Text style={[inventoryStyles.summaryValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(enquirySummury.very_special_discount_amt)}</Text>
                                    </View>
                                )}

                                <Divider style={{ marginVertical: 8 }} />

                                <View style={inventoryStyles.summaryRow}>
                                    <Text style={inventoryStyles.totalLabel}>{t.after_discount || t.net_payable || 'Net Payable'}</Text>
                                    <Text style={inventoryStyles.totalValue}>{Utils.RupeesDisplay(enquirySummury.discountedAmount ?? enquirySummury.netTotal)}</Text>
                                </View>
                            </Surface>

                            <Surface style={CommonStyles.formCard} elevation={1}>
                                <CustomImageUpload
                                    backendImages={backendImages}
                                    localImages={localImages}
                                    onPickImages={pickImages}
                                    onRemoveLocal={removeLocalImage}
                                    onBackendDeleteSuccess={handleBackendImageDeleteSuccess}
                                    limit={10}
                                    title={c.attachments}
                                    deleteAction={DeleteFile}
                                    disabled={mode === 'view'}
                                    skipConfirmation={true}
                                />
                            </Surface>

                            <ReminderSection
                                type={"ENQ"}
                                referenceId={id as string}
                                heading={t.enquiry_reminder}
                                listHeading={t.enquiry_reminder_timeline}
                            />
                        </View>
                    }
                />

                <AddSoItemModal
                    visible={itemPopUpFlag}
                    title={t.add_item || 'Add Item'}
                    onClose={() => setItemPopUpFlag(false)}
                    onSubmit={setDataInItems}
                    store_id={inquiryData?.store_id}
                    price_type={inquiryData?.price_type || DEFAULT_PRICE_TYPE}
                    zeroStock={true}
                    stock_mode={2}
                />
            </PageContainer>
        </PermissionGuard>
    );
};

const styles = StyleSheet.create({
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    saveText: {
        fontWeight: '900',
        fontSize: 16,
    },
    headerCard: {
        margin: 16,
        padding: 16,
        backgroundColor: '#fff',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    addressGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
    },
    addressCol: {
        flex: 1,
    },
    statusCol: {
        alignItems: 'flex-end',
    },
    addressTitle: {
        fontSize: 11,
        fontWeight: '800',
        color: '#94A3B8',
        textTransform: 'uppercase',
        marginBottom: 4,
    },
    storeName: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1E293B',
        marginBottom: 2,
    },
    customerName: {
        fontSize: 14,
        fontWeight: '700',
        color: '#1E293B',
        marginBottom: 2,
    },
    divider: {
        marginVertical: 12,
        backgroundColor: '#F1F5F9',
    },
    metaGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
    },
    metaItem: {
        flex: 1,
    },
    metaLabel: {
        fontSize: 11,
        color: '#94A3B8',
        fontWeight: '600',
        marginBottom: 2,
    },
    metaValue: {
        fontSize: 13,
        fontWeight: '700',
        color: '#1E293B',
    },
    soLink: {
        fontSize: 13,
        fontWeight: '700',
        color: theme.colors.primary,
        textDecorationLine: 'underline',
    },
    footerContainer: {
        paddingHorizontal: 16,
        paddingBottom: 40,
        gap: 16,
    },
});

export default SalesEnquiryFormScreen;
