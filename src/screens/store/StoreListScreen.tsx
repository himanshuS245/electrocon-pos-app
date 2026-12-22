import React, { useState, useCallback, useMemo } from 'react';
import { View, StyleSheet, TextInput as RNTextInput } from 'react-native';
import AppSwitch from '@components/AppSwitch';
import CommonDataTable, { GridField, CardAction } from '@components/CommonDataTable';
import { useDispatch, useSelector } from 'react-redux';
import {
  AppDispatch,
  RootState,
  currentScreenLangData,
  userTheme,
  fetchStoresPagination,
  selectStoresPagi,
  selectStoresPagiLoading,
  selectStoresPagiTotal,
  toggleStoreStatus,
  removeStoreAction,
  updateStoreStatusLocally,
  fetchSingleStore,
  fetchCompanies,
  clearSingleStore,
  setGlobalLoading,
} from '@store';
import { useFocusEffect, useRouter } from 'expo-router';
import ROUTES from '@constants/route-constants';
import { GRID_NAMES, DEFAULT_PAGINATION, activeOptions, storeCategoryOptions } from '@constants/common-constants';
import PageContainer from '@components/PageContainer';
import ConfirmDialog from '@components/ConfirmDialog';
import Toast from 'react-native-toast-message';
import BottomModal from '@components/BottomModal';
import { theme } from '@theme';
import { AppText as Text } from '@/src/components/AppText';
import usePermission from '@/src/hooks/use-permission';
import { permissionModule, permissionActions } from '@constants/permission-constants';
import { Utils } from '@/src/services';
import AccountDisplay from '@/src/components/AccountDisplay';
import SegmentedControl from '@/src/components/SegmentedControl';
import useGSTINVerifier from '@/src/hooks/useGSTINVerifier';
import { CommonStyles } from '@/src/styles/common-styles';

const StoreListScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { hasPermission } = usePermission();
  const selectedTheme: any = useSelector(userTheme);
  const t: any = useSelector(currentScreenLangData('store')) || {};
  const c: any = useSelector(currentScreenLangData('common')) || {};

  const stores = useSelector(selectStoresPagi);
  const loading = useSelector(selectStoresPagiLoading);
  const totalRecords = useSelector(selectStoresPagiTotal);

  const [pagination, setPagination] = useState(DEFAULT_PAGINATION);
  const [filterVisible, setFilterVisible] = useState(false);
  const [filters, setFilters] = useState({ searchValue: "", type: "2", is_active: "2" });
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [confirmData, setConfirmData] = useState<{ id: any; action: 'status'; targetStatus?: number } | null>(null);

  const { resetVerification } = useGSTINVerifier();

  const loadData = useCallback(async (page = pagination.pageIndex, search = filters.searchValue, currentFilters = filters) => {
    dispatch(setGlobalLoading(true));
    await dispatch(fetchStoresPagination({
      ...DEFAULT_PAGINATION,
      pageIndex: page,
      searchValue: search,
      type: currentFilters.type,
      is_active: currentFilters.is_active,
    }));
    dispatch(setGlobalLoading(false));
  }, [dispatch, pagination.pageSize]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleSearch = (val: string) => {
    setFilters({ ...filters, searchValue: val });
    loadData(1, val);
  };

  const handlePageChange = (page: number) => {
    setPagination(prev => ({ ...prev, pageIndex: page }));
    loadData(page);
  };

  const onActionPress = async (key: string, item: any) => {
    switch (key) {
      case 'view_locations':
        router.push({
          pathname: ROUTES.MAIN.STORE_LOCATIONS,
          params: { id: item.store_id, name: item.store_name }
        } as any);
        break;
      case 'edit':
        dispatch(setGlobalLoading(true));
        try {
          await Promise.all([
            dispatch(fetchSingleStore(item.store_id)),
            dispatch(fetchCompanies())
          ]);
          router.push(`${ROUTES.MAIN.STORE_FORM}?id=${item.store_id}` as any);
        } finally {
          dispatch(setGlobalLoading(false));
        }
        break;
      case 'add_location':
        router.push(`${ROUTES.MAIN.STORE_LOCATION_FORM}?storeId=${item.store_id}&storeName=${item.store_name}` as any);
        break;
      case 'delete':
        handleDelete(item.store_id);
        break;
    }
  };

  const handleDelete = async (id: any) => {
    setIsActionLoading(true);
    try {
      const res = await dispatch(removeStoreAction(id));
      if (removeStoreAction.fulfilled.match(res)) {
        Toast.show({ type: 'success', text1: 'Store deleted successfully' });
        loadData();
      } else {
        const errorMsg = (res.payload as any)?.message || String(res.payload || 'Store deletion failed');
        Toast.show({ type: 'error', text1: errorMsg });
      }
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleStatusToggle = (item: any) => {
    const newStatus = item.is_active === 1 ? 0 : 1;
    setConfirmData({ id: item.store_id, action: 'status', targetStatus: newStatus });
  };

  const confirmAction = async () => {
    if (!confirmData) return;

    setIsActionLoading(true);
    try {
      const res = await dispatch(toggleStoreStatus({ store_id: confirmData.id, is_active: confirmData.targetStatus! }));
      if (toggleStoreStatus.fulfilled.match(res)) {
        dispatch(updateStoreStatusLocally({ store_id: confirmData.id, is_active: confirmData.targetStatus! }));
        Toast.show({ type: 'success', text1: `Store is now ${confirmData.targetStatus === 1 ? 'active' : 'inactive'}` });
      } else {
        const errorMsg = (res.payload as any)?.message || String(res.payload || 'Status update failed');
        Toast.show({ type: 'error', text1: errorMsg });
      }
    } finally {
      setIsActionLoading(false);
      setConfirmData(null);
    }
  };

  const gridColumns: GridField[] = [
    { field: 'store_name', header: t.store_name, isTitle: true, required: true },
    { field: 'company_name', header: t.company, required: true, isSubtitle: true },
    { field: 'type', header: t.type, body: (r) => <Text style={{ textTransform: 'capitalize', fontWeight: 'bold' }}>{r.type}</Text> },
    {
      field: 'stock_account_name',
      header: t.stock_account,
      body: (item) => (
        <AccountDisplay name={item.stock_account_name} number={item.stock_account_number} />
      )
    },
    { field: 'gstin', header: t.gstin },
    {
      field: 'is_active',
      header: t.active,
      isHeaderRight: true,
      body: (item: any) => (
        <AppSwitch
          value={item.is_active === 1}
          onValueChange={() => handleStatusToggle(item)}
          disabled={!hasPermission(permissionModule.STORES, permissionActions.ACTIVE)}
        />
      )
    },
    { field: "created_name", header: t.created_by },
    { field: "created_on", header: t.created_at, body: (r) => Utils.DateFormate(r.created_on) }
  ];

  const cardActions: CardAction[] = useMemo(() => {
    const actions: CardAction[] = [];
    if (hasPermission(permissionModule.STORES, permissionActions.VIEW_ADDRESS)) {
      actions.push({ label: c.view, icon: 'eye-outline', key: 'view_locations' });
    }
    if (hasPermission(permissionModule.STORES, permissionActions.EDIT)) {
      actions.push({ label: c.edit, icon: 'pencil-outline', key: 'edit' });
    }
    if (hasPermission(permissionModule.STORES, permissionActions.ADD_ADDRESS)) {
      actions.push({ label: t.add_store_location, icon: 'plus-circle-outline', key: 'add_location' });
    }
    if (hasPermission(permissionModule.STORES, permissionActions.DELETE)) {
      actions.push({ label: c.delete, icon: 'delete-outline', key: 'delete', color: theme.colors.error });
    }
    return actions;
  }, [c, t, hasPermission]);

  const applyFilters = () => {
    setPagination(prev => ({ ...prev, pageIndex: 1 }));
    loadData(1, filters.searchValue, filters);
    setFilterVisible(false);
  };

  const clearFilters = () => {
    const initial = { searchValue: '', type: '2', is_active: '2' };
    setFilters(initial);
    setPagination(prev => ({ ...prev, pageIndex: 1 }));
    loadData(1, '', initial);
    setFilterVisible(false);
  };

  const handleNewStoreClick = () => {
    dispatch(clearSingleStore());
    dispatch(fetchCompanies());
    resetVerification();
    router.push(ROUTES.MAIN.STORE_FORM as any);
  }

  const isFilterActive = useMemo(() => {
    return filters.searchValue !== '' || filters.type !== '2' || filters.is_active !== '2';
  }, [filters]);

  return (
    <PageContainer title={t.stores || 'Stores'}>
      <CommonDataTable
        gridName={GRID_NAMES.STORE}
        data={stores}
        totalRecords={totalRecords}
        loading={loading}
        gridColumns={gridColumns}
        searchPlaceholder={t.search_by}
        searchValue={filters.searchValue}
        onSearchChange={handleSearch}
        pagination={pagination}
        onPageChange={handlePageChange}
        showNewButton={hasPermission(permissionModule.STORES, permissionActions.ADD)}
        onNewPress={handleNewStoreClick}
        newButtonLabel={t.new_store}
        showFilter
        onFilterPress={() => setFilterVisible(true)}
        filterActive={isFilterActive}
        onClearFilter={clearFilters}
        cardActions={cardActions}
        onActionPress={onActionPress}
        onRefresh={() => loadData(1)}
        refreshing={loading}
      />

      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={c.filter}
        onSubmit={applyFilters}
        onCancel={clearFilters}
      >
        <View style={{ gap: 8 }}>
          <View style={{ marginBottom: 4 }}>
            <Text style={CommonStyles.fieldLabel}>{t.type}</Text>
            <SegmentedControl
              options={storeCategoryOptions(t)}
              value={filters.type}
              onSelect={(val) => setFilters({ ...filters, type: val })}
              containerStyle={{ height: 38 }}
            />
          </View>

          <View style={{ marginBottom: 0 }}>
            <Text style={CommonStyles.fieldLabel}>{t.active_status}</Text>
            <SegmentedControl
              options={activeOptions(t)}
              value={filters.is_active}
              onSelect={(val) => setFilters({ ...filters, is_active: val })}
              containerStyle={{ height: 38 }}
            />
          </View>
        </View>
      </BottomModal>

      {confirmData && (
        <ConfirmDialog
          visible={!!confirmData}
          message={confirmData.targetStatus === 1 ? c.activate_store : c.deactivate_store}
          onConfirm={confirmAction}
          onCancel={() => setConfirmData(null)}
          type="confirm"
          loading={isActionLoading}
        />
      )}
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  filterGroup: {
    ...CommonStyles.filterContent,
    paddingTop: 0,
  },
});

export default StoreListScreen;
