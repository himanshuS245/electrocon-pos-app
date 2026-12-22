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
import CustomDropdown from '@components/CustomDropdown';
import SegmentedControl from '@components/SegmentedControl';
import { AppDispatch, currentScreenLangData } from '@store';
import { setGlobalLoading } from '@store/slices/themeSlice';
import { CommonStyles } from '@/src/styles/common-styles';
import { theme } from '@theme';

import {
    createChargeType,
    updateChargeType,
    selectChargeSingle,
} from '../chargeMasterSlice';

interface AddEditChargeModalProps {
    visible: boolean;
    onHide: () => void;
    isEdit: boolean;
    editId: string | number | null;
    onSuccess: () => void;
}

const validationSchema = Yup.object().shape({
    title: Yup.string().trim().required('Title is required'),
    applicable_for: Yup.string().oneOf(['SALES', 'PURCHASE']).required('Applicable For is required'),
    account_slug: Yup.string().required('Mapped Account is required'),
    is_gst_applicable: Yup.boolean(),
});

const SALES_ACCOUNTS = [
    { label: 'Freight / Delivery Income', value: 'charge_freight_income_account' },
    { label: 'Packing Charges Income', value: 'charge_packing_income_account' },
    { label: 'Other Charges Income', value: 'charge_other_income_account' },
];

const PURCHASE_ACCOUNTS = [
    { label: 'Freight / Transportation Expense', value: 'charge_freight_expense_account' },
    { label: 'Packing / Handling Expense', value: 'charge_packing_expense_account' },
    { label: 'Other Purchase Charges', value: 'charge_other_expense_account' },
];

const AddEditChargeModal: React.FC<AddEditChargeModalProps> = ({
    visible,
    onHide,
    isEdit,
    editId,
    onSuccess,
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData('charge_master')) as any;
    const c = useSelector(currentScreenLangData('common')) as any;
    const singleCharge = useSelector(selectChargeSingle);

    const initialApplicableFor = (isEdit && singleCharge?.applicable_for === 'PURCHASE') ? 'PURCHASE' : 'SALES';
    const initialAccountSlug = isEdit && singleCharge?.account_slug
        ? singleCharge.account_slug
        : (initialApplicableFor === 'SALES' ? 'charge_freight_income_account' : 'charge_freight_expense_account');

    const formik = useFormik({
        enableReinitialize: true,
        initialValues: {
            title: (isEdit ? singleCharge?.title : '') || '',
            applicable_for: initialApplicableFor,
            account_slug: initialAccountSlug,
            is_gst_applicable: isEdit ? (singleCharge?.is_gst_applicable == 1 || singleCharge?.is_gst_applicable === true) : true,
        },
        validationSchema,
        onSubmit: async (values) => {
            dispatch(setGlobalLoading(true));
            try {
                const payload = {
                    title: values.title.trim(),
                    applicable_for: values.applicable_for,
                    account_slug: values.account_slug,
                    is_gst_applicable: values.is_gst_applicable ? 1 : 0,
                    is_active: isEdit && singleCharge ? singleCharge.is_active : 1,
                };

                let res: any;
                if (isEdit && editId) {
                    res = await dispatch(updateChargeType({ id: editId, data: payload }));
                } else {
                    res = await dispatch(createChargeType(payload));
                }

                if (updateChargeType.fulfilled.match(res) || createChargeType.fulfilled.match(res)) {
                    Toast.show({
                        type: 'success',
                        text1: isEdit ? 'Charge Type updated successfully' : 'Charge Type created successfully',
                    });
                    onSuccess();
                    onHide();
                } else {
                    const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to save charge type');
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

    const handleApplicableForChange = (mode: string) => {
        formik.setFieldValue('applicable_for', mode);
        if (mode === 'SALES') {
            formik.setFieldValue('account_slug', 'charge_freight_income_account');
        } else {
            formik.setFieldValue('account_slug', 'charge_freight_expense_account');
        }
    };

    const currentAccountOptions = formik.values.applicable_for === 'SALES' ? SALES_ACCOUNTS : PURCHASE_ACCOUNTS;

    return (
        <BottomModal
            visible={visible}
            onHide={onHide}
            title={isEdit ? (t?.edit_charge || 'Edit Charge Type') : (t?.new_charge || 'New Charge Type')}
            onSubmit={formik.handleSubmit}
            onCancel={onHide}
            submitLabel={isEdit ? (c?.update || 'Update') : (c?.save || 'Save')}
        >
            <View style={styles.form}>
                {/* Title */}
                <View style={styles.fieldGroup}>
                    <Text style={CommonStyles.fieldLabel}>
                        {t?.title_label || 'Title'} <Text style={{ color: theme.colors.error }}>*</Text>
                    </Text>
                    <TextInput
                        mode="outlined"
                        placeholder="e.g. Freight, Packing, Insurance"
                        value={formik.values.title}
                        onChangeText={formik.handleChange('title')}
                        onBlur={formik.handleBlur('title')}
                        error={!!(formik.touched.title && formik.errors.title)}
                        outlineStyle={styles.inputOutline}
                        style={styles.input}
                        dense
                    />
                    {formik.touched.title && formik.errors.title ? (
                        <HelperText type="error">{formik.errors.title as string}</HelperText>
                    ) : null}
                </View>

                {/* Applicable For */}
                <View style={styles.fieldGroup}>
                    <Text style={CommonStyles.fieldLabel}>
                        {t?.applicable_for || 'Applicable For'} <Text style={{ color: theme.colors.error }}>*</Text>
                    </Text>
                    <SegmentedControl
                        options={[
                            { label: 'Sales', value: 'SALES' },
                            { label: 'Purchase', value: 'PURCHASE' },
                        ]}
                        value={formik.values.applicable_for}
                        onSelect={(val: string) => handleApplicableForChange(val as 'SALES' | 'PURCHASE')}
                        containerStyle={styles.segmentedControl}
                    />
                </View>

                {/* Account Mapping */}
                <View style={styles.fieldGroup}>
                    <Text style={CommonStyles.fieldLabel}>
                        {t?.mapped_account || 'Mapped Account'} <Text style={{ color: theme.colors.error }}>*</Text>
                    </Text>
                    <CustomDropdown
                        data={currentAccountOptions}
                        value={formik.values.account_slug}
                        onSelect={(val: any) => {
                            const selected = typeof val === 'object' && val !== null ? val.value : val;
                            formik.setFieldValue('account_slug', selected);
                        }}
                        placeholder="Select Account"
                        dense
                        containerStyle={styles.dropdownContainer}
                        style={styles.dropdownButton}
                    />
                    {formik.touched.account_slug && formik.errors.account_slug ? (
                        <HelperText type="error">{formik.errors.account_slug as string}</HelperText>
                    ) : null}
                </View>

                {/* GST Applicable Switch Only */}
                <View style={styles.switchRow}>
                    <View style={{ flex: 1 }}>
                        <Text style={CommonStyles.fieldLabel}>{t?.gst_applicable || 'GST Applicable'}</Text>
                        <Text style={styles.switchSubtitle}>
                            Calculate GST on this charge during order creation
                        </Text>
                    </View>
                    <AppSwitch
                        value={formik.values.is_gst_applicable}
                        onValueChange={(val) => {
                            formik.setFieldValue('is_gst_applicable', val);
                        }}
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
    segmentedControl: {
        height: 40,
        borderRadius: 8,
        overflow: 'hidden',
    },
    dropdownContainer: {
        marginVertical: 0,
    },
    dropdownButton: {
        height: 40,
        borderRadius: 8,
        backgroundColor: '#fff',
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
    switchSubtitle: {
        fontSize: 12,
        color: theme.colors.secondary,
        marginTop: 1,
    },
});

export default AddEditChargeModal;
