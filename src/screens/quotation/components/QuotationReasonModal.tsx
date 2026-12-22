import React from 'react';
import { View, StyleSheet } from 'react-native';
import { TextInput, HelperText } from 'react-native-paper';
import { useFormik } from 'formik';
import { useSelector } from 'react-redux';
import { currentScreenLangData, userTheme } from '@store';
import { createValidationSchema } from '@constants/validations';
import BottomModal from '@components/BottomModal';
import { theme } from '@theme';

interface QuotationReasonModalProps {
    visible: boolean;
    onHide: () => void;
    onSubmit: (reason: string) => void;
    initialReason?: string;
    loading?: boolean;
}

const QuotationReasonModal: React.FC<QuotationReasonModalProps> = ({
    visible,
    onHide,
    onSubmit,
    initialReason = '',
    loading = false,
}) => {
    const t = useSelector(currentScreenLangData("enquiry")) as any;
    const selectedTheme = useSelector(userTheme);

    const schema = createValidationSchema(["cancel_reason"]);

    const formik = useFormik({
        initialValues: {
            cancel_reason: initialReason,
        },
        validationSchema: schema,
        enableReinitialize: true,
        onSubmit: (values) => {
            onSubmit(values.cancel_reason);
        },
    });

    const handleHide = () => {
        formik.resetForm();
        onHide();
    };

    return (
        <BottomModal
            visible={visible}
            onHide={handleHide}
            title={t.add_reason || "Add Reason"}
            onSubmit={formik.handleSubmit}
            loading={loading}
            submitDisabled={!formik.isValid || loading}
        >
            <View style={styles.container}>
                <TextInput
                    label={t.enter_reason || "Reason"}
                    value={formik.values.cancel_reason}
                    onChangeText={formik.handleChange('cancel_reason')}
                    onBlur={formik.handleBlur('cancel_reason')}
                    error={formik.touched.cancel_reason && Boolean(formik.errors.cancel_reason)}
                    mode="outlined"
                    multiline
                    numberOfLines={4}
                    style={styles.input}
                    outlineColor={theme.colors.outline}
                    activeOutlineColor={selectedTheme.primary}
                />
                {formik.touched.cancel_reason && formik.errors.cancel_reason && (
                    <HelperText type="error" visible={true}>
                        {String(formik.errors.cancel_reason)}
                    </HelperText>
                )}
            </View>
        </BottomModal>
    );
};

const styles = StyleSheet.create({
    container: {
        width: '100%',
    },
    input: {
        backgroundColor: '#fff',
        minHeight: 100,
    },
});

export default QuotationReasonModal;
