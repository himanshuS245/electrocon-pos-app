import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { useDispatch, useSelector } from 'react-redux';
import Toast from 'react-native-toast-message';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { CardAction, GridField } from '@components/CommonDataTable';
import ConfirmDialog from '@components/ConfirmDialog';
import SegmentedControl from '@components/SegmentedControl';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import { ROUTES } from '@constants/route-constants';
import { AppDispatch, RootState, currentScreenLangData } from '@store';
import { theme } from '@theme';
import { setGlobalLoading } from '@store/slices/themeSlice';
import { Utils } from '@/src/services';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
import { CommonStyles } from '@/src/styles/common-styles';
import {
  GetCreditNoteList,
  GetDebitNoteList,
  PostCreditNote,
  PostDebitNote,
  CancelCreditNote,
  CancelDebitNote,
  selectCreditNoteList,
  selectCreditNoteTotal,
  selectCreditNoteLoading,
  selectDebitNoteList,
  selectDebitNoteTotal,
  selectDebitNoteLoading,
} from './debitCreditNoteSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@/src/screens/financial_year/financialYearSlice';
import { companies, getAllCompany } from '@/src/screens/company/companySlice';
import CustomDropdown from '@/src/components/CustomDropdown';
import BottomModal from '@/src/components/BottomModal';
import Badge from '@components/Badge';

const INITIAL_PAGINATION = {
  ...DEFAULT_PAGINATION,
  sortColumn: 'created_at',
  status: 0,
  company_id: 0,
  fy_id: null as number | null,
  start_date: null as string | null,
  end_date: null as string | null,
};

export default function DebitCreditNoteScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const t = useSelector(currentScreenLangData('debit_credit_note')) as any;
  const c = useSelector(currentScreenLangData('common')) as any;

  const clientData = useSelector((state: RootState) => state.auth?.clientData);
  const companyId = clientData?.default_company_id || 0;

  const [activeTab, setActiveTab] = useState<'credit' | 'debit'>('credit');
  const [pagination, setPagination] = useState({
    ...INITIAL_PAGINATION,
    company_id: companyId,
  });
  const [searchValue, setSearchValue] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [refreshing, setRefreshing] = useState(false);
  const [confirmActionData, setConfirmActionData] = useState<any>(null); // { item, action, message }

  const fyDropdownData = useSelector(selectFinancialYearDropdown) || [];
  const companiesList = useSelector(companies) || [];
  const [filterVisible, setFilterVisible] = useState(false);
  const [tempFyId, setTempFyId] = useState<number | null>(null);
  const [tempCompanyId, setTempCompanyId] = useState<string | null>(null);

  const companyOptions = React.useMemo(() => {
    return (companiesList || []).map((c: any) => ({ label: c.company_name, value: String(c.company_id) }));
  }, [companiesList]);

  // Selector mappings based on activeTab
  const creditList = useSelector(selectCreditNoteList);
  const creditTotal = useSelector(selectCreditNoteTotal);
  const creditLoading = useSelector(selectCreditNoteLoading);

  const debitList = useSelector(selectDebitNoteList);
  const debitTotal = useSelector(selectDebitNoteTotal);
  const debitLoading = useSelector(selectDebitNoteLoading);

  const notesData = activeTab === 'credit' ? creditList : debitList;
  const notesTotal = activeTab === 'credit' ? creditTotal : debitTotal;
  const notesLoading = activeTab === 'credit' ? creditLoading : debitLoading;

  useEffect(() => {
    dispatch(getAllCompany());
    dispatch(fetchFinancialYearDropdown());
  }, [dispatch]);

  // Synchronize default companyId when auth resolves it
  useEffect(() => {
    if (companyId) {
      setPagination(prev => ({
        ...prev,
        company_id: prev.company_id || companyId,
      }));
    }
  }, [companyId]);

  // Set default financial year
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

  const loadList = useCallback(
    (pageParams = pagination) => {
      const payload = {
        ...pageParams,
        search: searchValue,
        searchValue: searchValue,
        company_id: pageParams.company_id || companyId,
      };
      if (activeTab === 'credit') {
        dispatch(GetCreditNoteList(payload));
      } else {
        dispatch(GetDebitNoteList(payload));
      }
    },
    [dispatch, activeTab, searchValue, companyId, pagination]
  );

  useEffect(() => {
    if (pagination.fy_id !== null) {
      loadList();
    }
  }, [loadList, pagination.pageIndex, pagination.status, pagination.fy_id, pagination.company_id, pagination.start_date, pagination.end_date]);

  useFocusEffect(
    useCallback(() => {
      if (pagination.fy_id !== null) {
        loadList();
      }
    }, [loadList, pagination.fy_id])
  );

  // Handle Search Input Debounce
  const handleSearchChange = (value: string) => {
    setSearchValue(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPagination((prev) => ({ ...prev, pageIndex: 1 }));
    }, 500);
  };

  const clearFilters = () => {
    const activeFy = fyDropdownData.find((fy: any) => fy.is_active === 1) || fyDropdownData[0];
    const fyId = activeFy?.fy_id || null;
    setPagination({
      ...INITIAL_PAGINATION,
      fy_id: fyId,
      company_id: companyId,
    });
    setTempFyId(fyId);
    setTempCompanyId(companyId ? String(companyId) : null);
    setSearchValue('');
  };

  const handleFilterPress = () => {
    setTempFyId(pagination.fy_id);
    setTempCompanyId(pagination.company_id ? String(pagination.company_id) : null);
    setFilterVisible(true);
  };

  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, pageIndex: page, first: (page - 1) * prev.pageSize }));
  };

  const handleNew = () => {
    router.push({ pathname: ROUTES.MAIN.DEBITCREDITNOTE_FORM as any, params: { id: 0, type: activeTab } });
  };

  const handleView = (item: any) => {
    const id = item.cn_id || item.dn_id;
    router.push({ pathname: ROUTES.MAIN.DEBITCREDITNOTE_FORM as any, params: { id, mode: 'view', type: activeTab } });
  };

  const processAction = async () => {
    if (!confirmActionData) return;
    const { item, action } = confirmActionData;
    const id = item.cn_id || item.dn_id;
    dispatch(setGlobalLoading(true));

    let res: any;
    if (action === 'post' || action === 'posted') {
      res = activeTab === 'credit' ? await dispatch(PostCreditNote(id)) : await dispatch(PostDebitNote(id));
    } else {
      res = activeTab === 'credit' ? await dispatch(CancelCreditNote(id)) : await dispatch(CancelDebitNote(id));
    }

    if (res?.meta?.requestStatus === 'fulfilled') {
      Toast.show({
        type: 'success',
        text1: action === 'post' || action === 'posted' ? (t?.post_success || 'Note Posted Successfully') : (t?.cancel_success || 'Note Cancelled Successfully'),
      });
      loadList();
    } else {
      const errorMsg = (res?.payload as any) || (action === 'post' || action === 'posted' ? (t?.post_failed || 'Failed to post note') : (t?.cancel_failed || 'Failed to cancel note'));
      Toast.show({ type: 'error', text1: errorMsg });
    }
    dispatch(setGlobalLoading(false));
    setConfirmActionData(null);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setSearchValue('');
    const clearPage = { ...INITIAL_PAGINATION, company_id: companyId };
    setPagination(clearPage);
    if (activeTab === 'credit') {
      await dispatch(GetCreditNoteList(clearPage));
    } else {
      await dispatch(GetDebitNoteList(clearPage));
    }
    setRefreshing(false);
  };

  const handleCardAction = (key: string, item: any) => {
    const num = item.cn_number || item.dn_number || '';
    if (key === 'view') {
      handleView(item);
    } else if (key === 'post' || key === 'posted') {
      setConfirmActionData({ item, action: 'post', message: `Are you sure you want to mark ${num} as Posted?` });
    } else if (key === 'cancel') {
      setConfirmActionData({ item, action: 'cancel', message: `Are you sure you want to Cancel ${num}?` });
    }
  };

  const renderStatusBadge = (rowData: any) => {
    const statusId = rowData.cn_status_id || rowData.dn_status_id;
    const statusName = rowData.cn_status_name || rowData.dn_status_name || 'Unknown';

    let type: 'default' | 'primary' | 'success' | 'warning' | 'danger' = 'default';
    if (statusId === 2) type = 'primary';       // Posted
    if (statusId === 3) type = 'success';       // Fully Applied
    if (statusId === 5) type = 'warning';       // Partially Applied
    if (statusId === 4) type = 'danger';        // Cancelled

    return <Badge text={statusName} type={type} />;
  };

  const creditColumns: GridField[] = [
    { field: 'cn_number', header: t?.number || 'Number', isTitle: true, required: true },
    { field: 'cn_date', header: t?.date || 'Date', body: (r: any) => Utils.DateFormate(r.cn_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY) },
    { field: 'party_name', header: t?.customer || 'Customer', isSubtitle: true, required: true },
    { field: 'amount', header: t?.amount || 'Amount', body: (r: any) => Utils.RupeesDisplay(r.amount) },
    { field: 'balance_amount', header: t?.balance || 'Balance', body: (r: any) => Utils.RupeesDisplay(r.balance_amount) },
    {
      field: 'cn_status_name', header: t?.status || 'Status', isHeaderRight: true, required: true,
      body: (r: any) => <Badge label={r.cn_status_name || 'Unknown'} severity={r.cn_status_id === 2 ? 'info' : r.cn_status_id === 3 ? 'success' : r.cn_status_id === 4 ? 'danger' : r.cn_status_id === 5 ? 'warning' : 'secondary'} />,
    },
  ];

  const debitColumns: GridField[] = [
    { field: 'dn_number', header: t?.number || 'Number', isTitle: true, required: true },
    { field: 'dn_date', header: t?.date || 'Date', body: (r: any) => Utils.DateFormate(r.dn_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY) },
    { field: 'party_name', header: t?.vendor || 'Vendor', isSubtitle: true, required: true },
    { field: 'amount', header: t?.amount || 'Amount', body: (r: any) => Utils.RupeesDisplay(r.amount) },
    { field: 'balance_amount', header: t?.balance || 'Balance', body: (r: any) => Utils.RupeesDisplay(r.balance_amount) },
    {
      field: 'dn_status_name', header: t?.status || 'Status', isHeaderRight: true, required: true,
      body: (r: any) => <Badge label={r.dn_status_name || 'Unknown'} severity={r.dn_status_id === 2 ? 'info' : r.dn_status_id === 3 ? 'success' : r.dn_status_id === 4 ? 'danger' : r.dn_status_id === 5 ? 'warning' : 'secondary'} />,
    },
  ];

  const cardActions: CardAction[] = [
    {
      key: 'view',
      label: c?.view || 'View',
      icon: 'eye-outline',
      color: theme.colors.primary,
      visible: () => hasPermission(permissionModule.DEBIT_CREDIT_NOTE, permissionActions.VIEW),
    },
    {
      key: 'post',
      label: 'Post',
      icon: 'check-circle-outline',
      color: theme.colors.success,
      visible: (item: any) => !item.cn_status_id ? (item.dn_status_id === 1) : (item.cn_status_id === 1),
    },
    {
      key: 'cancel',
      label: c?.cancel || 'Cancel',
      icon: 'close-circle-outline',
      color: theme.colors.error,
      visible: (item: any) => !item.cn_status_id ? (item.dn_status_id === 1) : (item.cn_status_id === 1),
    },
  ];

  return (
    <View style={[CommonStyles.screenContainer, { paddingBottom: insets.bottom }]}>
      <PageContainer title={t?.debit_credit_note || "Debit / Credit Note"}>
        <View style={styles.tabContainer}>
          <SegmentedControl
            containerStyle={{ height: 38 }}
            options={[
              { label: t?.customer_credit_note || 'Credit Note (Customer)', value: 'credit' },
              { label: t?.vendor_debit_note || 'Debit Note (Vendor)', value: 'debit' },
            ]}
            value={activeTab}
            onSelect={(val) => {
              setActiveTab(val as 'credit' | 'debit');
              setPagination((prev) => ({ ...prev, pageIndex: 1 }));
            }}
          />
        </View>

        <CommonDataTable
          gridName={GRID_NAMES.DEBIT_CREDIT_NOTE}
          data={notesData}
          totalRecords={notesTotal}
          loading={notesLoading}
          gridColumns={activeTab === 'credit' ? creditColumns : debitColumns}
          keyExtractor={(item: any) => String(item.cn_id || item.dn_id)}
          searchValue={searchValue}
          onSearchChange={handleSearchChange}
          searchPlaceholder={t?.search_notes || "Search Notes"}
          showNewButton={hasPermission(permissionModule.DEBIT_CREDIT_NOTE, permissionActions.ADD)}
          newButtonLabel={activeTab === 'credit' ? (t?.new_credit_note || 'New Credit Note') : (t?.new_debit_note || 'New Debit Note')}
          onNewPress={handleNew}
          showFilter={true}
          filterActive={pagination.fy_id !== null && fyDropdownData.length > 0 && pagination.fy_id !== fyDropdownData[0].fy_id}
          onFilterPress={handleFilterPress}
          onClearFilter={clearFilters}
          showRefresh={false}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          pagination={pagination}
          fyId={pagination.fy_id}
          onPageChange={handlePageChange}
          rowsPerPage={pagination.pageSize}
          cardActions={cardActions}
          onActionPress={handleCardAction}
        />
      </PageContainer>

      {confirmActionData && (
        <ConfirmDialog
          visible={!!confirmActionData}
          message={confirmActionData.message}
          onConfirm={processAction}
          onCancel={() => setConfirmActionData(null)}
        />
      )}

      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={c?.filter || "Filter"}
        onSubmit={() => {
          setPagination((prev) => ({
            ...prev,
            fy_id: tempFyId,
            company_id: tempCompanyId ? String(tempCompanyId) : null,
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
          label={t?.financial_year || "Financial Year"}
          options={fyDropdownData.map((fy: any) => ({ label: fy.fy_name, value: fy.fy_id }))}
          value={tempFyId}
          onSelect={(val) => setTempFyId(val ? Number(val) : null)}
          placeholder={t?.select_financial_year || "Select Financial Year"}
          searchable
        />
        <CustomDropdown
          dense
          label={t?.company || "Company"}
          options={companyOptions}
          value={tempCompanyId}
          onSelect={(val) => setTempCompanyId(val as string | null)}
          placeholder={t?.select_company || "Select Company"}
          searchable
          showClear
        />
      </BottomModal>
    </View>
  );
}

const styles = StyleSheet.create({
  tabContainer: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: '#fff',
  },
});
