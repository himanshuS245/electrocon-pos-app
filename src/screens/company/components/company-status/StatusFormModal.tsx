import React, { useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { TextInput } from 'react-native-paper';
import { useSelector } from 'react-redux';
import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import AppSwitch from '@components/AppSwitch';
import { userTheme, currentScreenLangData } from '@store';
import { CommonStyles as styles } from '@/src/styles/common-styles';

interface StatusFormModalProps {
    visible: boolean;
    onClose: () => void;
    onSubmit: (values: any) => void;
    initialValues: any;
    module: 'enquiry' | 'quotation' | 'dc';
    nameField: string;
    isLoading?: boolean;
}

const StatusFormModal: React.FC<StatusFormModalProps> = ({
    visible,
    onClose,
    onSubmit,
    initialValues,
    module,
    nameField,
    isLoading
}) => {
    const selectedTheme = useSelector(userTheme);
    const t = useSelector(currentScreenLangData('company')) || {};
    const c = useSelector(currentScreenLangData('common')) || {};

    const formik = useFormik({
        initialValues: {
            [nameField]: '',
            sequence: 1,
            is_reduce: 0,
            config: {
                view: true,
                edit: true,
                delete: true,
                reason: false,
                print: false,
                activity: false,
            }
        },
        validationSchema: Yup.object({
            [nameField]: Yup.string().required(t.enter_status_name || 'Name is required'),
        }),
        onSubmit: (values) => {
            onSubmit(values);
        },
    });

    useEffect(() => {
        if (visible) {
            if (initialValues) {
                formik.setValues({
                    ...initialValues,
                    [nameField]: initialValues[nameField] || '',
                    sequence: initialValues.sequence || 1,
                    is_reduce: initialValues.is_reduce || 0,
                    config: initialValues.config || {
                        view: true,
                        edit: true,
                        delete: true,
                        reason: false,
                        print: false,
                        activity: false,
                    }
                });
            } else {
                formik.resetForm();
            }
        }
    }, [visible, initialValues, nameField]);

    const renderSwitch = (label: string, field: string, isRoot: boolean = false) => (
        <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>{label}</Text>
            <AppSwitch
                value={isRoot ? !!(formik.values as any)[field] : !!(formik.values.config as any)[field]}
                onValueChange={(val) => {
                    if (isRoot) {
                        formik.setFieldValue(field, val ? 1 : 0);
                    } else {
                        formik.setFieldValue(`config.${field}`, val);
                    }
                }}
            />
        </View>
    );

    return (
        <BottomModal
            visible={visible}
            onHide={onClose}
            title={initialValues ? String(c.edit) : String(c.add)}
            onSubmit={() => formik.handleSubmit()}
            loading={isLoading}
        >
            <ScrollView style={styles.screenContainer} showsVerticalScrollIndicator={false}>
                <TextInput
                    label={String(t.name)}
                    value={String((formik.values as any)[nameField] || '')}
                    onChangeText={formik.handleChange(nameField)}
                    error={formik.touched[nameField as keyof typeof formik.values] && Boolean(formik.errors[nameField as keyof typeof formik.values])}
                    mode="outlined"
                    style={styles.input}
                    outlineStyle={{ borderRadius: 10 }}
                />
                {formik.touched[nameField as keyof typeof formik.values] && formik.errors[nameField as keyof typeof formik.values] && (
                    <Text style={styles.errorText}>{formik.errors[nameField as keyof typeof formik.values] as string}</Text>
                )}

                <View style={styles.formSection}>
                    {renderSwitch(c.view, 'view')}
                    {renderSwitch(c.edit, 'edit')}
                    {renderSwitch(c.delete, 'delete')}

                    {(module === 'enquiry' || module === 'quotation') && renderSwitch(c.reason, 'reason')}

                    {module === 'dc' && (
                        <>
                            {renderSwitch(c.print, 'print')}
                            {renderSwitch(c.activity, 'activity')}
                        </>
                    )}
                </View>
            </ScrollView>
        </BottomModal>
    );
};



export default StatusFormModal;
