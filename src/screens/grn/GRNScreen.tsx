import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import ConfirmDialog from '@components/ConfirmDialog';
import SettleStockDialog from '@components/SettleStockDialog';
import { AppDispatch, RootState, currentScreenLangData, setGlobalLoading } from '@store';
import {
    GetGrnList,
    GrnStatus,
    RemoveGRN,
    GrnApprove,
    CheckUnassignedStock,
    GRNCheckIn,
    GetGrnDistinct,
    grn_list,
    grn_list_loading,
    grn_list_record,
    grn_status,
    grn_distinct
} from './grnSlice';
import { getAllVendors, vendors_list } from '../vendor/vendorSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '../financial_year/financialYearSlice';
import { user_company, getDefaultCompany } from '../user/userSlice';
import { fetchAllStores, selectStoresGrouped } from '../store/storeSlice';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { theme } from '@theme';
import { Utils } from '@services';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import ROUTES from '@/src/constants/route-constants';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';

const GRNScreen: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { hasPermission } = usePermission();

    const t = useSelector(currentScreenLangData('grn'));
    const c = useSelector(currentScreenLangData('common'));

    const data = useSelector(grn_list) || [];
    const loading = useSelector(grn_list_loading);
    const totalRecords = useSelector(grn_list_record) || 0;
    const rawStatuses = useSelector(grn_status) || [];
    const vendors = useSelector(vendors_list) || [];
    const stores = useSelector(selectStoresGrouped) || [];
    const grnNumbers = useSelector(grn_distinct) || [];
    const fyDropdownData = useSelector(selectFinancialYearDropdown) || [];

    const [paginationField, setPaginationField] = useState({
        ...DEFAULT_PAGINATION,
        company_id: null as string | null,
        vendor_id: null as string | null,
        store_id: null as string | null,
        grn_id: null as string | null,
        fy_id: null as string | null,
        po_id: null as string | null,
        status: 0,
    });

    const [filterVisible, setFilterVisible] = useState(false);
    const [filters, setFilters] = useState({
        vendor_id: null as string | null,
        store_id: null as string | null,
        grn_id: null as string | null,
        fy_id: null as string | null,
    });
    const [confirmVisible, setConfirmVisible] = useState(false);
    const [selectedGrnId, setSelectedGrnId] = useState<number | string | null>(null);
    const [unassignedSettleVisible, setUnassignedSettleVisible] = useState(false);
    const [unassignedSettleItems, setUnassignedSettleItems] = useState<any[]>([]);
    const [settleLoading, setSettleLoading] = useState(false);

    const statusOptions = useMemo(() => {
        const formatted = rawStatuses.map((s: any) => ({
            id: s.grn_status_id,
            name: s.grn_status_name,
        }));
        return Utils.statusTabsCreate(formatted, [{ id: 0, name: "All" }]);
    }, [rawStatuses]);

    const loadData = useCallback(async (params = paginationField) => {
        if (!params.fy_id) return;
        dispatch(setGlobalLoading(true));
        try {
            await dispatch(GetGrnList(params));
        } finally {
            dispatch(setGlobalLoading(false));
        }
    }, [dispatch]);

    useEffect(() => {
        dispatch(getDefaultCompany());
        dispatch(fetchAllStores());
        dispatch(fetchFinancialYearDropdown());

        const init = async () => {
            const user = await Utils.getStoredUser();
            const defaultComp = user?.default_company_id ? user.default_company_id : null;
            setPaginationField(prev => ({ ...prev, company_id: defaultComp }));
            setFilters(prev => ({ ...prev, company_id: defaultComp as string }));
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

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            loadData(paginationField);
        }, paginationField.searchValue ? 500 : 0);

        return () => clearTimeout(delayDebounceFn);
    }, [
        paginationField.searchValue,
        paginationField.vendor_id,
        paginationField.store_id,
        paginationField.grn_id,
        paginationField.fy_id,
        paginationField.status,
        paginationField.pageIndex,
        paginationField.start_date,
        paginationField.end_date,
        loadData
    ]);

    const onRefresh = () => {
        loadData(paginationField);
    };

    const handleAction = async (key: string, item: any) => {
        setSelectedGrnId(item.grn_id);
        if (key === 'view') {
            router.push(`${ROUTES.MAIN.GRN_FORM}?id=${item.grn_id}&mode=view` as any);
        } else if (key === 'edit') {
            router.push(`${ROUTES.MAIN.GRN_FORM}?id=${item.grn_id}&mode=edit` as any);
        } else if (key === 'delete') {
            handleDelete(item.grn_id);
        } else if (key === 'approve') {
            try {
                const checkRes = await dispatch(CheckUnassignedStock({ grn_id: item.grn_id }));
                if (CheckUnassignedStock.fulfilled.match(checkRes)) {
                    const unassignedData = checkRes.payload?.data || checkRes.payload || [];
                    if (Array.isArray(unassignedData) && unassignedData.length > 0) {
                        setUnassignedSettleItems(unassignedData);
                        setUnassignedSettleVisible(true);
                        return;
                    }
                }
            } catch (error) {
                console.error("Check unassigned stock error:", error);
            }
            setConfirmVisible(true);
        } else if (key === 'check_in') {
            handleCheckIn(item.grn_id);
        } else if (key === 'pay') {
            handlePay(item);
        }
    };

    const handleDelete = async (id: number | string) => {
        const res = await dispatch(RemoveGRN(id));
        if (RemoveGRN.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: 'GRN Deleted Successfully' });
            onRefresh();
        } else {
            Toast.show({ type: 'error', text1: res.payload as string || 'Failed to delete GRN' });
        }
    };

    const handleStatusChange = async (item: any, newStatusId: string) => {
        const res = await dispatch(RemoveGRN(item.grn_id));
        if (RemoveGRN.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: 'GRN Deleted Successfully' });
            onRefresh();
        } else {
            Toast.show({ type: 'error', text1: res.payload as string || 'Failed to delete GRN' });
        }
    };

    const handleApprove = async () => {
        if (!selectedGrnId) return;
        const res = await dispatch(GrnApprove(selectedGrnId));
        setConfirmVisible(false);
        if (GrnApprove.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: 'GRN Approved Successfully' });
            onRefresh();
        } else {
            Toast.show({ type: 'error', text1: res.payload as string || 'Failed to approve GRN' });
        }
    };

    const handleConfirmSettleApprove = async (settledChoices: any[]) => {
        if (!selectedGrnId) return;
        setSettleLoading(true);
        const settle_items = (settledChoices || []).map((s: any) => ({
            variant_id: s.variant_id,
            is_settle: Boolean(s.is_settle)
        }));
        const res = await dispatch(GrnApprove({ id: selectedGrnId, settle_items }));
        if (GrnApprove.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: 'GRN Approved Successfully' });
            setUnassignedSettleVisible(false);
            onRefresh();
        } else {
            Toast.show({ type: 'error', text1: res.payload as string || 'Failed to approve GRN' });
        }
        setSettleLoading(false);
    };

    const handleCheckIn = async (id: number | string) => {
        const res = await dispatch(GRNCheckIn(id));
        if (GRNCheckIn.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: 'GRN Checked In Successfully' });
            onRefresh();
        } else {
            Toast.show({ type: 'error', text1: res.payload as string || 'Failed to Check In GRN' });
        }
    };

    const handlePay = (item: any) => {
        const payload = {
            mode: 'add',
            payment_type: "Pay",
            reference_type: "GRN",
            reference_id: item.grn_id,
            party_id: item.vendor_id,
            amount: item?.due_amount || null,
            payment_mode: "Cash",
            remarks: "",
            company_id: item.company_id,
            payment_reference: "",
        };
        dispatch(GetGrnDistinct(item.company_id));
        router.push({
            pathname: ROUTES.MAIN.NEWPAYMENTRECEEIPT as any,
            params: { mode: 'add', rowData: JSON.stringify(payload) }
        });
    };

    const columns: GridField[] = [
        { field: "grn_number", header: t.grn_number, isTitle: true, required: true },
        {
            field: "grn_date",
            header: t.grn_date,
            isSubtitle: true,
            body: (rowData) => Utils.DateFormate(rowData?.grn_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY)
        },
        {
            field: "status",
            header: t.status,
            isHeaderRight: true,
            body: (rowData) => (
                <Text style={[styles.badge, styles[`badge-${rowData?.config?.severity}` as keyof typeof styles] as any]}>
                    {rowData?.status}
                </Text>
            )
        },
        { field: "bill_no", header: t.bill_no },
        { field: "vendor_name", header: t.vendor },
        { field: "store_name", header: t.store },
        { field: "fy_name", header: c.financial_year || "Financial Year" },
        { field: "grn_total_price", header: t.base_amt, body: (rowData) => Utils.RupeesDisplay(rowData?.grn_total_price) },
        { field: "discount_amt", header: t.discount, body: (rowData) => Utils.RupeesDisplay(rowData?.discount_amt) },
        { field: "total_taxable_amt", header: t.taxable_amt, body: (rowData) => Utils.RupeesDisplay(rowData?.total_taxable_amt) },
        { field: "total_cgst_amt", header: t.cgst, body: (rowData) => Utils.RupeesDisplay(rowData?.total_cgst_amt) },
        { field: "total_sgst_amt", header: t.sgst, body: (rowData) => Utils.RupeesDisplay(rowData?.total_sgst_amt) },
        { field: "total_igst_amt", header: t.igst, body: (rowData) => Utils.RupeesDisplay(rowData?.total_igst_amt) },
        { field: "grn_net_payable", header: t.net_total, body: (rowData) => Utils.RupeesDisplay(rowData?.grn_net_payable) },
        { field: "created_name", header: t.created_by },
        { field: "created_on", header: c.created_at, body: (rowData) => Utils.DateFormate(rowData?.created_on) },
    ];

    const vendorOptions = useMemo(() => vendors.map((v: any) => ({ label: v.vendor_name, value: v.vendor_id })), [vendors]);
    const storeOptions = useMemo(() => {
        let flat: any[] = [];
        stores.forEach((group: any) => {
            group.items.forEach((item: any) => {
                flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
            });
        });
        return flat;
    }, [stores]);
    const grnOptions = useMemo(() => grnNumbers.map((g: any) => ({
        label: g.company_name ? `${g.company_name} - ${g.grn_number}` : g.grn_number,
        value: g.grn_id
    })), [grnNumbers]);
    const fyOptions = useMemo(() => fyDropdownData.map((f: any) => ({ label: f.fy_name, value: f.fy_id })), [fyDropdownData]);

    const onNewPress = () => {
        router.push({ pathname: ROUTES.MAIN.NEW_GRN } as any);
    };

    const onFilterPress = () => {
        setFilters({
            vendor_id: paginationField.vendor_id,
            store_id: paginationField.store_id,
            grn_id: paginationField.grn_id,
            fy_id: paginationField.fy_id,
        });
        dispatch(fetchAllStores());
        dispatch(getAllVendors());
        dispatch(GetGrnDistinct(''));
        setFilterVisible(true);
    };

    const applyFilters = () => {
        setPaginationField(prev => ({
            ...prev,
            vendor_id: filters.vendor_id,
            store_id: filters.store_id,
            grn_id: filters.grn_id,
            fy_id: filters.fy_id,
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    const clearFilters = () => {
        const defaultFy = fyDropdownData.length > 0 ? fyDropdownData[0].fy_id : null;
        const initialFilters = {
            vendor_id: null,
            store_id: null,
            grn_id: null,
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
        <PageContainer title={t.grn_history}>
            <CommonDataTable
                gridName={GRID_NAMES.GRN_LIST}
                data={data}
                totalRecords={totalRecords}
                loading={loading}
                gridColumns={columns}
                onRefresh={onRefresh}
                searchValue={paginationField.searchValue}
                onSearchChange={(val) => setPaginationField(prev => ({ ...prev, searchValue: val, pageIndex: 1 }))}
                showNewButton={hasPermission(permissionModule.GRN, permissionActions.ADD)}
                newButtonLabel={t.grn}
                onNewPress={onNewPress}
                showFilter={true}
                onFilterPress={onFilterPress}
                filterActive={!!(paginationField.vendor_id || paginationField.store_id || paginationField.grn_id)}
                onClearFilter={clearFilters}
                onRefreshClick={onRefresh}
                showDateRange={true}
                startDate={paginationField.start_date}
                endDate={paginationField.end_date}
                onDateRangeApply={(start, end) => setPaginationField(prev => ({ ...prev, start_date: start, end_date: end, pageIndex: 1 }))}
                onDateRangeReset={() => setPaginationField(prev => ({ ...prev, start_date: null, end_date: null, pageIndex: 1 }))}
                statusOptions={statusOptions}
                activeStatusId={paginationField.status}
                onStatusChange={(id) => setPaginationField(prev => ({ ...prev, status: Number(id) || 0, pageIndex: 1 }))}
                pagination={{
                    pageIndex: paginationField.pageIndex,
                    pageSize: paginationField.pageSize,
                }}
                onPageChange={(page) => setPaginationField(prev => ({ ...prev, pageIndex: page }))}
                cardActions={[
                    {
                        label: 'Pay',
                        icon: 'cash-multiple',
                        key: 'pay',
                        color: '#3B82F6',
                        visible: (x) => !x?.is_paid && x?.config?.pay && hasPermission(permissionModule.GRN, permissionActions.PAY),
                    },
                    {
                        label: c.view || 'View',
                        icon: 'eye-outline',
                        key: 'view',
                        visible: (x) => x?.config?.view && hasPermission(permissionModule.GRN, permissionActions.VIEW),
                    },
                    {
                        label: c.edit || 'Edit',
                        icon: 'pencil-outline',
                        key: 'edit',
                        visible: (x) => x?.config?.edit && hasPermission(permissionModule.GRN, permissionActions.EDIT),
                    },
                    {
                        label: t.check_in,
                        icon: 'import',
                        key: 'check_in',
                        color: '#F59E0B',
                        visible: (x) => x?.config?.check_in && hasPermission(permissionModule.GRN, permissionActions.CHECK_IN),
                    },
                    {
                        label: t.approve,
                        icon: 'check-circle-outline',
                        key: 'approve',
                        color: '#10B981',
                        visible: (x) => x?.config?.approve && hasPermission(permissionModule.GRN, permissionActions.APPROVE),
                    },
                    {
                        label: c.delete || 'Delete',
                        icon: 'delete-outline',
                        key: 'delete',
                        color: theme.colors.error,
                        visible: (x) => x?.config?.delete && hasPermission(permissionModule.GRN, permissionActions.DELETE),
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
                    onSelect={(val) => setFilters(prev => ({ ...prev, vendor_id: val as string }))}
                    showClear={true}
                    searchable={true}
                />
                <CustomDropdown
                    label={t.store}
                    placeholder={t.select_store}
                    options={storeOptions}
                    value={filters.store_id}
                    onSelect={(val) => setFilters(prev => ({ ...prev, store_id: val as string }))}
                    showClear={true}
                    searchable={true}
                />
                <CustomDropdown
                    label={c.financial_year || "Financial Year"}
                    placeholder={c.select_financial_year || "Select Financial Year"}
                    options={fyOptions}
                    value={filters.fy_id}
                    onSelect={(val) => setFilters(prev => ({ ...prev, fy_id: val as string }))}
                    showClear={false}
                    searchable={true}
                />
                <CustomDropdown
                    label={t.grn_number}
                    placeholder={t.select_grn}
                    options={grnOptions}
                    value={filters.grn_id}
                    onSelect={(val) => setFilters(prev => ({ ...prev, grn_id: val }))}
                    showClear={true}
                    searchable={true}
                />
            </BottomModal>

            <ConfirmDialog
                visible={confirmVisible}
                type="confirm"
                message={t.approve_grn}
                onConfirm={handleApprove}
                onCancel={() => setConfirmVisible(false)}
            />

            <SettleStockDialog
                visible={unassignedSettleVisible}
                items={unassignedSettleItems}
                onConfirm={handleConfirmSettleApprove}
                onCancel={() => setUnassignedSettleVisible(false)}
                loading={settleLoading}
            />
        </PageContainer>
    );
};

export default GRNScreen;