import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import { getPayableGstReport, payableGstData, payableGstLoading, payableGstRecords } from './reportSlice';
import { getAllVendors, vendors_list } from '@screens/vendor/vendorSlice';
import { useFocusEffect } from 'expo-router';
import CommonDataTable from '@components/CommonDataTable';
import { Utils } from '@constants/utils';
import PageContainer from '@components/PageContainer';
import { exportToExcel } from '@constants/exportUtils';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import CustomDropdown from '@components/CustomDropdown';
import { View, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import BottomModal from '@components/BottomModal';
import { GetGrnDistinct, grn_distinct } from '@screens/grn/grnSlice';
import { theme } from '@theme';
import { AppText as Text } from '@components/AppText';
import { fetchFinancialYearDropdown, selectFinancialYearDropdown } from '@screens/financial_year/financialYearSlice';

const PayableGstReportScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('reports'));
  const common = useSelector(currentScreenLangData('common'));
  const data = useSelector(payableGstData);
  const isLoading = useSelector(payableGstLoading);
  const totalRecords = useSelector(payableGstRecords);
  const vendors = useSelector(vendors_list);
  const grnList = useSelector(grn_distinct) || [];
  const fyOptions = useSelector(selectFinancialYearDropdown) || [];

  const grnOptions = React.useMemo(
    () => grnList.map(grn => ({
      label: grn.company_name ? `${grn.company_name} - ${grn.grn_number}` : grn.grn_number,
      value: grn.grn_id
    })),
    [grnList]
  );

  const [pagination, setPagination] = useState({
    ...DEFAULT_PAGINATION,
    pageSize: 25,
    start_date: null as string | null,
    end_date: null as string | null,
    store_id: null as string | null,
    vendor_id: null as string | null,
    grn_id: null as number | null,
    fy_id: null as number | null,
  });

  const [filterVisible, setFilterVisible] = useState(false);
  const [tempFilters, setTempFilters] = useState({
    start_date: null as string | null,
    end_date: null as string | null,
    vendor_id: null as string | null,
    grn_id: null as number | null,
    fy_id: null as number | null,
  });

  const applyFilters = () => {
    setPagination(prev => ({ ...prev, ...tempFilters, pageIndex: 1 }));
    setFilterVisible(false);
  };

  const clearFilters = () => {
    const defaultFy = fyOptions.length > 0 ? (fyOptions[0] as any).fy_id : null;
    const cleared = {
      start_date: null,
      end_date: null,
      vendor_id: null,
      grn_id: null,
    };
    setTempFilters(prev => ({ ...prev, ...cleared, fy_id: defaultFy }));
    setPagination(prev => ({ ...prev, ...cleared, fy_id: defaultFy, pageIndex: 1 }));
    setFilterVisible(false);
  };

  const isFilterActive = !!(
    pagination.searchValue ||
    pagination.start_date ||
    pagination.vendor_id ||
    pagination.grn_id ||
    pagination.fy_id
  );

  const loadMetadata = useCallback(async () => {
    dispatch(setGlobalLoading(true));
    try {
      await Promise.all([
        dispatch(getAllVendors()),
        dispatch(GetGrnDistinct('')),
        dispatch(fetchFinancialYearDropdown()),
      ]);
    } finally {
      dispatch(setGlobalLoading(false));
    }
  }, [dispatch]);

  useFocusEffect(
    useCallback(() => {
      loadMetadata();
    }, [loadMetadata])
  );

  const loadData = useCallback(async () => {
    if (!pagination.fy_id) return;
    await dispatch(getPayableGstReport(pagination));
  }, [dispatch, pagination]);

  useEffect(() => {
    if (fyOptions.length > 0 && !pagination.fy_id) {
      setPagination(prev => ({ ...prev, fy_id: fyOptions[0].fy_id }));
      setTempFilters(prev => ({ ...prev, fy_id: fyOptions[0].fy_id }));
    }
  }, [fyOptions, pagination.fy_id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const columns = [
    { field: 'gstin', header: t.vendor_gstin },
    { field: 'vendor_name', header: t.vendor_name, required: true, isSubtitle: true },
    { field: 'grn_number', header: t.invoice_no, required: true, isTitle: true },
    { field: 'fy_name', header: common.financial_year || 'Financial Year' },
    {
      field: 'grn_date',
      header: t.invoice_date,
      body: (rowData: any) => Utils.DateFormate(rowData?.grn_date, "DD-MM-YYYY")
    },
    {
      field: 'grn_sub_total',
      header: t.invoice_value,
      body: (rowData: any) => Utils.RupeesDisplay(rowData?.grn_sub_total)
    },
    {
      field: 'grn_total_price',
      header: t.taxable_value,
      body: (rowData: any) => Utils.RupeesDisplay(rowData?.grn_total_price)
    },
    {
      field: 'total_cgst_amt',
      header: t.cgst,
      body: (rowData: any) => Utils.RupeesDisplay(rowData?.total_cgst_amt)
    },
    {
      field: 'total_sgst_amt',
      header: t.sgst,
      body: (rowData: any) => Utils.RupeesDisplay(rowData?.total_sgst_amt)
    },
    {
      field: 'total_igst_amt',
      header: t.igst,
      body: (rowData: any) => Utils.RupeesDisplay(rowData?.total_igst_amt)
    },
    {
      field: 'total_tax',
      header: t.total_tax,
      body: (rowData: any) => Utils.RupeesDisplay(
        Number(rowData?.total_igst_amt || 0) +
        Number(rowData?.total_cgst_amt || 0) +
        Number(rowData?.total_sgst_amt || 0)
      )
    },
    { field: 'created_by_name', header: t.created_by },
    {
      field: 'created_on',
      header: t.created_at,
      body: (rowData: any) => Utils.DateFormate(rowData.created_on)
    },
  ];

  return (
    <PageContainer title={t.payable_gst_report}>
      <CommonDataTable
        gridName={GRID_NAMES.PAYABLE_GST_REPORT}
        data={data}
        totalRecords={totalRecords}
        loading={isLoading}
        gridColumns={columns}
        pagination={{
          pageIndex: pagination.pageIndex,
          pageSize: pagination.pageSize,
        }}
        onPageChange={(page) => setPagination(prev => ({ ...prev, pageIndex: page }))}
        onSearchChange={(val) => setPagination(prev => ({ ...prev, searchValue: val, pageIndex: 1 }))}
        searchValue={pagination.searchValue}
        showDateRange={true}
        startDate={pagination.start_date}
        endDate={pagination.end_date}
        onDateRangeApply={(start, end) => setPagination(prev => ({ ...prev, start_date: start, end_date: end, pageIndex: 1 }))}
        onDateRangeReset={() => setPagination(prev => ({ ...prev, start_date: null, end_date: null, pageIndex: 1 }))}
        showFilter={true}
        onFilterPress={() => {
          setTempFilters({
            start_date: pagination.start_date,
            end_date: pagination.end_date,
            vendor_id: pagination.vendor_id,
            grn_id: pagination.grn_id,
            fy_id: pagination.fy_id,
          });
          setFilterVisible(true);
        }}
        filterActive={isFilterActive}
        onClearFilter={clearFilters}
        refreshing={isLoading}
        onRefresh={loadData}
        showStoreFilter={true}
        selectedStoreId={pagination.store_id}
        onStoreChange={(val) => setPagination(prev => ({ ...prev, store_id: val, pageIndex: 1 }))}
        downloadExcel={true}
        onDownloadExcel={() => exportToExcel(data, columns, 'Payable_GST_Report')}
      />

      <BottomModal
        visible={filterVisible}
        onHide={() => setFilterVisible(false)}
        title={common.filter || 'Filters'}
        showFooter={false}
      >
        <CustomDropdown
          label={common?.financial_year || 'Financial Year'}
          options={fyOptions.map((fy: any) => ({ label: fy.fy_name, value: fy.fy_id }))}
          value={tempFilters.fy_id}
          onChange={(val) => setTempFilters(prev => ({ ...prev, fy_id: val }))}
          placeholder={common.select_fy || 'Select FY'}
          searchable
        />

        <View style={{ marginTop: 16 }}>
          <CustomDropdown
            label={t.grn_number || 'GRN Number'}
            options={grnOptions || []}
            optionLabel="label"
            optionValue="value"
            value={tempFilters.grn_id}
            onChange={(val) => setTempFilters(prev => ({ ...prev, grn_id: val }))}
            placeholder={t.select_grn || 'Select GRN'}
            searchable
          />
        </View>

        <View style={{ marginTop: 16 }}>
          <CustomDropdown
            label={t.vendor || 'Vendor'}
            options={vendors || []}
            optionLabel="vendor_name"
            optionValue="vendor_id"
            value={tempFilters.vendor_id}
            onChange={(val) => setTempFilters(prev => ({ ...prev, vendor_id: val }))}
            placeholder={t.select_vendor || 'Select Vendor'}
            searchable
          />
        </View>

        <View style={styles.modalFooter}>
          <TouchableOpacity
            style={[styles.modalBtn, styles.modalBtnCancel]}
            onPress={clearFilters}
          >
            <Text style={styles.modalBtnCancelText}>{common?.reset || 'Reset'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modalBtn, styles.modalBtnSubmit]}
            onPress={applyFilters}
          >
            <Text style={styles.modalBtnSubmitText}>{common?.apply || 'Apply'}</Text>
          </TouchableOpacity>
        </View>
      </BottomModal>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    justifyContent: 'space-between'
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

export default PayableGstReportScreen;
