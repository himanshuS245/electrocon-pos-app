import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { TextInput } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import PermissionGuard from '@components/PermissionGuard';
import { AppDispatch, RootState, currentScreenLangData, setGlobalLoading } from '@store';
import {
    GetInquiryList,
    GetInquiryStatusList,
    UpdateEnquiryStatus,
    DeleteInquiry,
    GetInquiry,
    inquiry_data,
    inquiry_data_records,
    inquiry_data_loading,
    get_inquiry_status,
    all_inquiry,
} from './enquirySlice';
import { getDefaultCompany, user_company } from '../user/userSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '../financial_year/financialYearSlice';
import { fetchAllStores, selectStoresGrouped } from '../store/storeSlice';
import { Utils } from '@services';
import { theme } from '@theme';
import { inventoryStyles } from '@styles/inventory-styles';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { GRID_NAMES, DEFAULT_PAGINATION } from '@constants/common-constants';
import { ROUTES } from '@constants/route-constants';
import usePermission from '@/src/hooks/use-permission';
import EnquiryReasonModal from './components/EnquiryReasonModal';
import { exportToExcel } from '@constants/exportUtils';

const SalesEnquiryScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { hasPermission } = usePermission();

    const t = useSelector(currentScreenLangData("enquiry")) as any;
    const c = useSelector(currentScreenLangData("common")) as any;

    const list = useSelector(inquiry_data) || [];
    const totalRecords = useSelector(inquiry_data_records) || 0;
    const isLoading = useSelector(inquiry_data_loading);
    const statusList = useSelector(get_inquiry_status) || [];
    const companiesData = useSelector(user_company) || [];
    const groupedStores = useSelector(selectStoresGrouped) || [];
    const allInqList = useSelector(all_inquiry) || [];
    const fyDropdownData = useSelector(selectFinancialYearDropdown) || [];

    const [paginationField, setPaginationField] = useState({
        ...DEFAULT_PAGINATION,
        company_id: null as string | null,
        store_id: null as string | null,
        fy_id: null as string | null,
        inquiry_id: null as string | null,
        customer_name: "" as string,
        status: 0,
    });

    const [filterVisible, setFilterVisible] = useState(false);
    const [filters, setFilters] = useState({
        company_id: null as string | null,
        store_id: null as string | null,
        fy_id: null as string | null,
        inquiry_id: null as string | null,
        customer_name: "" as string,
        start_date: null as string | null,
        end_date: null as string | null,
    });

    const [reasonVisible, setReasonVisible] = useState(false);
    const [selectedInquiry, setSelectedInquiry] = useState<any>(null);
    const [pendingStatusId, setPendingStatusId] = useState<string | null>(null);

    const loadData = useCallback(async (params = paginationField) => {
        if (!params.fy_id) return;
        dispatch(setGlobalLoading(true));
        await dispatch(GetInquiryList(params));
        dispatch(GetInquiryStatusList(String(params.company_id || 0)));
        dispatch(setGlobalLoading(false));
    }, [dispatch]);

    useEffect(() => {
        dispatch(getDefaultCompany());
        dispatch(fetchAllStores());
        dispatch(GetInquiry());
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

    useEffect(() => {
        loadData(paginationField);
    }, [paginationField.pageIndex, paginationField.searchValue, paginationField.status, paginationField.start_date, paginationField.end_date, paginationField.company_id, paginationField.store_id, paginationField.fy_id, paginationField.inquiry_id, paginationField.customer_name]);

    const onRefresh = () => {
        loadData(paginationField);
    };

    const handleStatusChange = async (item: any, newStatusId: string) => {
        if (item.in_status_id === newStatusId) return;

        const targetStatus = statusList.find((s: any) => s.in_status_id === newStatusId);
        const config = targetStatus?.config || {};

        if (config.reason) {
            setSelectedInquiry(item);
            setPendingStatusId(newStatusId);
            setReasonVisible(true);
            return;
        }

        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(UpdateEnquiryStatus({
                id: item.inquiry_id,
                data: { in_status_id: newStatusId }
            }));
            if (UpdateEnquiryStatus.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Status updated successfully' });
                onRefresh();
            } else {
                Toast.show({ type: 'error', text1: String(res.payload || 'Failed to update status') });
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const handleDelete = async (id: string) => {
        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(DeleteInquiry(id));
            if (DeleteInquiry.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Enquiry deleted successfully' });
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
            router.push(`${ROUTES.MAIN.SALES_ENQUIRY_FORM}?id=${item.inquiry_id}&mode=view` as any);
        } else if (key === 'edit') {
            router.push(`${ROUTES.MAIN.SALES_ENQUIRY_FORM}?id=${item.inquiry_id}&mode=edit` as any);
        } else if (key === 'delete') {
            handleDelete(item.inquiry_id);
        } else if (key === 'convert_to_so') {
            router.push(`${ROUTES.MAIN.SALES_ENQUIRY_CONVERT_TO_SALE}?id=${item.inquiry_id}` as any);
        }
    };

    const onFilterPress = () => {
        setFilters({
            company_id: paginationField.company_id,
            store_id: paginationField.store_id,
            fy_id: paginationField.fy_id,
            inquiry_id: paginationField.inquiry_id,
            customer_name: paginationField.customer_name,
            start_date: paginationField.start_date,
            end_date: paginationField.end_date,
        });
        setFilterVisible(true);
    };

    const applyFilters = () => {
        setPaginationField(prev => ({
            ...prev,
            ...filters,
            pageIndex: 1,
            first: 0
        }));
        setFilterVisible(false);
    };

    const clearFilters = () => {
        const defaultFy = fyDropdownData.length > 0 ? fyDropdownData[0].fy_id : null;
        const cleared = {
            company_id: null,
            store_id: null,
            fy_id: defaultFy,
            inquiry_id: null,
            customer_name: "",
            start_date: null,
            end_date: null,
        };
        setFilters(cleared);
        setPaginationField(prev => ({
            ...prev,
            ...cleared,
            pageIndex: 1,
            first: 0,
            status: 0,
            searchValue: "",
        }));
        setFilterVisible(false);
    };

    const companyOptions = useMemo(() => {
        return companiesData.map((c: any) => ({ label: c.company_name, value: c.company_id }));
    }, [companiesData]);

    const fyOptions = useMemo(() => {
        return fyDropdownData.map((f: any) => ({ label: f.fy_name, value: f.fy_id }));
    }, [fyDropdownData]);

    const storeOptions = useMemo(() => {
        let flat: any[] = [];
        groupedStores.forEach((group: any) => {
            if (!filters.company_id || group.company_id === filters.company_id) {
                group.items.forEach((item: any) => {
                    flat.push({
                        label: filters.company_id ? item.store_name : `${group.label} - ${item.store_name}`,
                        value: item.store_id
                    });
                });
            }
        });
        return flat;
    }, [groupedStores, filters.company_id]);

    const inquiryOptions = useMemo(() => {
        return allInqList.map((inq: any) => ({
            label: inq.company_name ? `${inq.company_name} - ${inq.inquiry_no}` : inq.inquiry_no,
            value: inq.inquiry_id
        }));
    }, [allInqList]);

    const getStatusDropdownOptionsByCompany = (company_id: string) => {
        return statusList?.filter((s: any) => s.company_id == company_id)?.map((st: any) => ({
            label: st.in_status_name,
            value: st.in_status_id
        }));
    };

    const columns: GridField[] = [
        { field: "inquiry_no", header: (t.sales_enquiry || "Sales Enquiry") + "#", required: true, isTitle: true },
        {
            field: "inquiry_date",
            header: t.enquiry_date,
            isSubtitle: true,
            body: (rowData) => Utils.DateFormate(rowData.inquiry_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY)
        },
        {
            field: "in_status_id",
            header: t.status,
            isHeaderRight: true,
            body: (rowData) => {
                const canEdit = hasPermission(permissionModule.SALES_ENQUIRY, permissionActions.EDIT);
                if (rowData.in_status_id === -1 || rowData.so_id) {
                    return <Text style={[inventoryStyles.badge, inventoryStyles[`badge-4`]]}>Converted To SO</Text>;
                }

                return canEdit ? (
                    <View style={{ minWidth: 120 }}>
                        <CustomDropdown
                            label=""
                            options={getStatusDropdownOptionsByCompany(rowData.company_id)}
                            value={rowData.in_status_id}
                            onSelect={(val) => handleStatusChange(rowData, val as string)}
                            placeholder={"Select Status"}
                            containerStyle={{ minHeight: 30, paddingVertical: 0 }}
                            disabled={rowData.in_status_id === 0}
                        />
                    </View>
                ) : (
                    <Text style={[inventoryStyles.badge, inventoryStyles[`badge-2`]]}>{rowData.status || "-"}</Text>
                );
            }
        },
        {
            field: "customer_name",
            header: t.customer,
            body: (rowData) => (
                <View>
                    <Text style={{ fontWeight: '700' }}>{rowData.customer_name}</Text>
                    {rowData.phone_no && <Text style={{ fontSize: 12, color: '#6B7280' }}>({rowData.phone_no})</Text>}
                </View>
            )
        },
        { field: "store_name", header: t.store },
        { field: "fy_name", header: c.financial_year || "Financial Year" },
        { field: "enquiry_total_price", header: t.base_amt, body: (rowData) => Utils.RupeesDisplay(rowData.enquiry_total_price) },
        { field: "discount_amt", header: t.discount_amt, body: (rowData) => Utils.RupeesDisplay(rowData.discount_amt) },
        { field: "total_taxable_amt", header: t.taxable_amt, body: (rowData) => Utils.RupeesDisplay(rowData.total_taxable_amt) },
        { field: "total_cgst_amt", header: t.cgst, body: (rowData) => Utils.RupeesDisplay(rowData.total_cgst_amt) },
        { field: "total_sgst_amt", header: t.sgst, body: (rowData) => Utils.RupeesDisplay(rowData.total_sgst_amt) },
        { field: "total_igst_amt", header: t.igst, body: (rowData) => rowData.total_igst_amt && rowData.total_igst_amt != "0.00" ? Utils.RupeesDisplay(rowData.total_igst_amt) : "-" },
        { field: "enquiry_sub_total", header: t.total_amt, body: (rowData) => Utils.RupeesDisplay(rowData.enquiry_sub_total) },
        { field: "very_special_discount_amt", header: t.v_discount, body: (rowData) => Utils.RupeesDisplay(rowData.very_special_discount_amt) },
        { field: "enquiry_net_payable", header: t.net_total, body: (rowData) => Utils.RupeesDisplay(rowData.enquiry_net_payable) },
        { field: "created_by_name", header: t.created_by },
        {
            field: "created_on",
            header: c.created_at,
            body: (r) => Utils.DateFormate(r.created_on)
        },
    ];

    const statusOptions = useMemo(() => {
        const options = [{ id: 0, name: 'All' }];
        statusList.forEach((st: any) => {
            options.push({
                id: st.in_status_id,
                name: st.in_status_name
            });
        });
        options.push({ id: -1, name: 'Converted To SO' });
        return options;
    }, [statusList]);

    return (
        <PermissionGuard resource={permissionModule.SALES_ENQUIRY} action={permissionActions.VIEW}>
            <PageContainer title={t.sales_enquiry_history || 'Sales Enquiry List'}>
                <CommonDataTable
                    gridName={GRID_NAMES.INQUIRY_LIST}
                    data={list}
                    totalRecords={totalRecords}
                    loading={isLoading}
                    gridColumns={columns}
                    onRefresh={onRefresh}
                    searchValue={paginationField.searchValue}
                    onSearchChange={(val) => setPaginationField(prev => ({ ...prev, searchValue: val, pageIndex: 1 }))}
                    showNewButton={hasPermission(permissionModule.SALES_ENQUIRY, permissionActions.ADD)}
                    onNewPress={() => router.push(ROUTES.MAIN.NEW_SALES_ENQUIRY as any)}
                    newButtonLabel={t.sales_enquiry || "Sales Enquiry"}
                    showDateRange={true}
                    startDate={paginationField.start_date}
                    endDate={paginationField.end_date}
                    onDateRangeApply={(start, end) => setPaginationField(prev => ({ ...prev, start_date: start, end_date: end, pageIndex: 1 }))}
                    onDateRangeReset={() => setPaginationField(prev => ({ ...prev, start_date: null, end_date: null, pageIndex: 1 }))}
                    showFilter={true}
                    onFilterPress={onFilterPress}
                    filterActive={!!paginationField.company_id || !!paginationField.store_id || !!paginationField.inquiry_id || !!paginationField.customer_name || !!paginationField.start_date}
                    onClearFilter={clearFilters}
                    onRefreshClick={onRefresh}
                    statusOptions={statusOptions}
                    activeStatusId={paginationField.status}
                    onStatusChange={(id) => setPaginationField(prev => ({ ...prev, status: id as string, pageIndex: 1 }))}
                    pagination={{
                        pageIndex: paginationField.pageIndex,
                        pageSize: paginationField.pageSize,
                    }}
                    onPageChange={(page) => setPaginationField(prev => ({ ...prev, pageIndex: page, first: (page - 1) * paginationField.pageSize }))}
                    downloadExcel={hasPermission(permissionModule.SALES_ENQUIRY, permissionActions.EXPORT)}
                    onDownloadExcel={() => exportToExcel(list, columns, 'Sales_Enquiry_History')}
                    cardActions={[
                        {
                            label: c.view || 'View',
                            icon: 'eye-outline',
                            key: 'view',
                            visible: (x) => (x.so_id || (x?.config?.view || false)) && hasPermission(permissionModule.SALES_ENQUIRY, permissionActions.VIEW),
                        },
                        {
                            label: c.edit || 'Edit',
                            icon: 'pencil-outline',
                            key: 'edit',
                            visible: (x) => !x.so_id && (x?.config?.edit || false) && hasPermission(permissionModule.SALES_ENQUIRY, permissionActions.EDIT),
                        },
                        {
                            label: t.convert_to_so || 'Convert to SO',
                            icon: 'file-replace-outline',
                            key: 'convert_to_so',
                            visible: (x) => !x?.so_id && hasPermission(permissionModule.SALES_ENQUIRY, permissionActions.CONVERT_TO_SO),
                        },
                        {
                            label: c.delete || 'Delete',
                            icon: 'delete-outline',
                            key: 'delete',
                            color: theme.colors.error,
                            visible: (x) => !x.so_id && (x?.config?.delete || false) && hasPermission(permissionModule.SALES_ENQUIRY, permissionActions.DELETE),
                        },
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
                        label={c.company}
                        options={companyOptions}
                        value={filters.company_id}
                        onSelect={(val) => {
                            setFilters(prev => ({ ...prev, company_id: val as string, store_id: null }));
                        }}
                        placeholder={c.select_company}
                        searchable
                        showClear
                    />
                    <CustomDropdown
                        label={c.financial_year || "Financial Year"}
                        options={fyOptions}
                        value={filters.fy_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, fy_id: val as string }))}
                        placeholder={c.select_financial_year || "Select Financial Year"}
                        showClear={false}
                        searchable
                    />
                    <CustomDropdown
                        label={t.store}
                        options={storeOptions}
                        value={filters.store_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, store_id: val as string }))}
                        placeholder={t.select_store}
                        searchable
                        showClear
                    />
                    <CustomDropdown
                        label={t.sales_enquiry_no || "Enquiry #"}
                        options={inquiryOptions}
                        value={filters.inquiry_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, inquiry_id: val as string }))}
                        placeholder={t.select_enquiry_no}
                        searchable
                        showClear
                    />
                </BottomModal>
                <EnquiryReasonModal
                    visible={reasonVisible}
                    onHide={() => {
                        setReasonVisible(false);
                        setSelectedInquiry(null);
                        setPendingStatusId(null);
                    }}
                    inquiry={selectedInquiry}
                    statusId={pendingStatusId || 0}
                    onSuccess={onRefresh}
                />
            </PageContainer>
        </PermissionGuard>
    );
};

export default SalesEnquiryScreen;
