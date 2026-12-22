import React, { useState, useCallback } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import AppSwitch from '@components/AppSwitch';
import { useDispatch, useSelector } from 'react-redux';
import { router, useFocusEffect } from 'expo-router';
import { AppDispatch, currentScreenLangData, userTheme, setGlobalLoading } from '@/src/store';
import CommonDataTable, { CardAction } from '@/src/components/CommonDataTable';
import BottomModal from '@/src/components/BottomModal';
import { TextInput } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import ConfirmDialog from '@/src/components/ConfirmDialog';
import theme, { theme as globalTheme } from '@theme';
import PageContainer from '@/src/components/PageContainer';
import PermissionGuard from '@/src/components/PermissionGuard';
import { permissionModule, permissionActions } from '@/src/constants/permission-constants';
import usePermission from '@/src/hooks/use-permission';
import { cart_token_list, cart_token_list_loading, cart_token_list_record, ChangeStatusCartToken, GetCartTokens, RemoveCartToken, updateCartTokenStatusLocally } from '@/src/screens/cart-token/cartTokenSlice';
import CartTokenEditModal from '@/src/screens/cart-token/components/CartTokenEditModal';
import { printCartTokens, shareCartTokensPdf } from '@/src/screens/cart-token/utils/CartTokenPrint';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { activeOptions, DEFAULT_PAGINATION, GRID_NAMES } from '@/src/constants/common-constants';
import { Utils } from '@/src/services';
import Toast from 'react-native-toast-message';
import SegmentedControl from '@/src/components/SegmentedControl';
import { CommonStyles } from '@/src/styles/common-styles';

const CartTokenScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData('cart_token'));
    const c = useSelector(currentScreenLangData('common'));
    const selectedTheme = useSelector(userTheme);
    const { hasPermission } = usePermission();

    const totalRecords = useSelector(cart_token_list_record)
    const isLoading = useSelector(cart_token_list_loading)
    const data = useSelector(cart_token_list)
    const userActiveOptions = activeOptions(t);

    const [pagination, setPagination] = useState(DEFAULT_PAGINATION);

    const [filterVisible, setFilterVisible] = useState(false);
    const [tempFilters, setTempFilters] = useState({ searchValue: '', is_active: '2' });
    const [modalVisible, setModalVisible] = useState(false);
    const [editId, setEditId] = useState<string | null>(null);
    const [confirmStatus, setConfirmStatus] = useState<any>(null);
    const [selectedRows, setSelectedRows] = useState<any[]>([]);

    const loadData = useCallback(async () => {
        dispatch(setGlobalLoading(true));
        try {
            await dispatch(GetCartTokens(pagination));
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [dispatch, pagination]);

    useFocusEffect(
        useCallback(() => {
            loadData();
            return () => {
                setSelectedRows([]);
            };
        }, [loadData])
    );

    const handleToggleStatus = (item: any) => {
        setConfirmStatus({
            ...item,
            targetStatus: item.is_active === 1 ? 0 : 1,
        });
    };
    // ─── Toggle Status ────────────────────────────────────────────────────────
    const handleStatusConfirm = async () => {
        if (!confirmStatus) return;
        const payload = { cart_token_id: confirmStatus.cart_token_id, is_active: confirmStatus.targetStatus };
        const res = await dispatch(ChangeStatusCartToken(payload));
        setConfirmStatus(null);
        if (ChangeStatusCartToken.fulfilled.match(res)) {
            dispatch(updateCartTokenStatusLocally(payload));
            Toast.show({ type: 'success', text1: `Cart Token ${payload.is_active === 1 ? 'activated' : 'deactivated'} successfully` });
        } else {
            const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to update status');
            Toast.show({ type: 'error', text1: errorMsg });
        }
    };
    const columns = [
        { sortable: true, field: "cart_token_code", header: t.code, required: true, isTitle: true },
        { sortable: true, field: "cart_token_name", header: t.name, required: true, isSubtitle: true },
        { sortable: true, field: "active_cart_number", header: t.active_cartNumber },
        {
            field: "active",
            header: t.active,
            isHeaderRight: true,
            body: (item: any) => (
                <AppSwitch
                    value={item.is_active === 1}
                    onValueChange={() => handleToggleStatus(item)}
                    disabled={!hasPermission(permissionModule.CART_TOKEN, permissionActions.ACTIVE)}
                />
            )
        },
        { sortable: true, field: "created_name", header: t.created_by },
        { sortable: true, field: "created_on", header: t.created_at, body: (r: any) => Utils.DateFormate(r.created_on) }
    ];

    const cardActions: CardAction[] = [];
    if (hasPermission(permissionModule.CART_TOKEN, permissionActions.EDIT)) {
        cardActions.push({ key: 'edit', label: c.edit, icon: 'pencil-outline', color: globalTheme.colors.primary });
    }
    if (hasPermission(permissionModule.CART_TOKEN, permissionActions.DELETE)) {
        cardActions.push({ key: 'delete', label: c.delete, icon: 'delete-outline', color: globalTheme.colors.error });
    }

    const handleCardAction = (key: string, item: any) => {
        if (key === 'edit') {
            setEditId(item.cart_token_id);
            setModalVisible(true);
        } else if (key === 'delete') {
            executeDelete(item.cart_token_id);
        }
    };

    const executeDelete = async (id: string) => {
        const res = await dispatch(RemoveCartToken(id));
        if (RemoveCartToken.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: 'Cart Token deleted successfully' });
        } else {
            const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to delete Cart Token');
            Toast.show({ type: 'error', text1: errorMsg });
        }
        loadData();
    };

    const applyFilters = () => {
        setPagination((prev) => ({
            ...DEFAULT_PAGINATION,
            ...tempFilters,
            pageIndex: 1, first: 0
        }));
        setFilterVisible(false);
    };

    const clearFilters = () => {
        setTempFilters({ searchValue: '', is_active: '2' });
        setPagination(DEFAULT_PAGINATION);
        setFilterVisible(false);
    };

    const isFilterActive = pagination.searchValue !== '' || pagination.is_active !== "2";

    const handlePrintSelected = async () => {
        if (selectedRows.length === 0) return;
        try {
            await printCartTokens(selectedRows);
        } catch (error) {
            Toast.show({ type: 'error', text1: 'Failed to print Cart Tokens' });
        }
    };

    const handleShareSelected = async () => {
        if (selectedRows.length === 0) return;
        try {
            await shareCartTokensPdf(selectedRows);
        } catch (error) {
            Toast.show({ type: 'error', text1: 'Failed to share Cart Tokens' });
        }
    };

    return (
        <PermissionGuard resource={permissionModule.CART_TOKEN}>
            <View style={CommonStyles.screenContainer}>
                <PageContainer title={t.cart_token}>
                    <CommonDataTable
                        gridName={GRID_NAMES.CARTTOKEN}
                        data={data}
                        gridColumns={columns}
                        loading={isLoading}
                        totalRecords={totalRecords}
                        pagination={pagination}
                        onPageChange={(page) => {
                            setPagination((prev) => ({ ...prev, pageIndex: page, first: (page - 1) * prev.pageSize }));
                        }}
                        onNewPress={hasPermission(permissionModule.CART_TOKEN, permissionActions.ADD) ? () => {
                            setEditId(null);
                            setModalVisible(true);
                        } : undefined}
                        newButtonLabel={t.new_cart_token}
                        searchPlaceholder={t.search_by}
                        showFilter={true}
                        onFilterPress={() => setFilterVisible(true)}
                        showRefresh={false}
                        refreshing={isLoading}
                        onRefresh={loadData}
                        filterActive={isFilterActive}
                        onClearFilter={clearFilters}
                        cardActions={cardActions}
                        onActionPress={handleCardAction}
                        onSearchChange={(text) => {
                            setTempFilters((prev) => ({ ...prev, searchValue: text }));
                            setPagination((prev) => ({ ...prev, searchValue: text, pageIndex: 1 }));
                        }}
                        searchValue={pagination.searchValue}
                        isSelectable={true}
                        selectedRows={selectedRows}
                        onSelectionChange={setSelectedRows}
                        headerRight={
                            selectedRows.length > 0 && hasPermission(permissionModule.CART_TOKEN, permissionActions.PRINT) ? (
                                <View style={CommonStyles.headerActions}>
                                    <TouchableOpacity style={CommonStyles.iconBtn} onPress={handleShareSelected}>
                                        <MaterialCommunityIcons name="share-variant" size={20} color={selectedTheme.primary} />
                                    </TouchableOpacity>
                                    <TouchableOpacity style={CommonStyles.iconBtn} onPress={handlePrintSelected}>
                                        <MaterialCommunityIcons name="printer" size={20} color={selectedTheme.primary} />
                                    </TouchableOpacity>
                                </View>
                            ) : null
                        }
                    />
                </PageContainer>

                <ConfirmDialog
                    visible={!!confirmStatus}
                    type="confirm"
                    message={confirmStatus?.targetStatus === 1 ? c.confirm_activate_cart_token : c.confirm_deactivate_cart_token}
                    onConfirm={handleStatusConfirm}
                    onCancel={() => setConfirmStatus(null)}
                />
                <BottomModal
                    visible={filterVisible}
                    onHide={() => setFilterVisible(false)}
                    title={c.filter}
                    onSubmit={applyFilters}
                    onCancel={clearFilters}
                >
                    <View style={CommonStyles.filterContent}>
                        <TextInput
                            label={t.search_by}
                            value={tempFilters.searchValue}
                            onChangeText={(text) => setTempFilters({ ...tempFilters, searchValue: text })}
                            mode="outlined"
                        />
                    </View>
                    <View style={CommonStyles.filterContent}>
                        <Text style={CommonStyles.fieldLabel}>
                            {t?.active_status || 'Active Status'}
                        </Text>
                        <SegmentedControl
                            options={userActiveOptions}
                            value={tempFilters.is_active}
                            onSelect={(value) => setTempFilters({ ...tempFilters, is_active: value })}
                        />
                    </View>
                </BottomModal>

                <CartTokenEditModal
                    visible={modalVisible}
                    id={editId}
                    onClose={() => setModalVisible(false)}
                    onSuccess={loadData}
                />

            </View>
        </PermissionGuard>
    );
};

export default CartTokenScreen;
