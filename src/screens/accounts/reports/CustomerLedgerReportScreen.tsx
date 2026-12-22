import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppText as Text } from '@components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import CommonCustomerSearch from '@components/CommonCustomerSearch';
import { AppDispatch, currentScreenLangData, fetchCustomers, selectCustomers } from '@store';
import { theme } from '@theme';
import { Utils } from '@/src/services';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
import { CommonStyles } from '@/src/styles/common-styles';
import { getDefaultCompany, user_company } from '@screens/user/userSlice';
import {
  getCustomerLedgerList,
  clData,
  clLoading,
} from './accountReportSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@screens/financial_year/financialYearSlice';
import { exportToExcel } from '@/src/constants/exportUtils';

const today = new Date();
const firstDay = Utils.DateFormate(new Date(today.getFullYear(), today.getMonth(), 1), 'YYYY-MM-DD');
const lastDay = Utils.DateFormate(new Date(today.getFullYear(), today.getMonth() + 1, 0), 'YYYY-MM-DD');

const INITIAL_FILTER = {
  pageSize: 0, // No pagination
  sortColumn: 'created_on',
  orderBy: 'desc',
  searchValue: '',
  company_id: null as null | number,
  customer_id: null as null | number,
  fy_id: null as null | number,
  start_date: firstDay,
  end_date: lastDay,
};

export default function CustomerLedgerReportScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const insets = useSafeAreaInsets();
  const t = useSelector(currentScreenLangData('account_reports'));
  const l = useSelector(currentScreenLangData('layout'));
  const c = useSelector(currentScreenLangData('common'));

  const companies = useSelector(user_company) || [];
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];
  const customers = useSelector(selectCustomers) || [];
  const reportData = useSelector(clData) || [];
  const isLoading = useSelector(clLoading);

  const [searchValue, setSearchValue] = useState('');
  const [filterVisible, setFilterVisible] = useState(false);
  const [filter, setFilter] = useState({ ...INITIAL_FILTER });
  const [modalFilter, setModalFilter] = useState({ ...INITIAL_FILTER });
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ─── Fetch report ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!filter.fy_id) return;
    dispatch(getCustomerLedgerList(filter));
  }, [filter]);

  // ─── Fetch Customers ───────────────────────────────────────────────────────────────────
  useEffect(() => {
    dispatch(fetchCustomers());
    dispatch(getDefaultCompany());
  }, [dispatch]);

  // Sync modal filter when opening
  useEffect(() => {
    if (filterVisible) {
      setModalFilter({ ...filter });
    }
  }, [filterVisible, filter]);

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

  // ─── Summary totals ───────────────────────────────────────────────────────────
  const totals = useMemo(() => {
    const rows = reportData || [];
    const debitTotal = rows.reduce((acc: number, r: any) => acc + Number(r.debit || 0), 0);
    const creditTotal = rows.reduce((acc: number, r: any) => acc + Number(r.credit || 0), 0);
    return { debitTotal, creditTotal };
  }, [reportData]);

  // ─── Columns ─────────────────────────────────────────────────────────────────
  const columns: GridField[] = [
    { field: 'customer_name', header: t?.customer_name || 'Customer', isTitle: true, required: true },
    { field: 'account_name', header: t?.account_name || 'Account', required: true },
    { field: 'fy_name', header: c?.financial_year || 'Financial Year' },
    {
      field: 'txn_date',
      header: t?.txn_date || 'Txn Date',
      body: (item: any) => Utils.DateFormate(item.txn_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY),
    },
    { field: 'ref_no', header: t?.ref_no || 'Ref No' },
    { field: 'ref_type', header: t?.ref_type || 'Ref Type' },
    { field: 'remarks', header: t?.remarks || 'Remarks' },
    {
      field: 'debit',
      header: t?.debit || 'Debit',
      body: (item: any) => Utils.RupeesDisplay(item.debit || 0),
    },
    {
      field: 'credit',
      header: t?.credit || 'Credit',
      body: (item: any) => Utils.RupeesDisplay(item.credit || 0),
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

  // ─── Excel export ──────────────────────────────────────────────────────────────
  const handleDownloadExcel = () => {
    const data = (reportData || []).map((item: any) => ({
      ...item,
      txn_date: Utils.DateFormate(item.txn_date, 'YYYY/MM/DD'),
    }));

    // Append summary row
    data.push({
      customer_name: t?.total || 'Total',
      debit: totals.debitTotal,
      credit: totals.creditTotal,
    } as any);

    exportToExcel(data, columns, 'Customer_Ledger_Report');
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
          <Text style={styles.summaryKey}>{t?.debit || 'Dr'}</Text>
          <Text style={styles.summaryValue}>{Utils.RupeesDisplay(totals.debitTotal)}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryKey}>{t?.credit || 'Cr'}</Text>
          <Text style={styles.summaryValue}>{Utils.RupeesDisplay(totals.creditTotal)}</Text>
        </View>
      </View>
    </View>
  );

  // ─── Render ────────────────────────────────────────────────────────────────────
  return (
    <View style={[CommonStyles.screenContainer, { paddingBottom: insets.bottom }]}>
      <PageContainer title={l?.customer_ledger_report || 'Customer Ledger'}>
        <CommonDataTable
          gridName="CustomerLedgerReport"
          data={reportData}
          totalRecords={0}
          loading={isLoading}
          refreshing={isLoading}
          onRefresh={handleRefresh}
          gridColumns={columns}
          keyExtractor={(item: any, index: number) => String(item.ledger_id ?? index)}
          searchValue={searchValue}
          onSearchChange={handleSearchChange}
          searchPlaceholder={c?.search || 'Search...'}
          showNewButton={false}
          showFilter
          filterActive={isFilterActive}
          onFilterPress={() => setFilterVisible(true)}
          onClearFilter={() => {
            setFilter((prev) => ({ ...prev, searchValue: "", company_id: null, customer_id: null, fy_id: null, start_date: firstDay, end_date: lastDay }));
            setModalFilter((prev) => ({ ...prev, searchValue: "", company_id: null, customer_id: null, fy_id: null, start_date: firstDay, end_date: lastDay }));
            setSearchValue("");
            setSelectedCustomer(null);
          }}
          showDateRange={true}
          startDate={filter.start_date}
          endDate={filter.end_date}
          onDateRangeApply={(start, end) => setFilter(prev => ({ ...prev, start_date: start, end_date: end }))}
          onDateRangeReset={() => setFilter(prev => ({ ...prev, start_date: null, end_date: null }))}
          fyId={filter.fy_id}
          downloadExcel={hasPermission(permissionModule.CUSTOMER_LEDGER, permissionActions.EXPORT)}
          onDownloadExcel={handleDownloadExcel}
          pagination={undefined}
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

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 24, gap: 12 }}>
          <TouchableOpacity
            style={{ flex: 1, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1', alignItems: 'center' }}
            onPress={() => {
              setModalFilter({ ...INITIAL_FILTER });
              setFilter({ ...INITIAL_FILTER });
              setSelectedCustomer(null);
              setFilterVisible(false);
            }}
          >
            <Text style={{ color: '#64748B', fontWeight: '600' }}>{c?.reset || 'Reset'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={{ flex: 1, padding: 12, borderRadius: 8, backgroundColor: theme.colors.primary, alignItems: 'center' }}
            onPress={() => {
              setFilter(modalFilter);
              setFilterVisible(false);
            }}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>{c?.apply || 'Apply'}</Text>
          </TouchableOpacity>
        </View>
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
});
