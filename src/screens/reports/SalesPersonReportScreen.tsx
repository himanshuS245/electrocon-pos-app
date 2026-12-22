import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import { getAllSalesPersonHistory, salesPersonReportData, salesPersonReportLoading, salesPersonReportRecords } from './reportSlice';
import CommonDataTable from '@components/CommonDataTable';
import { Utils } from '@constants/utils';
import PageContainer from '@components/PageContainer';
import { exportToExcel } from '@constants/exportUtils';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import { getAllCompany, companies } from '@screens/company/companySlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@screens/financial_year/financialYearSlice';
import { router, useFocusEffect } from 'expo-router';
import { useFormik } from 'formik';
import CustomDropdown from '@components/CustomDropdown';
import { View, ScrollView } from 'react-native';
import BottomModal from '@components/BottomModal';
import ROUTES from '@/src/constants/route-constants';

const SalesPersonReportScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('reports')) || {};
  const uLang = useSelector(currentScreenLangData('users')) || {};
  const c = useSelector(currentScreenLangData('common')) || {};
  const data = useSelector(salesPersonReportData) || [];
  const isLoading = useSelector(salesPersonReportLoading);
  const totalRecords = useSelector(salesPersonReportRecords) || 0;
  const companyList = useSelector(companies);
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];

  const companyOptions = React.useMemo(
    () => (companyList || []).map(comp => ({ label: comp.company_name, value: comp.company_id })),
    [companyList]
  );

  const [pagination, setPagination] = useState({
    ...DEFAULT_PAGINATION,
    pageSize: 25,
    sortColumn: 'sales_person_name',
    orderBy: 'asc',
    company_id: null as number | null,
    fy_id: null as number | null,
  });

  const [filterVisible, setFilterVisible] = useState(false);

  const filterFormik = useFormik({
    initialValues: {
      company_id: null as number | null,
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
      company_id: null,
    };
    filterFormik.setValues(cleared);
    setPagination(prev => ({ ...prev, ...cleared, fy_id: defaultFy, pageIndex: 1 }));
    setFilterVisible(false);
  };

  const isFilterActive = !!(pagination.company_id || pagination.fy_id);

  const loadFilterData = useCallback(async () => {
    dispatch(setGlobalLoading(true));
    try {
      await Promise.all([
        dispatch(getAllCompany()),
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

  const columns = [
    { field: 'sales_person_name', header: t.sales_person_name || 'Sales Person Name', required: true, isTitle: true },
    { field: 'phone_no', header: uLang.phone_no || t.phone_no || 'Phone Number', required: true, isSubtitle: true },
    { field: 'role_name', header: uLang.role || 'Role' },
    {
      field: 'total_payable',
      header: t.total_sales || t.total_payable || 'Total Sales',
      body: (item: any) => Utils.RupeesDisplay(item.total_payable || 0),
    },
    {
      field: 'total_paid',
      header: t.total_paid || 'Total Paid',
      body: (item: any) => Utils.RupeesDisplay(item.total_paid || 0),
    },
    {
      field: 'total_balance',
      header: t.total_outstanding || 'Total Outstanding',
      body: (item: any) => Utils.RupeesDisplay((Number(item.total_payable || 0) - Number(item.total_paid || 0)) || 0),
    },
  ];

  const loadData = useCallback(async () => {
    if (!pagination.fy_id) return;
    dispatch(setGlobalLoading(true));
    await dispatch(getAllSalesPersonHistory(pagination));
    dispatch(setGlobalLoading(false));
  }, [dispatch, pagination]);

  useEffect(() => {
    if (fyOptions.length > 0 && !pagination.fy_id) {
      const activeFy = fyOptions.find((f: any) => f.is_active === 1) || fyOptions[0];
      setPagination(prev => ({ ...prev, fy_id: activeFy?.fy_id }));
    }
  }, [fyOptions, pagination.fy_id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAction = (key: string, item: any) => {
    if (key === 'view') {
      router.push({
        pathname: (ROUTES.MAIN as any).SALESPERSON_REPORT_DETAILS || '/reports/salesperson-report/[id]',
        params: { id: String(item.sales_person_id), name: item.sales_person_name || 'Sales Person' }
      } as any);
    }
  };

  const fyOptionsFormatted = React.useMemo(
    () => fyOptions.map((fy: any) => ({ label: fy.fy_name, value: fy.fy_id })),
    [fyOptions]
  );

  return (
    <PageContainer title={t.salesperson_report || 'Sales Person Report'}>
      <CommonDataTable
        gridName={GRID_NAMES.CUSTOMER_REPORT}
        data={data}
        totalRecords={totalRecords}
        loading={isLoading}
        gridColumns={columns}
        pagination={{
          pageIndex: pagination.pageIndex,
          pageSize: pagination.pageSize,
        }}
        onPageChange={(page: number) => setPagination(prev => ({ ...prev, pageIndex: page }))}
        onSearchChange={(val: string) => setPagination(prev => ({ ...prev, searchValue: val, pageIndex: 1 }))}
        searchValue={pagination.searchValue}
        showFilter={true}
        onFilterPress={() => setFilterVisible(true)}
        filterActive={isFilterActive}
        onClearFilter={clearFilters}
        cardActions={[
          { label: c.view || 'View', icon: 'eye', key: 'view' }
        ]}
        onRowClick={(item: any) => handleAction('view', item)}
        onActionPress={handleAction}
        refreshing={isLoading}
        onRefresh={loadData}
        downloadExcel={true}
        onDownloadExcel={() => exportToExcel(data, columns, 'Sales_Person_Report')}
      />

      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={c.filter || 'Filters'}
        onSubmit={applyFilters}
        onCancel={clearFilters}
      >
        <ScrollView style={{ paddingBottom: 20 }}>
          <View style={{ padding: 10, gap: 12 }}>
            <CustomDropdown
              label={c?.financial_year || 'Financial Year'}
              placeholder={c?.select_fy || 'Select FY'}
              options={fyOptionsFormatted}
              value={pagination.fy_id}
              onSelect={(val) => setPagination(prev => ({ ...prev, fy_id: val as number | null, pageIndex: 1 }))}
              searchable
            />
            <CustomDropdown
              label={c.company || 'Company'}
              placeholder={c.select_company || 'Select Company'}
              options={companyOptions}
              value={filterFormik.values.company_id}
              onSelect={(val) => filterFormik.setFieldValue('company_id', val)}
              searchable
            />
          </View>
        </ScrollView>
      </BottomModal>
    </PageContainer>
  );
};

export default SalesPersonReportScreen;
