import React, { useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Modal,
  ActivityIndicator,
  ScrollView
} from 'react-native';
import { AppText as Text } from '@components/AppText';
import { TextInput, HelperText } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import Toast from 'react-native-toast-message';

import { AppDispatch, currentScreenLangData, userTheme } from '@store';
import {
  fetchUomConversions,
  fetchUomDD,
  uomConversionsData,
  uomDDData,
  uomConversionsLoading,
} from '../uomSlice';
import uomService from '../uomService';
import theme, { theme as globalTheme } from '@theme';
import ConfirmDialog from '@components/ConfirmDialog';
import CustomDropdown from '@components/CustomDropdown';
import { CommonStyles } from '@/src/styles/common-styles';

interface UomConversionModalProps {
  visible: boolean;
  onHide: () => void;
  selectedUom: any; // { uom_id, uom_code, uom_name }
}

const UomConversionModal: React.FC<UomConversionModalProps> = ({
  visible,
  onHide,
  selectedUom,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const t = useSelector(currentScreenLangData('uom'));
  const c = useSelector(currentScreenLangData('common'));
  const selectedTheme = useSelector(userTheme);
  const conversions = useSelector(uomConversionsData);
  const uomDD = useSelector(uomDDData);
  const conversionsLoading = useSelector(uomConversionsLoading);

  const [editingConversion, setEditingConversion] = React.useState<any>(null);
  const [confirmDelete, setConfirmDelete] = React.useState<any>(null);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      to_uom_id: (editingConversion?.to_uom_id || null) as string | null,
      conversion_factor: (editingConversion?.conversion_factor || '') as string | number,
    },
    validationSchema: Yup.object({
      to_uom_id: Yup.string().required('To UOM is required'),
      conversion_factor: Yup.number()
        .typeError('Invalid factor')
        .positive('Factor must be positive')
        .required('Conversion factor is required'),
    }),
    onSubmit: async (values) => {
      try {
        const payload = {
          from_uom_id: selectedUom.uom_id,
          to_uom_id: values.to_uom_id,
          conversion_factor: Number(values.conversion_factor),
        };

        if (editingConversion) {
          await uomService.updateUomConversion(editingConversion.uom_conversion_id, payload);
          Toast.show({ type: 'success', text1: 'Conversion updated successfully' });
        } else {
          await uomService.createUomConversion(payload);
          Toast.show({ type: 'success', text1: 'Conversion created successfully' });
        }

        formik.resetForm();
        setEditingConversion(null);
        if (selectedUom?.uom_id) {
          dispatch(fetchUomConversions(selectedUom.uom_id));
        }
      } catch (err: any) {
        const errorMsg = err?.message || 'Failed to save conversion';
        Toast.show({ type: 'error', text1: errorMsg });
      } finally {
        formik.setSubmitting(false);
      }
    },
  });

  useEffect(() => {
    if (visible && selectedUom?.uom_id) {
      dispatch(fetchUomConversions(selectedUom.uom_id));
      dispatch(fetchUomDD());
    }
  }, [visible, selectedUom, dispatch]);

  const handleEdit = (item: any) => {
    setEditingConversion(item);
  };

  const handleCancelEdit = () => {
    setEditingConversion(null);
    formik.resetForm();
  };

  const handleDeleteConfirm = async () => {
    if (!confirmDelete) return;
    try {
      await uomService.deleteUomConversion(confirmDelete.uom_conversion_id);
      Toast.show({ type: 'success', text1: 'Conversion deleted successfully' });
      if (selectedUom?.uom_id) {
        dispatch(fetchUomConversions(selectedUom.uom_id));
      }
    } catch (err: any) {
      const errorMsg = err?.message || 'Failed to delete conversion';
      Toast.show({ type: 'error', text1: errorMsg });
    } finally {
      setConfirmDelete(null);
    }
  };

  const filteredToUoms = uomDD.filter((u: any) => u.uom_id !== selectedUom?.uom_id).map((u: any) => ({
    label: u.uom_code,
    value: u.uom_id,
  }));

  const conversionLabel = useMemo(() => {
    if (!formik.values.to_uom_id) return t?.conversion_factor || 'Conversion Factor';
    const linkUOM = uomDD?.find((u: any) => u.uom_id === formik.values.to_uom_id);
    if (!selectedUom || !linkUOM) return t?.conversion_factor || 'Conversion Factor';

    if (formik.values.conversion_factor && !isNaN(Number(formik.values.conversion_factor))) {
      return `1 ${selectedUom.uom_code} = ${Number(formik.values.conversion_factor)} ${linkUOM.uom_code}`;
    }
    return `1 ${selectedUom.uom_code} = ? ${linkUOM.uom_code}`;
  }, [selectedUom, formik.values.to_uom_id, formik.values.conversion_factor, uomDD, t]);

  const renderConversionItem = ({ item }: { item: any }) => (
    <View style={styles.conversionCard}>
      <View style={styles.conversionInfo}>
        <Text variant='body' style={styles.conversionText}>
          1 <Text variant='body' style={styles.bold}>{item.from_uom_code}</Text> = {item.conversion_factor} <Text variant='body' style={styles.bold}>{item.to_uom_code}</Text>
        </Text>
      </View>
      <View style={styles.cardActions}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => handleEdit(item)}>
          <MaterialCommunityIcons name="pencil-outline" size={20} color={theme.colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => setConfirmDelete(item)}>
          <MaterialCommunityIcons name="delete-outline" size={20} color={theme.colors.error} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <>
      <Modal visible={visible} transparent animationType="slide" onRequestClose={onHide}>
        <View style={styles.overlay}>
          <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onHide} />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.sheet}
          >
            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.title} numberOfLines={1}>
                {(selectedUom?.uom_code || selectedUom?.uom_name) + ' ' + (t?.conversions || 'Conversions')}
              </Text>
              <TouchableOpacity style={styles.closeBtn} onPress={onHide}>
                <MaterialCommunityIcons name="close" size={22} color={globalTheme.colors.onSurface} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.content}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 24 }}
            >
              {/* Form */}
              <View style={CommonStyles.formSection}>
                <Text variant='subtitle' style={[CommonStyles.formTitle, styles.darkBlueText]}>{editingConversion ? (t?.edit_conversion) : (t?.add_conversion)}</Text>

                <View style={CommonStyles.formGroup}>
                  <TextInput
                    label={t?.from_uom || 'From UOM'}
                    mode="outlined"
                    dense
                    value={selectedUom?.uom_code || ''}
                    editable={false}
                    style={CommonStyles.input}
                  />
                </View>

                <View style={CommonStyles.formGroup}>
                  <Text variant='body' style={[CommonStyles.fieldLabel, styles.darkBlueText]}>{t?.to_uom || 'To UOM'} <Text style={CommonStyles.required}>*</Text></Text>
                  <CustomDropdown
                    options={filteredToUoms}
                    value={formik.values.to_uom_id}
                    onSelect={(value) => {
                      formik.setFieldValue('to_uom_id', value);
                    }}
                    placeholder={t?.select_to_uom || 'Select To UOM'}
                  />
                  {formik.touched.to_uom_id && formik.errors.to_uom_id && (
                    <HelperText type="error">{formik.errors.to_uom_id as string}</HelperText>
                  )}
                </View>

                <View style={CommonStyles.formGroup}>
                  <TextInput
                    label={conversionLabel}
                    mode="outlined"
                    dense
                    value={String(formik.values.conversion_factor)}
                    onChangeText={formik.handleChange('conversion_factor')}
                    onBlur={formik.handleBlur('conversion_factor')}
                    error={formik.touched.conversion_factor && !!formik.errors.conversion_factor}
                    keyboardType="numeric"
                    placeholder={t?.enter_conversion_factor || 'Enter Conversion Factor'}
                    style={CommonStyles.input}
                  />
                  {formik.touched.conversion_factor && formik.errors.conversion_factor && (
                    <HelperText type="error">{formik.errors.conversion_factor as string}</HelperText>
                  )}
                </View>

                <View style={CommonStyles.formActions}>
                  {editingConversion && (
                    <TouchableOpacity
                      style={[CommonStyles.btn, CommonStyles.btnCancel]}
                      onPress={handleCancelEdit}
                      disabled={formik.isSubmitting}
                    >
                      <Text style={CommonStyles.btnCancelText}>Cancel</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[CommonStyles.btn, CommonStyles.btnSubmit, { backgroundColor: selectedTheme.primary }]}
                    onPress={() => formik.handleSubmit()}
                    disabled={formik.isSubmitting}
                  >
                    {formik.isSubmitting ? <ActivityIndicator size="small" color="#fff" /> : <Text style={CommonStyles.btnSubmitText}>{editingConversion ? 'Update' : 'Add'}</Text>}
                  </TouchableOpacity>
                </View>
              </View>

              {/* List */}
              <View style={styles.listSection}>
                <View style={styles.listHeaderRow}>
                  {conversionsLoading && <ActivityIndicator size="small" color={selectedTheme.primary} />}
                </View>
                {conversions && conversions.length > 0 ? (
                  conversions.map((item: any) => (
                    <View key={String(item.uom_conversion_id)}>
                      {renderConversionItem({ item })}
                    </View>
                  ))
                ) : (
                  <Text variant='subtitle' style={styles.emptyText}>{t?.no_conversions_found || 'No conversions available.'}</Text>
                )}
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      <ConfirmDialog
        visible={!!confirmDelete}
        type="delete"
        message={c.delete_conversion_confirm}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setConfirmDelete(null)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'transparent',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    backgroundColor: globalTheme.colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    height: '90%',
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
  },
  header: {
    ...CommonStyles.rowAlignCenter,
    paddingHorizontal: globalTheme.spacing.m,
    paddingTop: globalTheme.spacing.m,
    paddingBottom: globalTheme.spacing.s,
    borderBottomWidth: 1,
    borderBottomColor: globalTheme.colors.outline,
  },
  title: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    color: globalTheme.colors.onSurface,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    ...CommonStyles.centerContent,
    backgroundColor: globalTheme.colors.surface,
  },
  content: {
    flex: 1,
    padding: globalTheme.spacing.m,
  },
  listSection: {
    backgroundColor: globalTheme.colors.surface,
    padding: globalTheme.spacing.s,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: globalTheme.colors.outline,
    marginBottom: globalTheme.spacing.m,
  },
  listHeaderRow: {
    ...CommonStyles.rowSpaceBetween,
    marginBottom: globalTheme.spacing.s,
  },
  listTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: globalTheme.colors.onSurface,
  },
  conversionCard: {
    ...CommonStyles.rowSpaceBetween,
    backgroundColor: globalTheme.colors.background,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: globalTheme.colors.outline,
    marginBottom: globalTheme.spacing.s,
  },
  conversionInfo: {
    flex: 1,
  },
  conversionText: {
    fontSize: 14,
    color: globalTheme.colors.onSurface,
  },
  bold: {
    fontWeight: '700',
  },
  actionBtn: {
    padding: 4,
    backgroundColor: globalTheme.colors.surface,
    borderRadius: 6,
  },
  cardActions: {
    ...CommonStyles.formActions,
    marginTop: 0,
  },
  emptyText: {
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: globalTheme.spacing.l,
  },
  darkBlueText: {
    color: '#1E3A8A',
  },
});

export default UomConversionModal;
