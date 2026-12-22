import React, { useState, useCallback, useMemo } from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter, useFocusEffect } from 'expo-router';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import BottomModal from '@components/BottomModal';
import ConfirmDialog from '@components/ConfirmDialog';
import PermissionGuard from '@components/PermissionGuard';
import { AppDispatch, RootState, currentScreenLangData, setGlobalLoading } from '@store';
import {
    GetCartList,
    CartStatus,
    CartNumber,
    CartAttach,
    CartDetach,
    CartCancel,
    removeCartOrderDataLocally,
    cart_list,
    cart_list_record,
    cart_list_loading,
    cart_status,
    cart_number,
} from './cartSlice';
import { Utils } from '@services';
import CustomDropdown from '@components/CustomDropdown';
import { theme } from '@theme';
import { inventoryStyles } from '@styles/inventory-styles';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { GRID_NAMES, DEFAULT_PAGINATION } from '@constants/common-constants';
import { ROUTES } from '@constants/route-constants';
import usePermission from '@/src/hooks/use-permission';
import { TextInput } from 'react-native-paper';

const CartListScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { hasPermission } = usePermission();

    const t = useSelector(currentScreenLangData("cart")) as any;
    const c = useSelector(currentScreenLangData("common")) as any;

    const list = useSelector(cart_list) || [];
    const totalRecords = useSelector(cart_list_record) || 0;
    const isLoading = useSelector(cart_list_loading);
    const rawStatuses = useSelector(cart_status) || [];
    const allCartList = useSelector(cart_number) || [];

    const [paginationField, setPaginationField] = useState({
        ...DEFAULT_PAGINATION,
        cart_number: null as string | null,
        status: 0,
    });

    const [filterVisible, setFilterVisible] = useState(false);
    const [filters, setFilters] = useState({
        cart_number: null as string | null,
    });

    const [attachModalVisible, setAttachModalVisible] = useState(false);
    const [tokenCode, setTokenCode] = useState("");
    const [selectedCart, setSelectedCart] = useState<any>(null);
    const [confirmVisible, setConfirmVisible] = useState(false);
    const [confirmType, setConfirmType] = useState<'cancel' | 'detach'>('cancel');

    const loadData = useCallback(async (params = paginationField) => {
        dispatch(setGlobalLoading(true));
        await dispatch(GetCartList(params));
        dispatch(CartStatus());
        dispatch(setGlobalLoading(false));
    }, [dispatch]);

    useFocusEffect(
        useCallback(() => {
            loadData(paginationField);
        }, [loadData, paginationField.pageIndex, paginationField.searchValue, paginationField.status, paginationField.cart_number])
    );

    const onRefresh = () => {
        loadData(paginationField);
    };

    const handleAttach = async () => {
        if (!tokenCode.trim()) {
            Toast.show({ type: 'error', text1: 'Please enter token code' });
            return;
        }

        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(CartAttach({
                id: selectedCart.cart_id,
                data: { cart_token_code: tokenCode.trim() }
            }));
            if (CartAttach.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Token attached successfully' });
                setAttachModalVisible(false);
                setTokenCode("");
                onRefresh();
            } else {
                Toast.show({ type: 'error', text1: String(res.payload || 'Failed to attach token') });
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const handleDetach = async () => {
        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(CartDetach(selectedCart.cart_id));
            if (CartDetach.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Token detached successfully' });
                onRefresh();
            } else {
                Toast.show({ type: 'error', text1: String(res.payload || 'Failed to detach token') });
            }
        } finally {
            dispatch(setGlobalLoading(false));
            setConfirmVisible(false);
        }
    };

    const handleCancelCart = async () => {
        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(CartCancel(selectedCart.cart_id));
            if (CartCancel.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Cart cancelled successfully' });
                onRefresh();
            } else {
                Toast.show({ type: 'error', text1: String(res.payload || 'Failed to cancel cart') });
            }
        } finally {
            dispatch(setGlobalLoading(false));
            setConfirmVisible(false);
        }
    };

    const handleAction = (key: string, item: any) => {
        if (key === 'view') {
            router.push(`${ROUTES.MAIN.CART}/${item.cart_token_id || 0}?id=${item.cart_id}&mode=view` as any);
        } else if (key === 'edit') {
            router.push(`${ROUTES.MAIN.CART}/${item.cart_token_id || 0}?id=${item.cart_id}&mode=edit` as any);
        } else if (key === 'cancel') {
            setSelectedCart(item);
            setConfirmType('cancel');
            setConfirmVisible(true);
        } else if (key === 'convert') {
            router.push(`${ROUTES.MAIN.CART_CONVERT_TO_SO}?id=${item.cart_id}&type=cart` as any);
        } else if (key === 'convert_draft') {
            router.push(`${ROUTES.MAIN.CART_CONVERT_TO_DRAFT}?id=${item.cart_id}&type=cart` as any);
        } else if (key === 'attach') {
            onAttachPress(item);
        } else if (key === 'detach') {
            onDetachPress(item);
        }
    };

    const onAttachPress = (item: any) => {
        setSelectedCart(item);
        setAttachModalVisible(true);
    };

    const onDetachPress = (item: any) => {
        setSelectedCart(item);
        setConfirmType('detach');
        setConfirmVisible(true);
    };

    const onFilterPress = () => {
        dispatch(CartNumber());
        setFilters({
            cart_number: paginationField.cart_number,
        });
        setFilterVisible(true);
    };

    const applyFilters = () => {
        setPaginationField(prev => ({
            ...prev,
            cart_number: filters.cart_number,
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    const clearFilters = () => {
        setFilters({
            cart_number: null,
        });
        setPaginationField(prev => ({
            ...prev,
            cart_number: null,
            pageIndex: 1,
            status: 0,
            searchValue: "",
        }));
        setFilterVisible(false);
    };

    const columns: GridField[] = [
        { field: "cart_number", header: t.cart_number || "Cart #", required: true, isTitle: true },
        {
            field: "status",
            header: t.status,
            isHeaderRight: true,
            body: (rowData) => (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={[inventoryStyles.badge, inventoryStyles[`badge-${rowData?.config?.severity}` as keyof typeof inventoryStyles] as any]}>
                        {rowData.status}
                    </Text>
                    {rowData?.config?.atdt && hasPermission(permissionModule.CART, permissionActions.ATTACH_DETACH) && (
                        <TouchableOpacity
                            onPress={() => (rowData.cart_token_id == "0" || rowData.cart_token_id == null) ? onAttachPress(rowData) : onDetachPress(rowData)}
                        >
                            <MaterialCommunityIcons
                                name={(rowData.cart_token_id == "0" || rowData.cart_token_id == null) ? "link-variant" : "link-variant-off"}
                                size={20}
                                color={theme.colors.primary}
                            />
                        </TouchableOpacity>
                    )}
                </View>
            )
        },
        { field: "cart_token_code", header: t.cart_token_code || "Token Code" },
        { field: "total_price", header: t.total_price, body: (rowData) => Utils.RupeesDisplay(rowData.total_price) },
        { field: "total_gst_amt", header: t.gst, body: (rowData) => Utils.RupeesDisplay(rowData.total_gst_amt) },
        { field: "cart_net_payable", header: t.total_amt, body: (rowData) => Utils.RupeesDisplay(rowData.cart_net_payable) },
        { field: "created_by_name", header: t.created_by },
        {
            field: "created_on",
            header: c.created_at,
            body: (rowData) => Utils.DateFormate(rowData.created_on)
        },
    ];

    const statusOptions = useMemo(() => {
        const formatted = rawStatuses.map((s: any) => ({
            id: s.cart_status_id,
            name: s.cart_status_name
        }));
        return Utils.statusTabsCreate(formatted, [{ id: 0, name: "All" }]);
    }, [rawStatuses]);

    return (
        <PermissionGuard resource={permissionModule.CART} action={permissionActions.VIEW}>
            <PageContainer title={t.cart}>
                <CommonDataTable
                    gridName={GRID_NAMES.CART_LIST}
                    data={list}
                    totalRecords={totalRecords}
                    loading={isLoading}
                    gridColumns={columns}
                    onRefresh={onRefresh}
                    searchValue={paginationField.searchValue}
                    onSearchChange={(val) => setPaginationField(prev => ({ ...prev, searchValue: val, pageIndex: 1 }))}
                    showNewButton={hasPermission(permissionModule.CART, permissionActions.ADD)}
                    onNewPress={() => {
                        dispatch(removeCartOrderDataLocally({}));
                        router.push(`${ROUTES.MAIN.CART}/0?id=0&mode=add` as any);
                    }}
                    newButtonLabel={t.cart || "Cart"}
                    showFilter={true}
                    onFilterPress={onFilterPress}
                    filterActive={!!paginationField.cart_number}
                    onClearFilter={clearFilters}
                    onRefreshClick={onRefresh}
                    statusOptions={statusOptions}
                    activeStatusId={paginationField.status}
                    onStatusChange={(id) => setPaginationField(prev => ({ ...prev, status: id, pageIndex: 1 }))}
                    pagination={{
                        pageIndex: paginationField.pageIndex,
                        pageSize: paginationField.pageSize,
                    }}
                    onPageChange={(page) => setPaginationField(prev => ({ ...prev, pageIndex: page, first: (page - 1) * paginationField.pageSize }))}
                    cardActions={[
                        {
                            label: c.view || 'View',
                            icon: 'eye-outline',
                            key: 'view',
                            visible: (x) => x?.config?.view && hasPermission(permissionModule.CART, permissionActions.VIEW),
                        },
                        {
                            label: c.edit || 'Edit',
                            icon: 'pencil-outline',
                            key: 'edit',
                            visible: (x) => x?.config?.edit && hasPermission(permissionModule.CART, permissionActions.EDIT),
                        },
                        // Convert to SO hidden for now (Convert to Direct Sale Draft is used); code kept
                        // {
                        //     label: t.convert_to_so || 'Convert to SO',
                        //     icon: 'file-replace-outline',
                        //     key: 'convert',
                        //     visible: (x) => x?.config?.convert && hasPermission(permissionModule.CART, permissionActions.CONVERT_TO_SO),
                        // },
                        {
                            label: t.convert_to_direct_sale_draft || 'Convert to Direct Sale Draft',
                            icon: 'file-document-edit-outline',
                            key: 'convert_draft',
                            visible: (x) => x?.config?.convert && hasPermission(permissionModule.DIRECT_SALE_DRAFT, permissionActions.CONVERT_FROM_CART),
                        },
                        {
                            label: t.cancel || 'Cancel Cart',
                            icon: 'close-circle-outline',
                            key: 'cancel',
                            color: theme.colors.error,
                            visible: (x) => x?.config?.cancel && hasPermission(permissionModule.CART, permissionActions.CANCEL),
                        }
                    ]}
                    onActionPress={handleAction}
                />

                <BottomModal
                    visible={filterVisible}
                    onHide={() => setFilterVisible(false)}
                    title={t.filter || 'Filter'}
                    onSubmit={applyFilters}
                    onCancel={clearFilters}
                >
                    <CustomDropdown
                        label={t.cart_number || "Cart Number"}
                        options={allCartList.map((item: any) => ({ label: item.cart_number, value: item.cart_number }))}
                        value={filters.cart_number}
                        onSelect={(val) => setFilters(prev => ({ ...prev, cart_number: val as string }))}
                        placeholder={t.select_cart || "Select Cart"}
                        showClear
                        searchable
                    />
                </BottomModal>

                <BottomModal
                    visible={attachModalVisible}
                    onHide={() => setAttachModalVisible(false)}
                    title={t.attach_token || "Attach Cart Token"}
                    onSubmit={handleAttach}
                    onCancel={() => setAttachModalVisible(false)}
                >
                    <TextInput
                        placeholder={t.attach_token || "Token Code"}
                        value={tokenCode}
                        onChangeText={setTokenCode}
                        autoFocus
                    />
                </BottomModal>

                <ConfirmDialog
                    visible={confirmVisible}
                    message={confirmType === 'cancel' ? "Are you sure you want to cancel this cart?" : "Are you sure you want to detach this token?"}
                    onConfirm={confirmType === 'cancel' ? handleCancelCart : handleDetach}
                    onCancel={() => setConfirmVisible(false)}
                />
            </PageContainer>
        </PermissionGuard>
    );
};

export default CartListScreen;
