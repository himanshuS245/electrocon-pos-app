import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { TextInput, HelperText } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import Toast from 'react-native-toast-message';

import BottomModal from '@components/BottomModal';
import AppSwitch from '@components/AppSwitch';
import { AppDispatch, currentScreenLangData } from '@store';
import { setGlobalLoading } from '@store/slices/themeSlice';
import { CommonStyles } from '@/src/styles/common-styles';
import { theme } from '@theme';

import {
    createCustomerCategory,
    updateCustomerCategory,
    selectCustomerCategorySingle,
} from '../customerCategorySlice';

interface AddEditCustomerCategoryModalProps {
    visible: boolean;
    onHide: () => void;
    isEdit: boolean;
    editId: string | number | null;
    onSuccess: () => void;
}

const validationSchema = Yup.object().shape({
    category_name: Yup.string().trim().required('Category Name is required'),
    include_gst: Yup.boolean(),
});

const AddEditCustomerCategoryModal: React.FC<AddEditCustomerCategoryModalProps> = ({
    visible,
    onHide,
    isEdit,
    editId,
    onSuccess,
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData('customer_category')) as any;
    const c = useSelector(currentScreenLangData('common')) as any;
    const singleCategory = useSelector(selectCustomerCategorySingle);

    const formik = useFormik({
        enableReinitialize: true,
        initialValues: {
            category_name: (isEdit ? singleCategory?.category_name : '') || '',
            include_gst: isEdit ? singleCategory?.include_gst == 1 : false,
        },
        validationSchema,
        onSubmit: async (values) => {
            dispatch(setGlobalLoading(true));
            try {
                const payload = {
                    category_name: values.category_name.trim(),
                    include_gst: values.include_gst ? 1 : 0,
                    is_active: isEdit && singleCategory ? singleCategory.is_active : 1,
                };

                const res: any = isEdit && editId
                    ? await dispatch(updateCustomerCategory({ id: editId, data: payload }))
                    : await dispatch(createCustomerCategory(payload));

                if (updateCustomerCategory.fulfilled.match(res) || createCustomerCategory.fulfilled.match(res)) {
                    Toast.show({
                        type: 'success',
                        text1: isEdit ? 'Customer Category updated successfully' : 'Customer Category created successfully',
                    });
                    onSuccess();
                    onHide();
                } else {
                    const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to save customer category');
                    Toast.show({ type: 'error', text1: errorMsg });
                }
            } catch (error: any) {
                Toast.show({ type: 'error', text1: error?.message || 'Unexpected error' });
            } finally {
                dispatch(setGlobalLoading(false));
                formik.setSubmitting(false);
            }
        },
    });

    useEffect(() => {
        if (!visible) formik.resetForm();
    }, [visible]);

    return (
        <BottomModal
            visible={visible}
            onHide={onHide}
            title={isEdit ? (t?.edit_category || 'Edit Customer Category') : (t?.new_category || 'New Customer Category')}
            onSubmit={formik.handleSubmit}
            onCancel={onHide}
            submitLabel={isEdit ? (c?.update || 'Update') : (c?.save || 'Save')}
        >
            <View style={styles.form}>
                {/* Category Name */}
                <View style={styles.fieldGroup}>
                    <Text style={CommonStyles.fieldLabel}>
                        {t?.category_name || 'Category Name'} <Text style={{ color: theme.colors.error }}>*</Text>
                    </Text>
                    <TextInput
                        mode="outlined"
                        placeholder={t?.enter_category_name || 'Enter Category Name'}
                        value={formik.values.category_name}
                        onChangeText={formik.handleChange('category_name')}
                        onBlur={formik.handleBlur('category_name')}
                        error={!!(formik.touched.category_name && formik.errors.category_name)}
                        outlineStyle={styles.inputOutline}
                        style={styles.input}
                        dense
                    />
                    {formik.touched.category_name && formik.errors.category_name ? (
                        <HelperText type="error">{formik.errors.category_name as string}</HelperText>
                    ) : null}
                </View>

                {/* Include GST */}
                <View style={styles.switchRow}>
                    <Text style={CommonStyles.fieldLabel}>{t?.include_gst || 'Include GST'}</Text>
                    <AppSwitch
                        value={formik.values.include_gst}
                        onValueChange={(val) => { formik.setFieldValue('include_gst', val); }}
                    />
                </View>
            </View>
        </BottomModal>
    );
};

const styles = StyleSheet.create({
    form: {
        gap: 2,
        paddingBottom: 0,
    },
    fieldGroup: {
        marginBottom: 2,
    },
    input: {
        backgroundColor: '#fff',
        fontSize: 13,
        height: 40,
    },
    inputOutline: {
        borderRadius: 8,
        borderColor: theme.colors.outline,
    },
    switchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 6,
        paddingHorizontal: 2,
        marginTop: 4,
    },
});

export default AddEditCustomerCategoryModal;
