import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData, setGlobalLoading, userTheme } from '@store';
import { getCustomerDetailReport, customerDetailData, customerDetailLoading } from './reportSlice';
import { fetchAllSalesOrders, selectSalesOrders } from '@screens/salesOrder/salesOrderSlice';
import { useFocusEffect } from 'expo-router';
import { useFormik } from 'formik';
import { View, StyleSheet, ScrollView } from 'react-native';
import SegmentedControl from '@components/SegmentedControl';
import DashboardCard from '@components/DashboardCard';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import { paymentModes } from '@constants/common-constants';
import PageContainer from '@components/PageContainer';
import CommonDataTable from '@components/CommonDataTable';
import { Utils } from '@constants/utils';
import { useLocalSearchParams } from 'expo-router';
import { AppText as Text } from '@/src/components/AppText';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@screens/financial_year/financialYearSlice';

const CustomerDetailReportScreen = () => {
  const { id, name } = useLocalSearchParams<{ id: string; name: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('reports')) || {};
  const common = useSelector(currentScreenLangData('common')) || {};
  const selectedTheme = useSelector(userTheme);
  const reportData = useSelector(customerDetailData);
  const isLoading = useSelector(customerDetailLoading);

  const allSOList = useSelector(selectSalesOrders);
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];

  const soOptions = React.useMemo(
    () => (allSOList || []).map(so => ({ label: so.so_number, value: so.so_id })),
    [allSOList]
  );

  const [activeTab, setActiveTab] = useState('pending');
  const [pagination, setPagination] = useState({
    so_id: null as number | null,
    store_id: null as number | null,
    payment_mode: null as string | null,
    fy_id: null as number | null,
    sort_field: 'date',
    sort_order: 'desc'
  });

  const [filterVisible, setFilterVisible] = useState(false);

  const filterFormik = useFormik({
    initialValues: {
      so_id: null as number | null,
      payment_mode: null as string | null,
    },
    onSubmit: (values) => {
      setPagination(prev => ({ ...prev, ...values }));
      setFilterVisible(false);
    },
  });

  const applyFilters = () => {
    filterFormik.handleSubmit();
  };

  const clearFilters = () => {
    const defaultFy = fyOptions.length > 0 ? (fyOptions[0] as any).fy_id : null;
    const cleared = {
      so_id: null,
      payment_mode: null,
    };
    filterFormik.setValues(cleared);
    setPagination(prev => ({ ...prev, ...cleared, fy_id: defaultFy }));
    setFilterVisible(false);
  };

  const isFilterActive = !!(pagination.so_id || pagination.payment_mode || pagination.fy_id);

  const loadFilterData = useCallback(async () => {
    dispatch(setGlobalLoading(true));
    try {
      await Promise.all([
        dispatch(fetchAllSalesOrders({})),
        dispatch(fetchFinancialYearDropdown()),
      ]);
    } finally {
      dispatch(setGlobalLoading(false));
    }
  }, [dispatch]);

  useFocusEffect(
    useCallback(() => {
      loadFilterData();
    }, [loadFilterData])
  );

  const loadData = useCallback(async () => {
    if (!id || !pagination.fy_id) return;
    dispatch(setGlobalLoading(true));
    await dispatch(getCustomerDetailReport({ id, data: pagination }));
    dispatch(setGlobalLoading(false));
  }, [dispatch, id, pagination]);

  useEffect(() => {
    if (fyOptions.length > 0 && !pagination.fy_id) {
      setPagination(prev => ({ ...prev, fy_id: fyOptions[0].fy_id }));
    }
  }, [fyOptions, pagination.fy_id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const {
    customer,
    summary,
    commission_summary,
    pending_sales_orders = [],
    payment_history = [],
    all_history = [],
    commission_orders = [],
    commission_jvs = []
  } = reportData || {};

  const isCommissionPerson = !!customer?.is_commission_person || (commission_orders && commission_orders.length > 0) || (commission_summary && Number(commission_summary.total_earned || 0) > 0);

  const summaryCards = useMemo(() => {
    const cards: any[] = [
      {
        title: t.customer_details || 'Customer Details',
        value: customer?.phone_no || '-',
        icon: 'account',
        color: '#6366f1',
      },
      {
        title: t.total_pending_so || 'Pending SOs',
        value: summary?.total_pending_sos || 0,
        icon: 'cart' as const,
        color: '#3498db'
      },
      {
        title: t.total_outstanding || 'Customer Outstanding',
        value: Utils.RupeesDisplay(summary?.total_amount_due || 0),
        icon: 'cash-multiple' as const,
        color: '#e74c3c'
      },
      {
        title: t.total_advance || 'Total Advance',
        value: Utils.RupeesDisplay(summary?.advance || 0),
        icon: 'wallet' as const,
        color: '#2ecc71'
      }
    ];

    if (isCommissionPerson) {
      cards.push(
        {
          title: 'Commission Earned',
          value: Utils.RupeesDisplay(commission_summary?.total_earned || 0),
          icon: 'cash-plus' as const,
          color: '#10b981'
        },
        {
          title: 'Commission Paid',
          value: Utils.RupeesDisplay(commission_summary?.total_paid || 0),
          icon: 'cash-check' as const,
          color: '#3b82f6'
        },
        {
          title: 'Commission Outstanding',
          value: Utils.RupeesDisplay(commission_summary?.pending_payable || 0),
          icon: 'cash-remove' as const,
          color: '#f59e0b'
        }
      );
    }

    return cards;
  }, [summary, customer, commission_summary, isCommissionPerson, t]);

  const pendingSOColumns = [
    { field: 'so_date', header: t.so_date || 'SO Date', body: (r: any) => Utils.DateFormate(r.so_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY), isSubtitle: true },
    { field: 'number', header: t.so_number || 'SO Number', isTitle: true },
    { field: 'store_name', header: t.store || 'Store' },
    { field: 'total_amount', header: t.amount || 'Amount', body: (r: any) => Utils.RupeesDisplay(r.total_amount) },
    { field: 'interest_amount', header: t.interest_amount || 'Interest', body: (r: any) => Utils.RupeesDisplay(r.total_interest_amount) },
    { field: 'total_with_interest', header: t.total_amount || 'Total with Interest', body: (r: any) => Utils.RupeesDisplay(r.total_with_interest) },
    { field: 'paid_amount', header: t.paid_amount || 'Paid', body: (r: any) => Utils.RupeesDisplay(r.paid_amount) },
    { field: 'outstanding_amount', header: t.outstanding_amount || 'Outstanding', body: (r: any) => Utils.RupeesDisplay((r.total_with_interest || 0) - (r.paid_amount || 0)) },
    { field: 'status', header: t.status || 'Status', isHeaderRight: true, body: (r: any) => <Text>{r.status}</Text> },
  ];

  const paymentHistoryColumns = [
    { field: 'payment_date', header: t.payment_date || 'Date', body: (r: any) => Utils.DateFormate(r.payment_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY), isTitle: true },
    { field: 'so_number', header: t.so_number || 'SO Number', isSubtitle: true },
    { field: 'payment_mode', header: t.payment_mode || 'Payment Mode' },
    { field: 'amount', header: t.amount || 'Amount', body: (r: any) => Utils.RupeesDisplay(r.amount) },
    { field: 'remarks', header: t.remarks || 'Remarks' },
  ];

  const allHistoryColumns = [
    {
      field: 'date',
      header: common.date || 'Date',
      body: (r: any) => Utils.DateFormate(r.payment_date || r.so_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY),
      isTitle: true
    },
    { field: 'so_number', header: t.so_number || 'SO Number', isSubtitle: true },
    {
      field: 'remarks',
      header: t.remarks || 'Remarks',
      body: (r: any) => r.remarks || r.item_name
    },
    {
      field: 'debit',
      header: t.debit || 'Debit',
      body: (r: any) => r.transaction_type === 'Debit' ? Utils.RupeesDisplay(r.amount || 0) : '-'
    },
    {
      field: 'credit',
      header: t.credit || 'Credit',
      body: (r: any) => r.transaction_type === 'Credit' ? Utils.RupeesDisplay(parseFloat(r.amount) + parseFloat(r.interest || 0)) : ''
    }
  ];

  const commissionOrdersColumns = [
    { field: 'so_number', header: 'SO Number', isTitle: true },
    { field: 'so_date', header: 'SO Date', body: (r: any) => Utils.DateFormate(r.so_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY), isSubtitle: true },
    { field: 'customer_name', header: 'Customer Name' },
    { field: 'store_name', header: 'Store' },
    { field: 'so_net_payable', header: 'Sale Amount', body: (r: any) => Utils.RupeesDisplay(r.so_net_payable || 0) },
    { field: 'commission_type', header: 'Commission Type' },
    { field: 'commission_value', header: 'Rate / Value', body: (r: any) => r.commission_type === 'Fixed' ? Utils.RupeesDisplay(r.commission_value || 0) : `${r.commission_value || 0}%` },
    { field: 'commission_amount', header: 'Commission Amount', body: (r: any) => Utils.RupeesDisplay(r.commission_amount || 0) },
  ];

  const commissionJvsColumns = [
    { field: 'voucher_no', header: 'Voucher No', isTitle: true },
    { field: 'posting_date', header: 'Posting Date', body: (r: any) => Utils.DateFormate(r.posting_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY), isSubtitle: true },
    { field: 'voucher_type', header: 'Voucher Type' },
    { field: 'narration', header: 'Narration' },
    { field: 'debit', header: 'Paid Amount', body: (r: any) => Utils.RupeesDisplay(r.debit || r.amount || 0) },
    { field: 'remarks', header: 'Remarks', body: (r: any) => r.remarks || '-' },
  ];

  const currentData = useMemo(() => {
    switch (activeTab) {
      case 'pending': return pending_sales_orders;
      case 'payment': return payment_history;
      case 'all_history': return all_history;
      case 'commission_orders': return commission_orders;
      case 'commission_jvs': return commission_jvs;
      default: return [];
    }
  }, [activeTab, pending_sales_orders, payment_history, all_history, commission_orders, commission_jvs]);

  const currentColumns = useMemo(() => {
    switch (activeTab) {
      case 'pending': return pendingSOColumns;
      case 'payment': return paymentHistoryColumns;
      case 'all_history': return allHistoryColumns;
      case 'commission_orders': return commissionOrdersColumns;
      case 'commission_jvs': return commissionJvsColumns;
      default: return [];
    }
  }, [activeTab, t, common]);

  const tabs = useMemo(() => {
    const list = [
      { label: t.pending_sales_orders || 'Pending SO', value: 'pending' },
      { label: t.payment_history || 'Payments', value: 'payment' },
      { label: t.all_history || 'All History', value: 'all_history' },
    ];
    if (isCommissionPerson) {
      list.push(
        { label: 'Comm. Orders', value: 'commission_orders' },
        { label: 'Comm. JVs', value: 'commission_jvs' }
      );
    }
    return list;
  }, [isCommissionPerson, t]);

  const renderHeader = () => (
    <View>
      <View style={styles.header}>
        <View style={styles.cardsGrid}>
          {summaryCards.map((card, index) => (
            <View key={index} style={styles.cardWrapper}>
              <DashboardCard
                title={card.title}
                value={card.value}
                subtitle={(card as any).subtitle}
                icon={card.icon as any}
                color={card.color}
              />
            </View>
          ))}
        </View>
      </View>

      <View style={styles.tabContainer}>
        <SegmentedControl
          options={tabs}
          value={activeTab}
          onSelect={(val) => setActiveTab(val)}
        />
      </View>
    </View>
  );

  return (
    <PageContainer title={name || customer?.customer_name || t.customer_details || 'Customer Details'} headerTitleLines={2}>
      <View style={styles.tableContainer}>
        <CommonDataTable
          key={activeTab}
          gridName={`customer_detail_${activeTab}`}
          data={currentData}
          totalRecords={currentData.length}
          loading={isLoading}
          gridColumns={currentColumns}
          showNewButton={false}
          showFilter={true}
          onFilterPress={() => setFilterVisible(true)}
          filterActive={isFilterActive}
          onClearFilter={clearFilters}
          refreshing={isLoading}
          onRefresh={loadData}
          ListHeaderComponent={renderHeader()}
          showStoreFilter={true}
          selectedStoreId={pagination.store_id}
          onStoreChange={(val) => setPagination(prev => ({ ...prev, store_id: val ? Number(val) : null }))}
        />

        {/* Filter Modal */}
        <BottomModal
          visible={filterVisible}
          onHide={() => setFilterVisible(false)}
          title={common.filter || 'Filter'}
          onSubmit={applyFilters}
          onCancel={clearFilters}
        >
          <ScrollView style={{ paddingBottom: 20 }}>
            <View style={{ padding: 10 }}>
              <CustomDropdown
                label={common?.financial_year || 'Financial Year'}
                placeholder={common?.select_fy || 'Select FY'}
                options={fyOptions.map((fy: any) => ({ label: fy.fy_name, value: fy.fy_id }))}
                value={pagination.fy_id}
                onSelect={(val) => setPagination(prev => ({ ...prev, fy_id: val as number | null }))}
                searchable
              />
              <CustomDropdown
                label={t.so_number || 'SO Number'}
                options={soOptions}
                optionLabel="label"
                optionValue="value"
                value={filterFormik.values.so_id}
                onChange={(val) => filterFormik.setFieldValue('so_id', val)}
                placeholder={common.select_so || 'Select SO'}
                searchable={true}
                showClear
              />
              <CustomDropdown
                label={t.payment_mode || 'Payment Mode'}
                options={paymentModes}
                optionLabel="label"
                optionValue="value"
                value={filterFormik.values.payment_mode}
                onChange={(val) => filterFormik.setFieldValue('payment_mode', val)}
                placeholder={common.select_payment_mode || 'Select Payment Mode'}
                searchable={true}
                showClear
              />
            </View>
          </ScrollView>
        </BottomModal>
      </View>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 4,
    backgroundColor: '#f8f9fa',
  },
  cardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cardWrapper: {
    width: '48.5%',
  },
  tabContainer: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  tableContainer: {
    flex: 1,
  },
});

export default CustomerDetailReportScreen;

