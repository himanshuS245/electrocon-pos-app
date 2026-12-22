import React, { useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { TextInput, Surface, HelperText } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import Toast from 'react-native-toast-message';

import {
  AppDispatch,
  currentScreenLangData,
  userTheme,
  getSingleProduct,
  createNewProduct,
  editProduct,
  clearSingleProduct,
  single_product,
  single_product_loading,
  user_company,
  product_cats,
  getAllProductsPagination,
  setGlobalLoading,
} from '@store';
import { theme } from '@theme';
import PageContainer from '@components/PageContainer';
import Breadcrumb from '@components/Breadcrumb';
import ROUTES from '@constants/route-constants';
import CustomDropdown from '@/src/components/CustomDropdown';
import UomConfiguration from '../../uom/components/UomConfiguration';
import { DEFAULT_PAGINATION } from '@/src/constants/common-constants';
import CustomImageUpload from '@/src/components/CustomImageUpload';
import useImageUpload from '@/src/hooks/useImageUpload';
import { createValidationSchema } from '@/src/constants/validations';
import { CommonStyles } from '@/src/styles/common-styles';

const ProductFormScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const isEdit = !!id;

  const t = useSelector(currentScreenLangData('products')) || {};
  const c: any = useSelector(currentScreenLangData('common')) || {};
  const selectedTheme = useSelector(userTheme);

  const product = useSelector(single_product);
  const loading = useSelector(single_product_loading);
  const categories = useSelector(product_cats) || [];
  const companies = useSelector(user_company) || [];

  const { localImages, pickImages, removeLocalImage, handleUpload, clearLocalImages } = useImageUpload('product');

  const productSchema = createValidationSchema(["product_name", "description", "category_id", "base_uom_id", "hsn_code", "gst_rate", "company_id"]);

  const onSubmit = async (values: any) => {
    dispatch(setGlobalLoading(true));
    try {
      let res;
      if (isEdit) {
        const updateData = new FormData();
        Object.keys(values).forEach(key => {
          if (key === 'allowUoms') {
            updateData.append(key, JSON.stringify(values[key as keyof typeof values]));
          } else if (key === 'images') {
            // In edit mode web pattern, 'images' is the current backend images state
          } else {
            updateData.append(key, String(values[key as keyof typeof values]));
          }
        });
        res = await dispatch(editProduct({ id: id as string, data: updateData }));
      } else {
        const createData = new FormData();
        Object.keys(values).forEach(key => {
          if (key === 'allowUoms') {
            createData.append(key, JSON.stringify(values[key as keyof typeof values]));
          } else if (key === 'images') {
            // Handled via handleUpload
          } else {
            createData.append(key, String(values[key as keyof typeof values]));
          }
        });
        res = await dispatch(createNewProduct(createData));
      }

      if (res.meta.requestStatus === 'fulfilled') {
        const newId = isEdit ? id : (res.payload as any)?.data?.product_id || (res.payload as any)?.data?.[0]?.product_id;

        if (newId) {
          await handleUpload(newId);
        }

        Toast.show({ type: 'success', text1: isEdit ? 'Product updated' : 'Product created' });
        router.replace(ROUTES.MAIN.PRODUCT as any);
        dispatch(getAllProductsPagination(DEFAULT_PAGINATION));
      } else {
        const error = typeof (res?.payload) === 'string' ? res?.payload : (res?.payload?.message || 'Failed to save product');
        Toast.show({ type: 'error', text1: String(error) });
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.message });
    } finally {
      dispatch(setGlobalLoading(false));
      formik.setSubmitting(false);
    }
  };

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      product_name: product?.product_name || '',
      category_id: product?.category_id || '',
      company_id: product?.company_id || '',
      base_uom_id: product?.base_uom_id || null,
      hsn_code: product?.hsn_code || '',
      gst_rate: product?.gst_rate || 0,
      description: product?.description || '',
      allowUoms: product?.allowUoms || [],
      is_common_uom: product?.is_common_uom || 0,
      images: product?.product_image || [],
    },
    validationSchema: productSchema,
    onSubmit,
  });

  useEffect(() => {
    return () => {
      if (!isEdit) {
        clearLocalImages();
      }
      dispatch(clearSingleProduct());
      formik.resetForm();
    };
  }, [isEdit, dispatch]);

  const handleCategoryChange = (catId: number) => {
    formik.setFieldValue('category_id', catId);
    const selectedCat = categories.find((cat: any) => cat.category_id === catId);
    if (selectedCat) {
      formik.setFieldValue('hsn_code', selectedCat.code || '');
      formik.setFieldValue('gst_rate', selectedCat.rate || 0);
    }
  };

  const categoryOptions = categories.map((cat: any) => ({ label: cat.category_name, value: cat.category_id }));
  const companyOptions = companies.map((comp: any) => ({ label: comp.company_name, value: comp.company_id }));

  const breadcrumbPaths = [
    { label: 'Masters', route: ROUTES.MAIN.DASHBOARD },
    { label: t.products || 'Products', route: ROUTES.MAIN.PRODUCT },
    { label: isEdit ? c.edit : c.add },
  ];

  const handleBackendImageDeleteSuccess = (uploadId: number) => {
    const updatedImages = (formik.values.images || []).filter((img: any) => img.upload_id !== uploadId);
    formik.setFieldValue('images', updatedImages);
  };

  if (loading && isEdit) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: "center" }}>
        <ActivityIndicator size="large" color={selectedTheme.primary} />
      </View>
    );
  }

  return (
    <PageContainer
      title={isEdit ? t.edit_product : t.new_product}
      onSubmit={formik.handleSubmit}
      isSubmitLoading={formik.isSubmitting}
    >
      <ScrollView contentContainerStyle={CommonStyles.screenContent} showsVerticalScrollIndicator={false}>
        <Breadcrumb paths={breadcrumbPaths} />

        <Surface style={CommonStyles.formCard} elevation={1}>
          <Text style={CommonStyles.cardTitle}>{t.product_details || 'Product Details'}</Text>

          <View style={CommonStyles.formGroup}>
            <Text style={CommonStyles.fieldLabel}>{t.category}</Text>
            <CustomDropdown
              options={categoryOptions}
              value={formik.values.category_id}
              onSelect={handleCategoryChange}
              placeholder={t.category}
              searchable
            />
            {formik.touched.category_id && formik.errors.category_id && (
              <HelperText type="error">{formik.errors.category_id as string}</HelperText>
            )}
          </View>

          <TextInput
            label={t.product_name}
            value={formik.values.product_name}
            onChangeText={formik.handleChange('product_name')}
            onBlur={formik.handleBlur('product_name')}
            error={formik.touched.product_name && !!formik.errors.product_name}
            mode="outlined"
            style={CommonStyles.input}
          />

          <View style={CommonStyles.formRow}>
            <TextInput
              label={t.hsn}
              value={formik.values.hsn_code}
              mode="outlined"
              disabled
              style={[CommonStyles.input, CommonStyles.flex1]}
            />
            <TextInput
              label={`${t.gst_rate} (%)`}
              value={String(formik.values.gst_rate)}
              mode="outlined"
              disabled
              style={[CommonStyles.input, CommonStyles.flex1]}
            />
          </View>

          <View style={CommonStyles.formGroup}>
            <TextInput
              label={t.description}
              value={formik.values.description}
              onChangeText={formik.handleChange('description')}
              onBlur={formik.handleBlur('description')}
              mode="outlined"
              multiline
              numberOfLines={3}
              style={[CommonStyles.input, styles.textArea, { marginBottom: 0 }]}
              error={formik.touched.description && !!formik.errors.description}
              dense
            />
            {formik.touched.description && formik.errors.description && (
              <HelperText type="error">{formik.errors.description as string}</HelperText>
            )}
          </View>

          <View style={CommonStyles.formGroupLarge}>
            <Text style={CommonStyles.fieldLabel}>{t.company}</Text>
            <CustomDropdown
              options={companyOptions}
              value={formik.values.company_id}
              onSelect={(val) => formik.setFieldValue('company_id', val)}
              placeholder={t.company}
              searchable
            />
          </View>
        </Surface>

        <Surface style={CommonStyles.formCard} elevation={1}>
          <UomConfiguration
            baseUomId={formik.values.base_uom_id}
            allowUoms={formik.values.allowUoms}
            onBaseUomChange={(id) => formik.setFieldValue('base_uom_id', id)}
            onAllowUomsChange={(links) => formik.setFieldValue('allowUoms', links)}
            errors={formik.errors}
            touched={formik.touched}
            isEdit={isEdit}
          />
        </Surface>

        <Surface style={CommonStyles.formCard} elevation={1}>
          <CustomImageUpload
            title={c.attachments}
            backendImages={formik.values.images || []}
            localImages={localImages}
            onPickImages={pickImages}
            onRemoveLocal={removeLocalImage}
            onBackendDeleteSuccess={handleBackendImageDeleteSuccess}
            limit={10}
          />
        </Surface>
      </ScrollView>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  textArea: {
    height: 80,
  },
});

export default ProductFormScreen;
