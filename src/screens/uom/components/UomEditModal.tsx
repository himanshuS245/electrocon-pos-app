import React, { useEffect } from 'react';
import {
  View,
  StyleSheet,
  Switch,
} from 'react-native';
import { AppText as Text } from '@components/AppText';
import { TextInput, HelperText } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import Toast from 'react-native-toast-message';

import BottomModal from '@components/BottomModal';
import { AppDispatch, currentScreenLangData, userTheme } from '@store';

import {
  singleUomData,
  createUomAction,
  updateUomAction,
} from '../uomSlice';
import { setGlobalLoading } from '@store/slices/themeSlice';
import { createValidationSchema } from '@/src/constants/validations';
import { CommonStyles } from '@/src/styles/common-styles';

interface UomEditModalProps {
  visible: boolean;
  onHide: () => void;
  isEdit: boolean;
  editId: number | null;
  onSuccess: () => void;
}

const UomEditModal: React.FC<UomEditModalProps> = ({
  visible,
  onHide,
  isEdit,
  editId,
  onSuccess,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('uom'));
  const selectedTheme = useSelector(userTheme);
  const uomData = useSelector(singleUomData);

  const validationSchema = createValidationSchema(['uom_code', 'uom_name']);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      uom_code: (isEdit ? uomData?.uom_code : '') || '',
      uom_name: (isEdit ? uomData?.uom_name : '') || '',
      is_decimal_allow: (isEdit ? uomData?.is_decimal_allow === 1 : false),
    },
    validationSchema,
    onSubmit: async (values) => {
      dispatch(setGlobalLoading(true));
      try {
        const payload = {
          uom_code: values.uom_code.trim(),
          uom_name: values.uom_name.trim(),
          is_decimal_allow: values.is_decimal_allow ? 1 : 0,
        };

        let res: any;
        if (isEdit && editId) {
          res = await dispatch(updateUomAction({ id: editId, data: payload }));
        } else {
          res = await dispatch(createUomAction(payload));
        }

        if (updateUomAction.fulfilled.match(res) || createUomAction.fulfilled.match(res)) {
          Toast.show({
            type: 'success',
            text1: isEdit ? 'UOM updated successfully' : 'UOM created successfully',
          });
          onSuccess();
          onHide();
        } else {
          const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to save UOM');
          Toast.show({ type: 'error', text1: errorMsg });
        }
      } catch (error: any) {
        Toast.show({
          type: 'error',
          text1: error?.message || 'Failed to process UOM request',
        });
      } finally {
        dispatch(setGlobalLoading(false));
        formik.setSubmitting(false);
      }
    },
  });

  useEffect(() => {
    if (!visible) {
      formik.resetForm();
    }
  }, [visible]);

  return (
    <BottomModal
      visible={visible}
      onHide={onHide}
      title={isEdit ? (t?.edit_uom || 'Edit UOM') : (t?.new_uom || 'New UOM')}
      onSubmit={formik.handleSubmit}
      onCancel={onHide}
      loading={formik.isSubmitting}
    >
      <View style={{ paddingHorizontal: 2 }}>
        {/* UOM Code */}
        <View style={CommonStyles.formGroup}>
          <TextInput
            label={t?.uom_code || 'UOM Code'}
            mode="outlined"
            dense
            value={formik.values.uom_code}
            onChangeText={formik.handleChange('uom_code')}
            onBlur={formik.handleBlur('uom_code')}
            error={formik.touched.uom_code && !!formik.errors.uom_code}
            placeholder={t?.enter_uom_code || 'Enter UOM Code'}
            maxLength={10}
            style={CommonStyles.input}
          />
          {formik.touched.uom_code && formik.errors.uom_code && (
            <HelperText type="error">{formik.errors.uom_code as string}</HelperText>
          )}
        </View>

        {/* UOM Name */}
        <View style={CommonStyles.formGroup}>
          <TextInput
            label={t?.uom_name || 'UOM Description'}
            mode="outlined"
            dense
            value={formik.values.uom_name}
            onChangeText={formik.handleChange('uom_name')}
            onBlur={formik.handleBlur('uom_name')}
            error={formik.touched.uom_name && !!formik.errors.uom_name}
            placeholder={t?.enter_uom_name || 'Enter UOM Description'}
            style={CommonStyles.input}
          />
          {formik.touched.uom_name && formik.errors.uom_name && (
            <HelperText type="error">{formik.errors.uom_name as string}</HelperText>
          )}
        </View>

        {/* Allow Decimal */}
        <View style={[CommonStyles.switchRow, { marginTop: 4, marginBottom: 4, paddingVertical: 6, paddingHorizontal: 8 }]}>
          <View>
            <Text style={CommonStyles.switchLabel}>{t?.allow_decimal}</Text>
          </View>
          <Switch
            value={formik.values.is_decimal_allow}
            onValueChange={(val) => {
              formik.setFieldValue('is_decimal_allow', val);
            }}
            trackColor={{ false: '#E5E7EB', true: `${selectedTheme.primary}50` }}
            thumbColor={formik.values.is_decimal_allow ? selectedTheme.primary : '#9CA3AF'}
          />
        </View>
      </View>
    </BottomModal>
  );
};

export default UomEditModal;
