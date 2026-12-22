import React, { useEffect, useState, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@/src/store';
import {
    createProductCategory,
    updateProductCategory,
    getProductCatById,
    product_cat_single,
    product_cat_single_loading
} from '@/src/screens/product_category/product_category_slice';
import { createValidationSchema } from '@/src/constants/validations';
import BottomModal from '@/src/components/BottomModal';
import { TextInput, HelperText } from 'react-native-paper';
import { AppText as Text } from '@/src/components/AppText';
import { theme as globalTheme } from '@theme';
import Toast from 'react-native-toast-message';
import { CommonStyles } from '@/src/styles/common-styles';

interface ProductCategoryEditModalProps {
    visible: boolean;
    onHide: () => void;
    isEdit: boolean;
    editId: number | null;
    onSuccess: () => void;
}

const ProductCategoryEditModal: React.FC<ProductCategoryEditModalProps> = ({
    visible,
    onHide,
    isEdit,
    editId,
    onSuccess,
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData('product_category'));
    const c = useSelector(currentScreenLangData('common'));
    const initialData = useSelector(product_cat_single);
    const isLoadingSingle = useSelector(product_cat_single_loading);

    const validationSchema = useMemo(() =>
        createValidationSchema(['category_name', 'type', 'code', 'rate', 'description']),
        [t, c]);

    const typeOptions = [
        { label: t.hsn, value: 'HSN' },
        { label: t.sac, value: 'SAC' }
    ];

    const formik = useFormik({
        enableReinitialize: true,
        initialValues: {
            category_name: (isEdit ? initialData?.category_name : '') || '',
            type: (isEdit ? initialData?.type : 'HSN') || 'HSN',
            code: (isEdit ? initialData?.code : '') || '',
            rate: (isEdit ? initialData?.rate : '') || '',
            description: (isEdit ? initialData?.description : '') || '',
        },
        validationSchema,
        onSubmit: async (values) => {
            dispatch(setGlobalLoading(true));
            try {
                const payload = {
                    ...values,
                    category_id: isEdit ? editId : 0,
                };

                const res = isEdit
                    ? await dispatch(updateProductCategory(payload))
                    : await dispatch(createProductCategory(payload));

                if (updateProductCategory.fulfilled.match(res) || createProductCategory.fulfilled.match(res)) {
                    Toast.show({
                        type: 'success',
                        text1: isEdit ? 'Category updated successfully' : 'Category created successfully',
                    });
                    onSuccess();
                    onHide();
                } else {
                    const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to save category');
                    if (/code/i.test(errorMsg)) {
                        formik.setFieldError('code', errorMsg);
                    }
                    Toast.show({ type: 'error', text1: errorMsg });
                }
            } catch (error: any) {
                Toast.show({ type: 'error', text1: error?.message || 'Failed to process category request' });
            } finally {
                formik.setSubmitting(false);
                dispatch(setGlobalLoading(false));
            }
        },
    });

    useEffect(() => {
        if (visible && isEdit && editId) {
            dispatch(getProductCatById(editId));
        }
    }, [visible, isEdit, editId]);

    useEffect(() => {
        if (!visible) {
            formik.resetForm();
        }
    }, [visible]);

    return (
        <BottomModal
            visible={visible}
            onHide={onHide}
            title={isEdit ? t.edit_product_cat : t.new_product_cat}
            loading={(isLoadingSingle && isEdit) || formik.isSubmitting}
            onSubmit={formik.handleSubmit}
            onCancel={onHide}
            scrollEnabled={true}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 150 }}
                    style={{ flex: 1 }}
                >
                    <View style={styles.form}>
                    <View style={CommonStyles.formGroup}>
                        <TextInput
                            label={t.category}
                            value={formik.values.category_name}
                            onChangeText={formik.handleChange('category_name')}
                            onBlur={() => formik.setFieldTouched('category_name', true)}
                            error={formik.touched.category_name && !!formik.errors.category_name}
                            mode="outlined"
                            style={CommonStyles.input}
                        />
                        {formik.touched.category_name && formik.errors.category_name && (
                            <HelperText type="error">{formik.errors.category_name as string}</HelperText>
                        )}
                    </View>

                    <View style={styles.typeToggleContainer}>
                        <Text style={CommonStyles.fieldLabel}>{t.type}</Text>
                        <View style={styles.toggleRow}>
                            {typeOptions.map((opt) => (
                                <TouchableOpacity
                                    key={opt.value}
                                    style={[
                                        styles.toggleButton,
                                        formik.values.type === opt.value && styles.activeToggle
                                    ]}
                                    onPress={() => {
                                        if (formik.values.type !== opt.value) {
                                            formik.setFieldValue('type', opt.value);
                                        }
                                    }}
                                >
                                    <Text style={[
                                        styles.toggleBtnText,
                                        formik.values.type === opt.value && styles.activeToggleText
                                    ]}>
                                        {opt.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    <View style={CommonStyles.formGroup}>
                        <TextInput
                            label={t.code}
                            value={String(formik.values.code || '')}
                            onChangeText={(text) => {
                                const numericOnly = text.replace(/[^0-9]/g, '').slice(0, 8);
                                formik.setFieldValue('code', numericOnly);
                            }}
                            onBlur={() => formik.setFieldTouched('code', true)}
                            error={formik.touched.code && !!formik.errors.code}
                            mode="outlined"
                            keyboardType="number-pad"
                            maxLength={8}
                            placeholder={t.enter_code}
                            style={CommonStyles.input}
                        />
                        {formik.touched.code && formik.errors.code && (
                            <HelperText type="error">{formik.errors.code as string}</HelperText>
                        )}
                    </View>

                    <View style={CommonStyles.formGroup}>
                        <TextInput
                            label={t.rate}
                            value={String(formik.values.rate)}
                            onChangeText={formik.handleChange('rate')}
                            onBlur={() => formik.setFieldTouched('rate', true)}
                            error={formik.touched.rate && !!formik.errors.rate}
                            mode="outlined"
                            keyboardType="numeric"
                            right={<TextInput.Affix text="%" />}
                            style={CommonStyles.input}
                        />
                        {formik.touched.rate && formik.errors.rate && (
                            <HelperText type="error">{formik.errors.rate as string}</HelperText>
                        )}
                    </View>

                    <View style={CommonStyles.formGroup}>
                        <TextInput
                            label={t.description}
                            value={formik.values.description}
                            onChangeText={formik.handleChange('description')}
                            onBlur={() => formik.setFieldTouched('description', true)}
                            error={formik.touched.description && !!formik.errors.description}
                            mode="outlined"
                            multiline
                            numberOfLines={3}
                            style={[CommonStyles.input, styles.textArea]}
                        />
                        {formik.touched.description && formik.errors.description && (
                            <HelperText type="error">{formik.errors.description as string}</HelperText>
                        )}
                    </View>
                </View>
            </ScrollView>
            </KeyboardAvoidingView>
        </BottomModal>
    );
};

const styles = StyleSheet.create({
    form: {
        paddingHorizontal: 0,
        paddingVertical: 0,
    },
    textArea: {
        height: 100,
    },
    typeToggleContainer: {
        marginBottom: globalTheme.spacing.s,
    },
    toggleRow: {
        flexDirection: 'row',
        backgroundColor: '#F3F4F6',
        borderRadius: 8,
        padding: 4,
    },
    toggleButton: {
        flex: 1,
        paddingVertical: 6,
        alignItems: 'center',
        borderRadius: 6,
    },
    activeToggle: {
        backgroundColor: '#fff',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    toggleBtnText: {
        fontSize: 14,
        color: '#6B7280',
        fontWeight: '500',
    },
    activeToggleText: {
        color: globalTheme.colors.primary,
        fontWeight: '700',
    },
});

export default ProductCategoryEditModal;
