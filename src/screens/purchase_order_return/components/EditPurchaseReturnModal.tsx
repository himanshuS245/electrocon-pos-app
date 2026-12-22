import React, { useEffect, useState, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import moment from 'moment';
import Toast from 'react-native-toast-message';
import { TextInput } from 'react-native-paper';

import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import { theme } from '@theme';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import {
    fetchAllPurchaseOrders,
    createPOReturnAction,
    updatePOReturnAction,
    fetchPurchaseStatus,
    fetchPOReturnById,
} from '../../purchaseOrder/purchaseOrderSlice';
import { vendors_list, getAllVendors } from '../../vendor/vendorSlice';
import { selectStoresGrouped, fetchAllStores } from '../../store/storeSlice';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import { pastOrTodayDateValidation } from '@/src/constants/validations';

interface EditPurchaseReturnModalProps {
    visible: boolean;
    onHide: () => void;
    porData?: any;
    onSuccess?: () => void;
}

const EditPurchaseReturnModal: React.FC<EditPurchaseReturnModalProps> = ({
    visible,
    onHide,
    porData,
    onSuccess,
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData('purchase_return'));
    const c = useSelector(currentScreenLangData('common'));

    const vendors = useSelector(vendors_list) || [];
    const stores = useSelector(selectStoresGrouped) || [];

    const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
    const [poStatusIds, setPoStatusIds] = useState<number[]>([]);
    const [submitLoading, setSubmitLoading] = useState(false);

    const isEdit = !!porData;

    const vendorOptions = useMemo(() => vendors.map((v: any) => ({ label: v.vendor_name, value: v.vendor_id })), [vendors]);
    const storeOptions = useMemo(() => {
        let flat: any[] = [];
        stores.forEach((group: any) => {
            group.items.forEach((item: any) => {
                flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
            });
        });
        return flat;
    }, [stores]);

    const poOptions = useMemo(() => purchaseOrders.map((po: any) => ({ label: po.po_number, value: po.po_id })), [purchaseOrders]);

    const formik = useFormik({
        initialValues: {
            po_return_date: porData?.po_return_date ? moment(porData.po_return_date).format('YYYY-MM-DD') : moment().format('YYYY-MM-DD'),
            vendor_id: porData?.vendor_id || null,
            store_id: porData?.store_id || null,
            po_id: porData?.po_id || null,
            remarks: porData?.remarks || '',
        },
        enableReinitialize: true,
        validationSchema: Yup.object({
            po_return_date: pastOrTodayDateValidation,
            vendor_id: Yup.mixed().required(c.required),
            store_id: Yup.mixed().required(c.required),
            po_id: Yup.mixed().required(c.required),
        }),
        onSubmit: async (values) => {
            setSubmitLoading(true);
            try {
                if (isEdit) {
                    const res = await dispatch(updatePOReturnAction({
                        id: porData.po_return_id,
                        data: values
                    }));

                    if (updatePOReturnAction.fulfilled.match(res)) {
                        Toast.show({ type: 'success', text1: 'Purchase Return Updated Successfully' });
                        await dispatch(fetchPOReturnById(porData.po_return_id));
                        onSuccess?.();
                        onHide();
                    } else {
                        Toast.show({ type: 'error', text1: res.payload as string || 'Update failed' });
                    }
                } else {
                    // Logic for create if needed, but this modal is primarily for editing header in this context
                    const payload = {
                        po_return: values,
                        items: [],
                        summary: { total_amount: 0, sub_total: 0, total_taxable_amt: 0, discount_amt: 0 }
                    };
                    const res = await dispatch(createPOReturnAction(payload));
                    if (createPOReturnAction.fulfilled.match(res)) {
                        Toast.show({ type: 'success', text1: 'Purchase Return Created Successfully' });
                        onSuccess?.();
                        onHide();
                    } else {
                        Toast.show({ type: 'error', text1: res.payload as string || 'Creation failed' });
                    }
                }
            } catch (error: any) {
                Toast.show({ type: 'error', text1: error.message || 'Operation failed' });
            } finally {
                setSubmitLoading(false);
            }
        },
    });

    const fetchStatuses = async () => {
        const response = await dispatch(fetchPurchaseStatus());
        if (fetchPurchaseStatus.fulfilled.match(response)) {
            const data = response.payload.data;
            const statusIds = data
                .filter((s: any) => s.po_status_name === 'Completed' || s.po_status_name === 'Partial')
                .map((s: any) => s.po_status_id);
            setPoStatusIds(statusIds);
        }
    };

    useEffect(() => {
        if (visible) {
            dispatch(fetchAllStores());
            dispatch(getAllVendors());
            fetchStatuses();
        }
    }, [visible]);

    useEffect(() => {
        const fetchPOs = async () => {
            if (formik.values.vendor_id && formik.values.store_id && poStatusIds.length > 0) {
                const res = await dispatch(fetchAllPurchaseOrders({
                    vendor_id: formik.values.vendor_id,
                    store_id: formik.values.store_id,
                    status_ids: poStatusIds.join(',')
                }));
                if (fetchAllPurchaseOrders.fulfilled.match(res)) {
                    setPurchaseOrders(res.payload?.data || []);
                }
            }
        };
        fetchPOs();
    }, [formik.values.vendor_id, formik.values.store_id, poStatusIds]);

    const handleCancel = () => {
        formik.resetForm();
        onHide();
    };

    return (
        <BottomModal
            visible={visible}
            onHide={handleCancel}
            title={isEdit ? t.edit_po_return : t.new_po_return}
            onSubmit={formik.handleSubmit}
            loading={submitLoading}
            submitDisabled={!formik.isValid}
        >
            <View style={localStyles.form}>
                <SimpliDateTimePicker
                    label={t.return_date || 'Return Date'}
                    required
                    placeholder={t.select_return_date || 'Select Return Date'}
                    value={formik.values.po_return_date}
                    onChange={(val) => formik.setFieldValue('po_return_date', val)}
                    maximumDate={new Date()}
                    dense={true}
                    containerStyle={{ marginBottom: 0, width: '100%' }}
                    outlineStyle={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
                    error={formik.touched.po_return_date && formik.errors.po_return_date ? String(formik.errors.po_return_date) : undefined}
                />

                <CustomDropdown
                    label={`${t.store} *`}
                    placeholder={t.select_store}
                    options={storeOptions}
                    value={formik.values.store_id}
                    onSelect={(val) => {
                        formik.setFieldValue('store_id', val);
                        formik.setFieldValue('po_id', null);
                    }}
                    error={formik.touched.store_id && formik.errors.store_id ? formik.errors.store_id as string : ''}
                    dense={true}
                    containerStyle={{ marginVertical: 0, width: '100%' }}
                    style={{ height: 38, width: '100%' }}
                />

                <CustomDropdown
                    label={`${t.vendor} *`}
                    placeholder={t.select_vendor}
                    options={vendorOptions}
                    value={formik.values.vendor_id}
                    onSelect={(val) => {
                        formik.setFieldValue('vendor_id', val);
                        formik.setFieldValue('po_id', null);
                    }}
                    error={formik.touched.vendor_id && formik.errors.vendor_id ? formik.errors.vendor_id as string : ''}
                    disabled={isEdit}
                    dense={true}
                    containerStyle={{ marginVertical: 0, width: '100%' }}
                    style={{ height: 38, width: '100%' }}
                />

                <CustomDropdown
                    label={`${t.purchase_order} *`}
                    placeholder={t.select_po}
                    options={poOptions}
                    value={formik.values.po_id}
                    onSelect={(val) => formik.setFieldValue('po_id', val)}
                    error={formik.touched.po_id && formik.errors.po_id ? formik.errors.po_id as string : ''}
                    disabled={!formik.values.store_id || !formik.values.vendor_id}
                    dense={true}
                    containerStyle={{ marginVertical: 0, width: '100%' }}
                    style={{ height: 38, width: '100%' }}
                />

                <TextInput
                    label={t.remarks}
                    placeholder={t.enter_remarks}
                    value={formik.values.remarks}
                    onChangeText={formik.handleChange('remarks')}
                    mode="outlined"
                    dense={true}
                    style={{ height: 38, width: '100%', backgroundColor: '#fff', fontSize: 13 }}
                    outlineColor="#E2E8F0"
                    outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                    activeOutlineColor={theme.colors.primary}
                />
            </View>
        </BottomModal>
    );
};

const localStyles = StyleSheet.create({
    form: {
        gap: 12,
    },
    input: {
        backgroundColor: '#fff',
    },
});

export default EditPurchaseReturnModal;
