import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import Toast from 'react-native-toast-message';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { CardAction, GridField } from '@components/CommonDataTable';
import ConfirmDialog from '@components/ConfirmDialog';
import AppSwitch from '@components/AppSwitch';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';

import { AppDispatch, currentScreenLangData, userTheme } from '@store';
import { setGlobalLoading } from '@store/slices/themeSlice';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
import { CommonStyles } from '@/src/styles/common-styles';

import {
  fetchFinancialYearsPagi,
  fetchSingleFinancialYear,
  deleteFinancialYearAction,
  activateFinancialYearAction,
  closeFinancialYearAction,
  financialYearListData,
  financialYearListLoading,
  financialYearListRecords,
} from './financialYearSlice';
import FinancialYearEditModal from './components/FinancialYearEditModal';

const INITIAL_PAGINATION = {
  ...DEFAULT_PAGINATION,
  sortColumn: 'start_year',
};

export default function FinancialYearListScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const insets = useSafeAreaInsets();
  const t = useSelector(currentScreenLangData('financial_year')) || {};
  const c = useSelector(currentScreenLangData('common')) || {};

  const [pagination, setPagination] = useState(INITIAL_PAGINATION);
  const [editVisible, setEditVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [confirmActivate, setConfirmActivate] = useState<any>(null);
  const [isEdit, setIsEdit] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);

  const listData = useSelector(financialYearListData);
  const listLoading = useSelector(financialYearListLoading);
  const totalRecords = useSelector(financialYearListRecords);

  // Fetch list
  const loadList = useCallback(async (params = pagination) => {
    dispatch(setGlobalLoading(true));
    await dispatch(fetchFinancialYearsPagi(params));
    dispatch(setGlobalLoading(false));
  }, [dispatch, pagination]);

  useEffect(() => {
    loadList(pagination);
  }, [pagination, loadList]);

  const columns: GridField[] = [
    { field: 'fy_name', header: t.fy_name || 'FY Name', required: true, isTitle: true },
    { field: 'start_year', header: t.start_year || 'Start Year' },
    { field: 'end_year', header: t.end_year || 'End Year' },
    {
      field: 'is_active',
      header: t.status || 'Status',
      body: (item: any) => (
        <AppSwitch
          value={item.is_active === 1}
          disabled={
            item.is_closed === 1 ||
            item.is_active === 1 ||
            !hasPermission(permissionModule.FINANCIAL_YEAR, permissionActions.ACTIVE)
          }
          onValueChange={() => {
            if (item.is_active === 0) {
              setConfirmActivate(item);
            }
          }}
        />
      ),
    },
    {
      field: 'is_closed',
      header: t.closed || 'Closed',
      body: (item: any) => item.is_closed === 1 ? t.closed || 'Closed' : t.open || 'Open',
    },
  ];

  // Search
  const handleSearchChange = (text: string) => {
    setPagination((prev) => ({ ...prev, searchValue: text, pageIndex: 1 }));
  };

  // Pagination
  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, pageIndex: page, first: (page - 1) * prev.pageSize }));
  };

  // Actions
  const handleNew = () => {
    setIsEdit(false);
    setEditId(null);
    setEditVisible(true);
  };

  const handleEdit = async (item: any) => {
    setIsEdit(true);
    setEditId(item.fy_id);
    await dispatch(fetchSingleFinancialYear(item.fy_id));
    setEditVisible(true);
  };

  const handleDelete = async (item: any) => {
    const res = await dispatch(deleteFinancialYearAction(item.fy_id));
    if (deleteFinancialYearAction.fulfilled.match(res)) {
      Toast.show({ type: 'success', text1: t.delete_success || 'Financial Year deleted successfully' });
      loadList(pagination);
    } else {
      const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to delete Financial Year');
      Toast.show({ type: 'error', text1: errorMsg });
    }
  };

  const handleActivateConfirm = async () => {
    if (!confirmActivate) return;
    dispatch(setGlobalLoading(true));
    const res = await dispatch(activateFinancialYearAction(confirmActivate.fy_id));
    dispatch(setGlobalLoading(false));
    setConfirmActivate(null);
    if (activateFinancialYearAction.fulfilled.match(res)) {
      Toast.show({ type: 'success', text1: t.activate_success || 'Financial Year activated successfully' });
      loadList(pagination);
    } else {
      const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to activate Financial Year');
      Toast.show({ type: 'error', text1: errorMsg });
    }
  };


  const handleRefresh = async () => {
    setRefreshing(true);
    setPagination(INITIAL_PAGINATION);
    await dispatch(fetchFinancialYearsPagi(INITIAL_PAGINATION));
    setRefreshing(false);
  };

  const handleCardAction = (key: string, item: any) => {
    if (key === 'edit') handleEdit(item);
    else if (key === 'delete') handleDelete(item);
    else if (key === 'activate') setConfirmActivate(item);
  };

  const cardActions: CardAction[] = [
    {
      key: 'activate',
      label: t.activate || 'Activate',
      icon: 'check-decagram-outline',
      color: '#10B981',
      visible: (item: any) =>
        item.is_active === 0 &&
        item.is_closed === 0 &&
        hasPermission(permissionModule.FINANCIAL_YEAR, permissionActions.ACTIVE),
    },
    {
      key: 'edit',
      label: t.edit_financial_year || 'Edit',
      icon: 'pencil-outline',
      color: '#3B82F6',
      visible: (item: any) =>
        item.is_closed === 0 &&
        hasPermission(permissionModule.FINANCIAL_YEAR, permissionActions.EDIT),
    },
    {
      key: 'delete',
      label: c.delete || 'Delete',
      icon: 'delete-outline',
      color: '#EF4444',
      visible: (item: any) =>
        item.is_closed === 0 &&
        hasPermission(permissionModule.FINANCIAL_YEAR, permissionActions.DELETE),
    },
  ];

  return (
    <View style={[CommonStyles.screenContainer, { paddingBottom: insets.bottom }]}>
      <PageContainer title={t.financial_year || 'Financial Year'}>
        <CommonDataTable
          gridName={GRID_NAMES.FINANCIAL_YEAR}
          data={listData}
          totalRecords={totalRecords}
          loading={listLoading}
          gridColumns={columns}
          keyExtractor={(item: any) => String(item.fy_id)}
          searchValue={pagination.searchValue}
          onSearchChange={handleSearchChange}
          searchPlaceholder={t.search_by || 'Search by FY Name'}
          showNewButton={hasPermission(permissionModule.FINANCIAL_YEAR, permissionActions.ADD)}
          newButtonLabel={t.new_financial_year || 'New Financial Year'}
          onNewPress={handleNew}
          showFilter={false}
          showRefresh={false}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          pagination={pagination}
          onPageChange={handlePageChange}
          rowsPerPage={pagination.pageSize}
          cardActions={cardActions}
          onActionPress={handleCardAction}
        />
      </PageContainer>

      {/* Edit / New FY */}
      <FinancialYearEditModal
        visible={editVisible}
        onHide={() => setEditVisible(false)}
        isEdit={isEdit}
        editId={editId}
        onSuccess={() => {
          setEditVisible(false);
          loadList(pagination);
        }}
      />

      {/* Activate Confirmation */}
      {confirmActivate && (
        <ConfirmDialog
          visible={!!confirmActivate}
          message={t.activate_confirm || `Are you sure you want to activate financial year ${confirmActivate.fy_name}?`}
          onConfirm={handleActivateConfirm}
          onCancel={() => setConfirmActivate(null)}
        />
      )}


    </View>
  );
}
