import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import { TextInput } from 'react-native-paper';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import { currentScreenLangData } from '@store';
import { Utils } from '@/src/services';
import { accountsList } from '@/src/screens/accounts/coa/coaSlice';
import { vendors_list } from '@/src/screens/vendor/vendorSlice';
import { selectCustomers } from '@/src/screens/customer/customerSlice';
import { selectActiveCommissionPersons } from '@/src/screens/commission_person/commissionPersonSlice';

interface JournalEntryModalProps {
  visible: boolean;
  onHide: () => void;
  onSubmit: (values: any) => void;
  initialValues?: any;
  isEdit?: boolean;
  companyId?: any; // to gate account dropdown
  isView?: boolean; // read-only mode
}

const partyTypeOptions = [
  { label: 'Vendor', value: 'vendor' },
  { label: 'Customer', value: 'customer' },
  { label: 'Commission Person', value: 'commission_person' },
];

export default function JournalEntryModal({ visible, onHide, onSubmit, initialValues, isEdit, companyId, isView = false }: JournalEntryModalProps) {
  const t = useSelector(currentScreenLangData('journal_voucher')) as any;
  const c = useSelector(currentScreenLangData('common')) as any;

  const accountsData = useSelector(accountsList);
  const vendorsData = useSelector(vendors_list);
  const customersData = useSelector(selectCustomers);
  const commissionPersonsData = useSelector(selectActiveCommissionPersons);

  const hasCompany = !!companyId;

  const validationSchema = Yup.object().shape({
    account_id: Yup.string().required('Account is required'),
  });

  const formik = useFormik({
    initialValues: initialValues || {
      account_id: '',
      party_type: '',
      party_id: '',
      reference_no: '',
      reference_date: new Date(),
      debit: '',
      credit: '',
    },
    validationSchema,
    enableReinitialize: true,
    onSubmit: (values) => {
      // Find account details to pass back
      const account = accountsData?.find((a: any) => a.account_id === values.account_id);

      let party_name = '';
      if (values.party_type === 'vendor') {
        const vendor = vendorsData?.find((v: any) => v.vendor_id === values.party_id);
        party_name = vendor?.vendor_name || '';
      } else if (values.party_type === 'customer') {
        const customer = customersData?.find((cu: any) => cu.customer_id === values.party_id);
        party_name = customer?.customer_name || '';
      } else if (values.party_type === 'commission_person') {
        const cp = commissionPersonsData?.find((c: any) => c.commission_person_id === values.party_id);
        party_name = cp?.name || '';
      }

      onSubmit({
        ...values,
        account_name: account?.account_name || '',
        account_number: account?.account_number || '',
        party_name,
        reference_date: Utils.DateFormate(values.reference_date, 'YYYY-MM-DD'),
      });
    },
  });

  useEffect(() => {
    if (!visible) {
      formik.resetForm();
    }
  }, [visible]);

  // Transform Accounts for Dropdown — only when company is selected
  const accountOptions = hasCompany
    ? (accountsData?.map((a: any) => ({
      label: `${a.account_number ? a.account_number + ' - ' : ''}${a.account_name}`,
      value: a.account_id
    })) || [])
    : [];

  const vendorOptions = vendorsData?.map((v: any) => ({
    label: v.vendor_name,
    value: v.vendor_id
  })) || [];

  const customerOptions = customersData?.map((cu: any) => ({
    label: cu.customer_name,
    value: cu.customer_id
  })) || [];

  const commissionPersonOptions = commissionPersonsData?.map((cp: any) => ({
    label: cp.name,
    value: cp.commission_person_id
  })) || [];

  return (
    <BottomModal
      visible={visible}
      onHide={onHide}
      title={
        isView
          ? (t?.journal_entry_details || 'Journal Entry Details')
          : isEdit
            ? (t?.edit_journal_entry || 'Edit Journal Entry')
            : (t?.add_row || 'Add Row')
      }
      onSubmit={isView ? undefined : formik.handleSubmit}
      onCancel={onHide}
      showFooter={true}
      submitLabel={isEdit ? (c?.update || 'Update') : (c?.add || 'Add')}
      cancelLabel={isView ? (c?.close || 'Close') : (c?.cancel || 'Cancel')}
      submitDisabled={isView}
    >
      <View style={styles.container}>
        {/* Account */}
        <CustomDropdown
          dense
          containerStyle={{ marginBottom: 12, marginTop: 0 }}
          label={t?.account || 'Account'}
          options={accountOptions}
          value={formik.values.account_id}
          onChange={(val) => formik.setFieldValue('account_id', val)}
          placeholder={
            !hasCompany
              ? (t?.select_company_first || 'Select a company first')
              : (t?.select_account || 'Select Account')
          }
          disabled={isView || !hasCompany}
          searchable={!isView && hasCompany}
          error={formik.errors.account_id as any}
        />

        {/* Party Type */}
        <CustomDropdown
          dense
          containerStyle={{ marginBottom: 12, marginTop: 0 }}
          label={t?.party_type || 'Party Type'}
          options={partyTypeOptions}
          value={formik.values.party_type}
          onChange={(val) => {
            formik.setFieldValue('party_type', val);
            formik.setFieldValue('party_id', ''); // Reset party when type changes
          }}
          placeholder={t?.select_party_type || 'Select Party Type'}
          disabled={isView}
          showClear={!isView}
        />

        {/* Party — Vendor */}
        {formik.values.party_type === 'vendor' && (
          <CustomDropdown
            dense
            containerStyle={{ marginBottom: 12, marginTop: 0 }}
            label={t?.party || 'Party'}
            options={vendorOptions}
            value={formik.values.party_id}
            onChange={(val) => formik.setFieldValue('party_id', val)}
            placeholder={t?.select_vendor || 'Select Vendor'}
            disabled={isView}
            searchable={!isView}
          />
        )}

        {/* Party — Customer */}
        {formik.values.party_type === 'customer' && (
          <CustomDropdown
            dense
            containerStyle={{ marginBottom: 12, marginTop: 0 }}
            label={t?.party || 'Party'}
            options={customerOptions}
            value={formik.values.party_id}
            onChange={(val) => formik.setFieldValue('party_id', val)}
            placeholder={t?.select_customer || 'Select Customer'}
            disabled={isView}
            searchable={!isView}
          />
        )}

        {/* Party — Commission Person */}
        {formik.values.party_type === 'commission_person' && (
          <CustomDropdown
            dense
            containerStyle={{ marginBottom: 12, marginTop: 0 }}
            label={t?.party || 'Party'}
            options={commissionPersonOptions}
            value={formik.values.party_id}
            onChange={(val) => formik.setFieldValue('party_id', val)}
            placeholder={t?.select_commission_person || 'Select Commission Person'}
            disabled={isView}
            searchable={!isView}
          />
        )}

        {/* Reference Number — supports string / ULID */}
        <TextInput
          mode="outlined"
          dense
          style={styles.input}
          label={t?.reference_no || 'Reference No'}
          placeholder={t?.reference_no || 'Reference No'}
          value={formik.values.reference_no}
          onChangeText={(text) => formik.setFieldValue('reference_no', text)}
          editable={!isView}
        />

        {/* Reference Date — no future dates */}
        <SimpliDateTimePicker
          containerStyle={{ marginBottom: 12, marginTop: 0 }}
          label={t?.reference_date || 'Reference Date'}
          value={formik.values.reference_date ? formik.values.reference_date : new Date()}
          onChange={(date) => formik.setFieldValue('reference_date', date)}
          maximumDate={new Date()}
          mode="date"
          disabled={isView}
        />

        <View style={styles.row}>
          <View style={styles.flex1}>
            {/* Debit */}
            <TextInput
              mode="outlined"
              dense
              style={styles.input}
              label={t?.debit || 'Debit'}
              placeholder={t?.debit || 'Debit'}
              value={formik.values.debit}
              onChangeText={formik.handleChange('debit')}
              keyboardType="numeric"
              editable={!isView && (!formik.values.credit || Number(formik.values.credit) === 0)}
            />
          </View>
          <View style={styles.spacing} />
          <View style={styles.flex1}>
            {/* Credit */}
            <TextInput
              mode="outlined"
              dense
              style={styles.input}
              label={t?.credit || 'Credit'}
              placeholder={t?.credit || 'Credit'}
              value={formik.values.credit}
              onChangeText={formik.handleChange('credit')}
              keyboardType="numeric"
              editable={!isView && (!formik.values.debit || Number(formik.values.debit) === 0)}
            />
          </View>
        </View>

      </View>
    </BottomModal>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 10,
  },
  row: {
    flexDirection: 'row',
  },
  flex1: {
    flex: 1,
  },
  spacing: {
    width: 10,
  },
  input: {
    height: 48,
    backgroundColor: 'white',
    marginBottom: 12,
    marginTop: 0,
    width: '100%',
  }
});
