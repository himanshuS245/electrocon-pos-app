import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import {
  getItemWiseSoReport,
  itemWiseSoData,
  itemWiseSoLoading,
  itemWiseSoRecords,
} from './reportSlice';
import { useFocusEffect } from 'expo-router';
import CommonDataTable from '@components/CommonDataTable';
import { Utils } from '@constants/utils';
import PageContainer from '@components/PageContainer';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import CustomDropdown from '@components/CustomDropdown';
import BottomModal from '@components/BottomModal';
import CategoryProductVariant from '@components/CategoryProductVariant';
import { exportToExcel } from '@constants/exportUtils';
import { useFormik } from 'formik';
import { View, ScrollView } from 'react-native';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@screens/financial_year/financialYearSlice';

const ItemWiseSoReportScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('reports'));
  const c = useSelector(currentScreenLangData('common'));
  const data = useSelector(itemWiseSoData);
  const isLoading = useSelector(itemWiseSoLoading);
  const totalRecords = useSelector(itemWiseSoRecords);
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];

  const today = new Date();
  const firstDay = Utils.DateFormate(new Date(today.getFullYear(), today.getMonth(), 1), "YYYY-MM-DD");
  const lastDay = Utils.DateFormate(new Date(today.getFullYear(), today.getMonth() + 1, 0), "YYYY-MM-DD");

  const [pagination, setPagination] = useState({
    start_date: firstDay as string | null,
    end_date: lastDay as string | null,
    store_id: null as string | number | null,
    category_id: null as string | null,
    product_id: null as string | null,
    variant_id: null as string | null,
    fy_id: null as number | null,
  });

  const [filterVisible, setFilterVisible] = useState(false);

  const filterFormik = useFormik({
    initialValues: {
      start_date: firstDay as string | null,
      end_date: lastDay as string | null,
      category_id: null as string | null,
      product_id: null as string | null,
      variant_id: null as string | null,
    },
    onSubmit: (values) => {
      setPagination(prev => ({ ...prev, ...values }));
      setFilterVisible(false);
    }
  });

  const applyFilters = () => {
    filterFormik.handleSubmit();
  };

  const clearFilters = () => {
    const defaultFy = fyOptions.length > 0 ? (fyOptions[0] as any).fy_id : null;
    const cleared = {
      start_date: firstDay,
      end_date: lastDay,
      category_id: null,
      product_id: null,
      variant_id: null,
    };
    filterFormik.setValues(cleared);
    setPagination(prev => ({ ...prev, ...cleared, fy_id: defaultFy }));
    setFilterVisible(false);
  };

  const isFilterActive = !!(pagination.category_id || pagination.product_id || pagination.variant_id || pagination.fy_id);

  const loadData = useCallback(async () => {
    if (!pagination.fy_id) return;
    dispatch(setGlobalLoading(true));
    await dispatch(getItemWiseSoReport(pagination));
    dispatch(setGlobalLoading(false));
  }, [dispatch, pagination]);

  useEffect(() => {
    dispatch(fetchFinancialYearDropdown());
  }, [dispatch]);

  useEffect(() => {
    if (fyOptions.length > 0 && !pagination.fy_id) {
      setPagination(prev => ({ ...prev, fy_id: fyOptions[0].fy_id }));
    }
  }, [fyOptions, pagination.fy_id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = useCallback(() => {
    const currentToday = new Date();
    const fDay = Utils.DateFormate(new Date(currentToday.getFullYear(), currentToday.getMonth(), 1), "YYYY-MM-DD");
    const lDay = Utils.DateFormate(new Date(currentToday.getFullYear(), currentToday.getMonth() + 1, 0), "YYYY-MM-DD");

    setPagination(prev => {
      const next = { ...prev, start_date: fDay, end_date: lDay };
      if (prev.start_date === fDay && prev.end_date === lDay) {
        loadData();
      }
      return next;
    });
    filterFormik.setFieldValue('start_date', fDay);
    filterFormik.setFieldValue('end_date', lDay);
  }, [loadData]);

  const columns = [
    { field: 'product_variant_name', header: t.product_name, required: true, isTitle: true },
    { field: 'customer', header: t.customer || 'Customer' },
    { field: 'fy_name', header: c.financial_year || "Financial Year" },
    {
      field: 'sales_qty',
      header: t.sales_qty,
      body: (item: any) => `${Utils.QUANTITY_DECIMAL(item.sales_qty)} ${item.uom_code || ''}`
    },
    {
      field: 'sales_price',
      header: t.sales_price,
      body: (item: any) => Utils.RupeesDisplay(item.sales_price)
    },
    {
      field: 'sales_date',
      header: t.sales_date,
      body: (item: any) => Utils.DateFormate(item.sales_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY)
    },
  ];

  return (
    <PageContainer title={t.item_wise_so_report}>
      <CommonDataTable
        gridName={GRID_NAMES.ITEM_WISE_SO_REPORT}
        data={data}
        totalRecords={totalRecords}
        loading={isLoading}
        gridColumns={columns}
        showDateRange={true}
        startDate={pagination.start_date}
        endDate={pagination.end_date}
        onDateRangeApply={(start, end) => {
          setPagination(prev => ({ ...prev, start_date: start, end_date: end }));
          filterFormik.setFieldValue('start_date', start);
          filterFormik.setFieldValue('end_date', end);
        }}
        onDateRangeReset={() => {
          setPagination(prev => ({ ...prev, start_date: firstDay, end_date: lastDay }));
          filterFormik.setFieldValue('start_date', firstDay);
          filterFormik.setFieldValue('end_date', lastDay);
        }}
        showFilter={true}
        onFilterPress={() => setFilterVisible(true)}
        filterActive={isFilterActive}
        onClearFilter={clearFilters}
        refreshing={isLoading}
        onRefresh={handleRefresh}
        showStoreFilter={true}
        selectedStoreId={pagination.store_id}
        onStoreChange={(val) => setPagination(prev => ({ ...prev, store_id: val }))}
        downloadExcel={true}
        onDownloadExcel={() => exportToExcel(data, columns, 'ItemWise_SO_Report')}
      />

      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={t.filter_itemwise_so_report}
        onSubmit={applyFilters}
        onCancel={clearFilters}
      >
        <View style={{ padding: 10 }}>
          <CustomDropdown
            label={c?.financial_year || 'Financial Year'}
            placeholder={c?.select_fy || 'Select FY'}
            options={fyOptions.map((fy: any) => ({ label: fy.fy_name, value: fy.fy_id }))}
            value={pagination.fy_id}
            onSelect={(val) => setPagination(prev => ({ ...prev, fy_id: val as number | null }))}
            searchable
          />
        </View>
        <CategoryProductVariant
          dispatch={dispatch}
          visible={filterVisible}
          formik={filterFormik}
        />
      </BottomModal>
    </PageContainer>
  );
};

export default ItemWiseSoReportScreen;
