import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppText as Text } from '@components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import CommonCustomerSearch from '@components/CommonCustomerSearch';
import { PartyOutstandingSummaryUI } from '@components/Partysummary/PartyOutstandingSummaryUI';
import { AppDispatch, currentScreenLangData } from '@store';
import { theme } from '@theme';
import { Utils } from '@/src/services';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
import { CommonStyles } from '@/src/styles/common-styles';
import { getDefaultCompany, user_company } from '@screens/user/userSlice';
import { fetchCustomers, selectCustomers } from '@screens/customer/customerSlice';
import {
  getCustomerOutstandingList,
  coData,
  coLoading,
} from './accountReportSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@screens/financial_year/financialYearSlice';
import { GetPendingCustomerAmount, GetCustomerPaymentHistory } from '../coa/coaSlice';
import { exportToExcel } from '@/src/constants/exportUtils';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const today = new Date();
const firstDay = Utils.DateFormate(new Date(today.getFullYear(), today.getMonth(), 1), 'YYYY-MM-DD');
const lastDay = Utils.DateFormate(new Date(today.getFullYear(), today.getMonth() + 1, 0), 'YYYY-MM-DD');

const INITIAL_FILTER = {
  pageSize: 0, // No pagination
  sortColumn: 'last_sale_date',
  orderBy: 'desc',
  searchValue: '',
  company_id: null as null | number,
  customer_id: null as null | number,
  fy_id: null as null | number,
  start_date: firstDay,
  end_date: lastDay,
};

export default function CustomerOutstandingReportScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const insets = useSafeAreaInsets();
  const t = useSelector(currentScreenLangData('account_reports'));
  const l = useSelector(currentScreenLangData('layout'));
  const c = useSelector(currentScreenLangData('common'));
  const t_cust = useSelector(currentScreenLangData('customer_outstanding_report'));

  const companies = useSelector(user_company) || [];
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];
  const reportData = useSelector(coData) || [];
  const customers = useSelector(selectCustomers) || [];
  const isLoading = useSelector(coLoading);

  const [searchValue, setSearchValue] = useState('');
  const [filterVisible, setFilterVisible] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [filter, setFilter] = useState({ ...INITIAL_FILTER });
  const [modalFilter, setModalFilter] = useState({ ...INITIAL_FILTER });
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);

  const [partyAmountData, setPartyAmountData] = useState<any>(null);
  const [partyPaymentHistory, setPartyPaymentHistory] = useState<any[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ─── Sync modal filter when opening ──────────────────────────────────────────
  useEffect(() => {
    if (filterVisible) {
      setModalFilter({ ...filter });
    }
  }, [filterVisible, filter]);

  // ─── Fetch Customers ───────────────────────────────────────────────────────────
  useEffect(() => {
    dispatch(fetchCustomers());
    dispatch(getDefaultCompany());
  }, [dispatch]);

  // ─── Fetch financial years on mount ──────────────────────────────────────────
  useEffect(() => {
    dispatch(fetchFinancialYearDropdown());
  }, [dispatch]);

  // ─── Auto-select first financial year ─────────────────────────────────────────
  useEffect(() => {
    if (fyOptions.length > 0 && !filter.fy_id) {
      setFilter(prev => ({ ...prev, fy_id: fyOptions[0].fy_id }));
    }
  }, [fyOptions, filter.fy_id]);

  useEffect(() => {
    if (fyOptions.length > 0 && !modalFilter.fy_id) {
      setModalFilter(prev => ({ ...prev, fy_id: fyOptions[0].fy_id }));
    }
  }, [fyOptions, modalFilter.fy_id]);

  // ─── Fetch report ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!filter.fy_id) return;
    dispatch(getCustomerOutstandingList(filter));
  }, [filter]);

  // ─── Summary totals ───────────────────────────────────────────────────────────
  const totals = useMemo(() => {
    const rows = reportData || [];
    const totalSales = rows.reduce((acc: number, r: any) => acc + Number(r.total_sales || 0), 0);
    const totalPaid = rows.reduce((acc: number, r: any) => acc + Number(r.total_paid || 0), 0);
    const totalOutstanding = rows.reduce((acc: number, r: any) => acc + Number(r.total_outstanding || 0), 0);
    return { totalSales, totalPaid, totalOutstanding };
  }, [reportData]);

  // ─── Columns ─────────────────────────────────────────────────────────────────
  const columns: GridField[] = [
    { field: 'customer_name', header: t?.customer_name || 'Customer Name', isTitle: true, required: true },
    { field: 'phone_no', header: t?.phone_no || 'Phone No' },
    { field: 'city', header: t?.city || 'City' },
    { field: 'state', header: t?.state || 'State' },
    { field: 'fy_name', header: c?.financial_year || 'Financial Year' },
    {
      field: 'total_sales',
      header: t?.total_sales || 'Total Sales',
      body: (item: any) => Utils.RupeesDisplay(item.total_sales || 0),
    },
    {
      field: 'total_paid',
      header: t?.total_paid || 'Total Paid',
      body: (item: any) => Utils.RupeesDisplay(item.total_paid || 0),
    },
    {
      field: 'total_outstanding',
      header: t?.total_outstanding || 'Outstanding',
      body: (item: any) => Utils.RupeesDisplay(item.total_outstanding || 0),
    },
  ];

  // ─── Search handler ────────────────────────────────────────────────────────────
  const handleSearchChange = (text: string) => {
    setSearchValue(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setFilter((prev) => ({ ...prev, searchValue: text }));
    }, 500);
  };

  // ─── Handle View Detail ────────────────────────────────────────────────────────
  const handleViewDetail = async (rowData: any) => {
    if (!rowData?.customer_id) return;
    setDetailLoading(true);
    setDetailVisible(true);

    try {
      const res = await dispatch(GetPendingCustomerAmount({
        id: rowData.customer_id,
        company_id: filter.company_id
      }));

      const response = await dispatch(GetCustomerPaymentHistory({
        id: rowData.customer_id,
        company_id: filter.company_id
      }));

      if (res.payload && response.payload) {
        const normalized = (res.payload as any)?.data ?? res.payload;
        const normalizedHistory = (response.payload as any)?.data ?? response.payload;
        setPartyAmountData(normalized);
        setPartyPaymentHistory(normalizedHistory);
      }
    } catch (error) {
      console.error("Failed to fetch customer details", error);
    } finally {
      setDetailLoading(false);
    }
  };

  // ─── Excel export ──────────────────────────────────────────────────────────────
  const handleDownloadExcel = () => {
    const data = [...reportData];

    // Append summary row
    data.push({
      customer_name: t?.total || 'Total',
      total_sales: totals.totalSales,
      total_paid: totals.totalPaid,
      total_outstanding: totals.totalOutstanding,
    } as any);

    exportToExcel(data, columns, 'Customer_Outstanding_Report');
  };

  // ─── Refresh ────────────────────────────────────────────────────────────────────
  const handleRefresh = () => {
    setSearchValue('');
    setSelectedCustomer(null);
    const firstFy = fyOptions.length > 0 ? fyOptions[0].fy_id : null;
    setFilter({ ...INITIAL_FILTER, fy_id: firstFy });
  };

  const isFilterActive = !!(filter.company_id || filter.customer_id || filter.fy_id);

  // ─── Summary footer ────────────────────────────────────────────────────────────
  const SummaryFooter = () => (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{t?.total || 'Total'}</Text>
      <View style={styles.summaryValues}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryKey}>{t?.total_sales || 'Sales'}</Text>
          <Text style={styles.summaryValue}>{Utils.RupeesDisplay(totals.totalSales)}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryKey}>{t?.total_paid || 'Paid'}</Text>
          <Text style={styles.summaryValue}>{Utils.RupeesDisplay(totals.totalPaid)}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryKey}>{t?.total_outstanding || 'O/S'}</Text>
          <Text style={[styles.summaryValue, { color: theme.colors.error }]}>
            {Utils.RupeesDisplay(totals.totalOutstanding)}
          </Text>
        </View>
      </View>
    </View>
  );

  // ─── Render ────────────────────────────────────────────────────────────────────
  return (
    <View style={[CommonStyles.screenContainer, { paddingBottom: insets.bottom }]}>
      <PageContainer title={l?.customer_outstanding_report || 'Customer Outstanding'}>
        <CommonDataTable
          gridName="CustomerOutstandingReport"
          data={reportData}
          totalRecords={reportData.length}
          loading={isLoading}
          refreshing={isLoading}
          onRefresh={handleRefresh}
          gridColumns={columns}
          keyExtractor={(item: any, index: number) => String(item.customer_id ?? index)}
          searchValue={searchValue}
          onSearchChange={handleSearchChange}
          searchPlaceholder={t_cust?.search_in_customer_outstanding_report || 'Search Customer City or State'}
          showNewButton={false}
          showFilter
          filterActive={isFilterActive}
          onFilterPress={() => setFilterVisible(true)}
          onClearFilter={() => {
            setFilter((prev) => ({ ...prev, company_id: null, customer_id: null, fy_id: null, start_date: firstDay, end_date: lastDay }));
            setSelectedCustomer(null);
          }}
          showDateRange={true}
          startDate={filter.start_date}
          endDate={filter.end_date}
          onDateRangeApply={(start, end) => setFilter(prev => ({ ...prev, start_date: start, end_date: end }))}
          onDateRangeReset={() => setFilter(prev => ({ ...prev, start_date: null, end_date: null }))}
          fyId={filter.fy_id}
          downloadExcel={hasPermission(permissionModule.CUSTOMER_OUTSTANDING_REPORT, permissionActions.EXPORT)}
          onDownloadExcel={handleDownloadExcel}
          // ListFooterComponent={reportData?.length > 0 ? <SummaryFooter /> : null}
          pagination={undefined}
          cardActions={[
            {
              label: t?.view || 'View',
              icon: 'eye-outline',
              key: 'view',
              color: theme.colors.primary,
            }
          ]}
          onActionPress={(key, item) => {
            if (key === 'view') {
              handleViewDetail(item);
            }
          }}
        />
      </PageContainer>
      {reportData?.length > 0 && <SummaryFooter />}

      {/* ─── Filter Modal ─────────────────────────────────────────────── */}
      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={c?.filters || 'Filters'}
        showFooter={false}
      >
        <CustomDropdown
          label={c?.select_company || 'Select Company'}
          options={companies}
          value={modalFilter.company_id}
          onSelect={(val: any) =>
            setModalFilter((prev) => ({ ...prev, company_id: val ?? null }))
          }
          optionLabel="company_name"
          optionValue="company_id"
          searchable
        />

        <View style={{ marginTop: 16 }}>
          <CommonCustomerSearch
            mode="dropdown"
            label={t?.select_customer || 'Select Customer'}
            placeholder={t?.select_customer || 'Select Customer'}
            value={selectedCustomer}
            onSelect={(val: any) => {
              setSelectedCustomer(val);
              setModalFilter((prev) => ({ ...prev, customer_id: val?.customer_id ?? null }));
            }}
            template="nameWithPhone"
            list={customers}
          />
        </View>

        <View style={{ marginTop: 16 }}>
          <CustomDropdown
            label={c?.financial_year || 'Financial Year'}
            placeholder={c?.select_financial_year || 'Select Financial Year'}
            options={fyOptions}
            value={modalFilter.fy_id}
            onSelect={(val: any) =>
              setModalFilter((prev) => ({ ...prev, fy_id: val ?? null }))
            }
            optionLabel="fy_name"
            optionValue="fy_id"
            searchable
          />
        </View>

        <View style={styles.modalFooter}>
          <TouchableOpacity
            style={[styles.modalBtn, styles.modalBtnCancel]}
            onPress={() => {
              setModalFilter({ ...INITIAL_FILTER });
              setFilter({ ...INITIAL_FILTER });
              setSelectedCustomer(null);
              setFilterVisible(false);
            }}
          >
            <Text style={styles.modalBtnCancelText}>{c?.reset || 'Reset'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modalBtn, styles.modalBtnSubmit]}
            onPress={() => {
              setFilter(modalFilter);
              setFilterVisible(false);
            }}
          >
            <Text style={styles.modalBtnSubmitText}>{c?.apply || 'Apply'}</Text>
          </TouchableOpacity>
        </View>
      </BottomModal>

      {/* ─── Detail Modal ─────────────────────────────────────────────── */}
      <BottomModal
        visible={detailVisible}
        onHide={() => setDetailVisible(false)}
        title={t_cust?.sidebar_title || 'Customer Outstanding Summary'}
        showFooter={false}
      >
        {detailLoading ? (
          <View style={{ padding: 20, alignItems: 'center' }}>
            <Text>Loading details...</Text>
          </View>
        ) : (
          <PartyOutstandingSummaryUI
            type="SO"
            data={partyAmountData}
            paymentHistory={partyPaymentHistory}
            label={t?.summary || 'Summary'}
          />
        )}
      </BottomModal>
    </View>
  );
}

const styles = StyleSheet.create({
  summaryRow: {
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 4,
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
  },
  summaryValues: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summaryKey: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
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
