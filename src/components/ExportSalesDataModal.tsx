import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import moment from 'moment';
import Toast from 'react-native-toast-message';

import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import CustomMultiSelect from '@components/CustomMultiSelect';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import { AppText as Text } from '@components/AppText';
import { AppDispatch, RootState, currentScreenLangData, userTheme } from '@store';
import { getDefaultCompany, user_company, user_company_loading } from '@screens/user/userSlice';
import { fetchAllStores, selectStoresLoading, selectStoresRaw } from '@screens/store/storeSlice';
import { fetchSalesStatus, selectSalesStatus } from '@screens/salesOrder/salesOrderSlice';
import reportService from '@screens/reports/reportService';
import {
  arrayBufferToBase64,
  extractBinaryApiError,
  saveOrShareExcelBase64,
} from '@constants/exportUtils';

interface ExportSalesDataModalProps {
  visible: boolean;
  onClose: () => void;
}

const DEFAULT_STATUS_IDS = [5];

const ExportSalesDataModal: React.FC<ExportSalesDataModalProps> = ({ visible, onClose }) => {
  const dispatch = useDispatch<AppDispatch>();
  const authUser = useSelector((state: RootState) => state.auth.user);
  const selectedTheme = useSelector(userTheme);

  const l = useSelector(currentScreenLangData('layout')) || {};
  const c = useSelector(currentScreenLangData('common')) || {};
  const s = useSelector(currentScreenLangData('sales')) || {};

  const companies = useSelector(user_company) || [];
  const companiesLoading = useSelector(user_company_loading);
  const stores = useSelector(selectStoresRaw) || [];
  const storesLoading = useSelector(selectStoresLoading);
  const rawStatuses = useSelector(selectSalesStatus) || [];

  const [companyId, setCompanyId] = useState<number | string | null>(null);
  const [storeId, setStoreId] = useState<number | string | null>(null);
  const [startDate, setStartDate] = useState<string>(moment().startOf('month').format('YYYY-MM-DD'));
  const [endDate, setEndDate] = useState<string>(moment().endOf('month').format('YYYY-MM-DD'));
  const [statusIds, setStatusIds] = useState<number[]>(DEFAULT_STATUS_IDS);
  const [isExporting, setIsExporting] = useState(false);

  const statusesInitializedRef = useRef(false);

  useEffect(() => {
    if (!visible) return;
    statusesInitializedRef.current = false;
    setStartDate(moment().startOf('month').format('YYYY-MM-DD'));
    setEndDate(moment().endOf('month').format('YYYY-MM-DD'));
    setStatusIds(DEFAULT_STATUS_IDS);

    dispatch(getDefaultCompany());
    dispatch(fetchAllStores());
    dispatch(fetchSalesStatus());
  }, [visible, dispatch]);

  const companyOptions = useMemo(
    () =>
      (Array.isArray(companies) ? companies : []).map((comp: any) => ({
        label: comp.company_name,
        value: comp.company_id,
      })),
    [companies]
  );

  // Pick default company (or first company) without adding an "All" option.
  useEffect(() => {
    if (!visible || companyOptions.length === 0) return;

    const currentStillValid = companyOptions.some((opt) => String(opt.value) === String(companyId));
    if (currentStillValid) return;

    const defaultMatch = companyOptions.find(
      (opt) => authUser?.default_company_id != null && String(opt.value) === String(authUser.default_company_id)
    );
    setCompanyId(defaultMatch ? defaultMatch.value : companyOptions[0].value);
  }, [visible, companyOptions, companyId, authUser?.default_company_id]);

  const storeOptions = useMemo(() => {
    if (companyId == null) return [];
    return (Array.isArray(stores) ? stores : [])
      .filter((st: any) => String(st.company_id) === String(companyId))
      .map((st: any) => ({
        label: st.store_name,
        value: st.store_id,
      }));
  }, [stores, companyId]);

  // Filter stores by selected company and default to user's default store (or first store), no "All" option.
  useEffect(() => {
    if (!visible) return;
    if (storeOptions.length === 0) {
      setStoreId(null);
      return;
    }

    const currentStillValid = storeOptions.some((opt) => String(opt.value) === String(storeId));
    if (currentStillValid) return;

    const defaultStoreMatch = storeOptions.find(
      (opt) => authUser?.default_store_id != null && String(opt.value) === String(authUser.default_store_id)
    );
    setStoreId(defaultStoreMatch ? defaultStoreMatch.value : storeOptions[0].value);
  }, [visible, storeOptions, storeId, authUser?.default_store_id]);

  const statusOptions = useMemo(() => {
    const list = Array.isArray(rawStatuses) ? [...rawStatuses] : [];
    const sequenced = list.filter((r: any) => r?.config?.sequence !== undefined);
    const nonSequenced = list.filter((r: any) => r?.config?.sequence === undefined);
    sequenced.sort((a: any, b: any) => (a?.config?.sequence || 0) - (b?.config?.sequence || 0));

    return [...sequenced, ...nonSequenced].map((st: any) => ({
      label: st.so_status_name,
      value: Number(st.so_status_id),
    }));
  }, [rawStatuses]);

  // Intersect default [3, 4, 5] with actual loaded statuses once statuses arrive.
  useEffect(() => {
    if (!visible || statusesInitializedRef.current || statusOptions.length === 0) return;
    const availableIds = new Set(statusOptions.map((opt) => opt.value));
    const defaultsPresent = DEFAULT_STATUS_IDS.filter((id) => availableIds.has(id));
    setStatusIds(defaultsPresent.length > 0 ? defaultsPresent : statusOptions.map((opt) => opt.value));
    statusesInitializedRef.current = true;
  }, [visible, statusOptions]);

  const dateRangeError = useMemo(() => {
    if (!startDate || !endDate) return c.required || 'Start and end date are required';
    if (moment(startDate).isAfter(moment(endDate), 'day')) {
      return c.invalid_date_range || 'Start date cannot be after end date';
    }
    return '';
  }, [startDate, endDate, c]);

  const canSubmit = !!(
    companyId != null &&
    storeId != null &&
    startDate &&
    endDate &&
    !dateRangeError &&
    statusIds.length > 0 &&
    !isExporting
  );

  const applyPreset = (preset: 'today' | 'this_month' | 'last_month') => {
    if (preset === 'today') {
      const today = moment().format('YYYY-MM-DD');
      setStartDate(today);
      setEndDate(today);
    } else if (preset === 'this_month') {
      setStartDate(moment().startOf('month').format('YYYY-MM-DD'));
      setEndDate(moment().endOf('month').format('YYYY-MM-DD'));
    } else {
      const prev = moment().subtract(1, 'month');
      setStartDate(prev.clone().startOf('month').format('YYYY-MM-DD'));
      setEndDate(prev.clone().endOf('month').format('YYYY-MM-DD'));
    }
  };

  const handleExport = async () => {
    if (!canSubmit || companyId == null || storeId == null) return;

    setIsExporting(true);
    try {
      const { buffer, fileName } = await reportService.exportSalesTallyExcel({
        company_id: companyId,
        store_id: storeId,
        start_date: startDate,
        end_date: endDate,
        so_status_ids: statusIds,
      });

      const base64Data = arrayBufferToBase64(buffer);
      await saveOrShareExcelBase64(base64Data, fileName);
      onClose();
    } catch (error: any) {
      const msg = extractBinaryApiError(error, 'Failed to export sales data');
      Toast.show({
        type: 'error',
        text1: l.export_sales_data || 'Export Sales Data',
        text2: msg,
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <BottomModal
      visible={visible}
      onHide={onClose}
      onCancel={onClose}
      onSubmit={handleExport}
      loading={isExporting}
      submitDisabled={!canSubmit}
      title={l.export_sales_data || 'Export Sales Data'}
      submitLabel={l.export_excel || 'Export Excel'}
      cancelLabel={c.cancel || 'Cancel'}
    >
      <View style={styles.container}>
        <CustomDropdown
          label={c.company || 'Company'}
          placeholder={c.select_company || 'Select Company'}
          options={companyOptions}
          value={companyId}
          onSelect={(val) => {
            setCompanyId(val);
            setStoreId(null);
          }}
          loading={companiesLoading}
          searchable
        />

        <CustomDropdown
          label={c.store || 'Store'}
          placeholder={c.select_store || 'Select Store'}
          options={storeOptions}
          value={storeId}
          onSelect={(val) => setStoreId(val)}
          loading={storesLoading}
          disabled={companyId == null}
          searchable
          error={companyId != null && !storesLoading && storeOptions.length === 0 ? 'No stores available for this company' : ''}
        />

        <View style={styles.presetRow}>
          <Text style={styles.sectionLabel}>{s.so_date || 'SO Date Range'}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presetChips}>
            {[
              { key: 'today' as const, label: c.today || 'Today' },
              { key: 'this_month' as const, label: c.this_month || 'This Month' },
              { key: 'last_month' as const, label: c.last_month || 'Last Month' },
            ].map((chip) => (
              <TouchableOpacity
                key={chip.key}
                style={[styles.presetChip, { borderColor: `${selectedTheme.primary}55`, backgroundColor: `${selectedTheme.primary}10` }]}
                onPress={() => applyPreset(chip.key)}
                activeOpacity={0.75}
              >
                <Text style={[styles.presetChipText, { color: selectedTheme.primary }]}>{chip.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.dateRow}>
          <View style={styles.dateCol}>
            <SimpliDateTimePicker
              label={l.so_start_date || 'SO Start Date'}
              value={startDate}
              onChange={setStartDate}
              mode="date"
              maximumDate={endDate ? moment(endDate).toDate() : undefined}
            />
          </View>
          <View style={styles.dateCol}>
            <SimpliDateTimePicker
              label={l.so_end_date || 'SO End Date'}
              value={endDate}
              onChange={setEndDate}
              mode="date"
              minimumDate={startDate ? moment(startDate).toDate() : undefined}
            />
          </View>
        </View>
        {!!dateRangeError && <Text style={styles.errorText}>{dateRangeError}</Text>}

        <CustomMultiSelect
          label={c.status || 'Order Status'}
          placeholder={l.select_order_status || 'Select Order Status'}
          options={statusOptions}
          value={statusIds}
          onSelect={(vals) => setStatusIds(vals.map((v) => Number(v)))}
          searchable
          error={statusIds.length === 0 ? 'Select at least one status' : ''}
        />

        <View style={styles.infoBox}>
          <MaterialCommunityIcons name="information-outline" size={18} color="#1D4ED8" style={styles.infoIcon} />
          <Text style={styles.infoText}>
            Filters apply by SO Date. Exported Excel includes the Tally voucher data sheet and an Information sheet explaining each column.
          </Text>
        </View>
      </View>
    </BottomModal>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 4,
    gap: 10,
  },
  presetRow: {
    marginTop: 2,
    gap: 6,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  presetChips: {
    flexDirection: 'row',
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
  },
  presetChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  dateRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dateCol: {
    flex: 1,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    marginTop: -4,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 8,
    padding: 10,
    gap: 8,
    marginTop: 4,
  },
  infoIcon: {
    marginTop: 1,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: '#1E40AF',
    lineHeight: 17,
  },
});

export default ExportSalesDataModal;
