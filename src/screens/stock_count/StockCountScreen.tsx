import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState, currentScreenLangData, userTheme, setGlobalLoading } from '@store';
import {
    getAllSCPaginated,
    deleteStockCountingbyID,
    FinalizeStockCounting,
    stock_countings,
    stock_countings_records,
    stock_countings_loading,
    stock_count_status,
    getAllStockCounting,
    all_stock_countings,
    clearStockCountingData,
    getStockCountStatus,
} from './stock_countSlice';
import { GRID_NAMES, DEFAULT_PAGINATION } from '@constants/common-constants';
import { ROUTES } from '@constants/route-constants';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import { fetchAllStores, selectStoresGrouped } from '../store/storeSlice';
import Toast from 'react-native-toast-message';
import { Utils } from '@/src/services';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import PermissionGuard from '@/src/components/PermissionGuard';
import CommonDataTable, { GridField, CardAction } from '@components/CommonDataTable';
import PageContainer from '@components/PageContainer';
import { inventoryStyles as styles } from '@/src/styles/inventory-styles';
import { AppText as Text } from '@components/AppText';
import { useRouter } from 'expo-router';
import ConfirmDialog from '@components/ConfirmDialog';
import ToggleLongText from '@/src/components/ToggleLongText';

const StockCountScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { hasPermission } = usePermission();

    const t = useSelector(currentScreenLangData("stock_counting")) as any;
    const c = useSelector(currentScreenLangData("common")) as any;

    const data = useSelector(stock_countings) || [];
    const totalRecords = useSelector(stock_countings_records) || 0;
    const loading = useSelector(stock_countings_loading);
    const rawStatuses = useSelector(stock_count_status) || [];
    const stores = useSelector(selectStoresGrouped) || [];
    const allSCList = useSelector(all_stock_countings) || [];

    const [paginationField, setPaginationField] = useState({
        ...DEFAULT_PAGINATION,
        stock_count_id: null as string | null,
        store_id: null as string | null,
        stock_count_status_id: 0,
    });

    const [filterVisible, setFilterVisible] = useState(false);
    const [filters, setFilters] = useState({
        stock_count_id: null as string | null,
        store_id: null as string | null,
        stock_count_status_id: 0,
    });
    const [confirmVerifyVisible, setConfirmVerifyVisible] = useState(false);
    const [pendingItem, setPendingItem] = useState<any>(null);

    const loadData = useCallback(async (params = paginationField) => {
        dispatch(setGlobalLoading(true));
        await dispatch(getAllSCPaginated(params));
        dispatch(setGlobalLoading(false));
    }, [dispatch]);

    useEffect(() => {
        const init = async () => {
            dispatch(getStockCountStatus());
            await loadData();
        };
        init();
    }, [dispatch]);

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            loadData(paginationField);
        }, paginationField.searchValue ? 500 : 0);

        return () => clearTimeout(delayDebounceFn);
    }, [
        paginationField.pageIndex,
        paginationField.searchValue,
        paginationField.stock_count_status_id,
        paginationField.store_id,
        paginationField.stock_count_id,
        paginationField.start_date,
        paginationField.end_date,
    ]);

    const onRefresh = () => loadData(paginationField);
    const handleNewPress = () => {
        dispatch(clearStockCountingData());
        router.push(ROUTES.MAIN.NEW_STOCK_COUNTING as any);
    }
    const statusOptions = useMemo(() => {
        const formatted = rawStatuses.map((s: any) => ({
            id: s.stock_count_status_id,
            name: s.stock_count_status_name,
            count: s.count
        }));
        return Utils.statusTabsCreate(formatted, [{ id: 0, name: "All" }]);
    }, [rawStatuses]);

    const columns: GridField[] = [
        { field: "sc_number", header: t.sc_number || "SC#", required: true, isTitle: true },
        {
            field: "stock_count_date",
            header: t.sc_date_days_ago || "Date",
            isSubtitle: true,
            body: (rowData) => {
                const dateStr = Utils.DateFormate(rowData.stock_count_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY);
                const days = Number(Utils.DaysAgo(rowData.stock_count_date));
                return (
                    <View style={styles.daysAgoContainer}>
                        <Text style={styles.dateText}>{dateStr}</Text>
                        {days > 0 && (
                            <View style={styles.daysBadge}>
                                <Text style={styles.daysText}>{days} days ago</Text>
                            </View>
                        )}
                    </View>
                );
            }
        },
        {
            field: "stock_count_status_name",
            header: t.status || "Status",
            required: true,
            isHeaderRight: true,
            body: (rowData) => {
                const severity = rowData?.config?.severity || 'info';
                const badgeStyle = (styles as any)[`badge-${severity}`] || (styles as any)[`badge-1`];
                return (
                    <Text style={[styles.badge, badgeStyle]}>
                        {rowData.stock_count_status_name}
                    </Text>
                );
            }
        },
        {
            field: "remarks", header: t.remarks, body: (rowData) => (
                <ToggleLongText text={rowData.remarks} />
            ),
        },
        { field: "store_name", header: t.store || "Store" },
        { field: "created_by_name", header: t.created_by },
        {
            field: "created_on",
            header: c.created_at || "Created At",
            body: (r) => Utils.DateFormate(r.created_on)
        },
    ];

    const cardActions: CardAction[] = [
        {
            label: c.view || "View",
            icon: "eye-outline",
            key: "view",
            visible: (x) => x?.config?.view && hasPermission(permissionModule.STOCK_COUNTING, permissionActions.VIEW),
        },
        {
            label: c.edit || "Edit",
            icon: "pencil-outline",
            key: "edit",
            visible: (x) => x?.config?.edit && hasPermission(permissionModule.STOCK_COUNTING, permissionActions.EDIT),
        },
        {
            label: t.verify || "Verify",
            icon: "check-circle-outline",
            key: "verify",
            color: "#10B981",
            visible: (x) => !x?.config?.verify && hasPermission(permissionModule.STOCK_COUNTING, permissionActions.VERIFY),
        },
        {
            label: c.delete || "Delete",
            icon: "delete-outline",
            key: "delete",
            color: "#EF4444",
            visible: (x) => x?.config?.delete && hasPermission(permissionModule.STOCK_COUNTING, permissionActions.DELETE),
        },
    ];

    const handleAction = async (key: string, item: any) => {
        if (key === 'edit') {
            dispatch(clearStockCountingData());
            router.push(`${ROUTES.MAIN.STOCK_COUNTING_DETAILS}?id=${item.stock_count_id}&mode=edit` as any);
        } else if (key === 'view') {
            dispatch(clearStockCountingData());
            router.push(`${ROUTES.MAIN.STOCK_COUNTING_DETAILS}?id=${item.stock_count_id}&mode=view` as any);
        } else if (key === 'delete') {
            const res = await dispatch(deleteStockCountingbyID(item.stock_count_id));
            if (deleteStockCountingbyID.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: 'Stock count deleted successfully' });
                onRefresh();
            } else {
                Toast.show({ type: 'error', text1: res.payload as string || 'Failed to delete stock count' });
            }
        } else if (key === 'verify') {
            setPendingItem(item);
            setConfirmVerifyVisible(true);
        }
    };

    const handleVerify = async () => {
        if (!pendingItem) return;
        const res = await dispatch(FinalizeStockCounting(pendingItem.stock_count_id));
        setConfirmVerifyVisible(false);
        if (FinalizeStockCounting.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: 'Stock count verified successfully' });
            onRefresh();
        } else {
            Toast.show({ type: 'error', text1: res.payload as string || 'Failed to verify stock count' });
        }
    };

    const storeOptions = useMemo(() => {
        let flat: any[] = [];
        stores.forEach((group: any) => {
            group.items.forEach((item: any) => {
                flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
            });
        });
        return flat;
    }, [stores]);


    const scOptions = useMemo(() => allSCList?.map(sc => ({
        label: sc.company_name ? `${sc.company_name} - ${sc.sc_number}` : sc.sc_number,
        value: sc.stock_count_id
    })), [allSCList]);

    const openFilter = () => {
        setFilters({
            stock_count_id: paginationField.stock_count_id,
            store_id: paginationField.store_id,
            stock_count_status_id: paginationField.stock_count_status_id,
        });
        setFilterVisible(true);
        dispatch(getAllStockCounting());
        dispatch(fetchAllStores());
    };

    const applyFilters = () => {
        setPaginationField(prev => ({
            ...prev,
            stock_count_id: filters.stock_count_id,
            store_id: filters.store_id,
            stock_count_status_id: filters.stock_count_status_id,
            pageIndex: 1,
        }));
        setFilterVisible(false);
    };

    const clearFilters = () => {
        const initial = { stock_count_id: null, store_id: null, stock_count_status_id: 0 };
        setFilters(initial);
        setPaginationField(prev => ({
            ...prev,
            ...initial,
            searchValue: "",
            start_date: null,
            end_date: null,
            pageIndex: 1,
        }));
        setFilterVisible(false);

    };

    const isFilterActive = useMemo(() => {
        return paginationField.stock_count_id !== null ||
            paginationField.store_id !== null ||
            paginationField.stock_count_status_id !== 0 ||
            paginationField.start_date !== null || paginationField.end_date !== null || paginationField.searchValue !== "";
    }, [paginationField]);

    return (
        <PermissionGuard resource={permissionModule.STOCK_COUNTING} action={permissionActions.VIEW}>
            <PageContainer title={t.stock_counting || "Stock Counting"}>
                <CommonDataTable
                    gridName={GRID_NAMES.STOCK_COUNTING}
                    data={data}
                    totalRecords={totalRecords}
                    loading={loading}
                    gridColumns={columns}
                    onRefresh={onRefresh}
                    searchValue={paginationField.searchValue}
                    onSearchChange={(val) => setPaginationField(prev => ({ ...prev, searchValue: val, pageIndex: 1 }))}
                    onNewPress={handleNewPress}
                    newButtonLabel={t.new_stock_counting}
                    showNewButton={hasPermission(permissionModule.STOCK_COUNTING, permissionActions.ADD)}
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
                    activeStatusId={paginationField.stock_count_status_id}
                    onStatusChange={(id) => setPaginationField(prev => ({ ...prev, stock_count_status_id: Number(id), pageIndex: 1 }))}
                    pagination={{
                        pageIndex: paginationField.pageIndex,
                        pageSize: paginationField.pageSize,
                    }}
                    onPageChange={(page) => setPaginationField(prev => ({ ...prev, pageIndex: page }))}
                    cardActions={cardActions}
                    onActionPress={handleAction}
                    onRefreshClick={onRefresh}
                />

                <BottomModal
                    visible={filterVisible}
                    onHide={() => setFilterVisible(false)}
                    title={c.filter || "Filter"}
                    onSubmit={applyFilters}
                    onCancel={clearFilters}
                >
                    <View style={{ gap: 10 }}>
                        <CustomDropdown
                            label={t.store || "Store"}
                            placeholder={t.select_store || "Select Store"}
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
                            label={t.sc_number || "SC#"}
                            placeholder={t.select_sc || "Select SC#"}
                            options={scOptions}
                            value={filters.stock_count_id}
                            onSelect={(val) => setFilters(prev => ({ ...prev, stock_count_id: val }))}
                            showClear={true}
                            searchable={true}
                            dense={true}
                            containerStyle={{ marginVertical: 0, width: '100%' }}
                            style={{ height: 38, width: '100%' }}
                        />
                    </View>
                </BottomModal>

                <ConfirmDialog
                    visible={confirmVerifyVisible}
                    message={t.confirm_message}
                    onConfirm={handleVerify}
                    onCancel={() => setConfirmVerifyVisible(false)}
                    type="confirm"
                />
            </PageContainer>
        </PermissionGuard>
    );
};

export default StockCountScreen;
