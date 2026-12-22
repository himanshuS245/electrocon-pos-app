import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import { getCustomerReport, customerReportData, customerReportLoading, customerReportRecords, } from './reportSlice';
import reportService from './reportService';
import Toast from 'react-native-toast-message';
import CommonDataTable from '@components/CommonDataTable';
import { Utils } from '@constants/utils';
import PageContainer from '@components/PageContainer';
import { exportToExcel } from '@constants/exportUtils';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import { getAllCompany, companies } from '@screens/company/companySlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@screens/financial_year/financialYearSlice';
import { getCommissionPersonCompanyBreakdownAPI } from '@screens/commission_person/commissionPersonService';
import { router, useFocusEffect } from 'expo-router';
import { useFormik } from 'formik';
import CustomDropdown from '@components/CustomDropdown';
import { View, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import { theme } from '@theme';
import ROUTES from '@/src/constants/route-constants';

const CustomerReportScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('reports')) || {};
  const c = useSelector(currentScreenLangData('common')) || {};
  const data = useSelector(customerReportData);
  const isLoading = useSelector(customerReportLoading);
  const totalRecords = useSelector(customerReportRecords);
  const companyList = useSelector(companies);
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];

  const [companyModalVisible, setCompanyModalVisible] = useState(false);
  const [companyBreakdownLoading, setCompanyBreakdownLoading] = useState(false);
  const [companyBreakdownList, setCompanyBreakdownList] = useState<any[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<any>(null);
  const [selectedAgent, setSelectedAgent] = useState<any>(null);

  const companyOptions = React.useMemo(
    () => (companyList || []).map(comp => ({ label: comp.company_name, value: comp.company_id })),
    [companyList]
  );

  const [pagination, setPagination] = useState({
    ...DEFAULT_PAGINATION,
    pageSize: 25,
    sortColumn: 'customer_name',
    orderBy: 'asc',
    company_id: null as number | null,
    store_id: null as number | null,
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
    { field: 'customer_name', header: t.customer_name || 'Customer Name', required: true, isTitle: true },
    { field: 'phone_no', header: t.customer_number || 'Phone No', required: true, isSubtitle: true },
    { field: 'city', header: t.city || 'City' },
    { field: 'so_count', header: t.so_count || 'SO Count' },
    {
      field: 'total_payable',
      header: 'Sales (Total Payable)',
      body: (item: any) => Utils.RupeesDisplay(item.total_payable || 0)
    },
    {
      field: 'total_paid',
      header: 'Sales Received',
      body: (item: any) => Utils.RupeesDisplay(item.total_paid || 0)
    },
    {
      field: 'total_balance',
      header: 'Customer Outstanding',
      body: (item: any) => {
        const bal = Number(item.total_payable || 0) - Number(item.total_paid || 0);
        return Utils.RupeesDisplay(bal || 0);
      }
    },
    {
      field: 'total_commission_earned',
      header: 'Commission Earned',
      body: (item: any) => Utils.RupeesDisplay(item.total_commission_earned || 0)
    },
    {
      field: 'total_commission_paid',
      header: 'Commission Paid',
      body: (item: any) => Utils.RupeesDisplay(item.total_commission_paid || 0)
    },
    {
      field: 'commission_outstanding',
      header: 'Commission Outstanding',
      body: (item: any) => {
        const commBal = Number(item.commission_outstanding || 0);
        return (
          <Text style={{ fontWeight: '700', color: commBal > 0 ? theme.colors.error : theme.colors.success }}>
            {Utils.RupeesDisplay(commBal || 0)}
          </Text>
        );
      }
    },
    {
      field: 'total_advance',
      header: t.total_advance || 'Total Advance',
      body: (item: any) => Utils.RupeesDisplay(item.total_advance || 0)
    },
  ];

  const loadData = useCallback(async () => {
    if (!pagination.fy_id) return;
    dispatch(setGlobalLoading(true));
    await dispatch(getCustomerReport(pagination));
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

  const handlePayNow = async (item: any) => {
    if (!item?.customer_id || !item?.commission_outstanding || Number(item.commission_outstanding) <= 0) return;

    setSelectedAgent(item);
    setCompanyBreakdownLoading(true);
    setCompanyModalVisible(true);
    setCompanyBreakdownList([]);
    setSelectedCompanyId(null);

    try {
      const res = await getCommissionPersonCompanyBreakdownAPI({
        commission_person_id: item.customer_id
      });
      if (res?.success && Array.isArray(res?.data)) {
        const validCompanies = res.data.filter((co: any) => Number(co.pending_payable) > 0 || Number(co.total_earned) > 0);
        const listToUse = validCompanies.length > 0 ? validCompanies : res.data;
        setCompanyBreakdownList(listToUse);

        const reportFilteredCid = pagination.company_id;
        const matchCompany = listToUse.find((co: any) => co.company_id == reportFilteredCid && Number(co.pending_payable) > 0);
        if (matchCompany) {
          setSelectedCompanyId(matchCompany.company_id);
        } else if (listToUse.length > 0) {
          const firstWithPending = listToUse.find((co: any) => Number(co.pending_payable) > 0) || listToUse[0];
          setSelectedCompanyId(firstWithPending.company_id);
        }
      }
    } catch (err) {
      console.error('Failed to fetch company breakdown', err);
    } finally {
      setCompanyBreakdownLoading(false);
    }
  };

  const handleConfirmCompanyPay = () => {
    if (!selectedCompanyId || !selectedAgent) return;

    const selectedCo = companyBreakdownList.find((co: any) => co.company_id == selectedCompanyId);
    const payAmount = selectedCo?.pending_payable && Number(selectedCo.pending_payable) > 0
      ? Number(selectedCo.pending_payable)
      : Number(selectedAgent.commission_outstanding);

    const narration = `Commission Payment for ${selectedAgent.customer_name || ''}`;

    setCompanyModalVisible(false);

    router.push({
      pathname: ROUTES.MAIN.JOURNALS_FORM,
      params: {
        id: '0',
        prefill: '1',
        voucher_type: 'Commission Payment',
        party_type: 'commission_person',
        party_id: String(selectedAgent.customer_id),
        party_name: selectedAgent.customer_name || '',
        debit_amount: String(payAmount),
        narration: narration,
        company_id: String(selectedCompanyId),
      }
    } as any);
  };

  const handleAction = (key: string, item: any) => {
    if (key === 'view') {
      router.push({
        pathname: ROUTES.MAIN.CUSTOMER_DETAIL_REPORT as any,
        params: { id: item.customer_id, name: item.customer_name }
      });
    } else if (key === 'pay_now') {
      handlePayNow(item);
    }
  };

  const handleDownloadExcel = useCallback(async () => {
    if (!pagination.fy_id) {
      Toast.show({ type: 'error', text1: c.error || 'Error', text2: c.select_fy || 'Please select a Financial Year' });
      return;
    }
    dispatch(setGlobalLoading(true));
    try {
      const res = await reportService.getCustomerReport({
        ...pagination,
        is_export: true,
      });
      const allRows = Array.isArray(res?.data?.data)
        ? res.data.data
        : Array.isArray(res?.data)
          ? res.data
          : [];
      await exportToExcel(allRows, columns, 'Customer_Report');
    } catch (error: any) {
      Toast.show({
        type: 'error',
        text1: 'Export Error',
        text2: error?.message || 'Failed to export Customer Report',
      });
    } finally {
      dispatch(setGlobalLoading(false));
    }
  }, [dispatch, pagination, columns, c]);

  const fyOptionsFormatted = React.useMemo(
    () => fyOptions.map((fy: any) => ({ label: fy.fy_name, value: fy.fy_id })),
    [fyOptions]
  );

  return (
    <PageContainer title={t.customer_report || 'Customer Report'}>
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
        onPageChange={(page) => setPagination(prev => ({ ...prev, pageIndex: page }))}
        onSearchChange={(val) => setPagination(prev => ({ ...prev, searchValue: val, pageIndex: 1 }))}
        searchValue={pagination.searchValue}
        showFilter={true}
        onFilterPress={() => setFilterVisible(true)}
        filterActive={isFilterActive}
        onClearFilter={clearFilters}
        cardActions={[
          { label: c.view || 'View', icon: 'eye-outline', key: 'view' },
          {
            label: 'Pay Commission',
            icon: 'cash-fast',
            key: 'pay_now',
            visible: (item: any) => Number(item?.commission_outstanding) > 0
          }
        ]}
        onActionPress={handleAction}
        refreshing={isLoading}
        onRefresh={loadData}
        downloadExcel={true}
        onDownloadExcel={handleDownloadExcel}
        showStoreFilter={true}
        selectedStoreId={pagination.store_id}
        onStoreChange={(val) => setPagination(prev => ({ ...prev, store_id: val ? Number(val) : null, pageIndex: 1 }))}
      />

      {/* Company Selection Modal for Pay Commission */}
      <BottomModal
        visible={companyModalVisible}
        onHide={() => setCompanyModalVisible(false)}
        title={`Select Company to Pay ${selectedAgent?.customer_name || 'Commission Agent'}`}
        onSubmit={handleConfirmCompanyPay}
        onCancel={() => setCompanyModalVisible(false)}
        submitLabel="Proceed to JV"
        cancelLabel="Cancel"
        submitDisabled={!selectedCompanyId || companyBreakdownLoading}
      >
        {companyBreakdownLoading ? (
          <View style={{ padding: 20, alignItems: 'center' }}>
            <Text style={{ color: theme.colors.onSurfaceVariant }}>Loading company breakdown...</Text>
          </View>
        ) : companyBreakdownList.length === 0 ? (
          <View style={{ padding: 20, alignItems: 'center' }}>
            <Text style={{ color: theme.colors.onSurfaceVariant }}>No company breakdown data found.</Text>
          </View>
        ) : (
          <View style={{ gap: 10, paddingVertical: 10 }}>
            <Text style={{ fontSize: 13, color: theme.colors.onSurfaceVariant, marginBottom: 5 }}>
              Select the company to issue the commission payment voucher for:
            </Text>
            {companyBreakdownList.map((company: any) => {
              const isDisabled = !company.pending_payable || Number(company.pending_payable) <= 0;
              const isSelected = !isDisabled && selectedCompanyId == company.company_id;
              return (
                <TouchableOpacity
                  key={company.company_id}
                  disabled={isDisabled}
                  onPress={() => !isDisabled && setSelectedCompanyId(company.company_id)}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    borderWidth: isSelected ? 2 : 1,
                    borderColor: isDisabled
                      ? theme.colors.outline
                      : isSelected ? theme.colors.primary : theme.colors.outline,
                    backgroundColor: isDisabled
                      ? '#F3F4F6'
                      : isSelected ? 'rgba(27, 160, 155, 0.08)' : '#FFFFFF',
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    opacity: isDisabled ? 0.5 : 1,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: isDisabled ? theme.colors.onSurfaceVariant : theme.colors.onSurface }}>
                      {company.company_name}
                    </Text>
                    {company.gstin ? (
                      <Text style={{ fontSize: 12, color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                        GSTIN: {company.gstin}
                      </Text>
                    ) : null}
                    {isDisabled && (
                      <Text style={{ fontSize: 11, color: theme.colors.onSurfaceVariant, marginTop: 2 }}>
                        No pending amount
                      </Text>
                    )}
                  </View>
                  <View style={{ alignItems: 'flex-end', marginLeft: 10 }}>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: isDisabled ? theme.colors.onSurfaceVariant : theme.colors.primary }}>
                      {Utils.RupeesDisplay(company.pending_payable || 0)}
                    </Text>
                    <Text style={{ fontSize: 11, color: theme.colors.onSurfaceVariant }}>Pending Payable</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </BottomModal>

      {/* Filter Modal */}
      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={c.filter || 'Filter'}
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
              label={t.company || 'Company'}
              options={companyOptions}
              optionLabel="label"
              optionValue="value"
              value={filterFormik.values.company_id}
              onChange={(val) => filterFormik.setFieldValue('company_id', val)}
              placeholder={t.select_company || 'Select Company'}
              searchable={true}
              showClear
            />
          </View>
        </ScrollView>
      </BottomModal>
    </PageContainer>
  );
};

export default CustomerReportScreen;

