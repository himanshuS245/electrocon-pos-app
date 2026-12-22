import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, TouchableOpacity, ActivityIndicator, StyleSheet } from "react-native";
import { useDispatch, useSelector } from "react-redux";
import { router, useLocalSearchParams } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { Surface, Divider } from "react-native-paper";

import { AppText as Text } from "@components/AppText";
import PageContainer from "@components/PageContainer";
import CommonDataTable from "@components/CommonDataTable";
import {
    AppDispatch,
    currentScreenLangData,
    GetConvertedQuantity,
    getVariantAllowUOM,
    setGlobalLoading,
    userTheme
} from "@/src/store";
import { theme } from "@theme";
import { inventoryStyles as styles } from "@styles/inventory-styles";
import { Utils } from "@services";
import { GRID_NAMES } from "@/src/constants/common-constants";
import ROUTES from "@/src/constants/route-constants";
import usePermission from "@/src/hooks/use-permission";
import { permissionActions, permissionModule } from "@constants/permission-constants";
import useAllowNegativeStock from "@/src/hooks/useAllowNegativeStock";

import {
    deleteTransferItem,
    getSingleTransfer,
    getTransferItemPagi,
    saveTransferItem,
    single_transfer,
    transfer_item_list,
    transferFinalize
} from "./transferSlice";

import TransferItemCard from "./components/TransferItemCard";
import TransferActivityModal from "./components/TransferActivityModal";
import EditTransferModal from "./components/EditTransferModal";
import AddSoItemModal from "../salesOrder/components/AddSoItemModal";
import TransferTransaction from "./recieveTransfer/TransferTransaction";

const TransferFormScreen = () => {
    const searchParams = useLocalSearchParams<{ id: string; mode: "view" | "edit" }>();
    const mode = searchParams.mode;
    const id = searchParams.id;
    const dispatch = useDispatch<AppDispatch>();
    const { hasPermission } = usePermission();
    const debounceTimerRef = useRef<any>(null);

    const allowNegativeStock = useAllowNegativeStock();
    const allowNegativeStockRef = useRef(allowNegativeStock);

    useEffect(() => {
        allowNegativeStockRef.current = allowNegativeStock;
    }, [allowNegativeStock]);

    const t = useSelector(currentScreenLangData("transfer")) as any;
    const c = useSelector(currentScreenLangData("common")) as any;
    const singeTransfer = useSelector(single_transfer);
    const transferItems = useSelector(transfer_item_list);
    const selectedTheme = useSelector(userTheme);

    const [items, setItems] = useState<any[]>([]);
    const [isEdit, setIsEdit] = useState(mode === "edit");
    const [itemPopUpFlag, setItemPopUpFlag] = useState<boolean>(false);
    const [activityFlag, setActivityFlag] = useState<boolean>(false);
    const [editHeaderVisible, setEditHeaderVisible] = useState<boolean>(false);
    const [submitLoading, setSubmitLoading] = useState<boolean>(false);
    const [finalizeLoading, setFinalizeLoading] = useState<boolean>(false);
    const [addressExpanded, setAddressExpanded] = useState<boolean>(false);

    const [pagination] = useState({
        pageSize: 100,
        pageIndex: 1,
        sortColumn: "",
        orderBy: "desc",
        searchValue: ""
    });

    const gridColumns = useMemo(() => [
        { field: "product_variant_name", header: t.product_name, required: true },
        { field: "store_quantity", header: t.store_qty },
        { field: "uom_code", header: c.uom },
        { field: "purchase_price", header: t.price },
        { field: "quantity", header: t.quantity, required: true },
    ], [t, c]);

    const hasErrors = useMemo(() =>
        items.some(item => item.errors && Object.keys(item.errors).length > 0) || items.some(item => Number(item.quantity) === 0),
        [items]
    );

    const submitValidation = useMemo(() =>
        hasErrors || items.length === 0,
        [hasErrors, items.length]
    );

    const loadData = useCallback(async () => {
        if (!id) return;
        dispatch(setGlobalLoading(true));
        try {
            await dispatch(getTransferItemPagi({ ...pagination, transfer_id: id as string }));
            await dispatch(getSingleTransfer(id as string));
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [id, dispatch, pagination]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const getAllowUOM = useCallback(async (variant_id: number) => {
        const res = await dispatch(getVariantAllowUOM(variant_id));
        if (getVariantAllowUOM.fulfilled.match(res)) {
            return res?.payload?.data?.map((uom: any) => ({
                uom_id: uom?.uom_id,
                uom_code: uom?.uom_code,
                uom_name: uom?.uom_name,
                is_decimal_allow: uom?.is_decimal_allow
            })) || [];
        }
        return [];
    }, [dispatch]);

    useEffect(() => {
        if (!Array.isArray(transferItems) || transferItems.length === 0) {
            setItems([]);
            return;
        }

        let cancelled = false;

        (async () => {
            const updated = await Promise.all(
                transferItems.map(async (item) => {
                    let allowUoms = item?.allowUoms || [];
                    if (allowUoms?.length === 0) {
                        allowUoms = await getAllowUOM(item.variant_id);
                    }
                    return { ...item, allowUoms, errors: {} };
                })
            );

            if (!cancelled) setItems(updated);
        })();

        return () => { cancelled = true; };
    }, [transferItems, getAllowUOM]);

    const handleGetConvertedQTY = useCallback(async ({ data, uomID, physicalQty, rowIndex }: any) => {
        const variantId = data?.variant_id;
        const uom_id = uomID || data?.uom_id;
        const phy_qty = physicalQty ?? data?.quantity;

        if (uom_id === null || phy_qty === null || variantId === null) return;

        const res = await dispatch(GetConvertedQuantity({
            id: uom_id,
            data: { quantity: phy_qty, variant_id: variantId }
        }) as any);

        if (GetConvertedQuantity.fulfilled.match(res)) {
            const convertedQTY = res.payload?.data?.quantity;
            if (convertedQTY !== undefined) {
                setItems(prevItems => {
                    const updatedItems = [...prevItems];
                    const currentItem = { ...updatedItems[rowIndex] };
                    currentItem.converted_qty = convertedQTY;

                    const newErrors = { ...currentItem.errors };
                    if (!allowNegativeStockRef.current && convertedQTY > currentItem.store_quantity) {
                        newErrors.quantity = 'Insufficient stock: Re-check store quantity';
                    } else if (currentItem.quantity > 0) {
                        delete newErrors.quantity;
                    }
                    currentItem.errors = newErrors;

                    updatedItems[rowIndex] = currentItem;
                    return updatedItems;
                });
            }
        }
    }, [dispatch]);

    useEffect(() => {
        if (allowNegativeStock && items?.length > 0) {
            setItems(prevItems => {
                let changed = false;
                const updated = prevItems.map(item => {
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

    const debounceGetConvertedQTY = useCallback((args: any) => {
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }
        debounceTimerRef.current = setTimeout(() => handleGetConvertedQTY(args), 100);
    }, [handleGetConvertedQTY]);

    const setDataInItems = useCallback((dataArray: any[]) => {
        const dataList = Array.isArray(dataArray) ? dataArray : [dataArray];
        const updatedItems = [...items];

        for (const data of dataList) {
            if (updatedItems.some(item => item.store_stock_id === data.store_stock_id)) {
                Toast.show({ type: 'error', text1: 'Item already exists' });
                continue;
            }

            updatedItems.push({
                variant_id: data.variant_id,
                product_variant_name: data.product_variant_name,
                hsn_code: data.hsn_code,
                vendor_id: data.vendor_id,
                vendor_name: data.vendor_name,
                price_id: data.price_id || null,
                purchase_price: parseFloat(data.purchase_price || 0.00),
                quantity: parseFloat(data.quantity || 0),
                store_quantity: parseFloat(data.store_stock_quantity || 0.00),
                store_stock_id: data.store_stock_id,
                total: parseFloat(data.purchase_price || 0.00) * (data.quantity || 0),
                allowUoms: data.allowUoms || [],
                uom_id: data.uom_id,
                uom_code: data.uom_code,
                base_uom_code: data.base_uom_code,
                base_uom_id: data.base_uom_id,
                converted_qty: 0.00,
                errors: {},
            });
        }

        setItems(updatedItems);

        dataList.forEach((_, index) => {
            const rowIndex = updatedItems.length - dataList.length + index;
            handleGetConvertedQTY({ data: updatedItems[rowIndex], rowIndex });
        });
    }, [items, handleGetConvertedQTY]);

    const handleValueChange = useCallback((rowData: any, field: any, value: any) => {
        setItems(prevItems => prevItems.map(item => {
            if (item.store_stock_id !== rowData.store_stock_id) return item;

            const updatedItem = {
                ...item,
                [field]: value,
                errors: { ...item.errors },
            };

            if (field === 'quantity') {
                const qty = Number(value);
                updatedItem.total = qty * updatedItem.purchase_price;
                if (qty <= 0) {
                    updatedItem.errors.quantity = 'Quantity must be greater than zero';
                } else if (updatedItem.errors.quantity === 'Quantity must be greater than zero') {
                    delete updatedItem.errors.quantity;
                }
            }

            if (field === 'uom_id') {
                if (value == null) return item;
                updatedItem.uom_id = value;
                updatedItem.quantity = 0;
                updatedItem.converted_qty = 0;
                const selectedUom = item.allowUoms?.find((u: any) => u.uom_id === value);
                if (selectedUom) updatedItem.uom_code = selectedUom.uom_code;
            }

            return updatedItem;
        }));
    }, []);

    const handleDelete = useCallback(async (rowData: any) => {
        if (!rowData?.transfer_item_id) {
            setItems(prev => prev.filter(item =>
                !(item.store_stock_id === rowData.store_stock_id && !item.transfer_item_id)
            ));
            Toast.show({ type: 'success', text1: 'Item Deleted Successfully' });
            return;
        }

        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(deleteTransferItem(rowData.transfer_item_id));
            if (deleteTransferItem.fulfilled.match(res)) {
                setItems(prev => prev.filter(item => item.transfer_item_id !== rowData.transfer_item_id));
                Toast.show({ type: 'success', text1: 'Item Deleted Successfully' });
            } else {
                Toast.show({ type: 'error', text1: String(res.payload) });
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [dispatch]);

    const handleSubmitItems = useCallback(async (flag = true) => {
        if (flag) setSubmitLoading(true);

        const payload = {
            items: items.map(({ variant_id, quantity, store_stock_id, uom_id, converted_qty, purchase_price }) => ({
                variant_id, quantity, store_stock_id, uom_id, converted_qty, purchase_price
            }))
        };

        const res = await dispatch(saveTransferItem({ id, data: payload }));

        if (saveTransferItem.fulfilled.match(res)) {
            if (flag) {
                Toast.show({ type: 'success', text1: "Transfer items Saved Successfully" });
                setSubmitLoading(false);
                setIsEdit(false);
                loadData();
            }
        } else {
            if (flag) setSubmitLoading(false);
            Toast.show({ type: 'error', text1: String(res.payload) });
        }
    }, [items, id, dispatch, loadData]);

    const HandleFinalize = useCallback(async () => {
        if (!id) return;
        setFinalizeLoading(true);

        const res = await dispatch(transferFinalize(id));
        if (transferFinalize.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: "Transfer Finalized Successfully" });
            router.push({ pathname: ROUTES.MAIN.TRANSFER as any });
        } else {
            Toast.show({ type: 'error', text1: String(res.payload) });
        }
        setFinalizeLoading(false);
    }, [id, dispatch]);

    const handleSubmitAndFinalize = useCallback(async () => {
        setFinalizeLoading(true);
        const payload = {
            items: items.map(({ variant_id, quantity, store_stock_id, uom_id, converted_qty, purchase_price }) => ({
                variant_id, quantity, store_stock_id, uom_id, converted_qty, purchase_price
            }))
        };

        const saveRes = await dispatch(saveTransferItem({ id, data: payload }));

        if (saveRes && saveTransferItem.fulfilled.match(saveRes)) {
            const finalizeRes = await dispatch(transferFinalize(id));
            if (finalizeRes && transferFinalize.fulfilled.match(finalizeRes)) {
                Toast.show({ type: 'success', text1: "Transfer Finalized Successfully" });
                router.push({ pathname: ROUTES.MAIN.TRANSFER as any });
            } else {
                Toast.show({ type: 'error', text1: String(finalizeRes?.payload || "Finalize failed") });
            }
        } else {
            Toast.show({ type: 'error', text1: String(saveRes?.payload || "Save failed") });
        }
        setFinalizeLoading(false);
    }, [items, id, dispatch]);

    const config = singeTransfer?.config || {};

    return (
        <PageContainer
            title={singeTransfer?.transfer_no || t.transfer}
            rightAction={
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    {config.activity && (
                        <TouchableOpacity onPress={() => setActivityFlag(true)}>
                            <MaterialCommunityIcons name="clock-outline" size={24} color={theme.colors.onSurface} />
                        </TouchableOpacity>
                    )}
                    {isEdit && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <TouchableOpacity
                                style={[
                                    styles.headerRightBtn,
                                    { backgroundColor: selectedTheme.primary, paddingHorizontal: 10 },
                                    (submitLoading || finalizeLoading || submitValidation) && { opacity: 0.5 }
                                ]}
                                onPress={() => handleSubmitItems()}
                                disabled={submitLoading || finalizeLoading || submitValidation}
                            >
                                {submitLoading ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <Text style={[styles.headerRightBtnText, { color: '#fff' }]}>
                                        {t.submit || 'Submit'}
                                    </Text>
                                )}
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[
                                    styles.headerRightBtn,
                                    { backgroundColor: selectedTheme.primary, paddingHorizontal: 10 },
                                    (submitLoading || finalizeLoading || submitValidation) && { opacity: 0.5 }
                                ]}
                                onPress={handleSubmitAndFinalize}
                                disabled={submitLoading || finalizeLoading || submitValidation}
                            >
                                {finalizeLoading ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <Text style={[styles.headerRightBtnText, { color: '#fff' }]}>
                                        {t.submit_n_finalize || 'Submit & Finalize'}
                                    </Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    )}
                    {!isEdit && config.finalize && items.length > 0 && hasPermission(permissionModule.TRANSFER, permissionActions.APPROVE) && (
                        <TouchableOpacity
                            style={[
                                styles.headerRightBtn,
                                { backgroundColor: selectedTheme.primary, paddingHorizontal: 10 }
                            ]}
                            onPress={HandleFinalize}
                            disabled={finalizeLoading}
                        >
                            {finalizeLoading ? (
                                <ActivityIndicator size="small" color="#fff" />
                            ) : (
                                <Text style={[styles.headerRightBtnText, { color: '#fff' }]}>
                                    {t.finalize || 'Finalize'}
                                </Text>
                            )}
                        </TouchableOpacity>
                    )}
                </View>
            }
        >
            <CommonDataTable
                gridName={isEdit ? GRID_NAMES.TRANSFER_ITEM_DETAILS_EDIT : GRID_NAMES.TRANSFER_ITEM_DETAILS_VIEW}
                data={items}
                totalRecords={items.length}
                loading={false}
                gridColumns={gridColumns}
                renderCard={(item, index, cardConfig) => (
                    <TransferItemCard
                        item={item}
                        mode={isEdit ? 'edit' : 'view'}
                        onItemChange={(it, field, val) => handleValueChange(it, field, val)}
                        onDelete={() => handleDelete(item)}
                        onGetConvertedQty={(it) => debounceGetConvertedQTY({ data: it, rowIndex: index })}
                        errors={item.errors}
                        config={cardConfig}
                    />
                )}
                onNewPress={isEdit ? () => setItemPopUpFlag(true) : undefined}
                newButtonLabel={c.add}
                showNewButton={isEdit}
                isSelectable={false}
                refreshing={false}
                onRefresh={loadData}
                ListHeaderComponent={
                    <Surface style={styles.headerCard} elevation={1}>
                        <View style={styles.infoCardHeader}>
                            <View style={{ flex: 1 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                    <Text style={styles.infoCardTitle}>{singeTransfer?.transfer_no || "N/A"}</Text>
                                    {singeTransfer?.config?.is_editable && items.length === 0 && hasPermission(permissionModule.TRANSFER, permissionActions.EDIT) && (
                                        <TouchableOpacity onPress={() => setEditHeaderVisible(true)}>
                                            <MaterialCommunityIcons name="pencil-outline" size={20} color={theme.colors.primary} />
                                        </TouchableOpacity>
                                    )}
                                </View>
                                <Text style={styles.infoCardSubtitle}>
                                    {Utils.DateFormate(singeTransfer?.created_on, Utils.DEFAULT_DATE_FORMATDDMMYYYY)}
                                </Text>
                            </View>
                            <View>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                                    <Text style={[styles.badge, styles[`badge-${singeTransfer?.config?.severity}` as keyof typeof styles] as any]}>
                                        {singeTransfer?.status}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        <TouchableOpacity
                            style={styles.toggleBtn}
                            onPress={() => setAddressExpanded(!addressExpanded)}
                        >
                            <Text style={styles.toggleText}>
                                {addressExpanded ? 'Hide Details' : 'Show Store Details'}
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
                                        <Text style={styles.addressLabel}>{t.from_store}</Text>
                                        <Text style={[styles.addressText, { fontWeight: '700' }]}>{singeTransfer?.from_store_name || "N/A"}</Text>
                                        <Text style={styles.addressText}>{singeTransfer?.from_store_address || "N/A"}</Text>
                                        <Text style={styles.addressText}>{t.phone}: {singeTransfer?.from_store_phone || "N/A"}</Text>
                                        <Text style={styles.addressText}>{t.gstin}: {singeTransfer?.from_store_gstin || "N/A"}</Text>
                                    </View>
                                </View>
                                <Divider style={{ marginVertical: 12 }} />
                                <View style={styles.gridRow}>
                                    <View style={styles.gridCol}>
                                        <Text style={styles.addressLabel}>{t.to_store}</Text>
                                        <Text style={[styles.addressText, { fontWeight: '700' }]}>{singeTransfer?.to_store_name || "N/A"}</Text>
                                        <Text style={styles.addressText}>{singeTransfer?.to_store_address || "N/A"}</Text>
                                        <Text style={styles.addressText}>{t.phone}: {singeTransfer?.to_store_phone || "N/A"}</Text>
                                        <Text style={styles.addressText}>{t.gstin}: {singeTransfer?.to_store_gstin || "N/A"}</Text>
                                    </View>
                                </View>
                                <Divider style={{ marginVertical: 12 }} />
                                <View style={styles.gridRow}>
                                    <View style={styles.gridCol}>
                                        <Text style={styles.addressLabel}>{t.created_by}</Text>
                                        <Text style={styles.addressText}>{singeTransfer?.created_name || "N/A"}</Text>
                                    </View>
                                </View>
                            </View>
                        )}
                    </Surface>
                }
                ListFooterComponent={
                    singeTransfer?.config?.transaction && (
                        <TransferTransaction transfer_id={id} />
                    )
                }
            />

            <TransferActivityModal
                visible={activityFlag}
                onClose={() => setActivityFlag(false)}
                transfer_id={id as string}
            />

            <AddSoItemModal
                visible={itemPopUpFlag}
                onClose={() => setItemPopUpFlag(false)}
                onSubmit={setDataInItems}
                store_id={singeTransfer?.from_store_id}
                title={t.add_item || 'Add Items'}
                stock_mode={1}
                zeroStock={false}
            />

            <EditTransferModal
                visible={editHeaderVisible}
                isEdit={isEdit}
                onHide={() => setEditHeaderVisible(false)}
                onSuccess={() => {
                    setEditHeaderVisible(false);
                    loadData();
                }}
                editTransferId={id}
            />
        </PageContainer>
    );
};

export default TransferFormScreen;