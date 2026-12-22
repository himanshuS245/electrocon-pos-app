import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppText as Text } from '@components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PageContainer from '@components/PageContainer';
import CommonDataTable, { GridField } from '@components/CommonDataTable';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import { PartyOutstandingSummaryUI } from '@components/Partysummary/PartyOutstandingSummaryUI';
import { AppDispatch, currentScreenLangData } from '@store';
import { theme } from '@theme';
import { Utils } from '@/src/services';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
import { CommonStyles } from '@/src/styles/common-styles';
import { getDefaultCompany, user_company } from '@screens/user/userSlice';
import {
  getVendorOutstandingList,
  voData,
  voLoading,
} from './accountReportSlice';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@screens/financial_year/financialYearSlice';
import { GetPendingVendorAmount, GetVendorPaymentHistory } from '../coa/coaSlice';
import { getAllVendors, vendors_list } from '../../vendor/vendorSlice';
import { exportToExcel } from '@/src/constants/exportUtils';

const today = new Date();
const firstDay = Utils.DateFormate(new Date(today.getFullYear(), today.getMonth(), 1), 'YYYY-MM-DD');
const lastDay = Utils.DateFormate(new Date(today.getFullYear(), today.getMonth() + 1, 0), 'YYYY-MM-DD');

const INITIAL_FILTER = {
  pageSize: 0, // No pagination
  sortColumn: 'last_purchase_date',
  orderBy: 'desc',
  searchValue: '',
  company_id: null as null | number,
  vendor_id: null as null | number,
  fy_id: null as null | number,
  start_date: firstDay,
  end_date: lastDay,
};

export default function VendorOutstandingReportScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const insets = useSafeAreaInsets();
  const t = useSelector(currentScreenLangData('account_reports'));
  const t_ven = useSelector(currentScreenLangData('vendor_outstanding'));
  const c = useSelector(currentScreenLangData('common'));

  const companies = useSelector(user_company) || [];
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];
  const reportData = useSelector(voData) || [];
  const isLoading = useSelector(voLoading);
  const vendors = useSelector(vendors_list) || [];

  const [searchValue, setSearchValue] = useState('');
  const [filterVisible, setFilterVisible] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [filter, setFilter] = useState({ ...INITIAL_FILTER });
  const [modalFilter, setModalFilter] = useState({ ...INITIAL_FILTER });

  const [partyAmountData, setPartyAmountData] = useState<any>(null);
  const [paymentHistory, setPaymentHistory] = useState<any[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ─── Fetch report ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!filter.fy_id) return;
    dispatch(getVendorOutstandingList(filter));
  }, [filter]);

  // ─── Fetch vendors ────────────────────────────────────────────────────────────
  useEffect(() => {
    dispatch(getAllVendors());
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
    const totalPurchase = rows.reduce((acc: number, r: any) => acc + Number(r.total_purchase || 0), 0);
    const totalPaid = rows.reduce((acc: number, r: any) => acc + Number(r.total_paid || 0), 0);
    const totalOutstanding = rows.reduce((acc: number, r: any) => acc + Number(r.total_outstanding || 0), 0);
    return { totalPurchase, totalPaid, totalOutstanding };
  }, [reportData]);

  // ─── Columns ─────────────────────────────────────────────────────────────────
  const columns: GridField[] = [
    { field: 'vendor_name', header: t?.vendor_name || 'Vendor Name', isTitle: true, required: true },
    { field: 'phone_no', header: t?.phone_no || 'Phone No' },
    { field: 'fy_name', header: c?.financial_year || 'Financial Year' },
    {
      field: 'total_purchase',
      header: t?.total_purchase || 'Total Purchase',
      body: (item: any) => Utils.RupeesDisplay(item.total_purchase || 0),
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
    if (!rowData?.vendor_id) return;
    setDetailLoading(true);
    setDetailVisible(true);

    try {
      const res = await dispatch(GetPendingVendorAmount({
        id: rowData.vendor_id,
        type: "GRN",
        company_id: filter.company_id
      }));

      const response = await dispatch(GetVendorPaymentHistory({
        id: rowData.vendor_id,
        company_id: filter.company_id
      }));

      if (res.payload) {
        const normalized = (res.payload as any)?.data ?? res.payload;
        const history = (response.payload as any)?.data ?? response.payload;
        setPartyAmountData(normalized);
        setPaymentHistory(history);
      }
    } catch (error) {
      console.error("Failed to fetch vendor details", error);
    } finally {
      setDetailLoading(false);
    }
  };

  // ─── Excel export ──────────────────────────────────────────────────────────────
  const handleDownloadExcel = () => {
    const data = [...reportData];

    // Append summary row
    data.push({
      vendor_name: t?.total || 'Total',
      total_purchase: totals.totalPurchase,
      total_paid: totals.totalPaid,
      total_outstanding: totals.totalOutstanding,
    } as any);

    exportToExcel(data, columns, 'Vendor_Outstanding_Report');
  };

  // ─── Refresh ────────────────────────────────────────────────────────────────────
  const handleRefresh = () => {
    setSearchValue('');
    const firstFy = fyOptions.length > 0 ? fyOptions[0].fy_id : null;
    setFilter({ ...INITIAL_FILTER, fy_id: firstFy });
  };

  const isFilterActive = !!(filter.company_id || filter.vendor_id || filter.fy_id);

  // ─── Summary footer ────────────────────────────────────────────────────────────
  const SummaryFooter = () => (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{t?.total || 'Total'}</Text>
      <View style={styles.summaryValues}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryKey}>{t?.total_purchase || 'Purchase'}</Text>
          <Text style={styles.summaryValue}>{Utils.RupeesDisplay(totals.totalPurchase)}</Text>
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
      <PageContainer title={t?.vendor_outstanding || 'Vendor Outstanding'}>
        <CommonDataTable
          gridName="VendorOutstandingReport"
          data={reportData}
          totalRecords={reportData.length}
          loading={isLoading}
          refreshing={isLoading}
          onRefresh={handleRefresh}
          gridColumns={columns}
          keyExtractor={(item: any, index: number) => String(item.vendor_id ?? index)}
          searchValue={searchValue}
          onSearchChange={handleSearchChange}
          searchPlaceholder={c?.search || 'Search...'}
          showNewButton={false}
          showFilter
          filterActive={isFilterActive}
          onFilterPress={() => setFilterVisible(true)}
          onClearFilter={() => {
            setFilter((prev) => ({ ...prev, company_id: null, vendor_id: null, fy_id: null, start_date: firstDay, end_date: lastDay }));
            setModalFilter((prev) => ({ ...prev, company_id: null, vendor_id: null, fy_id: null, start_date: firstDay, end_date: lastDay }));
          }}
          showDateRange={true}
          startDate={filter.start_date}
          endDate={filter.end_date}
          onDateRangeApply={(start, end) => setFilter(prev => ({ ...prev, start_date: start, end_date: end }))}
          onDateRangeReset={() => setFilter(prev => ({ ...prev, start_date: null, end_date: null }))}
          fyId={filter.fy_id}
          downloadExcel={hasPermission(permissionModule.VENDOR_OUTSTANDING_REPORT, permissionActions.EXPORT)}
          onDownloadExcel={handleDownloadExcel}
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
          <CustomDropdown
            label={t?.select_vendor || 'Select Vendor'}
            options={vendors}
            value={modalFilter.vendor_id}
            onSelect={(val: any) =>
              setModalFilter((prev) => ({ ...prev, vendor_id: val ?? null }))
            }
            optionLabel="vendor_name"
            optionValue="vendor_id"
            searchable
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

      {/* ─── Detail Modal ─────────────────────────────────────────────── */}
      <BottomModal
        visible={detailVisible}
        onHide={() => setDetailVisible(false)}
        title={t_ven?.sidebar_title || 'Vendor Outstanding Summary'}
        showFooter={false}
      >
        {detailLoading ? (
          <View style={{ padding: 20, alignItems: 'center' }}>
            <Text>Loading details...</Text>
          </View>
        ) : (
          <PartyOutstandingSummaryUI
            type="GRN"
            data={partyAmountData}
            paymentHistory={paymentHistory}
            label={t_ven?.summary || 'Summary'}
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
});
