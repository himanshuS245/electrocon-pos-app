import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import {
  getInwardReport,
  inwardReportData,
  inwardReportLoading,
  inwardReportRecords,
} from './reportSlice';
import { GetGrnDistinct, grn_distinct } from '@screens/grn/grnSlice';
import { getPurchaseOrderSlice, selectPurchaseOrders } from '@screens/purchaseOrder/purchaseOrderSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@screens/financial_year/financialYearSlice';
import { useFocusEffect } from 'expo-router';
import CommonDataTable from '@components/CommonDataTable';
import { Utils } from '@constants/utils';
import PageContainer from '@components/PageContainer';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import CustomDropdown from '@components/CustomDropdown';
import { View, ScrollView } from 'react-native';
import BottomModal from '@components/BottomModal';
import { exportToExcel } from '@constants/exportUtils';
import { useFormik } from 'formik';
import CategoryProductVariant from '@components/CategoryProductVariant';

const InwardReportScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('inward_report'));
  const c = useSelector(currentScreenLangData('common'));
  const data = useSelector(inwardReportData);
  const isLoading = useSelector(inwardReportLoading);
  const totalRecords = useSelector(inwardReportRecords);
  const grnDistinctList = useSelector(grn_distinct);
  const allPOList = useSelector(selectPurchaseOrders);
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];

  const poOptions = React.useMemo(
    () => (allPOList || []).map(po => ({ label: po.po_number, value: po.po_number })),
    [allPOList]
  );

  const grnOptions = React.useMemo(
    () => (grnDistinctList || []).map(grn => ({ label: grn.grn_number, value: grn.grn_number })),
    [grnDistinctList]
  );

  const [pagination, setPagination] = useState({
    ...DEFAULT_PAGINATION,
    pageSize: 25,
    start_date: null as string | null,
    end_date: null as string | null,
    store_id: null as number | null,
    category_id: null as number | null,
    product_id: null as number | null,
    variant_id: null as number | null,
    grn_number: null as string | null,
    po_number: null as string | null,
    fy_id: null as number | null,
  });

  const [filterVisible, setFilterVisible] = useState(false);

  const filterFormik = useFormik({
    initialValues: {
      category_id: null as number | null,
      product_id: null as number | null,
      variant_id: null as number | null,
      start_date: null as string | null,
      end_date: null as string | null,
      grn_number: null as string | null,
      po_number: null as string | null,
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
    filterFormik.resetForm();
    const defaultFy = fyOptions.length > 0 ? (fyOptions[0] as any).fy_id : null;
    const cleared = {
      start_date: null,
      end_date: null,
      store_id: null,
      category_id: null,
      product_id: null,
      variant_id: null,
      grn_number: null,
      po_number: null,
    };
    setPagination(prev => ({ ...prev, ...cleared, fy_id: defaultFy, pageIndex: 1 }));
    setFilterVisible(false);
  };

  const isFilterActive = !!(pagination.store_id || pagination.category_id || pagination.product_id || pagination.variant_id || pagination.grn_number || pagination.po_number || pagination.fy_id);

  const loadFilterData = useCallback(async () => {
    dispatch(setGlobalLoading(true));
    try {
      await Promise.all([
        dispatch(GetGrnDistinct('')),
        dispatch(getPurchaseOrderSlice({})),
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
    await dispatch(getInwardReport(pagination));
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
    { field: 'grn_number', header: t.grn_number, required: true, isTitle: true },
    { field: 'po_number', header: t.po_number },
    { field: 'variant_name', header: t.product, required: true, isSubtitle: true },
    { field: 'store_name', header: t.store },
    { field: 'fy_name', header: c?.financial_year || 'Financial Year' },
    {
      field: 'quantity',
      header: t.quantity,
      body: (item: any) => `${Utils.QUANTITY_DECIMAL(item.quantity)} ${item.uom_code || ''}`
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
      field: 'created_on',
      header: t.created_at,
      body: (item: any) => Utils.DateFormate(item.created_on)
    },
  ];

  return (
    <PageContainer title={t.inward_report}>
      <CommonDataTable
        gridName={GRID_NAMES.INWARD_REPORT}
        data={data}
        totalRecords={totalRecords}
        loading={isLoading}
        gridColumns={columns}
        pagination={{
          pageIndex: pagination.pageIndex,
          pageSize: pagination.pageSize,
        }}
        onPageChange={(page) => setPagination(prev => ({ ...prev, pageIndex: page }))}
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

        showStoreFilter={true}
        selectedStoreId={pagination.store_id}
        onStoreChange={(val) => setPagination(prev => ({ ...prev, store_id: val, pageIndex: 1 }))}
        downloadExcel={true}
        onDownloadExcel={() => exportToExcel(data, columns, 'Inward_Report')}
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
              label={t.po_number}
              options={poOptions}
              optionLabel="label"
              optionValue="value"
              value={filterFormik.values.po_number}
              onChange={(val) => filterFormik.setFieldValue('po_number', val)}
              placeholder={t.select_po}
              showClear
              searchable={true}
            />
            <CustomDropdown
              label={t.grn_number}
              options={grnOptions}
              optionLabel="label"
              optionValue="value"
              value={filterFormik.values.grn_number}
              onChange={(val) => filterFormik.setFieldValue('grn_number', val)}
              placeholder={t.select_grn}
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

export default InwardReportScreen;
