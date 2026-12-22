import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { AppText as Text } from '@components/AppText';
import { theme } from '@theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import CustomMultiSelect from '@components/CustomMultiSelect';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import { selectStoresGrouped, fetchAllStores } from '@/src/screens/store/storeSlice';
import { vendors_list, getAllVendors } from '@/src/screens/vendor/vendorSlice';
import { user_company, getDefaultCompany } from '@/src/screens/user/userSlice';
import { TextInput } from 'react-native-paper';
import { UpdateQuotation, GetQuotationDetails } from '../quotationSlice';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import moment from 'moment';
import Toast from 'react-native-toast-message';
import { currentScreenLangData, userTheme } from '@/src/store';
import { CommonStyles } from '@/src/styles/common-styles';
import { pastOrTodayDateValidation } from '@/src/constants/validations';

interface EditQuotationModalProps {
    visible: boolean;
    onClose: () => void;
    quotationData: any;
}

const EditQuotationModal: React.FC<EditQuotationModalProps> = ({ visible, onClose, quotationData }) => {
    const dispatch = useDispatch();
    const t = useSelector(currentScreenLangData("purchase_enquiry"));
    const c = useSelector(currentScreenLangData("common"));
    const selectedTheme = useSelector(userTheme);
    const stores = useSelector(selectStoresGrouped);
    const vendors = useSelector(vendors_list) || [];
    const companiesData = useSelector(user_company) || [];
    const [submitLoading, setSubmitLoading] = useState(false);

    useEffect(() => {
        if (visible) {
            dispatch(fetchAllStores() as any);
            dispatch(getDefaultCompany() as any);
        }
    }, [visible, dispatch]);

    const flatStores = useMemo(() => {
        return stores.flatMap(group => group.items);
    }, [stores]);

    const findStore = (storeId: string | null) => {
        if (!storeId) return null;
        for (const company of stores) {
            const store = company.items?.find((item: any) => item.store_id === storeId);
            if (store) return store;
        }
        return null;
    };

    const getResolvedFyName = () => {
        const currentStoreId = formik.values.store_id;
        if (!currentStoreId) return "-";
        
        if (currentStoreId === quotationData?.store_id) {
            return quotationData?.fy_name || "-";
        }
        
        const selectedStoreObj = findStore(currentStoreId);
        const selectedCompany = companiesData?.find((comp: any) => comp.company_id === selectedStoreObj?.company_id);
        return selectedCompany?.fy_name || "-";
    };

    const formik = useFormik({
        enableReinitialize: true,
        initialValues: {
            quotation_date: quotationData?.quotation_date ? moment(quotationData.quotation_date).format('YYYY-MM-DD') : moment().format('YYYY-MM-DD'),
            store_id: quotationData?.store_id || null,
            vendors: quotationData?.vendors?.map((v: any) => v.vendor_id) || [],
        },
        validationSchema: Yup.object().shape({
            quotation_date: pastOrTodayDateValidation,
        }),
        onSubmit: async (values) => {
            if (!values.store_id) {
                Toast.show({ type: 'error', text1: 'Validation Error', text2: t.select_store || 'Please select a store.' });
                return;
            }
            if (values.vendors.length === 0) {
                Toast.show({ type: 'error', text1: 'Validation Error', text2: t.select_vendors || 'Please select at least one vendor.' });
                return;
            }

            setSubmitLoading(true);
            try {
                const res = await dispatch(UpdateQuotation({
                    quotation_id: quotationData.quotation_id,
                    data: values
                }) as any);

                if (UpdateQuotation.fulfilled.match(res)) {
                    Toast.show({ type: 'success', text1: 'Success', text2: t.update_success || 'Quotation Updated Successfully.' });
                    dispatch(GetQuotationDetails(quotationData.quotation_id) as any);
                    onClose();
                } else {
                    Toast.show({ type: 'error', text1: 'Error', text2: res.payload as string });
                }
            } catch (error) {
                console.error("Error updating quotation:", error);
                Toast.show({ type: 'error', text1: 'Error', text2: 'Failed to update quotation' });
            } finally {
                setSubmitLoading(false);
            }
        }
    });

    // global vendors + vendors assigned to the selected store;
    // vendors picked earlier that are not available for this store are dropped
    useEffect(() => {
        if (!visible) return;
        (dispatch(getAllVendors(formik.values.store_id) as any) as any).then((res: any) => {
            const list = res?.payload?.data;
            if (!Array.isArray(list)) return;
            const allowed = new Set(list.map((v: any) => v.vendor_id));
            const selected = formik.values.vendors || [];
            if (selected.some((vid: any) => !allowed.has(vid))) {
                formik.setFieldValue('vendors', selected.filter((vid: any) => allowed.has(vid)));
            }
        });
    }, [dispatch, visible, formik.values.store_id]);

    return (
        <BottomModal
            visible={visible}
            onHide={onClose}
            title={t.edit_purchase_enquiry}
            onSubmit={formik.handleSubmit}
            loading={submitLoading}
            submitLabel={t.update}
        >
            <View style={styles.container}>
                <View style={styles.field}>
                    <SimpliDateTimePicker
                        label={t.quotation_date || 'Enquiry Date'}
                        required
                        placeholder={t.select_quotation_date || 'Select Enquiry Date'}
                        value={formik.values.quotation_date}
                        onChange={(val) => formik.setFieldValue('quotation_date', val)}
                        maximumDate={new Date()}
                        dense={true}
                        containerStyle={{ marginBottom: 0 }}
                        outlineStyle={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
                        error={formik.touched.quotation_date && formik.errors.quotation_date ? String(formik.errors.quotation_date) : undefined}
                    />
                </View>

                <View style={styles.field}>
                    <Text style={styles.label}>{t.store}</Text>
                    <CustomDropdown
                        placeholder={t.select_store}
                        options={flatStores}
                        optionLabel="store_name"
                        optionValue="store_id"
                        value={formik.values.store_id}
                        onSelect={(val) => formik.setFieldValue('store_id', val)}
                        searchable
                        dense={true}
                        containerStyle={{ marginVertical: 0 }}
                        style={{ height: 38, width: '100%' }}
                    />
                </View>

                <View style={styles.field}>
                    <Text style={styles.label}>{c.financial_year || "Financial Year"}</Text>
                    <TextInput
                        value={getResolvedFyName()}
                        mode="outlined"
                        dense={true}
                        disabled
                        style={{ backgroundColor: '#F1F5F9', marginTop: 4, height: 38 }}
                        outlineStyle={{ borderRadius: 10 }}
                    />
                </View>

                <View style={styles.field}>
                    <Text style={styles.label}>{t.vendors}</Text>
                    <CustomMultiSelect
                        placeholder={t.select_vendors}
                        options={vendors}
                        optionLabel="vendor_name"
                        optionValue="vendor_id"
                        value={formik.values.vendors}
                        onSelect={(val) => formik.setFieldValue('vendors', val)}
                        searchable
                        dense={true}
                        containerStyle={{ marginVertical: 0 }}
                        style={{ height: 38, width: '100%' }}
                    />
                </View>
            </View>
        </BottomModal>
    );
};

const styles = StyleSheet.create({
    container: {
        paddingVertical: 4,
        minHeight: 300,
    },
    field: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: theme.colors.secondary,
    },
});

export default EditQuotationModal;
