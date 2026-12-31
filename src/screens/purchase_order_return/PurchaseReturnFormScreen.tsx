import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'expo-router';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import moment from 'moment';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { TextInput, Surface, Divider, Checkbox, ActivityIndicator } from 'react-native-paper';

import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CustomDropdown from '@components/CustomDropdown';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import DataTableImage from '@components/DataTableImage';
import { AppDispatch, currentScreenLangData, fetchGridConfig, getVariantAllowUOM, selectGridConfig, setGlobalLoading, userTheme } from '@store';
import { theme } from '@theme';
import { calculateSummary, prepareItemPayload, prepareSummaryPayload } from '@/src/hooks/usePOReturnCalculation';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { Utils } from '@services';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import {
    fetchPOReturnById,
    fetchPOReturnItemsById,
    createPOReturnAction,
    updatePOReturnAction,
    updatePOReturnItemsAction,
    updatePOReturnSummaryAction,
    deletePOReturnItemAction,
    fetchAllPurchaseOrders,
    fetchPoItemsByPoId,
    fetchDamageReasons,
    get_damage_reason,
    po_return_items,
    po_return_single,
    po_return_single_loading,
    po_return_items_loading,
    approvePOReturnAction,
    clearPurchaseOrderData
} from '../purchaseOrder/purchaseOrderSlice';
import { GetConvertedQuantity } from '../uom/uomSlice';
import POReturnItemCard from './components/POReturnItemCard';
import PurchaseOrderReturnActivityModal from '../purchaseOrder/components/PurchaseOrderReturnActivityModal';
import { GRID_NAMES, receipt_const } from '@constants/common-constants';
import AddPOReturnModal from './components/AddPOReturnModal';
import EditPurchaseReturnModal from './components/EditPurchaseReturnModal';
import ReturnSerialCodeModal from '@/src/components/ReturnSerialCodeModal';
import { getSerialCodesByPoReturn } from '@/src/services/serialCodeService';
import useImageUpload from '@/src/hooks/useImageUpload';
import CustomImageUpload from '@/src/components/CustomImageUpload';
import { files, GetFiles, makeFileEmpty } from '../grn/grnSlice';
import { usePOReturnCalculation } from '@/src/hooks/usePOReturnCalculation';
import { useImagePreview } from '@/src/hooks/useImagePreview';
import ImagePreviewModal from '@/src/components/ImagePreviewModal';
import ROUTES from '@/src/constants/route-constants';
import PermissionGuard from '@components/PermissionGuard';
import { CommonStyles } from '@/src/styles/common-styles';
import { useReceiptActions } from '@/src/hooks/useReceiptActions';

const PurchaseReturnFormScreen: React.FC<{ id?: string; mode?: 'edit' | 'view' }> = ({ id, mode: initialMode }) => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { hasPermission } = usePermission();
    const debounceTimerRef = useRef<any>(null);

    const [mode, setMode] = useState<'edit' | 'view'>(initialMode || 'view');
    const isView = mode === 'view';
    const isEdit = mode === 'edit';
    const { imagePreview, handleImageClick, closeImagePreview } = useImagePreview();
    const t = useSelector(currentScreenLangData('purchase_return'));
    const selectedTheme = useSelector(userTheme);
    const { downloadReceipt, isDownloading } = useReceiptActions();
    const [includeImage, setIncludeImage] = useState(false);
    const c = useSelector(currentScreenLangData('common'));
    const damageReasons = useSelector(get_damage_reason) || [];
    const poReturnData = useSelector(po_return_single);
    const loading = useSelector(po_return_single_loading);
    const existingItems = useSelector(po_return_items) || [];
    const [itemPopUpFlag, setItemPopUpFlag] = useState(false);
    const [submitLoading, setSubmitLoading] = useState(false);
    const itemsLoading = useSelector(po_return_items_loading);
    const gridConfig = useSelector(selectGridConfig);

    const poReturnUploads = useSelector(files);
    const [fieldValidationErrors, setFieldValidationErrors] = useState({});
    const [hasValidationError, setHasValidationError] = useState(false);
    const [items, setItems] = useState<any[]>([]);
    const [summary, setSummary] = useState<any>({
        total: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        total_discount_amt: 0,
        total_taxable_amt: 0,
        netTotal: 0,
    });
    const [activityVisible, setActivityVisible] = useState(false);
    const [editHeaderVisible, setEditHeaderVisible] = useState(false);
    const [addressExpanded, setAddressExpanded] = useState(false);
    const [serialModal, setSerialModal] = useState<{ visible: boolean; rowIndex: number | null }>({ visible: false, rowIndex: null });
    const [serialCodesMap, setSerialCodesMap] = useState<Record<string, any[]>>({});

    const fetchReturnSerialCodes = useCallback(async () => {
        if (!id) {
            setSerialCodesMap({});
            return;
        }
        try {
            const res = await getSerialCodesByPoReturn(id as string);
            setSerialCodesMap(res?.data?.by_po_return_item || {});
        } catch {
            // ignore non-blocking error
        }
    }, [id]);

    useEffect(() => {
        if (id) fetchReturnSerialCodes();
    }, [id, fetchReturnSerialCodes]);

    const getRowSerialCodes = (row: any) => {
        if (Array.isArray(row?.serial_codes)) return row.serial_codes;
        if (row?.po_return_item_id && Array.isArray(serialCodesMap[row.po_return_item_id])) {
            return serialCodesMap[row.po_return_item_id];
        }
        return [];
    };
    const { localImages, pickImages, removeLocalImage, handleUpload: handleImageUpload, clearLocalImages } = useImageUpload('po_return');
    const [backendImages, setBackendImages] = useState<any[]>([]);

    const isSameState = useMemo(() => {
        if (poReturnData) {
            return !loading && poReturnData?.vendor_state && poReturnData?.store_billing_state ? poReturnData?.vendor_state === poReturnData?.store_billing_state : true;
        }
        return true;
    }, [poReturnData]);

    const { calculateSummary, prepareItemPayload, prepareSummaryPayload } = usePOReturnCalculation();

    useEffect(() => {
        if (isEdit) {
            dispatch(fetchGridConfig(GRID_NAMES.PO_RETURN_ITEM_DETAILS_EDIT));
        }
    }, [isEdit, dispatch]);

    const currentConfig = useMemo(() => {
        if (!gridConfig) return {};
        if (typeof gridConfig === 'string') {
            try {
                return JSON.parse(gridConfig);
            } catch (e) {
                return {};
            }
        }
        return gridConfig || {};
    }, [gridConfig]);

    const itemCardColumns = useMemo(() => {
        const baseColumns = [
            { field: 'product_image', header: t.product_image, required: true },
            { field: 'grn_number', header: t.grn_number },
            { field: 'product_name', header: t.product_name, required: true },
            { field: 'uom_code', header: t.uom },
            { field: 'grn_qty', header: t.grn_qty },
            { field: 'already_returned_qty', header: t.already_returned_qty },
            { field: 'return_qty', header: t.return_qty },
            { field: 'charges', header: t.charges },
            { field: 'price', header: t.price },
            { field: 'reason', header: t.reason },
            { field: 'nlc', header: t.nlc },
            { field: 'sub_total', header: t.sub_total },
            { field: 'discount_type', header: t.discount_type },
            { field: 'total_discount', header: t.total_discount },
            { field: 'taxable_amt', header: t.taxable_amt },
            { field: 'item_total', header: t.item_total },
        ];

        if (isSameState) {
            baseColumns.splice(15, 0,
                { field: 'sgst', header: t.sgst },
                { field: 'cgst', header: t.cgst }
            );
        } else {
            baseColumns.splice(15, 0, { field: 'igst', header: t.igst });
        }

        return baseColumns;
    }, [t, isSameState]);

    const formik = useFormik({
        initialValues: {
            vendor_id: null as number | null,
            store_id: null as number | null,
            po_id: null as number | null,
            remarks: '',
            po_return_date: moment().format('YYYY-MM-DD'),
        },
        validationSchema: Yup.object({
            vendor_id: Yup.number().required(c.required),
            store_id: Yup.number().required(c.required),
            po_id: Yup.number().required(c.required),
        }),
        onSubmit: async (values) => {
            dispatch(setGlobalLoading(true));
            try {
                const payload = {
                    vendor_id: values.vendor_id,
                    store_id: values.store_id,
                    po_id: values.po_id,
                    remarks: values.remarks,
                    po_return_date: values.po_return_date,
                };

                const res = await dispatch(updatePOReturnAction({ id: id!, data: payload }));

                if (updatePOReturnAction.fulfilled.match(res)) {
                    await handleImageUpload(id);
                    Toast.show({ type: 'success', text1: `PO Return Updated Successfully` });
                    if (isEdit) setMode('view');
                } else {
                    Toast.show({ type: 'error', text1: res.payload as string || 'Operation failed' });
                }
            } finally {
                dispatch(setGlobalLoading(false));
            }
        }
    });

    useEffect(() => {
        if (isEdit) {
            dispatch(fetchDamageReasons(0));
        }
        if (id) {
            dispatch(setGlobalLoading(true));
            Promise.all([
                dispatch(fetchPOReturnById(id)),
                dispatch(fetchPOReturnItemsById(id)),
                dispatch(GetFiles({ type: "po_return", id: id }))
            ]).finally(() => dispatch(setGlobalLoading(false)));
        }

        return () => {
            dispatch(clearPurchaseOrderData());
            dispatch(makeFileEmpty());
            clearLocalImages();
        };
    }, [id]);

    useEffect(() => {
        if (poReturnUploads?.length > 0) {
            setBackendImages(poReturnUploads);
        } else {
            setBackendImages([]);
        }
    }, [poReturnUploads]);

    const handleBackendImageDeleteSuccess = (uploadId: string | number) => {
        setBackendImages(prev => prev.filter(img => img.upload_id !== uploadId));
    };
    const fetchItems = async () => {
        let res = await dispatch(fetchPOReturnItemsById(id));
        if (fetchPOReturnItemsById.fulfilled.match(res)) {
            mergePoItemsToItems(res.payload.data, false);
        }
    }
    //! Fetch PO Return Items
    useEffect(() => {
        if (id && poReturnData?.po_return_id) {
            fetchItems();
        }

        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
        };
    }, [id, dispatch]);

    //! Get Allow UOM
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
    };

    //! Merge PO Items to Items
    const mergePoItemsToItems = async (newItemsFromPO: any[], addTime: boolean) => {
        const prevItems = [...items];
        const existingPoReturnItemIds = new Set(prevItems.map(item => item.po_return_item_id));
        const itemsToProcess = newItemsFromPO.filter(item =>
            !existingPoReturnItemIds.has(item.po_return_item_id)
        );

        if (itemsToProcess.length === 0) {
            return;
        }

        const transformedNewItems = await Promise.all(
            itemsToProcess.map(async (item: any) => {
                let allowUoms = item.allowUoms || [];
                if (!allowUoms.length && item.po_return_id == id) {
                    allowUoms = await getAllowUOM(item.variant_id);
                }

                const return_qty = addTime ? 0 : Number(item.return_qty ?? 0);
                const received_qty = Number(item.received_qty ?? 0);
                const already_returned_qty = Number(item.already_returned_qty ?? 0);

                const remaining_qty = received_qty - already_returned_qty;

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

                return {
                    ...item,
                    __uid: item.__uid || `${item.grn_item_id ?? 0}_${item.variant_id}_${item.po_return_item_id ?? 'initial'}`,
                    allowUoms: allowUoms || [],
                    received_qty: received_qty,
                    received_quantity: received_qty,
                    remaining_qty: remaining_qty,
                    quantity: quantity,
                    converted_qty: 0,
                    unit_price: unit_price,
                    charges: charges,
                    nlc_price: nlc_price,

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
        calculateGST(data, isSameState);
    };

    //! Check if all items have zero return quantity
    const allItemsHaveZeroReturnQty = items.length > 0 && items.every(
        item => Number(item.quantity || 0) === 0
    );

    //! Check if all items have zero price with no zero quantity
    const ItemsHaveZeroPriceWithNoZeroQuantity = items.length > 0 && items.every(
        item => Number(item.unit_price || 0) === 0 && Number(item.quantity || 0) !== 0 && item.reason_id != null
    );

    //! Handle Add Item PopUp
    const handleAddItemPopUp = () => {
        setItemPopUpFlag(true);
    };

    const handleApprove = async () => {
        if (!id) return;
        dispatch(setGlobalLoading(true));
        const res = await dispatch(approvePOReturnAction(id));
        dispatch(setGlobalLoading(false));
        if (approvePOReturnAction.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: 'PO Return Approved' });
            if (router.canGoBack()) {
                router.back();
            } else {
                router.replace(ROUTES.MAIN.PURCHASE_RETURN as any);
            }
        }
    };
    const handleDownload = useCallback(() => {
        if (!id) return;
        downloadReceipt({
            type: receipt_const[6].type, // PR type
            id: id,
            includeImage,
            itemKey: 'po_return_items',
            productIdKey: 'product_id',
            productNameKey: 'product_variant_name',
            translationKeys: t
        });
    }, [downloadReceipt, includeImage, id, t]);

    const gridColumns: GridField[] = [
        {
            field: "image",
            header: t.product_image,
            isImage: true,
            body: (item: any) => {
                const images = [...(item.variant_image || []), ...(item.product_image || [])];
                return <DataTableImage images={images} onPress={() => handleImageClick(images)}
                />;
            },
        },
        {
            field: "product_name",
            header: t.product_name,
            required: true,
            isTitle: true,
            body: (row: any) => (
                <View>
                    <Text style={{ fontWeight: '700' }}>{row.product_variant_name}</Text>
                    <Text variant="caption" style={{ color: '#64748B' }}>({row.hsn_code})</Text>
                </View>
            )
        },
        { field: "grn_number", header: t.grn_number, isSubtitle: true, required: true },
        { field: "uom_code", header: t.uom },
        { field: "received_qty", header: t.grn_qty, body: (rowData) => Utils.QUANTITY_DECIMAL(rowData?.received_qty || 0) + " " + rowData?.grn_uom_code || "" },
        { field: "already_returned_qty", header: t.already_returned_qty, body: (rowData) => Utils.QUANTITY_DECIMAL(rowData?.already_returned_qty || 0) + " " + rowData?.grn_uom_code || "" },
        {
            field: "quantity",
            header: t.return_qty,
            body: (rowData: any) => {
                const rowCodes = getRowSerialCodes(rowData);
                const qtyNum = Number(rowData?.quantity || 0);
                const isIntQty = Number.isFinite(qtyNum) && qtyNum > 0 && Math.abs(qtyNum - Math.round(qtyNum)) < 1e-9;
                const canEditView = Boolean(poReturnData?.config?.edit);
                const showBtn = rowCodes.length > 0 || (canEditView && isIntQty);
                return (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text>{`${Utils.QUANTITY_DECIMAL(rowData?.quantity || 0)} ${rowData?.uom_code}`}</Text>
                        {showBtn && (
                            <TouchableOpacity
                                onPress={() => {
                                    const idx = items.findIndex((x: any) => x.po_return_item_id === rowData?.po_return_item_id);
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
        { field: "unit_price", header: t.price, body: (r) => Utils.RupeesDisplay(r.unit_price || r.price) },
        { field: "nlc_price", header: t.nlc, body: (r) => Utils.RupeesDisplay(r.nlc_price) },
        { field: "reason_name", header: t.reason },
        { field: "charges", header: t.charges, body: (rowData) => Utils.RupeesDisplay(rowData?.charges) },
        { field: "sub_total", header: t.sub_total, body: (rowData) => Utils.RupeesDisplay(rowData?.sub_total) },
        {
            field: "discount_amt", header: t.total_discount, body: (rowData) => {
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
        { field: "taxable_amt", header: t.taxable_amt, body: (rowData) => Utils.RupeesDisplay(rowData?.taxable_amt || 0) },
        { field: "total_price", header: t.item_total, body: (rowData) => Utils.RupeesDisplay(rowData?.total_price) },
    ];

    //! Add GST Columns
    if (isSameState) {
        gridColumns.splice(13, 0, {
            field: "sgst", header: t.sgst, body: (rowData) => {
                if (!rowData?.sgst_amt || rowData?.sgst_amt === "0.00") { return "-"; } return `${Utils.RupeesDisplay(rowData?.sgst_amt)} (${Number(rowData?.sgst_rate).toFixed(2)}%)`;
            }
        });
        gridColumns.splice(14, 0, { field: "cgst", header: t.cgst, body: (rowData) => { if (!rowData?.cgst_amt || rowData?.cgst_amt === "0.00") { return "-"; } return `${Utils.RupeesDisplay(rowData?.cgst_amt)} (${Number(rowData?.cgst_rate).toFixed(2)}%)`; } });
    } else {
        gridColumns.splice(13, 0, {
            field: "igst", header: t.igst, body: (rowData) => {
                if (!rowData?.igst_amt || rowData?.igst_amt === "0.00") { return "-"; } return `${Utils.RupeesDisplay(rowData?.igst_amt)} (${Number(rowData?.igst_rate).toFixed(2)}%)`;
            }
        });
    }

    //! Handle Item Change
    const handleItemChange = (index: number, rowData: any, field: string, value: any) => {
        if (field === 'uom_id' && value == null) return;
        if (index === -1) return;

        const updatedItems = [...items];
        const currentItem = { ...updatedItems[index] };

        // Validation configuration (Only for editable fields as per summary)
        const validationRules: any = {
            quantity: (val: any) => val !== null && val !== '' && !isNaN(val),
            unit_price: (val: any) => val !== null && val !== '' && !isNaN(val),
            reason_id: (val: any) => val !== null && val !== ''
        };

        // Handle validation
        const validationRule: any = validationRules[field];
        if (validationRule) {
            const isValid: boolean = validationRule(value);
            const errorKey = `${rowData?.grn_item_id}_${rowData?.variant_id}_${field}`;

            setFieldValidationErrors(prev => {
                const errors: any = { ...prev };
                if (!isValid) errors[errorKey] = true;
                else delete errors[errorKey];
                return errors;
            });

            setHasValidationError((prev: any) => {
                const errors = { ...prev };
                if (!isValid) errors[errorKey] = true;
                else delete errors[errorKey];
                return Object.keys(errors).length > 0;
            });

            if (!isValid) return;
        }

        let processedValue = value;

        if (field === 'discount_type') {
            processedValue = value;
        } else if (field === 'discount_value' || field === 'quantity' || field === 'unit_price') {
            processedValue = Number(value);
        } else {
            processedValue = value;
        }

        // Update item
        const updatedItem = {
            ...currentItem,
            [field]: processedValue,
            ...(field === 'uom_id' && { quantity: 0, converted_qty: 0 })
        };

        updatedItems[index] = updatedItem;


        calculateGST(updatedItems, isSameState);
    };

    //! Remove Errors For Item
    const removeErrorsForItem = (po_id: any, variant_id: any, idx: number) => {
        setFieldValidationErrors(prevErrors => {
            const newErrors: any = { ...prevErrors };
            Object.keys(newErrors).forEach(key => {
                // Handle both PO items and direct items
                const poKey = po_id || 'direct';
                if (key.startsWith(`${poKey}_${variant_id}_`) && key.endsWith(`_${idx}`)) {
                    delete newErrors[key];
                }
            });
            return newErrors;
        });

        setHasValidationError(prev => {
            const poKey = po_id || 'direct';
            const remainingErrors = Object.keys(fieldValidationErrors).filter(key =>
                !(key.startsWith(`${poKey}_${variant_id}_`) && key.endsWith(`_${idx}`))
            );
            return remainingErrors.length > 0;
        });
    };

    //! Handle Item Delete
    const handleItemDelete = async (rowData: any, index: number) => {
        let updatedItems: any[] = [...items];
        if (!rowData?.po_return_item_id) {
            updatedItems.splice(index, 1);
            calculateGST(updatedItems, isSameState);
            removeErrorsForItem(rowData?.po_return_item_id || 'direct', rowData?.variant_id, index);
        } else {
            const result: any = await dispatch(deletePOReturnItemAction(rowData?.po_return_item_id));
            if (deletePOReturnItemAction.fulfilled.match(result)) {
                updatedItems = updatedItems.filter(item => item.po_return_item_id !== rowData?.po_return_item_id)
                let summary: any = calculateGST(updatedItems, isSameState);
                const summaryPayload = prepareSummaryPayload(summary);
                await dispatch(updatePOReturnSummaryAction({ id: id!, data: summaryPayload }));
                Toast.show({ type: "success", text1: "Deleted", text2: "PO Return Item Deleted Successfully", });
                removeErrorsForItem(rowData?.po_return_item_id || 'direct', rowData?.variant_id, index);
            } else {
                Toast.show({ type: "error", text1: "Error", text2: result.payload, });
            }
        }
    };

    //! Calculate GST
    const calculateGST = useCallback((data: any[], isSameState: boolean) => {
        if (!data || !Array.isArray(data) || data.length === 0) {
            const emptySummary = {
                total: 0,
                cgst: 0,
                sgst: 0,
                igst: 0,
                netTotal: 0,
                total_taxable_amt: 0,
                total_discount_amt: 0,
                discountedAmount: 0,
            };
            setItems([]);
            setSummary(emptySummary);
            return emptySummary;
        }

        const { updatedItems, summary: newSummary } = calculateSummary(data, isSameState);
        setItems(updatedItems);
        setSummary(newSummary);
        return newSummary;
    }, [isSameState, calculateSummary]);

    const approveValidation = useMemo(() => {
        const hasStockErrors = items.some(item => item.errors?.quantity);
        return hasValidationError || items.length === 0 || hasStockErrors;
    }, [hasValidationError, items]);

    const submitValidation = useMemo(() => {
        const missingReasons = items.some(item => Number(item.quantity || 0) > 0 && !item.reason_id);
        return approveValidation || allItemsHaveZeroReturnQty || ItemsHaveZeroPriceWithNoZeroQuantity || missingReasons;
    }, [approveValidation, allItemsHaveZeroReturnQty, ItemsHaveZeroPriceWithNoZeroQuantity, items]);

    //! Handle PO Return Submit
    const handlePOReturnSubmit = async (flag: boolean = true) => {
        if (items.length === 0) {
            Toast.show({ type: 'error', text1: 'No items to submit.' });
            return;
        }

        if (hasValidationError) {
            Toast.show({ type: 'error', text1: 'Please fix validation errors before submitting.' });
            return;
        }

        const hasStockErrors = items.some(item => item.errors?.quantity);
        if (hasStockErrors) {
            Toast.show({ type: 'error', text1: 'Insufficient stock for one or more items.' });
            return;
        }

        if (allItemsHaveZeroReturnQty) {
            Toast.show({ type: 'error', text1: 'Please add return quantities to items.' });
            return;
        }

        if (ItemsHaveZeroPriceWithNoZeroQuantity) {
            Toast.show({ type: 'error', text1: 'Items with return quantity must have a price.' });
            return;
        }

        const itemsWithQty = items.filter(item => Number(item.quantity || 0) > 0);

        // Validate reason_id for all items with quantity
        const missingReasons = itemsWithQty.filter(item => !item.reason_id);
        if (missingReasons.length > 0) {
            const itemNames = missingReasons.slice(0, 2).map(item => item.product_variant_name || 'Unknown').join(', ');
            const extraCount = missingReasons.length > 2 ? ` and ${missingReasons.length - 2} more` : '';
            Toast.show({
                type: 'error',
                text1: `Return reason required for: ${itemNames}${extraCount}`,
            });
            return;
        }

        if (flag) dispatch(setGlobalLoading(true));

        try {
            const poReturnItems = prepareItemPayload(itemsWithQty);
            const summaryPayload = prepareSummaryPayload(summary);

            const itemRes = await dispatch(updatePOReturnItemsAction({ id: id!, data: { items: poReturnItems } }));

            if (updatePOReturnItemsAction.fulfilled.match(itemRes)) {
                await dispatch(updatePOReturnSummaryAction({ id: id!, data: summaryPayload }));
                await handleImageUpload(id);

                if (flag) {
                    Toast.show({ type: 'success', text1: 'PO Items Saved Successfully' });
                    router.push({ pathname: ROUTES.MAIN.PURCHASE_RETURN as any });
                }
            } else {
                throw new Error(itemRes.payload as string || 'Failed to submit PO Return items');
            }
        } catch (error: any) {
            console.warn('PO Return submission error:', error);
            Toast.show({
                type: 'error',
                text1: error.message || 'An unexpected error occurred',
            });
        } finally {
            if (flag) dispatch(setGlobalLoading(false));
        }
    };

    //! Handle Save and Approve
    const handleSaveAndApprove = async () => {
        dispatch(setGlobalLoading(true));
        try {
            if (mode !== "view") {
                await handlePOReturnSubmit(false);
            }

            let res = await dispatch(approvePOReturnAction(id!));

            if (approvePOReturnAction.fulfilled.match(res)) {
                Toast.show({ type: "success", text1: "PO Return Approved Successfully" });
                if (router.canGoBack()) {
                    router.back();
                } else {
                    router.replace(ROUTES.MAIN.PURCHASE_RETURN as any);
                }
            } else {
                throw new Error(res.payload as string || 'Approve failed');
            }
        } catch (error: any) {
            console.warn('Save and approve error:', error);
            Toast.show({ type: "error", text1: error.message || "Error in Save and Approve PO Return" });
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }

    //! Handle PO Items From Popup
    const handlePOItemsFromPopup = (newItems: any) => {
        const prevItems = [...items];

        const existingUids = new Set(prevItems.map(item => item.__uid));
        const newItemsToAdd = newItems.filter((item: any) => !existingUids.has(item.__uid));

        if (newItemsToAdd.length === 0) {
            Toast.show({
                type: 'error',
                text1: 'Warning',
                text2: 'Selected items already exist in PO Return',
            });
            return;
        }

        const data = [...prevItems, ...newItemsToAdd];
        calculateGST(data, isSameState);
    };

    //! Handle PO Return Approve
    const handlePOReturnApprove = async () => {
        dispatch(setGlobalLoading(true));
        try {
            let res = await dispatch(approvePOReturnAction(id!));
            if (approvePOReturnAction.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'PO Return Approved Successfully' });
                if (router.canGoBack()) {
                    router.back();
                } else {
                    router.replace(ROUTES.MAIN.PURCHASE_RETURN as any);
                }
            } else {
                throw new Error(res.payload as string);
            }
        } catch (error: any) {
            console.warn('Approval error:', error);
            Toast.show({ type: 'error', text1: error.message || 'An unexpected error occurred' });
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    //! Handle Get Converted Quantity
    const handleGetConvertedQTY = async ({ data, uomID, physicalQty, rowIndex }: any) => {
        const variantId = data?.variant_id;
        const uom_id = uomID ?? data?.uom_id;
        const phy_qty = physicalQty ?? data?.quantity;

        if (!uom_id || !phy_qty || !variantId || phy_qty <= 0) {
            return;
        }

        const payload = {
            quantity: phy_qty,
            variant_id: variantId
        };

        const res = await dispatch(GetConvertedQuantity({ id: uom_id, data: payload }));
        if (GetConvertedQuantity.fulfilled.match(res)) {
            const convertedQTY = res.payload?.data?.quantity;

            if (convertedQTY === undefined) return;

            setItems(prevItems => {
                const updatedItems = [...prevItems];
                const currentItem = updatedItems[rowIndex];

                if (!currentItem) return prevItems;

                currentItem.converted_qty = convertedQTY;

                if (!currentItem.errors) {
                    currentItem.errors = {};
                }

                if (convertedQTY > (currentItem.base_received_qty - currentItem.already_returned_qty)) {
                    currentItem.errors.quantity = `Insufficient stock: Re-check store quantity`;
                } else {
                    delete currentItem.errors.quantity;
                }

                return updatedItems;
            });
        }
    };

    //! Debounce Get Converted Quantity
    const debounceGetConvertedQTY = useCallback((args: any) => {
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }

        debounceTimerRef.current = setTimeout(() => {
            handleGetConvertedQTY(args);
        }, 100);
    }, []);


    const HeaderComponent = (
        <View style={styles.formContent}>
            <Surface style={localStyles.headerCard} elevation={1}>
                <View style={styles.infoCardHeader}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.infoCardTitle}>{poReturnData?.vendor_name}</Text>
                        <Text style={styles.infoCardSubtitle}>{poReturnData?.po_return_number}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        {isEdit && items.length === 0 && (
                            <TouchableOpacity onPress={() => setEditHeaderVisible(true)} style={{ padding: 4 }}>
                                <MaterialCommunityIcons name="pencil" size={20} color={theme.colors.primary} />
                            </TouchableOpacity>
                        )}
                        <Text style={[styles.badge, styles[`badge-${poReturnData?.config?.severity}` as keyof typeof styles] as any]}>
                            {poReturnData?.status}
                        </Text>
                    </View>
                </View>

                <TouchableOpacity
                    style={styles.addressToggle}
                    onPress={() => setAddressExpanded(!addressExpanded)}
                >
                    <Text style={styles.addressToggleText}>
                        {addressExpanded ? (t.hide_details || c.hide_details || 'Hide Details') : (t.show_addresses_and_summary || c.show_addresses_and_summary || 'Show Addresses & Summary')}
                    </Text>
                    <MaterialCommunityIcons
                        name={addressExpanded ? 'chevron-up' : 'chevron-down'}
                        size={20}
                        color={theme.colors.primary}
                    />
                </TouchableOpacity>

                {(hasPermission(permissionModule.PURCHASE_RETURN, permissionActions.PRINT) || false) && poReturnData?.config?.download_button && (
                    <View style={styles.receiptActions}>
                        <TouchableOpacity onPress={() => setIncludeImage(!includeImage)} style={styles.checkboxRow}>
                            <Checkbox status={includeImage ? 'checked' : 'unchecked'} color={selectedTheme.primary} />
                            <Text style={styles.checkboxLabel}>{t.include_image}</Text>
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
                {addressExpanded && (
                    <View style={{ marginTop: 12 }}>
                        <View style={styles.gridRow}>
                            {/* Vendor Details */}
                            <View style={styles.gridCol}>
                                <Text style={styles.addressLabel}>{t.from_to}</Text>
                                <Text style={styles.addressText}>{poReturnData?.vendor_name || "N/A"}</Text>
                                <Text style={styles.addressText}>
                                    {[
                                        poReturnData?.vendor_street,
                                        poReturnData?.vendor_street_line2,
                                        poReturnData?.vendor_city,
                                        poReturnData?.vendor_state ? `${poReturnData.vendor_state}-${poReturnData.vendor_pincode || ""}` : poReturnData?.vendor_pincode
                                    ].filter(Boolean).join(", ") || "N/A"}
                                </Text>
                                <Text style={styles.addressText}>{t.phone}: {poReturnData?.vendor_phone || "N/A"}</Text>
                                <Text style={styles.addressText}>{t.gstin}: {poReturnData?.vendor_gstin || "N/A"}</Text>
                            </View>
                            <Divider style={{ marginBottom: 12 }} />

                            {/* Bill To */}
                            <View style={styles.gridCol}>
                                <Text style={styles.addressLabel}>{t.bill_to}</Text>
                                <Text style={styles.addressText}>{poReturnData?.store_name || "N/A"}</Text>
                                <Text style={styles.addressText}>
                                    {[
                                        poReturnData?.store_street,
                                        poReturnData?.store_street_line2,
                                        poReturnData?.store_city,
                                        poReturnData?.store_state ? `${poReturnData.store_state}-${poReturnData.store_pincode || ""}` : poReturnData?.store_pincode
                                    ].filter(Boolean).join(", ") || "N/A"}
                                </Text>
                                <Text style={styles.addressText}>{t.phone}: {poReturnData?.store_phone || "N/A"}</Text>
                                <Text style={styles.addressText}>{t.gstin}: {poReturnData?.store_gstin || "N/A"}</Text>
                            </View>
                        </View>
                        <Divider style={{ marginBottom: 12 }} />

                        <View style={styles.gridRow}>
                            {/* Ship To */}
                            <View style={styles.gridCol}>
                                <Text style={styles.addressLabel}>{t.ship_to}</Text>
                                <Text style={styles.addressText}>{poReturnData?.store_name || "N/A"}</Text>
                                <Text style={styles.addressText}>
                                    {[
                                        poReturnData?.store_street,
                                        poReturnData?.store_street_line2,
                                        poReturnData?.store_city,
                                        poReturnData?.store_state ? `${poReturnData.store_state}-${poReturnData.store_pincode || ""}` : poReturnData?.store_pincode
                                    ].filter(Boolean).join(", ") || "N/A"}
                                </Text>
                                <Text style={styles.addressText}>{t.phone}: {poReturnData?.store_phone || "N/A"}</Text>
                                <Text style={styles.addressText}>{t.gstin}: {poReturnData?.store_gstin || "N/A"}</Text>
                            </View>

                            {/* Created Info */}
                            <View style={styles.gridCol}>
                                <Text style={styles.addressLabel}>{t.created_by}:</Text>
                                <Text style={styles.addressText}>{poReturnData?.created_name || "-"}</Text>
                                <Text style={styles.addressLabel}>{c.financial_year || "Financial Year"}:</Text>
                                <Text style={styles.addressText}>{poReturnData?.fy_name || "-"}</Text>
                                <Text style={styles.addressLabel}>{t.remarks}:</Text>
                                <Text style={styles.addressText}> {poReturnData?.remarks || "-"}</Text>
                                <Text style={styles.addressLabel}>{t.return_date}:</Text>
                                <Text style={styles.addressText}>{Utils.DateFormate(poReturnData?.po_return_date, "DD/MM/YYYY") || "-"}</Text>
                            </View>
                        </View>
                    </View>)}
            </Surface >
        </View>
    );

    const FooterComponent = useMemo(() => (
        <View style={styles.formContent}>
            <Surface style={localStyles.summaryCard} elevation={2}>
                <Text style={localStyles.summaryTitle}>{t.po_summary}</Text>
                <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>{t.taxable_amt}</Text>
                    <Text style={styles.summaryValue}>{Utils.RupeesDisplay(summary.total_taxable_amt)}</Text>
                </View>
                <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>{isSameState ? t.cgst : t.igst}</Text>
                    <Text style={styles.summaryValue}>{isSameState ? Utils.RupeesDisplay(summary.cgst) : Utils.RupeesDisplay(summary.igst)}</Text>
                </View>
                {isSameState && (
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>{t.sgst}</Text>
                        <Text style={styles.summaryValue}>{Utils.RupeesDisplay(summary.sgst)}</Text>
                    </View>
                )}
                <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>{t.total_discount || 'Discount'}</Text>
                    <Text style={styles.summaryValue}>{Utils.RupeesDisplay(summary.total_discount_amt)}</Text>
                </View>
                <Divider style={{ marginVertical: 8 }} />
                <View style={styles.summaryRow}>
                    <Text style={styles.totalLabel}>{t.grand_total}</Text>
                    <Text style={styles.totalValue}>{Utils.RupeesDisplay(summary.netTotal)}</Text>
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
                    title={c.attachments || ''}
                    disabled={!isEdit}
                />
            </Surface>
        </View>
    ), [summary, isSameState, backendImages, localImages, isEdit, t, submitValidation, c]);

    return (
        <PermissionGuard resource={permissionModule.PURCHASE_RETURN} action={isEdit ? permissionActions.EDIT : permissionActions.VIEW}>
            <PageContainer
                title={poReturnData?.po_return_number || t.purchase_return}
                rightAction={
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        {poReturnData?.config?.activity && (
                            <TouchableOpacity onPress={() => setActivityVisible(true)}>
                                <MaterialCommunityIcons name="clock-outline" size={24} color={theme.colors.onSurface} />
                            </TouchableOpacity>
                        )}
                        {isView && poReturnData?.config?.edit && hasPermission(permissionModule.PURCHASE_RETURN, permissionActions.EDIT) && (
                            <TouchableOpacity onPress={() => setMode('edit')}>
                                <MaterialCommunityIcons name="pencil-outline" size={24} color={theme.colors.primary} />
                            </TouchableOpacity>
                        )}
                        {isEdit && (
                            <TouchableOpacity
                                onPress={() => handlePOReturnSubmit()}
                                style={{
                                    backgroundColor: selectedTheme.primary,
                                    paddingVertical: 8,
                                    paddingHorizontal: 14,
                                    borderRadius: 8,
                                    minHeight: 40,
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                }}
                            >
                                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>{c.save}</Text>
                            </TouchableOpacity>
                        )}
                        {isView && poReturnData?.config?.approve && hasPermission(permissionModule.PURCHASE_RETURN, permissionActions.APPROVE) && (
                            <TouchableOpacity
                                onPress={handlePOReturnApprove}
                                disabled={approveValidation}
                                style={{
                                    backgroundColor: approveValidation ? theme.colors.surfaceDisabled : selectedTheme.primary,
                                    paddingVertical: 8,
                                    paddingHorizontal: 14,
                                    borderRadius: 8,
                                    minHeight: 40,
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                }}
                            >
                                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>
                                    {t.approve || c.approve || 'Approve'}
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>
                }
            >
                <CommonDataTable
                    gridName={!isView ? GRID_NAMES.PO_RETURN_ITEM_DETAILS_EDIT : GRID_NAMES.PO_RETURN_ITEM_DETAILS_VIEW}
                    data={items}
                    totalRecords={items.length}
                    loading={loading || itemsLoading}
                    gridColumns={isEdit ? itemCardColumns : gridColumns}
                    renderCard={!isView ? (item, index, config) => (
                        <POReturnItemCard
                            item={item}
                            mode={mode as any}
                            onItemChange={(rowData: any, field: string, val: any) => handleItemChange(index, rowData, field, val)}
                            onStockCheck={(data, uomID, phyQty) => debounceGetConvertedQTY({ data, uomID, physicalQty: phyQty, rowIndex: index })}
                            reasons={damageReasons}
                            isSameState={isSameState}
                            config={config}
                            onDelete={(item) => handleItemDelete(item, index)}
                            serialCount={getRowSerialCodes(item).length}
                            canEditSerial={true}
                            onOpenSerialModal={() => setSerialModal({ visible: true, rowIndex: index })}
                        />
                    ) : undefined}
                    ListHeaderComponent={HeaderComponent}
                    ListFooterComponent={FooterComponent}
                    showNewButton={true}
                    newButtonLabel={c.add}
                    onNewPress={isEdit ? () => { setItemPopUpFlag(true) } : undefined}
                    isSelectable={false}
                    refreshing={loading}
                    onRefresh={() => id && (dispatch(fetchPOReturnById(id)), fetchItems())}
                />

                <PurchaseOrderReturnActivityModal
                    visible={activityVisible}
                    onClose={() => setActivityVisible(false)}
                    poReturnId={id || ''}
                />
                <ImagePreviewModal
                    visible={imagePreview.visible}
                    images={imagePreview.images}
                    currentIndex={imagePreview.index}
                    onClose={closeImagePreview}
                />

                <AddPOReturnModal
                    visible={itemPopUpFlag}
                    title={t.add_po_return_items}
                    onClose={() => setItemPopUpFlag(false)}
                    onSubmit={handlePOItemsFromPopup}
                    vendor_id={poReturnData?.vendor_id}
                    store_id={poReturnData?.store_id}
                    po_id={poReturnData?.po_id}
                />

                <EditPurchaseReturnModal
                    visible={editHeaderVisible}
                    onHide={() => setEditHeaderVisible(false)}
                    porData={poReturnData}
                />

                {(() => {
                    const activeRow = serialModal.rowIndex !== null ? items[serialModal.rowIndex] : null;
                    const isApiMode = !isEdit && Boolean(activeRow?.po_return_item_id);
                    const canEditModal = isEdit || Boolean(poReturnData?.config?.edit);
                    return (
                        <ReturnSerialCodeModal
                            visible={serialModal.visible && Boolean(activeRow)}
                            onHide={() => setSerialModal({ visible: false, rowIndex: null })}
                            type="po_return"
                            productName={activeRow?.product_variant_name || ''}
                            qty={Number(activeRow?.quantity || 0)}
                            grnItemId={activeRow?.grn_item_id || null}
                            returnItemId={activeRow?.po_return_item_id || null}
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

export default PurchaseReturnFormScreen;
