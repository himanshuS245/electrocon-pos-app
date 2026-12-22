
import React, { useEffect, useState, useMemo, useRef } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import ConfirmDialog from '@components/ConfirmDialog';
import { AppDispatch, RootState, currentScreenLangData, setGlobalLoading } from '@store';
import {
  fetchPurchaseOrderList,
  fetchPurchaseStatus,
  deletePurchaseOrderAction,
  finalizePurchaseOrderAction,
  poSentAction,
  fetchAllPurchaseOrders,
  selectPurchaseOrderListData,
  selectPurchaseOrderListLoading,
  selectPurchaseOrderListRecords,
  selectPoStatus,
  selectPurchaseOrders,
  clearPurchaseOrderData,
} from './purchaseOrderSlice';
import { getAllVendors, vendors_list } from '../vendor/vendorSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '../financial_year/financialYearSlice';
import { user_company, getDefaultCompany } from '../user/userSlice';
import { fetchAllStores, selectStoresGrouped } from '../store/storeSlice';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { Utils } from '@services';
import { DEFAULT_PAGINATION, GRID_NAMES, activeOptions } from '@constants/common-constants';
import { ROUTES } from '@constants/route-constants';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@constants/permission-constants';

const PurchaseOrderScreen: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { hasPermission } = usePermission();

  const t = useSelector(currentScreenLangData('purchase'));
  const c = useSelector(currentScreenLangData('common'));

  const data = useSelector(selectPurchaseOrderListData) || [];
  const loading = useSelector(selectPurchaseOrderListLoading);
  const totalRecords = useSelector(selectPurchaseOrderListRecords) || 0;
  const rawStatuses = useSelector(selectPoStatus) || [];
  const vendors = useSelector(vendors_list) || [];
  const stores = useSelector(selectStoresGrouped) || [];
  const allPurchaseOrders = useSelector(selectPurchaseOrders) || [];
  const fyDropdownData = useSelector(selectFinancialYearDropdown) || [];

  const [paginationField, setPaginationField] = useState({
    ...DEFAULT_PAGINATION,
    vendor_id: null as string | null,
    po_id: null as string | null,
    store_id: null as string | null,
    fy_id: null as string | null,
    status: 0,
  });

  const [filterVisible, setFilterVisible] = useState(false);
  const [filters, setFilters] = useState({
    vendor_id: null as string | null,
    po_id: null as string | null,
    store_id: null as string | null,
    fy_id: null as string | null,
  });
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [confirmType, setConfirmType] = useState<'approve' | 'delete'>('approve');
  const [selectedPoId, setSelectedPoId] = useState<number | string | null>(null);

  // Status Tabs transformation
  const statusOptions = useMemo(() => {
    const extraTab = [{ po_status_id: 0, po_status_name: "All", count: totalRecords }];
    // Note: counts are not provided by API for individual statuses in current slice state
    // but user wanted counts if possible. For now, we'll use the names.
    const formatted = rawStatuses.map((s: any) => ({
      id: s.po_status_id,
      name: s.po_status_name,
      count: s.count // Assuming API might provide count, or it's undefined
    }));
    return Utils.statusTabsCreate(formatted, [{ id: 0, name: "All" }]);
  }, [rawStatuses, totalRecords]);

  const loadData = React.useCallback(async (params = paginationField) => {
    if (!params.fy_id) return;
    dispatch(setGlobalLoading(true));
    await dispatch(fetchPurchaseOrderList(params));
    dispatch(fetchPurchaseStatus());
    dispatch(setGlobalLoading(false));
  }, [dispatch]);

  useEffect(() => {
    dispatch(getDefaultCompany());
    dispatch(fetchAllStores());
    dispatch(fetchFinancialYearDropdown());

    const init = async () => {
      const user = await Utils.getStoredUser();
      const defaultComp = user?.default_company_id != null ? String(user.default_company_id) : "0";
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
    const delayDebounceFn = setTimeout(() => {
      loadData(paginationField);
    }, paginationField.searchValue ? 500 : 0);

    return () => clearTimeout(delayDebounceFn);
  }, [dispatch, paginationField.searchValue, paginationField.vendor_id, paginationField.store_id, paginationField.po_id, paginationField.fy_id, paginationField.status, paginationField.is_active, paginationField.start_date, paginationField.end_date, paginationField.pageIndex]);

  const onRefresh = () => {
    loadData(paginationField);
  };

  const handleAction = (key: string, item: any) => {
    setSelectedPoId(item.po_id);
    if (key === 'view') {
      dispatch(clearPurchaseOrderData());
      router.push(`${ROUTES.MAIN.PURCHASE_FORM}/?id=${item.po_id}&mode=view` as any);
    } else if (key === 'edit') {
      dispatch(clearPurchaseOrderData());
      router.push(`${ROUTES.MAIN.PURCHASE_FORM}/?id=${item.po_id}&mode=edit` as any);
    } else if (key === 'delete') {
      handlePoDelete(item.po_id);
    } else if (key === 'approve') {
      setConfirmType('approve');
      setConfirmVisible(true);
    } else if (key === 'sent') {
      handlePoSent(item.po_id);
    } else if (key === 'pay') {
      handlePay(item);
    }
  };

  const handlePoSent = async (id: number | string) => {
    const res = await dispatch(poSentAction(id));
    if (poSentAction.fulfilled.match(res)) {
      Toast.show({ type: 'success', text1: 'Purchase Order Sent Successfully' });
      onRefresh();
    } else {
      Toast.show({ type: 'error', text1: res.payload as string || 'Failed to send PO' });
    }
  };

  const handlePoFinalize = async () => {
    if (!selectedPoId) return;
    const res = await dispatch(finalizePurchaseOrderAction(selectedPoId));
    setConfirmVisible(false);
    if (finalizePurchaseOrderAction.fulfilled.match(res)) {
      Toast.show({ type: 'success', text1: 'PO Approved Successfully' });
      onRefresh();
    } else {
      Toast.show({ type: 'error', text1: res.payload as string || 'Failed to approve PO' });
    }
  };

  const handlePoDelete = async (id: number | string) => {
    const res = await dispatch(deletePurchaseOrderAction(id));
    if (deletePurchaseOrderAction.fulfilled.match(res)) {
      Toast.show({ type: 'success', text1: 'Purchase Order Deleted Successfully' });
      onRefresh();
    } else {
      Toast.show({ type: 'error', text1: res.payload as string || 'Failed to delete PO' });
    }
  };

  const handlePay = (item: any) => {
    const payload = {
      mode: 'add',
      payment_type: "Pay",
      reference_type: "PO",
      reference_id: item.po_id,
      party_id: item.vendor_id,
      amount: null,
      payment_mode: "Cash",
      remarks: "",
      company_id: item.company_id,
      payment_reference: "",
    };
    router.push({
      pathname: ROUTES.MAIN.PAYMENTRECEEIPT as any,
      params: { rowData: JSON.stringify(payload) }
    });
  };

  const columns: GridField[] = [
    { field: "po_number", header: c.po + '#', required: true, isTitle: true },
    {
      field: "po_date",
      header: t.po_date,
      isSubtitle: true,
      body: (rowData) => {
        const dateStr = Utils.DateFormate(rowData.po_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY);
        const days = Number(Utils.DaysAgo(rowData.po_date));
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
      field: "status",
      header: t.status,
      isHeaderRight: true,
      body: rowData => (
        <Text style={[styles.badge, styles[`badge-${rowData?.config?.severity}` as keyof typeof styles] as any]}>
          {rowData?.status}
        </Text>
      )
    },
    { field: "vendor_name", header: t.vendor },
    { field: "store_name", header: t.store },
    { field: "fy_name", header: c.financial_year || "Financial Year" },
    { field: "sub_total", header: t.sub_total, body: (rowData) => Utils.RupeesDisplay(rowData?.sub_total) },
    { field: "total_cgst_amt", header: t.cgst, body: (rowData) => Utils.RupeesDisplay(rowData?.total_cgst_amt) },
    { field: "total_sgst_amt", header: t.sgst, body: (rowData) => Utils.RupeesDisplay(rowData?.total_sgst_amt) },
    { field: "total_igst_amt", header: t.igst, body: (rowData) => Utils.RupeesDisplay(rowData?.total_igst_amt) },
    {
      field: "total_charge",
      header: t.additional_charges || t.charges || 'Charges',
      body: (rowData) => {
        const grossCharge = Number(rowData?.total_charge || 0) + Number(rowData?.total_charge_gst || 0);
        return Utils.RupeesDisplay(grossCharge > 0 ? grossCharge : (rowData?.total_charge || 0));
      }
    },
    {
      field: "total_price",
      header: t.total,
      body: (rowData) => Utils.RupeesDisplay(rowData?.total_price)
    },
    { field: "created_name", header: t.created_by, },
    {
      field: "created_on",
      header: c.created_at,
      body: (r) => Utils.DateFormate(r.created_on)
    },
  ];

  const vendorOptions = useMemo(() => vendors.map((v: any) => ({ label: v.vendor_name, value: v.vendor_id })), [vendors]);

  const poOptions = useMemo(() => allPurchaseOrders.map((p: any) => ({ label: p.po_number, value: p.po_id })), [allPurchaseOrders]);

  const fyOptions = useMemo(() => fyDropdownData.map((f: any) => ({ label: f.fy_name, value: f.fy_id })), [fyDropdownData]);

  const activeStatusOptions = useMemo(() => activeOptions(t), [t]);

  // Flatten stores grouped for dropdown
  const storeOptions = useMemo(() => {
    let flat: any[] = [];
    stores.forEach((group: any) => {
      group.items.forEach((item: any) => {
        flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
      });
    });
    return flat;
  }, [stores]);
  const onNewPress = () => {
    router.push({ pathname: ROUTES.MAIN.NEW_PURCHASE_ORDER, params: { mode: "add" } } as any)
  }
  const onFilterPress = () => {
    setFilters({
      vendor_id: paginationField.vendor_id,
      po_id: paginationField.po_id,
      store_id: paginationField.store_id,
      fy_id: paginationField.fy_id,
    });
    setFilterVisible(true);
    dispatch(fetchAllStores());
    dispatch(getAllVendors());
    dispatch(fetchAllPurchaseOrders({}));
  }

  const applyFilters = () => {
    setPaginationField(prev => ({
      ...prev,
      vendor_id: filters.vendor_id,
      po_id: filters.po_id,
      store_id: filters.store_id,
      fy_id: filters.fy_id,
      pageIndex: 1,
    }));
    setFilterVisible(false);
  };

  const clearFilters = () => {
    const defaultFy = fyDropdownData.length > 0 ? fyDropdownData[0].fy_id : null;
    const initialFilters = {
      vendor_id: null,
      po_id: null,
      store_id: null,
      fy_id: defaultFy,
    };
    setFilters(initialFilters);
    setPaginationField(prev => ({
      ...prev,
      ...initialFilters,
      pageIndex: 1,
    }));
    setFilterVisible(false);
  };
  return (
    <PageContainer title={t.purchase_history}>
      <CommonDataTable
        gridName={GRID_NAMES.PURCHASE_ORDER}
        data={data}
        totalRecords={totalRecords}
        loading={loading}
        gridColumns={columns}
        onRefresh={onRefresh}
        searchValue={paginationField.searchValue}
        onSearchChange={(val) => setPaginationField(prev => ({ ...prev, searchValue: val, pageIndex: 1 }))}
        onNewPress={onNewPress}
        newButtonLabel={t.new_purchase}
        showNewButton={hasPermission(permissionModule.PURCHASE, permissionActions.ADD)}
        showFilter={true}
        onFilterPress={onFilterPress}
        filterActive={!!(paginationField.vendor_id || paginationField.store_id || paginationField.po_id || paginationField.is_active !== '2')}
        onClearFilter={clearFilters}
        onRefreshClick={onRefresh}
        showDateRange={true}
        startDate={paginationField.start_date}
        endDate={paginationField.end_date}
        onDateRangeApply={(start, end) => setPaginationField(prev => ({ ...prev, start_date: start, end_date: end, pageIndex: 1 }))}
        onDateRangeReset={() => setPaginationField(prev => ({ ...prev, start_date: null, end_date: null, pageIndex: 1 }))}
        statusOptions={statusOptions}
        activeStatusId={paginationField.status}
        onStatusChange={(id) => setPaginationField(prev => ({ ...prev, status: Number(id), pageIndex: 1 }))}
        pagination={{
          pageIndex: paginationField.pageIndex,
          pageSize: paginationField.pageSize,
        }}
        onPageChange={(page) => setPaginationField(prev => ({ ...prev, pageIndex: page }))}
        cardActions={[
          {
            label: c.edit || 'Edit',
            icon: 'pencil-outline',
            key: 'edit',
            visible: (x) => x?.config?.edit && hasPermission(permissionModule.PURCHASE, permissionActions.EDIT),
          },
          {
            label: c.delete || 'Delete',
            icon: 'delete-outline',
            key: 'delete',
            color: '#EF4444',
            visible: (x) => x?.config?.delete && hasPermission(permissionModule.PURCHASE, permissionActions.DELETE),
          },
          {
            label: c.view || 'View',
            icon: 'eye-outline',
            key: 'view',
            visible: (x) => x?.config?.view && hasPermission(permissionModule.PURCHASE, permissionActions.VIEW),
          },
          {
            label: t.approve,
            icon: 'check-circle-outline',
            key: 'approve',
            color: '#10B981',
            visible: (x) => x?.config?.approve && hasPermission(permissionModule.PURCHASE, permissionActions.APPROVE),
          },
          {
            label: 'Pay',
            icon: 'cash-multiple',
            key: 'pay',
            color: '#3B82F6',
            visible: (x) => !x?.is_paid && x?.config?.pay && hasPermission(permissionModule.PURCHASE, permissionActions.PAY),
          },
          {
            label: t.sent,
            icon: 'send-outline',
            key: 'sent',
            visible: (x) => x?.config?.sent && hasPermission(permissionModule.PURCHASE, permissionActions.SENT),
          },
        ]}
        onActionPress={handleAction}
      />

      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={c.filter}
        onSubmit={applyFilters}
        onCancel={clearFilters}
      >
        <CustomDropdown
          label={t.vendor}
          placeholder={t.select_vendor}
          options={vendorOptions}
          value={filters.vendor_id}
          onSelect={(val) => setFilters(prev => ({ ...prev, vendor_id: val }))}
          showClear={true}
        />
        <CustomDropdown
          label={t.store}
          placeholder={t.select_store}
          options={storeOptions}
          value={filters.store_id}
          onSelect={(val) => setFilters(prev => ({ ...prev, store_id: val }))}
          showClear={true}
        />
        <CustomDropdown
          label={c.financial_year || "Financial Year"}
          placeholder={c.select_financial_year || "Select Financial Year"}
          options={fyOptions}
          value={filters.fy_id}
          onSelect={(val) => setFilters(prev => ({ ...prev, fy_id: val }))}
          showClear={false}
          searchable
        />
        <CustomDropdown
          label={t.po + '#'}
          placeholder={t.select_po || 'Select PO'}
          options={poOptions}
          value={filters.po_id}
          onSelect={(val) => setFilters(prev => ({ ...prev, po_id: val }))}
          showClear={true}
        />
      </BottomModal>

      <ConfirmDialog
        visible={confirmVisible}
        type="confirm"
        message={t.approve_confirm}
        onConfirm={handlePoFinalize}
        onCancel={() => setConfirmVisible(false)}
      />
    </PageContainer>
  );
};

export default PurchaseOrderScreen;
