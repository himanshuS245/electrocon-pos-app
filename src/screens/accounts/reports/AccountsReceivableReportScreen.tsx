import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  getAccountsReceivableList,
  arData,
  arLoading,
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
  start_date: firstDay,
  end_date: lastDay,
  company_id: null as null | number,
  fy_id: null as null | number,
};

export default function AccountsReceivableReportScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const insets = useSafeAreaInsets();
  const t = useSelector(currentScreenLangData('account_reports'));
  const l = useSelector(currentScreenLangData('layout'));
  const c = useSelector(currentScreenLangData('common'));

  const companies = useSelector(user_company) || [];
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];
  const reportData = useSelector(arData) || [];
  const isLoading = useSelector(arLoading);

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

  // ─── Fetch report ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!filter.fy_id) return;
    dispatch(getAccountsReceivableList(filter));
  }, [filter]);

  // ─── Summary totals ───────────────────────────────────────────────────────────
  const totals = useMemo(() => {
    const rows = reportData || [];
    const totalAmount = rows.reduce((acc: number, r: any) => acc + Number(r.total_amount || 0), 0);
    const paidAmount = rows.reduce((acc: number, r: any) => acc + Number(r.paid_amount || 0), 0);
    const outstandingAmount = rows.reduce((acc: number, r: any) => acc + Number(r.outstanding_amount || 0), 0);
    return { totalAmount, paidAmount, outstandingAmount };
  }, [reportData]);

  // ─── Columns ─────────────────────────────────────────────────────────────────
  const columns: GridField[] = [
    { field: 'invoice_no', header: t?.invoice_no || 'Invoice No', isTitle: true, required: true },
    { field: 'company_name', header: t?.company || 'Company' },
    { field: 'fy_name', header: c?.financial_year || 'Financial Year' },
    {
      field: 'invoice_date',
      header: t?.invoice_date || 'Invoice Date',
      body: (item: any) => Utils.DateFormate(item.invoice_date, Utils.DEFAULT_DATE_FORMATDDMMYYYY),
    },
    { field: 'customer_name', header: t?.customer_name || 'Customer Name', required: true },
    {
      field: 'total_amount',
      header: t?.total_amount || 'Total Amount',
      body: (item: any) => Utils.RupeesDisplay(item.total_amount || 0),
    },
    {
      field: 'paid_amount',
      header: t?.paid_amount || 'Paid Amount',
      body: (item: any) => Utils.RupeesDisplay(item.paid_amount || 0),
    },
    {
      field: 'outstanding_amount',
      header: t?.outstanding_amount || 'Outstanding Amount',
      body: (item: any) => Utils.RupeesDisplay(item.outstanding_amount || 0),
    },
    { field: 'days_outstanding', header: t?.days_outstanding || 'Days Outstanding' },
    { field: 'aging_group', header: t?.aging_group || 'Aging Group' },
    { field: 'remarks', header: t?.remarks || 'Remarks' },
    { field: 'created_name', header: t?.created_by || 'Created By' },
    {
      field: 'invoice_date',
      header: c?.created_at || 'Created At',
      body: (item: any) => Utils.DateFormate(item.invoice_date),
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

  // ─── Date range ────────────────────────────────────────────────────────────────
  const handleDateRangeApply = (start: string, end: string) => {
    setFilter((prev) => ({ ...prev, start_date: start, end_date: end }));
  };

  const handleDateRangeReset = () => {
    setFilter((prev) => ({ ...prev, start_date: null, end_date: null }));
  };

  // ─── Excel export ──────────────────────────────────────────────────────────────
  const handleDownloadExcel = () => {
    const data = (reportData || []).map((item: any) => ({
      ...item,
      invoice_date: Utils.DateFormate(item.invoice_date, 'YYYY/MM/DD'),
      created_on: Utils.DateFormate(item.invoice_date, 'YYYY/MM/DD'),
    }));

    // Append summary row
    data.push({
      invoice_no: t?.grand_total || 'Grand Total',
      total_amount: totals.totalAmount,
      paid_amount: totals.paidAmount,
      outstanding_amount: totals.outstandingAmount,
    } as any);

    exportToExcel(data, columns, 'Accounts_Receivable_Report');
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
          <Text style={styles.summaryKey}>{t?.total_amount || 'Total'}</Text>
          <Text style={styles.summaryValue}>{Utils.RupeesDisplay(totals.totalAmount)}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryKey}>{t?.paid_amount || 'Paid'}</Text>
          <Text style={styles.summaryValue}>{Utils.RupeesDisplay(totals.paidAmount)}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryKey}>{t?.outstanding_amount || 'O/S'}</Text>
          <Text style={[styles.summaryValue, { color: theme.colors.error }]}>
            {Utils.RupeesDisplay(totals.outstandingAmount)}
          </Text>
        </View>
      </View>
    </View>
  );

  // ─── Render ────────────────────────────────────────────────────────────────────
  return (
    <View style={[CommonStyles.screenContainer, { paddingBottom: insets.bottom }]}>
      <PageContainer title={l?.accounts_receivable || 'Accounts Receivable'}>
        <CommonDataTable
          gridName="AccountsReceivableReport"
          data={reportData}
          totalRecords={reportData.length}
          loading={isLoading}
          refreshing={isLoading}
          onRefresh={handleRefresh}
          gridColumns={columns}
          keyExtractor={(item: any, index: number) => String(item.invoice_id ?? index)}
          searchValue={searchValue}
          onSearchChange={handleSearchChange}
          searchPlaceholder={c?.search || 'Search...'}
          showNewButton={false}
          showFilter
          filterActive={isFilterActive}
          onFilterPress={() => setFilterVisible(true)}
          onClearFilter={() => setFilter((prev) => ({ ...prev, company_id: null, start_date: firstDay, end_date: lastDay }))}
          downloadExcel={hasPermission(permissionModule.ACCOUNT_RECEIVABLE, permissionActions.EXPORT)}
          onDownloadExcel={handleDownloadExcel}
          showDateRange
          startDate={filter.start_date}
          endDate={filter.end_date}
          onDateRangeApply={handleDateRangeApply}
          onDateRangeReset={handleDateRangeReset}
          fyId={filter.fy_id}
          renderCard={(item: any, index: number, parsedConfig: any) => {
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
                title={item.invoice_no}
                subtitle={isFieldVisible(columns[3]) ? item.customer_name : undefined}
                fields={cardFields}
              />
            );
          }}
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
