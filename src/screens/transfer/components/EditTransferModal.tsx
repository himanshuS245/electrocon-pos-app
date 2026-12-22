import React, { useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import { transferSchema } from '@constants/validations';
import {
    createTransfer,
    updateTransfer,
    getSingleTransfer,
    single_transfer
} from '../transferSlice';
import { fetchAllStores, selectStoresGrouped } from '../../store/storeSlice';
import ROUTES from '@constants/route-constants';

interface EditTransferModalProps {
    visible: boolean;
    onHide: () => void;
    isEdit?: boolean;
    editTransferId?: number | string | null;
    onSuccess?: () => void;
}

const EditTransferModal: React.FC<EditTransferModalProps> = ({
    visible,
    onHide,
    isEdit = false,
    editTransferId,
    onSuccess
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const t = useSelector(currentScreenLangData("transfer")) as any;
    const c = useSelector(currentScreenLangData("common")) as any;

    const storesGrouped = useSelector(selectStoresGrouped) || [];
    const singleTransfer = useSelector(single_transfer);

    const formik = useFormik({
        enableReinitialize: true,
        initialValues: {
            from_store_id: isEdit ? singleTransfer?.from_store_id : null,
            to_store_id: isEdit ? singleTransfer?.to_store_id : null,
        },
        validationSchema: transferSchema,
        onSubmit: async (values) => {
            dispatch(setGlobalLoading(true));
            try {
                if (isEdit && editTransferId) {
                    const res = await dispatch(updateTransfer({ id: editTransferId, data: values }));
                    if (updateTransfer.fulfilled.match(res)) {
                        Toast.show({ type: 'success', text1: 'Transfer updated successfully' });
                        // Refresh data after update
                        dispatch(getSingleTransfer(editTransferId));
                        onSuccess?.();
                        onHide();
                    } else {
                        Toast.show({ type: 'error', text1: String(res.payload || 'Failed to update transfer') });
                    }
                } else {
                    const res = await dispatch(createTransfer(values));
                    if (createTransfer.fulfilled.match(res)) {
                        Toast.show({ type: 'success', text1: 'Transfer created successfully' });
                        onSuccess?.();
                        onHide();
                        const newId = res.payload?.data?.transfer_id;
                        if (newId) {
                            router.push({ pathname: ROUTES.MAIN.TRANSFER_FORM, params: { id: newId, mode: 'edit' } } as any);
                        }
                    } else {
                        Toast.show({ type: 'error', text1: String(res.payload || 'Failed to create transfer') });
                    }
                }
            } finally {
                dispatch(setGlobalLoading(false));
            }
        },
    });

    useEffect(() => {
        if (visible) {
            dispatch(fetchAllStores(true));
            if (isEdit && editTransferId) {
                dispatch(getSingleTransfer(editTransferId));
            }
        } else {
            formik.resetForm();
        }
    }, [visible, isEdit, editTransferId]);

    const storeOptions = useMemo(() => {
        let flat: any[] = [];
        storesGrouped.forEach((group: any) => {
            group.items.forEach((item: any) => {
                flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
            });
        });
        return flat;
    }, [storesGrouped]);

    return (
        <BottomModal
            visible={visible}
            onHide={onHide}
            title={isEdit ? t.edit_transfer || "Edit Transfer" : t.new_transfer || "New Transfer"}
            onSubmit={formik.handleSubmit}
            submitLabel={isEdit ? c.update || "Update" : c.save || "Save"}
        >
            <CustomDropdown
                label={t.from_store || "From Store"}
                placeholder={t.select_from_store || "Select From Store"}
                options={storeOptions}
                value={formik.values.from_store_id}
                onSelect={(val) => formik.setFieldValue('from_store_id', val)}
                error={formik.touched.from_store_id && formik.errors.from_store_id ? String(formik.errors.from_store_id) : undefined}
            />
            <CustomDropdown
                label={t.to_store || "To Store"}
                placeholder={t.select_to_store || "Select To Store"}
                options={storeOptions}
                value={formik.values.to_store_id}
                onSelect={(val) => formik.setFieldValue('to_store_id', val)}
                error={formik.touched.to_store_id && formik.errors.to_store_id ? String(formik.errors.to_store_id) : undefined}
            />
        </BottomModal>
    );
};

export default EditTransferModal;
