import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Clipboard } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import moment from 'moment';
import Toast from 'react-native-toast-message';

import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField, CardAction } from '@components/CommonDataTable';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import ConfirmDialog from '@components/ConfirmDialog';
import { theme } from '@theme';
import { AppDispatch, currentScreenLangData, RootState, setGlobalLoading } from '@store';
import { ROUTES } from '@constants/route-constants';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import { permissionModule, permissionActions } from '@constants/permission-constants';
import { Utils } from '@services';
import { inventoryStyles as styles } from '@styles/inventory-styles';

import {
  fetchSalesOrderList,
  fetchSalesStatus,
  deleteSalesOrderAction,
  clearSalesOrderData,
  selectSalesOrderListData,
  selectSalesOrderListLoading,
  selectSalesOrderListRecords,
  selectSalesStatus,
  fetchAllSalesOrders,
  selectSalesOrders,
  syncSalesOrderToTally,
} from './salesOrderSlice';
import { selectStoresRaw, fetchAllStores } from '@screens/store/storeSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '../financial_year/financialYearSlice';
import { user_company, getDefaultCompany } from '../user/userSlice';
import { fetchCustomers, selectCustomers } from '../customer/customerSlice';
import { usePermission } from '@hooks/use-permission';
import FinalizeSOModal from './components/FinalizeSOModal';

const SalesOrderScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const params = useLocalSearchParams();
  const { hasPermission } = usePermission();

  // Redux Selectors
  const soList = useSelector(selectSalesOrderListData);
  const loading = useSelector(selectSalesOrderListLoading);
  const totalRecords = useSelector(selectSalesOrderListRecords);
  const statuses = useSelector(selectSalesStatus);
  const stores = useSelector(selectStoresRaw);
  const allSO = useSelector(selectSalesOrders);
  const customers = useSelector(selectCustomers);
  const t = useSelector(currentScreenLangData('sales')) || {} as any;
  const c = useSelector(currentScreenLangData('common')) || {} as any;
  const fyDropdownData = useSelector(selectFinancialYearDropdown) || [];

  // Local State
  const [paginationField, setPaginationField] = useState({
    ...DEFAULT_PAGINATION,
    status: 0,
    store_id: null as number | null,
    so_id: null as number | null,
    customer_name: "",
    fy_id: null as number | null,
  });
  const [filterVisible, setFilterVisible] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [finalizeVisible, setFinalizeVisible] = useState(false);
  const [selectedSoId, setSelectedSoId] = useState<number | string | null>(null);

  // Initialization
  useEffect(() => {
    dispatch(setGlobalLoading(true));
    Promise.all([
      dispatch(fetchSalesStatus()),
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
      const defaultFy = fyDropdownData[0].fy_id;
      setPaginationField(prev => ({ ...prev, fy_id: defaultFy }));
    }
  }, [fyDropdownData]);

  // Handle Range Param from Route
  useEffect(() => {
    if (params.range) {
      const range = parseInt(params.range as string);
      let start_date = null;
      let end_date = null;

      if (range === 0) { // Today
        start_date = moment().startOf('day').toISOString();
        end_date = moment().endOf('day').toISOString();
      } else if (range === 1) { // Current Month
        start_date = moment().startOf('month').toISOString();
        end_date = moment().endOf('month').toISOString();
      }

      setPaginationField(prev => ({
        ...prev,
        start_date,
        end_date,
        pageIndex: 1
      }));
    }
  }, [params.range]);

  // Fetch List
  const fetchList = async () => {
    if (!paginationField.fy_id) return;
    const payload = {
      ...paginationField,
      first: (paginationField.pageIndex - 1) * paginationField.pageSize,
      customer_name: paginationField.customer_name || null,
      store_id: paginationField.store_id || null,
      so_id: paginationField.so_id || null,
      fy_id: paginationField.fy_id || null,
    };
    await dispatch(fetchSalesOrderList(payload));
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
    paginationField.so_id,
    paginationField.customer_name,
    paginationField.fy_id,
  ]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchList();
    setIsRefreshing(false);
  };

  // Status Tabs Configuration
  const statusOptions = useMemo(() => {
    const extraTab = [{ label: 'All', id: 0, name: 'All' }];
    const sequenced = statuses.filter((r: any) => r?.config?.sequence !== undefined);
    const nonSequenced = statuses.filter((r: any) => r?.config?.sequence === undefined);

    sequenced.sort((a: any, b: any) => (a?.config?.sequence || 0) - (b?.config?.sequence || 0));

    const mapped = [...sequenced, ...nonSequenced].map((s: any) => ({
      id: s.so_status_id,
      label: s.so_status_name,
      name: s.so_status_name,
    }));

    return [...extraTab, ...mapped];
  }, [statuses]);

  // Grid Columns
  const gridColumns: GridField[] = useMemo(() => [
    {
      sortable: true,
      field: "so_number",
      header: (t?.so || 'SO') + "#",
      required: true,
      isTitle: true,
      body: (item) => (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={{ fontWeight: '700', fontSize: 15 }}>{item.so_number}</Text>
          {item.is_ecommerce === 1 && (
            <View style={localStyles.ecomBadge}>
              <Text style={localStyles.ecomBadgeText}>Ecom</Text>
            </View>
          )}
        </View>
      )
    },
    {
      sortable: true,
      field: "so_date",
      isSubtitle: true,
      header: t?.so_date || 'SO Date',
      body: (rowData) => Utils.DateFormate(rowData?.so_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY)
    },
    {
      sortable: false,
      field: "due_date",
      header: t?.due_date || 'Due Date',
      body: (rowData) => rowData?.due_date ? Utils.DateFormate(rowData?.due_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY) : "-"
    },
    {
      sortable: true,
      field: "status",
      header: t?.status || 'Status',
      isHeaderRight: true,
      body: (rowData) => (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <Text style={[styles.badge, styles[`badge-${rowData?.config?.severity}` as keyof typeof styles] as any]}>
            {rowData?.status}
          </Text>
        </View>
      )
    },
    {
      sortable: true,
      field: "store_name",
      header: t?.store || 'Store',
      body: (rowData) => (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text>{rowData?.store_name}</Text>
          {rowData?.is_ecommerce === 1 && <Text style={[styles.badge, styles['badge-ecom'] as any, { paddingHorizontal: 6, paddingVertical: 2, fontSize: 10 }]}>Ecom</Text>}
        </View>
      )
    },
    {
      sortable: true,
      field: "fy_name",
      header: c?.financial_year || 'Financial Year',
    },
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
    {
      sortable: true,
      field: "sales_person_name",
      header: t?.sales_person || 'Sales Person',
      body: (rowData) => rowData?.sales_person_name || '-'
    },
    { sortable: false, field: "so_total_price", header: t?.base_amt || 'Base Amt', body: (rowData) => `${Utils.RupeesDisplay(rowData?.so_total_price)}` },
    { sortable: false, field: "discount_amt", header: t?.discount || 'Discount', body: (rowData) => `${rowData?.discount_amt && rowData?.discount_amt != "0.00" ? Utils.RupeesDisplay(rowData?.discount_amt) : "-"}` },
    { sortable: false, field: "total_taxable_amt", header: t?.taxable_amt || 'Taxable Amt', body: (rowData) => `${rowData?.total_taxable_amt && rowData?.total_taxable_amt != "0.00" ? Utils.RupeesDisplay(rowData?.total_taxable_amt) : "-"}` },
    { sortable: false, field: "total_cgst_amt", header: t?.cgst || 'CGST', body: (rowData) => `${Utils.RupeesDisplay(rowData?.total_cgst_amt)}` },
    { sortable: false, field: "total_sgst_amt", header: t?.sgst || 'SGST', body: (rowData) => `${Utils.RupeesDisplay(rowData?.total_sgst_amt)}` },
    { sortable: false, field: "total_igst_amt", header: t?.igst || 'IGST', body: (rowData) => `${Utils.RupeesDisplay(rowData?.total_igst_amt)}` },
    {
      sortable: false,
      field: "total_charge",
      header: t?.additional_charges || t?.charges || 'Charges',
      body: (rowData) => {
        const grossCharge = Number(rowData?.total_charge || 0) + Number(rowData?.total_charge_gst || 0);
        return grossCharge > 0 ? Utils.RupeesDisplay(grossCharge) : (rowData?.total_charge ? Utils.RupeesDisplay(rowData.total_charge) : "-");
      }
    },
    { sortable: false, field: "so_sub_total", header: t?.total_amt || 'Total Amt', body: (rowData) => `${Utils.RupeesDisplay(rowData?.so_sub_total)}` },
    { sortable: false, field: "very_special_discount_amt", header: t?.v_discount || 'V Discount', body: (rowData) => `${rowData?.very_special_discount_amt && rowData?.very_special_discount_amt != "0.00" ? Utils.RupeesDisplay(rowData?.very_special_discount_amt) : "-"}` },
    { sortable: false, field: "interest_amt", header: c?.interest_amount || 'Interest Amt', body: (rowData) => `${rowData?.interest_amt && rowData?.interest_amt != "0.00" ? Utils.RupeesDisplay(rowData?.interest_amt) : "-"}` },
    { sortable: false, field: "so_net_payable", header: t?.net_total || 'Net Total', body: (rowData) => `${Utils.RupeesDisplay(Number(rowData?.so_net_payable) + Number(rowData?.interest_amt))}` },
    { sortable: false, field: "ewaybillno", header: t?.eway_bill || 'E-Way Bill' },
    {
      sortable: false,
      field: "einvoiceno",
      header: t.e_invoice,
      body: (rowData) => {
        const text = rowData.einvoiceno || '';
        if (!text) return <Text>—</Text>;
        return (
          <TouchableOpacity onLongPress={() => {
            Clipboard.setString(text);
            Toast.show({ type: 'success', text1: 'Copied to clipboard' });
          }}>
            <Text numberOfLines={1} style={{ fontSize: 11, color: '#6366F1' }}>{text}</Text>
          </TouchableOpacity>
        );
      }
    },
    { sortable: false, field: "quick_pin", header: t?.quick_pin || 'Quick PIN', body: (rowData) => rowData?.quick_pin || '-' },
    { sortable: true, field: "created_by_name", header: t?.created_by || 'Created By' },
    { sortable: true, field: "created_on", header: t?.created_at || 'Created At', body: (rowData) => Utils.DateFormate(rowData?.created_on) },
  ], [t, c]);

  // Action Menu
  const cardActions: CardAction[] = [
    {
      label: c?.view,
      icon: 'eye-outline',
      key: 'view',
      visible: () => hasPermission(permissionModule.SALES, permissionActions.VIEW)
    },
    {
      label: c?.edit,
      icon: 'pencil-outline',
      key: 'edit',
      visible: (item) => item.config?.edit && hasPermission(permissionModule.SALES, permissionActions.EDIT)
    },
    {
      label: c?.pay,
      icon: 'cash-multiple',
      key: 'pay',
      color: '#10B981',
      visible: (item) => !item.is_paid && item.config?.pay && hasPermission(permissionModule.SALES, permissionActions.PAY)
    },
    {
      label: t?.finalize,
      icon: 'check-all',
      key: 'finalize',
      color: '#F59E0B',
      visible: (item) => item.config?.finalize && hasPermission(permissionModule.SALES, permissionActions.FINALIZE)
    },
    {
      label: t?.tally_sync || 'Tally Sync',
      icon: 'sync',
      key: 'tally_sync',
      color: '#4F46E5',
      visible: (item) => !item.tally_task_id && !item.config?.edit && (hasPermission(permissionModule.SALES, permissionActions.EDIT) || hasPermission(permissionModule.SALES, permissionActions.FINALIZE))
    },
    {
      label: c?.delete,
      icon: 'delete-outline',
      key: 'delete',
      color: theme.colors.error,
      visible: (item) => item.config?.delete && hasPermission(permissionModule.SALES, permissionActions.DELETE)
    }
  ];

  const handleTallySync = async (item: any) => {
    Toast.show({
      type: 'info',
      text1: c?.info || 'Info',
      text2: t?.syncing_to_tally || 'Syncing invoice to Tally...'
    });
    const res: any = await dispatch(syncSalesOrderToTally(item.so_id));
    if (syncSalesOrderToTally.fulfilled.match(res)) {
      Toast.show({
        type: 'success',
        text1: c?.success || 'Success',
        text2: t?.tally_sync_success || 'Sales Order synced to Tally successfully'
      });
      fetchList();
    } else {
      const error = typeof res?.payload === 'string'
        ? res?.payload
        : (res?.payload?.message || res?.error?.message || t?.tally_sync_failed || 'Failed to sync to Tally');
      Toast.show({
        type: 'error',
        text1: c?.error || 'Error',
        text2: String(error)
      });
    }
  };

  const handleAction = async (key: string, item: any) => {
    switch (key) {
      case 'view':
        router.push(`${ROUTES.MAIN.SALES_FORM}?id=${item.so_id}&mode=view` as any);
        break;
      case 'edit':
        router.push(`${ROUTES.MAIN.SALES_FORM}?id=${item.so_id}&mode=edit` as any);
        break;
      case 'tally_sync':
        await handleTallySync(item);
        break;
      case 'pay':
        const payload = {
          amount: item.balance_amt || item.so_total_price,
          party_id: item.customer_id,
          reference_type: "SO",
          reference_id: item.so_id,
          payment_type: "Receive",
          mode: "add",
          remarks: "",
          payment_mode: "Cash",
          payment_reference: "",
          company_id: item.company_id
        };
        router.push({
          pathname: ROUTES.MAIN.NEWPAYMENTRECEEIPT as any,
          params: { mode: 'add', rowData: JSON.stringify(payload) }
        });
        break;
      case 'delete':
        onConfirmDelete(item);
        break;
      case 'finalize':
        setSelectedSoId(item.so_id);
        dispatch(clearSalesOrderData());
        setFinalizeVisible(true);
        break;
    }
  };

  const onConfirmDelete = async (item: any) => {
    if (!item) return;
    const res: any = await dispatch(deleteSalesOrderAction(item.so_id));
    if (deleteSalesOrderAction.fulfilled.match(res)) {
      Toast.show({ type: 'success', text1: 'Sales Order Deleted Successfully' });
      fetchList();
    } else {
      Toast.show({ type: 'error', text1: res.payload as string || 'Failed to delete SO' });
    }
  };

  const handleFilterSubmit = () => {
    setPaginationField(prev => ({
      ...prev,
      pageIndex: 1
    }));
    setFilterVisible(false);
  };

  const handleFilterReset = () => {
    const defaultFy = fyDropdownData.length > 0 ? fyDropdownData[0].fy_id : null;
    setPaginationField({
      ...DEFAULT_PAGINATION,
      status: paginationField.status, // preserve status tab
      store_id: null,
      so_id: null,
      customer_name: "",
      fy_id: defaultFy,
    });
    setFilterVisible(false);
  };

  const fyOptions = useMemo(() => fyDropdownData.map((f: any) => ({ label: f.fy_name, value: f.fy_id })), [fyDropdownData]);

  const openFilter = () => {
    setFilterVisible(true);
    dispatch(fetchAllSalesOrders({}));
    dispatch(fetchAllStores());
    dispatch(fetchCustomers());
    dispatch(fetchFinancialYearDropdown());
  };

  return (
    <PageContainer title={t?.sales_history || 'Sales History'}>
      <CommonDataTable
        gridName={GRID_NAMES.SALES_ORDER_LIST}
        data={soList as any[]}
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
        filterActive={!!(paginationField.so_id || paginationField.store_id || paginationField.customer_name)}
        onClearFilter={handleFilterReset}
        showDateRange
        startDate={paginationField.start_date}
        endDate={paginationField.end_date}
        onDateRangeApply={(s, e) => setPaginationField(prev => ({ ...prev, start_date: s, end_date: e, pageIndex: 1 }))}
        onDateRangeReset={() => setPaginationField(prev => ({ ...prev, start_date: null, end_date: null, pageIndex: 1 }))}
        statusOptions={statusOptions}
        activeStatusId={paginationField.status}
        onStatusChange={(id) => setPaginationField(prev => ({ ...prev, status: id as number, pageIndex: 1 }))}
        cardActions={cardActions}
        onActionPress={handleAction}
        showNewButton={hasPermission(permissionModule.SALES, permissionActions.ADD)}
        onNewPress={() => router.push({ pathname: ROUTES.MAIN.NEW_SALES_ORDER, params: { mode: "add" } } as any)}
        newButtonLabel={t?.new_sale || 'New Sales Order'}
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
            label={(t?.so || 'SO') + "#"}
            placeholder={t?.select_so || 'Select SO Number'}
            options={(allSO as any[]).map((s: any) => ({ label: s.so_number, value: s.so_id }))}
            value={paginationField.so_id}
            onSelect={(val) => setPaginationField(prev => ({ ...prev, so_id: val }))}
            searchable
            showClear
          />

          <CustomDropdown
            label={t?.customer || 'Customer'}
            placeholder={t?.select_customer || 'Select Customer'}
            options={(customers as any[]).map((c: any) => ({ label: `${c.customer_name} (${c.phone_no})`, value: c.customer_name }))}
            value={paginationField.customer_name}
            onSelect={(val) => setPaginationField(prev => ({ ...prev, customer_name: val }))}
            searchable
            showClear
          />
        </View>
      </BottomModal>

      <FinalizeSOModal
        visible={finalizeVisible}
        onHide={() => setFinalizeVisible(false)}
        so_id={selectedSoId}
        onSuccess={() => fetchList()}
      />
    </PageContainer>
  );
};

const localStyles = StyleSheet.create({
  filterContent: {
    gap: theme.spacing.m,
    paddingBottom: 0,
  },
  ecomBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  ecomBadgeText: {
    fontSize: 10,
    color: '#4F46E5',
    fontWeight: '700',
  }
});

export default SalesOrderScreen;
