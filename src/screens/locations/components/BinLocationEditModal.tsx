import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { TextInput, HelperText } from 'react-native-paper';
import { AppText as Text } from '@components/AppText';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@/src/store';
import BottomModal from '@/src/components/BottomModal';
import { postLocations, GetFullLocationByLocationId } from '../locationsSlice';
import Toast from 'react-native-toast-message';
import { CommonStyles } from '@/src/styles/common-styles';

interface BinLocationEditModalProps {
    visible: boolean;
    onClose: () => void;
    onSuccess: () => void;
    storeId: string;
    parentId: string;
    editId: string;
    mode: 'add' | 'edit';
    initialName?: string;
    storeName: string;
}

const BinLocationEditModal: React.FC<BinLocationEditModalProps> = ({
    visible,
    onClose,
    onSuccess,
    storeId,
    parentId,
    editId,
    mode,
    initialName,
    storeName,
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData('location'));
    const [pathLabel, setPathLabel] = useState<string | null>(null);
    const [isLoadingPath, setIsLoadingPath] = useState(false);

    useEffect(() => {
        if (visible) {
            if (mode === 'edit' && editId) {
                fetchPath(editId);
            } else if (mode === 'add' && parentId !== 0) {
                fetchPath(parentId);
            } else {
                setPathLabel(null);
            }
        }
    }, [visible, mode, editId, parentId]);

    const fetchPath = async (id: string) => {
        setIsLoadingPath(true);
        const res = await dispatch(GetFullLocationByLocationId(id));
        if (GetFullLocationByLocationId.fulfilled.match(res)) {
            setPathLabel(res.payload.data.path);
        }
        setIsLoadingPath(false);
    };

    const formik = useFormik({
        enableReinitialize: true,
        initialValues: {
            location_name: mode === 'edit' ? initialName || '' : '',
            location_id: editId,
            parent_location_id: parentId,
            store_id: storeId,
        },
        validationSchema: Yup.object({
            location_name: Yup.string().required('Location name is required'),
        }),
        onSubmit: async (values: any) => {
            const res = await dispatch(postLocations(values));
            if (postLocations.fulfilled.match(res)) {
                Toast.show({ type: 'success', text1: mode === 'edit' ? 'Location updated successfully' : 'Location created successfully' });
                onSuccess();
                onClose();
            } else {
                const errorMsg = (res.payload as any)?.message || String(res.payload || 'Failed to save location');
                Toast.show({ type: 'error', text1: errorMsg });
            }
        },
    });

    return (
        <BottomModal
            visible={visible}
            onHide={() => {
                formik.resetForm();
                onClose();
            }}
            title={mode === 'edit' ? t.edit_location : t.new_location}
            onSubmit={formik.handleSubmit}
            loading={formik.isSubmitting}
        >
            <View>
                <View style={styles.infoSection}>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>{t.store_name}:</Text>
                        <Text style={styles.infoValue}>{storeName}</Text>
                    </View>
                    {pathLabel && (
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>{t.parent_path}:</Text>
                            <Text style={styles.infoValue}>{pathLabel}</Text>
                        </View>
                    )}
                </View>

                <View style={CommonStyles.formGroup}>
                    <TextInput
                        label={t.location}
                        value={formik.values.location_name}
                        onChangeText={formik.handleChange('location_name')}
                        onBlur={formik.handleBlur('location_name')}
                        error={formik.touched.location_name && !!formik.errors.location_name}
                        mode="outlined"
                        placeholder={t.enter_location}
                        autoFocus
                    />
                    {formik.touched.location_name && formik.errors.location_name && (
                        <HelperText type="error">{formik.errors.location_name as string}</HelperText>
                    )}
                </View>
            </View>
        </BottomModal>
    );
};

const styles = StyleSheet.create({
    infoSection: {
        marginBottom: 12,
        backgroundColor: '#F3F4F6',
        padding: 10,
        borderRadius: 8,
    },
    infoRow: {
        ...CommonStyles.rowAlignCenter,
        marginBottom: 1,
    },
    infoLabel: {
        fontSize: 13,
        fontWeight: '700',
        color: '#4B5563',
        width: 100,
    },
    infoValue: {
        fontSize: 13,
        color: '#111827',
        flex: 1,
    },
});

export default BinLocationEditModal;
