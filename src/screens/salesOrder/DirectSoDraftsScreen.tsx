// Direct Sale drafts list: edit / finalize / cancel open drafts. Same table setup as SalesOrderScreen.
import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'expo-router';
import moment from 'moment';
import Toast from 'react-native-toast-message';

import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField, CardAction } from '@components/CommonDataTable';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import ConfirmDialog from '@components/ConfirmDialog';
import { theme } from '@theme';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import { ROUTES } from '@constants/route-constants';
import { DEFAULT_PAGINATION } from '@constants/common-constants';
import { permissionModule, permissionActions } from '@constants/permission-constants';
import { Utils } from '@services';
import { inventoryStyles as styles } from '@styles/inventory-styles';

import { selectStoresRaw, fetchAllStores } from '@screens/store/storeSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '../financial_year/financialYearSlice';
import { getDefaultCompany } from '../user/userSlice';
import { fetchCustomers, selectCustomers } from '../customer/customerSlice';
import { usePermission } from '@hooks/use-permission';
import { cancelDirectSoDraft, finalizeDirectSoDraft, getDirectSoDraftDropdown, getDirectSoDraftList } from './salesOrderService';

const OPEN_STATUSES = ['DRAFT'];
// badge classes from inventory-styles (same as the web _badge.scss)
const STATUS_BADGE: Record<string, string> = { DRAFT: '7', COMPLETED: '4', CANCELLED: '8' };

const DirectSoDraftsScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { hasPermission } = usePermission();
  const canAddDirectSale = hasPermission(permissionModule.DIRECT_SALES, permissionActions.ADD);
  const canEdit = hasPermission(permissionModule.DIRECT_SALE_DRAFT, permissionActions.EDIT);
  const canFinalize = hasPermission(permissionModule.DIRECT_SALE_DRAFT, permissionActions.FINALIZE);
  const canCancel = hasPermission(permissionModule.DIRECT_SALE_DRAFT, permissionActions.CANCEL);

  const stores = useSelector(selectStoresRaw);
  const customers = useSelector(selectCustomers);
  const t = useSelector(currentScreenLangData('sales')) || {} as any;
  const c = useSelector(currentScreenLangData('common')) || {} as any;
  const fyDropdownData = useSelector(selectFinancialYearDropdown) || [];

  const [data, setData] = useState<any[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(false);
  const [paginationField, setPaginationField] = useState({
    ...DEFAULT_PAGINATION,
    status: 0 as string | number,
    store_id: null as string | null,
    draft_id: null as string | null,
    customer_name: "",
    fy_id: null as string | null,
    company_id: "0" as string,
  });
  const [filterVisible, setFilterVisible] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [draftOptions, setDraftOptions] = useState<any[]>([]);
  const [confirm, setConfirm] = useState<{ visible: boolean; message: string; onConfirm: () => void }>({ visible: false, message: '', onConfirm: () => { } });

  useEffect(() => {
    dispatch(setGlobalLoading(true));
    Promise.all([
      dispatch(fetchAllStores()),
      dispatch(fetchCustomers()),
      dispatch(getDefaultCompany()),
      dispatch(fetchFinancialYearDropdown()),
    ]).finally(() => {
      dispatch(setGlobalLoading(false));
    });

    const init = async () => {
      const user = await Utils.getStoredUser();
      const defaultComp = user?.default_company_id != null ? String(user.default_company_id) : "0";
      setPaginationField(prev => ({ ...prev, company_id: defaultComp }));
    };
    init();
  }, [dispatch]);

  useEffect(() => {
    if (fyDropdownData.length > 0 && !paginationField.fy_id) {
      setPaginationField(prev => ({ ...prev, fy_id: fyDropdownData[0].fy_id }));
    }
  }, [fyDropdownData]);

  const fetchList = async () => {
    if (!paginationField.fy_id) return;
    setLoading(true);
    try {
      const res = await getDirectSoDraftList({
        ...paginationField,
        first: (paginationField.pageIndex - 1) * paginationField.pageSize,
        status: paginationField.status || null,
        customer_name: paginationField.customer_name || null,
        store_id: paginationField.store_id || null,
        draft_id: paginationField.draft_id || null,
        start_date: paginationField.start_date ? moment(paginationField.start_date).format('YYYY-MM-DD') : null,
        end_date: paginationField.end_date ? moment(paginationField.end_date).format('YYYY-MM-DD') : null,
      });
      setData(res?.data?.data || []);
      setTotalRecords(res?.data?.totalRecords || 0);
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error?.message || 'Error loading drafts' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, [
    paginationField.pageIndex,
    paginationField.pageSize,
    paginationField.searchValue,
    paginationField.status,
    paginationField.start_date,
    paginationField.end_date,
    paginationField.store_id,
    paginationField.draft_id,
    paginationField.customer_name,
    paginationField.fy_id,
  ]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchList();
    setIsRefreshing(false);
  };

  const statusLabel = (status: string) => ({
    DRAFT: t.draft_status_draft || 'Draft',
    COMPLETED: t.draft_status_completed || 'Completed',
    CANCELLED: t.draft_status_cancelled || 'Cancelled',
  } as Record<string, string>)[status] || status;

  const statusOptions = useMemo(() => [
    { label: 'All', id: 0, name: 'All' },
    ...['DRAFT', 'COMPLETED', 'CANCELLED'].map(s => ({ id: s, label: statusLabel(s), name: statusLabel(s) })),
  ], [t]);

  const gridColumns: GridField[] = useMemo(() => [
    {
      sortable: true,
      field: "draft_number",
      header: t?.draft_no || 'Draft No.',
      required: true,
      isTitle: true,
      body: (item) => <Text style={{ fontWeight: '700', fontSize: 15 }}>{item.draft_number}</Text>
    },
    {
      sortable: true,
      field: "so_date",
      isSubtitle: true,
      header: t?.so_date || 'SO Date',
      body: (rowData) => Utils.DateFormate(rowData?.so_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY)
    },
    {
      sortable: true,
      field: "status",
      header: t?.status || 'Status',
      isHeaderRight: true,
      body: (rowData) => (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <Text style={[styles.badge, styles[`badge-${STATUS_BADGE[rowData?.status] || '1'}` as keyof typeof styles] as any]}>
            {statusLabel(rowData?.status)}
          </Text>
        </View>
      )
    },
    { sortable: true, field: "store_name", header: t?.store || 'Store' },
    {
      sortable: true,
      field: "customer_name",
      header: t?.customer || 'Customer',
      body: (rowData) => (
        <View>
          <Text style={{ color: theme.colors.onSurfaceVariant }}>{rowData.customer_name || 'N/A'}</Text>
          {rowData?.phone_no && <Text style={{ color: '#64748B' }}>({rowData?.phone_no})</Text>}
        </View>
      )
    },
    { sortable: true, field: "so_net_payable", header: t?.net_payable || 'Net Payable', body: (rowData) => `${Utils.RupeesDisplay(rowData?.so_net_payable)}` },
    { sortable: false, field: "so_number", header: (t?.so || 'SO') + "#", body: (rowData) => rowData?.so_number || '-' },
    { sortable: true, field: "created_by_name", header: t?.created_by || 'Created By' },
    { sortable: true, field: "created_on", header: t?.created_at || 'Created At', body: (rowData) => Utils.DateFormate(rowData?.created_on) },
  ], [t, c]);

  const cardActions: CardAction[] = [
    { label: c?.view, icon: 'eye-outline', key: 'view', visible: (item) => item.status === 'COMPLETED' && !!item.so_id },
    { label: c?.edit, icon: 'pencil-outline', key: 'edit', visible: (item) => canEdit && OPEN_STATUSES.includes(item.status) },
    { label: t?.finalize_direct_sale || 'Finalize', icon: 'check-all', key: 'finalize', color: '#F59E0B', visible: (item) => canFinalize && OPEN_STATUSES.includes(item.status) },
    { label: t?.cancel_draft || 'Cancel Draft', icon: 'close-circle-outline', key: 'cancel', color: theme.colors.error, visible: (item) => canCancel && OPEN_STATUSES.includes(item.status) },
  ];

  const runAction = async (action: () => Promise<any>, successText: string) => {
    setConfirm(prev => ({ ...prev, visible: false }));
    try {
      await action();
      Toast.show({ type: 'success', text1: successText });
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error?.message || 'Error' });
    }
    fetchList();
  };

  const handleAction = async (key: string, item: any) => {
    switch (key) {
      case 'view':
        router.push(`${ROUTES.MAIN.SALES_FORM}?id=${item.so_id}&mode=view` as any);
        break;
      case 'edit':
        router.push({ pathname: ROUTES.MAIN.DIRECT_SALES, params: { draft_id: item.draft_id } } as any);
        break;
      case 'finalize':
        setConfirm({
          visible: true,
          message: t.draft_finalize_confirm || 'Finalize this draft as a Direct Sale now? Stock, payment and ledger entries will be posted.',
          onConfirm: () => runAction(() => finalizeDirectSoDraft(item.draft_id), t.draft_finalized || 'Direct sale created'),
        });
        break;
      case 'cancel':
        setConfirm({
          visible: true,
          message: t.draft_cancel_confirm || 'Cancel this draft? Its reserved stock will be released.',
          onConfirm: () => runAction(() => cancelDirectSoDraft(item.draft_id), t.draft_cancelled || 'Draft cancelled'),
        });
        break;
    }
  };

  const handleFilterSubmit = () => {
    setPaginationField(prev => ({ ...prev, pageIndex: 1 }));
    setFilterVisible(false);
  };

  const handleFilterReset = () => {
    const defaultFy = fyDropdownData.length > 0 ? fyDropdownData[0].fy_id : null;
    setPaginationField({
      ...DEFAULT_PAGINATION,
      status: paginationField.status, // preserve status tab
      store_id: null,
      draft_id: null,
      customer_name: "",
      fy_id: defaultFy,
      company_id: paginationField.company_id,
    });
    setFilterVisible(false);
  };

  const fyOptions = useMemo(() => fyDropdownData.map((f: any) => ({ label: f.fy_name, value: f.fy_id })), [fyDropdownData]);

  const openFilter = async () => {
    setFilterVisible(true);
    dispatch(fetchAllStores());
    dispatch(fetchCustomers());
    dispatch(fetchFinancialYearDropdown());
    try {
      const res = await getDirectSoDraftDropdown({ company_id: paginationField.company_id });
      setDraftOptions((res?.data || []).map((d: any) => ({ label: d.draft_number, value: d.draft_id })));
    } catch (error) {
      setDraftOptions([]);
    }
  };

  return (
    <PageContainer title={t?.direct_sale_drafts || 'Direct Sale Drafts'}>
      <CommonDataTable
        gridName="direct_so_drafts"
        data={data}
        totalRecords={totalRecords}
        loading={loading}
        refreshing={isRefreshing}
        gridColumns={gridColumns}
        onRefresh={handleRefresh}
        searchValue={paginationField.searchValue}
        onSearchChange={(val) => setPaginationField(prev => ({ ...prev, searchValue: val, pageIndex: 1 }))}
        pagination={{
          pageIndex: paginationField.pageIndex,
          pageSize: paginationField.pageSize
        }}
        onPageChange={(page) => setPaginationField(prev => ({ ...prev, pageIndex: page }))}
        showFilter
        onFilterPress={() => openFilter()}
        filterActive={!!(paginationField.draft_id || paginationField.store_id || paginationField.customer_name)}
        onClearFilter={handleFilterReset}
        showDateRange
        startDate={paginationField.start_date}
        endDate={paginationField.end_date}
        onDateRangeApply={(s, e) => setPaginationField(prev => ({ ...prev, start_date: s, end_date: e, pageIndex: 1 }))}
        onDateRangeReset={() => setPaginationField(prev => ({ ...prev, start_date: null, end_date: null, pageIndex: 1 }))}
        statusOptions={statusOptions}
        activeStatusId={paginationField.status}
        onStatusChange={(id) => setPaginationField(prev => ({ ...prev, status: id, pageIndex: 1 }))}
        cardActions={cardActions}
        onActionPress={handleAction}
        showNewButton={canAddDirectSale}
        onNewPress={() => router.push(ROUTES.MAIN.DIRECT_SALES as any)}
        newButtonLabel={t?.direct_sales || 'Direct Sale'}
      />

      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={c?.filter || 'Advanced Filter'}
        onSubmit={handleFilterSubmit}
        onCancel={handleFilterReset}
      >
        <View style={localStyles.filterContent}>
          <CustomDropdown
            label={t?.store || 'Store'}
            placeholder={t?.select_store || 'Select Store'}
            options={(stores as any[]).map((s: any) => ({ label: s.store_name, value: s.store_id }))}
            value={paginationField.store_id}
            onSelect={(val) => setPaginationField(prev => ({ ...prev, store_id: val }))}
            showClear
          />

          <CustomDropdown
            label={c?.financial_year || "Financial Year"}
            placeholder={c?.select_financial_year || "Select Financial Year"}
            options={fyOptions}
            value={paginationField.fy_id}
            onSelect={(val) => setPaginationField(prev => ({ ...prev, fy_id: val }))}
            showClear={false}
          />

          <CustomDropdown
            label={t?.draft_no || 'Draft No.'}
            placeholder={t?.draft_no || 'Draft No.'}
            options={draftOptions}
            value={paginationField.draft_id}
            onSelect={(val) => setPaginationField(prev => ({ ...prev, draft_id: val }))}
            searchable
            showClear
          />

          <CustomDropdown
            label={t?.customer || 'Customer'}
            placeholder={t?.select_customer || 'Select Customer'}
            options={(customers as any[]).map((cu: any) => ({ label: `${cu.customer_name} (${cu.phone_no})`, value: cu.customer_name }))}
            value={paginationField.customer_name}
            onSelect={(val) => setPaginationField(prev => ({ ...prev, customer_name: val }))}
            searchable
            showClear
          />
        </View>
      </BottomModal>

      <ConfirmDialog
        visible={confirm.visible}
        message={confirm.message}
        type="confirm"
        onConfirm={confirm.onConfirm}
        onCancel={() => setConfirm(prev => ({ ...prev, visible: false }))}
      />
    </PageContainer>
  );
};

const localStyles = StyleSheet.create({
  filterContent: {
    gap: theme.spacing.m,
    paddingBottom: 0,
  },
});

export default DirectSoDraftsScreen;
