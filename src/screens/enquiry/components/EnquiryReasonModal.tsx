import React from 'react';
import { View } from 'react-native';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { TextInput } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, currentScreenLangData } from '@store';
import BottomModal from '@components/BottomModal';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';
import { CancelInquiry } from '../enquirySlice';
import Toast from 'react-native-toast-message';

interface EnquiryReasonModalProps {
    visible: boolean;
    onHide: () => void;
    inquiry: any;
    statusId: number;
    onSuccess: () => void;
}

const EnquiryReasonModal = ({ visible, onHide, inquiry, statusId, onSuccess }: EnquiryReasonModalProps) => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData("enquiry")) as any;
    const [loading, setLoading] = React.useState(false);

    const validationSchema = Yup.object().shape({
        cancel_reason: Yup.string().required(t.reason_required || 'Reason is required'),
    });

    const formik = useFormik({
        initialValues: {
            cancel_reason: inquiry?.cancel_reason || '',
        },
        validationSchema,
        enableReinitialize: true,
        onSubmit: async (values) => {
            setLoading(true);
            try {
                const res = await dispatch(CancelInquiry({
                    id: inquiry.inquiry_id,
                    in_status_id: statusId,
                    cancel_reason: values.cancel_reason,
                }));

                if (CancelInquiry.fulfilled.match(res)) {
                    Toast.show({
                        type: 'success',
                        text1: t.success || 'Success',
                        text2: t.reason_added_success || 'Reason added & status changed successfully',
                    });
                    onSuccess();
                    onHide();
                } else {
                    Toast.show({
                        type: 'error',
                        text1: t.error || 'Error',
                        text2: String(res.payload || 'Something went wrong'),
                    });
                }
            } finally {
                setLoading(false);
            }
        },
    });

    const handleClose = () => {
        formik.resetForm();
        onHide();
    };

    return (
        <BottomModal
            visible={visible}
            onHide={handleClose}
            title={t.add_reason || 'Add Reason'}
            onSubmit={formik.handleSubmit}
            onCancel={handleClose}
            loading={loading}
        >
            <View style={{ paddingVertical: 10 }}>
                <TextInput
                    label={t.cancel_reason || 'Cancel Reason'}
                    value={formik.values.cancel_reason}
                    onChangeText={formik.handleChange('cancel_reason')}
                    onBlur={formik.handleBlur('cancel_reason')}
                    error={formik.touched.cancel_reason && Boolean(formik.errors.cancel_reason)}
                    placeholder={t.enter_reason || 'Enter Reason'}
                    mode="outlined"
                    multiline
                    numberOfLines={3}
                    style={{ backgroundColor: 'transparent' }}
                />
                {formik.touched.cancel_reason && formik.errors.cancel_reason && (
                    <Text style={{ color: theme.colors.error, fontSize: 12, marginTop: 4 }}>
                        {String(formik.errors.cancel_reason)}
                    </Text>
                )}
            </View>
        </BottomModal>
    );
};

export default EnquiryReasonModal;
