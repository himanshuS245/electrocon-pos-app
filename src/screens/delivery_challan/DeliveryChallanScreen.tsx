import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import CustomDropdown from '@components/CustomDropdown';
import ConfirmDialog from '@components/ConfirmDialog';
import BottomModal from '@components/BottomModal';
import PermissionGuard from '@components/PermissionGuard';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import {
    GetDCList,
    GetDeliveryChallanList,
    UpdateDCStatusFromDD,
    DeleteDC,
    CompleteDc,
    dc_list,
    dc_list_records,
    dc_list_loading,
    get_delivery_challan,
    get_delivery_challan_loading,
} from './delivery_challanSlice';
import { useDC } from './useDC';
import { user_company, getDefaultCompany } from '../user/userSlice';
import { fetchAllStores, selectStoresGrouped, selectStoresRaw } from '../store/storeSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '../financial_year/financialYearSlice';
import { Utils } from '@services';
import { theme } from '@theme';
import { inventoryStyles } from '@styles/inventory-styles';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { GRID_NAMES, DEFAULT_PAGINATION } from '@constants/common-constants';
import { ROUTES } from '@constants/route-constants';
import usePermission from '@/src/hooks/use-permission';

const DeliveryChallanScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { hasPermission } = usePermission();
    const { confirmConfig, handleDcStatusChnageResponse } = useDC();

    const t = useSelector(currentScreenLangData("delivery_challan")) as any;
    const c = useSelector(currentScreenLangData("common")) as any;

    const list = useSelector(dc_list) || [];
    const totalRecords = useSelector(dc_list_records) || 0;
    const isLoading = useSelector(dc_list_loading);
    const dcStatus = useSelector(get_delivery_challan) || [];
    const dcStatusLoading = useSelector(get_delivery_challan_loading);

    const [paginationField, setPaginationField] = useState({
        ...DEFAULT_PAGINATION,
        company_id: null as string | null,
        store_id: null as string | null,
        status: 0 as string | number,
        start_date: null as string | null,
        end_date: null as string | null,
        fy_id: null as string | null,
    });

    const [filterVisible, setFilterVisible] = useState(false);
    const [filters, setFilters] = useState({
        company_id: null as string | null,
        store_id: null as string | null,
        fy_id: null as string | null,
    });

    const [confirmVisible, setConfirmVisible] = useState(false);
    const [selectedItem, setSelectedItem] = useState<any>(null);

    const loadData = useCallback(async (params = paginationField) => {
        dispatch(GetDCList(params));
        dispatch(GetDeliveryChallanList(params.company_id || "0"));
    }, [dispatch]);

    const companiesData = useSelector(user_company) || [];
    const stores = useSelector(selectStoresRaw) || [];
    const fyOptions = useSelector(selectFinancialYearDropdown) || [];

    useEffect(() => {
        dispatch(getDefaultCompany());
        dispatch(fetchAllStores());
        const res = dispatch(fetchFinancialYearDropdown());
        (res as any).then((action: any) => {
            if (fetchFinancialYearDropdown.fulfilled.match(action)) {
                const fyList = action.payload?.data || action.payload || [];
                if (fyList.length > 0) {
                    const activeFy = String(fyList[0].fy_id);
                    setPaginationField(prev => ({ ...prev, fy_id: prev.fy_id || activeFy }));
                    setFilters(prev => ({ ...prev, fy_id: prev.fy_id || activeFy }));
                }
            }
        });
    }, [dispatch]);

    useEffect(() => {
        const initDefaultCompany = async () => {
            if (companiesData.length > 0 && !paginationField.company_id) {
                const user = await Utils.getStoredUser();
                const defaultComp = user?.default_company_id ? String(user.default_company_id) : null;
                setPaginationField(prev => ({ ...prev, company_id: defaultComp }));
                setFilters(prev => ({ ...prev, company_id: defaultComp }));
            }
        };
        initDefaultCompany();
    }, [companiesData]);

    useEffect(() => {
        loadData(paginationField);
    }, [paginationField.pageIndex, paginationField.searchValue, paginationField.status, paginationField.start_date, paginationField.end_date, paginationField.company_id, paginationField.store_id, paginationField.fy_id]);

    const onRefresh = () => {
        loadData(paginationField);
    };

    const companyOptions = useMemo(() => {
        return companiesData.map((comp: any) => ({ label: comp.company_name, value: String(comp.company_id) }));
    }, [companiesData]);

    const fyOptionsFormatted = useMemo(() => fyOptions.map((fy: any) => ({ label: fy.fy_name, value: String(fy.fy_id) })), [fyOptions]);

    const storeOptions = useMemo(() => {
        if (!filters.company_id) return stores;
        return stores?.filter(store => String(store.company_id) === String(filters.company_id)).map((store: any) => {
            return {
                label: store.store_name,
                value: String(store.store_id)
            }
        });
    }, [stores, filters.company_id]);

    const onFilterPress = () => {
        setFilters({
            company_id: paginationField.company_id,
            store_id: paginationField.store_id,
            fy_id: paginationField.fy_id,
        });
        setFilterVisible(true);
    };

    const applyFilters = () => {
        setPaginationField(prev => ({
            ...prev,
            company_id: filters.company_id,
            store_id: filters.store_id,
            fy_id: filters.fy_id,
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    const clearFilters = async () => {
        const user = await Utils.getStoredUser();
        const defaultComp = user?.default_company_id ? String(user.default_company_id) : null;
        const defaultFy = fyOptions.length > 0 ? String((fyOptions[0] as any).fy_id) : null;
        const defaultPagination = {
            ...paginationField,
            company_id: defaultComp,
            store_id: null,
            fy_id: defaultFy,
            pageIndex: 1,
            status: 0,
            start_date: null,
            end_date: null,
        };
        setFilters({
            company_id: defaultComp,
            store_id: null,
            fy_id: defaultFy,
        });
        setPaginationField(defaultPagination);
        setFilterVisible(false);
    };

    const handleStatusChange = async (item: any, newStatusId: string) => {
        if (String(item.dc_status_id) === String(newStatusId)) return;

        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(UpdateDCStatusFromDD({
                dc_id: String(item.dc_id),
                status_id: String(newStatusId)
            }));
            if (UpdateDCStatusFromDD.fulfilled.match(res)) {
                const ans = handleDcStatusChnageResponse(res);
                if (!ans) return;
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
            const res = await dispatch(DeleteDC(String(id)));
            if (DeleteDC.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Delivery Challan deleted successfully' });
                onRefresh();
            } else {
                Toast.show({ type: 'error', text1: String(res.payload || 'Failed to delete') });
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const handleComplete = async (id: string) => {
        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(CompleteDc({ dc_id: String(id), dc_status_id: -1 }));
            if (CompleteDc.fulfilled.match(res)) {
                const ans = handleDcStatusChnageResponse(res);
                if (!ans) return;
                Toast.show({ type: 'success', text1: 'Delivery Challan marked as completed' });
                onRefresh();
            } else {
                Toast.show({ type: 'error', text1: String(res.payload || 'Failed to complete') });
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const handleAction = (key: string, item: any) => {
        if (key === 'view') {
            router.push(`${ROUTES.MAIN.DELIVERY_CHALLAN_FORM}/?id=${item.dc_id}&mode=view` as any);
        } else if (key === 'edit') {
            router.push(`${ROUTES.MAIN.DELIVERY_CHALLAN_FORM}/?id=${item.dc_id}&mode=edit` as any);
        } else if (key === 'delete') {
            handleDelete(item.dc_id);
        } else if (key === 'complete') {
            setSelectedItem(item);
            setConfirmVisible(true);
        }
    };

    const getStatusDropdownOptionsByCompany = (company_id: string | number) => {
        return dcStatus?.filter((s: any) => String(s.company_id) === String(company_id))?.map((st: any) => ({
            label: st.dc_status_name,
            value: String(st.dc_status_id)
        }));
    };

    const columns: GridField[] = [
        { field: "dc_number", header: (t.delivery_challan || "Delivery Challan") + "#", required: true, isTitle: true },
        {
            field: "dc_date",
            header: t.date,
            isSubtitle: true,
            body: (rowData) => Utils.DateFormate(rowData.dc_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY)
        },
        {
            field: "dc_status_id",
            header: t.status,
            isHeaderRight: true,
            body: (rowData) => {
                const canEdit = hasPermission(permissionModule.DELIVERY_CHALLAN, permissionActions.EDIT);
                if (String(rowData.dc_status_id) === "-1") {
                    return <Text style={[inventoryStyles.badge, inventoryStyles[`badge-4`]]}>Completed</Text>;
                }

                return canEdit ? (
                    <View style={{ minWidth: 120 }}>
                        <CustomDropdown
                            label=""
                            options={getStatusDropdownOptionsByCompany(rowData.company_id)}
                            value={rowData.dc_status_id ? String(rowData.dc_status_id) : ""}
                            onSelect={(val) => handleStatusChange(rowData, String(val))}
                            placeholder={"Select Status"}
                            containerStyle={{ minHeight: 30, paddingVertical: 0 }}
                            disabled={String(rowData.dc_status_id) === "0"}
                        />
                    </View>
                ) : (
                    <Text style={[inventoryStyles.badge, inventoryStyles[`badge-2`]]}>{rowData.status || "-"}</Text>
                );
            }
        },
        { field: "customer_name", header: t.customer },
        { field: "store_name", header: t.store },
        { field: "fy_name", header: c.financial_year || "Financial Year" },
        { field: "dc_total_price", header: t.sub_total, body: (rowData) => Utils.RupeesDisplay(rowData.dc_total_price) },
        { field: "discount_amt", header: t.discount, body: (rowData) => rowData.discount_amt && rowData.discount_amt != "0.00" ? Utils.RupeesDisplay(rowData.discount_amt) : "-" },
        { field: "total_taxable_amt", header: t.taxable_amount, body: (rowData) => rowData.total_taxable_amt && rowData.total_taxable_amt != "0.00" ? Utils.RupeesDisplay(rowData.total_taxable_amt) : "-" },
        { field: "total_cgst_amt", header: t.cgst, body: (rowData) => Utils.RupeesDisplay(rowData.total_cgst_amt) },
        { field: "total_sgst_amt", header: t.sgst, body: (rowData) => Utils.RupeesDisplay(rowData.total_sgst_amt) },
        { field: "total_igst_amt", header: t.igst, body: (rowData) => Utils.RupeesDisplay(rowData.total_igst_amt) },
        { field: "dc_sub_total", header: t.total, body: (rowData) => Utils.RupeesDisplay(rowData.dc_sub_total) },
        { field: "very_special_discount_amt", header: t.vip_discount, body: (rowData) => rowData.very_special_discount_amt && rowData.very_special_discount_amt != "0.00" ? Utils.RupeesDisplay(rowData.very_special_discount_amt) : "-" },
        { field: "dc_net_payable", header: t.net_payable, body: (rowData) => Utils.RupeesDisplay(rowData.dc_net_payable) },
        { field: "remarks", header: t.remarks },
        { field: "delivery_by", header: t.delivery_by },
        { field: "created_by_name", header: c.created_by },
        {
            field: "created_on",
            header: c.created_at,
            body: (r) => Utils.DateFormate(r.created_on)
        },
    ];

    const statusOptions = useMemo(() => {
        const options = [{ id: 0, name: 'All' }];
        dcStatus.forEach((st: any) => {
            options.push({
                id: st.dc_status_id,
                name: st.dc_status_name
            });
        });
        options.push({ id: -1, name: 'Completed' });
        return options;
    }, [dcStatus]);

    return (
        <PermissionGuard resource={permissionModule.DELIVERY_CHALLAN} action={permissionActions.VIEW}>
            <PageContainer title={t.delivery_challan_history || 'Delivery Challan List'}>
                <CommonDataTable
                    gridName={GRID_NAMES.DELIVERY_CHALLAN_LIST}
                    data={list}
                    totalRecords={totalRecords}
                    loading={isLoading || dcStatusLoading}
                    gridColumns={columns}
                    onRefresh={onRefresh}
                    searchValue={paginationField.searchValue}
                    onSearchChange={(val) => setPaginationField(prev => ({ ...prev, searchValue: val, pageIndex: 1 }))}
                    showNewButton={hasPermission(permissionModule.DELIVERY_CHALLAN, permissionActions.ADD)}
                    onNewPress={() => router.push(ROUTES.MAIN.NEW_DELIVERY_CHALLAN as any)}
                    newButtonLabel={t.delivery_challan || "Delivery Challan"}
                    showFilter={true}
                    onFilterPress={onFilterPress}
                    filterActive={!!(paginationField.store_id || paginationField.company_id || paginationField.start_date || paginationField.fy_id)}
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
                            label: c.view || 'View',
                            icon: 'eye-outline',
                            key: 'view',
                            visible: (x) => (String(x.dc_status_id) === "-1" || (x?.config?.view || false)) && hasPermission(permissionModule.DELIVERY_CHALLAN, permissionActions.VIEW),
                        },
                        {
                            label: c.edit || 'Edit',
                            icon: 'pencil-outline',
                            key: 'edit',
                            visible: (x) => String(x.dc_status_id) !== "-1" && (x?.config?.edit || false) && hasPermission(permissionModule.DELIVERY_CHALLAN, permissionActions.EDIT) && !x?.is_reduce,
                        },
                        {
                            label: t.complete || 'Complete',
                            icon: 'check-circle-outline',
                            key: 'complete',
                            visible: (x) => String(x.dc_status_id) !== "-1" && hasPermission(permissionModule.DELIVERY_CHALLAN, permissionActions.COMPLETE),
                        },
                        {
                            label: c.delete || 'Delete',
                            icon: 'delete-outline',
                            key: 'delete',
                            color: theme.colors.error,
                            visible: (x) => String(x.dc_status_id) !== "-1" && (x?.config?.delete || false) && hasPermission(permissionModule.DELIVERY_CHALLAN, permissionActions.DELETE) && !x?.is_reduce,
                        },
                    ]}
                    onActionPress={handleAction}
                />

                <ConfirmDialog
                    visible={confirmVisible}
                    message={"Are you sure you want to mark this Delivery Challan as completed?"}
                    onConfirm={() => {
                        if (selectedItem) handleComplete(selectedItem.dc_id);
                        setConfirmVisible(false);
                    }}
                    onCancel={() => setConfirmVisible(false)}
                />

                <ConfirmDialog
                    visible={confirmConfig.visible}
                    message={confirmConfig.message}
                    onConfirm={() => confirmConfig.onCancel?.()}
                    onCancel={() => confirmConfig.onCancel?.()}
                />

                <BottomModal
                    visible={filterVisible}
                    onHide={() => setFilterVisible(false)}
                    title={c.filter || 'Filter'}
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
                        label={c.company}
                        options={companyOptions}
                        value={filters.company_id}
                        onSelect={(val) => {
                            setFilters(prev => ({ ...prev, company_id: val as string | null, store_id: null }));
                        }}
                        placeholder={c.select_company}
                        searchable
                        showClear
                    />
                    <CustomDropdown
                        label={t.store || "Store"}
                        options={storeOptions}
                        value={filters.store_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, store_id: val as string | null }))}
                        placeholder={t.select_store}
                        showClear
                        searchable
                        disabled={!filters.company_id}
                    />
                </BottomModal>
            </PageContainer>
        </PermissionGuard>
    );
};

export default DeliveryChallanScreen;
