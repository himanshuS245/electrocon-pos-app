import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData, setGlobalLoading, userTheme } from '@store';
import { getSalesPersonHistoryWithId, salesPersonDetailData, salesPersonDetailLoading } from './reportSlice';
import { fetchAllSalesOrders, selectSalesOrders } from '@screens/salesOrder/salesOrderSlice';
import { fetchAllStores, selectStoresGrouped } from '@screens/store/storeSlice';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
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
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@screens/financial_year/financialYearSlice';

const SalesPersonReportDetailsScreen = () => {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('reports')) || {};
  const sLang = useSelector(currentScreenLangData('sales')) || {};
  const uLang = useSelector(currentScreenLangData('users')) || {};
  const common = useSelector(currentScreenLangData('common')) || {};
  const selectedTheme = useSelector(userTheme);
  const reportData = useSelector(salesPersonDetailData);
  const isLoading = useSelector(salesPersonDetailLoading);

  const allSOList = useSelector(selectSalesOrders) || [];
  const storesGrouped = useSelector(selectStoresGrouped) || [];
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];

  const storeOptions = useMemo(() => {
    let flat: any[] = [];
    storesGrouped.forEach((group: any) => {
      group.items?.forEach((item: any) => {
        flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
      });
    });
    return flat;
  }, [storesGrouped]);

  const soOptions = useMemo(
    () => (allSOList || []).map(so => ({ label: so.so_number, value: so.so_id })),
    [allSOList]
  );

  const [activeTab, setActiveTab] = useState('pending');
  const [pagination, setPagination] = useState({
    so_id: null as number | null,
    store_id: null as number | null,
    payment_mode: null as string | null,
    company_id: null as number | null,
    sort_field: 'date',
    sort_order: 'desc'
  });

  const [filterVisible, setFilterVisible] = useState(false);

  const filterFormik = useFormik({
    initialValues: {
      so_id: null as number | null,
      store_id: null as number | null,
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
    const cleared = {
      so_id: null,
      store_id: null,
      payment_mode: null,
    };
    filterFormik.setValues(cleared);
    setPagination(prev => ({ ...prev, ...cleared }));
    setFilterVisible(false);
  };

  const isFilterActive = !!(pagination.so_id || pagination.store_id || pagination.payment_mode);

  const loadFilterData = useCallback(async () => {
    dispatch(setGlobalLoading(true));
    try {
      await Promise.all([
        dispatch(fetchAllSalesOrders({})),
        dispatch(fetchAllStores()),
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
    if (!id) return;
    dispatch(setGlobalLoading(true));
    await dispatch(getSalesPersonHistoryWithId({ id, data: pagination }));
    dispatch(setGlobalLoading(false));
  }, [dispatch, id, pagination]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const { sales_person, summary, pending_sales_orders = [], payment_history = [] } = reportData || {};

  const salesPersonName = sales_person?.sales_person_name || name || 'Sales Person';

  const summaryCards = useMemo(() => [
    {
      title: t.sales_person_details || 'Sales Person Details',
      subtitle: [salesPersonName, sales_person?.phone_no, sales_person?.role_name || 'Sales Person'].filter(Boolean).join(' · '),
      icon: 'account',
      color: '#6366f1',
    },
    {
      title: t.total_pending_so || 'Total Pending SOs',
      value: summary?.total_pending_sos || 0,
      icon: 'cart',
      color: '#3498db'
    },
    {
      title: t.total_outstanding || 'Total Outstanding',
      value: Utils.RupeesDisplay(summary?.total_amount_due || 0),
      icon: 'cash-multiple',
      color: '#e74c3c'
    },
  ], [summary, sales_person, salesPersonName, t]);

  const pendingColumns = [
    {
      field: 'so_date',
      header: sLang.so_date || 'SO Date',
      body: (item: any) => Utils.DateFormate(item.so_date),
      required: true,
      isSubtitle: true
    },
    { field: 'number', header: sLang.so_number || 'SO Number', required: true, isTitle: true },
    { field: 'store_name', header: t.store || 'Store' },
    {
      field: 'total_amount',
      header: common.amount || 'Amount',
      body: (item: any) => Utils.RupeesDisplay(item.total_amount || 0)
    },
    {
      field: 'total_interest_amount',
      header: t.interest_amount || 'Interest Amount',
      body: (item: any) => Utils.RupeesDisplay(item.total_interest_amount || 0)
    },
    {
      field: 'total_with_interest',
      header: common.total_amount || 'Total Amount',
      body: (item: any) => Utils.RupeesDisplay(item.total_with_interest || 0)
    },
    {
      field: 'paid_amount',
      header: t.paid_amount || 'Paid Amount',
      body: (item: any) => Utils.RupeesDisplay(item.paid_amount || 0)
    },
    {
      field: 'outstanding_amount',
      header: t.outstanding_amount || 'Outstanding Amount',
      body: (item: any) => Utils.RupeesDisplay(item.outstanding_amount || 0)
    },
    { field: 'status', header: common.status || 'Status' },
  ];

  const paymentColumns = [
    {
      field: 'payment_date',
      header: common.date || 'Payment Date',
      body: (item: any) => Utils.DateFormate(item.payment_date),
      required: true,
      isSubtitle: true
    },
    { field: 'so_number', header: sLang.so_number || 'SO Number', required: true, isTitle: true },
    { field: 'payment_mode', header: common.payment_mode || 'Payment Mode' },
    {
      field: 'amount',
      header: common.amount || 'Amount',
      body: (item: any) => Utils.RupeesDisplay(Number(item.amount || 0) + Number(item.interest || 0))
    },
    {
      field: 'cn_dn_amount',
      header: common.cn_dn_amount || 'CN/DN Amount',
      body: (item: any) => Number(item.cn_dn_amount || 0) > 0 ? Utils.RupeesDisplay(item.cn_dn_amount) : '-'
    },
    { field: 'remarks', header: common.remarks || 'Remarks' },
  ];

  const currentData = activeTab === 'pending' ? pending_sales_orders : payment_history;
  const currentColumns = activeTab === 'pending' ? pendingColumns : paymentColumns;

  const renderHeader = () => (
    <View>
      <View style={styles.header}>
        <View style={styles.cardsGrid}>
          {summaryCards.map((card, index) => (
            <View key={index} style={styles.cardWrapper}>
              <DashboardCard
                title={card.title}
                value={card.value}
                subtitle={card.subtitle}
                icon={card.icon as any}
                color={card.color}
              />
            </View>
          ))}
        </View>
      </View>

      <View style={styles.tabContainer}>
        <SegmentedControl
          options={[
            { label: t.pending_so || t.sales_orders || 'Pending Sales Orders', value: 'pending' },
            { label: t.payment_history || 'Payment History', value: 'payment' },
          ]}
          value={activeTab}
          onSelect={(val) => setActiveTab(val)}
        />
      </View>
    </View>
  );

  return (
    <PageContainer title={salesPersonName} headerTitleLines={2}>
      <View style={styles.tableContainer}>
        <CommonDataTable
          key={activeTab}
          gridName={`salesperson_detail_${activeTab}`}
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
        />

        <BottomModal
          visible={filterVisible}
          onHide={() => setFilterVisible(false)}
          title={common.filter || 'Filters'}
          onSubmit={applyFilters}
          onCancel={clearFilters}
        >
          <ScrollView style={{ paddingBottom: 20 }}>
            <View style={{ padding: 10, gap: 12 }}>
              <CustomDropdown
                label={sLang.store || 'Store'}
                placeholder={sLang.select_store || 'Select Store'}
                options={storeOptions}
                value={filterFormik.values.store_id}
                onSelect={(val) => filterFormik.setFieldValue('store_id', val)}
                searchable
              />
              <CustomDropdown
                label={sLang.so_number || 'SO Number'}
                placeholder={sLang.select_so || 'Select SO Number'}
                options={soOptions}
                value={filterFormik.values.so_id}
                onSelect={(val) => filterFormik.setFieldValue('so_id', val)}
                searchable
              />
              <CustomDropdown
                label={common.payment_mode || 'Payment Mode'}
                placeholder={common.select_payment_mode || 'Select Payment Mode'}
                options={paymentModes}
                value={filterFormik.values.payment_mode}
                onSelect={(val) => filterFormik.setFieldValue('payment_mode', val)}
              />
            </View>
          </ScrollView>
        </BottomModal>
      </View>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  tableContainer: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  cardsGrid: {
    gap: 8,
  },
  cardWrapper: {
    width: '100%',
  },
  tabContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
});

export default SalesPersonReportDetailsScreen;
