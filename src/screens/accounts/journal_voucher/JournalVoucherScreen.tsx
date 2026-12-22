import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { useDispatch, useSelector } from 'react-redux';
import Toast from 'react-native-toast-message';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { CardAction, GridField } from '@components/CommonDataTable';
import ConfirmDialog from '@components/ConfirmDialog';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import { ROUTES } from '@constants/route-constants';
import { AppDispatch, currentScreenLangData } from '@store';
import { theme } from '@theme';
import { setGlobalLoading } from '@store/slices/themeSlice';
import { Utils } from '@/src/services';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
import { CommonStyles } from '@/src/styles/common-styles';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import {
  GetAllJournalVoucherList,
  GetJVStatus,
  UpdateJournalVoucherStatus,
  journal_voucher_list,
  journal_voucher_list_loading,
  journal_voucher_list_total_records,
  jvStatus,
} from './journal_voucherSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@/src/screens/financial_year/financialYearSlice';
import CustomDropdown from '@/src/components/CustomDropdown';
import BottomModal from '@/src/components/BottomModal';
import Badge from '@components/Badge';

const INITIAL_PAGINATION = {
  ...DEFAULT_PAGINATION,
  sortColumn: 'created_on',
  status: 0,
  company_id: 0,
  fy_id: null as number | null,
  start_date: null as string | null,
  end_date: null as string | null,
};

export default function JournalVoucherScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const t = useSelector(currentScreenLangData('journal_voucher'));
  const c = useSelector(currentScreenLangData('common'));
  const l = useSelector(currentScreenLangData('layout'));

  const [pagination, setPagination] = useState(INITIAL_PAGINATION);
  const [searchValue, setSearchValue] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [refreshing, setRefreshing] = useState(false);

  const rawStatuses = useSelector(jvStatus) || [];

  const [confirmStatusData, setConfirmStatusData] = useState<any>(null); // { item, status_id, message }

  const voucherData = useSelector(journal_voucher_list);
  const voucherLoading = useSelector(journal_voucher_list_loading);
  const totalRecords = useSelector(journal_voucher_list_total_records);

  const fyDropdownData = useSelector(selectFinancialYearDropdown) || [];
  const [filterVisible, setFilterVisible] = useState(false);
  const [tempFyId, setTempFyId] = useState<number | null>(null);

  // Dispatch fetchFinancialYearDropdown on mount
  useEffect(() => {
    dispatch(fetchFinancialYearDropdown());
  }, [dispatch]);

  // Set default financial year when data loads
  useEffect(() => {
    if (fyDropdownData.length > 0) {
      const activeFy = fyDropdownData.find((fy: any) => fy.is_active === 1) || fyDropdownData[0];
      const fyId = activeFy.fy_id;
      if (pagination.fy_id === null) {
        setPagination(prev => ({
          ...prev,
          fy_id: fyId,
        }));
      }
      if (tempFyId === null) {
        setTempFyId(pagination.fy_id ?? fyId);
      }
    }
  }, [fyDropdownData, pagination.fy_id, tempFyId]);

  const activeFyName = React.useMemo(() => {
    if (!pagination.fy_id || fyDropdownData.length === 0) return '';
    const activeFy = fyDropdownData.find((fy: any) => String(fy.fy_id) === String(pagination.fy_id));
    return activeFy ? activeFy.fy_name : '';
  }, [fyDropdownData, pagination.fy_id]);

  const handleFilterPress = () => {
    setTempFyId(pagination.fy_id);
    setFilterVisible(true);
  };

  const clearFilters = () => {
    const firstFy = fyDropdownData.length > 0 ? fyDropdownData.find((fy: any) => fy.is_active === 1) || fyDropdownData[0] : null;
    const firstFyId = firstFy ? firstFy.fy_id : null;
    setPagination(prev => ({
      ...prev,
      fy_id: firstFyId,
      pageIndex: 1
    }));
    setTempFyId(firstFyId);
    setFilterVisible(false);
  };

  // ─── Fetch Statuses ───────────────────────────────────────────────────────────
  const statusOptions = React.useMemo(() => {
    const formatted = rawStatuses.map((s: any) => ({
      id: s.jv_status_id,
      name: s.jv_status_name,
      config: s.config,
      count: s.count
    }));
    return Utils.statusTabsCreate(formatted, [{ id: 0, name: c?.all || 'All' }]);
  }, [rawStatuses, c?.all]);

  // ─── Fetch list ───────────────────────────────────────────────────────────
  const loadList = useCallback(async (params = pagination) => {
    dispatch(setGlobalLoading(true));
    await dispatch(GetAllJournalVoucherList(params));
    dispatch(GetJVStatus());
    dispatch(setGlobalLoading(false));
  }, [dispatch, pagination]);

  useEffect(() => {
    if (pagination.fy_id === null) {
      return;
    }
    loadList(pagination);
  }, [pagination.status, pagination.pageIndex, pagination.pageSize, pagination.sortColumn, pagination.orderBy, pagination.searchValue, pagination.fy_id, pagination.start_date, pagination.end_date]);

  // Re-fetch when screen comes back into focus (e.g. after form submission)
  useFocusEffect(
    useCallback(() => {
      if (pagination.fy_id === null) {
        return;
      }
      loadList(pagination);
    }, [loadList, pagination.fy_id])
  );

  const jvColumns: GridField[] = [
    { field: 'voucher_no', header: t?.voucher_no, isTitle: true, required: true },
    { field: 'voucher_type', header: t?.voucher_type, required: true },
    { field: 'company_name', header: t?.company, isSubtitle: true, required: true },
    { field: 'fy_name', header: l?.financial_year || 'Financial Year' },
    {
      field: 'posting_date',
      header: t?.posting_date,
      body: (item: any) => Utils.DateFormate(item.posting_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY),
    },
    {
      field: 'narration',
      header: t?.narration,
      body: (item: any) => {
        return item?.narration?.length > 30 ? item.narration.substring(0, 30) + '...' : item?.narration;
      }
    },
    {
      field: 'jv_status_name',
      header: t?.status,
      isHeaderRight: true,
      required: true,
      body: (item: any) => (
        <Text style={[styles.badge, styles[`badge-${item?.config?.severity}` as keyof typeof styles] as any]}>
          {item?.jv_status_name}
        </Text>
      ),
    },
    { field: 'payment_type', header: t?.payment_type },
    { field: 'mode_of_payment', header: t?.mode_of_payment },
    { field: 'total_debit', header: t?.debit, body: (item: any) => Utils.RupeesDisplay(item.total_debit) },
    { field: 'total_credit', header: t?.credit, body: (item: any) => Utils.RupeesDisplay(item.total_credit) },
    { field: 'created_name', header: t?.created_by },
    {
      field: 'created_on',
      header: t?.created_at,
      body: (item: any) => Utils.DateFormate(item.created_on),
    },
  ];

  // ─── Search with debounce ─────────────────────────────────────────────────
  const handleSearchChange = (text: string) => {
    setSearchValue(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPagination((prev) => ({ ...prev, searchValue: text, pageIndex: 1 }));
    }, 500);
  };

  // ─── Pagination ───────────────────────────────────────────────────────────
  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, pageIndex: page, first: (page - 1) * prev.pageSize }));
  };

  // ─── New / Edit / View ───────────────────────────────────────────────────────────
  const handleNew = () => {
    router.push({ pathname: ROUTES.MAIN.JOURNALS_FORM as any, params: { id: 0 } });
  };

  const handleEdit = (item: any) => {
    router.push({ pathname: ROUTES.MAIN.JOURNALS_FORM as any, params: { id: item.journal_id } });
  };

  const handleView = (item: any) => {
    router.push({ pathname: ROUTES.MAIN.JOURNALS_FORM as any, params: { id: item.journal_id, mode: 'view' } });
  };

  // ─── Status Update Handlers ─────────────────────────────────────────────────
  const processStatusUpdate = async () => {
    if (!confirmStatusData) return;
    const { item, status_id } = confirmStatusData;
    dispatch(setGlobalLoading(true));
    const res = await dispatch(UpdateJournalVoucherStatus({ id: item.journal_id, status_id }));
    if (UpdateJournalVoucherStatus.fulfilled.match(res)) {
      Toast.show({ type: 'success', text1: 'Status Updated Successfully' });
      loadList(pagination);
    } else {
      const errorMsg = (res.payload as any) || 'Failed to update status';
      Toast.show({ type: 'error', text1: errorMsg });
    }
    dispatch(setGlobalLoading(false));
    setConfirmStatusData(null);
  };

  // ─── Refresh ──────────────────────────────────────────────────────────────
  const handleRefresh = async () => {
    setRefreshing(true);
    setSearchValue('');
    setPagination({ ...INITIAL_PAGINATION, status: pagination.status });
    await dispatch(GetAllJournalVoucherList({ ...INITIAL_PAGINATION, status: pagination.status }));
    setRefreshing(false);
  };

  // ─── Card action handler ──────────────────────────────────────────────────
  const handleCardAction = (key: string, item: any) => {
    if (key === 'edit') handleEdit(item);
    else if (key === 'view') handleView(item);
    else if (key === 'posted') {
      setConfirmStatusData({ item, status_id: 2, message: `Are you sure you want to mark ${item.voucher_no} as Posted?` });
    } else if (key === 'cancel') {
      setConfirmStatusData({ item, status_id: 3, message: `Are you sure you want to Cancel ${item.voucher_no}?` });
    } else if (key === 'amend') {
      setConfirmStatusData({ item, status_id: 1, message: `Are you sure you want to Amend ${item.voucher_no}?` });
    }
  };

  const cardActions: CardAction[] = [
    {
      key: 'view',
      label: c?.view || 'View',
      icon: 'eye-outline',
      color: theme.colors.primary,
      visible: (item) => !!item?.config?.view && hasPermission(permissionModule.JOURNAL_VOUCHER, permissionActions.VIEW),
    },
    {
      key: 'edit',
      label: t?.edit || 'Edit',
      icon: 'pencil-outline',
      color: theme.colors.primary,
      visible: (item) => !!item?.config?.edit && hasPermission(permissionModule.JOURNAL_VOUCHER, permissionActions.EDIT),
    },
    {
      key: 'posted',
      label: t?.posted || 'Posted',
      icon: 'check-circle-outline',
      color: theme.colors.success,
      visible: (item) => !!item?.config?.posted && hasPermission(permissionModule.JOURNAL_VOUCHER, permissionActions.POSTED),
    },
    {
      key: 'cancel',
      label: t?.cancel_jv || 'Cancel JV',
      icon: 'close-circle-outline',
      color: theme.colors.error,
      visible: (item) => !!item?.config?.cancel && hasPermission(permissionModule.JOURNAL_VOUCHER, permissionActions.CANCEL),
    },
    {
      key: 'amend',
      label: t?.amend_jv || 'Amend JV',
      icon: 'arrow-u-left-top',
      color: theme.colors.primary,
      visible: (item) => !!item?.config?.amend && hasPermission(permissionModule.JOURNAL_VOUCHER, permissionActions.AMEND),
    },
  ];


  return (
    <View style={[CommonStyles.screenContainer, { paddingBottom: insets.bottom }]}>
      <PageContainer title={l?.journal_voucher}>
        <CommonDataTable
          gridName={GRID_NAMES.JOURNAL_VOUCHER}
          data={voucherData}
          totalRecords={totalRecords}
          loading={voucherLoading}
          gridColumns={jvColumns}
          keyExtractor={(item: any) => String(item.journal_id)}
          searchValue={searchValue}
          onSearchChange={handleSearchChange}
          searchPlaceholder={t?.search_by_category_section_entity || 'Search'}
          showNewButton={hasPermission(permissionModule.JOURNAL_VOUCHER, permissionActions.ADD)}
          newButtonLabel={t?.new_journal_voucher || 'New Journal Voucher'}
          onNewPress={handleNew}
          showFilter={true}
          filterActive={pagination.fy_id !== null && fyDropdownData.length > 0 && pagination.fy_id !== fyDropdownData[0].fy_id}
          onFilterPress={handleFilterPress}
          onClearFilter={clearFilters}
          showRefresh={false}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          showDateRange={true}
          startDate={pagination.start_date}
          endDate={pagination.end_date}
          onDateRangeApply={(start, end) => setPagination(prev => ({ ...prev, start_date: start, end_date: end, pageIndex: 1 }))}
          onDateRangeReset={() => setPagination(prev => ({ ...prev, start_date: null, end_date: null, pageIndex: 1 }))}
          pagination={pagination}
          fyId={pagination.fy_id}
          onPageChange={handlePageChange}
          rowsPerPage={pagination.pageSize}
          cardActions={cardActions}
          onActionPress={handleCardAction}
          statusOptions={statusOptions}
          activeStatusId={pagination.status}
          onStatusChange={(statusId) => {
            const id = Number(statusId);
            setPagination((prev) => ({ ...prev, status: id, pageIndex: 1 }));
          }}
        />

      </PageContainer>

      {confirmStatusData && (
        <ConfirmDialog
          visible={!!confirmStatusData}
          message={confirmStatusData.message}
          onConfirm={processStatusUpdate}
          onCancel={() => setConfirmStatusData(null)}
        />
      )}

      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={c?.filter || 'Filter'}
        onSubmit={() => {
          setPagination((prev) => ({
            ...prev,
            fy_id: tempFyId,
            pageIndex: 1
          }));
          setFilterVisible(false);
        }}
        onCancel={() => {
          setFilterVisible(false);
        }}
      >
        <CustomDropdown
          dense
          label={c?.financial_year || 'Financial Year'}
          options={fyDropdownData.map((fy: any) => ({ label: fy.fy_name, value: fy.fy_id }))}
          value={tempFyId}
          onSelect={(val) => setTempFyId(val ? Number(val) : null)}
          placeholder={c?.select_financial_year || 'Select Financial Year'}
          searchable
        />
      </BottomModal>
    </View>
  );
}

