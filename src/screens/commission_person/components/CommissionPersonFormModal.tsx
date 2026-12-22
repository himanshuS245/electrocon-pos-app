import React, { useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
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
    createCommissionPerson,
    updateCommissionPerson,
    selectSingleCommissionPerson,
} from '../commissionPersonSlice';

interface CommissionPersonFormModalProps {
    visible: boolean;
    onHide: () => void;
    isEdit: boolean;
    editId: string | number | null;
    onSuccess: () => void;
}

const validationSchema = Yup.object().shape({
    name: Yup.string().required('Name is required'),
    phone_no: Yup.string()
        .matches(/^\d{10}$/, 'Phone must be 10 digits')
        .required('Phone number is required'),
    email: Yup.string().email('Invalid email address').required('Email is required'),
    role: Yup.string().required('Role is required'),
    commission_value: Yup.number()
        .min(0, 'Must be >= 0')
        .max(100, 'Must be <= 100')
        .required('Commission value is required'),
});

const CommissionPersonFormModal: React.FC<CommissionPersonFormModalProps> = ({
    visible,
    onHide,
    isEdit,
    editId,
    onSuccess,
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData('commission_person')) as any;
    const c = useSelector(currentScreenLangData('common')) as any;
    const singleAgent = useSelector(selectSingleCommissionPerson);

    const formik = useFormik({
        enableReinitialize: true,
        initialValues: {
            name: (isEdit ? singleAgent?.name : '') || '',
            phone_no: (isEdit ? singleAgent?.phone_no : '') || '',
            email: (isEdit ? singleAgent?.email : '') || '',
            role: (isEdit ? singleAgent?.role : '') || '',
            commission_type: (isEdit ? singleAgent?.commission_type : 'Percentage') || 'Percentage',
            commission_value: (isEdit ? String(singleAgent?.commission_value ?? '') : '') || '',
            is_active: isEdit ? (singleAgent?.is_active !== 0) : true,
        },
        validationSchema,
        onSubmit: async (values) => {
            dispatch(setGlobalLoading(true));
            try {
                const payload = {
                    ...values,
                    commission_value: Number(values.commission_value),
                    is_active: values.is_active ? 1 : 0,
                };

                let res: any;
                if (isEdit && editId) {
                    res = await dispatch(updateCommissionPerson({ id: editId, data: payload }));
                } else {
                    res = await dispatch(createCommissionPerson(payload));
                }

                if (updateCommissionPerson.fulfilled.match(res) || createCommissionPerson.fulfilled.match(res)) {
                    Toast.show({
                        type: 'success',
                        text1: isEdit ? 'Agent updated successfully' : 'Agent created successfully',
                    });
                    onSuccess();
                    onHide();
                } else {
                    const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to save agent');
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
            title={isEdit ? (t?.edit_agent || 'Edit Commission Agent') : (t?.new_agent || 'New Commission Agent')}
            onSubmit={formik.handleSubmit}
            onCancel={onHide}
            submitLabel={isEdit ? (c?.update || 'Update') : (c?.save || 'Save')}
        >
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <View style={styles.form}>
                    {/* Name */}
                    <View style={styles.fieldGroup}>
                        <Text style={CommonStyles.fieldLabel}>
                            {t?.name || 'Name'} <Text style={{ color: theme.colors.error }}>*</Text>
                        </Text>
                        <TextInput
                            mode="outlined"
                            placeholder={t?.enter_name || 'Enter agent name'}
                            value={formik.values.name}
                            onChangeText={formik.handleChange('name')}
                            onBlur={formik.handleBlur('name')}
                            error={!!(formik.touched.name && formik.errors.name)}
                            maxLength={50}
                            outlineStyle={styles.inputOutline}
                            style={styles.input}
                            dense
                        />
                        {formik.touched.name && formik.errors.name ? (
                            <HelperText type="error" compact>{formik.errors.name}</HelperText>
                        ) : null}
                    </View>

                    {/* Phone */}
                    <View style={styles.fieldGroup}>
                        <Text style={CommonStyles.fieldLabel}>
                            {t?.phone || 'Phone Number'} <Text style={{ color: theme.colors.error }}>*</Text>
                        </Text>
                        <TextInput
                            mode="outlined"
                            placeholder={t?.enter_phone || 'Enter 10-digit phone number'}
                            value={formik.values.phone_no}
                            onChangeText={(val) => formik.setFieldValue('phone_no', val.replace(/\D/g, '').slice(0, 10))}
                            onBlur={formik.handleBlur('phone_no')}
                            error={!!(formik.touched.phone_no && formik.errors.phone_no)}
                            keyboardType="numeric"
                            maxLength={10}
                            outlineStyle={styles.inputOutline}
                            style={styles.input}
                            dense
                        />
                        {formik.touched.phone_no && formik.errors.phone_no ? (
                            <HelperText type="error" compact>{formik.errors.phone_no}</HelperText>
                        ) : null}
                    </View>

                    {/* Email */}
                    <View style={styles.fieldGroup}>
                        <Text style={CommonStyles.fieldLabel}>
                            {t?.email || 'Email'} <Text style={{ color: theme.colors.error }}>*</Text>
                        </Text>
                        <TextInput
                            mode="outlined"
                            placeholder={t?.enter_email || 'Enter email address'}
                            value={formik.values.email}
                            onChangeText={formik.handleChange('email')}
                            onBlur={formik.handleBlur('email')}
                            error={!!(formik.touched.email && formik.errors.email)}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            outlineStyle={styles.inputOutline}
                            style={styles.input}
                            dense
                        />
                        {formik.touched.email && formik.errors.email ? (
                            <HelperText type="error" compact>{formik.errors.email}</HelperText>
                        ) : null}
                    </View>

                    {/* Role */}
                    <View style={styles.fieldGroup}>
                        <Text style={CommonStyles.fieldLabel}>
                            {t?.role || 'Role'} <Text style={{ color: theme.colors.error }}>*</Text>
                        </Text>
                        <TextInput
                            mode="outlined"
                            placeholder={t?.enter_role || 'Enter role (e.g. Broker, Consultant)'}
                            value={formik.values.role}
                            onChangeText={(val) => formik.setFieldValue('role', val.replace(/[^a-zA-Z0-9 ]/g, ''))}
                            onBlur={formik.handleBlur('role')}
                            error={!!(formik.touched.role && formik.errors.role)}
                            maxLength={50}
                            outlineStyle={styles.inputOutline}
                            style={styles.input}
                            dense
                        />
                        {formik.touched.role && formik.errors.role ? (
                            <HelperText type="error" compact>{formik.errors.role}</HelperText>
                        ) : null}
                    </View>

                    {/* Commission Value */}
                    <View style={styles.fieldGroup}>
                        <Text style={CommonStyles.fieldLabel}>
                            {t?.commission_value || 'Commission Value'} (%) <Text style={{ color: theme.colors.error }}>*</Text>
                        </Text>
                        <TextInput
                            mode="outlined"
                            placeholder={t?.enter_commission_value || 'Enter default commission rate (%)'}
                            value={String(formik.values.commission_value)}
                            onChangeText={(val) => {
                                let v = val.replace(/[^0-9.]/g, '');
                                const parts = v.split('.');
                                if (parts.length > 2) v = parts[0] + '.' + parts.slice(1).join('');
                                if (parts[1] && parts[1].length > 2) v = parts[0] + '.' + parts[1].slice(0, 2);
                                if (Number(v) > 100) v = '100';
                                formik.setFieldValue('commission_value', v);
                            }}
                            onBlur={formik.handleBlur('commission_value')}
                            error={!!(formik.touched.commission_value && formik.errors.commission_value)}
                            keyboardType="decimal-pad"
                            right={<TextInput.Affix text="%" />}
                            outlineStyle={styles.inputOutline}
                            style={styles.input}
                            dense
                        />
                        {formik.touched.commission_value && formik.errors.commission_value ? (
                            <HelperText type="error" compact>{String(formik.errors.commission_value)}</HelperText>
                        ) : null}
                    </View>
                </View>
            </ScrollView>
        </BottomModal>
    );
};

const styles = StyleSheet.create({
    form: {
        gap: 2,
        paddingBottom: 16,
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
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 8,
    },
});

export default CommissionPersonFormModal;
