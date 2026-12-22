import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import moment from 'moment';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { theme } from '@theme';
import { AppText as Text } from '@components/AppText';
import CustomDropdown from '@components/CustomDropdown';
import CustomMultiSelect from '@components/CustomMultiSelect';
import CommonDataTable from '@components/CommonDataTable';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import BottomModal from '@components/BottomModal';

import {
    currentScreenLangData,
    userTheme,
    AppDispatch,
    RootState,
    setGlobalLoading
} from '@store';
import { selectStoresGrouped, fetchAllStores, selectStoreLocation, fetchStoreLocationsByStoreId, selectStoreLocationsByStoreId } from '@/src/screens/store/storeSlice';
import { vendors_list, getAllVendors } from '@/src/screens/vendor/vendorSlice';
import { QuotationOneShot } from './quotationSlice';
import QuotationItemCard from './components/QuotationItemCard';
import AddPoItemModal from '../purchaseOrder/components/AddPoItemModal';
import PageContainer from '@/src/components/PageContainer';
import PermissionGuard from '@/src/components/PermissionGuard';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
import useImageUpload from '@/src/hooks/useImageUpload';
import CustomImageUpload from '@/src/components/CustomImageUpload';
import { CommonStyles } from '@/src/styles/common-styles';
import { Surface } from 'react-native-paper';
import { Utils } from '@/src/services';
import { GRID_NAMES } from '@/src/constants/common-constants';
import { pastOrTodayDateValidation } from '@/src/constants/validations';
import { router } from 'expo-router';
import ROUTES from '@/src/constants/route-constants';

const NewQuotationFormScreen = ({ navigation }: any) => {
    const dispatch = useDispatch<AppDispatch>();
    const t = useSelector(currentScreenLangData("purchase_enquiry"));
    const c = useSelector(currentScreenLangData("common"));
    const selectedTheme = useSelector(userTheme);

    const stores = useSelector(selectStoresGrouped);
    const vendorsList = useSelector(vendors_list) || [];
    const storeLocation = useSelector(selectStoreLocation);

    const [items, setItems] = useState<any[]>([]);
    const [addItemVisible, setAddItemVisible] = useState(false);
    const { localImages, pickImages, removeLocalImage, handleUpload, clearLocalImages } = useImageUpload('quotation');

    const initialAddress = {
        street: '',
        street_line2: '',
        city: '',
        pincode: '',
        state: '',
        phone_no: '',
    };

    const validationSchema = Yup.object().shape({
        quotation_date: pastOrTodayDateValidation,
        store_id: Yup.string().required(t.select_store || 'Please select a store'),
        vendors: Yup.array().min(1, t.select_vendors || 'Please select at least one vendor'),
    });
    const configColumns = useMemo(() => [
        { field: "item", header: t.item, required: true },
        { field: "uom", header: t.uom },
        { field: "qty", header: t.qty, required: true },
        { field: "price", header: t.price, required: true },
        { field: "sub_total", header: t.sub_total },
        { field: "gst", header: t.gst },
        { field: "total", header: t.total },
    ], [t]);
    const formik = useFormik({
        initialValues: {
            quotation_date: moment().format('YYYY-MM-DD'),
            store_id: null as string | null,
            vendors: [] as string[],
            billing_address: { ...initialAddress },
            shipping_address: { ...initialAddress },
        },
        validationSchema,
        onSubmit: async (values) => {
            if (items.length === 0) {
                Toast.show({ type: 'error', text1: 'Validation Error', text2: t.select_items || 'Please add at least one item.' });
                return;
            }

            dispatch(setGlobalLoading(true));
            try {
                const payload = {
                    quotation_date: values.quotation_date,
                    store_id: values.store_id,
                    vendors: values.vendors,
                    items: items.map(item => ({
                        quotation_item_id: item.quotation_item_id || null,
                        variant_id: item.variant_id,
                        product_variant_name: item.product_variant_name,
                        uom_code: item.uom_code || item.uom || '-',
                        uom_id: item.uom_id || item.base_uom_id,
                        quantity: item.quantity,
                        gst_rate: item.gst_rate,
                        vendors: item.vendors.map((v: any) => ({
                            vendor_id: v.vendor_id,
                            price: v.price,
                            sub_total: v.sub_total,
                            gst_amt: v.gst_amt,
                            total: v.total,
                        })),
                        allowUoms: item.allowUoms,
                        base_uom_code: item.base_uom_code || item.uom_code || item.uom,
                        hsn_code: item.hsn_code
                    }))
                };

                const res = await dispatch(QuotationOneShot(payload) as any);
                if (QuotationOneShot.fulfilled.match(res)) {
                    const quotationId = res.payload?.data?.quotation_id;
                    if (quotationId) {
                        await handleUpload(quotationId);
                    }
                    Toast.show({ type: 'success', text1: 'Success', text2: t.quotation_created || 'Purchase Enquiry created successfully.' });
                    router.replace({ pathname: ROUTES.MAIN.PURCHASE_ENQUIRY_DETAILS as any, params: { id: quotationId, mode: 'edit' } })
                } else {
                    Toast.show({ type: 'error', text1: 'Error', text2: res.payload as string });
                }
            } catch (error) {
                Toast.show({ type: 'error', text1: 'Error', text2: 'Failed to create enquiry' });
            } finally {
                dispatch(setGlobalLoading(false));
            }
        }
    });

    useEffect(() => {
        dispatch(fetchAllStores() as any);
    }, [dispatch]);

    // global vendors + vendors assigned to the selected store;
    // vendors picked earlier that are not available for the new store are dropped
    useEffect(() => {
        (dispatch(getAllVendors(formik.values.store_id)) as any).then((res: any) => {
            const list = res?.payload?.data;
            if (!Array.isArray(list)) return;
            const allowed = new Set(list.map((v: any) => v.vendor_id));
            const selected = formik.values.vendors || [];
            if (selected.some((vid: any) => !allowed.has(vid))) {
                // same path as a manual deselect, so item totals drop the vendor too
                handleVendorChange(selected.filter((vid: any) => allowed.has(vid)));
            }
        });
    }, [dispatch, formik.values.store_id]);

    useEffect(() => {
        if (storeLocation) {
            formik.setFieldValue('billing_address', storeLocation.billing_address);
            formik.setFieldValue('shipping_address', storeLocation.shipping_address);
        }
    }, [storeLocation]);

    const flatStores = useMemo(() => stores.flatMap(group => group.items), [stores]);

    const vendorTotals = useMemo(() => {
        const selectedVendorIds = formik.values.vendors;
        return selectedVendorIds.map(vid => {
            const vendor = vendorsList.find((v: any) => v.vendor_id === vid);
            let total = 0;
            items.forEach(item => {
                const vp = item.vendors?.find((v: any) => v.vendor_id === vid);
                if (vp) {
                    total += Number(vp.total || 0);
                }
            });
            return {
                vendor_id: vid,
                vendor_name: vendor?.vendor_name || '',
                total
            };
        }).filter(v => v.total > 0);
    }, [items, formik.values.vendors, vendorsList]);

    const calculateItemTotals = (item: any, selectedVendors: any[]) => {
        const qty = Number(item.quantity || 0);
        const gstRate = Number(item.gst_rate || 0);

        const updatedVendors = selectedVendors.map(vid => {
            const vp = item.vendors?.find((x: any) => x.vendor_id === vid) || { vendor_id: vid, price: 0 };
            const numPrice = Number(vp.price || 0);
            const sub_total = qty * numPrice;
            const gst_amt = (sub_total * gstRate) / 100;
            const total = sub_total + gst_amt;

            return {
                ...vp,
                vendor_id: vid,
                price: vp.price, // Keep original value (string/number)
                sub_total,
                gst_amt,
                total
            };
        });

        return { ...item, vendors: updatedVendors };
    };

    const handleVendorChange = (selectedVendorIds: any[]) => {
        formik.setFieldValue('vendors', selectedVendorIds);
        setItems(prev => prev.map(item => calculateItemTotals(item, selectedVendorIds)));
    };

    const handleQtyChange = (index: number, val: any) => {
        const updated = [...items];
        updated[index] = { ...updated[index], quantity: val };
        updated[index] = calculateItemTotals(updated[index], formik.values.vendors);
        setItems(updated);
    };

    const handlePriceChange = (itemIndex: number, vendorId: string, val: any) => {
        const updated = [...items];
        const item = { ...updated[itemIndex] };
        const vendors = [...(item.vendors || [])];
        const vIdx = vendors.findIndex((v: any) => v.vendor_id === vendorId);

        if (vIdx > -1) {
            vendors[vIdx] = { ...vendors[vIdx], price: val };
        } else {
            vendors.push({ vendor_id: vendorId, price: val });
        }

        item.vendors = vendors;
        updated[itemIndex] = calculateItemTotals(item, formik.values.vendors);
        setItems(updated);
    };

    const handleAddItems = (newItems: any[]) => {
        const enriched = newItems.map(item => {
            const baseItem = {
                ...item,
                quantity: 1,
                vendors: []
            };
            return calculateItemTotals(baseItem, formik.values.vendors);
        });

        setItems(prev => {
            const existingIds = new Set(prev.map(x => x.variant_id));
            const filtered = enriched.filter(x => !existingIds.has(x.variant_id));
            return [...prev, ...filtered];
        });
    };

    return (
        <PermissionGuard resource={permissionModule.PURCHASE_ENQUIRY} action={permissionActions.ADD}>
            <PageContainer
                title={`${t.new_purchase_enquiry}`}
                onSubmit={formik.handleSubmit}
                isSubmitLoading={formik.isSubmitting}
            >
                <View style={styles.container}>
                    <CommonDataTable
                        gridName={GRID_NAMES.QUOTATION_ITEM_DETAILS_EDIT}
                        data={items}
                        totalRecords={items.length}
                        gridColumns={configColumns}
                        ListHeaderComponent={
                            <View style={styles.headerCard}>
                                <SimpliDateTimePicker
                                    label={t.quotation_date || 'Enquiry Date'}
                                    required
                                    placeholder={t.select_quotation_date || 'Select Enquiry Date'}
                                    value={formik.values.quotation_date}
                                    onChange={(val) => formik.setFieldValue('quotation_date', val)}
                                    maximumDate={new Date()}
                                    dense={true}
                                    containerStyle={{ marginBottom: 6 }}
                                    outlineStyle={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
                                    error={formik.touched.quotation_date && formik.errors.quotation_date ? String(formik.errors.quotation_date) : undefined}
                                />

                                <CustomDropdown
                                    label={t.store}
                                    placeholder={t.select_store}
                                    options={flatStores}
                                    optionLabel="store_name"
                                    optionValue="store_id"
                                    value={formik.values.store_id}
                                    onSelect={(val) => {
                                        formik.setFieldValue('store_id', val);
                                        if (val) dispatch(fetchStoreLocationsByStoreId({ id: val }));
                                    }}
                                    disabled={items.length > 0}
                                    error={formik.touched.store_id ? (formik.errors.store_id as string) : ""}
                                    searchable
                                    dense={true}
                                    containerStyle={{ marginVertical: 2 }}
                                    style={{ height: 38, width: '100%' }}
                                />

                                <CustomMultiSelect
                                    label={t.vendors}
                                    placeholder={t.select_vendors}
                                    options={vendorsList}
                                    optionLabel="vendor_name"
                                    optionValue="vendor_id"
                                    value={formik.values.vendors}
                                    onSelect={handleVendorChange}
                                    error={formik.touched.vendors ? (formik.errors.vendors as string) : ""}
                                    searchable
                                    dense={true}
                                    containerStyle={{ marginVertical: 2 }}
                                    style={{ height: 38, width: '100%' }}
                                />
                            </View>
                        }
                        renderCard={(item, index, config) => (
                            <QuotationItemCard
                                item={item}
                                mode="edit"
                                vendors={vendorsList.filter((v: any) => formik.values.vendors.includes(v.vendor_id))}
                                onQtyChange={(val) => handleQtyChange(index, val)}
                                onUomChange={(val) => {
                                    const updated = [...items];
                                    updated[index].uom_id = val;
                                    setItems(updated);
                                }}
                                onVendorPriceChange={(vid, val) => handlePriceChange(index, vid, val)}
                                onDelete={() => {
                                    setItems(prev => prev.filter((_, i) => i !== index));
                                }}
                                config={config}
                            />
                        )}
                        showNewButton
                        onNewPress={() => {
                            if (!formik.values.store_id || formik.values.vendors.length === 0) {
                                Toast.show({ type: 'error', text1: 'Validation', text2: 'Please select store and vendors first.' });
                                return;
                            }
                            setAddItemVisible(true);
                        }}
                        newButtonLabel={t.add_item || 'Add Item'}
                        ListFooterComponent={
                            <View style={{ paddingHorizontal: 16, paddingBottom: 40 }}>
                                {/* Summary Section */}
                                {vendorTotals.length > 0 && (
                                    <View style={styles.summaryContainer}>
                                        <Text style={styles.summaryTitle}>{t.summary || 'Summary'}</Text>
                                        {vendorTotals.map((v: any) => (
                                            <View key={v.vendor_id} style={styles.summaryRow}>
                                                <Text style={styles.summaryLabel}>{v.vendor_name}</Text>
                                                <Text style={styles.summaryValue}>{Utils.RupeesDisplay(v.total)}</Text>
                                            </View>
                                        ))}
                                    </View>
                                )}

                                {/* Attachment Section */}
                                <Surface style={CommonStyles.formCard} elevation={1}>
                                    <CustomImageUpload
                                        backendImages={[]}
                                        localImages={localImages}
                                        onPickImages={pickImages}
                                        onRemoveLocal={removeLocalImage}
                                        onBackendDeleteSuccess={() => { }}
                                        limit={10}
                                        title={c.attachments || 'Attachments'}
                                    />
                                </Surface>
                            </View>
                        }
                    />
                    <AddPoItemModal
                        visible={addItemVisible}
                        onClose={() => setAddItemVisible(false)}
                        onSubmit={handleAddItems}
                        store_id={formik.values.store_id}
                        title={t.add_item || 'Add Item'}
                    />
                </View>
            </PageContainer>
        </PermissionGuard>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    headerCard: {
        backgroundColor: '#fff',
        padding: 16,
        margin: 12,
        borderRadius: 12,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    listContainer: {
        flex: 1,
        minHeight: 400,
    },
    footer: {
        padding: 16,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#E2E8F0',
    },
    submitBtn: {
        height: 50,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    submitBtnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    summaryContainer: {
        backgroundColor: '#F1F5F9',
        padding: 16,
        borderRadius: 12,
        marginTop: 16,
        marginBottom: 16,
    },
    summaryTitle: {
        fontSize: 14,
        fontWeight: '800',
        color: theme.colors.secondary,
        marginBottom: 12,
        textTransform: 'uppercase',
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
        gap: 16,
    },
    summaryLabel: {
        fontSize: 14,
        color: '#64748B',
        flex: 1,
        flexShrink: 1,
    },
    summaryValue: {
        fontSize: 14,
        fontWeight: '700',
        color: '#1E293B',
    },
});

export default NewQuotationFormScreen;
