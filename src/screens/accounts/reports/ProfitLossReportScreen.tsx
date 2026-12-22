import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { user_company } from '@screens/user/userSlice';
import { getProfitLossList, plData, plLoading, } from './accountReportSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@screens/financial_year/financialYearSlice';
import { exportToExcel } from '@/src/constants/exportUtils';

export default function ProfitLossReportScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const insets = useSafeAreaInsets();
  const t = useSelector(currentScreenLangData('account_reports'));
  const l = useSelector(currentScreenLangData('layout'));
  const c = useSelector(currentScreenLangData('common'));

  const companies = useSelector(user_company) || [];
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];
  const reportData = useSelector(plData) || [];
  const isLoading = useSelector(plLoading);

  const today = new Date();
  const firstDay = Utils.DateFormate(new Date(today.getFullYear(), today.getMonth(), 1), "YYYY-MM-DD");
  const lastDay = Utils.DateFormate(new Date(today.getFullYear(), today.getMonth() + 1, 0), "YYYY-MM-DD");

  const INITIAL_FILTER = {
    pageSize: 0, // No pagination
    sortColumn: 'created_on',
    orderBy: 'desc',
    searchValue: '',
    company_id: null as null | number,
    start_date: firstDay,
    end_date: lastDay,
    fy_id: null as null | number,
  };

  const [searchValue, setSearchValue] = useState('');
  const [filterVisible, setFilterVisible] = useState(false);
  const [filter, setFilter] = useState({ ...INITIAL_FILTER });
  const [modalFilter, setModalFilter] = useState({ ...INITIAL_FILTER });
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  // ─── Fetch report ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!filter.fy_id) return;
    dispatch(getProfitLossList(filter));
  }, [filter]);

  // ─── Grouped data (by root_type) ──────────────────────────────────────────
  const groupedData = useMemo(() => {
    if (!reportData?.length) return [];

    // Sort by root_type
    const sorted = [...reportData].sort((a, b) => (a.root_type || '').localeCompare(b.root_type || ''));

    const result: any[] = [];
    let lastRootType = '';

    for (const row of sorted) {
      if (row.root_type !== lastRootType) {
        // insert a group header sentinel row
        result.push({ _isGroupHeader: true, _groupLabel: row.root_type });
        lastRootType = row.root_type;
      }
      const amount = parseFloat(row.net_amount || '0');
      result.push({
        ...row,
        debit: amount < 0 ? Math.abs(amount) : "",
        credit: amount > 0 ? amount : "",
      });
    }
    return result;
  }, [reportData]);

  // ─── Summary totals ───────────────────────────────────────────────────────────
  const totals = useMemo(() => {
    const rows = reportData || [];
    let expense = 0;
    let income = 0;
    for (const row of rows) {
      const amount = parseFloat(row.net_amount || '0');
      if (amount < 0) expense += Math.abs(amount);
      if (amount > 0) income += amount;
    }
    const netProfitLoss = income - expense;
    const isProfit = netProfitLoss >= 0;
    return { expense, income, netProfitLoss, isProfit };
  }, [reportData]);

  // ─── Columns ─────────────────────────────────────────────────────────────────
  const columns: GridField[] = [
    {
      field: 'account_name',
      header: t?.account_name || 'Account',
      isTitle: true,
      required: true,
      body: (item: any) => item.account_name,
    },
    { field: 'account_number', header: t?.account_number || 'Account No', isSubtitle: true },
    { field: 'fy_name', header: c?.financial_year || 'Financial Year' },
    {
      field: 'debit',
      header: t?.expense || 'Expense (Dr)',
      body: (item: any) => item.debit ? Utils.RupeesDisplay(item.debit) : '-',
    },
    {
      field: 'credit',
      header: t?.income || 'Income (Cr)',
      body: (item: any) => item.credit ? Utils.RupeesDisplay(item.credit) : '-',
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
    const data = (reportData || []).map((item: any) => {
      const amount = parseFloat(item.net_amount || '0');
      return {
        account_name: item.account_name,
        account_number: item.account_number,
        root_type: item.root_type,
        debit: amount < 0 ? Math.abs(amount) : "",
        credit: amount > 0 ? amount : "",
      };
    });

    // Append totals row
    data.push({
      account_name: t?.total || 'Total',
      debit: totals.expense,
      credit: totals.income,
    } as any);

    // Append net profit/loss row
    data.push({
      account_name: totals.isProfit ? (t?.net_profit || 'Net Profit') : (t?.net_loss || 'Net Loss'),
      debit: totals.isProfit ? '' : Math.abs(totals.netProfitLoss),
      credit: totals.isProfit ? Math.abs(totals.netProfitLoss) : '',
    } as any);

    exportToExcel(data, columns, 'Profit_Loss_Report');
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
      <View style={styles.summaryLine}>
        <Text style={styles.summaryLabel}>{t?.total || 'Total'}</Text>
        <View style={styles.summaryValues}>
          <Text style={styles.summaryValue}>{Utils.RupeesDisplay(totals.expense)}</Text>
          <Text style={styles.summaryValue}>{Utils.RupeesDisplay(totals.income)}</Text>
        </View>
      </View>
      <View style={[styles.summaryLine, { marginTop: 4 }]}>
        <Text style={[styles.summaryLabel, { fontWeight: '700' }]}>
          {totals.isProfit ? (t?.net_profit || 'Net Profit') : (t?.net_loss || 'Net Loss')}
        </Text>
        <View style={styles.summaryValues}>
          {totals.isProfit ? (
            <>
              <Text style={styles.summaryValue}>-</Text>
              <Text style={[styles.summaryValue, { color: '#10B981', fontWeight: '700' }]}>
                {Utils.RupeesDisplay(Math.abs(totals.netProfitLoss))}
              </Text>
            </>
          ) : (
            <>
              <Text style={[styles.summaryValue, { color: theme.colors.error, fontWeight: '700' }]}>
                {Utils.RupeesDisplay(Math.abs(totals.netProfitLoss))}
              </Text>
              <Text style={styles.summaryValue}>-</Text>
            </>
          )}
        </View>
      </View>
    </View>
  );

  // ─── Render ────────────────────────────────────────────────────────────────────
  return (
    <View style={[CommonStyles.screenContainer, { paddingBottom: insets.bottom }]}>
      <PageContainer title={l?.profit_loss_report || 'Profit & Loss Report'}>
        <CommonDataTable
          gridName="ProfitLossReport"
          data={groupedData}
          totalRecords={groupedData.length}
          loading={isLoading}
          refreshing={isLoading}
          onRefresh={handleRefresh}
          gridColumns={columns}
          keyExtractor={(item: any, index: number) =>
            item._isGroupHeader ? `header-${item._groupLabel}-${index}` : String(item.account_id ?? index)
          }
          renderCard={(item: any, index: number, parsedConfig: any) => {
            // Group header row
            if (item._isGroupHeader) {
              return (
                <View key={`gh-${index}`} style={styles.groupHeader}>
                  <Text style={styles.groupHeaderText}>{item._groupLabel}</Text>
                </View>
              );
            }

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

            const headerRightCol = columns.find(f => f.isHeaderRight);
            const headerRightValue = headerRightCol && isFieldVisible(headerRightCol)
              ? (headerRightCol.body ? headerRightCol.body(item) : item[headerRightCol.field])
              : undefined;

            return (
              <CommonCard
                key={`row-${index}`}
                title={item.account_name}
                subtitle={isFieldVisible(columns[1]) ? item.account_number : undefined}
                fields={cardFields}
                headerRight={typeof headerRightValue === 'string' ? <Text>{headerRightValue}</Text> : headerRightValue}
              />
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
          downloadExcel={hasPermission(permissionModule.PROFIT_AND_LOSS, permissionActions.EXPORT)}
          onDownloadExcel={handleDownloadExcel}
          showDateRange={true}
          startDate={filter.start_date}
          endDate={filter.end_date}
          onDateRangeApply={(start, end) => setFilter(prev => ({ ...prev, start_date: start, end_date: end }))}
          onDateRangeReset={() => setFilter(prev => ({ ...prev, start_date: null, end_date: null }))}
          fyId={filter.fy_id}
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
  summaryLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
    flex: 1,
  },
  summaryValues: {
    flexDirection: 'row',
    gap: 20,
    justifyContent: 'flex-end',
    width: 200, // Fixed width to align with right columns
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
    width: 90,
    textAlign: 'right',
  },
});
