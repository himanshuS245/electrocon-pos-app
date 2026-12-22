import React, { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { useDispatch, useSelector } from 'react-redux';
import Toast from 'react-native-toast-message';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
import { Utils } from '@/src/services';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
import { CommonStyles } from '@/src/styles/common-styles';

import AppSwitch from '@components/AppSwitch';

import {
    getCommissionPersonsPagination,
    updateCommissionPerson,
    deleteCommissionPersonById,
    getCommissionPersonById,
    selectCommissionPersonsPagi,
    selectCommissionPersonsPagiLoading,
    selectCommissionPersonsPagiRecords,
} from './commissionPersonSlice';
import CommissionPersonFormModal from './components/CommissionPersonFormModal';

const INITIAL_PAGINATION = {
    ...DEFAULT_PAGINATION,
    sortColumn: 'name',
    orderBy: 'asc' as 'asc' | 'desc',
    is_active: 2,
    company_id: null as any,
};

export default function CommissionPersonScreen() {
    const dispatch = useDispatch<AppDispatch>();
    const insets = useSafeAreaInsets();
    const t = useSelector(currentScreenLangData('commission_person')) as any;
    const c = useSelector(currentScreenLangData('common')) as any;

    const commissionData = useSelector(selectCommissionPersonsPagi);
    const commissionLoading = useSelector(selectCommissionPersonsPagiLoading);
    const totalRecords = useSelector(selectCommissionPersonsPagiRecords);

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
        await dispatch(getCommissionPersonsPagination(params));
        dispatch(setGlobalLoading(false));
    }, [dispatch, pagination]);

    useFocusEffect(
        useCallback(() => {
            loadList(pagination);
        }, [pagination])
    );

    // ── Columns ───────────────────────────────────────────────────────────────
    const columns: GridField[] = [
        { field: 'name', header: t?.name || 'Name', required: true, isTitle: true },
        { field: 'role', header: t?.role || 'Role', isSubtitle: true },
        {
            field: 'commission_value',
            header: t?.commission_rate || 'Commission Rate',
            body: (item: any) => (
                <Text style={{ fontWeight: '700', color: theme.colors.primary }}>
                    {item.commission_value || 0}%
                </Text>
            ),
        },
        { field: 'phone_no', header: t?.phone || 'Phone' },
        { field: 'email', header: t?.email || 'Email' },
        { field: 'expense_account_name', header: t?.expense_account || 'Expense Account Override', body: (item: any) => item.expense_account_name || '-' },
        { field: 'payable_account_name', header: t?.payable_account || 'Payable Account Override', body: (item: any) => item.payable_account_name || '-' },
        {
            field: 'active',
            header: t?.active || 'Active',
            isHeaderRight: true,
            body: (item: any) => (
                <AppSwitch
                    value={item.is_active === 1}
                    onValueChange={() => {
                        if (hasPermission(permissionModule.COMMISSION_PERSON, permissionActions.EDIT)) {
                            setConfirmStatus({ ...item, targetStatus: item.is_active === 1 ? 0 : 1 });
                        }
                    }}
                    disabled={!hasPermission(permissionModule.COMMISSION_PERSON, permissionActions.EDIT)}
                />
            ),
        },
    ];

    // ── Search debounce ───────────────────────────────────────────────────────
    const handleSearchChange = (text: string) => {
        setSearchValue(text);
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            setPagination((prev) => ({ ...prev, searchValue: text, pageIndex: 1 }));
        }, 500);
    };

    // ── Pagination ────────────────────────────────────────────────────────────
    const handlePageChange = (page: number) => {
        setPagination((prev) => ({ ...prev, pageIndex: page, first: (page - 1) * prev.pageSize }));
    };

    // ── Filter ────────────────────────────────────────────────────────────────
    const activeOptions = [
        { label: c?.all || 'All', value: '2' },
        { label: c?.active || 'Active', value: '1' },
        { label: c?.inactive || 'Inactive', value: '0' },
    ];

    const handleFilterSubmit = () => {
        setPagination((prev) => ({ ...prev, is_active: filterActiveStatus, pageIndex: 1 }));
        setFilterVisible(false);
    };

    const handleClearFilter = () => {
        setFilterActiveStatus('2');
        setSearchValue('');
        setPagination({ ...INITIAL_PAGINATION });
        setFilterVisible(false);
    };

    const isFilterActive = String(pagination.is_active) !== '2' || !!pagination.searchValue;

    // ── CRUD handlers ─────────────────────────────────────────────────────────
    const handleNew = () => {
        setIsEdit(false);
        setEditId(null);
        setFormVisible(true);
    };

    const handleEdit = async (item: any) => {
        dispatch(setGlobalLoading(true));
        await dispatch(getCommissionPersonById(item.commission_person_id));
        dispatch(setGlobalLoading(false));
        setIsEdit(true);
        setEditId(item.commission_person_id);
        setFormVisible(true);
    };

    const handleDeleteConfirm = async () => {
        if (!confirmDelete) return;
        const res = await dispatch(deleteCommissionPersonById(confirmDelete.commission_person_id));
        setConfirmDelete(null);
        if (deleteCommissionPersonById.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: 'Agent deleted successfully' });
            loadList(pagination);
        } else {
            const msg = (res.payload as any)?.message || String(res.payload || 'Failed to delete');
            Toast.show({ type: 'error', text1: msg });
        }
    };

    const handleStatusConfirm = async () => {
        if (!confirmStatus) return;
        const payload = {
            ...confirmStatus,
            is_active: confirmStatus.targetStatus,
        };
        const res = await dispatch(updateCommissionPerson({ id: confirmStatus.commission_person_id, data: payload }));
        setConfirmStatus(null);
        if (updateCommissionPerson.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: `Agent ${payload.is_active === 1 ? 'activated' : 'deactivated'} successfully` });
            loadList(pagination);
        } else {
            const msg = (res.payload as any)?.message || String(res.payload || 'Failed to update status');
            Toast.show({ type: 'error', text1: msg });
        }
    };

    // ── Refresh ───────────────────────────────────────────────────────────────
    const handleRefresh = async () => {
        setRefreshing(true);
        setSearchValue('');
        setFilterActiveStatus('2');
        setPagination({ ...INITIAL_PAGINATION });
        setRefreshing(false);
    };

    // ── Card actions ──────────────────────────────────────────────────────────
    const cardActions: CardAction[] = [];
    if (hasPermission(permissionModule.COMMISSION_PERSON, permissionActions.EDIT)) {
        cardActions.push({ key: 'edit', label: t?.edit_agent || 'Edit', icon: 'pencil-outline', color: theme.colors.primary });
    }
    if (hasPermission(permissionModule.COMMISSION_PERSON, permissionActions.DELETE)) {
        cardActions.push({ key: 'delete', label: c?.delete || 'Delete', icon: 'delete-outline', color: theme.colors.error });
    }

    const handleCardAction = (key: string, item: any) => {
        if (key === 'edit') handleEdit(item);
        else if (key === 'delete') setConfirmDelete(item);
    };

    return (
        <View style={[CommonStyles.screenContainer, { paddingBottom: insets.bottom }]}>
            <PageContainer title={t?.title || 'Commission Persons'}>
                <CommonDataTable
                    gridName={GRID_NAMES.COMMISSION_PERSONS || 'commission_persons_list'}
                    data={commissionData}
                    totalRecords={totalRecords}
                    loading={commissionLoading}
                    gridColumns={columns}
                    keyExtractor={(item: any) => String(item.commission_person_id)}
                    searchValue={searchValue}
                    onSearchChange={handleSearchChange}
                    searchPlaceholder={t?.search || 'Search Agent...'}
                    showNewButton={hasPermission(permissionModule.COMMISSION_PERSON, permissionActions.ADD)}
                    newButtonLabel={t?.new_agent || 'New Commission Agent'}
                    onNewPress={handleNew}
                    showFilter={true}
                    onFilterPress={() => setFilterVisible(true)}
                    filterActive={isFilterActive}
                    onClearFilter={handleClearFilter}
                    showRefresh={false}
                    refreshing={refreshing}
                    onRefresh={handleRefresh}
                    pagination={pagination}
                    onPageChange={handlePageChange}
                    rowsPerPage={pagination.pageSize}
                    cardActions={cardActions}
                    onActionPress={handleCardAction}
                />
            </PageContainer>

            {/* Create / Edit form modal */}
            <CommissionPersonFormModal
                visible={formVisible}
                onHide={() => setFormVisible(false)}
                isEdit={isEdit}
                editId={editId}
                onSuccess={() => {
                    setFormVisible(false);
                    loadList(pagination);
                }}
            />

            {/* Delete confirm */}
            {confirmDelete && (
                <ConfirmDialog
                    visible={!!confirmDelete}
                    message={t?.delete_confirm || 'Are you sure you want to delete this agent?'}
                    onConfirm={handleDeleteConfirm}
                    onCancel={() => setConfirmDelete(null)}
                />
            )}

            {/* Status toggle confirm */}
            {confirmStatus && (
                <ConfirmDialog
                    visible={!!confirmStatus}
                    message={confirmStatus.targetStatus === 1 ? (c?.activate_confirm || 'Activate this agent?') : (c?.deactivate_confirm || 'Deactivate this agent?')}
                    onConfirm={handleStatusConfirm}
                    onCancel={() => setConfirmStatus(null)}
                />
            )}

            {/* Filter modal */}
            <BottomModal
                visible={filterVisible}
                onHide={() => setFilterVisible(false)}
                title={c?.filter || 'Filter'}
                onSubmit={handleFilterSubmit}
                onCancel={() => setFilterVisible(false)}
                submitLabel={c?.apply || 'Apply'}
            >
                <View style={{ gap: 8 }}>
                    <Text style={CommonStyles.fieldLabel}>{c?.active_status || 'Status'}</Text>
                    <SegmentedControl
                        options={activeOptions}
                        value={String(filterActiveStatus)}
                        onSelect={setFilterActiveStatus}
                        containerStyle={{ height: 38 }}
                    />
                </View>
            </BottomModal>
        </View>
    );
}
