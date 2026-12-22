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
import {
  getBalanceSheetList,
  bsData,
  bsLoading,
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
  fy_id: null as null | number,
  as_on_date: lastDay,
};

export default function BalanceSheetReportScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const insets = useSafeAreaInsets();
  const t = useSelector(currentScreenLangData('account_reports'));
  const l = useSelector(currentScreenLangData('layout'));
  const c = useSelector(currentScreenLangData('common'));

  const companies = useSelector(user_company) || [];
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];
  const reportData = useSelector(bsData) || [];
  const isLoading = useSelector(bsLoading);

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

  // ─── Fetch companies on mount ──────────────────────────────────────────────────────────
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
    dispatch(getBalanceSheetList(filter));
  }, [filter]);

  // ─── Formatted Data ───────────────────────────────────────────────────────────
  const formattedData = useMemo(() => {
    if (!reportData?.length) return [];

    const order: Record<string, number> = {
      "Assets": 1,
      "Liabilities": 2,
      "Equity": 3,
      "Income": 4,
      "Expenses": 5
    };

    // Sort with custom priority like Web
    const sorted = [...reportData].sort((a: any, b: any) => {
      return (order[a.root_type] || 999) - (order[b.root_type] || 999);
    });

    const result: any[] = [];
    let lastRootType = '';

    for (const item of sorted) {
      const balance = Number(item.closing_balance || 0);
      const row = {
        ...item,
        debit: balance > 0 ? balance : "",
        credit: balance < 0 ? Math.abs(balance) : "",
      };

      const rootType = item.root_type || 'Other';
      if (rootType !== lastRootType) {
        // Insert a group header sentinel row
        result.push({ _isGroupHeader: true, _groupLabel: rootType });
        lastRootType = rootType;
      }
      result.push(row);
    }
    return result;
  }, [reportData]);

  // ─── Summary totals ───────────────────────────────────────────────────────────
  const totals = useMemo(() => {
    let totalDebit = 0;
    let totalCredit = 0;
    for (const row of formattedData) {
      totalDebit += Number(row.debit || 0);
      totalCredit += Number(row.credit || 0);
    }
    const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01;
    const difference = totalDebit - totalCredit;
    return { totalDebit, totalCredit, isBalanced, difference };
  }, [formattedData]);

  // ─── Columns ─────────────────────────────────────────────────────────────────
  const columns: GridField[] = [
    {
      field: 'account_name',
      header: t?.account_name || 'Account',
      isTitle: true,
      required: true,
      body: (item: any) => <AccountNumberDisplay name={item.account_name} number={item.account_number} />,
    },
    { field: 'account_number', header: t?.account_number || 'Account No', isSubtitle: true },
    { field: 'fy_name', header: c?.financial_year || 'Financial Year' },
    {
      field: 'total_debit',
      header: t?.total_debit || 'Total Debit',
      body: (item: any) => Utils.RupeesDisplay(item.total_debit || 0),
    },
    {
      field: 'total_credit',
      header: t?.total_credit || 'Total Credit',
      body: (item: any) => Utils.RupeesDisplay(item.total_credit || 0),
    },
    {
      field: 'debit',
      header: t?.balance_debit || 'Balance (Dr)',
      body: (item: any) => item.debit ? Utils.RupeesDisplay(item.debit) : '-',
    },
    {
      field: 'credit',
      header: t?.balance_credit || 'Balance (Cr)',
      isHeaderRight: false,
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
    const data = [...formattedData];

    // Append totals row
    data.push({
      account_name: t?.total || 'Total',
      total_debit: '',
      total_credit: '',
      debit: totals.totalDebit,
      credit: totals.totalCredit,
    } as any);

    // Append difference row if not balanced
    if (!totals.isBalanced) {
      data.push({
        account_name: t?.difference || 'Difference (Suspense A/C)',
        total_debit: '',
        total_credit: '',
        debit: totals.difference > 0 ? Math.abs(totals.difference) : '',
        credit: totals.difference < 0 ? Math.abs(totals.difference) : '',
      } as any);
    }

    exportToExcel(data, columns, 'Balance_Sheet_Report');
  };

  // ─── Refresh ────────────────────────────────────────────────────────────────────
  const handleRefresh = () => {
    setSearchValue('');
    const firstFy = fyOptions.length > 0 ? fyOptions[0].fy_id : null;
    setFilter({ ...INITIAL_FILTER, fy_id: firstFy });
  };

  const isFilterActive = !!(filter.company_id || filter.fy_id);

  // ─── Summary footer ────────────────────────────────────────────────────────────
  const SummaryFooter = () => (
    <View style={styles.summaryRow}>
      <View style={styles.summaryLine}>
        <Text style={styles.summaryLabel}>{t?.total || 'Total'}</Text>
        <View style={styles.summaryValues}>
          <Text style={styles.summaryValue}>{Utils.RupeesDisplay(totals.totalDebit)}</Text>
          <Text style={styles.summaryValue}>{Utils.RupeesDisplay(totals.totalCredit)}</Text>
        </View>
      </View>
      {!totals.isBalanced && (
        <View style={[styles.summaryLine, { marginTop: 4 }]}>
          <Text style={[styles.summaryLabel, { color: theme.colors.error }]}>
            {t?.difference || 'Difference (Suspense A/C)'}
          </Text>
          <View style={styles.summaryValues}>
            <Text style={[styles.summaryValue, { color: totals.difference > 0 ? theme.colors.error : '#10B981' }]}>
              {totals.difference > 0 ? Utils.RupeesDisplay(Math.abs(totals.difference)) : '-'}
            </Text>
            <Text style={[styles.summaryValue, { color: totals.difference < 0 ? theme.colors.error : '#10B981' }]}>
              {totals.difference < 0 ? Utils.RupeesDisplay(Math.abs(totals.difference)) : '-'}
            </Text>
          </View>
        </View>
      )}
    </View>
  );

  // ─── Render ────────────────────────────────────────────────────────────────────
  return (
    <View style={[CommonStyles.screenContainer, { paddingBottom: insets.bottom }]}>
      <PageContainer title={l?.balance_sheet || 'Balance Sheet'}>
        <CommonDataTable
          gridName="BalanceSheetReport"
          data={formattedData}
          totalRecords={0}
          loading={isLoading}
          refreshing={isLoading}
          onRefresh={handleRefresh}
          gridColumns={columns}
          keyExtractor={(item: any, index: number) =>
            item._isGroupHeader ? `header-${item._groupLabel}-${index}` : String(item.account_id ?? index)
          }
          renderCard={(item: any, index: number, parsedConfig: any) => {
            // Group header row (Root Type Grouping like Assets, Liabilities)
            if (item._isGroupHeader) {
              return (
                <View key={`gh-${index}`} style={styles.groupHeader}>
                  <Text style={styles.groupHeaderText}>{item._groupLabel}</Text>
                </View>
              );
            }

            // Resolve field visibility based on grid config
            const isFieldVisible = (f: GridField) => {
              if (f.required) return true;
              if (!parsedConfig) return true;
              return parsedConfig[f.field] !== 'hide';
            };

            // Filter and map regular fields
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
          onClearFilter={() => setFilter((prev) => ({ ...prev, company_id: null, as_on_date: lastDay }))}
          downloadExcel={hasPermission(permissionModule.BALANCE_SHEET, permissionActions.EXPORT)}
          onDownloadExcel={handleDownloadExcel}
          showDateRange={true}
          startDate={null}
          endDate={filter.as_on_date}
          onDateRangeApply={(start, end) => setFilter(prev => ({ ...prev, as_on_date: end }))}
          onDateRangeReset={() => setFilter(prev => ({ ...prev, as_on_date: null }))}
        />
      </PageContainer>
      {formattedData?.length > 0 && <SummaryFooter />}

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
  summaryRow: {
    backgroundColor: '#F1F5F9',
    borderTopWidth: 1,
    borderTopColor: '#CBD5E1',
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 5,
  },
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
