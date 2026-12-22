import React, { useEffect, useState, useMemo } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import PageContainer from '@components/PageContainer';
import CustomDropdown from '@components/CustomDropdown';
import { TextInput } from 'react-native-paper';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '@theme';

import { AppDispatch, currentScreenLangData } from '@store';
import { setGlobalLoading } from '@store/slices/themeSlice';
import { Utils } from '@/src/services';
import { hasPermission } from '@/src/helpers/permission-helper';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
import { CommonStyles } from '@/src/styles/common-styles';
import POSButton from '@components/POSButton';
import { journalVoucherTypeOptions } from '@/src/constants/common-constants';
import JournalEntryModal from './components/JournalEntryModal';
import JournalActivityModal from './components/JournalActivityModal';

import { companies, getAllCompany } from '@/src/screens/company/companySlice';
import { getDefaultCompanyGstin } from '@/src/hooks/useGSTINVerifier';
import { accountsList, fetchAllAccountsForCompany } from '@/src/screens/accounts/coa/coaSlice';
import { getAllVendors } from '@/src/screens/vendor/vendorSlice';
import { fetchCustomers } from '@/src/screens/customer/customerSlice';
import { getActiveCommissionPersons } from '@/src/screens/commission_person/commissionPersonSlice';
import {
  CreateJournalVoucher,
  GetJournalVoucherDetails,
  UpdateJournalVoucherDetails,
  clearJournalVoucherDataLocally,
} from './journal_voucherSlice';
import Badge from '@components/Badge';

export default function JournalVoucherFormScreen() {
  const params = useLocalSearchParams();
  const {
    id,
    mode,
    prefill,
    voucher_type: pfVoucherType,
    company_id: pfCompanyId,
    narration: pfNarration,
    party_type: pfPartyType,
    party_id: pfPartyId,
    party_name: pfPartyName,
    debit_amount: pfDebitAmount,
  } = params as any;

  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const t = useSelector(currentScreenLangData('journal_voucher')) as any;
  const c = useSelector(currentScreenLangData('common')) as any;
  const l = useSelector(currentScreenLangData('layout')) as any;

  const companiesData = useSelector(companies);
  const accountsData = useSelector(accountsList) || [];

  const [jvData, setJvData] = useState<any>(null);
  const [journalRows, setJournalRows] = useState<any[]>([]);
  const [entryModalVisible, setEntryModalVisible] = useState(false);
  const [activityModalVisible, setActivityModalVisible] = useState(false);
  const [editingRowIndex, setEditingRowIndex] = useState<number | null>(null);

  const journalId = Array.isArray(id) ? id[0] : id;
  const isView = mode === 'view';
  const isNew = !journalId || journalId === '0';

  const canEdit = isNew || (jvData?.journal?.config?.editable && !isView);
  const canAddEdit = hasPermission(permissionModule.JOURNAL_VOUCHER, permissionActions.ADD) || hasPermission(permissionModule.JOURNAL_VOUCHER, permissionActions.EDIT);

  const validationSchema = Yup.object().shape({
    voucher_type: Yup.string().required('Voucher type is required'),
    company_id: Yup.mixed().required('Company is required'),
    gstin: Yup.string().nullable().notRequired(),
    narration: Yup.string().required('Narration is required'),
  });

  const formik = useFormik({
    initialValues: {
      voucher_type: !isNew ? jvData?.journal?.voucher_type : (prefill === '1' && pfVoucherType ? (pfVoucherType as string) : ''),
      company_id: !isNew ? jvData?.journal?.company_id : (prefill === '1' && pfCompanyId ? (isNaN(Number(pfCompanyId)) ? pfCompanyId : Number(pfCompanyId)) : ''),
      gstin: !isNew
        ? (jvData?.journal?.gstin || getDefaultCompanyGstin(companiesData?.find((c: any) => c.company_id === jvData?.journal?.company_id)))
        : getDefaultCompanyGstin(companiesData?.find((c: any) => c.company_id == pfCompanyId)),
      posting_date: !isNew ? (jvData?.journal?.posting_date ? Utils.DateFormate(new Date(jvData?.journal?.posting_date), 'YYYY-MM-DD') : Utils.DateFormate(new Date(), 'YYYY-MM-DD')) : Utils.DateFormate(new Date(), 'YYYY-MM-DD'),
      narration: !isNew ? jvData?.journal?.narration : (prefill === '1' && pfNarration ? (pfNarration as string) : ''),
    },
    enableReinitialize: true,
    validationSchema,
    onSubmit: (values) => handleSubmitForm(values),
  });

  useEffect(() => {
    dispatch(getAllCompany());
    dispatch(getAllVendors());
    dispatch(fetchCustomers());
  }, [dispatch]);

  // Handle prefill parameters (e.g. from Pay Now action in Commission Outstanding Report)
  useEffect(() => {
    if (isNew && prefill === '1') {
      if (pfVoucherType) formik.setFieldValue('voucher_type', pfVoucherType);
      if (pfCompanyId) {
        const parsedCid = isNaN(Number(pfCompanyId)) ? pfCompanyId : Number(pfCompanyId);
        formik.setFieldValue('company_id', parsedCid);
        const selectedCompany = companiesData?.find((c: any) => c.company_id == parsedCid);
        const defaultGstin = getDefaultCompanyGstin(selectedCompany);
        if (defaultGstin) {
          formik.setFieldValue('gstin', defaultGstin);
        }
        dispatch(fetchAllAccountsForCompany({ company_id: parsedCid, status: 2 }));
        dispatch(getActiveCommissionPersons(parsedCid));
      }
      if (pfNarration) formik.setFieldValue('narration', pfNarration);

      if (pfPartyId || pfPartyName || pfDebitAmount) {
        setJournalRows([
          {
            account_id: '',
            account_name: '',
            account_number: '',
            party_type: pfPartyType || 'commission_person',
            party_id: isNaN(Number(pfPartyId)) ? pfPartyId : Number(pfPartyId),
            party_name: pfPartyName || '',
            debit: pfDebitAmount ? String(pfDebitAmount) : '',
            credit: '',
            reference_no: '',
            reference_date: new Date(),
          }
        ]);
      }
    }
  }, [isNew, prefill, pfVoucherType, pfCompanyId, pfNarration, pfPartyType, pfPartyId, pfPartyName, pfDebitAmount]);

  // Auto-assign account_id to prefilled rows once accountsData is available
  useEffect(() => {
    if (accountsData?.length > 0 && journalRows?.length > 0) {
      let hasChanges = false;
      const updatedRows = journalRows.map((row) => {
        if (!row.account_id) {
          let matchedAccount = null;
          if (row.party_type === 'commission_person') {
            matchedAccount = accountsData.find((a: any) =>
              a.account_name?.toLowerCase()?.includes('commission')
            );
          }
          if (!matchedAccount) {
            matchedAccount = accountsData[0];
          }

          if (matchedAccount) {
            hasChanges = true;
            return {
              ...row,
              account_id: matchedAccount.account_id,
              account_name: matchedAccount.account_name,
              account_number: matchedAccount.account_number || '',
            };
          }
        }
        return row;
      });

      if (hasChanges) {
        setJournalRows(updatedRows);
      }
    }
  }, [accountsData, journalRows]);

  // Auto-select default company & Financial Year for new Journal Voucher when no prefill is provided
  useEffect(() => {
    if (isNew && prefill !== '1' && companiesData?.length > 0 && !formik.values.company_id) {
      const defaultCompany = companiesData.find((co: any) => co.is_default) || companiesData[0];
      if (defaultCompany) {
        const companyId = defaultCompany.company_id;
        formik.setFieldValue('company_id', companyId);
        formik.setFieldValue('gstin', getDefaultCompanyGstin(defaultCompany));
        dispatch(fetchAllAccountsForCompany({ company_id: companyId, status: 2 }));
        dispatch(getActiveCommissionPersons(companyId));
      }
    }
  }, [isNew, prefill, companiesData, formik.values.company_id, dispatch]);

  useEffect(() => {
    const fetchJVData = async () => {
      dispatch(setGlobalLoading(true));
      const res = await dispatch(GetJournalVoucherDetails(journalId));
      if (GetJournalVoucherDetails.fulfilled.match(res)) {
        const data = res.payload.data;
        if (data?.journal?.company_id) {
          dispatch(fetchAllAccountsForCompany({ company_id: data.journal.company_id, status: 2 }));
          dispatch(getActiveCommissionPersons(data.journal.company_id));
        }
        setJvData(data);
        dispatch(clearJournalVoucherDataLocally());
      }
      dispatch(setGlobalLoading(false));
    };

    if (!isNew) {
      fetchJVData();
    }
  }, [dispatch, isNew, journalId]);

  useEffect(() => {
    if (!isNew && jvData?.journal?.company_id && companiesData?.length > 0) {
      const companyId = jvData.journal.company_id;
      const selectedCompany = companiesData.find((c: any) => c.company_id === companyId);
      const resolvedGstin = jvData?.journal?.gstin || getDefaultCompanyGstin(selectedCompany);
      if (resolvedGstin) {
        formik.setFieldValue('gstin', resolvedGstin);
      }
    }
  }, [jvData, companiesData]);

  useEffect(() => {
    if (jvData?.items?.length > 0) {
      const mappedItems = jvData.items.map((item: any) => ({
        account_id: item.account_id || '',
        account_name: item.account_name || '',
        account_number: item.account_number || '',
        party_type: item.party_type || '',
        party_id: item.party_id || '',
        party_name: item.party_name || '',
        debit: item.debit ? Number(item.debit).toString() : '',
        credit: item.credit ? Number(item.credit).toString() : '',
        reference_no: item.reference_no || '',
        reference_date: item.reference_date ? new Date(item.reference_date) : new Date(),
      }));
      setJournalRows(mappedItems);
    }
  }, [jvData]);

  const summary = useMemo(() => {
    let debit = 0, credit = 0;
    journalRows.forEach(row => {
      debit += Number(row.debit) || 0;
      credit += Number(row.credit) || 0;
    });
    return { debit, credit };
  }, [journalRows]);

  const handleEntrySubmit = (values: any) => {
    if (editingRowIndex !== null) {
      const newRows = [...journalRows];
      newRows[editingRowIndex] = values;
      setJournalRows(newRows);
    } else {
      setJournalRows([...journalRows, values]);
    }
    setEntryModalVisible(false);
    setEditingRowIndex(null);
  };

  const handleEditRow = (index: number) => {
    // In view mode, open modal for viewing only
    if (isView) {
      setEditingRowIndex(index);
      setEntryModalVisible(true);
      return;
    }
    if (!canEdit || !canAddEdit) return;
    setEditingRowIndex(index);
    setEntryModalVisible(true);
  };

  const handleDeleteRow = (index: number) => {
    const updatedRows = journalRows.filter((_, i) => i !== index);
    setJournalRows(updatedRows);
  };

  const handleSubmitForm = async (values: any) => {
    const missingAccountRows = journalRows.filter(row => !row.account_id || row.account_id === 0 || row.account_id === '0');
    if (missingAccountRows.length > 0) {
      Toast.show({ type: 'error', text1: 'Please select Account for all entries.' });
      return;
    }

    const totalDebit = summary.debit;
    const totalCredit = summary.credit;

    if (totalDebit === 0 || totalCredit === 0) {
      Toast.show({ type: 'error', text1: 'Enter Debit and Credit Amount' });
      return;
    }

    if (totalDebit !== totalCredit) {
      Toast.show({ type: 'error', text1: `Debit (${totalDebit}) and Credit (${totalCredit}) must be equal.` });
      return;
    }

    dispatch(setGlobalLoading(true));

    const payload = {
      ...values,
      posting_date: Utils.DateFormate(values.posting_date, 'YYYY-MM-DD'),
      total_debit: totalDebit,
      total_credit: totalCredit,
      so_id: null,
      po_id: null,
      items: journalRows.map(r => ({
        ...r,
        reference_date: Utils.DateFormate(r.reference_date, 'YYYY-MM-DD'),
      }))
    };

    let res;
    if (isNew) {
      res = await dispatch(CreateJournalVoucher(payload));
    } else {
      res = await dispatch(UpdateJournalVoucherDetails({ id: journalId, data: payload }));
    }

    dispatch(setGlobalLoading(false));

    if (res?.meta?.requestStatus === 'fulfilled') {
      Toast.show({ type: 'success', text1: isNew ? 'Journal Voucher Created' : 'Journal Voucher Updated' });
      router.back();
    } else {
      Toast.show({ type: 'error', text1: res?.payload || 'Failed to submit' });
    }
  };

  return (
    <View style={[CommonStyles.screenContainer, { paddingBottom: insets.bottom }]}>
      <PageContainer
        title={isNew ? t?.new_journal_voucher || 'New Journal Voucher' : jvData?.journal?.voucher_no || 'Journal Voucher'}
        onSubmit={canEdit && canAddEdit ? () => formik.handleSubmit() : undefined}
        rightAction={
          !isNew && jvData?.journal?.journal_id ? (
            <TouchableOpacity onPress={() => setActivityModalVisible(true)} style={styles.activityBtn}>
              <MaterialCommunityIcons name="history" size={20} color={theme.colors.primary} />
            </TouchableOpacity>
          ) : undefined
        }
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
        >
          <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">

          <View style={CommonStyles.card}>
            <View style={[styles.row, { justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }]}>
              <View style={styles.row}>
                <Text style={styles.cardTitle}>{t?.journal_voucher_no || 'Journal Voucher No'}: {jvData?.journal?.voucher_no || '-'}</Text>
              </View>
            </View>
            {jvData?.journal?.jv_status_name && (
              <View style={{ marginLeft: 10 }}>
                <Badge label={jvData.journal.jv_status_name} severity={(jvData.journal.config as any)?.severity || 'info'} />
              </View>
            )}

            {/* Voucher Type */}
            <CustomDropdown
              dense
              containerStyle={{ marginBottom: 12, marginTop: 0 }}
              label={t?.voucher_type || 'Voucher Type'}
              options={journalVoucherTypeOptions.map(o => ({ label: o, value: o }))}
              value={formik.values.voucher_type}
              onChange={(val) => formik.setFieldValue('voucher_type', val)}
              placeholder={t?.select_voucher_type || 'Select Voucher Type'}
              disabled={!canEdit || !canAddEdit}
              error={formik.touched.voucher_type ? (formik.errors.voucher_type as string) : undefined}
              searchable
            />

            {/* Company */}
            <CustomDropdown
              dense
              containerStyle={{ marginBottom: 12, marginTop: 0 }}
              label={t?.company || 'Company'}
              options={companiesData?.map((c: any) => ({ label: c.company_name, value: c.company_id })) || []}
              value={formik.values.company_id}
              onChange={(val) => {
                const companyId = val;
                const selectedCompany = companiesData?.find((c: any) => c.company_id == companyId);
                formik.setFieldValue('company_id', companyId);
                formik.setFieldValue('gstin', getDefaultCompanyGstin(selectedCompany));
                dispatch(fetchAllAccountsForCompany({ company_id: companyId, status: 2 }));
                dispatch(getActiveCommissionPersons(companyId));
                // Reset accounts for all rows when company changes
                setJournalRows(prev => prev.map(row => ({ ...row, account_id: '', account_name: '' })));
              }}
              placeholder={t?.select_company || 'Select Company'}
              disabled={!isNew || !canEdit || !canAddEdit}
              error={formik.touched.company_id ? (formik.errors.company_id as string) : undefined}
              searchable
            />

            {/* GSTIN */}
            <TextInput
              mode="outlined"
              dense
              style={styles.input}
              label={t?.gstin || 'GSTIN'}
              value={formik.values.gstin}
              onChangeText={formik.handleChange('gstin')}
              editable={false}
              error={!!(formik.touched.gstin && formik.errors.gstin)}
            />

            {/* Financial Year */}
            <TextInput
              mode="outlined"
              dense
              style={styles.input}
              label={c?.financial_year || 'Financial Year'}
              value={isNew ? (companiesData?.find((co: any) => co.company_id === formik.values.company_id)?.fy_name || '') : (jvData?.journal?.fy_name || '')}
              editable={false}
            />

            {/* Posting Date */}
            <SimpliDateTimePicker
              containerStyle={{ marginBottom: 12, marginTop: 0 }}
              label={t?.posting_date || 'Posting Date'}
              value={formik.values.posting_date}
              onChange={(date) => formik.setFieldValue('posting_date', date)}
              maximumDate={new Date()}
              mode="date"
              disabled={!canEdit || !canAddEdit}
            />

            {/* Narration */}
            <TextInput
              mode="outlined"
              dense
              style={styles.input}
              label={t?.narration || 'Narration'}
              placeholder={t?.enter_narration || 'Enter Narration'}
              value={formik.values.narration}
              onChangeText={formik.handleChange('narration')}
              editable={canEdit && canAddEdit}
              error={!!(formik.touched.narration && formik.errors.narration)}
            />
          </View>

          {/* Entries Section */}
          <View style={CommonStyles.card}>
            <View style={[styles.row, { justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }]}>
              <Text style={styles.cardTitle}>{t?.journal_entries || 'Journal Entries'}</Text>
              {canEdit && canAddEdit && (
                <POSButton
                  label={t?.add_row || 'Add Row'}
                  onPress={() => { setEditingRowIndex(null); setEntryModalVisible(true); }}
                  size="small"
                  variant="outlined"
                  style={{ minWidth: 100 }}
                />
              )}
            </View>

            {journalRows.length === 0 ? (
              <Text style={styles.emptyText}>{t?.no_available_option || 'No Data Available'}</Text>
            ) : (
              journalRows.map((row, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.entryCard}
                  onPress={() => handleEditRow(index)}
                  activeOpacity={canEdit && canAddEdit ? 0.7 : 1}
                >
                  <View style={styles.entryHeader}>
                    <Text style={[styles.entryAccount, !row.account_name && { color: theme.colors.error, fontWeight: '700' }]}>
                      {row.account_name || '(Select Account)'}
                    </Text>
                    {canEdit && canAddEdit && (
                      <TouchableOpacity onPress={() => handleDeleteRow(index)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                        <MaterialCommunityIcons name="delete-outline" size={20} color={theme.colors.error} />
                      </TouchableOpacity>
                    )}
                  </View>
                  <View style={styles.entryDetails}>
                    <View style={styles.flex1}>
                      <Text style={styles.entryLabel}>{t?.party_type || 'Party Type'}</Text>
                      <Text style={styles.entryValue}>{row.party_type ? (row.party_type === 'commission_person' ? 'Commission Person' : row.party_type.charAt(0).toUpperCase() + row.party_type.slice(1)) : '-'}</Text>
                    </View>
                    <View style={styles.flex1}>
                      <Text style={styles.entryLabel}>{t?.party || 'Party'}</Text>
                      <Text style={styles.entryValue}>{row.party_name || '-'}</Text>
                    </View>
                    <View style={styles.flex1}>
                      <Text style={styles.entryLabel}>{t?.reference_no || 'Ref No'}</Text>
                      <Text style={styles.entryValue}>{row.reference_no || '-'}</Text>
                    </View>
                  </View>
                  <View style={styles.entryAmounts}>
                    <View style={[styles.amountBox, { backgroundColor: 'rgba(33, 150, 243, 0.1)' }]}>
                      <Text style={styles.entryLabel}>{t?.debit || 'Debit'}</Text>
                      <Text style={[styles.entryValue, { color: theme.colors.primary }]}>{Utils.RupeesDisplay(row.debit)}</Text>
                    </View>
                    <View style={[styles.amountBox, { backgroundColor: 'rgba(76, 175, 80, 0.1)' }]}>
                      <Text style={styles.entryLabel}>{t?.credit || 'Credit'}</Text>
                      <Text style={[styles.entryValue, { color: theme.colors.success }]}>{Utils.RupeesDisplay(row.credit)}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            )}

            {/* Summary Footer */}
            {journalRows.length > 0 && (
              <View style={styles.summaryFooter}>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>{t?.grand_total || 'Grand Total'}</Text>
                  <Text style={styles.summaryValue}></Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>{t?.debit || 'Debit'}:</Text>
                  <Text style={[styles.summaryValue, { color: theme.colors.primary }]}>{Utils.RupeesDisplay(summary.debit)}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>{t?.credit || 'Credit'}:</Text>
                  <Text style={[styles.summaryValue, { color: theme.colors.success }]}>{Utils.RupeesDisplay(summary.credit)}</Text>
                </View>
              </View>
            )}

          </View>
        </ScrollView>
        </KeyboardAvoidingView>
      </PageContainer>

      <JournalEntryModal
        visible={entryModalVisible}
        onHide={() => { setEntryModalVisible(false); setEditingRowIndex(null); }}
        onSubmit={handleEntrySubmit}
        companyId={formik.values.company_id}
        isView={isView || !canEdit || !canAddEdit}
        initialValues={editingRowIndex !== null ? {
          ...journalRows[editingRowIndex],
          reference_date: new Date(journalRows[editingRowIndex].reference_date),
        } : undefined}
        isEdit={editingRowIndex !== null}
      />

      <JournalActivityModal
        visible={activityModalVisible}
        onHide={() => setActivityModalVisible(false)}
        journalId={journalId}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: 15,
    paddingBottom: 280,
  },
  row: {
    flexDirection: 'row',
  },
  flex1: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    color: theme.colors.onSurface,
  },
  activityBtn: {
    padding: 5,
    backgroundColor: '#f0f0f0',
    borderRadius: 5,
  },
  emptyText: {
    textAlign: 'center',
    color: theme.colors.onSurfaceVariant,
    marginVertical: 20,
  },
  entryCard: {
    borderWidth: 1,
    borderColor: theme.colors.outline,
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    backgroundColor: '#fff',
  },
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  entryAccount: {
    fontSize: 14,
    color: theme.colors.onSurface,
  },
  entryDetails: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  entryAmounts: {
    flexDirection: 'row',
    gap: 10,
  },
  amountBox: {
    flex: 1,
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  entryLabel: {
    fontSize: 12,
    color: theme.colors.onSurfaceVariant,
    marginBottom: 2,
  },
  entryValue: {
    fontSize: 14,
    color: theme.colors.onSurface,
  },
  summaryFooter: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.outline,
    paddingTop: 10,
    marginTop: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  summaryLabel: {
    fontSize: 14,
    color: theme.colors.onSurface,
  },
  summaryValue: {
    fontSize: 14,
    color: theme.colors.onSurface,
  },
  footerBtn: {
    flex: 1,
    marginHorizontal: 5,
  },
  input: {
    height: 48,
    backgroundColor: 'white',
    marginBottom: 12,
    marginTop: 0,
    width: '100%',
  }
});
