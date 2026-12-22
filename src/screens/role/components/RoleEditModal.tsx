import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { TextInput, HelperText } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import Toast from 'react-native-toast-message';
import { AppDispatch, currentScreenLangData, userTheme, setGlobalLoading } from '@/src/store';
import { createRole, updateRole, fetchSingleRole, clearSingleRole, singleRoleData, singleRole_loading } from '@/src/screens/role/roleSlice';
import { createValidationSchema } from '@/src/constants/validations';
import BottomModal from '@/src/components/BottomModal';
import { theme as globalTheme } from '@theme';
import { CommonStyles as styles } from '@/src/styles/common-styles';

interface RoleEditModalProps {
    visible: boolean;
    onClose: () => void;
    id?: number | null;
    onSuccess: (newRoleId?: any) => void;
}

const RoleEditModal: React.FC<RoleEditModalProps> = ({ visible, onClose, id, onSuccess }) => {
    const dispatch = useDispatch<AppDispatch>();
    const isEdit = !!id;
    const t = useSelector(currentScreenLangData('role'));
    const c = useSelector(currentScreenLangData('common'));
    const selectedTheme = useSelector(userTheme);

    const singleRole = useSelector(singleRoleData)
    const singleRoleLoading = useSelector(singleRole_loading)
    const validationSchema = createValidationSchema(['role_name']);

    const formik = useFormik({
        enableReinitialize: true,
        initialValues: {
            role_name: (isEdit ? singleRole?.role_name : '') || '',
        },
        validationSchema,
        onSubmit: async (values) => {
            dispatch(setGlobalLoading(true));
            try {
                let res;
                let payload;
                payload = {
                    role_name: (values.role_name).trim()
                }
                if (isEdit) {
                    res = await dispatch(updateRole({ id: id as number, payload }));
                } else {
                    res = await dispatch(createRole(payload));
                }

                if (createRole.fulfilled.match(res) || updateRole.fulfilled.match(res)) {
                    Toast.show({ type: 'success', text1: isEdit ? 'Role updated successfully' : 'Role created successfully' });
                    onSuccess(res.payload?.role_id);
                    onClose();
                } else {
                    const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to save role');
                    Toast.show({ type: 'error', text1: errorMsg });
                }
            } catch (error: any) {
                Toast.show({ type: 'error', text1: error?.message || 'Failed to process role request' });
            } finally {
                dispatch(setGlobalLoading(false));
                formik.setSubmitting(false);
                formik.resetForm();
            }
        },
    });

    useEffect(() => {
        if (id) {
            dispatch(fetchSingleRole(id));
        } else {
            dispatch(clearSingleRole());
        }
    }, [dispatch, id]);

    const SubmitButton = () => (
        <TouchableOpacity
            onPress={() => formik.handleSubmit()}
            disabled={formik.isSubmitting}
            style={styles.modalHeaderBtn}
        >
            {formik.isSubmitting ? (
                <ActivityIndicator size="small" color={selectedTheme.primary} />
            ) : (
                <Text style={[styles.modalHeaderBtnText, { color: selectedTheme.primary }]}>
                    {isEdit ? c.update : c.submit}
                </Text>
            )}
        </TouchableOpacity>
    );

    return (
        <BottomModal
            visible={visible}
            onHide={onClose}
            showFooter={true}
            title={isEdit ? t.edit_role : t.new_role}
            onSubmit={formik.handleSubmit}
            onCancel={onClose}
        >
            {singleRoleLoading && isEdit ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={selectedTheme.primary} />
                </View>
            ) : (
                <View style={styles.filterContent}>
                    <TextInput
                        label={t.role_name}
                        value={formik.values.role_name}
                        onChangeText={formik.handleChange('role_name')}
                        onBlur={formik.handleBlur('role_name')}
                        error={formik.touched.role_name && !!formik.errors.role_name}
                        mode="outlined"
                        placeholder={t.enter_role}
                        style={styles.input}
                        dense
                    />
                    {formik.touched.role_name && formik.errors.role_name && (
                        <HelperText type="error">{formik.errors.role_name as string}</HelperText>
                    )}
                </View>
            )}
        </BottomModal>
    );
};



export default RoleEditModal;
