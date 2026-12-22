import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppText as Text } from '@components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import AccountNumberDisplay from '@components/AccountNumberDisplay';
import { AppDispatch, currentScreenLangData } from '@store';
import { theme } from '@theme';
import { Utils } from '@/src/services';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
import { CommonStyles } from '@/src/styles/common-styles';
import { user_company } from '@screens/user/userSlice';
import { getCapitalLedgerList, caplData, caplLoading } from './accountReportSlice';
import { fetchAllAccountsForCompany, accountsList } from '../coa/coaSlice';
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
  account_id: null as null | number,
  fy_id: null as null | number,
  start_date: firstDay,
  end_date: lastDay,
};

export default function CapitalLedgerReportScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const insets = useSafeAreaInsets();
  const t = useSelector(currentScreenLangData('account_reports'));
  const l = useSelector(currentScreenLangData('layout'));
  const c = useSelector(currentScreenLangData('common'));

  const companies = useSelector(user_company) || [];
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];
  const reportData = useSelector(caplData) || [];
  const isLoading = useSelector(caplLoading);
  const accounts = useSelector(accountsList) || [];

  const [searchValue, setSearchValue] = useState('');
  const [filterVisible, setFilterVisible] = useState(false);
  const [filter, setFilter] = useState({ ...INITIAL_FILTER });
  const [modalFilter, setModalFilter] = useState({ ...INITIAL_FILTER });
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ─── Fetch report ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!filter.fy_id) return;
    dispatch(getCapitalLedgerList(filter));
  }, [filter]);

  // ─── Fetch accounts when company changes ───────────────────────────────────────
  useEffect(() => {
    if (filter.company_id) {
      dispatch(fetchAllAccountsForCompany({ company_id: filter.company_id, status: 2 }));
    }
  }, [filter.company_id]);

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
      setFilter(prev => ({ ...prev, fy_id: prev.fy_id || fyOptions[0].fy_id }));
    }
  }, [fyOptions, filter.fy_id]);

  useEffect(() => {
    if (fyOptions.length > 0 && !modalFilter.fy_id) {
      setModalFilter(prev => ({ ...prev, fy_id: prev.fy_id || fyOptions[0].fy_id }));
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
    {
      field: 'account_name',
      header: t?.account_name || 'Account Name',
      isTitle: true,
      required: true,
      body: (item: any) => <AccountNumberDisplay name={item.account_name} number={item.account_number} />,
    },
    { field: 'fy_name', header: c?.financial_year || 'Financial Year' },
    {
      field: 'posting_date',
      header: t?.posting_date || 'Posting Date',
      body: (item: any) => Utils.DateFormate(item.posting_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY),
    },
    { field: 'voucher_no', header: t?.voucher_no || 'Voucher No', required: true },
    { field: 'voucher_type', header: t?.voucher_type || 'Voucher Type' },
    { field: 'narration', header: t?.narration || 'Narration' },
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
      posting_date: Utils.DateFormate(item.posting_date, 'YYYY/MM/DD'),
    }));

    // Append summary row
    data.push({
      account_name: t?.total || 'Total',
      debit: totals.debitTotal,
      credit: totals.creditTotal,
    } as any);

    exportToExcel(data, columns, 'Capital_Ledger_Report');
  };

  // ─── Refresh ────────────────────────────────────────────────────────────────────
  const handleRefresh = () => {
    setSearchValue('');
    const firstFy = fyOptions.length > 0 ? fyOptions[0].fy_id : null;
    setFilter({ ...INITIAL_FILTER, fy_id: firstFy });
  };

  const isFilterActive = !!(filter.company_id || filter.account_id || filter.fy_id);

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
      <PageContainer title={t?.capital_ledger || 'Capital Ledger'}>
        <CommonDataTable
          gridName="CapitalLedgerReport"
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
            setFilter((prev) => ({ ...prev, company_id: null, account_id: null, fy_id: null, start_date: firstDay, end_date: lastDay }));
            setModalFilter((prev) => ({ ...prev, company_id: null, account_id: null, fy_id: null, start_date: firstDay, end_date: lastDay }));
          }}
          showDateRange={true}
          startDate={filter.start_date}
          endDate={filter.end_date}
          onDateRangeApply={(start, end) => setFilter(prev => ({ ...prev, start_date: start, end_date: end }))}
          onDateRangeReset={() => setFilter(prev => ({ ...prev, start_date: null, end_date: null }))}
          fyId={filter.fy_id}
          downloadExcel={hasPermission(permissionModule.CAPITAL_LEDGER, permissionActions.EXPORT)}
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
          onSelect={(val: any) => {
            setModalFilter((prev) => ({ ...prev, company_id: val ?? null, account_id: null }));
            if (val) {
              dispatch(fetchAllAccountsForCompany({ company_id: val, status: 2 }));
            }
          }}
          optionLabel="company_name"
          optionValue="company_id"
          searchable
        />

        <View style={{ marginTop: 16 }}>
          <CustomDropdown
            label={t?.select_account || 'Select Account'}
            options={accounts}
            value={modalFilter.account_id}
            onSelect={(val: any) =>
              setModalFilter((prev) => ({ ...prev, account_id: val ?? null }))
            }
            optionLabel="account_name"
            optionValue="account_id"
            searchable
            disabled={!modalFilter.company_id}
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
