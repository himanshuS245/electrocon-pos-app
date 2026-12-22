import React, { useEffect, useState, useMemo, useCallback } from 'react';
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
    fetchSOReturnList,
    fetchSOReturnStatus,
    approveSOReturnAction,
    rejectSOReturnAction,
    deleteSOReturnAction,
    fetchAllSOReturns,
    clearSalesOrderData,
    selectSOReturnsData,
    selectSOReturnsLoading,
    selectSOReturnsRecords,
    selectSOReturnStatus,
    selectSOReturnsAll,
    selectSOReturnsAllLoading,
} from '../salesOrder/salesOrderSlice';
import { fetchCustomers, selectCustomers } from '../customer/customerSlice';
import { fetchAllStores, selectStoresGrouped } from '../store/storeSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '../financial_year/financialYearSlice';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { Utils } from '@services';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import { ROUTES } from '@constants/route-constants';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';

const SOReturnListScreen: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { hasPermission } = usePermission();

    const l = useSelector(currentScreenLangData('layout'));
    const t = useSelector(currentScreenLangData('sale_return'));
    const c = useSelector(currentScreenLangData('common'));

    const data = useSelector(selectSOReturnsData) || [];
    const loading = useSelector(selectSOReturnsLoading);
    const totalRecords = useSelector(selectSOReturnsRecords) || 0;
    const rawStatuses = useSelector(selectSOReturnStatus) || [];
    const customers = useSelector(selectCustomers) || [];
    const stores = useSelector(selectStoresGrouped) || [];
    const allSOReturns = useSelector(selectSOReturnsAll) || [];
    const allSOReturnsLoading = useSelector(selectSOReturnsAllLoading) || false;
    const fyOptions = useSelector(selectFinancialYearDropdown) || [];

    const [paginationField, setPaginationField] = useState({
        ...DEFAULT_PAGINATION,
        customer_id: null as string | null,
        so_return_id: null as string | null,
        store_id: null as string | null,
        status: 0,
        fy_id: null as string | null,
    });

    const [filterVisible, setFilterVisible] = useState(false);
    const [filters, setFilters] = useState({
        customer_id: null as string | null,
        so_return_id: null as string | null,
        store_id: null as string | null,
        fy_id: null as string | null,
    });
    const [confirmVisible, setConfirmVisible] = useState(false);
    const [confirmType, setConfirmType] = useState<'approve' | 'reject'>('approve');
    const [selectedId, setSelectedId] = useState<number | string | null>(null);

    const statusOptions = useMemo(() => {
        const formatted = rawStatuses?.map((s: any) => ({
            id: s.so_return_status_id,
            name: s.status_name,
        }));
        return Utils.statusTabsCreate(formatted, [{ id: 0, name: "All" }]);
    }, [rawStatuses]);

    const loadData = useCallback(async (params = paginationField) => {
        if (!params.fy_id) return;
        dispatch(setGlobalLoading(true));
        await dispatch(fetchSOReturnList(params));
        dispatch(fetchSOReturnStatus());
        dispatch(setGlobalLoading(false));
    }, [dispatch]);

    useEffect(() => {
        const res = dispatch(fetchFinancialYearDropdown());
        res.then((action: any) => {
            if (fetchFinancialYearDropdown.fulfilled.match(action)) {
                const fyList = action.payload?.data || action.payload || [];
                if (fyList.length > 0) {
                    setPaginationField(prev => ({ ...prev, fy_id: prev.fy_id || fyList[0].fy_id }));
                    setFilters(prev => ({ ...prev, fy_id: prev.fy_id || fyList[0].fy_id }));
                }
            }
        });
    }, [dispatch]);

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            loadData(paginationField);
        }, paginationField.searchValue ? 500 : 0);

        return () => clearTimeout(delayDebounceFn);
    }, [paginationField.searchValue, paginationField.customer_id, paginationField.store_id, paginationField.so_return_id, paginationField.status, paginationField.start_date, paginationField.end_date, paginationField.pageIndex, paginationField.fy_id]);

    const onRefresh = () => {
        loadData(paginationField);
    };

    const handleAction = (key: string, item: any) => {
        setSelectedId(item.so_return_id);
        if (key === 'view') {
            dispatch(clearSalesOrderData());
            router.push(`${ROUTES.MAIN.SORETURNDETAILS}/?id=${item.so_return_id}&mode=view` as any);
        } else if (key === 'edit') {
            dispatch(clearSalesOrderData());
            router.push(`${ROUTES.MAIN.SORETURNDETAILS}/?id=${item.so_return_id}&mode=edit` as any);
        } else if (key === 'delete') {
            handleDelete(item.so_return_id);
        } else if (key === 'approve') {
            setConfirmType('approve');
            setConfirmVisible(true);
        } else if (key === 'reject') {
            setConfirmType('reject');
            setConfirmVisible(true);
        }
    };

    const handleDelete = async (id: number | string) => {
        dispatch(setGlobalLoading(true));
        const res = await dispatch(deleteSOReturnAction(id));
        dispatch(setGlobalLoading(false));

        if (deleteSOReturnAction.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: 'SO Return Deleted Successfully' });
            onRefresh();
        } else {
            Toast.show({ type: 'error', text1: res?.payload as string || 'Failed to delete SO Return' });
        }
    };

    const handleConfirm = async () => {
        if (!selectedId) return;
        let res;
        if (confirmType === 'approve') {
            res = await dispatch(approveSOReturnAction(selectedId));
        } else if (confirmType === 'reject') {
            res = await dispatch(rejectSOReturnAction(selectedId));
        }

        setConfirmVisible(false);
        if (res && (approveSOReturnAction.fulfilled.match(res) || rejectSOReturnAction.fulfilled.match(res))) {
            Toast.show({ type: 'success', text1: `SO Return ${confirmType.charAt(0).toUpperCase() + confirmType.slice(1)}ed Successfully` });
            onRefresh();
        } else {
            Toast.show({ type: 'error', text1: res?.payload as string || `Failed to ${confirmType} SO Return` });
        }
    };

    const fyOptionsFormatted = useMemo(() => fyOptions.map((fy: any) => ({ label: fy.fy_name, value: fy.fy_id })), [fyOptions]);

    const columns: GridField[] = [
        { field: "so_return_number", header: t.so_return_number, isTitle: true, required: true },
        { field: "so_number", header: t.so_number, isSubtitle: true, required: true },
        {
            field: "return_date",
            header: t.return_date,
            body: (rowData) => Utils.DateFormate(rowData?.so_return_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY)
        },
        {
            field: "status",
            header: t.status,
            isHeaderRight: true,
            required: true,
            body: rowData => (
                <Text style={[styles.badge, styles[`badge-${rowData?.config?.severity}` as keyof typeof styles] as any]}>
                    {rowData?.status}
                </Text>
            )
        },
        {field: "customer_name",header: t.customer,body: (rowData) => (<View style={{ flexDirection: 'column', alignItems: 'center' }}><Text>{rowData.customer_name}</Text>{rowData?.phone_no ? <Text> ({rowData?.phone_no})</Text> : null}</View>) },
        {
            field: "store_name",
            header: t.store,
            body: (rowData) => (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Text>{rowData?.store_name}</Text>
                    {rowData?.source === 'ecom' && <Text style={[styles.badge, styles['badge-ecom'] as any, { paddingHorizontal: 6, paddingVertical: 2, fontSize: 10 }]}>Ecom</Text>}
                </View>
            )
        },
        { field: "fy_name", header: c.financial_year || "Financial Year" },
        { field: "sub_total", header: t.sub_total, body: (rowData) => rowData?.sub_total && rowData?.sub_total != "0.00" ? Utils.RupeesDisplay(rowData?.sub_total) : "-" },
        { field: "discount_amt", header: t.discount, body: (rowData) => rowData?.discount_amt && rowData?.discount_amt != "0.00" ? Utils.RupeesDisplay(rowData?.discount_amt) : "-" },
        { field: "total_cgst_amt", header: t.cgst, body: (rowData) => { return Utils.RupeesDisplay(rowData?.total_cgst_amt) } },
        { field: "total_sgst_amt", header: t.sgst, body: (rowData) => { return Utils.RupeesDisplay(rowData?.total_sgst_amt) } },
        { field: "total_igst_amt", header: t.igst, body: (rowData) => { return Utils.RupeesDisplay(rowData?.total_igst_amt) } },
        { field: "total_amount", header: t.total_amt, body: (rowData) => Utils.RupeesDisplay(rowData?.total_amount) },
        { field: "created_name", header: t.created_by },
        { field: "created_on", header: c.created_at, body: (r) => Utils.DateFormate(r.created_on) },
    ];

    const customerOptions = useMemo(() => customers.map((v: any) => ({ label: v.customer_name, value: v.customer_id })), [customers]);
    const soReturnOptions = useMemo(() => allSOReturns.map((p: any) => ({
        label: p.company_name ? `${p.company_name} - ${p.so_return_number}` : p.so_return_number,
        value: p.so_return_id
    })), [allSOReturns]);

    const storeOptions = useMemo(() => {
        let flat: any[] = [];
        stores.forEach((group: any) => {
            group.items.forEach((item: any) => {
                flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
            });
        });
        return flat;
    }, [stores]);

    const onNewPress = () => {
        router.push({ pathname: ROUTES.MAIN.NEWSALEORDERRETURN } as any);
    };

    const onFilterPress = () => {
        setFilters({
            customer_id: paginationField.customer_id,
            so_return_id: paginationField.so_return_id,
            store_id: paginationField.store_id,
            fy_id: paginationField.fy_id,
        });
        setFilterVisible(true);
        dispatch(fetchAllStores());
        dispatch(fetchCustomers());
        dispatch(fetchAllSOReturns());
    };

    const applyFilters = () => {
        setPaginationField(prev => ({
            ...prev,
            customer_id: filters.customer_id,
            so_return_id: filters.so_return_id,
            store_id: filters.store_id,
            fy_id: filters.fy_id,
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    const clearFilters = () => {
        const defaultFy = fyOptions.length > 0 ? (fyOptions[0] as any).fy_id : null;
        const initialFilters = {
            customer_id: null,
            so_return_id: null,
            store_id: null,
            fy_id: defaultFy,
        };
        setFilters(initialFilters);
        setPaginationField(prev => ({
            ...prev,
            ...initialFilters,
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    return (
        <PermissionGuard resource={permissionModule.SALES_RETURN} action={permissionActions.VIEW}>
            <PageContainer title={l.sales_order_return_history || 'Sales Return List'}>
                <CommonDataTable
                    gridName={GRID_NAMES.SALES_ORDER_RETURN_LIST}
                    data={data}
                    totalRecords={totalRecords}
                    loading={loading}
                    gridColumns={columns}
                    onRefresh={onRefresh}
                    searchValue={paginationField.searchValue}
                    onSearchChange={(val) => setPaginationField(prev => ({ ...prev, searchValue: val, pageIndex: 1 }))}
                    onNewPress={onNewPress}
                    newButtonLabel={t.sale_return}
                    showNewButton={hasPermission(permissionModule.SALES_RETURN, permissionActions.ADD)}
                    showFilter={true}
                    onFilterPress={onFilterPress}
                    filterActive={!!(paginationField.customer_id || paginationField.store_id || paginationField.so_return_id || paginationField.fy_id)}
                    onClearFilter={clearFilters}
                    onRefreshClick={onRefresh}
                    showDateRange={true}
                    startDate={paginationField.start_date}
                    endDate={paginationField.end_date}
                    onDateRangeApply={(start, end) => setPaginationField(prev => ({ ...prev, start_date: start, end_date: end, pageIndex: 1 }))}
                    onDateRangeReset={() => setPaginationField(prev => ({ ...prev, start_date: null, end_date: null, pageIndex: 1 }))}
                    statusOptions={statusOptions}
                    activeStatusId={paginationField.status}
                    onStatusChange={(id) => setPaginationField(prev => ({ ...prev, status: Number(id), pageIndex: 1 }))}
                    pagination={{
                        pageIndex: paginationField.pageIndex,
                        pageSize: paginationField.pageSize,
                    }}
                    onPageChange={(page) => setPaginationField(prev => ({ ...prev, pageIndex: page }))}
                    cardActions={[
                        {
                            label: c.view || 'View',
                            icon: 'eye-outline',
                            key: 'view',
                            visible: (x) => x?.config?.view && hasPermission(permissionModule.SALES_RETURN, permissionActions.VIEW),
                        },
                        {
                            label: c.edit || 'Edit',
                            icon: 'pencil-outline',
                            key: 'edit',
                            visible: (x) => x?.config?.edit && hasPermission(permissionModule.SALES_RETURN, permissionActions.EDIT),
                        },
                        {
                            label: t.approve || 'Approve',
                            icon: 'check-circle-outline',
                            key: 'approve',
                            color: '#10B981',
                            visible: (x) => x?.config?.approve && hasPermission(permissionModule.SALES_RETURN, permissionActions.APPROVE),
                        },
                        {
                            label: c.delete || 'Delete',
                            icon: 'delete-outline',
                            key: 'delete',
                            color: '#EF4444',
                            visible: (x) => x?.config?.delete && hasPermission(permissionModule.SALES_RETURN, permissionActions.DELETE),
                        },
                        {
                            label: c.reject || 'Reject',
                            icon: 'close-circle-outline',
                            key: 'reject',
                            color: '#EF4444',
                            visible: (x) => x?.config?.reject && hasPermission(permissionModule.SALES_RETURN, permissionActions.NOTAPPROVE),
                        },
                    ]}
                    onActionPress={handleAction}
                />

                <BottomModal
                    visible={filterVisible}
                    onHide={() => setFilterVisible(false)}
                    title={c.filter}
                    onSubmit={applyFilters}
                    onCancel={clearFilters}
                >
                    <CustomDropdown
                        label={c?.financial_year || 'Financial Year'}
                        placeholder={c?.select_fy || 'Select FY'}
                        options={fyOptionsFormatted}
                        value={filters.fy_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, fy_id: val as string | null }))}
                        searchable
                    />
                    <CustomDropdown
                        label={t.customer}
                        placeholder={t.select_customer}
                        options={customerOptions}
                        value={filters.customer_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, customer_id: val }))}
                        showClear={true}
                    />
                    <CustomDropdown
                        label={t.store}
                        placeholder={t.select_store}
                        options={storeOptions}
                        value={filters.store_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, store_id: val }))}
                        showClear={true}
                    />
                    <CustomDropdown
                        label={t.sale_return}
                        placeholder={t.select_sales_return || 'Select SO Return'}
                        options={soReturnOptions}
                        loading={allSOReturnsLoading}
                        value={filters.so_return_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, so_return_id: val }))}
                        showClear={true}
                    />
                </BottomModal>

                <ConfirmDialog
                    visible={confirmVisible}
                    type="confirm"
                    message={confirmType === 'approve' ? t.approve_so_return : t.reject_so_return || "Are you sure you want to reject this SO Return?"}
                    onConfirm={handleConfirm}
                    onCancel={() => setConfirmVisible(false)}
                />
            </PageContainer>
        </PermissionGuard>
    );
};

export default SOReturnListScreen;
