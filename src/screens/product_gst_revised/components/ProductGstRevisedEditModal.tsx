import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { TextInput, HelperText } from 'react-native-paper';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { useDispatch, useSelector } from 'react-redux';
import Toast from 'react-native-toast-message';

import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import {
  createNewProductGstRevised,
  getActiveProductsAction,
  updateProductGstRevisedById,
  productGstRevised_active_products
} from '../productGstRevisedSlice';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import { theme } from '@theme';
import { Utils } from '@/src/services';
import { CommonStyles as styles } from '@/src/styles/common-styles';

interface ProductGstRevisedEditModalProps {
  visible: boolean;
  onHide: () => void;
  onSuccess: () => void;
  editData?: any;
}

const ProductGstRevisedEditModal: React.FC<ProductGstRevisedEditModalProps> = ({
  visible,
  onHide,
  onSuccess,
  editData,
}) => {
  const t = useSelector(currentScreenLangData('product_gst_revised'));
  const dispatch = useDispatch<AppDispatch>();

  const activeProducts = useSelector(productGstRevised_active_products);
  const { createLoading, updateLoading } = useSelector((state: any) => state.productGstRevised);

  const validationSchema = Yup.object().shape({
    product_id: Yup.string().required(t.product_required),
    gst_rate: Yup.number()
      .required(t.gst_rate_required)
      .min(0, t.min_gst)
      .max(100, t.max_gst),
    execute_date: Yup.string().required(t.date_required),
  });

  const formik = useFormik({
    initialValues: {
      product_id: null,
      old_gst_rate: 0,
      gst_rate: '',
      execute_date: '',
    },
    validationSchema,
    onSubmit: async (values) => {
      dispatch(setGlobalLoading(true));
      try {
        let resultAction;
        const payload = {
          ...values,
          execute_date: Utils.DateFormate(values.execute_date, 'YYYY-MM-DD')
        };

        if (editData) {
          resultAction = await dispatch(updateProductGstRevisedById({
            id: editData.product_gst_revised_id,
            data: payload
          }));
        } else {
          resultAction = await dispatch(createNewProductGstRevised(payload));
        }

        if (editData ? updateProductGstRevisedById.fulfilled.match(resultAction) : createNewProductGstRevised.fulfilled.match(resultAction)) {
          Toast.show({
            type: 'success',
            text1: editData ? t.update_success : t.create_success,
          });
          onSuccess();
          handleClose();
        } else {
          Toast.show({
            type: 'error',
            text1: (resultAction.payload as any)?.message || 'Something went wrong',
          });
        }
      } finally {
        dispatch(setGlobalLoading(false));
      }
    },
  });

  useEffect(() => {
    if (visible) {
      dispatch(getActiveProductsAction());
      if (editData) {
        formik.setValues({
          product_id: editData.product_id,
          old_gst_rate: editData.old_gst_rate,
          gst_rate: editData.gst_rate.toString(),
          execute_date: editData.execute_date,
        });
      }
    }
  }, [visible, editData]);

  const handleClose = () => {
    formik.resetForm();
    onHide();
  };

  const productOptions = useMemo(() => {
    return activeProducts.map((item: any) => ({
      label: `${item.product_name} (${item.gst_rate}%)`,
      value: item.product_id,
      gst_rate: item.gst_rate,
    }));
  }, [activeProducts]);

  const handleProductChange = (val: any) => {
    formik.setFieldValue('product_id', val);
    const selectedProduct = productOptions.find((p) => p.value === val);
    if (selectedProduct) {
      formik.setFieldValue('old_gst_rate', selectedProduct.gst_rate);
    }
  };

  return (
    <BottomModal
      visible={visible}
      onHide={handleClose}
      title={editData ? t.edit_revision : t.new_revision}
      onSubmit={formik.handleSubmit}
      loading={createLoading || updateLoading}
    >
      <View style={{ gap: 8 }}>
        <View style={[styles.formGroup, { marginBottom: 0 }]}>
          <CustomDropdown
            label={t.product_name}
            placeholder={t.select_product}
            options={productOptions}
            value={formik.values.product_id}
            onSelect={handleProductChange}
            searchable
            disabled={false}
            containerStyle={{ marginVertical: 0 }}
          />
          {formik.touched.product_id && formik.errors.product_id && (
            <HelperText type="error">{formik.errors.product_id as string}</HelperText>
          )}
        </View>

        <TextInput
          label={t.old_gst_rate}
          value={formik.values.old_gst_rate.toString()}
          mode="outlined"
          disabled
          dense
          style={[styles.input, { marginBottom: 0 }]}
          right={<TextInput.Affix text="%" />}
        />

        <View style={[styles.formGroup, { marginBottom: 0 }]}>
          <TextInput
            label={t.new_gst_rate}
            placeholder={t.enter_gst}
            value={formik.values.gst_rate}
            onChangeText={formik.handleChange('gst_rate')}
            onBlur={formik.handleBlur('gst_rate')}
            keyboardType="numeric"
            mode="outlined"
            dense
            style={[styles.input, { marginBottom: 0 }]}
            error={formik.touched.gst_rate && !!formik.errors.gst_rate}
            right={<TextInput.Affix text="%" />}
          />
          {formik.touched.gst_rate && formik.errors.gst_rate && (
            <HelperText type="error">{formik.errors.gst_rate as string}</HelperText>
          )}
        </View>

        <SimpliDateTimePicker
          label={t.execute_date}
          placeholder={t.select_date}
          value={formik.values.execute_date}
          onChange={(date: string) => formik.setFieldValue('execute_date', date)}
          error={formik.touched.execute_date ? (formik.errors.execute_date as string) : ''}
          mode="date"
          minimumDate={new Date()}
        />
      </View>
    </BottomModal>
  );
};



export default ProductGstRevisedEditModal;
