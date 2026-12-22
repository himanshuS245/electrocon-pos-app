import { currentScreenLangData, GetConvertedQuantity, RootState, AppDispatch, fetchGridConfig, selectGridConfig, updateGridConfig, userTheme } from "@store";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { get_recevied_item, getSingleTransfer, getTransferReceiveItem, single_transfer, transferReceive, transferRemaining } from "../transferSlice";
import { DEFAULT_PAGINATION } from "@constants/common-constants";
import { hasPermission } from "@helpers/permission-helper";
import { permissionActions, permissionModule } from "@constants/permission-constants";
import Toast from "react-native-toast-message";
import { router, useLocalSearchParams } from "expo-router";
import { inventoryStyles as styles } from "@styles/inventory-styles";
import { ActivityIndicator, TouchableOpacity, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Divider, Surface } from "react-native-paper";
import { AppText as Text } from "@components/AppText";
import CommonDataTable from "@components/CommonDataTable";
import { Utils } from "@services";
import ReceiveTransferItemCard from "./ReceiveTransferItemCard";
import TransferTransaction from "./TransferTransaction";
import theme from "@/src/theme";
import PageContainer from "@/src/components/PageContainer";
import TransferActivityModal from "../components/TransferActivityModal";

const ReceiveTransferScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const { id } = useLocalSearchParams<{ id: string }>();
    const t = useSelector(currentScreenLangData("transfer"));
    const c = useSelector(currentScreenLangData("common"));
    const singeTransfer = useSelector(single_transfer);
    const transferItems = useSelector(get_recevied_item);
    const selectedTheme = useSelector(userTheme)
    const [items, setItems] = useState<any[]>([]);
    const [isConfirm, setIsConfirm] = useState<boolean>(false);
    const [submitLoading, setSubmitLoading] = useState<boolean>(false);
    const [selectedItems, setSelectedItems] = useState<any[]>([]);
    const [activityFlag, setActivityFlag] = useState<boolean>(false);
    const [addressExpanded, setAddressExpanded] = useState<boolean>(false);
    const [pagination] = useState<any>({
        pageSize: 10,
        pageIndex: 1,
        sortColumn: "",
        orderBy: "desc",
        searchValue: ""
    });
    const [confirmConfig, setConfirmConfig] = useState<any>({
        visible: false,
        message: "",
        onConfirm: () => { },
        onCancel: () => { },
        forceItems: [],
        dialogWidth: "300px",
    });

    const gridConfig = useSelector(selectGridConfig);
    const gridName = "receive_transfer_item_details";

    useEffect(() => {
        dispatch(fetchGridConfig(gridName));
    }, [dispatch]);

    const currentConfig = useMemo(() => {
        if (!gridConfig) return {};
        let rawConfig = gridConfig;
        if (typeof rawConfig === 'string') {
            try {
                rawConfig = JSON.parse(rawConfig);
            } catch (e) {
                return {};
            }
        }
        return rawConfig || {};
    }, [gridConfig]);

    const gridColumns = useMemo(() => [
        { field: "product_name", header: t.product_name, required: true },
        { field: "store_qty", header: t.store_qty },
        { field: "transfer_quantity", header: t.transfer_quantity },
        { field: "transfered_quantity", header: t.transfered_quantity },
        { field: "uom", header: c.uom },
        { field: "quantity", header: t.quantity, required: true },
        { field: "price", header: t.price }
    ], [t, c]);

    const canReceive = hasPermission(permissionModule.TRANSFER, permissionActions.EDIT);

    const hasValidationError = useMemo(() =>
        items.some(item => item.errors && item.errors.quantity),
        [items]
    );

    useEffect(() => {
        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
        };
    }, []);

    useEffect(() => {
        if (!id) return;
        dispatch(transferRemaining(id as string));
        dispatch(getTransferReceiveItem({ ...pagination, transfer_id: id as string }));
        dispatch(getSingleTransfer(id as string));
    }, [id, dispatch, pagination]);

    useEffect(() => {
        if (!transferItems?.length) {
            setItems([]);
            return;
        }

        const updatedItems = transferItems.map(item => ({
            ...item,
            Qty: item.quantity,
            store_quantity: item.store_quantity || 0,
            converted_qty: 0.00,
            errors: {}
        }));

        setItems(updatedItems);

        updatedItems.forEach((item: any, index: number) => {
            handleGetConvertedQTY({ data: item, rowIndex: index });
        });
    }, [transferItems]);

    const handleGetConvertedQTY = useCallback(async ({ data, uomID, physicalQty, rowIndex }: any) => {
        const variantId = data?.variant_id;
        const uom_id = uomID || data?.uom_id;
        const phy_qty = physicalQty ?? data?.quantity;

        if (uom_id === null || phy_qty === null || variantId === null) return;

        const res = await dispatch(GetConvertedQuantity({
            id: uom_id as string,
            data: { quantity: phy_qty, variant_id: variantId }
        }));

        if (GetConvertedQuantity.fulfilled.match(res)) {
            const convertedQTY = res.payload?.data?.quantity;
            if (convertedQTY !== undefined) {
                setItems(prevItems => {
                    const updatedItems = [...prevItems];
                    const currentItem = updatedItems[rowIndex];
                    currentItem.converted_qty = convertedQTY;

                    const storeQty = Number(parseFloat(currentItem.transfer_qty || 0).toFixed(6)) - Number(parseFloat(currentItem.transfered_qty || 0).toFixed(6));
                    if (phy_qty > storeQty) {
                        currentItem.errors.quantity = 'Insufficient stock: Re-check store quantity';
                    } else if (phy_qty > 0) {
                        delete currentItem.errors.quantity;
                    }

                    return updatedItems;
                });
            }
        }
    }, [dispatch]);

    const debounceGetConvertedQTY = useCallback((args: any) => {
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }
        debounceTimerRef.current = setTimeout(() => handleGetConvertedQTY(args), 100);
    }, [handleGetConvertedQTY]);

    const handleCheckboxChange = useCallback((rowData: any) => {
        setSelectedItems(prev =>
            prev.includes(rowData.transfer_item_id)
                ? prev.filter(id => id !== rowData.transfer_item_id)
                : [...prev, rowData.transfer_item_id]
        );
    }, []);

    const handleSelectAll = useCallback((checked: boolean) => {
        setSelectedItems(checked ? items.map(item => item.transfer_item_id) : []);
    }, [items]);

    const handleValueChange = useCallback((rowData: any, field: string, value: string) => {
        setItems(prevItems => prevItems.map(item => {
            if (item.store_stock_id !== rowData.store_stock_id || item.variant_id !== rowData.variant_id) {
                return item;
            }

            const updatedItem: any = {
                ...item,
                [field]: Number(value),
                errors: { ...item.errors },
            };

            if (field === 'quantity') {
                const quantity = Number(value);
                if (quantity <= 0) {
                    updatedItem.errors.quantity = 'Quantity must be greater than zero';
                } else if (updatedItem.errors.quantity === 'Quantity must be greater than zero') {
                    delete updatedItem.errors.quantity;
                }
            }

            return updatedItem;
        }));
    }, []);

    const handleReceiveItems = useCallback(async () => {
        setSubmitLoading(true);

        const payload = {
            items: items
                .filter(item => selectedItems.includes(item.transfer_item_id))
                .map(item => ({
                    variant_id: item.variant_id,
                    purchase_price: item.purchase_price,
                    quantity: item.quantity,
                    uom_id: item.uom_id,
                    converted_qty: item.converted_qty
                }))
        };

        const res = await dispatch(transferReceive({ id: id as string, data: payload }));

        if (transferReceive.fulfilled.match(res)) {
            Toast.show({
                type: 'success',
                text1: 'Success',
                text2: 'Items Received successfully!',
            });
            setTimeout(() => router.back(), 400);
            setIsConfirm(false);
            setSelectedItems([]);
        } else {
            Toast.show({
                type: "error",
                text1: "Error",
                text2: typeof res.payload === 'string' ? res.payload : JSON.stringify(res.payload),
            });
            setIsConfirm(false);
        }
        setSubmitLoading(false);
    }, [items, selectedItems, id, dispatch]);

    const renderHeader = () => (
        <Surface style={styles.headerCard} elevation={1}>
            <View style={styles.infoCardHeader}>
                <View style={{ flex: 1 }}>
                    <Text style={styles.infoCardTitle}>{singeTransfer?.transfer_no || "N/A"}</Text>
                    <Text style={styles.infoCardSubtitle}>
                        {Utils.DateFormate(singeTransfer?.created_on, Utils.DEFAULT_DATE_FORMATDDMMYYYY)}
                    </Text>
                </View>
                <View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <Text style={[styles.badge, (styles as any)[`badge-${singeTransfer?.config?.severity}`] || styles['badge-1']]}>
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
    );

    const renderFooter = () => (
        <View style={[styles.footerContainer, { padding: 0, paddingHorizontal: 0, paddingVertical: 0 }]}>
            <TransferTransaction transfer_id={id} />
        </View>
    );

    return (
        <PageContainer title={singeTransfer?.transfer_no}
            rightAction={
                <TouchableOpacity
                    style={[
                        styles.headerRightBtn,
                        { backgroundColor: selectedTheme.primary, paddingHorizontal: 10 },
                        (submitLoading || hasValidationError || !selectedItems.length) && { opacity: 0.5 }
                    ]}
                    onPress={handleReceiveItems}
                    disabled={submitLoading || hasValidationError || !selectedItems.length}
                >
                    {submitLoading ? (
                        <ActivityIndicator size="small" color="#fff" />
                    ) : (
                        <Text style={[styles.headerRightBtnText, { color: '#fff' }]}>
                            {t.submit || 'Submit'} ({selectedItems.length})
                        </Text>
                    )}
                </TouchableOpacity>
            }>
            <CommonDataTable
                gridName="receive_transfer_item_details"
                data={items}
                totalRecords={items.length}
                loading={false}
                gridColumns={gridColumns}
                renderCard={(item, index) => (
                    <ReceiveTransferItemCard
                        item={item}
                        onValueChange={handleValueChange}
                        onCheckboxChange={handleCheckboxChange}
                        isSelected={selectedItems.includes(item.transfer_item_id)}
                        config={currentConfig}
                        onGetConvertedQty={(it, val) => debounceGetConvertedQTY({ data: it, physicalQty: val, rowIndex: index })}
                    />
                )}
                ListHeaderComponent={renderHeader()}
                ListFooterComponent={renderFooter()}
                isSelectable={true}
                selectedRows={items.filter(item => selectedItems.includes(item.transfer_item_id))}
                onSelectionChange={(selected: any[]) => {
                    setSelectedItems(selected.map(s => s.transfer_item_id));
                }}
                showNewButton={false}
                refreshing={false}
                onRefresh={() => {
                    if (id) {
                        dispatch(getTransferReceiveItem({ ...pagination, transfer_id: id as string }));
                        dispatch(getSingleTransfer(id as string));
                    }
                }}
                headerLeftOfNewButton={
                    <TouchableOpacity
                        style={{
                            width: 38,
                            height: 38,
                            borderRadius: 10,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: '#fff',
                            borderWidth: 1,
                            borderColor: theme.colors.outline,
                        }}
                        onPress={() => setActivityFlag(true)}
                        activeOpacity={0.75}
                    >
                        <MaterialCommunityIcons
                            name="clock-outline"
                            size={20}
                            color={selectedTheme.primary}
                        />
                    </TouchableOpacity>
                }
            />


            <TransferActivityModal
                visible={activityFlag}
                onClose={() => setActivityFlag(false)}
                transfer_id={id as string}
            />
        </PageContainer>
    );
};

export default ReceiveTransferScreen;