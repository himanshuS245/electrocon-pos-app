import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Switch, ActivityIndicator } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { TextInput, Surface, IconButton, HelperText } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFormik } from 'formik';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import {
  AppDispatch,
  currentScreenLangData,
  userTheme,
  createNewVariant,
  editVariant,
  clearSingleVariant,
  single_variant,
  single_variant_loading,
  getSingleProduct,
  single_product,
  getAllVariantOfProduct,
  setGlobalLoading,
} from '@store';
import { theme } from '@theme';
import PageContainer from '@components/PageContainer';
import Breadcrumb from '@components/Breadcrumb';
import ROUTES from '@constants/route-constants';
import UomConfiguration from '../../uom/components/UomConfiguration';
import CustomImageUpload from '@/src/components/CustomImageUpload';
import useImageUpload from '@/src/hooks/useImageUpload';
import { createValidationSchema } from '@/src/constants/validations';
import { Utils } from '@/src/constants/utils';
import { CommonStyles } from '@/src/styles/common-styles';

const VariantFormScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { id, productId } = useLocalSearchParams();
  const isEdit = !!id;

  const tv: any = useSelector(currentScreenLangData('variants')) || {};
  const t: any = useSelector(currentScreenLangData('products')) || {};
  const c: any = useSelector(currentScreenLangData('common')) || {};
  const selectedTheme: any = useSelector(userTheme);

  const variant = useSelector(single_variant);
  const product = useSelector(single_product);
  const loading = useSelector(single_variant_loading);

  const { localImages, pickImages, removeLocalImage, handleUpload, clearLocalImages } = useImageUpload('variant');

  const [specName, setSpecName] = useState('');
  const [specDesc, setSpecDesc] = useState('');
  const [editingSpecIndex, setEditingSpecIndex] = useState<number | null>(null);

  const isCommonUOM = product?.is_common_uom;

  const variantSchema = createValidationSchema([
    "description",
    "product_id",
    "low_stock_limit",
    "reorder_level",
    "reorder_qty",
    "selling_price",
    isCommonUOM === 0 && "base_uom_id",
    "mrp",
    "wholesale_price",
    "retail_price",
    "special_price",
    "selling_code",
    "purchase_code"
  ].filter(Boolean));

  const handleAddSpec = () => {
    if (specName && specDesc) {
      const specs = [...(formik.values.specification || [])];
      if (editingSpecIndex !== null) {
        specs[editingSpecIndex] = { name: specName, description: specDesc };
        setEditingSpecIndex(null);
      } else {
        specs.push({ name: specName, description: specDesc });
      }
      formik.setFieldValue('specification', specs);
      setSpecName('');
      setSpecDesc('');
    }
  };

  const handleEditSpec = (index: number) => {
    const spec = formik.values.specification[index];
    setSpecName(spec.name);
    setSpecDesc(spec.description);
    setEditingSpecIndex(index);
  };

  const handleRemoveSpec = (index: number) => {
    if (editingSpecIndex === index) {
      setEditingSpecIndex(null);
      setSpecName('');
      setSpecDesc('');
    }
    const updated = [...formik.values.specification];
    updated.splice(index, 1);
    formik.setFieldValue('specification', updated);
  };

  const onSubmit = async (values: any) => {
    dispatch(setGlobalLoading(true));
    try {
      let res;
      const data = new FormData();
      Object.keys(values).forEach(key => {
        const val = (values as any)[key];
        if (key === 'allowUoms' || key === 'specification') {
          data.append(key, val);
        } else if (key === 'images') {
          // Handled via handleUpload
        } else if (['selling_price', 'mrp', 'wholesale_price', 'retail_price', 'special_price'].includes(key)) {
          data.append(key, Number(val).toFixed(2));
        } else {
          data.append(key, String(val));
        }
      });

      if (isEdit) {
        res = await dispatch(editVariant({ id: id as string, data: data }));
      } else {
        res = await dispatch(createNewVariant(data));
      }

      if (res.meta.requestStatus === 'fulfilled') {
        const newId = isEdit ? id : (res.payload as any)?.data?.variant_id || (res.payload as any)?.data?.[0]?.variant_id;

        if (newId) {
          await handleUpload(newId);
        }

        Toast.show({ type: 'success', text1: isEdit ? 'Variant updated' : 'Variant created' });
        router.back();
        await dispatch(getAllVariantOfProduct(productId));
      } else {
        const error = typeof (res?.payload) === 'string' ? res?.payload : (res?.payload?.message || 'Variant action failed');
        Toast.show({ type: 'error', text1: String(error) });
      }
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.message });
    } finally {
      formik.setSubmitting(false);
      dispatch(setGlobalLoading(false));
    }
  };

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      description: isEdit ? variant?.description : '',
      details: isEdit ? variant?.details : '',
      selling_price: isEdit ? variant?.selling_price : 0,
      mrp: isEdit ? variant?.mrp : 0,
      wholesale_price: isEdit ? variant?.wholesale_price : 0,
      retail_price: isEdit ? variant?.retail_price : 0,
      special_price: isEdit ? variant?.special_price : 0,
      selling_code: isEdit ? variant?.selling_code : '',
      purchase_code: isEdit ? variant?.purchase_code : '',
      is_include_gst: isEdit ? variant?.is_include_gst : 0,
      product_id: productId ? productId : isEdit ? variant?.product_id : null,
      low_stock_limit: isEdit ? variant?.low_stock_limit : 1,
      reorder_qty: isEdit ? variant?.reorder_qty : 0,
      reorder_level: isEdit ? variant?.reorder_level : 0,
      base_uom_id: isEdit ? variant?.base_uom_id : null,
      allowUoms: isEdit ? variant?.allowUoms || [] : [],
      specification: variant?.specification || [],
      images: variant?.variant_images || [],
    },
    validationSchema: variantSchema,
    onSubmit,
  });

  useEffect(() => {
    const initFetch = async () => {
      dispatch(setGlobalLoading(true));
      try {
        if (!isEdit) {
          clearLocalImages();
          dispatch(clearSingleVariant());
        }
        if (productId || variant?.product_id) {
          await dispatch(getSingleProduct(productId as string || variant?.product_id));
        }
      } finally {
        dispatch(setGlobalLoading(false));
      }
    };
    initFetch();
  }, [dispatch, productId, variant?.product_id]);

  useEffect(() => {
    return () => {
      clearLocalImages();
      dispatch(clearSingleVariant());
      formik.resetForm();
    };
  }, [dispatch]);

  const handleBackendImageDeleteSuccess = (uploadId: number) => {
    const updatedImages = (formik.values.images || []).filter((img: any) => img.upload_id !== uploadId);
    formik.setFieldValue('images', updatedImages);
  };

  const breadcrumbPaths = [
    { label: t.master, route: ROUTES.MAIN.DASHBOARD },
    { label: t.products, route: ROUTES.MAIN.PRODUCT },
    {
      label: product?.product_name || 'Variants',
      route: productId ? (ROUTES.MAIN.PRODUCT_VARIANT as string).replace('[id]', productId as string) : ROUTES.MAIN.PRODUCT
    },
    { label: isEdit ? c.edit : c.add },
  ];


  return (
    <PageContainer
      title={isEdit ? tv.edit_product_var : tv.new_product_var}
      onSubmit={formik.handleSubmit}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Breadcrumb paths={breadcrumbPaths} />

        <Surface style={styles.card} elevation={1}>
          <Text style={styles.cardTitle}>{tv.description} <Utils.StarDisplay /></Text>
          <TextInput
            label={tv.description}
            value={formik.values.description}
            onChangeText={formik.handleChange('description')}
            onBlur={formik.handleBlur('description')}
            error={formik.touched.description && !!formik.errors.description}
            mode="outlined"
            style={styles.input}
            dense
          />
          {formik.touched.description && formik.errors.description && (
            <HelperText type="error">{formik.errors.description as string}</HelperText>
          )}

          <TextInput
            label={tv.details}
            value={formik.values.details}
            onChangeText={formik.handleChange('details')}
            onBlur={formik.handleBlur('details')}
            mode="outlined"
            multiline
            numberOfLines={3}
            style={[styles.input, { height: 60 }]}
            dense
          />

          <View style={CommonStyles.formRow}>
            <View style={CommonStyles.flex1}>
              <TextInput
                label={tv.selling_code}
                value={formik.values.selling_code}
                onChangeText={formik.handleChange('selling_code')}
                mode="outlined"
                style={styles.input}
                error={formik.touched.selling_code && !!formik.errors.selling_code}
                dense
              />
            </View>
            <View style={CommonStyles.flex1}>
              <TextInput
                label={tv.purchase_code}
                value={formik.values.purchase_code}
                onChangeText={formik.handleChange('purchase_code')}
                mode="outlined"
                style={styles.input}
                error={formik.touched.purchase_code && !!formik.errors.purchase_code}
                dense
              />
            </View>
          </View>

          <View style={styles.switchRow}>
            <Text style={CommonStyles.fieldLabel}>{tv.include_gst}</Text>
            <Switch
              value={formik.values.is_include_gst === 1}
              onValueChange={(val: any) => { formik.setFieldValue('is_include_gst', val ? 1 : 0); }}
              trackColor={{ false: '#E5E7EB', true: `${selectedTheme.primary}50` }}
              thumbColor={formik.values.is_include_gst ? selectedTheme.primary : '#9CA3AF'}
            />
          </View>
        </Surface>

        <Surface style={styles.card} elevation={1}>
          <Text style={styles.cardTitle}>{tv.pricing || 'Pricing'}</Text>
          <View style={CommonStyles.formRow}>
            <View style={CommonStyles.flex1}>
              <TextInput
                label={tv.selling_price}
                value={String(formik.values.selling_price)}
                onChangeText={(val) => formik.setFieldValue('selling_price', Number(val) || 0)}
                keyboardType="numeric"
                mode="outlined"
                style={styles.input}
                error={formik.touched.selling_price && !!formik.errors.selling_price}
                dense
              />
            </View>
            <View style={CommonStyles.flex1}>
              <TextInput
                label={tv.mrp}
                value={String(formik.values.mrp)}
                onChangeText={(val) => formik.setFieldValue('mrp', Number(val) || 0)}
                keyboardType="numeric"
                mode="outlined"
                style={styles.input}
                error={formik.touched.mrp && !!formik.errors.mrp}
                dense
              />
            </View>
          </View>
          <View style={CommonStyles.formRow}>
            <View style={CommonStyles.flex1}>
              <TextInput
                label={tv.wholesale_price}
                value={String(formik.values.wholesale_price)}
                onChangeText={(val) => formik.setFieldValue('wholesale_price', Number(val) || 0)}
                keyboardType="numeric"
                mode="outlined"
                style={styles.input}
                error={formik.touched.wholesale_price && !!formik.errors.wholesale_price}
                dense
              />
            </View>
            <View style={CommonStyles.flex1}>
              <TextInput
                label={tv.retail_price}
                value={String(formik.values.retail_price)}
                onChangeText={(val) => formik.setFieldValue('retail_price', Number(val) || 0)}
                keyboardType="numeric"
                mode="outlined"
                style={styles.input}
                error={formik.touched.retail_price && !!formik.errors.retail_price}
                dense
              />
            </View>
          </View>
          <View style={CommonStyles.formRow}>
            <View style={CommonStyles.flex1}>
              <TextInput
                label={tv.special_price}
                value={String(formik.values.special_price)}
                onChangeText={(val) => formik.setFieldValue('special_price', Number(val) || 0)}
                keyboardType="numeric"
                mode="outlined"
                style={styles.input}
                error={formik.touched.special_price && !!formik.errors.special_price}
                dense
              />
            </View>
          </View>
        </Surface>

        <Surface style={styles.card} elevation={1}>
          <View style={CommonStyles.formRow}>
            <View style={CommonStyles.flex1}>
              <TextInput
                label={tv.low_stock}
                value={String(formik.values.low_stock_limit)}
                onChangeText={(val) => formik.setFieldValue('low_stock_limit', Number(val) || 1)}
                keyboardType="numeric"
                mode="outlined"
                style={styles.input}
                error={formik.touched.low_stock_limit && !!formik.errors.low_stock_limit}
                dense
              />
            </View>
            <View style={CommonStyles.flex1}>
              <TextInput
                label={tv.reorder_level}
                value={String(formik.values.reorder_level)}
                onChangeText={(val) => formik.setFieldValue('reorder_level', Number(val) || 0)}
                keyboardType="numeric"
                mode="outlined"
                style={styles.input}
                error={formik.touched.reorder_level && !!formik.errors.reorder_level}
                dense
              />
            </View>
          </View>
          <View style={CommonStyles.formRow}>
            <View style={CommonStyles.flex1}>
              <TextInput
                label={tv.reorder_qty}
                value={String(formik.values.reorder_qty)}
                onChangeText={(val) => formik.setFieldValue('reorder_qty', Number(val) || 0)}
                keyboardType="numeric"
                mode="outlined"
                style={styles.input}
                error={formik.touched.reorder_qty && !!formik.errors.reorder_qty}
                dense
              />
            </View>
          </View>
        </Surface>

        <Surface style={styles.card} elevation={1}>
          <UomConfiguration
            baseUomId={formik.values.base_uom_id}
            allowUoms={formik.values.allowUoms}
            onBaseUomChange={(id) => formik.setFieldValue('base_uom_id', id)}
            onAllowUomsChange={(links) => formik.setFieldValue('allowUoms', links)}
            errors={formik.errors}
            touched={formik.touched}
            isEdit={isEdit}
            required={isCommonUOM === 0}
          />
        </Surface>

        <Surface style={styles.card} elevation={1}>
          <View style={styles.specHeader}>
            <Text style={styles.cardTitle}>{tv.specification || 'Specifications'}</Text>
          </View>
          <View style={styles.specInputRow}>
            <TextInput
              placeholder={tv.name}
              value={specName}
              onChangeText={setSpecName}
              mode="outlined"
              style={[styles.input, CommonStyles.flex1]}
              dense
            />
            <TextInput
              placeholder={tv.variant_description}
              value={specDesc}
              onChangeText={setSpecDesc}
              mode="outlined"
              style={[styles.input, CommonStyles.flex1]}
              dense
            />
            <TouchableOpacity
              onPress={handleAddSpec}
              style={[styles.addSpecBtn, { backgroundColor: selectedTheme.primary }]}
              disabled={!specName || !specDesc}
            >
              <MaterialCommunityIcons name={editingSpecIndex !== null ? "check" : "plus"} size={24} color="#fff" />
            </TouchableOpacity>
          </View>
          {formik.values?.specification?.map((spec: any, index: number) => (
            <View key={index} style={styles.specItem}>
              <View style={CommonStyles.flex1}>
                <Text style={styles.specName}>{spec.name}</Text>
                <Text style={styles.specDesc}>{spec.description}</Text>
              </View>
              <View style={styles.specActions}>
                <IconButton
                  icon="pencil-outline"
                  iconColor={selectedTheme.primary}
                  size={20}
                  onPress={() => handleEditSpec(index)}
                />
                <IconButton
                  icon="delete-outline"
                  iconColor={theme.colors.error}
                  size={20}
                  onPress={() => handleRemoveSpec(index)}
                />
              </View>
            </View>
          ))}
        </Surface>

        <Surface style={styles.card} elevation={1}>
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
  center: { flex: 1, ...CommonStyles.centerContent },
  scrollContent: { ...CommonStyles.screenContent, paddingBottom: 100 },
  card: { ...CommonStyles.formCard },
  cardTitle: { ...CommonStyles.cardTitle },
  input: { ...CommonStyles.input, marginBottom: 12 },
  switchRow: { ...CommonStyles.switchRow, marginTop: 0 },
  specHeader: { ...CommonStyles.sectionHeaderRow, marginBottom: 12 },
  specInputRow: { ...CommonStyles.rowAlignCenter, gap: 8, marginBottom: 16 },
  addSpecBtn: { width: 38, height: 38, borderRadius: 8, marginBottom:9, ...CommonStyles.centerContent },
  specItem: { ...CommonStyles.rowSpaceBetween, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  specName: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
  specDesc: { fontSize: 13, color: '#64748B' },
  specActions: { ...CommonStyles.rowAlignCenter },
});

export default VariantFormScreen;
