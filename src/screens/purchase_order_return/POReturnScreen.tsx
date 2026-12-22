import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter, useFocusEffect } from 'expo-router';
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
    fetchPOReturnList,
    fetchPOReturnStatus,
    approvePOReturnAction,
    rejectPOReturnAction,
    deletePOReturnAction,
    fetchAllPOReturns,
    clearPurchaseOrderData,
    po_return_list,
    po_return_list_loading,
    po_return_list_record,
    po_return_status,
    all_po_return,
    all_po_return_loading,
} from '../purchaseOrder/purchaseOrderSlice';
import { getAllVendors, vendors_list } from '../vendor/vendorSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '../financial_year/financialYearSlice';
import { user_company, getDefaultCompany } from '../user/userSlice';
import { fetchAllStores, selectStoresGrouped } from '../store/storeSlice';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { Utils } from '@services';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import { ROUTES } from '@constants/route-constants';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';

const POReturnScreen: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { hasPermission } = usePermission();

    const t = useSelector(currentScreenLangData('purchase_return'));
    const c = useSelector(currentScreenLangData('common'));

    const data = useSelector(po_return_list) || [];
    const loading = useSelector(po_return_list_loading);
    const totalRecords = useSelector(po_return_list_record) || 0;
    const rawStatuses = useSelector(po_return_status) || [];
    const vendors = useSelector(vendors_list) || [];
    const stores = useSelector(selectStoresGrouped) || [];
    const allPOReturns = useSelector(all_po_return) || [];
    const allPOReturnsLoading = useSelector(all_po_return_loading) || [];
    const fyDropdownData = useSelector(selectFinancialYearDropdown) || [];

    const [paginationField, setPaginationField] = useState({
        ...DEFAULT_PAGINATION,
        vendor_id: null as string | null,
        po_return_id: null as string | null,
        store_id: null as string | null,
        fy_id: null as string | null,
        status: 0,
    });

    const [filterVisible, setFilterVisible] = useState(false);
    const [filters, setFilters] = useState({
        vendor_id: null as string | null,
        po_return_id: null as string | null,
        store_id: null as string | null,
        fy_id: null as string | null,
    });
    const [confirmVisible, setConfirmVisible] = useState(false);
    const [confirmType, setConfirmType] = useState<'approve' | 'reject'>('approve');
    const [selectedId, setSelectedId] = useState<number | string | null>(null);

    const statusOptions = useMemo(() => {
        const formatted = rawStatuses?.map((s: any) => ({
            id: s.po_return_status_id,
            name: s.status_name,
        }));
        return Utils.statusTabsCreate(formatted, [{ id: 0, name: "All" }]);
    }, [rawStatuses]);

    const loadData = useCallback(async (params = paginationField) => {
        if (!params.fy_id) return;
        
        await dispatch(fetchPOReturnList(params));
        dispatch(fetchPOReturnStatus());
        
    }, [dispatch]);

    useEffect(() => {
        dispatch(getDefaultCompany());
        dispatch(fetchAllStores());
        dispatch(fetchFinancialYearDropdown());

        const init = async () => {
            const user = await Utils.getStoredUser();
            const defaultComp = user?.default_company_id ? user.default_company_id : null;
            setPaginationField(prev => ({ ...prev, company_id: defaultComp }));
            setFilters(prev => ({ ...prev, company_id: defaultComp }));
        };
        init();
    }, []);

    useEffect(() => {
        if (fyDropdownData.length > 0 && !paginationField.fy_id) {
            const defaultFy = fyDropdownData[0].fy_id;
            setPaginationField(prev => ({ ...prev, fy_id: defaultFy }));
            setFilters(prev => ({ ...prev, fy_id: defaultFy }));
        }
    }, [fyDropdownData]);

    useFocusEffect(
        useCallback(() => {
            const delayDebounceFn = setTimeout(() => {
                loadData(paginationField);
            }, paginationField.searchValue ? 500 : 0);

            return () => clearTimeout(delayDebounceFn);
        }, [paginationField.searchValue, paginationField.vendor_id, paginationField.store_id, paginationField.po_return_id, paginationField.fy_id, paginationField.status, paginationField.start_date, paginationField.end_date, paginationField.pageIndex])
    );

    const onRefresh = () => {
        loadData(paginationField);
    };

    const handleAction = (key: string, item: any) => {
        setSelectedId(item.po_return_id);
        if (key === 'view') {
            dispatch(clearPurchaseOrderData());
            router.push(`${ROUTES.MAIN.PURCHASE_RETURN_FORM}/?id=${item.po_return_id}&mode=view` as any);
        } else if (key === 'edit') {
            dispatch(clearPurchaseOrderData());
            router.push(`${ROUTES.MAIN.PURCHASE_RETURN_FORM}/?id=${item.po_return_id}&mode=edit` as any);
        } else if (key === 'delete') {
            handleDelete(item.po_return_id);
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
        const res = await dispatch(deletePOReturnAction(id));
        dispatch(setGlobalLoading(false));

        if (deletePOReturnAction.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: 'PO Return Deleted Successfully' });
            onRefresh();
        } else {
            Toast.show({ type: 'error', text1: res?.payload as string || 'Failed to delete PO Return' });
        }
    };

    const handleConfirm = async () => {
        if (!selectedId) return;
        let res;
        if (confirmType === 'approve') {
            res = await dispatch(approvePOReturnAction(selectedId));
        } else if (confirmType === 'reject') {
            res = await dispatch(rejectPOReturnAction(selectedId));
        }

        setConfirmVisible(false);
        if (res && (approvePOReturnAction.fulfilled.match(res) || rejectPOReturnAction.fulfilled.match(res))) {
            Toast.show({ type: 'success', text1: `PO Return ${confirmType.charAt(0).toUpperCase() + confirmType.slice(1)}ed Successfully` });
            onRefresh();
        } else {
            Toast.show({ type: 'error', text1: res?.payload as string || `Failed to ${confirmType} PO Return` });
        }
    };

    const columns: GridField[] = [
        { field: "po_return_number", header: t.po_return_number, isTitle: true, required: true },
        { field: "po_number", header: t.po_number, isSubtitle: true, required: true },
        {
            field: "po_return_date",
            header: t.return_date,
            body: (rowData) => Utils.DateFormate(rowData.po_return_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY)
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
        { field: "vendor_name", header: t.vendor },
        { field: "store_name", header: t.store },
        { field: "fy_name", header: c.financial_year || "Financial Year" },
        { field: "sub_total", header: t.sub_total, body: (rowData) => Utils.RupeesDisplay(rowData?.sub_total) },
        { field: "discount_amt", header: t.discount, body: (rowData) => Utils.RupeesDisplay(rowData?.discount_amt) },
        { field: "total_cgst_amt", header: t.cgst, body: (rowData) => Utils.RupeesDisplay(rowData?.total_cgst_amt) },
        { field: "total_sgst_amt", header: t.sgst, body: (rowData) => Utils.RupeesDisplay(rowData?.total_sgst_amt) },
        { field: "total_igst_amt", header: t.igst, body: (rowData) => Utils.RupeesDisplay(rowData?.total_igst_amt) },
        { field: "total_amount", header: t.total_amt, body: (rowData) => Utils.RupeesDisplay(rowData?.total_amount) },
        { field: "created_name", header: t.created_by },
        { field: "created_on", header: c.created_at, body: (r) => Utils.DateFormate(r.created_on) },
    ];

    const vendorOptions = useMemo(() => vendors.map((v: any) => ({ label: v.vendor_name, value: v.vendor_id })), [vendors]);
    const poReturnOptions = useMemo(() => allPOReturns.map((p: any) => ({
        label: p.company_name ? `${p.company_name} - ${p.po_return_number}` : p.po_return_number,
        value: p.po_return_id
    })), [allPOReturns]);

    const storeOptions = useMemo(() => {
        let flat: any[] = [];
        stores.forEach((group: any) => {
            group.items.forEach((item: any) => {
                flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
            });
        });
        return flat;
    }, [stores]);
    const fyOptions = useMemo(() => fyDropdownData.map((f: any) => ({ label: f.fy_name, value: f.fy_id })), [fyDropdownData]);

    const onNewPress = () => {
        router.push({ pathname: ROUTES.MAIN.NEW_PURCHASE_RETURN } as any);
    };

    const onFilterPress = () => {
        setFilters({
            vendor_id: paginationField.vendor_id,
            po_return_id: paginationField.po_return_id,
            store_id: paginationField.store_id,
            fy_id: paginationField.fy_id,
        });
        setFilterVisible(true);
        dispatch(fetchAllStores());
        dispatch(getAllVendors());
        dispatch(fetchAllPOReturns());
    };

    const applyFilters = () => {
        setPaginationField(prev => ({
            ...prev,
            vendor_id: filters.vendor_id,
            po_return_id: filters.po_return_id,
            store_id: filters.store_id,
            fy_id: filters.fy_id,
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    const clearFilters = () => {
        const defaultFy = fyDropdownData.length > 0 ? fyDropdownData[0].fy_id : null;
        const initialFilters = {
            vendor_id: null,
            po_return_id: null,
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
        <PermissionGuard resource={permissionModule.PURCHASE_RETURN} action={permissionActions.VIEW}>
            <PageContainer title={t.po_return_receipt}>
                <CommonDataTable
                    gridName={GRID_NAMES.PURCHASE_ORDER_RETURN_LIST}
                    data={data}
                    totalRecords={totalRecords}
                    loading={loading}
                    gridColumns={columns}
                    onRefresh={onRefresh}
                    searchValue={paginationField.searchValue}
                    onSearchChange={(val) => setPaginationField(prev => ({ ...prev, searchValue: val, pageIndex: 1 }))}
                    onNewPress={onNewPress}
                    newButtonLabel={t.purchase_return}
                    showNewButton={hasPermission(permissionModule.PURCHASE_RETURN, permissionActions.ADD)}
                    showFilter={true}
                    onFilterPress={onFilterPress}
                    filterActive={!!(paginationField.vendor_id || paginationField.store_id || paginationField.po_return_id)}
                    onClearFilter={clearFilters}
                    onRefreshClick={onRefresh}
                    showDateRange={true}
                    startDate={paginationField.start_date}
                    endDate={paginationField.end_date}
                    onDateRangeApply={(start, end) => setPaginationField(prev => ({ ...prev, start_date: start, end_date: end, pageIndex: 1 }))}
                    onDateRangeReset={() => setPaginationField(prev => ({ ...prev, start_date: null, end_date: null, pageIndex: 1 }))}
                    statusOptions={statusOptions}
                    activeStatusId={paginationField.status}
                    onStatusChange={(id) => setPaginationField(prev => ({ ...prev, status: id as any, pageIndex: 1 }))}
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
                            visible: (x) => x?.config?.view && hasPermission(permissionModule.PURCHASE_RETURN, permissionActions.VIEW),
                        },
                        {
                            label: c.edit || 'Edit',
                            icon: 'pencil-outline',
                            key: 'edit',
                            visible: (x) => x?.config?.edit && hasPermission(permissionModule.PURCHASE_RETURN, permissionActions.EDIT),
                        },
                        {
                            label: t.approve || 'Approve',
                            icon: 'check-circle-outline',
                            key: 'approve',
                            color: '#10B981',
                            visible: (x) => x?.config?.approve && hasPermission(permissionModule.PURCHASE_RETURN, permissionActions.APPROVE),
                        },
                        {
                            label: c.delete || 'Delete',
                            icon: 'delete-outline',
                            key: 'delete',
                            color: '#EF4444',
                            visible: (x) => x?.config?.delete && hasPermission(permissionModule.PURCHASE_RETURN, permissionActions.DELETE),
                        },
                        {
                            label: c.reject || 'Reject',
                            icon: 'close-circle-outline',
                            key: 'reject',
                            color: '#EF4444',
                            visible: (x) => x?.config?.reject && hasPermission(permissionModule.PURCHASE_RETURN, permissionActions.NOTAPPROVE),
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
                        label={t.vendor}
                        placeholder={t.select_vendor}
                        options={vendorOptions}
                        value={filters.vendor_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, vendor_id: val }))}
                        showClear={true}
                        searchable={true}
                    />
                    <CustomDropdown
                        label={t.store}
                        placeholder={t.select_store}
                        options={storeOptions}
                        value={filters.store_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, store_id: val }))}
                        showClear={true}
                        searchable={true}
                    />
                    <CustomDropdown
                        label={c.financial_year || "Financial Year"}
                        placeholder={c.select_financial_year || "Select Financial Year"}
                        options={fyOptions}
                        value={filters.fy_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, fy_id: val }))}
                        showClear={true}
                        searchable={true}
                    />
                    <CustomDropdown
                        label={t.purchase_return}
                        placeholder={t.select_purchase_return || 'Select PO Return'}
                        options={poReturnOptions}
                        loading={allPOReturnsLoading as boolean}
                        value={filters.po_return_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, po_return_id: val }))}
                        showClear={true}
                        searchable={true}
                    />
                </BottomModal>

                <ConfirmDialog
                    visible={confirmVisible}
                    type="confirm"
                    message={confirmType === 'approve' ? t.approve_po_return : t.reject_po_return || "Are you sure you want to reject this PO Return?"}
                    onConfirm={handleConfirm}
                    onCancel={() => setConfirmVisible(false)}
                />
            </PageContainer>
        </PermissionGuard>
    );
};

export default POReturnScreen;
