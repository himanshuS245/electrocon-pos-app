import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { AppText as Text } from '@components/AppText';
import { TextInput, HelperText } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import Toast from 'react-native-toast-message';
import { AppDispatch, currentScreenLangData, userTheme, setGlobalLoading } from '@/src/store';
import { createValidationSchema } from '@/src/constants/validations';
import BottomModal from '@/src/components/BottomModal';
import { theme as globalTheme } from '@theme';
import { cart_token_single, cart_token_single_loading, clearCartToken, CreateCartToken, SingleCartToken, UpdateCartToken } from '../cartTokenSlice';
import { CommonStyles } from '@/src/styles/common-styles';
interface CartTokenEditModalProps {
    visible: boolean;
    onClose: () => void;
    id?: string | null;
    onSuccess: () => void;
}

const CartTokenEditModal: React.FC<CartTokenEditModalProps> = ({ visible, onClose, id, onSuccess }) => {
    const dispatch = useDispatch<AppDispatch>();
    const isEdit = !!id;
    const t = useSelector(currentScreenLangData('cart_token'));
    const c = useSelector(currentScreenLangData('common'));
    const selectedTheme = useSelector(userTheme);

    const editCartToken = useSelector(cart_token_single)
    const editCartTokenLoading = useSelector(cart_token_single_loading)
    const validationSchema = createValidationSchema(['cart_token_code', 'cart_token_name']);

    const formik = useFormik({
        enableReinitialize: true,
        initialValues: {
            cart_token_code: isEdit ? editCartToken?.cart_token_code || "" : "",
            cart_token_name: isEdit ? editCartToken?.cart_token_name || "" : "",
        },
        validationSchema,
        onSubmit: async (values) => {
            dispatch(setGlobalLoading(true));
            try {
                let res: any;
                let payload: any;
                payload = {
                    cart_token_name: (values.cart_token_name).trim(),
                    cart_token_code: (values.cart_token_code).trim()
                }
                if (isEdit) {
                    res = await dispatch(UpdateCartToken({ id: id as string, data: payload }));
                } else {
                    res = await dispatch(CreateCartToken(payload));
                }
                if (CreateCartToken.fulfilled.match(res) || UpdateCartToken.fulfilled.match(res)) {
                    Toast.show({ type: 'success', text1: isEdit ? 'Cart Token updated successfully' : 'Cart Token created successfully' });
                    onSuccess();
                    onClose();
                    formik.resetForm();
                } else {
                    const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to save Cart Token');
                    Toast.show({ type: 'error', text1: errorMsg });
                }
            } catch (error: any) {
                Toast.show({ type: 'error', text1: error?.message || 'Failed to process Cart Token request' });
            } finally {
                formik.setSubmitting(false);
                dispatch(setGlobalLoading(false));
            }
        },
    });

    useEffect(() => {
        if (id) {
            dispatch(SingleCartToken(id));
        } else {
            dispatch(clearCartToken());
        }
    }, [dispatch, id]);

    return (
        <BottomModal
            visible={visible}
            onHide={onClose}
            showFooter={true}
            title={isEdit ? t.edit_token : t.new_cart_token}
            onSubmit={formik.handleSubmit}
            onCancel={onClose}
            loading={editCartTokenLoading && isEdit}
        >

            <View style={CommonStyles.filterContent}>
                <TextInput
                    label={t.name}
                    value={formik.values.cart_token_name}
                    onChangeText={formik.handleChange('cart_token_name')}
                    onBlur={formik.handleBlur('cart_token_name')}
                    error={formik.touched.cart_token_name && !!formik.errors.cart_token_name}
                    mode="outlined"
                    placeholder={t.enter_cart_token}
                    style={CommonStyles.input}
                />
                {formik.touched.cart_token_name && formik.errors.cart_token_name && (
                    <HelperText type="error">{formik.errors.cart_token_name as string}</HelperText>
                )}
            </View>
            <View style={CommonStyles.filterContent}>
                <TextInput
                    label={t.code}
                    value={formik.values.cart_token_code}
                    onChangeText={formik.handleChange('cart_token_code')}
                    onBlur={formik.handleBlur('cart_token_code')}
                    error={formik.touched.cart_token_code && !!formik.errors.cart_token_code}
                    mode="outlined"
                    placeholder={t.enter_cart_token}
                    style={CommonStyles.input}
                />
                {formik.touched.cart_token_code && formik.errors.cart_token_code && (
                    <HelperText type="error">{formik.errors.cart_token_code as string}</HelperText>
                )}
            </View>
        </BottomModal>
    );
};

export default CartTokenEditModal;
