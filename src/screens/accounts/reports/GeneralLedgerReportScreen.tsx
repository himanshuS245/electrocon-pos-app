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
import { fetchAllAccountsForCompany, accountsList } from '@screens/accounts/coa/coaSlice';
import { user_company, getDefaultCompany } from '@screens/user/userSlice';
import {
  getGeneralLedgerList,
  glData,
  glLoading,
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
  account_id: null as null | number,
  fy_id: null as null | number,
  start_date: firstDay,
  end_date: lastDay,
};

export default function GeneralLedgerReportScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const insets = useSafeAreaInsets();
  const t = useSelector(currentScreenLangData('account_reports'));
  const l = useSelector(currentScreenLangData('layout'));
  const c = useSelector(currentScreenLangData('common'));

  const companies = useSelector(user_company) || [];
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];
  const accounts: any[] = useSelector(accountsList) || [];

  const reportData = useSelector(glData) || [];
  const isLoading = useSelector(glLoading);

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

  // ─── Load accounts when company selected in modal ────────────────────────────
  useEffect(() => {
    if (modalFilter.company_id) {
      dispatch(fetchAllAccountsForCompany({ company_id: modalFilter.company_id, status: 2 }));
    }
  }, [modalFilter.company_id]);

  // ─── Fetch report when filter changes ─────────────────────────────────────────
  useEffect(() => {
    dispatch(getGeneralLedgerList(filter));
  }, [filter]);

  // ─── Grouped data (by account_name) ──────────────────────────────────────────
  const groupedData = useMemo(() => {
    if (!reportData?.length) return [];
    const result: any[] = [];
    let lastAccount = '';
    for (const row of reportData) {
      if (row.account_name !== lastAccount) {
        // insert a group header sentinel row
        result.push({ _isGroupHeader: true, _groupLabel: row.account_name, _groupNumber: row.account_number });
        lastAccount = row.account_name;
      }
      result.push(row);
    }
    return result;
  }, [reportData]);

  // ─── Summary totals ───────────────────────────────────────────────────────────
  const { debitTotal, creditTotal, closingBalance } = useMemo(() => {
    const rows = reportData?.filter((r: any) => !r._isGroupHeader) || [];
    const debitTotal = rows.reduce((acc: number, r: any) => acc + Number(r.debit || 0), 0);
    const creditTotal = rows.reduce((acc: number, r: any) => acc + Number(r.credit || 0), 0);
    const closingBalance = rows.length > 0 ? Math.max(0, Number(rows[rows.length - 1]?.running_balance || 0)) : 0;
    return { debitTotal, creditTotal, closingBalance };
  }, [reportData]);

  // ─── Columns ─────────────────────────────────────────────────────────────────
  const columns: GridField[] = [
    { field: 'voucher_no', header: t?.voucher_no || 'Voucher No', isTitle: true, required: true },
    { field: 'voucher_type', header: t?.voucher_type || 'Voucher Type', isSubtitle: true },
    {
      field: 'voucher_date',
      header: t?.voucher_date || 'Voucher Date',
      body: (item: any) => Utils.DateFormate(item.voucher_date, 'DD/MM/YYYY'),
    },
    { field: 'fy_name', header: c?.financial_year || 'Financial Year' },
    { field: 'account_name', header: t?.account_name || 'Account' },
    { field: 'party_type', header: t?.party_type || 'Party Type' },
    { field: 'party_id', header: t?.party || 'Party', body: (item: any) => item.party_name || item.party || item.party_id || '-' },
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
      body: (item: any) => Utils.RupeesDisplay(Math.max(0, Number(item.running_balance || 0))),
    },
    { field: 'narration', header: t?.narration || 'Narration' },
    { field: 'remarks', header: t?.remarks || 'Remarks' },
    { field: 'reference_no', header: t?.reference_no || 'Reference No' },
    {
      field: 'reference_date',
      header: t?.reference_date || 'Reference Date',
      body: (item: any) => item.reference_date ? Utils.DateFormate(item.reference_date, 'DD/MM/YYYY') : '-',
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



  // ─── Excel export ──────────────────────────────────────────────────────────────
  const handleDownloadExcel = () => {
    const data = [...reportData];
    // Append summary row
    data.push({
      voucher_no: t?.total || 'Total',
      debit: debitTotal,
      credit: creditTotal,
      running_balance: closingBalance,
    } as any);

    exportToExcel(data, columns, 'General_Ledger_Report');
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
          <Text style={styles.summaryKey}>{t?.debit || 'Debit'}</Text>
          <Text style={styles.summaryValue}>{Utils.RupeesDisplay(debitTotal)}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryKey}>{t?.credit || 'Credit'}</Text>
          <Text style={styles.summaryValue}>{Utils.RupeesDisplay(creditTotal)}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryKey}>{t?.running_balance || 'Balance'}</Text>
          <Text style={[styles.summaryValue, { color: closingBalance >= 0 ? theme.colors.success : theme.colors.error }]}>
            {Utils.RupeesDisplay(closingBalance)}
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={[CommonStyles.screenContainer, { paddingBottom: insets.bottom }]}>
      <PageContainer title={l?.general_ledger || 'General Ledger'}>
        <CommonDataTable
          gridName="GeneralLedgerReport"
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
            if (item._isGroupHeader) {
              return (
                <View key={`gh-${index}`} style={styles.groupHeader}>
                  <AccountNumberDisplay name={item._groupLabel} number={item._groupNumber} />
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

            return (
              <CommonCard
                key={`row-${index}`}
                title={item.voucher_no}
                subtitle={item.voucher_type}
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
          onClearFilter={() => setFilter((prev) => ({ ...prev, company_id: null, account_id: null, fy_id: null, start_date: firstDay, end_date: lastDay }))}
          showDateRange={true}
          startDate={filter.start_date}
          endDate={filter.end_date}
          onDateRangeApply={(start, end) => setFilter(prev => ({ ...prev, start_date: start, end_date: end }))}
          onDateRangeReset={() => setFilter(prev => ({ ...prev, start_date: null, end_date: null }))}
          fyId={filter.fy_id}
          downloadExcel={hasPermission(permissionModule.GENERAL_LEDGER, permissionActions.EXPORT)}
          onDownloadExcel={handleDownloadExcel}
          pagination={undefined}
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
            setModalFilter((prev) => ({ ...prev, company_id: val ?? null, account_id: null }))
          }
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
