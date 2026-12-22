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
import CommonCard from '@components/CommonCard';
import { AppDispatch, currentScreenLangData } from '@store';
import { theme } from '@theme';
import { Utils } from '@/src/services';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
import { CommonStyles } from '@/src/styles/common-styles';
import { user_company, getDefaultCompany } from '@screens/user/userSlice';
import { getCashBankBookList, cbbData, cbbLoading } from './accountReportSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@screens/financial_year/financialYearSlice';
import { exportToExcel } from '@/src/constants/exportUtils';

// ─── Current month helpers ─────────────────────────────────────────────────────
const today = new Date();
const firstDay = Utils.DateFormate(new Date(today.getFullYear(), today.getMonth(), 1), 'YYYY-MM-DD');
const lastDay = Utils.DateFormate(new Date(today.getFullYear(), today.getMonth() + 1, 0), 'YYYY-MM-DD');

const INITIAL_FILTER = {
  pageSize: 0, // No pagination
  sortColumn: 'created_on',
  orderBy: 'desc',
  searchValue: '',
  start_date: firstDay,
  end_date: lastDay,
  company_id: null as null | number,
  fy_id: null as null | number,
};

export default function CashBankBookReportScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const insets = useSafeAreaInsets();
  const t = useSelector(currentScreenLangData('account_reports'));
  const l = useSelector(currentScreenLangData('layout'));
  const c = useSelector(currentScreenLangData('common'));

  const companies = useSelector(user_company) || [];
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];
  const reportData = useSelector(cbbData) || [];
  const isLoading = useSelector(cbbLoading);

  const [searchValue, setSearchValue] = useState('');
  const [filterVisible, setFilterVisible] = useState(false);
  const [filter, setFilter] = useState({ ...INITIAL_FILTER });
  const [modalFilter, setModalFilter] = useState({ ...INITIAL_FILTER });
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ─── Fetch companies on mount ────────────────────────────────────────────────
  useEffect(() => {
    dispatch(getDefaultCompany());
  }, [dispatch]);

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

  // ─── Sync modal filter when opening ──────────────────────────────────────────
  useEffect(() => {
    if (filterVisible) {
      setModalFilter({ ...filter });
    }
  }, [filterVisible, filter]);

  // ─── Fetch report ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!filter.fy_id) return;
    dispatch(getCashBankBookList(filter));
  }, [filter]);

  const groupedData = useMemo(() => {
    return reportData?.map((item) => {
      return item;
    }).sort((a, b) => a.account_type?.localeCompare(b.account_type));
  }, [reportData]);

  // ─── Summary totals ───────────────────────────────────────────────────────────
  const totals = useMemo(() => {
    let debit = 0;
    let credit = 0;
    for (const row of reportData) {
      debit += Number(row.debit || 0);
      credit += Number(row.credit || 0);
    }

    // Closing balance per account
    const grouped: { [key: string]: any[] } = {};
    for (const row of reportData) {
      if (!grouped[row.account_id]) grouped[row.account_id] = [];
      grouped[row.account_id].push(row);
    }

    let combinedClosingBalance = 0;
    for (const accountId in grouped) {
      const rows = grouped[accountId];
      const lastRow = rows[rows.length - 1];
      const bal = Number(lastRow.running_balance || 0);
      combinedClosingBalance += bal < 0 ? 0 : bal;
    }

    return { debit, credit, combinedClosingBalance };
  }, [reportData]);

  // ─── Columns ─────────────────────────────────────────────────────────────────
  const columns: GridField[] = [
    { field: 'voucher_no', header: t?.voucher_no || 'Voucher No', isTitle: true, required: true },
    { field: 'voucher_type', header: t?.voucher_type || 'Voucher Type' },
    { field: 'fy_name', header: c?.financial_year || 'Financial Year' },
    {
      field: 'transaction_date',
      header: t?.transaction_date || 'Transaction Date',
      body: (item: any) => Utils.DateFormate(item.transaction_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY),
    },
    {
      field: 'account_name',
      header: t?.account_name || 'Account Name',
      required: true,
      body: (item: any) => <AccountNumberDisplay name={item.account_name} number={item.account_number} />,
    },
    { field: 'account_type', header: t?.account_type || 'Account Type' },
    { field: 'party_type', header: t?.party_type || 'Party Type' },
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
    {
      field: 'running_balance',
      header: t?.running_balance || 'Running Balance',
      body: (item: any) => {
        const val = Number(item.running_balance || 0);
        return Utils.RupeesDisplay(val < 0 ? 0 : val);
      },
    },
    { field: 'narration', header: t?.narration || 'Narration' },
    { field: 'reference_no', header: t?.reference_no || 'Reference No' },
    {
      field: 'reference_date',
      header: t?.reference_date || 'Reference Date',
      body: (item: any) =>
        item.reference_date ? Utils.DateFormate(item.reference_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY) : '-',
    },
    { field: 'created_name', header: t?.created_by || 'Created By' },
  ];

  // ─── Search handler ────────────────────────────────────────────────────────────
  const handleSearchChange = (text: string) => {
    setSearchValue(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setFilter((prev) => ({ ...prev, searchValue: text }));
    }, 500);
  };

  // ─── Date range ────────────────────────────────────────────────────────────────
  const handleDateRangeApply = (start: string, end: string) => {
    setFilter((prev) => ({ ...prev, start_date: start, end_date: end }));
  };

  const handleDateRangeReset = () => {
    setFilter((prev) => ({ ...prev, start_date: null, end_date: null }));
  };

  // ─── Excel export ──────────────────────────────────────────────────────────────
  const handleDownloadExcel = () => {
    const data = (reportData || []).map((item: any) => {
      const runningVal = Number(item.running_balance || 0);
      return {
        ...item,
        running_balance: runningVal < 0 ? 0 : runningVal,
        transaction_date: Utils.DateFormate(item.transaction_date, 'YYYY/MM/DD'),
        reference_date: item.reference_date ? Utils.DateFormate(item.reference_date, 'YYYY/MM/DD') : '',
      };
    });

    // Append summary row
    data.push({
      voucher_no: t?.grand_total || 'Grand Total',
      debit: totals.debit,
      credit: totals.credit,
      running_balance: totals.combinedClosingBalance,
    } as any);

    exportToExcel(data, columns, 'Cash_Bank_Book_Report');
  };

  // ─── Refresh ────────────────────────────────────────────────────────────────────
  const handleRefresh = () => {
    setSearchValue('');
    const currentToday = new Date();
    const fDay = Utils.DateFormate(new Date(currentToday.getFullYear(), currentToday.getMonth(), 1), "YYYY-MM-DD");
    const lDay = Utils.DateFormate(new Date(currentToday.getFullYear(), currentToday.getMonth() + 1, 0), "YYYY-MM-DD");
    const firstFy = fyOptions.length > 0 ? fyOptions[0].fy_id : null;

    setFilter({
      ...INITIAL_FILTER,
      start_date: fDay,
      end_date: lDay,
      fy_id: firstFy,
    });
  };

  const isFilterActive = !!(filter.company_id || filter.fy_id);

  // ─── Summary footer ────────────────────────────────────────────────────────────
  const SummaryFooter = () => (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{t?.grand_total || 'Grand Total'}</Text>
      <View style={styles.summaryValues}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryKey}>{t?.debit || 'Dr'}</Text>
          <Text style={styles.summaryValue}>{Utils.RupeesDisplay(totals.debit)}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryKey}>{t?.credit || 'Cr'}</Text>
          <Text style={styles.summaryValue}>{Utils.RupeesDisplay(totals.credit)}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryKey}>{t?.running_balance || 'Balance'}</Text>
          <Text style={[styles.summaryValue, { color: totals.combinedClosingBalance >= 0 ? theme.colors.success : theme.colors.error }]}>
            {Utils.RupeesDisplay(totals.combinedClosingBalance)}
          </Text>
        </View>
      </View>
    </View>
  );

  // ─── Render ────────────────────────────────────────────────────────────────────
  return (
    <View style={[CommonStyles.screenContainer, { paddingBottom: insets.bottom }]}>
      <PageContainer title={l?.cash_bank_book || 'Cash / Bank Book'}>
        <CommonDataTable
          gridName="CashBankBookReport"
          data={groupedData}
          totalRecords={0}
          loading={isLoading}
          refreshing={isLoading}
          onRefresh={handleRefresh}
          gridColumns={columns}
          keyExtractor={(item: any, index: number) =>
            item._isGroupHeader ? `header-${item._groupLabel}-${index}` : String(item.gl_id ?? index)
          }
          renderCard={(item: any, index: number, parsedConfig: any) => {
            // Check if we need to show a group header (inline)
            const prevItem = groupedData[index - 1];
            const typeA = item.account_type || '';
            const typeB = prevItem ? prevItem.account_type || '' : '';
            const showHeader = !prevItem || typeA !== typeB;

            const isFieldVisible = (f: GridField) => {
              if (f.required) return true;
              if (!parsedConfig) return true;
              return parsedConfig[f.field] !== 'hide';
            };

            const cardFields = columns
              ?.filter(f => !f.isTitle && !f.isSubtitle && !f.isHeaderRight && !f.isImage)
              ?.filter(isFieldVisible)
              ?.map((f: GridField) => ({
                label: f.header,
                value: f.body ? f.body(item) : (item[f.field]?.toString() || '—')
              })) || [];

            return (
              <View key={`card-wrap-${index}`}>
                {showHeader && (
                  <View style={styles.groupHeader}>
                    <Text style={styles.groupHeaderText}>{item.account_type || 'Unclassified'}</Text>
                  </View>
                )}
                <CommonCard
                  key={`row-${index}`}
                  title={item.voucher_no}
                  subtitle={isFieldVisible(columns[3]) ? item.account_name : undefined}
                  fields={cardFields}
                />
              </View>
            );
          }}
          searchValue={searchValue}
          onSearchChange={handleSearchChange}
          searchPlaceholder={c?.search || 'Search...'}
          showNewButton={false}
          showFilter
          filterActive={isFilterActive}
          onFilterPress={() => setFilterVisible(true)}
          onClearFilter={() => setFilter((prev) => ({ ...prev, company_id: null, start_date: firstDay, end_date: lastDay }))}
          downloadExcel={hasPermission(permissionModule.CASH_BANK_BOOK, permissionActions.EXPORT)}
          onDownloadExcel={handleDownloadExcel}
          showDateRange
          startDate={filter.start_date}
          endDate={filter.end_date}
          onDateRangeApply={handleDateRangeApply}
          onDateRangeReset={handleDateRangeReset}
          ListFooterComponent={reportData?.length > 0 ? <SummaryFooter /> : null}
          pagination={undefined}
        />
      </PageContainer>
      {reportData?.length > 0 && <SummaryFooter />}

      {/* ─── Filter Modal ─────────────────────────────────────────────── */}
      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={c?.filters || 'Filters'}
        onSubmit={() => {
          setFilter(modalFilter);
          setFilterVisible(false);
        }}
        rightAction={
          <TouchableOpacity onPress={() => setModalFilter({ ...INITIAL_FILTER })}>
            <Text style={{ color: theme.colors.primary, fontWeight: '600' }}>{c?.reset || 'Reset'}</Text>
          </TouchableOpacity>
        }
        submitLabel={c?.apply || 'Apply'}
        cancelLabel={c?.cancel || 'Cancel'}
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
      </BottomModal>
    </View>
  );
}

const styles = StyleSheet.create({
  groupHeader: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginTop: 8,
    marginBottom: 4,
    borderRadius: 8,
    marginHorizontal: 16,
  },
  groupHeaderText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.primary,
  },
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
