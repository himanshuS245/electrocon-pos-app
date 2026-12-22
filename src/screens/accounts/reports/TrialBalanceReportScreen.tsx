import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppText as Text } from '@components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import CommonCard from '@components/CommonCard';
import { AppDispatch, currentScreenLangData } from '@store';
import { theme } from '@theme';
import { Utils } from '@/src/services';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
import { CommonStyles } from '@/src/styles/common-styles';
import { user_company, getDefaultCompany } from '@screens/user/userSlice';
import {
  getTrialBalanceList,
  tbData,
  tbLoading,
} from './accountReportSlice';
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
  company_id: null as null | number,
  fy_id: null as null | number,
  start_date: firstDay,
  end_date: lastDay,
};

export default function TrialBalanceReportScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const insets = useSafeAreaInsets();
  const t = useSelector(currentScreenLangData('trial_balance_report'));
  const l = useSelector(currentScreenLangData('layout'));
  const c = useSelector(currentScreenLangData('common'));

  const companies = useSelector(user_company) || [];
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];

  const reportData = useSelector(tbData) || [];
  const isLoading = useSelector(tbLoading);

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

  // ─── Fetch report when filter changes ──────────────────────────────────────────────────
  useEffect(() => {
    if (!filter.fy_id) return;
    dispatch(getTrialBalanceList(filter));
  }, [filter]);

  // ─── Grouped and Formatted Data (Mirrored Web Sorting & Keys) ────────────────
  const groupedData = useMemo(() => {
    if (!reportData?.length) return [];

    const order: Record<string, number> = {
      "Assets": 1,
      "Liabilities": 2,
      "Equity": 3,
      "Income": 4,
      "Expenses": 5
    };

    // Sort with custom priority like Web
    const sorted = [...reportData].sort((a, b) => {
      return (order[a.root_type] || 999) - (order[b.root_type] || 999);
    });

    const result: any[] = [];
    let lastRootType = '';

    for (const row of sorted) {
      const rootType = row.root_type || 'Other';
      if (rootType !== lastRootType) {
        // Insert a group header sentinel row
        result.push({ _isGroupHeader: true, _groupLabel: rootType });
        lastRootType = rootType;
      }
      result.push(row);
    }
    return result;
  }, [reportData]);

  // ─── Summary totals (Using correct keys: total_debit, total_credit) ─────────
  const { debitTotal, creditTotal } = useMemo(() => {
    const rows = reportData || [];
    const debitTotal = rows.reduce((acc: number, r: any) => acc + Number(r.total_debit || 0), 0);
    const creditTotal = rows.reduce((acc: number, r: any) => acc + Number(r.total_credit || 0), 0);
    return { debitTotal, creditTotal };
  }, [reportData]);

  // ─── Columns (Mirrored from Web + Account No) ───────────────────────────────
  const columns: GridField[] = [
    { field: 'account_name', header: t?.account_name || 'Account', isTitle: true, required: true },
    { field: 'account_number', header: t?.account_number || 'Account No', isSubtitle: true },
    { field: 'fy_name', header: c?.financial_year || 'Financial Year' },
    {
      field: 'total_debit',
      header: t?.debit || 'Debit',
      body: (item: any) => item.total_debit !== "0.00" ? Utils.RupeesDisplay(item.total_debit || 0) : '-',
    },
    {
      field: 'total_credit',
      header: t?.credit || 'Credit',
      body: (item: any) => item.total_credit !== "0.00" ? Utils.RupeesDisplay(item.total_credit || 0) : '-',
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
    const data = [...reportData];
    // Append summary row
    data.push({
      account_name: t?.total || 'Total',
      total_debit: debitTotal,
      total_credit: creditTotal,
    } as any);

    exportToExcel(data, columns, 'Trial_Balance_Report');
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
      <Text style={styles.summaryLabel}>{t?.total || 'Total'}</Text>
      <View style={styles.summaryValues}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryKey}>{t?.debit || 'Debit'}</Text>
          <Text style={styles.summaryValue}>{Utils.RupeesDisplay(debitTotal)}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryKey}>{t?.credit || 'Credit'}</Text>
          <Text style={styles.summaryValue}>{Utils.RupeesDisplay(creditTotal)}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={[CommonStyles.screenContainer, { paddingBottom: insets.bottom }]}>
      <PageContainer title={l?.trial_balance_report || 'Trial Balance'}>
        <CommonDataTable
          gridName="trial_balance_report"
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

            return (
              <CommonCard
                key={`row-${index}`}
                title={item.account_name}
                subtitle={isFieldVisible(columns[1]) ? item.account_number : undefined}
                fields={cardFields}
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
          showDateRange={true}
          startDate={filter.start_date}
          endDate={filter.end_date}
          onDateRangeApply={(start, end) => setFilter(prev => ({ ...prev, start_date: start, end_date: end }))}
          onDateRangeReset={() => setFilter(prev => ({ ...prev, start_date: null, end_date: null }))}
          fyId={filter.fy_id}
          downloadExcel={hasPermission(permissionModule.TRIAL_BALANCE, permissionActions.EXPORT)}
          onDownloadExcel={handleDownloadExcel}
        />
        {reportData?.length > 0 && <SummaryFooter />}
      </PageContainer>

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
