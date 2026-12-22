import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import {
  getPriceHistoryReport,
  priceHistoryData,
  priceHistoryLoading,
  priceHistoryRecords,
} from './reportSlice';
import CommonDataTable from '@components/CommonDataTable';
import { Utils } from '@constants/utils';
import PageContainer from '@components/PageContainer';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import SegmentedControl from '@components/SegmentedControl';
import { View, StyleSheet, ScrollView } from 'react-native';
import { exportToExcel } from '@constants/exportUtils';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@screens/financial_year/financialYearSlice';
import CustomDropdown from '@components/CustomDropdown';
import BottomModal from '@components/BottomModal';

const PriceHistoryReportScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('reports'));
  const c = useSelector(currentScreenLangData('common'));
  const data = useSelector(priceHistoryData);
  const isLoading = useSelector(priceHistoryLoading);
  const totalRecords = useSelector(priceHistoryRecords);
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];

  const [activeTab, setActiveTab] = useState('PO');
  const [pagination, setPagination] = useState({
    ...DEFAULT_PAGINATION,
    pageSize: 25,
    start_date: null as string | null,
    end_date: null as string | null,
    store_id: null as string | null,
    fy_id: null as number | null,
    searchValue: '',
    sortColumn: 'product_name',
    orderBy: 'asc'
  });

  const [filterVisible, setFilterVisible] = useState(false);
  const [tempFilters, setTempFilters] = useState({
    fy_id: null as number | null,
  });

  const applyFilters = () => {
    setPagination(prev => ({ ...prev, ...tempFilters, pageIndex: 1 }));
    setFilterVisible(false);
  };

  const clearFilters = () => {
    const defaultFy = fyOptions.length > 0 ? (fyOptions[0] as any).fy_id : null;
    setTempFilters({ fy_id: defaultFy });
    setPagination(prev => ({ ...prev, fy_id: defaultFy, pageIndex: 1 }));
    setFilterVisible(false);
  };

  const isFilterActive = !!(pagination.fy_id);

  const loadData = useCallback(async () => {
    if (!pagination.fy_id) return;
    dispatch(setGlobalLoading(true));
    await dispatch(getPriceHistoryReport({ ...pagination, report_type: activeTab }));
    dispatch(setGlobalLoading(false));
  }, [dispatch, pagination, activeTab]);

  useEffect(() => {
    dispatch(fetchFinancialYearDropdown());
  }, [dispatch]);

  useEffect(() => {
    if (fyOptions.length > 0 && !pagination.fy_id) {
      setPagination(prev => ({ ...prev, fy_id: fyOptions[0].fy_id }));
      setTempFilters({ fy_id: fyOptions[0].fy_id });
    }
  }, [fyOptions, pagination.fy_id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const columns = [
    { field: 'product_name', header: t.product, required: true, isTitle: true },
    { field: 'fy_name', header: c?.financial_year || 'Financial Year' },
    {
      field: 'price',
      header: t.unit_price,
      body: (item: any) => Utils.RupeesDisplay(item.price)
    },
    {
      field: 'date',
      header: t.date,
      body: (item: any) => Utils.DateFormate(item.date, Utils.DEFAULT_DATE_FORMATDDMMYYYY)
    },
  ];

  return (
    <PageContainer title={t.price_history}>
      <View style={styles.tabContainer}>
        <SegmentedControl
          options={[
            { label: t.po_price, value: 'PO' },
            { label: t.so_price, value: 'SO' },
          ]}
          value={activeTab}
          onSelect={(val) => {
            setActiveTab(val);
            setPagination(prev => ({ ...prev, pageIndex: 1, searchValue: '' }));
          }}
        />
      </View>
      <CommonDataTable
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
        onFilterPress={() => {
          setTempFilters({ fy_id: pagination.fy_id });
          setFilterVisible(true);
        }}
        filterActive={isFilterActive}
        onClearFilter={clearFilters}
        refreshing={isLoading}
        onRefresh={loadData}
        downloadExcel={true}
        onDownloadExcel={() => exportToExcel(data, columns, `Price_History_${activeTab}`)}
        showStoreFilter={false}
      />

      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={c?.filter || 'Filters'}
        onSubmit={applyFilters}
        onCancel={clearFilters}
      >
        <ScrollView style={{ paddingBottom: 20 }}>
          <View style={{ padding: 10 }}>
            <CustomDropdown
              label={c?.financial_year || 'Financial Year'}
              placeholder={c?.select_fy || 'Select FY'}
              options={fyOptions.map((fy: any) => ({ label: fy.fy_name, value: fy.fy_id }))}
              value={tempFilters.fy_id}
              onSelect={(val) => setTempFilters({ fy_id: val as number | null })}
              searchable
            />
          </View>
        </ScrollView>
      </BottomModal>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  tabContainer: {
    padding: 10,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
});

export default PriceHistoryReportScreen;
