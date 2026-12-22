import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import {
  getItemWiseProfitReport,
  itemWiseProfitData,
  itemWiseProfitLoading,
} from './reportSlice';
import CommonDataTable from '@components/CommonDataTable';
import { Utils } from '@constants/utils';
import PageContainer from '@components/PageContainer';
import { GRID_NAMES } from '@constants/common-constants';
import CustomDropdown from '@components/CustomDropdown';
import BottomModal from '@components/BottomModal';
import CategoryProductVariant from '@components/CategoryProductVariant';
import { exportToExcel } from '@constants/exportUtils';
import { useFormik } from 'formik';
import { View } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@screens/financial_year/financialYearSlice';
import usePermission from '@/src/hooks/use-permission';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';

const ItemWiseProfitReportScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('reports'));
  const c = useSelector(currentScreenLangData('common'));
  const data = useSelector(itemWiseProfitData) || [];
  const isLoading = useSelector(itemWiseProfitLoading);
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];
  const { hasPermission } = usePermission();
  const canExport = hasPermission(permissionModule.ITEM_WISE_PROFIT_REPORT, permissionActions.EXPORT) ?? true;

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
    company_id: null as string | number | null,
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

  const isFilterActive = !!(pagination.category_id || pagination.product_id || pagination.variant_id);

  const loadData = useCallback(async () => {
    if (!pagination.fy_id) return;
    dispatch(setGlobalLoading(true));
    await dispatch(getItemWiseProfitReport(pagination));
    dispatch(setGlobalLoading(false));
  }, [dispatch, pagination]);

  useEffect(() => {
    dispatch(fetchFinancialYearDropdown());
    // Report is per company, same as web (default company of the logged-in user)
    Utils.getStoredUser().then((user: any) => {
      setPagination(prev => ({ ...prev, company_id: user?.default_company_id || null }));
    });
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
    setPagination(prev => {
      const next = { ...prev, start_date: firstDay, end_date: lastDay };
      if (prev.start_date === firstDay && prev.end_date === lastDay) {
        loadData();
      }
      return next;
    });
    filterFormik.setFieldValue('start_date', firstDay);
    filterFormik.setFieldValue('end_date', lastDay);
  }, [loadData]);

  const profitColor = (value: any) => ({ color: Number(value) < 0 ? theme.colors.error : theme.colors.success, fontWeight: '600' as const });

  const columns = [
    { field: 'product_variant_name', header: t.product_name || 'Product Name', required: true, isTitle: true },
    {
      field: 'sales_qty',
      header: t.sales_qty || 'Sales Qty',
      body: (item: any) => `${Utils.QUANTITY_DECIMAL(item.sales_qty)} ${item.uom_code || ''}`
    },
    {
      field: 'revenue',
      header: t.sales_value || 'Sales Value',
      body: (item: any) => Utils.RupeesDisplay(item.revenue || 0)
    },
    {
      field: 'cost',
      header: t.purchase_cost || 'Purchase Cost',
      body: (item: any) => Utils.RupeesDisplay(item.cost || 0)
    },
    {
      field: 'profit',
      header: t.profit_loss || 'Profit / Loss',
      isHeaderRight: true,
      body: (item: any) => <Text style={profitColor(item.profit)}>{Utils.RupeesDisplay(item.profit || 0)}</Text>
    },
    {
      field: 'margin',
      header: t.margin_percent || 'Margin %',
      body: (item: any) => <Text style={profitColor(item.margin)}>{`${item.margin || 0}%`}</Text>
    },
  ];

  return (
    <PageContainer title={t.item_wise_profit_report || 'Item Wise Profit Report'}>
      <CommonDataTable
        gridName={GRID_NAMES.ITEM_WISE_PROFIT_REPORT}
        data={data}
        totalRecords={data.length}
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
        downloadExcel={canExport}
        onDownloadExcel={() => exportToExcel(data, columns, 'ItemWise_Profit_Report')}
      />

      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={t.filter_itemwise_profit_report || 'Filter Item Wise Profit Report'}
        onSubmit={() => filterFormik.handleSubmit()}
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

export default ItemWiseProfitReportScreen;
