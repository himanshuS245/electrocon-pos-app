import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import moment from 'moment';
import { TextInput } from 'react-native-paper';
import Toast from 'react-native-toast-message';

import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import { theme } from '@theme';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import { Utils } from '@services';
import { pastOrTodayDateValidation } from '@/src/constants/validations';
import { inventoryStyles as styles } from '@styles/inventory-styles';

import {
  fetchSalesStatus,
  fetchAllSalesOrders,
  fetchSOReturnById,
  createSOReturnAction,
  updateSOReturnAction,
  selectSalesStatus,
  selectSalesOrders,
  selectSOReturnSingle,
} from '../salesOrderSlice';
import { selectStoresRaw, fetchAllStores } from '@screens/store/storeSlice';
import { selectCustomers, fetchCustomers } from '@screens/customer/customerSlice';

interface EditSOReturnModalProps {
  visible: boolean;
  onClose: () => void;
  isEdit: boolean;
  editSOReturnId?: string | number | null;
  onSuccess?: () => void;
}

const EditSOReturnModal: React.FC<EditSOReturnModalProps> = ({
  visible,
  onClose,
  isEdit,
  editSOReturnId,
  onSuccess,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('sale_return')) || {} as any;
  const c = useSelector(currentScreenLangData('common')) || {} as any;
  const sLang = useSelector(currentScreenLangData('sales')) || {} as any;

  const allCustomers = useSelector(selectCustomers);
  const stores = useSelector(selectStoresRaw);
  const soReturnData = useSelector(selectSOReturnSingle);
  const saleOrders = useSelector(selectSalesOrders);
  const statuses = useSelector(selectSalesStatus);

  const [soStatusIds, setSOStatusIds] = useState<number[]>([]);

  const validationSchema = useMemo(() => Yup.object().shape({
    so_return_date: pastOrTodayDateValidation,
    customer_id: Yup.number().required(c?.required || 'Required'),
    store_id: Yup.number().required(c?.required || 'Required'),
    so_id: Yup.number().required(c?.required || 'Required'),
    remarks: Yup.string().nullable(),
  }), [c]);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      so_return_date: isEdit && soReturnData?.so_return_date
        ? moment(soReturnData.so_return_date).format('YYYY-MM-DD')
        : moment().format('YYYY-MM-DD'),
      customer_id: isEdit ? soReturnData?.customer_id : null,
      store_id: isEdit ? soReturnData?.store_id : null,
      so_id: isEdit ? soReturnData?.so_id : null,
      remarks: isEdit ? soReturnData?.remarks : '',
    },
    validationSchema,
    onSubmit: async (values) => {
      dispatch(setGlobalLoading(true));
      try {
        if (isEdit && editSOReturnId) {
          const res = await dispatch(updateSOReturnAction({ id: editSOReturnId, data: values }));
          if (updateSOReturnAction.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: t?.so_return_updated || 'SO Return Updated Successfully' });
            onSuccess?.();
            onClose();
          } else {
            Toast.show({ type: 'error', text1: res.payload as string || 'Failed to update SO Return' });
          }
        } else {
          const res = await dispatch(createSOReturnAction({ so_return: values }));
          if (createSOReturnAction.fulfilled.match(res)) {
            Toast.show({ type: 'success', text1: t?.so_return_created || 'SO Return Created Successfully' });
            onSuccess?.();
            onClose();
          } else {
            Toast.show({ type: 'error', text1: res.payload as string || 'Failed to create SO Return' });
          }
        }
      } catch (error: any) {
        Toast.show({ type: 'error', text1: error.message || 'An unexpected error occurred' });
      } finally {
        dispatch(setGlobalLoading(false));
      }
    },
  });

  const fetchInitialData = useCallback(async () => {
    dispatch(setGlobalLoading(true));
    try {
      await Promise.all([
        dispatch(fetchCustomers()),
        dispatch(fetchAllStores()),
        dispatch(fetchSalesStatus()),
      ]);
    } finally {
      dispatch(setGlobalLoading(false));
    }
  }, [dispatch]);

  useEffect(() => {
    if (visible) {
      fetchInitialData();
    }
  }, [visible, fetchInitialData]);

  useEffect(() => {
    if (visible && isEdit && editSOReturnId) {
      dispatch(fetchSOReturnById(editSOReturnId));
    }
  }, [visible, isEdit, editSOReturnId, dispatch]);

  useEffect(() => {
    if (statuses.length > 0) {
      const filteredIds = statuses
        .filter((s: any) => s.so_status_name === 'Completed' || s.so_status_name === 'Partial Complete')
        .map((s: any) => s.so_status_id);
      setSOStatusIds(filteredIds);
    }
  }, [statuses]);

  useEffect(() => {
    const { store_id, customer_id } = formik.values;
    if (store_id && customer_id && soStatusIds.length > 0) {
      dispatch(fetchAllSalesOrders({
        status_ids: soStatusIds.join(','),
        store_id,
        customer_id,
      }));
    }
  }, [formik.values.store_id, formik.values.customer_id, soStatusIds, dispatch]);

  const handleCancel = () => {
    formik.resetForm();
    onClose();
  };

  return (
    <BottomModal
      visible={visible}
      onHide={handleCancel}
      title={isEdit ? t?.edit_so_return || 'Edit SO Return' : t?.new_so_return || 'New SO Return'}
      onSubmit={formik.handleSubmit}
      onCancel={handleCancel}
      submitLabel={isEdit ? c?.update : c?.save}
    >
      <View style={localStyles.formContainer}>
        <SimpliDateTimePicker
          label={t?.return_date || 'Return Date'}
          required
          placeholder={t?.select_return_date || 'Select Return Date'}
          value={formik.values.so_return_date}
          onChange={(val) => formik.setFieldValue('so_return_date', val)}
          maximumDate={new Date()}
          dense={true}
          containerStyle={{ marginBottom: 0, width: '100%' }}
          outlineStyle={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
          error={formik.touched.so_return_date && formik.errors.so_return_date ? String(formik.errors.so_return_date) : undefined}
        />

        <CustomDropdown
          label={(t?.store || 'Store') + ' *'}
          placeholder={t?.select_store || 'Select Store'}
          options={stores.map((s: any) => ({ label: s.store_name, value: s.store_id }))}
          value={formik.values.store_id}
          onSelect={(val) => formik.setFieldValue('store_id', val)}
          error={formik.touched.store_id && formik.errors.store_id ? (formik.errors.store_id as string) : ''}
          searchable
          showClear
        />

        <CustomDropdown
          label={(t?.customer || 'Customer') + ' *'}
          placeholder={t?.select_customer || 'Select Customer'}
          options={allCustomers.map((c: any) => ({ label: `${c.customer_name} (${c.phone_no})`, value: c.customer_id }))}
          value={formik.values.customer_id}
          onSelect={(val) => formik.setFieldValue('customer_id', val)}
          disabled={isEdit}
          error={formik.touched.customer_id && formik.errors.customer_id ? (formik.errors.customer_id as string) : ''}
          searchable
          showClear
        />

        <CustomDropdown
          label={(sLang?.sale_order || 'Sales Order') + ' *'}
          placeholder={t?.select_so || 'Select SO'}
          options={saleOrders.map((so: any) => ({ label: so.so_number, value: so.so_id }))}
          value={formik.values.so_id}
          onSelect={(val) => formik.setFieldValue('so_id', val)}
          disabled={!formik.values.store_id || !formik.values.customer_id}
          error={formik.touched.so_id && formik.errors.so_id ? (formik.errors.so_id as string) : ''}
          searchable
          showClear
        />

        <TextInput
          label={t?.remarks || 'Remarks'}
          value={formik.values.remarks}
          onChangeText={formik.handleChange('remarks')}
          placeholder={t?.enter_remarks || 'Enter Remarks'}
          mode="outlined"
          dense
          style={[styles.input, { height: 40 }]}
          outlineStyle={localStyles.inputOutline}
        />
      </View>
    </BottomModal>
  );
};

const localStyles = StyleSheet.create({
  formContainer: {
    gap: 10,
    paddingBottom: theme.spacing.xl,
  },
  inputOutline: {
    borderRadius: 10,
    borderColor: '#E2E8F0',
  },
});

export default EditSOReturnModal;
