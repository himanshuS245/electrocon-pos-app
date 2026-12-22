import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import Toast from 'react-native-toast-message';
import {
    AppDispatch,
    RootState,
    currentScreenLangData,
    setGlobalLoading,
} from '@store';
import {
    getMslStatus,
    getMslPaginated,
    deleteMsl,
    updateMslStatusThunk,
    generateReorderFromMsl,
    select_msl_status,
    select_msl_paginated,
    select_msl_pagi_records,
    select_msl_pagi_loading,
} from './mslSlice';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import { ROUTES } from '@constants/route-constants';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { Utils } from '@/src/services';
import usePermission from '@/src/hooks/use-permission';
import PermissionGuard from '@/src/components/PermissionGuard';
import CommonDataTable, { GridField, CardAction } from '@components/CommonDataTable';
import PageContainer from '@components/PageContainer';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import ConfirmDialog from '@components/ConfirmDialog';
import { AppText as Text } from '@components/AppText';
import { inventoryStyles as styles } from '@/src/styles/inventory-styles';
import { fetchAllStores, selectStoresGrouped } from '../store/storeSlice';
import { getAllVendors, vendors_list } from '../vendor/vendorSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '../financial_year/financialYearSlice';
import MslFormModal from './MslFormModal';

const MSL_STATUS_IDS = { DRAFT: 1, APPROVED: 2, SENT: 3 };

const MslScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const { hasPermission } = usePermission();

    const t = useSelector(currentScreenLangData('msl')) as any;
    const c = useSelector(currentScreenLangData('common')) as any;

    const mslData = useSelector(select_msl_paginated) || [];
    const totalRecords = useSelector(select_msl_pagi_records) || 0;
    const loading = useSelector(select_msl_pagi_loading);
    const rawStatuses = useSelector(select_msl_status) || [];

    const stores = useSelector(selectStoresGrouped) || [];
    const vendors = useSelector(vendors_list) || [];
    const fyOptions = useSelector(selectFinancialYearDropdown) || [];

    // ── Pagination ──────────────────────────────────────────────────────────
    const [paginationField, setPaginationField] = useState({
        ...DEFAULT_PAGINATION,
        company_id: null as string | null,
        store_id: null as string | null,
        vendor_id: null as string | null,
        status_id: 0,
        fy_id: null as string | null,
    });

    // ── Filter modal state ──────────────────────────────────────────────────
    const [filterVisible, setFilterVisible] = useState(false);
    const [filters, setFilters] = useState({
        store_id: null as string | null,
        vendor_id: null as string | null,
        fy_id: null as string | null,
    });

    // ── Form modal state (create / edit) ───────────────────────────────────
    const [formVisible, setFormVisible] = useState(false);
    const [isEdit, setIsEdit] = useState(false);
    const [editMslId, setEditMslId] = useState<string | number | null>(null);

    // ── Confirm generate PO dialog ─────────────────────────────────────────
    const [confirmPoVisible, setConfirmPoVisible] = useState(false);
    const pendingMslId = useRef<string | number | null>(null);

    // ── Load data ──────────────────────────────────────────────────────────
    const loadData = useCallback(async (params = paginationField) => {
        dispatch(setGlobalLoading(true));
        await dispatch(getMslPaginated(params));
        dispatch(setGlobalLoading(false));
    }, [dispatch]);

    useEffect(() => {
        dispatch(getMslStatus());
        dispatch(fetchAllStores());
        dispatch(getAllVendors());
        dispatch(fetchFinancialYearDropdown());
        loadData();
    }, [dispatch]);

    useEffect(() => {
        const delay = paginationField.searchValue ? 500 : 0;
        const timer = setTimeout(() => loadData(paginationField), delay);
        return () => clearTimeout(timer);
    }, [
        paginationField.pageIndex,
        paginationField.searchValue,
        paginationField.status_id,
        paginationField.store_id,
        paginationField.vendor_id,
        paginationField.fy_id,
        paginationField.start_date,
        paginationField.end_date,
    ]);

    const onRefresh = () => loadData(paginationField);

    // ── Status tabs ────────────────────────────────────────────────────────
    const statusOptions = useMemo(() => {
        const formatted = rawStatuses.map((s: any) => ({
            id: s.msl_status_id,
            name: s.status_name,
            count: s.count,
        }));
        return Utils.statusTabsCreate(formatted, [{ id: 0, name: t.all || 'All' }]);
    }, [rawStatuses, t.all]);

    // ── Store flat options for filter ──────────────────────────────────────
    const storeOptions = useMemo(() => {
        const flat: any[] = [];
        stores.forEach((group: any) => {
            (group.items || []).forEach((item: any) => {
                flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
            });
        });
        return flat;
    }, [stores]);

    const vendorOptions = useMemo(() =>
        (vendors || []).map((v: any) => ({ label: v.vendor_name, value: v.vendor_id })),
        [vendors]
    );

    const fyDropdownOptions = useMemo(() =>
        (fyOptions || []).map((fy: any) => ({ label: fy.fy_name, value: fy.fy_id })),
        [fyOptions]
    );

    // ── Actions ────────────────────────────────────────────────────────────
    const handleNewPress = () => {
        setIsEdit(false);
        setEditMslId(null);
        setFormVisible(true);
    };

    const handleEdit = (item: any) => {
        setIsEdit(true);
        setEditMslId(item.msl_id);
        setFormVisible(true);
    };

    const handleDelete = async (item: any) => {
        const res = await dispatch(deleteMsl(item.msl_id));
        if (deleteMsl.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: t.msl_deleted_success || 'MSL deleted successfully' });
            onRefresh();
        } else {
            Toast.show({ type: 'error', text1: (res.payload as string) || 'Failed to delete MSL' });
        }
    };

    const handleApprove = async (item: any) => {
        const res = await dispatch(updateMslStatusThunk({ msl_id: item.msl_id, msl_status_id: MSL_STATUS_IDS.APPROVED }));
        if (updateMslStatusThunk.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: t.msl_approved_success || 'MSL approved successfully' });
            onRefresh();
        } else {
            Toast.show({ type: 'error', text1: (res.payload as string) || 'Failed to approve MSL' });
        }
    };

    const handleGeneratePo = (item: any) => {
        pendingMslId.current = item.msl_id;
        setConfirmPoVisible(true);
    };

    const handleGeneratePoConfirm = async () => {
        if (!pendingMslId.current) return;
        const res = await dispatch(generateReorderFromMsl({ msl_id: pendingMslId.current, po_status_name: 'Draft' }));
        setConfirmPoVisible(false);
        if (generateReorderFromMsl.fulfilled.match(res)) {
            const poNumber = (res.payload as any)?.data?.po_number || '';
            Toast.show({
                type: 'success',
                text1: t.po_created || 'PO Created',
                text2: `${t.po_created_success || 'Purchase Order created successfully!'} ${poNumber ? `(${poNumber})` : ''}`.trim(),
            });
            onRefresh();
        } else {
            Toast.show({ type: 'error', text1: (res.payload as string) || 'Failed to generate PO' });
        }
    };

    const handleAction = async (key: string, item: any) => {
        if (key === 'edit') handleEdit(item);
        else if (key === 'delete') await handleDelete(item);
        else if (key === 'approve') await handleApprove(item);
        else if (key === 'generate_po') handleGeneratePo(item);
    };

    // ── Table columns ──────────────────────────────────────────────────────
    const columns: GridField[] = [
        {
            field: 'msl_seq',
            header: t.msl_number || 'MSL #',
            required: true,
            isTitle: true,
            body: (rowData: any) => {
                const year = rowData.created_on
                    ? new Date(rowData.created_on).getFullYear()
                    : new Date().getFullYear();
                const seq = String(rowData.msl_seq || 0).padStart(4, '0');
                return `MSL-${year}-${seq}`;
            },
        },
        {
            field: 'product_variant_name',
            header: t.product_variant || 'Product Variant',
            required: true,
            isSubtitle: true,
        },
        { field: 'store_name', header: t.store || 'Store' },
        { field: 'fy_name', header: t.financial_year || 'Financial Year' },
        { field: 'vendor_name', header: t.vendor || 'Vendor' },
        {
            field: 'reorder_level',
            header: t.reorder_level || 'Reorder Level',
            body: (r: any) => Number(r.reorder_level || 0).toFixed(2),
        },
        {
            field: 'reorder_qty',
            header: t.reorder_qty || 'Reorder Qty',
            body: (r: any) => Number(r.reorder_qty || 0).toFixed(2),
        },
        {
            field: 'store_stock_qty',
            header: t.current_stock || 'Current Stock',
            body: (r: any) => {
                const isLow = Number(r.store_stock_qty || 0) <= Number(r.reorder_level || 0);
                const qty = r.store_stock_qty != null ? Number(r.store_stock_qty).toFixed(2) : '0.00';
                return (
                    <Text style={{ color: isLow ? '#EF4444' : '#10B981', fontWeight: '700' }}>
                        {qty}
                    </Text>
                );
            },
        },
        {
            field: 'msl_status_id',
            header: t.status || 'Status',
            required: true,
            isHeaderRight: true,
            body: (rowData: any) => {
                const severityMap: Record<number, string> = { 1: '1', 2: '2', 3: '4' };
                const s = severityMap[rowData.msl_status_id] || '1';
                return (
                    <Text style={[(styles as any)[`badge-${s}`], styles.badge]}>
                        {rowData.status_name}
                    </Text>
                );
            },
        },
        { field: 'created_name', header: t.created_by || 'Created By' },
        {
            field: 'created_on',
            header: t.created_at || 'Created At',
            body: (r: any) => Utils.DateFormate(r.created_on),
        },
    ];

    // ── Card actions ──────────────────────────────────────────────────────
    const cardActions: CardAction[] = [
        {
            label: c.edit || 'Edit',
            icon: 'pencil-outline',
            key: 'edit',
            visible: (x: any) =>
                x.msl_status_id === MSL_STATUS_IDS.DRAFT &&
                hasPermission(permissionModule.MSL, permissionActions.EDIT),
        },
        {
            label: t.approve || 'Approve',
            icon: 'check-decagram-outline',
            key: 'approve',
            color: '#10B981',
            visible: (x: any) =>
                x.msl_status_id === MSL_STATUS_IDS.DRAFT &&
                hasPermission(permissionModule.MSL, permissionActions.APPROVE),
        },
        {
            label: t.generate_po || 'Generate PO',
            icon: 'file-document-plus-outline',
            key: 'generate_po',
            color: '#6366F1',
            visible: (x: any) =>
                (x.msl_status_id === MSL_STATUS_IDS.APPROVED || x.msl_status_id === MSL_STATUS_IDS.SENT),
        },
        {
            label: c.delete || 'Delete',
            icon: 'delete-outline',
            key: 'delete',
            color: '#EF4444',
            visible: (x: any) =>
                x.msl_status_id === MSL_STATUS_IDS.DRAFT &&
                hasPermission(permissionModule.MSL, permissionActions.DELETE),
        },
    ];

    // ── Filter logic ───────────────────────────────────────────────────────
    const openFilter = () => {
        setFilters({
            store_id: paginationField.store_id,
            vendor_id: paginationField.vendor_id,
            fy_id: paginationField.fy_id,
        });
        setFilterVisible(true);
    };

    const applyFilters = () => {
        setPaginationField(prev => ({
            ...prev,
            store_id: filters.store_id,
            vendor_id: filters.vendor_id,
            fy_id: filters.fy_id,
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    const clearFilters = () => {
        const reset = { store_id: null, vendor_id: null, fy_id: null };
        setFilters(reset);
        setPaginationField(prev => ({
            ...prev,
            ...reset,
            searchValue: '',
            start_date: null,
            end_date: null,
            status_id: 0,
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    const isFilterActive = useMemo(() =>
        paginationField.store_id !== null ||
        paginationField.vendor_id !== null ||
        paginationField.fy_id !== null ||
        paginationField.start_date !== null ||
        paginationField.end_date !== null ||
        paginationField.searchValue !== '',
        [paginationField]
    );

    return (
        <PermissionGuard resource={permissionModule.MSL} action={permissionActions.VIEW}>
            <PageContainer title={t.minimum_stock_limit || 'Minimum Stock Limit (MSL)'}>
                <CommonDataTable
                    gridName={GRID_NAMES.MSL_LIST}
                    data={mslData}
                    totalRecords={totalRecords}
                    loading={loading}
                    gridColumns={columns}
                    onRefresh={onRefresh}
                    searchValue={paginationField.searchValue}
                    onSearchChange={(val) => setPaginationField(prev => ({ ...prev, searchValue: val, pageIndex: 1 }))}
                    onNewPress={handleNewPress}
                    newButtonLabel={t.new_msl || 'New MSL'}
                    showNewButton={hasPermission(permissionModule.MSL, permissionActions.ADD)}
                    showFilter={true}
                    onFilterPress={openFilter}
                    filterActive={isFilterActive}
                    onClearFilter={clearFilters}
                    showDateRange={true}
                    startDate={paginationField.start_date}
                    endDate={paginationField.end_date}
                    onDateRangeApply={(start, end) => setPaginationField(prev => ({ ...prev, start_date: start, end_date: end, pageIndex: 1 }))}
                    onDateRangeReset={() => setPaginationField(prev => ({ ...prev, start_date: null, end_date: null, pageIndex: 1 }))}
                    statusOptions={statusOptions}
                    activeStatusId={paginationField.status_id}
                    onStatusChange={(id) => setPaginationField(prev => ({ ...prev, status_id: Number(id), pageIndex: 1 }))}
                    pagination={{
                        pageIndex: paginationField.pageIndex,
                        pageSize: paginationField.pageSize,
                    }}
                    onPageChange={(page) => setPaginationField(prev => ({ ...prev, pageIndex: page }))}
                    cardActions={cardActions}
                    onActionPress={handleAction}
                    onRefreshClick={onRefresh}
                />

                {/* ── Filter Bottom Modal ────────────────────────────────── */}
                <BottomModal
                    visible={filterVisible}
                    onHide={() => setFilterVisible(false)}
                    title={c.filter || 'Filter'}
                    onSubmit={applyFilters}
                    onCancel={clearFilters}
                >
                    <View style={{ gap: 10 }}>
                        <CustomDropdown
                            label={t.store || 'Store'}
                            placeholder={t.select_store || 'Select Store'}
                            options={storeOptions}
                            value={filters.store_id}
                            onSelect={(val) => setFilters(prev => ({ ...prev, store_id: val }))}
                            showClear={true}
                            searchable={true}
                            dense={true}
                            containerStyle={{ marginVertical: 0, width: '100%' }}
                            style={{ height: 38, width: '100%' }}
                        />
                        <CustomDropdown
                            label={t.vendor || 'Vendor'}
                            placeholder={t.select_vendor || 'Select Vendor'}
                            options={vendorOptions}
                            value={filters.vendor_id}
                            onSelect={(val) => setFilters(prev => ({ ...prev, vendor_id: val }))}
                            showClear={true}
                            searchable={true}
                            dense={true}
                            containerStyle={{ marginVertical: 0, width: '100%' }}
                            style={{ height: 38, width: '100%' }}
                        />
                        <CustomDropdown
                            label={t.financial_year || 'Financial Year'}
                            placeholder={t.select_fy || 'Select Financial Year'}
                            options={fyDropdownOptions}
                            value={filters.fy_id}
                            onSelect={(val) => setFilters(prev => ({ ...prev, fy_id: val }))}
                            showClear={true}
                            searchable={false}
                            dense={true}
                            containerStyle={{ marginVertical: 0, width: '100%' }}
                            style={{ height: 38, width: '100%' }}
                        />
                    </View>
                </BottomModal>

                {/* ── Create / Edit Form Modal ──────────────────────────── */}
                <MslFormModal
                    visible={formVisible}
                    onHide={(refreshed) => {
                        setFormVisible(false);
                        if (refreshed) onRefresh();
                    }}
                    isEdit={isEdit}
                    mslId={editMslId}
                />

                {/* ── Confirm Generate PO ───────────────────────────────── */}
                <ConfirmDialog
                    visible={confirmPoVisible}
                    message={t.generate_po_confirm || 'Generate a Draft Purchase Order from this MSL record?'}
                    onConfirm={handleGeneratePoConfirm}
                    onCancel={() => setConfirmPoVisible(false)}
                    type="confirm"
                />
            </PageContainer>
        </PermissionGuard>
    );
};

export default MslScreen;
