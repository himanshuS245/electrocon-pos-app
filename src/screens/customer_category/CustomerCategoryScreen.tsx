import React, { useCallback, useRef, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { useDispatch, useSelector } from 'react-redux';
import Toast from 'react-native-toast-message';
import { useFocusEffect } from 'expo-router';

import PageContainer from '@components/PageContainer';
import CommonDataTable, { CardAction, GridField } from '@components/CommonDataTable';
import ConfirmDialog from '@components/ConfirmDialog';
import BottomModal from '@components/BottomModal';
import SegmentedControl from '@components/SegmentedControl';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import { AppDispatch, currentScreenLangData } from '@store';
import { theme } from '@theme';
import { setGlobalLoading } from '@store/slices/themeSlice';
import AppSwitch from '@components/AppSwitch';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';

import {
    getCustomerCategoryPagination,
    updateCustomerCategory,
    deleteCustomerCategory,
    getCustomerCategoryById,
    selectCustomerCategoryList,
    selectCustomerCategoryLoading,
    selectCustomerCategoryTotalRecords,
} from './customerCategorySlice';
import AddEditCustomerCategoryModal from './components/AddEditCustomerCategoryModal';

const INITIAL_PAGINATION = {
    ...DEFAULT_PAGINATION,
    sortColumn: 'created_at',
    orderBy: 'desc' as 'asc' | 'desc',
    is_active: 2,
};

export default function CustomerCategoryScreen() {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData('customer_category')) as any;
    const c = useSelector(currentScreenLangData('common')) as any;

    const categoryList = useSelector(selectCustomerCategoryList);
    const loading = useSelector(selectCustomerCategoryLoading);
    const totalRecords = useSelector(selectCustomerCategoryTotalRecords);

    const [pagination, setPagination] = useState(INITIAL_PAGINATION);
    const [searchValue, setSearchValue] = useState('');
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    const [filterVisible, setFilterVisible] = useState(false);
    const [filterActiveStatus, setFilterActiveStatus] = useState<string>('2');
    const [formVisible, setFormVisible] = useState(false);
    const [isEdit, setIsEdit] = useState(false);
    const [editId, setEditId] = useState<string | number | null>(null);
    const [confirmDelete, setConfirmDelete] = useState<any>(null);
    const [confirmStatus, setConfirmStatus] = useState<any>(null);

    // ── Load list ─────────────────────────────────────────────────────────────
    const loadList = useCallback(async (params = pagination) => {
        dispatch(setGlobalLoading(true));
        await dispatch(getCustomerCategoryPagination(params));
        dispatch(setGlobalLoading(false));
    }, [dispatch, pagination]);

    useFocusEffect(
        useCallback(() => {
            loadList(pagination);
        }, [pagination])
    );

    // ── Search handler ────────────────────────────────────────────────────────
    const handleSearch = (text: string) => {
        setSearchValue(text);
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            setPagination((prev) => ({
                ...prev,
                searchValue: text,
                pageIndex: 1,
            }));
        }, 500);
    };

    // ── Pull to refresh ───────────────────────────────────────────────────────
    const handleRefresh = async () => {
        setRefreshing(true);
        await loadList(pagination);
        setRefreshing(false);
    };

    // ── Open Add Modal ────────────────────────────────────────────────────────
    const handleAdd = () => {
        setIsEdit(false);
        setEditId(null);
        setFormVisible(true);
    };

    // ── Open Edit Modal ───────────────────────────────────────────────────────
    const handleEdit = async (item: any) => {
        dispatch(setGlobalLoading(true));
        await dispatch(getCustomerCategoryById(item.customer_category_id));
        dispatch(setGlobalLoading(false));
        setIsEdit(true);
        setEditId(item.customer_category_id);
        setFormVisible(true);
    };

    // ── Delete Action ─────────────────────────────────────────────────────────
    const handleDeleteConfirm = async () => {
        if (!confirmDelete) return;
        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(deleteCustomerCategory(confirmDelete.customer_category_id));
            if (deleteCustomerCategory.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Customer Category deleted successfully' });
                loadList(pagination);
            } else {
                Toast.show({ type: 'error', text1: String(res.payload || 'Failed to delete customer category') });
            }
        } catch {
            Toast.show({ type: 'error', text1: 'Failed to delete customer category' });
        } finally {
            dispatch(setGlobalLoading(false));
            setConfirmDelete(null);
        }
    };

    // ── Status Toggle ─────────────────────────────────────────────────────────
    const handleStatusConfirm = async () => {
        if (!confirmStatus) return;
        dispatch(setGlobalLoading(true));
        try {
            const newStatus = confirmStatus.is_active === 1 ? 0 : 1;
            const res = await dispatch(
                updateCustomerCategory({
                    id: confirmStatus.customer_category_id,
                    data: {
                        category_name: confirmStatus.category_name,
                        include_gst: confirmStatus.include_gst,
                        is_active: newStatus,
                    },
                })
            );
            if (updateCustomerCategory.fulfilled.match(res)) {
                Toast.show({
                    type: 'success',
                    text1: `Customer Category marked as ${newStatus === 1 ? 'Active' : 'Inactive'}`,
                });
                loadList(pagination);
            } else {
                Toast.show({ type: 'error', text1: 'Failed to update status' });
            }
        } catch {
            Toast.show({ type: 'error', text1: 'Failed to update status' });
        } finally {
            dispatch(setGlobalLoading(false));
            setConfirmStatus(null);
        }
    };

    const { hasPermission } = usePermission();
    const canAdd = hasPermission(permissionModule.CUSTOMER_CATEGORY, permissionActions.ADD);
    const canEdit = hasPermission(permissionModule.CUSTOMER_CATEGORY, permissionActions.EDIT);
    const canDelete = hasPermission(permissionModule.CUSTOMER_CATEGORY, permissionActions.DELETE);

    // ── Columns ───────────────────────────────────────────────────────────────
    const columns: GridField[] = [
        { field: 'category_name', header: t?.category_name || 'Category Name', required: true, isTitle: true },
        {
            field: 'include_gst',
            header: t?.include_gst || 'Include GST',
            isSubtitle: true,
            body: (item: any) => (item.include_gst == 1 ? 'Yes' : 'No'),
        },
        {
            field: 'active',
            header: c?.active || 'Active',
            isHeaderRight: true,
            body: (item: any) => (
                <AppSwitch
                    value={item.is_active === 1}
                    disabled={!canEdit}
                    onValueChange={() => setConfirmStatus(item)}
                />
            ),
        },
    ];

    // ── Row Actions ───────────────────────────────────────────────────────────
    const cardActions: CardAction[] = [
        ...(canEdit ? [{
            key: 'edit',
            label: c?.edit || 'Edit',
            icon: 'pencil-outline' as const,
            color: theme.colors.primary,
        }] : []),
        ...(canDelete ? [{
            key: 'delete',
            label: c?.delete || 'Delete',
            icon: 'trash-can-outline' as const,
            color: theme.colors.error,
        }] : []),
    ];

    const handleCardAction = (key: string, item: any) => {
        if (key === 'edit') handleEdit(item);
        else if (key === 'delete') setConfirmDelete(item);
    };

    return (
        <PageContainer
            title={t?.title || 'Customer Category'}
        >
            <CommonDataTable
                gridName={GRID_NAMES.CUSTOMER_CATEGORY}
                data={categoryList}
                gridColumns={columns}
                cardActions={cardActions}
                onActionPress={handleCardAction}
                keyExtractor={(item: any) => String(item.customer_category_id)}
                loading={loading}
                totalRecords={totalRecords}
                pagination={pagination}
                onPageChange={(page) => setPagination((prev) => ({ ...prev, pageIndex: page }))}
                onRefresh={handleRefresh}
                refreshing={refreshing}
                searchValue={searchValue}
                onSearchChange={handleSearch}
                searchPlaceholder={t?.search || 'Search Customer Categories...'}
                showNewButton={canAdd}
                onNewPress={canAdd ? handleAdd : undefined}
                newButtonLabel={t?.new_category || c?.add || 'New Customer Category'}
                onFilterPress={() => setFilterVisible(true)}
                filterActive={filterActiveStatus !== '2'}
            />

            {/* Add / Edit Modal */}
            <AddEditCustomerCategoryModal
                visible={formVisible}
                onHide={() => setFormVisible(false)}
                isEdit={isEdit}
                editId={editId}
                onSuccess={() => {
                    setPagination((prev) => ({ ...prev, pageIndex: 1 }));
                    loadList({ ...pagination, pageIndex: 1 });
                }}
            />

            {/* Filter Bottom Sheet */}
            <BottomModal
                visible={filterVisible}
                onHide={() => setFilterVisible(false)}
                title={c?.filter || 'Filter'}
                onSubmit={() => {
                    setPagination((prev) => ({
                        ...prev,
                        is_active: Number(filterActiveStatus),
                        pageIndex: 1,
                    }));
                    setFilterVisible(false);
                }}
            >
                <View style={styles.filterGroup}>
                    <Text style={styles.filterLabel}>{c?.status || 'Status'}</Text>
                    <SegmentedControl
                        options={[
                            { label: 'All', value: '2' },
                            { label: 'Active', value: '1' },
                            { label: 'Inactive', value: '0' },
                        ]}
                        value={filterActiveStatus}
                        onSelect={(val: string) => setFilterActiveStatus(val)}
                    />
                </View>
            </BottomModal>

            {/* Delete Confirmation */}
            <ConfirmDialog
                visible={Boolean(confirmDelete)}
                type="delete"
                message={`Are you sure you want to delete "${confirmDelete?.category_name}"?`}
                onConfirm={handleDeleteConfirm}
                onCancel={() => setConfirmDelete(null)}
            />

            {/* Status Change Confirmation */}
            <ConfirmDialog
                visible={Boolean(confirmStatus)}
                message={`Are you sure you want to mark "${confirmStatus?.category_name}" as ${confirmStatus?.is_active === 1 ? 'Inactive' : 'Active'}?`}
                onConfirm={handleStatusConfirm}
                onCancel={() => setConfirmStatus(null)}
            />
        </PageContainer>
    );
}

const styles = StyleSheet.create({
    filterGroup: {
        marginVertical: 12,
    },
    filterLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: theme.colors.onSurface,
        marginBottom: 8,
    },
});
