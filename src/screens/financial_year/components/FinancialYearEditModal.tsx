import React, { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import Toast from 'react-native-toast-message';
import { TextInput } from 'react-native-paper';

import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import { AppDispatch, currentScreenLangData } from '@store';
import { setGlobalLoading } from '@store/slices/themeSlice';
import { CommonStyles } from '@/src/styles/common-styles';

import {
  singleFinancialYearData,
  createFinancialYearAction,
  updateFinancialYearAction,
  clearSingleFinancialYear,
} from '../financialYearSlice';

interface FinancialYearEditModalProps {
  visible: boolean;
  onHide: () => void;
  isEdit: boolean;
  editId: number | null;
  onSuccess: () => void;
}

const FinancialYearEditModal: React.FC<FinancialYearEditModalProps> = ({
  visible,
  onHide,
  isEdit,
  editId,
  onSuccess,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('financial_year')) || {};
  const singleRecord = useSelector(singleFinancialYearData);

  const currentYear = new Date().getFullYear();

  // Start year options: currentYear down to 2000
  const startYearOptions = useMemo(() => {
    const options = [];
    for (let y = currentYear; y >= 2000; y--) {
      options.push({ label: String(y), value: y });
    }
    return options;
  }, [currentYear]);

  // End year options: currentYear + 1 down to 2001
  const endYearOptions = useMemo(() => {
    const options = [];
    for (let y = currentYear + 1; y >= 2001; y--) {
      options.push({ label: String(y), value: y });
    }
    return options;
  }, [currentYear]);

  const validationSchema = Yup.object().shape({
    fy_name: Yup.string().required(t.fy_name_required || 'FY Name is required'),
    start_year: Yup.number()
      .required(t.start_year_required || 'Start Year is required')
      .integer('Must be an integer')
      .min(1900, 'Too old')
      .max(new Date().getFullYear(), t.start_year_cannot_be_future || 'Start Year cannot be in the future'),
    end_year: Yup.number()
      .required(t.end_year_required || 'End Year is required')
      .integer('Must be an integer')
      .min(1900, 'Too old')
      .max(new Date().getFullYear() + 1, t.end_year_cannot_exceed || 'End Year cannot exceed current year + 1')
      .test('is-consecutive', 'End Year must be Start Year + 1', function (value) {
        const { start_year } = this.parent;
        return value === start_year + 1;
      }),
  });

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      fy_name: (isEdit ? singleRecord?.fy_name : '') || '',
      start_year: isEdit ? singleRecord?.start_year : null,
      end_year: isEdit ? singleRecord?.end_year : null,
    },
    validationSchema,
    onSubmit: async (values) => {
      dispatch(setGlobalLoading(true));
      try {
        const payload = {
          fy_name: values.fy_name,
          start_year: Number(values.start_year),
          end_year: Number(values.end_year),
        };

        let res: any;
        if (isEdit && editId) {
          res = await dispatch(updateFinancialYearAction({ id: editId, data: payload }));
        } else {
          res = await dispatch(createFinancialYearAction(payload));
        }

        if (updateFinancialYearAction.fulfilled.match(res) || createFinancialYearAction.fulfilled.match(res)) {
          Toast.show({
            type: 'success',
            text1: isEdit
              ? (t.update_success || 'Financial Year updated successfully')
              : (t.create_success || 'Financial Year created successfully'),
          });
          onSuccess();
          onHide();
        } else {
          const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to save Financial Year');
          Toast.show({ type: 'error', text1: errorMsg });
        }
      } catch (error: any) {
        Toast.show({
          type: 'error',
          text1: error?.message || 'Failed to process Financial Year request',
        });
      } finally {
        dispatch(setGlobalLoading(false));
        formik.setSubmitting(false);
      }
    },
  });

  const handleStartYearChange = (year: number | null) => {
    if (year && !isNaN(year)) {
      formik.setFieldValue('start_year', year);
      const nextYear = year + 1;
      formik.setFieldValue('end_year', nextYear);
      const shortNextYear = String(nextYear % 100).padStart(2, '0');
      formik.setFieldValue('fy_name', `FY ${year}-${shortNextYear}`);
    } else {
      formik.setFieldValue('start_year', null);
      formik.setFieldValue('end_year', null);
      formik.setFieldValue('fy_name', '');
    }
  };

  const handleEndYearChange = (year: number | null) => {
    if (year && !isNaN(year)) {
      formik.setFieldValue('end_year', year);
      const prevYear = year - 1;
      formik.setFieldValue('start_year', prevYear);
      const shortYear = String(year % 100).padStart(2, '0');
      formik.setFieldValue('fy_name', `FY ${prevYear}-${shortYear}`);
    } else {
      formik.setFieldValue('end_year', null);
      formik.setFieldValue('start_year', null);
      formik.setFieldValue('fy_name', '');
    }
  };

  const handleClose = () => {
    formik.resetForm();
    dispatch(clearSingleFinancialYear());
    onHide();
  };

  useEffect(() => {
    if (!visible) {
      formik.resetForm();
    }
  }, [visible]);

  return (
    <BottomModal
      visible={visible}
      onHide={handleClose}
      title={isEdit ? (t.edit_financial_year || 'Edit Financial Year') : (t.new_financial_year || 'New Financial Year')}
      onSubmit={formik.handleSubmit}
      onCancel={handleClose}
      loading={formik.isSubmitting}
    >
      <View style={{ paddingHorizontal: 2 }}>
        {/* FY Name (Disabled/ReadOnly) */}
        <View style={CommonStyles.formGroup}>
          <TextInput
            label={t.fy_name || 'FY Name'}
            mode="outlined"
            dense
            value={formik.values.fy_name}
            disabled
            style={[CommonStyles.input, { backgroundColor: '#F3F4F6' }]}
            placeholder={t.enter_fy_name || 'Enter FY Name'}
          />
        </View>

        {/* Start Year */}
        <View style={{ marginTop: 5 }}>
          <CustomDropdown
            dense
            label={t.start_year || 'Start Year'}
            options={startYearOptions}
            value={formik.values.start_year}
            onSelect={(val) => handleStartYearChange(val ? Number(val) : null)}
            placeholder={t.select_start_year || 'Select Start Year'}
            searchable
            error={formik.touched.start_year ? (formik.errors.start_year as string) : undefined}
          />
        </View>

        {/* End Year */}
        <View style={{ marginTop: 16 }}>
          <CustomDropdown
            dense
            label={t.end_year || 'End Year'}
            options={endYearOptions}
            value={formik.values.end_year}
            onSelect={(val) => handleEndYearChange(val ? Number(val) : null)}
            placeholder={t.select_end_year || 'Select End Year'}
            searchable
            error={formik.touched.end_year ? (formik.errors.end_year as string) : undefined}
          />
        </View>
      </View>
    </BottomModal>
  );
};

export default FinancialYearEditModal;
