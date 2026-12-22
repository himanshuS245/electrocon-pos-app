import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter, useFocusEffect } from 'expo-router';
import Toast from 'react-native-toast-message';
import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import {
    GetPaymentList,
    GetPRStatus,
    DeletePR,
    CompletePR,
    payment_list,
    payment_list_records,
    payment_list_loading,
    pr_status,
} from './payment_receiptSlice';
import { fetchAllStores, selectStoresGrouped } from '../store/storeSlice';
import { GetGrnDistinct, grn_distinct } from '../grn/grnSlice';
import { fetchAllSalesOrders, selectSalesOrders } from '../salesOrder/salesOrderSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@/src/screens/financial_year/financialYearSlice';
import { Utils } from '@services';
import { theme } from '@theme';
import { inventoryStyles } from '@styles/inventory-styles';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { GRID_NAMES, DEFAULT_PAGINATION, paymentModes, paymentTypeJournalVoucher } from '@constants/common-constants';
import { ROUTES } from '@constants/route-constants';
import usePermission from '@/src/hooks/use-permission';
import PermissionGuard from '@/src/components/PermissionGuard';

function PaymentReceiptScreen() {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { hasPermission } = usePermission();

    const t = useSelector(currentScreenLangData("payment_receipt")) as any;
    const c = useSelector(currentScreenLangData("common")) as any;

    const prList = useSelector(payment_list) || [];
    const totalRecords = useSelector(payment_list_records) || 0;
    const loading = useSelector(payment_list_loading);
    const prStatusList = useSelector(pr_status) || [];
    const stores = useSelector(selectStoresGrouped) || [];
    const grnList = useSelector(grn_distinct) || [];
    const soList = useSelector(selectSalesOrders) || [];
    const fyDropdownData = useSelector(selectFinancialYearDropdown) || [];

    const [paginationField, setPaginationField] = useState({
        ...DEFAULT_PAGINATION,
        store_id: null as string | null,
        status: 0,
        grn_number: null as string | null,
        so_number: null as string | null,
        payment_mode: "" as string,
        payment_type: "" as string,
        fy_id: null as string | null,
    });

    const [filterVisible, setFilterVisible] = useState(false);
    const [filters, setFilters] = useState({
        store_id: null as string | null,
        grn_number: null as string | null,
        so_number: null as string | null,
        payment_mode: "" as string,
        payment_type: "" as string,
        fy_id: null as string | null,
    });

    const loadData = useCallback(async (params = paginationField) => {
        dispatch(GetPaymentList(params));
        dispatch(GetPRStatus());
    }, [dispatch]);

    useEffect(() => {
        dispatch(fetchFinancialYearDropdown());
    }, [dispatch]);

    useEffect(() => {
        if (fyDropdownData.length > 0) {
            if (paginationField.fy_id === null) {
                setPaginationField(prev => ({ ...prev, fy_id: fyDropdownData[0].fy_id }));
            }
            if (filters.fy_id === null) {
                setFilters(prev => ({ ...prev, fy_id: paginationField.fy_id ?? fyDropdownData[0].fy_id }));
            }
        }
    }, [fyDropdownData, paginationField.fy_id]);

    useFocusEffect(
        useCallback(() => {
            if (paginationField.fy_id === null) return;
            loadData(paginationField);
        }, [loadData, paginationField])
    );

    const onRefresh = () => {
        loadData(paginationField);
    };

    const handleDelete = async (id: string) => {
        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(DeletePR(id));
            if (DeletePR.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Payment Receipt deleted successfully' });
                onRefresh();
            } else {
                Toast.show({ type: 'error', text1: String(res.payload || 'Failed to delete') });
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const handlePay = async (id: string) => {
        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(CompletePR(id));
            if (CompletePR.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Payment marked as Paid' });
                onRefresh();
            } else {
                Toast.show({ type: 'error', text1: String(res.payload || 'Failed to complete payment') });
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const handleAction = (key: string, item: any) => {
        if (key === 'view') {
            router.push({ pathname: ROUTES.MAIN.NEWPAYMENTRECEEIPT as any, params: { id: item.payment_id, mode: 'view' } });
        } else if (key === 'edit') {
            router.push({ pathname: ROUTES.MAIN.NEWPAYMENTRECEEIPT as any, params: { id: item.payment_id, mode: 'edit' } });
        } else if (key === 'delete') {
            handleDelete(item.payment_id);
        } else if (key === 'pay') {
            handlePay(item.payment_id);
        }
    };

    const columns: GridField[] = [
        { field: "reference_number", header: (t.reference || 'Reference') + '#', required: true, isTitle: true },
        {
            field: "payment_date",
            header: t.payment_date || 'Date',
            isSubtitle: true,
            body: (rowData) => Utils.DateFormate(rowData.payment_date, "DD/MM/YYYY")
        },
        {
            field: "pr_status_name",
            header: t.status || 'Status',
            required: true,
            isHeaderRight: true,
            body: (rowData) => (
                <View>
                    <Text style={[inventoryStyles.badge, (inventoryStyles as any)[`badge-${rowData?.config?.severity}`] || inventoryStyles[`badge-1`]]}>
                        {rowData.pr_status_name || "—"}
                    </Text>
                </View>
            )
        },
        { field: "party_name", header: t.party_name || 'Party Name' },
        { field: "payment_type", header: t.payment_type || 'Payment Type' },
        { field: "payment_mode", header: t.payment_mode || 'Payment Mode' },
        { field: "fy_name", header: c.financial_year || 'Financial Year' },
        {
            field: "amount",
            header: `${t.amount} (${c.total} + ${c.interest_amount})`,
            body: (rowData) => Utils.RupeesDisplay(rowData.amount)
        },
        {
            field: "cn_dn_amount",
            header: t?.cn_dn_amount || 'CN/DN Amount',
            body: (rowData) => rowData.cn_dn_amount > 0 ? Utils.RupeesDisplay(rowData.cn_dn_amount) : '—'
        },
        { field: "store_name", header: t.store || 'Store' },
        {
            field: "remarks", header: t.remarks,
            body: (rowData) => {
                const text = rowData.remarks || '';
                const shortText = text.length > 15 ? text.substring(0, 15) + '...' : text;
                return (
                    <Text>{shortText}</Text>
                );
            }
        },
        { field: "created_name", header: t.created_by, },
        { field: "created_on", header: t.created_at, body: (rowData) => { return Utils.DateFormate(rowData?.created_on) } },

    ];

    const statusOptions = useMemo(() => {
        const options = [{ id: 0, name: 'All' }];
        prStatusList.forEach((st: any) => {
            options.push({
                id: st.pr_status_id,
                name: st.pr_status_name
            });
        });
        return options;
    }, [prStatusList]);

    const fyOptions = useMemo(() => {
        return fyDropdownData.map((fy: any) => ({ label: fy.fy_name, value: fy.fy_id }));
    }, [fyDropdownData]);

    const storeOptions = useMemo(() => {
        let flat: any[] = [];
        stores.forEach((group: any) => {
            group.items.forEach((item: any) => {
                flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
            });
        });
        return flat;
    }, [stores]);

    const grnOptions = useMemo(() => {
        return grnList.map((g: any) => ({ label: g.grn_number, value: g.grn_number }));
    }, [grnList]);

    const soOptions = useMemo(() => {
        return soList.map((s: any) => ({ label: s.so_number, value: s.so_number }));
    }, [soList]);

    const onFilterPress = () => {
        setFilters({
            store_id: paginationField.store_id,
            grn_number: paginationField.grn_number,
            so_number: paginationField.so_number,
            payment_mode: paginationField.payment_mode,
            payment_type: paginationField.payment_type,
            fy_id: paginationField.fy_id,
        });
        dispatch(fetchAllStores());
        dispatch(GetGrnDistinct(0));
        dispatch(fetchAllSalesOrders({ pageSize: 1000 }));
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
        const firstFyId = fyDropdownData.length > 0 ? fyDropdownData[0].fy_id : null;
        setFilters({
            store_id: null,
            grn_number: null,
            so_number: null,
            payment_mode: "",
            payment_type: "",
            fy_id: firstFyId,
        });
        setPaginationField(prev => ({
            ...prev,
            store_id: null,
            grn_number: null,
            so_number: null,
            payment_mode: "",
            payment_type: "",
            fy_id: firstFyId,
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    return (
        <PermissionGuard resource={permissionModule.PAYMENT_RECEIPT} action={permissionActions.VIEW}>
            <PageContainer title={t.payment_receipt}>
                <CommonDataTable
                    gridName="payment_receipt"
                    data={prList}
                    totalRecords={totalRecords}
                    loading={loading}
                    gridColumns={columns}
                    onRefresh={onRefresh}
                    searchValue={paginationField.searchValue}
                    onSearchChange={(val) => setPaginationField(prev => ({ ...prev, searchValue: val, pageIndex: 1 }))}
                    showNewButton={hasPermission(permissionModule.PAYMENT_RECEIPT, permissionActions.ADD)}
                    onNewPress={() => router.push({ pathname: ROUTES.MAIN.NEWPAYMENTRECEEIPT as any, params: { mode: 'add' } })}
                    newButtonLabel={t.payment_receipt || 'Payment Receipt'}
                    showFilter={true}
                    onFilterPress={onFilterPress}
                    filterActive={!!(paginationField.store_id || paginationField.grn_number || paginationField.so_number || paginationField.payment_mode || paginationField.payment_type || paginationField.start_date)}
                    onClearFilter={clearFilters}
                    onRefreshClick={onRefresh}
                    showDateRange={true}
                    startDate={paginationField.start_date}
                    endDate={paginationField.end_date}
                    onDateRangeApply={(start, end) => setPaginationField(prev => ({ ...prev, start_date: start, end_date: end, pageIndex: 1 }))}
                    onDateRangeReset={() => setPaginationField(prev => ({ ...prev, start_date: null, end_date: null, pageIndex: 1 }))}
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
                            label: c.view || 'View',
                            icon: 'eye-outline',
                            key: 'view',
                            visible: (x) => (x?.config?.view || false) && hasPermission(permissionModule.PAYMENT_RECEIPT, permissionActions.VIEW),
                        },
                        {
                            label: c.edit || 'Edit',
                            icon: 'pencil-outline',
                            key: 'edit',
                            visible: (x) => (x?.config?.edit || false) && hasPermission(permissionModule.PAYMENT_RECEIPT, permissionActions.EDIT),
                        },
                        {
                            label: t.pay || 'Pay',
                            icon: 'cash-check',
                            key: 'pay',
                            color: theme.colors.primary,
                            visible: (x) => (x?.config?.complete || false) && hasPermission(permissionModule.PAYMENT_RECEIPT, permissionActions.PAY),
                        },
                        {
                            label: c.delete || 'Delete',
                            icon: 'delete-outline',
                            key: 'delete',
                            color: theme.colors.error,
                            visible: (x) => (x?.config?.delete || false) && hasPermission(permissionModule.PAYMENT_RECEIPT, permissionActions.DELETE),
                        },
                    ]}
                    onActionPress={handleAction}
                />

                <BottomModal
                    visible={filterVisible}
                    onHide={() => setFilterVisible(false)}
                    title={c.filter || 'Filter'}
                    onSubmit={applyFilters}
                    onCancel={clearFilters}
                >
                    <CustomDropdown
                        label={c.financial_year || "Financial Year"}
                        options={fyOptions}
                        value={filters.fy_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, fy_id: val ? String(val) : null }))}
                        placeholder={c.select_fy || "Select FY"}
                        showClear={false}
                        searchable
                    />
                    <CustomDropdown
                        label={t.store || "Store"}
                        options={storeOptions}
                        value={filters.store_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, store_id: val as string }))}
                        placeholder={t.select_store}
                        showClear
                        searchable
                    />
                    <CustomDropdown
                        label={c.grn || "GRN"}
                        options={grnOptions}
                        value={filters.grn_number}
                        onSelect={(val) => setFilters(prev => ({ ...prev, grn_number: val as string }))}
                        placeholder={c.select_grn}
                        showClear
                        searchable
                    />
                    <CustomDropdown
                        label={c.so || "Sales Order"}
                        options={soOptions}
                        value={filters.so_number}
                        onSelect={(val) => setFilters(prev => ({ ...prev, so_number: val as string }))}
                        placeholder={c.select_so}
                        showClear
                        searchable
                    />
                    <CustomDropdown
                        label={c.payment_mode || "Payment Mode"}
                        options={paymentModes}
                        value={filters.payment_mode}
                        onSelect={(val) => setFilters(prev => ({ ...prev, payment_mode: val as string }))}
                        placeholder={c.select_payment_mode}
                        showClear
                        clearValue={""}
                    />
                    <CustomDropdown
                        label={c.payment_type || "Payment Type"}
                        options={paymentTypeJournalVoucher.map(x => ({ label: x, value: x }))}
                        value={filters.payment_type}
                        onSelect={(val) => setFilters(prev => ({ ...prev, payment_type: val as string }))}
                        placeholder={c.select_payment_type}
                        showClear
                        clearValue={""}
                    />
                </BottomModal>
            </PageContainer>
        </PermissionGuard>
    );
};

export default PaymentReceiptScreen;