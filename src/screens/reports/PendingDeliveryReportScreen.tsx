import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData } from '@store';
import { getPendingDeliveryReport, pendingDeliveryData, pendingDeliveryLoading, pendingDeliveryRecords, clearProducts } from './reportSlice';
import CommonDataTable from '@components/CommonDataTable';
import { Utils } from '@constants/utils';
import PageContainer from '@components/PageContainer';
import { DEFAULT_PAGINATION } from '@constants/common-constants';
import CustomDropdown from '@components/CustomDropdown';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import BottomModal from '@components/BottomModal';
import { exportToExcel } from '@constants/exportUtils';
import { GetAllSaleOrder, selectSalesOrders } from '@screens/salesOrder/salesOrderSlice';
import { theme } from '@theme';
import { AppText as Text } from '@components/AppText';
import CategoryProductVariant from '@components/CategoryProductVariant';
import { getAllProductCat } from '@screens/product_category/product_category_slice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@screens/financial_year/financialYearSlice';

const PendingDeliveryReportScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('reports'));
  const l = useSelector(currentScreenLangData('layout'));
  const common = useSelector(currentScreenLangData('common'));
  const data = useSelector(pendingDeliveryData);
  const isLoading = useSelector(pendingDeliveryLoading);
  const totalRecords = useSelector(pendingDeliveryRecords);
  const allSOList = useSelector(selectSalesOrders) || [];
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];

  const soOptions = React.useMemo(
    () => allSOList.map((so: any) => ({
      label: so.so_number,
      value: so.so_number
    })),
    [allSOList]
  );

  const [pagination, setPagination] = useState({
    ...DEFAULT_PAGINATION,
    pageSize: 25,
    start_date: null as string | null,
    end_date: null as string | null,
    store_id: null as string | null,
    so_number: null as string | null,
    category_id: null as string | null,
    product_id: null as string | null,
    variant_id: null as string | null,
    fy_id: null as number | null,
  });

  const [filterVisible, setFilterVisible] = useState(false);
  const [tempFilters, setTempFilters] = useState({
    start_date: null as string | null,
    end_date: null as string | null,
    so_number: null as string | null,
    category_id: null as string | null,
    product_id: null as string | null,
    variant_id: null as string | null,
    fy_id: null as number | null,
  });

  const applyFilters = () => {
    setPagination(prev => ({ ...prev, ...tempFilters, pageIndex: 1 }));
    setFilterVisible(false);
  };

  const clearFilters = () => {
    const defaultFy = fyOptions.length > 0 ? (fyOptions[0] as any).fy_id : null;
    const cleared = {
      start_date: null,
      end_date: null,
      so_number: null,
      category_id: null,
      product_id: null,
      variant_id: null,
    };
    setTempFilters(prev => ({ ...prev, ...cleared, fy_id: defaultFy }));
    setPagination(prev => ({ ...prev, ...cleared, fy_id: defaultFy, pageIndex: 1 }));
    dispatch(clearProducts());
    setFilterVisible(false);
  };

  const isFilterActive = !!(
    pagination.searchValue ||
    pagination.start_date ||
    pagination.so_number ||
    pagination.category_id ||
    pagination.product_id ||
    pagination.variant_id ||
    pagination.fy_id
  );

  const loadData = useCallback(async () => {
    if (!pagination.fy_id) return;
    await dispatch(getPendingDeliveryReport(pagination));
  }, [dispatch, pagination]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    dispatch(getAllProductCat());
    dispatch(fetchFinancialYearDropdown());
  }, [dispatch]);

  useEffect(() => {
    if (fyOptions.length > 0 && !pagination.fy_id) {
      setPagination(prev => ({ ...prev, fy_id: fyOptions[0].fy_id }));
      setTempFilters(prev => ({ ...prev, fy_id: fyOptions[0].fy_id }));
    }
  }, [fyOptions, pagination.fy_id]);

  const columns = [
    { field: 'so_number', header: t.so_number, required: true, isTitle: true },
    { field: 'product_variant_name', header: t.product_name, required: true, isSubtitle: true },
    { field: 'store_name', header: t.store },
    { field: 'fy_name', header: common.financial_year || 'Financial Year' },
    {
      field: 'sales_qty',
      header: t.so_qty,
      body: (item: any) => `${Utils.QUANTITY_DECIMAL(item.sales_qty)} ${item.uom_code || ''}`
    },
    {
      field: 'delivered_qty',
      header: t.delivered_qty,
      body: (item: any) => `${Utils.QUANTITY_DECIMAL(item.delivered_qty)} ${item.uom_code || ''}`
    },
    {
      field: 'pending_dc_qty',
      header: t.pending_dc_qty,
      body: (item: any) => `${Utils.QUANTITY_DECIMAL(item.pending_dc_qty)} ${item.uom_code || ''}`
    },
    { field: 'customer_name', header: t.customer },
    {
      field: 'so_date',
      header: t.so_date,
      body: (item: any) => Utils.DateFormate(item.so_date, "DD-MM-YYYY")
    },
    { field: 'created_by_name', header: t.created_by },
    {
      field: 'created_on',
      header: common.created_at,
      body: (item: any) => Utils.DateFormate(item.created_on)
    },
  ];

  return (
    <PageContainer title={l.pending_delivery}>
      <CommonDataTable
        gridName="pending_delivery_report"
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
        defaultThisMonth={false}
        startDate={pagination.start_date}
        endDate={pagination.end_date}
        onDateRangeApply={(start, end) => setPagination(prev => ({ ...prev, start_date: start, end_date: end, pageIndex: 1 }))}
        onDateRangeReset={() => setPagination(prev => ({ ...prev, start_date: null, end_date: null, pageIndex: 1 }))}
        showFilter={true}
        onFilterPress={() => {
          dispatch(GetAllSaleOrder({}));
          setTempFilters({
            start_date: pagination.start_date,
            end_date: pagination.end_date,
            so_number: pagination.so_number,
            category_id: pagination.category_id,
            product_id: pagination.product_id,
            variant_id: pagination.variant_id,
            fy_id: pagination.fy_id,
          });
          setTimeout(() => {
            setFilterVisible(true);
          }, 300);
        }}
        filterActive={isFilterActive}
        onClearFilter={clearFilters}
        downloadExcel={true}
        onDownloadExcel={() => exportToExcel(data, columns, 'Pending_Delivery_Report')}
        refreshing={isLoading}
        onRefresh={loadData}
        showStoreFilter={true}
        selectedStoreId={pagination.store_id}
        onStoreChange={(val) => setPagination(prev => ({ ...prev, store_id: val, pageIndex: 1 }))}
      />

      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={common.filter}
        showFooter={false}
      >
        <CustomDropdown
          label={common?.financial_year || 'Financial Year'}
          options={fyOptions.map((fy: any) => ({ label: fy.fy_name, value: fy.fy_id }))}
          value={tempFilters.fy_id}
          onChange={(val) => setTempFilters(prev => ({ ...prev, fy_id: val }))}
          placeholder={common.select_fy || 'Select FY'}
          searchable
        />

        <View style={{ marginTop: 16 }}>
          <CustomDropdown
            label={t.so_number}
            options={soOptions || []}
            optionLabel="label"
            optionValue="value"
            value={tempFilters.so_number}
            onChange={(val) => setTempFilters(prev => ({ ...prev, so_number: val }))}
            placeholder={t.select_so || 'Select SO'}
            searchable
          />
        </View>

        <CategoryProductVariant
          visible={filterVisible}
          formik={{
            values: tempFilters,
            setFieldValue: (field: string, value: any) => {
              setTempFilters(prev => ({ ...prev, [field]: value }));
            }
          }}
          dispatch={dispatch}
        />

        <View style={styles.modalFooter}>
          <TouchableOpacity
            style={[styles.modalBtn, styles.modalBtnCancel]}
            onPress={clearFilters}
          >
            <Text style={styles.modalBtnCancelText}>{common?.reset || 'Reset'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modalBtn, styles.modalBtnSubmit]}
            onPress={applyFilters}
          >
            <Text style={styles.modalBtnSubmitText}>{common?.apply || 'Apply'}</Text>
          </TouchableOpacity>
        </View>
      </BottomModal>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  modalBtn: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBtnCancel: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  modalBtnSubmit: {
    backgroundColor: theme.colors.primary,
  },
  modalBtnCancelText: {
    color: '#1E293B',
    fontWeight: '600',
    fontSize: 15,
  },
  modalBtnSubmitText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
});

export default PendingDeliveryReportScreen;
