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
    GetQuotationList,
    GetQuotationStatusList,
    UpdateQuotationDocumentStatus,
    DeleteQuotation,
    QuotationConvertToPo,
    AddQuotationReason,
    quotation_data,
    quotation_data_records,
    quotation_data_loading,
    get_quotation_status,
} from './quotationSlice';
import { user_company, getDefaultCompany } from '../user/userSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '../financial_year/financialYearSlice';
import { fetchAllStores, selectStoresGrouped } from '../store/storeSlice';
import { Utils } from '@services';
import { theme } from '@theme';
import { inventoryStyles } from '@styles/inventory-styles';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import { GRID_NAMES, DEFAULT_PAGINATION } from '@constants/common-constants';
import { ROUTES } from '@constants/route-constants';
import usePermission from '@/src/hooks/use-permission';
import PermissionGuard from '@/src/components/PermissionGuard';
import QuotationReasonModal from './components/QuotationReasonModal';
import { exportToExcel } from '@constants/exportUtils';

const QuotationListScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { hasPermission } = usePermission();

    const t = useSelector(currentScreenLangData("purchase_enquiry")) as any;
    const c = useSelector(currentScreenLangData("common")) as any;

    const quotationList = useSelector(quotation_data) || [];
    const totalRecords = useSelector(quotation_data_records) || 0;
    const loading = useSelector(quotation_data_loading);
    const qtStatusList = useSelector(get_quotation_status) || [];
    const stores = useSelector(selectStoresGrouped) || [];
    const companiesData = useSelector(user_company) || [];
    const fyDropdownData = useSelector(selectFinancialYearDropdown) || [];

    const [paginationField, setPaginationField] = useState({
        ...DEFAULT_PAGINATION,
        company_id: null as string | null,
        store_id: null as string | null,
        fy_id: null as string | null,
        status: 0,
        start_date: null as string | null,
        end_date: null as string | null,
    });

    const [filterVisible, setFilterVisible] = useState(false);
    const [filters, setFilters] = useState({
        company_id: null as string | null,
        store_id: null as string | null,
        fy_id: null as string | null,
    });

    const [reasonModalVisible, setReasonModalVisible] = useState(false);
    const [selectedItem, setSelectedItem] = useState<any>(null);
    const [pendingStatusId, setPendingStatusId] = useState<string | null>(null);
    const [reasonLoading, setReasonLoading] = useState(false);

    useEffect(() => {
        dispatch(getDefaultCompany());
        dispatch(fetchFinancialYearDropdown());
    }, [dispatch]);

    useEffect(() => {
        const fetchDefaultCompany = async () => {
            if (companiesData.length > 0 && !paginationField.company_id) {
                const user = await Utils.getStoredUser();
                const defaultComp = user?.default_company_id ? user.default_company_id : null;
                setPaginationField(prev => ({ ...prev, company_id: defaultComp }));
                setFilters(prev => ({ ...prev, company_id: defaultComp }));
            }
        }

        fetchDefaultCompany();
    }, [companiesData]);

    useEffect(() => {
        if (fyDropdownData.length > 0 && !paginationField.fy_id) {
            const defaultFy = fyDropdownData[0].fy_id;
            setPaginationField(prev => ({ ...prev, fy_id: defaultFy }));
            setFilters(prev => ({ ...prev, fy_id: defaultFy }));
        }
    }, [fyDropdownData]);

    const loadData = useCallback(async (params = paginationField) => {
        if (!params.fy_id) return;
        dispatch(GetQuotationList(params));
        dispatch(GetQuotationStatusList(params.company_id as string));
    }, [dispatch]);

    useFocusEffect(
        useCallback(() => {
            loadData(paginationField);
        }, [paginationField.pageIndex, paginationField.searchValue, paginationField.company_id, paginationField.store_id, paginationField.fy_id, paginationField.status, paginationField.start_date, paginationField.end_date])
    );

    const onRefresh = () => {
        loadData(paginationField);
    };

    const handleStatusChange = async (item: any, newStatusId: string) => {
        if (item.qt_status_id === newStatusId) return;

        // Check if the selected status requires a reason
        const statusConfig = qtStatusList.find((s: any) => s.qt_status_id === newStatusId);
        if (statusConfig?.config?.reason) {
            setSelectedItem(item);
            setPendingStatusId(newStatusId);
            setReasonModalVisible(true);
            return;
        }

        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(UpdateQuotationDocumentStatus({
                id: item.quotation_id,
                data: { qt_status_id: newStatusId }
            }));
            if (UpdateQuotationDocumentStatus.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Status updated successfully' });
                onRefresh();
            } else {
                Toast.show({ type: 'error', text1: String(res.payload || 'Failed to update status') });
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const handleReasonSubmit = async (reason: string) => {
        if (!selectedItem || pendingStatusId === null) return;

        setReasonLoading(true);
        try {
            const res = await dispatch(AddQuotationReason({
                id: selectedItem.quotation_id,
                qt_status_id: pendingStatusId,
                cancel_reason: reason
            }));

            if (AddQuotationReason.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Status updated successfully' });
                setReasonModalVisible(false);
                onRefresh();
            } else {
                Toast.show({ type: 'error', text1: String(res.payload || 'Failed to update status') });
            }
        } finally {
            setReasonLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        dispatch(setGlobalLoading(true));
        try {
            const res = await dispatch(DeleteQuotation(id));
            if (DeleteQuotation.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Quotation deleted successfully' });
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
            router.push({ pathname: ROUTES.MAIN.PURCHASE_ENQUIRY + '/details' as any, params: { id: item.quotation_id } });
        } else if (key === 'edit') {
            router.push({ pathname: ROUTES.MAIN.PURCHASE_ENQUIRY + '/details' as any, params: { id: item.quotation_id, mode: 'edit' } });
        } else if (key === 'delete') {
            handleDelete(item.quotation_id);
        } else if (key === 'convert_to_po') {
            router.push({ pathname: ROUTES.MAIN.CONVERT_TO_PO as any, params: { id: item.quotation_id } })
        }
    };

    const getStatusDropdownOptionsByCompany = (company_id: string) => {
        return qtStatusList?.filter((s: any) => s.company_id == company_id)?.map((st: any) => ({
            label: st.qt_status_name,
            value: st.qt_status_id
        }));
    };
    const columns: GridField[] = [
        { field: "quotation_no", header: t.purchase_enquiry_header, required: true, isTitle: true },
        {
            field: "quotation_date",
            header: t.date,
            isSubtitle: true,
            body: (rowData) => Utils.DateFormate(rowData.quotation_date, "DD/MM/YYYY")
        },
        {
            field: "qt_status_id",
            header: t.status,
            isHeaderRight: true,
            body: (rowData) => {
                const canEditStatus = hasPermission(permissionModule.PURCHASE_ENQUIRY, permissionActions.EDIT);
                const isConverted = rowData.qt_status_id === -1 || !!rowData.po_id;

                if (isConverted) {
                    return (
                        <View style={[styles.badge, styles.badgeConverted]}>
                            <Text style={styles.badgeTextConverted}>{t.converted_to_po}</Text>
                        </View>
                    );
                }

                return canEditStatus ? (
                    <View>
                        <CustomDropdown
                            label=""
                            options={getStatusDropdownOptionsByCompany(rowData.company_id)}
                            value={rowData.qt_status_id}
                            onSelect={(val) => handleStatusChange(rowData, val as string)}
                            placeholder={t.select_status}
                            containerStyle={{ minHeight: 30, paddingVertical: 0 }}
                            disabled={rowData.qt_status_id === 0}
                        />
                    </View>
                ) : (
                    <View>
                        <Text style={[inventoryStyles.badge, inventoryStyles[`badge-4`]]}>{rowData.status || "—"}</Text>
                    </View>
                );
            }
        },
        { field: "store_name", header: t.store },
        { field: "fy_name", header: c.financial_year || "Financial Year" },
        { field: "created_by_name", header: t.created_by },
        {
            field: "created_on",
            header: t.created_at,
            body: (r) => Utils.DateFormate(r.created_on)
        },
    ];

    const statusOptions = useMemo(() => {
        const options = [{ id: 0, name: 'All' }];
        qtStatusList.forEach((st: any) => {
            options.push({
                id: st.qt_status_id,
                name: st.qt_status_name
            });
        });
        return options;
    }, [qtStatusList]);

    const storeOptions = useMemo(() => {
        let flat: any[] = [];
        stores.forEach((group: any) => {
            group.items.forEach((item: any) => {
                flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
            });
        });
        return flat;
    }, [stores]);

    const companyOptions = useMemo(() => {
        return companiesData.map((c: any) => ({ label: c.company_name, value: c.company_id }));
    }, [companiesData]);

    const fyOptions = useMemo(() => {
        return fyDropdownData.map((f: any) => ({ label: f.fy_name, value: f.fy_id }));
    }, [fyDropdownData]);

    const onFilterPress = () => {
        setFilters({
            company_id: paginationField.company_id,
            store_id: paginationField.store_id,
            fy_id: paginationField.fy_id,
        });
        dispatch(fetchAllStores());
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
        const defaultComp = user?.default_company_id ? user.default_company_id : null;
        const defaultFy = fyDropdownData.length > 0 ? fyDropdownData[0].fy_id : null;
        setFilters({
            company_id: defaultComp,
            store_id: null,
            fy_id: defaultFy,
        });
        setPaginationField(prev => ({
            ...prev,
            company_id: defaultComp,
            store_id: null,
            fy_id: defaultFy,
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    return (
        <PermissionGuard resource={permissionModule.PURCHASE_ENQUIRY} action={permissionActions.VIEW}>
            <PageContainer title={t.purchase_enquiry_history || 'Purchase Enquiry History'}>
                <CommonDataTable
                    gridName={GRID_NAMES.QUOTATION_LIST}
                    data={quotationList}
                    totalRecords={totalRecords}
                    loading={loading}
                    gridColumns={columns}
                    onRefresh={onRefresh}
                    searchValue={paginationField.searchValue}
                    onSearchChange={(val) => setPaginationField(prev => ({ ...prev, searchValue: val, pageIndex: 1 }))}
                    showNewButton={hasPermission(permissionModule.PURCHASE_ENQUIRY, permissionActions.ADD)}
                    onNewPress={() => {
                        if (hasPermission(permissionModule.PURCHASE_ENQUIRY, permissionActions.ADD)) {
                            router.push(ROUTES.MAIN.NEW_PURCHASE_ENQUIRY as any);
                        } else {
                            Toast.show({ type: 'error', text1: c.no_permission || 'No permission' });
                        }
                    }}
                    newButtonLabel={t.purchase_enquiry || 'Purchase Enquiry'}
                    showFilter={true}
                    onFilterPress={onFilterPress}
                    filterActive={!!(paginationField.store_id || paginationField.start_date || (paginationField.company_id))}
                    onClearFilter={clearFilters}
                    onRefreshClick={onRefresh}
                    showDateRange={true}
                    startDate={paginationField.start_date}
                    endDate={paginationField.end_date}
                    onDateRangeApply={(start, end) => setPaginationField(prev => ({ ...prev, start_date: start, end_date: end, pageIndex: 1 }))}
                    onDateRangeReset={() => setPaginationField(prev => ({ ...prev, start_date: null, end_date: null, pageIndex: 1 }))}
                    statusOptions={statusOptions}
                    activeStatusId={paginationField.status}
                    onStatusChange={(id) => setPaginationField(prev => ({ ...prev, status: id as string, pageIndex: 1 }))}
                    pagination={{
                        pageIndex: paginationField.pageIndex,
                        pageSize: paginationField.pageSize,
                    }}
                    onPageChange={(page) => setPaginationField(prev => ({ ...prev, pageIndex: page }))}
                    downloadExcel={hasPermission(permissionModule.PURCHASE_ENQUIRY, permissionActions.EXPORT)}
                    onDownloadExcel={() => exportToExcel(quotationList, columns, 'Purchase_Enquiry_History')}
                    cardActions={[
                        {
                            label: c.view || 'View',
                            icon: 'eye-outline',
                            key: 'view',
                            visible: (x) => (x.po_id || (x?.config?.view || false)) && hasPermission(permissionModule.PURCHASE_ENQUIRY, permissionActions.VIEW),
                        },
                        {
                            label: c.edit || 'Edit',
                            icon: 'pencil-outline',
                            key: 'edit',
                            visible: (x) => !x.po_id && (x?.config?.edit || false) && hasPermission(permissionModule.PURCHASE_ENQUIRY, permissionActions.EDIT),
                        },
                        {
                            label: c.delete || 'Delete',
                            icon: 'delete-outline',
                            key: 'delete',
                            color: theme.colors.error,
                            visible: (x) => !x.po_id && (x?.config?.delete || false) && hasPermission(permissionModule.PURCHASE_ENQUIRY, permissionActions.DELETE),
                        },
                        {
                            label: t.convert_to_po || 'Convert to PO',
                            icon: 'file-replace-outline',
                            key: 'convert_to_po',
                            visible: (x) => !x?.po_id && (!x?.config?.reason || false) && hasPermission(permissionModule.PURCHASE_ENQUIRY, permissionActions.CONVERT_TO_PO),
                        }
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
                        label={c.company}
                        options={companyOptions}
                        value={filters.company_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, company_id: val as string }))}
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
                        label={t.store || "Store"}
                        options={storeOptions}
                        value={filters.store_id}
                        onSelect={(val) => setFilters(prev => ({ ...prev, store_id: val as string }))}
                        placeholder={t.select_store}
                        showClear
                        searchable
                    />
                </BottomModal>

                <QuotationReasonModal
                    visible={reasonModalVisible}
                    onHide={() => {
                        setReasonModalVisible(false);
                        setSelectedItem(null);
                        setPendingStatusId(null);
                    }}
                    onSubmit={handleReasonSubmit}
                    initialReason={selectedItem?.cancel_reason || ''}
                    loading={reasonLoading}
                />
            </PageContainer>
        </PermissionGuard>
    );
};

const styles = StyleSheet.create({
    badge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    badgeConverted: {
        backgroundColor: '#DBEAFE',
    },
    badgeTextConverted: {
        color: '#1E40AF',
        fontSize: 11,
        fontWeight: '700',
    },
    badgeDraft: {
        backgroundColor: '#F3F4F6',
    },
    badgeTextDraft: {
        color: '#374151',
        fontSize: 11,
        fontWeight: '700',
    },
});

export default QuotationListScreen;
