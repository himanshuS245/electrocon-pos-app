import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import {
  getSaleReport,
  saleReportData,
  saleReportLoading,
  saleReportRecords,
} from './reportSlice';
import { fetchAllSalesOrders, fetchSalesStatus, selectSalesOrders, selectSalesStatus } from '@screens/salesOrder/salesOrderSlice';
import { GetDeliveryChallanNumber, dc_numbers } from '@screens/delivery_challan/delivery_challanSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@screens/financial_year/financialYearSlice';
import { useFocusEffect } from 'expo-router';
import { useFormik } from 'formik';
import CategoryProductVariant from '@components/CategoryProductVariant';
import CommonDataTable from '@components/CommonDataTable';
import { Utils } from '@constants/utils';
import PageContainer from '@components/PageContainer';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import CustomDropdown from '@components/CustomDropdown';
import { View, ScrollView } from 'react-native';
import BottomModal from '@components/BottomModal';
import { exportToExcel } from '@constants/exportUtils';

const SaleReportScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('sale_report'));
  const c = useSelector(currentScreenLangData('common'));
  const data = useSelector(saleReportData);
  const isLoading = useSelector(saleReportLoading);
  const totalRecords = useSelector(saleReportRecords);
  const allSOList = useSelector(selectSalesOrders);
  const allDCList = useSelector(dc_numbers);
  const allStatusList = useSelector(selectSalesStatus);
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];

  const soOptions = React.useMemo(
    () => (allSOList || []).map(so => ({ label: so.so_number, value: so.so_number })),
    [allSOList]
  );

  const dcOptions = React.useMemo(
    () => (allDCList || []).map(dc => ({ label: dc.dc_number, value: dc.dc_number })),
    [allDCList]
  );

  const statusOptions = React.useMemo(
    () => (allStatusList || []).map(st => ({ label: st.status_name, value: st.dc_status_id })),
    [allStatusList]
  );

  const [pagination, setPagination] = useState({
    ...DEFAULT_PAGINATION,
    pageSize: 0,
    start_date: null as string | null,
    end_date: null as string | null,
    store_id: null as string | null,
    category_id: null as number | null,
    product_id: null as number | null,
    variant_id: null as number | null,
    so_number: null as string | null,
    dc_number: null as string | null,
    status_id: null as number | null,
    fy_id: null as number | null,
  });

  const [filterVisible, setFilterVisible] = useState(false);
  const filterFormik = useFormik({
    initialValues: {
      category_id: null as number | null,
      product_id: null as number | null,
      variant_id: null as number | null,
      so_number: null as string | null,
      dc_number: null as string | null,
      status_id: null as number | null,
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
      category_id: null,
      product_id: null,
      variant_id: null,
      so_number: null,
      dc_number: null,
      status_id: null,
    };
    filterFormik.setValues(cleared);
    setPagination(prev => ({ ...prev, ...cleared, fy_id: defaultFy, pageIndex: 1 }));
    setFilterVisible(false);
  };

  const isFilterActive = !!(pagination.category_id || pagination.product_id || pagination.variant_id || pagination.so_number || pagination.dc_number || pagination.status_id || pagination.fy_id);

  const loadFilterData = useCallback(async () => {
    dispatch(setGlobalLoading(true));
    try {
      await Promise.all([
        dispatch(fetchAllSalesOrders({})),
        dispatch(GetDeliveryChallanNumber()),
        dispatch(fetchSalesStatus()),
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
    await dispatch(getSaleReport(pagination));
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

  const fyOptionsFormatted = React.useMemo(
    () => fyOptions.map((fy: any) => ({ label: fy.fy_name, value: fy.fy_id })),
    [fyOptions]
  );

  const columns = [
    { field: 'dc_number', header: t.dc, required: true, isTitle: true },
    { field: 'so_number', header: t.so_number },
    { field: 'product_variant_name', header: t.product, required: true, isSubtitle: true },
    { field: 'store_name', header: t.store },
    { field: 'fy_name', header: c?.financial_year || 'Financial Year' },
    {
      field: 'delivery_qty',
      header: t.quantity,
      body: (item: any) => `${Utils.QUANTITY_DECIMAL(item.delivery_qty)} ${item.uom_code || ''}`
    },
    {
      field: 'unit_price',
      header: t.unit_price,
      body: (item: any) => Utils.RupeesDisplay(item.unit_price)
    },
    {
      field: 'sub_total',
      header: t.sub_total,
      body: (item: any) => Utils.RupeesDisplay(item.sub_total)
    },
    {
      field: 'discount_amt',
      header: t.discount,
      body: (item: any) => {
        if (!item.discount_value || item.discount_value === 0) return '-';
        return `${Utils.RupeesDisplay(item.discount_amt)}${item.discount_type === 'percent' ? ` (${item.discount_value}%)` : ''}`;
      }
    },
    {
      field: 'taxable_amt',
      header: t.taxable_amt,
      body: (item: any) => Utils.RupeesDisplay(item.taxable_amt)
    },
    {
      field: 'sgst_amt',
      header: t.s_gst,
      body: (item: any) => `${Utils.RupeesDisplay(item.sgst_amt)}${item.sgst_rate && item.sgst_rate !== '0.00' ? ` (${item.sgst_rate}%)` : ''}`
    },
    {
      field: 'cgst_amt',
      header: t.c_gst,
      body: (item: any) => `${Utils.RupeesDisplay(item.cgst_amt)}${item.cgst_rate && item.cgst_rate !== '0.00' ? ` (${item.cgst_rate}%)` : ''}`
    },
    {
      field: 'igst_amt',
      header: t.i_gst,
      body: (item: any) => `${Utils.RupeesDisplay(item.igst_amt)}${item.igst_rate && item.igst_rate !== '0.00' ? ` (${item.igst_rate}%)` : ''}`
    },
    {
      field: 'net_payable',
      header: t.total_price,
      body: (item: any) => Utils.RupeesDisplay(item.net_payable)
    },
    { field: 'created_name', header: t.created_by },
    {
      field: 'dc_created_on',
      header: t.created_at,
      body: (item: any) => Utils.DateFormate(item.dc_created_on)
    },
  ];

  return (
    <PageContainer title={t.sale_report}>
      <CommonDataTable
        gridName={GRID_NAMES.SALE_REPORT}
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
        onDownloadExcel={() => exportToExcel(data, columns, 'Sale_Report')}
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
        <ScrollView style={{ paddingBottom: 20 }}>

          <View style={{ padding: 10 }}>
            <CustomDropdown
              label={c?.financial_year || 'Financial Year'}
              placeholder={c?.select_fy || 'Select FY'}
              options={fyOptionsFormatted}
              value={pagination.fy_id}
              onSelect={(val) => setPagination(prev => ({ ...prev, fy_id: val as number | null, pageIndex: 1 }))}
              searchable
            />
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
            <CustomDropdown
              label={t.dc}
              options={dcOptions}
              optionLabel="label"
              optionValue="value"
              value={filterFormik.values.dc_number}
              onChange={(val) => filterFormik.setFieldValue('dc_number', val)}
              placeholder={t.select_dc}
              showClear
              searchable={true}
            />
            <CategoryProductVariant
              dispatch={dispatch}
              formik={filterFormik}
              visible={filterVisible}
            />
          </View>

        </ScrollView>
      </BottomModal>
    </PageContainer>
  );
};

export default SaleReportScreen;
