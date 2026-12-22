import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData, fetchCustomers, setGlobalLoading } from '@store';
import { getReceivableGstReport, receivableGstData, receivableGstLoading, receivableGstRecords } from './reportSlice';
import { fetchAllSalesOrders, selectSalesOrders } from '@screens/salesOrder/salesOrderSlice';
import { selectCustomers } from '@screens/customer/customerSlice';
import { useFocusEffect } from 'expo-router';
import { useFormik } from 'formik';
import CommonDataTable from '@components/CommonDataTable';
import { Utils } from '@constants/utils';
import PageContainer from '@components/PageContainer';
import { exportToExcel } from '@constants/exportUtils';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import CustomDropdown from '@components/CustomDropdown';
import BottomModal from '@components/BottomModal';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@screens/financial_year/financialYearSlice';
import { View, ScrollView } from 'react-native';

const ReceivableGstReportScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('reports'));
  const c = useSelector(currentScreenLangData('common'));
  const data = useSelector(receivableGstData);
  const isLoading = useSelector(receivableGstLoading);
  const totalRecords = useSelector(receivableGstRecords);
  const allSOList = useSelector(selectSalesOrders);
  const allCustomers = useSelector(selectCustomers);
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];

  const soOptions = React.useMemo(
    () => (allSOList || []).map(so => ({ label: so.so_number, value: so.so_number })),
    [allSOList]
  );

  const customerOptions = React.useMemo(
    () => (allCustomers || []).map(c => ({ label: c.customer_name, value: c.customer_name })),
    [allCustomers]
  );

  const [pagination, setPagination] = useState({
    ...DEFAULT_PAGINATION,
    pageSize: 0,
    start_date: null as string | null,
    end_date: null as string | null,
    store_id: null as string | null,
    customer_name: null as string | null,
    so_number: null as string | null,
    fy_id: null as number | null,
  });

  const [filterVisible, setFilterVisible] = useState(false);

  const filterFormik = useFormik({
    initialValues: {
      customer_name: null as string | null,
      so_number: null as string | null,
    },
    onSubmit: (values) => {
      setPagination(prev => ({ ...prev, ...values, pageIndex: 1 }));
      setFilterVisible(false);
    },
  });

  const applyFilters = () => {
    filterFormik.handleSubmit();
  };

  const clearFilters = () => {
    const defaultFy = fyOptions.length > 0 ? (fyOptions[0] as any).fy_id : null;
    const cleared = {
      customer_name: null,
      so_number: null,
    };
    filterFormik.setValues(cleared);
    setPagination(prev => ({ ...prev, ...cleared, fy_id: defaultFy, pageIndex: 1 }));
    setFilterVisible(false);
  };

  const isFilterActive = !!(
    pagination.customer_name ||
    pagination.so_number ||
    pagination.fy_id
  );

  const loadFilterData = useCallback(async () => {
    dispatch(setGlobalLoading(true));
    try {
      await Promise.all([
        dispatch(fetchAllSalesOrders({})),
        dispatch(fetchCustomers()),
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
    if (!pagination.fy_id) return;
    dispatch(setGlobalLoading(true));
    await dispatch(getReceivableGstReport(pagination));
    dispatch(setGlobalLoading(false));
  }, [dispatch, pagination]);

  useEffect(() => {
    if (fyOptions.length > 0 && !pagination.fy_id) {
      setPagination(prev => ({ ...prev, fy_id: fyOptions[0].fy_id }));
    }
  }, [fyOptions, pagination.fy_id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const columns = [
    { field: 'gstin', header: t.customer_gstin },
    {
      field: 'customer_name',
      header: t.customer_name,
      required: true,
      isSubtitle: true,
      body: (rowData: any) => `${rowData.customer_name || ''}${rowData?.phone_no ? ` (${rowData?.phone_no})` : ''}`
    },
    { field: 'so_number', header: t.invoice_no, required: true, isTitle: true },
    { field: 'fy_name', header: c.financial_year || 'Financial Year' },
    {
      field: 'so_date',
      header: t.invoice_date,
      body: (rowData: any) => Utils.DateFormate(rowData?.so_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY)
    },
    {
      field: 'so_total_price',
      header: t.invoice_value,
      body: (rowData: any) => Utils.RupeesDisplay(rowData?.so_total_price)
    },
    {
      field: 'discount_amt',
      header: t.discount,
      body: (rowData: any) => Utils.RupeesDisplay(rowData?.discount_amt)
    },
    {
      field: 'total_taxable_amt',
      header: t.taxable_amt,
      body: (rowData: any) => Utils.RupeesDisplay(rowData?.total_taxable_amt)
    },
    {
      field: 'total_cgst_amt',
      header: t.cgst,
      body: (rowData: any) => Utils.RupeesDisplay(rowData?.total_cgst_amt)
    },
    {
      field: 'total_sgst_amt',
      header: t.sgst,
      body: (rowData: any) => Utils.RupeesDisplay(rowData?.total_sgst_amt)
    },
    {
      field: 'total_igst_amt',
      header: t.igst,
      body: (rowData: any) => Utils.RupeesDisplay(rowData?.total_igst_amt)
    },
    {
      field: 'total_tax',
      header: t.total_tax,
      body: (rowData: any) => Utils.RupeesDisplay(
        Number(rowData?.total_igst_amt || 0) +
        Number(rowData?.total_cgst_amt || 0) +
        Number(rowData?.total_sgst_amt || 0)
      )
    },
    {
      field: 'so_sub_total',
      header: t.total_amount,
      body: (rowData: any) => Utils.RupeesDisplay(rowData?.so_sub_total)
    },
    {
      field: 'very_special_discount_amt',
      header: t.vip_discount,
      body: (rowData: any) => (
        `${Utils.RupeesDisplay(rowData?.very_special_discount_amt)}${rowData?.very_special_discount_type === 'percent' ? ` (${rowData?.very_special_discount_value}%)` : ''}`
      )
    },
    {
      field: 'so_net_payable',
      header: t.net_total,
      body: (rowData: any) => Utils.RupeesDisplay(rowData?.so_net_payable)
    },
    { field: 'created_name', header: t.created_by },
    {
      field: 'created_on',
      header: t.created_at,
      body: (rowData: any) => Utils.DateFormate(rowData.created_on)
    },
  ];

  return (
    <PageContainer title={t.receivable_gst_report}>
      <CommonDataTable
        gridName={GRID_NAMES.RECEIVABLE_GST_REPORT}
        data={data}
        totalRecords={totalRecords}
        loading={isLoading}
        gridColumns={columns}
        onSearchChange={(val) => setPagination(prev => ({ ...prev, searchValue: val, pageIndex: 1 }))}
        searchValue={pagination.searchValue}
        showDateRange={true}
        startDate={pagination.start_date}
        endDate={pagination.end_date}
        onDateRangeApply={(start, end) => setPagination(prev => ({ ...prev, start_date: start, end_date: end, pageIndex: 1 }))}
        onDateRangeReset={() => setPagination(prev => ({ ...prev, start_date: null, end_date: null, pageIndex: 1 }))}
        showFilter={true}
        onFilterPress={() => setFilterVisible(true)}
        filterActive={isFilterActive}
        onClearFilter={clearFilters}
        refreshing={isLoading}
        onRefresh={loadData}
        downloadExcel={true}
        onDownloadExcel={() => exportToExcel(data, columns, 'Receivable_GST_Report')}
        showStoreFilter={true}
        selectedStoreId={pagination.store_id}
        onStoreChange={(val) => setPagination(prev => ({ ...prev, store_id: val ? String(val) : null, pageIndex: 1 }))}
      />

      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={c.filter}
        onSubmit={applyFilters}
        onCancel={clearFilters}
      >
        <CustomDropdown
          label={c?.financial_year || 'Financial Year'}
          placeholder={c?.select_fy || 'Select FY'}
          options={fyOptions.map((fy: any) => ({ label: fy.fy_name, value: fy.fy_id }))}
          value={pagination.fy_id}
          onSelect={(val) => setPagination(prev => ({ ...prev, fy_id: val as number | null, pageIndex: 1 }))}
          searchable
        />

        <View style={{ marginTop: 16 }}>
          <CustomDropdown
            label={t.customer_name}
            options={customerOptions}
            optionLabel="label"
            optionValue="value"
            value={filterFormik.values.customer_name}
            onChange={(val) => filterFormik.setFieldValue('customer_name', val)}
            placeholder={t.select_customer}
            showClear
            searchable={true}
          />
        </View>

        <View style={{ marginTop: 16 }}>
          <CustomDropdown
            label={t.so_number}
            options={soOptions}
            optionLabel="label"
            optionValue="value"
            value={filterFormik.values.so_number}
            onChange={(val) => filterFormik.setFieldValue('so_number', val)}
            placeholder={t.select_so}
            showClear
            searchable={true}
          />
        </View>
      </BottomModal>
    </PageContainer>
  );
};

export default ReceivableGstReportScreen;
