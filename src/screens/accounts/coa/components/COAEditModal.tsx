import React, { useEffect, useState, useMemo } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { TextInput, HelperText, Checkbox } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@/src/store';
import BottomModal from '@/src/components/BottomModal';
import { AddAccount, UpdateAccount, GetSingleAccount } from '../coaSlice';
import { getAllAccountsAPI } from '../coaService';
import { accountRootType, getAccountTypesByRootType } from '../coaConstants';
import Toast from 'react-native-toast-message';
import { CommonStyles } from '@/src/styles/common-styles';
import CustomDropdown from '@/src/components/CustomDropdown';
import Utils from '@/src/constants/utils';
import { validationSchemas } from '@/src/constants/validations';

interface COAEditModalProps {
    visible: boolean;
    onClose: () => void;
    onSuccess: () => void;
    companyId: number;
    parentId: number;
    editId: number;
    mode: 'add' | 'edit';
    initialData?: any;
}

const COAEditModal: React.FC<COAEditModalProps> = ({
    visible,
    onClose,
    onSuccess,
    companyId,
    parentId,
    editId,
    mode,
    initialData,
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData('coa'));
    const c = useSelector(currentScreenLangData('common'));

    const [groupAccounts, setGroupAccounts] = useState<any[]>([]);
    const [rawGroupAccounts, setRawGroupAccounts] = useState<any[]>([]);

    useEffect(() => {
        if (visible && companyId) {
            loadGroupAccounts();
            if (mode === 'edit' && editId) {
                // We might need to fetch single account if initialData is not complete
                // dispatch(GetSingleAccount(editId));
            }
        }
    }, [visible, companyId, mode, editId]);

    const loadGroupAccounts = async () => {
        try {
            const res = await getAllAccountsAPI(companyId, 1);
            if (res && res.data) {
                const groups = res.data.filter((acc: any) => acc.is_group === 1 || acc.is_group === true);
                setRawGroupAccounts(groups);
                setGroupAccounts(groups.map((acc: any) => ({
                    label: `${acc.account_name} (${acc.account_number || ''})`,
                    value: acc.account_id
                })));
            }
        } catch (error) {
            console.error("Failed to load group accounts", error);
        }
    };

    const formik = useFormik({
        enableReinitialize: true,
        initialValues: {
            account_name: initialData?.account_name || '',
            account_number: initialData?.account_number || '',
            is_group: initialData ? (initialData.is_group === 1 || initialData.is_group === true) : (parentId === 0),
            parent_id: initialData?.parent_id || parentId || 0,
            root_type: initialData?.root_type || '',
            report_type: initialData?.report_type || '',
            account_type: initialData?.account_type || '',
            tax_rate: initialData?.tax_rate || 0,
            currency: initialData?.currency || 'INR',
            company_id: companyId,
        },
        validationSchema: Yup.object({
            account_name: validationSchemas.account_name,
            account_number: Yup.string().when('is_group', {
                is: true,
                then: (schema) => schema.required(' is required'),
                otherwise: (schema) => schema.notRequired()
            }),
            parent_id: mode === 'edit' ? Yup.string().notRequired() : validationSchemas.parent_id
        }),
        onSubmit: async (values: any) => {
            // Validate account type for selected root type
            if (values.account_type && !getAccountTypesByRootType(values.root_type).includes(values.account_type)) {
                Toast.show({ type: 'error', text1: 'Selected account type is not valid for the chosen root type.' });
                return;
            }

            // Logic for root type check and report_type set
            if (values.parent_id === 0 || values.parent_id === '0' || values.parent_id === null) {
                if (!values.root_type) {
                    Toast.show({ type: 'error', text1: "Please select root type for root account" });
                    return;
                }
                if (['Assets', 'Liabilities', 'Equity'].includes(values.root_type)) {
                    values.report_type = 'Balance Sheet';
                } else {
                    values.report_type = 'Profit and Loss';
                }
            }

            const action = mode === 'edit' ? UpdateAccount({ account_id: editId, data: values }) : AddAccount(values);
            const res = await dispatch(action as any);

            if (AddAccount.fulfilled.match(res) || UpdateAccount.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: mode === 'edit' ? 'Account updated successfully' : 'Account created successfully' });
                onSuccess();
                onClose();
            } else {
                const errorMsg = (res.payload as any) || 'Failed to save account';
                Toast.show({ type: 'error', text1: errorMsg });
            }
        },
    });

    // When parent_id changes, update root_type and report_type from parent
    useEffect(() => {
        if (formik.values.parent_id && formik.values.parent_id !== 0) {
            const parent = rawGroupAccounts.find(acc => Number(acc.account_id) === Number(formik.values.parent_id));
            if (parent) {
                if (parent.root_type) formik.setFieldValue('root_type', parent.root_type);
                if (parent.report_type) formik.setFieldValue('report_type', parent.report_type);
            }
        }
    }, [formik.values.parent_id, rawGroupAccounts]);

    const availableAccountTypes = useMemo(() => {
        if (formik.values.root_type) {
            return getAccountTypesByRootType(formik.values.root_type).map(type => ({ label: type, value: type }));
        }
        return [];
    }, [formik.values.root_type]);

    return (
        <BottomModal
            visible={visible}
            onHide={() => {
                formik.resetForm();
                onClose();
            }}
            title={mode === 'edit' ? t.edit_account : t.add_account}
            onSubmit={formik.handleSubmit}
            loading={formik.isSubmitting}
        >
            <ScrollView style={CommonStyles.screenContent}>
                <View style={CommonStyles.formGroup}>
                    <Text style={CommonStyles.label}>{t.account_name}{Utils.StarDisplay()}</Text>
                    <TextInput
                        placeholder={t.enter_account_name}
                        value={formik.values.account_name}
                        onChangeText={formik.handleChange('account_name')}
                        onBlur={formik.handleBlur('account_name')}
                        error={formik.touched.account_name && !!formik.errors.account_name}
                        mode="outlined"
                    />
                    {formik.touched.account_name && formik.errors.account_name ? (
                        <HelperText type="error">{formik.errors.account_name as string}</HelperText>
                    ) : null}
                </View>

                <View style={CommonStyles.formGroup}>
                    <Text style={CommonStyles.label}>{t.account_number}{formik.values.is_group ? Utils.StarDisplay() : null}</Text>
                    <TextInput
                        placeholder={t.enter_account_number}
                        value={formik.values.account_number?.toString()}
                        onChangeText={formik.handleChange('account_number')}
                        onBlur={formik.handleBlur('account_number')}
                        error={formik.touched.account_number && !!formik.errors.account_number}
                        mode="outlined"
                        keyboardType="numeric"
                        maxLength={10}
                    />
                    {formik.touched.account_number && formik.errors.account_number ? (
                        <HelperText type="error">{formik.errors.account_number as string}</HelperText>
                    ) : null}
                </View>

                <View style={[CommonStyles.rowAlignCenter, { marginBottom: 16 }]}>
                    <Checkbox.Android
                        status={formik.values.is_group ? 'checked' : 'unchecked'}
                        onPress={() => formik.setFieldValue('is_group', !formik.values.is_group)}
                    />
                    <Text onPress={() => formik.setFieldValue('is_group', !formik.values.is_group)}>
                        {t.is_group}
                    </Text>
                </View>

                <View style={CommonStyles.formGroup}>
                    <Text style={CommonStyles.label}>{t.parent_account}{mode !== 'edit' ? Utils.StarDisplay() : null}</Text>
                    <CustomDropdown
                        value={formik.values.parent_id}
                        options={[{ label: 'Root', value: 0 }, ...groupAccounts]}
                        onSelect={(val) => formik.setFieldValue('parent_id', val)}
                        disabled={mode === 'edit'}
                        placeholder={t.select_parent_account}
                    />
                    {formik.touched.parent_id && formik.errors.parent_id ? (
                        <HelperText type="error">{formik.errors.parent_id as string}</HelperText>
                    ) : null}
                </View>

                {(formik.values.parent_id === 0 || formik.values.parent_id === '0') ? (
                    <View style={CommonStyles.formGroup}>
                        <Text style={CommonStyles.label}>{t.root_type}{Utils.StarDisplay()}</Text>
                        <CustomDropdown
                            value={formik.values.root_type}
                            options={accountRootType.map(type => ({ label: type, value: type }))}
                            onSelect={(val) => {
                                formik.setFieldValue('root_type', val);
                                formik.setFieldValue('account_type', ''); // reset account type
                            }}
                            placeholder={t.select_root_type}
                        />
                        {formik.touched.root_type && formik.errors.root_type ? (
                            <HelperText type="error">{formik.errors.root_type as string}</HelperText>
                        ) : null}
                    </View>
                ) : (
                    <View style={CommonStyles.formGroup}>
                        <Text style={CommonStyles.label}>{t.root_type}</Text>
                        <TextInput
                            value={formik.values.root_type}
                            disabled
                            mode="outlined"
                        />
                    </View>
                )}

                <View style={CommonStyles.formGroup}>
                    <Text style={CommonStyles.label}>{t.account_type}</Text>
                    <CustomDropdown
                        value={formik.values.account_type}
                        options={availableAccountTypes}
                        onSelect={(val) => formik.setFieldValue('account_type', val)}
                        placeholder={t.select_account_type}
                    />
                </View>

                <View style={CommonStyles.formGroup}>
                    <Text style={CommonStyles.label}>{t.report_type}</Text>
                    <TextInput
                        value={formik.values.report_type}
                        disabled
                        mode="outlined"
                    />
                </View>

                <View style={CommonStyles.formGroup}>
                    <Text style={CommonStyles.label}>{t.tax_rate} (%)</Text>
                    <TextInput
                        placeholder={t.enter_tax_rate}
                        value={formik.values.tax_rate?.toString()}
                        onChangeText={formik.handleChange('tax_rate')}
                        onBlur={formik.handleBlur('tax_rate')}
                        mode="outlined"
                        keyboardType="decimal-pad"
                    />
                </View>

                <View style={CommonStyles.formGroup}>
                    <Text style={CommonStyles.label}>{t.currency}</Text>
                    <TextInput
                        value={formik.values.currency}
                        disabled
                        mode="outlined"
                    />
                </View>
            </ScrollView>
        </BottomModal>
    );
};

export default COAEditModal;
