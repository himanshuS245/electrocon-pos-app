import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import ConfirmDialog from '@components/ConfirmDialog';
import PermissionGuard from '@components/PermissionGuard';
import { AppDispatch, RootState, currentScreenLangData, setGlobalLoading } from '@store';
import {
    getTransferList,
    getTransferStatus,
    transferFinalize,
    deleteTransfer,
    getTransfer,
    transfer_list,
    transfer_list_records,
    transfer_list_loading,
    get_transfer_status,
    all_transfer,
} from './transferSlice';
import { fetchAllStores, selectStoresGrouped } from '../store/storeSlice';
import { Utils } from '@services';
import { theme } from '@theme';
import { inventoryStyles } from '@styles/inventory-styles';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { GRID_NAMES, DEFAULT_PAGINATION } from '@constants/common-constants';
import { ROUTES } from '@constants/route-constants';
import usePermission from '@/src/hooks/use-permission';
import EditTransferModal from './components/EditTransferModal';


const TransferListScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { hasPermission } = usePermission();

    const t = useSelector(currentScreenLangData("transfer")) as any;
    const c = useSelector(currentScreenLangData("common")) as any;

    const list = useSelector(transfer_list) || [];
    const totalRecords = useSelector(transfer_list_records) || 0;
    const isLoading = useSelector(transfer_list_loading);
    const rawStatuses = useSelector(get_transfer_status) || [];
    const allTransList = useSelector(all_transfer) || [];
    const storesGrouped = useSelector(selectStoresGrouped) || [];

    const [paginationField, setPaginationField] = useState({
        ...DEFAULT_PAGINATION,
        transfer_no: null as string | null,
        from_store_id: null as string | null,
        to_store_id: null as string | null,
        status: 0,
    });

    const [filterVisible, setFilterVisible] = useState(false);
    const [filters, setFilters] = useState({
        transfer_no: null as string | null,
        from_store_id: null as string | null,
        to_store_id: null as string | null,
    });

    const [confirmVisible, setConfirmVisible] = useState(false);
    const [selectedTransferId, setSelectedTransferId] = useState<string | null>(null);

    const [modalVisible, setModalVisible] = useState(false);
    const [isEdit, setIsEdit] = useState(false);
    const [editTransferId, setEditTransferId] = useState<string | null>(null);


    const loadData = useCallback(async (params = paginationField) => {
        dispatch(setGlobalLoading(true));
        await dispatch(getTransferList(params));
        dispatch(getTransferStatus());
        dispatch(setGlobalLoading(false));
    }, [dispatch]);

    useEffect(() => {
        loadData(paginationField);
    }, [paginationField.pageIndex, paginationField.searchValue, paginationField.status, paginationField.from_store_id, paginationField.to_store_id, paginationField.transfer_no]);

    const onRefresh = () => {
        loadData(paginationField);
    };

    const handleFinalize = async () => {
        if (!selectedTransferId) return;
        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(transferFinalize(selectedTransferId));
            if (transferFinalize.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Transfer finalized successfully' });
                onRefresh();
            } else {
                Toast.show({ type: 'error', text1: String(res.payload || 'Failed to finalize') });
            }
        } finally {
            dispatch(setGlobalLoading(false));
            setConfirmVisible(false);
        }
    };

    const handleDelete = async (id: string) => {
        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(deleteTransfer(id));
            if (deleteTransfer.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Transfer deleted successfully' });
                onRefresh();
            } else {
                Toast.show({ type: 'error', text1: String(res.payload || 'Failed to delete') });
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const handleAction = (key: string, item: any) => {
        if (key === 'view') {
            router.push({ pathname: ROUTES.MAIN.TRANSFER_FORM, params: { id: item.transfer_id, mode: 'view' } } as any);
        } else if (key === 'edit') {
            router.push({ pathname: ROUTES.MAIN.TRANSFER_FORM, params: { id: item.transfer_id, mode: 'edit' } } as any);
        } else if (key === 'delete') {
            handleDelete(item.transfer_id);
        } else if (key === 'finalize') {
            setSelectedTransferId(item.transfer_id);
            setConfirmVisible(true);
        } else if (key === 'receive') {
            router.push({ pathname: ROUTES.MAIN.TRANSFER_RECEIVE, params: { id: item.transfer_id } } as any);
        }
    };

    const columns: GridField[] = [
        { field: "transfer_no", header: t.transfer_no || "Transfer #", required: true, isTitle: true },
        {
            field: "status",
            header: t.status,
            isHeaderRight: true,
            body: (rowData) => (
                <Text style={[inventoryStyles.badge, inventoryStyles[`badge-${rowData?.config?.severity}` as keyof typeof inventoryStyles] as any]}>
                    {rowData.status}
                </Text>
            )
        },
        { field: "from_store_name", header: t.from_store },
        { field: "to_store_name", header: t.to_store },
        { field: "created_name", header: t.created_by },
        {
            field: "created_on",
            header: c.created_at,
            body: (rowData) => Utils.DateFormate(rowData.created_on)
        },
    ];

    const statusOptions = useMemo(() => {
        const formatted = rawStatuses.map((s: any) => ({
            id: s.transfer_status_id,
            name: s.transfer_status_name
        }));
        return Utils.statusTabsCreate(formatted, [{ id: 0, name: "All" }]);
    }, [rawStatuses]);

    const storeOptions = useMemo(() => {
        let flat: any[] = [];
        storesGrouped.forEach((group: any) => {
            group.items.forEach((item: any) => {
                flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
            });
        });
        return flat;
    }, [storesGrouped]);

    const transferOptions = useMemo(() => allTransList.map((tr: any) => ({ label: tr.transfer_no, value: tr.transfer_no })), [allTransList]);

    const onFilterPress = () => {
        setFilters({
            transfer_no: paginationField.transfer_no,
            from_store_id: paginationField.from_store_id,
            to_store_id: paginationField.to_store_id,
        });
        dispatch(fetchAllStores());
        dispatch(getTransfer());
        setFilterVisible(true);
    };

    const applyFilters = () => {
        setPaginationField(prev => ({
            ...prev,
            ...filters,
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    const clearFilters = () => {
        const reset = { transfer_no: null, from_store_id: null, to_store_id: null };
        setFilters(reset);
        setPaginationField(prev => ({ ...prev, ...reset, pageIndex: 1 }));
        setFilterVisible(false);
    };

    return (
        <PermissionGuard resource={permissionModule.TRANSFER} action={permissionActions.VIEW}>
            <PageContainer title={t.transfer}>
                <CommonDataTable
                    gridName={GRID_NAMES.STOCK_TRANSFER_LIST}
                    data={list}
                    totalRecords={totalRecords}
                    loading={isLoading}
                    gridColumns={columns}
                    onRefresh={onRefresh}
                    searchValue={paginationField.searchValue}
                    onSearchChange={(val) => setPaginationField(prev => ({ ...prev, searchValue: val, pageIndex: 1 }))}
                    showNewButton={hasPermission(permissionModule.TRANSFER, permissionActions.ADD)}
                    onNewPress={() => {
                        setIsEdit(false);
                        setEditTransferId(null);
                        setModalVisible(true);
                    }}

                    newButtonLabel={t.transfer || "Transfer"}
                    showFilter={true}
                    onFilterPress={onFilterPress}
                    filterActive={!!(paginationField.from_store_id || paginationField.to_store_id || paginationField.transfer_no)}
                    onClearFilter={clearFilters}
                    onRefreshClick={onRefresh}
                    statusOptions={statusOptions}
                    activeStatusId={paginationField.status}
                    onStatusChange={(id) => setPaginationField(prev => ({ ...prev, status: id, pageIndex: 1 }))}
                    pagination={{
                        pageIndex: paginationField.pageIndex,
                        pageSize: paginationField.pageSize,
                    }}
                    onPageChange={(page) => setPaginationField(prev => ({ ...prev, pageIndex: page }))}
                    cardActions={[
                        {
                            label: c.edit || 'Edit',
                            icon: 'pencil-outline',
                            key: 'edit',
                            visible: (x) => x?.config?.edit && hasPermission(permissionModule.TRANSFER, permissionActions.EDIT),
                        },
                        {
                            label: c.view || 'View',
                            icon: 'eye-outline',
                            key: 'view',
                            visible: (x) => x?.config?.view && hasPermission(permissionModule.TRANSFER, permissionActions.VIEW),
                        },
                        {
                            label: t.finalize || 'Finalize',
                            icon: 'check-circle-outline',
                            key: 'finalize',
                            color: theme.colors.primary,
                            visible: (x) => x?.config?.finalize && hasPermission(permissionModule.TRANSFER, permissionActions.FINALIZE),
                        },
                        {
                            label: t.receive || 'Receive',
                            icon: 'call-received',
                            key: 'receive',
                            color: '#10B981',
                            visible: (x) => x?.config?.receive && hasPermission(permissionModule.TRANSFER, permissionActions.RECEIVE),
                        },
                        {
                            label: c.delete || 'Delete',
                            icon: 'delete-outline',
                            key: 'delete',
                            color: theme.colors.error,
                            visible: (x) => x?.config?.delete && hasPermission(permissionModule.TRANSFER, permissionActions.DELETE),
                        },
                    ]}
                    onActionPress={handleAction}
                />

                <BottomModal
                    visible={filterVisible}
                    onHide={() => setFilterVisible(false)}
                    title={t.filter || c.filter}
                    onSubmit={applyFilters}
                    onCancel={clearFilters}
                >
                    <CustomDropdown
                        label={t.from_store}
                        placeholder={t.select_store || "Select From Store"}
                        options={storeOptions}
                        value={filters.from_store_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, from_store_id: val as string }))}
                        showClear
                    />
                    <CustomDropdown
                        label={t.to_store}
                        placeholder={t.select_store || "Select To Store"}
                        options={storeOptions}
                        value={filters.to_store_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, to_store_id: val as string }))}
                        showClear
                    />
                    <CustomDropdown
                        label={t.transfer_no || t.transfer_number}
                        placeholder={t.select_transfer || "Select Transfer #"}
                        options={transferOptions}
                        value={filters.transfer_no}
                        onSelect={(val) => setFilters(prev => ({ ...prev, transfer_no: val as string }))}
                        showClear
                    />
                </BottomModal>

                <ConfirmDialog
                    visible={confirmVisible}
                    message={t.transfer_confirm || "Are you sure you want to finalize this transfer?"}
                    onConfirm={handleFinalize}
                    onCancel={() => setConfirmVisible(false)}
                />

                <EditTransferModal
                    visible={modalVisible}
                    onHide={() => setModalVisible(false)}
                    isEdit={isEdit}
                    editTransferId={editTransferId}
                    onSuccess={onRefresh}
                />
            </PageContainer>

        </PermissionGuard>
    );
};

export default TransferListScreen;
