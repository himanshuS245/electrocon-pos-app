import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import {
  getSalesEnquiryReport,
  salesEnquiryData,
  salesEnquiryLoading,
  salesEnquiryRecords,
} from './reportSlice';
import { GetInquiryStatusList, get_inquiry_status } from '@screens/enquiry/enquirySlice';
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
import { AppText as Text } from '@/src/components/AppText';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@screens/financial_year/financialYearSlice';

const SalesEnquiryReportScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('reports'));
  const c = useSelector(currentScreenLangData('common'));
  const data = useSelector(salesEnquiryData);
  const isLoading = useSelector(salesEnquiryLoading);
  const totalRecords = useSelector(salesEnquiryRecords);
  const statusList = useSelector(get_inquiry_status);
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];

  const commonStatusOptions = React.useMemo(() => {
    return (statusList || []).map((st: any) => ({
      id: st.in_status_id,
      name: st.status_name || st.in_status_name
    }));
  }, [statusList]);

  const [pagination, setPagination] = useState({
    ...DEFAULT_PAGINATION,
    pageSize: 25,
    start_date: null as string | null,
    end_date: null as string | null,
    store_id: null as string | null,
    category_id: null as number | null,
    product_id: null as number | null,
    variant_id: null as number | null,
    in_status_id: null as number | null,
    fy_id: null as number | null,
  });

  const [filterVisible, setFilterVisible] = useState(false);

  const filterFormik = useFormik({
    initialValues: {
      category_id: null as number | null,
      product_id: null as number | null,
      variant_id: null as number | null,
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
    };
    filterFormik.setValues(cleared);
    setPagination(prev => ({ ...prev, ...cleared, fy_id: defaultFy, pageIndex: 1 }));
    setFilterVisible(false);
  };

  const isFilterActive = !!(pagination.category_id || pagination.product_id || pagination.variant_id || pagination.fy_id);

  const loadFilterData = useCallback(async () => {
    dispatch(setGlobalLoading(true));
    const user = await Utils.getStoredUser();
    const company_id = user?.default_company_id || 0;
    try {
      await Promise.all([
        dispatch(GetInquiryStatusList(company_id)),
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
    await dispatch(getSalesEnquiryReport(pagination));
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
    { field: 'product_variant_name', header: t.product, required: true, isTitle: true },
    { field: 'store_name', header: t.store, required: true, isSubtitle: true },
    { field: 'fy_name', header: c?.financial_year || 'Financial Year' },
    {
      field: 'status',
      header: t.status,
      isHeaderRight: true,
      body: (item: any) => <Text>{item.status || 'Converted to SO'}</Text>
    },
    {
      field: 'quantity',
      header: t.quantity,
      body: (item: any) => `${Utils.QUANTITY_DECIMAL(item.quantity)} ${item.uom_code || ''}`
    },
    {
      field: 'inquiry_date',
      header: t.created_at,
      body: (item: any) => Utils.DateFormate(item.inquiry_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY)
    },
  ];

  return (
    <PageContainer title={t.sales_enquiry_report}>
      <CommonDataTable
        gridName={GRID_NAMES.SALES_ENQUIRY_REPORT}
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
        downloadExcel={true}
        onDownloadExcel={() => exportToExcel(data, columns, 'Sales_Enquiry_Report')}
        showStoreFilter={true}
        selectedStoreId={pagination.store_id}
        onStoreChange={(val) => setPagination(prev => ({ ...prev, store_id: val ? String(val) : null, pageIndex: 1 }))}
        showStatusFilter={true}
        selectedStatusId={pagination.in_status_id}
        statusOptions={commonStatusOptions}
        onStatusChange={(val) => setPagination(prev => ({ ...prev, in_status_id: val ? Number(val) : null, pageIndex: 1 }))}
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
              options={fyOptions.map((fy: any) => ({ label: fy.fy_name, value: fy.fy_id }))}
              value={pagination.fy_id}
              onSelect={(val) => setPagination(prev => ({ ...prev, fy_id: val as number | null, pageIndex: 1 }))}
              searchable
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

export default SalesEnquiryReportScreen;
