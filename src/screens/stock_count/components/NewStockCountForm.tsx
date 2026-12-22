import React, { useState, useEffect, useMemo, useRef } from 'react';
import { View, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'expo-router';
import { Surface, TextInput } from 'react-native-paper';
import Toast from 'react-native-toast-message';
import moment from 'moment';
import { useFormik } from 'formik';
import * as Yup from 'yup';

import PageContainer from '@components/PageContainer';
import { AppText as Text } from '@components/AppText';
import { AppDispatch, currentScreenLangData, setGlobalLoading, userTheme } from '@store';
import { theme } from '@theme';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import CustomDropdown from '@components/CustomDropdown';
import CommonDataTable from '@components/CommonDataTable';
import { DEFAULT_PAGINATION, GRID_NAMES } from '@constants/common-constants';
import { fetchAllStores, selectStoresGrouped, fetchStoreLocationsByStoreId, selectStoreLocationRaw } from '../../store/storeSlice';
import { converted_quantity_loading, GetConvertedQuantity } from '../../uom/uomSlice';
import { getClientUsers, users as selectUsers } from '../../user/userSlice';
import { createStockCountOneShot, FinalizeStockCounting, getAllSCPaginated } from '../stock_countSlice';
import StockCountItemCard from './StockCountItemCard';
import AddStockCountingItemModal from './AddStockCountingItemModal';

const NewStockCountForm: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();

    const t = useSelector(currentScreenLangData("stock_counting")) as any;
    const c = useSelector(currentScreenLangData("common")) as any;
    const selectedTheme = useSelector(userTheme);

    const stores = useSelector(selectStoresGrouped) || [];
    const usersList = useSelector(selectUsers) || [];
    const storeLocations = useSelector(selectStoreLocationRaw) || [];
    const convertedQuantityLoading = useSelector(converted_quantity_loading);

    const [items, setItems] = useState<any[]>([]);
    const [addModalVisible, setAddModalVisible] = useState(false);
    const debounceTimerRef = useRef<any>(null);

    const storeLocationData = useMemo(() => {
        return storeLocations.find((item: any) => item?.type === "billing" || item?.type === null);
    }, [storeLocations]);

    const storeOptions = useMemo(() => {
        let flat: any[] = [];
        stores.forEach((group: any) => {
            group.items.forEach((item: any) => {
                flat.push({ label: `${group.label} - ${item.store_name}`, value: item.store_id });
            });
        });
        return flat;
    }, [stores]);

    const userOptions = useMemo(() => {
        return usersList.map((user: any) => ({ label: user.user_name, value: user.user_id }));
    }, [usersList]);

    const gridColumns = [
        { field: "image", header: t.image },
        { field: "product_name", header: t.product_name, required: true },
        { field: "vendor", header: t.vendor },
        { field: "purchase_price", header: t.purchase_price },
        { field: "stock_qty", header: t.stock_qty },
        { field: "uom", header: c.uom },
        { field: "physical_qty", header: t.physical_qty, required: true },
        { field: "difference", header: t.difference },
        { field: "remarks", header: t.remarks, required: true },
    ];

    useEffect(() => {
        dispatch(fetchAllStores());
        dispatch(getClientUsers({ pageSize: 100, pageIndex: 1, searchValue: "" }));
    }, [dispatch]);

    const handleItemChange = async (rowData: any, field: string, value: any) => {
        const index = items.findIndex(it => it.store_stock_id === rowData.store_stock_id);
        if (index === -1) return;

        const updatedItems = [...items];
        const item = { ...updatedItems[index], [field]: value };

        if (field === 'uom_id') {
            item.physical_qty = 0;
            item.converted_qty = 0;
            item.difference = 0 - Number(item.stock_qty || 0);
        }

        updatedItems[index] = item;
        setItems(updatedItems);

        if (field === 'physical_qty' || field === 'uom_id') {
            if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
            debounceTimerRef.current = setTimeout(async () => {
                const uomId = field === 'uom_id' ? value : item.uom_id || item.base_uom_id;
                const qty = field === 'physical_qty' ? value : item.physical_qty;

                const res = await dispatch(GetConvertedQuantity({
                    id: uomId,
                    data: { quantity: qty, variant_id: item.variant_id }
                }));

                if (GetConvertedQuantity.fulfilled.match(res)) {
                    const convQty = res.payload?.data?.quantity || 0;
                    setItems(prev => {
                        const next = [...prev];
                        const idx = next.findIndex(it => it.store_stock_id === rowData.store_stock_id);
                        if (idx !== -1) {
                            next[idx] = {
                                ...next[idx],
                                converted_qty: convQty,
                                difference: convQty - Number(next[idx].stock_qty || 0)
                            };
                        }
                        return next;
                    });
                }
            }, 100);
        }
    };

    const handleDeleteItem = (storeStockId: string) => {
        setItems(prev => prev.filter(it => it.store_stock_id !== storeStockId));
    };
    const handleNewItems = (newItems: any[]) => {
        const existingIds = new Set(items.map(it => it.store_stock_id));
        const filtered = newItems.filter(it => {
            if (existingIds.has(it.store_stock_id)) {
                Toast.show({ type: 'info', text1: `${it.product_variant_name} already exists` });
                return false;
            }
            return true;
        });
        if (filtered.length > 0) {
            setItems(prev => [...prev, ...filtered]);
        }
    }
    const addStockCountSchema = Yup.object().shape({
        store_id: Yup.string().nullable().required(" is required"),
        remarks: Yup.string()
            .min(5, ' must be at least 5 characters')
            .max(255, ' must be at most 255 characters')
            .required(' is required'),
    });

    const handleSave = async (values: any, verify: boolean) => {
        if (items.length === 0) {
            Toast.show({ type: 'error', text1: 'Please add at least one product' });
            return;
        }

        const itemsWithNegativeDiff = items.filter(item => {
            const difference = (item.converted_qty || 0) - (item.stock_qty || 0);
            return difference < 0 && (!item.item_remarks || item.item_remarks.trim() === "");
        });

        if (itemsWithNegativeDiff.length > 0) {
            Toast.show({ type: 'error', text1: "Remarks required for negative difference items" });
            return;
        }

        dispatch(setGlobalLoading(true));
        try {
            const payload = {
                header: {
                    store_id: values.store_id,
                    assign_to: values.assign_for_approve,
                    remarks: values.remarks,
                    stock_count_date: moment().format('YYYY-MM-DD HH:mm:ss'),
                },
                items: items.map(it => ({
                    variant_id: it.variant_id,
                    store_stock_id: it.store_stock_id,
                    vendor_id: it.vendor_id || 0,
                    uom_id: it.uom_id || it.base_uom_id,
                    purchase_price: parseFloat(it.purchase_price || 0).toFixed(4),
                    stock_qty: parseFloat(it.stock_qty || 0).toFixed(4),
                    physical_qty: parseFloat(it.physical_qty || 0).toFixed(4),
                    converted_qty: parseFloat(it.converted_qty || 0).toFixed(4),
                    remarks: it.item_remarks || "",
                    difference: (parseFloat(it.converted_qty || 0) - parseFloat(it.stock_qty || 0)).toFixed(4)
                }))
            };

            const res: any = await dispatch(createStockCountOneShot({ data: payload }));
            if (createStockCountOneShot.fulfilled.match(res)) {
                const stockCountId = res.payload?.data?.stock_count_id;
                if (verify && stockCountId) {
                    const vRes: any = await dispatch(FinalizeStockCounting(stockCountId));
                    if (FinalizeStockCounting.fulfilled.match(vRes)) {
                        Toast.show({ type: 'success', text1: 'Stock Count Saved & Verified Successfully' });
                    } else {
                        Toast.show({ type: 'warning', text1: 'Saved as Draft, but Verification Failed', text2: String(vRes.payload || '') });
                    }
                } else {
                    Toast.show({ type: 'success', text1: 'Saved as Draft Successfully' });
                }
                router.back();
                dispatch(getAllSCPaginated(DEFAULT_PAGINATION));
            } else {
                const errorMessage = typeof (res?.payload) == "object"
                    ? res.payload?.message
                    : res.payload || "Error in submission";
                Toast.show({ type: 'error', text1: errorMessage });
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

    const formik = useFormik({
        initialValues: {
            store_id: null as string | null,
            assign_for_approve: null as string | null,
            remarks: "",
            sc_start_date: moment().format('DD/MM/YYYY hh:mm A'),
        },
        validationSchema: addStockCountSchema,
        onSubmit: (values) => handleSave(values, true)
    });

    const { values, errors, touched, handleChange, handleBlur, setFieldValue, handleSubmit, isSubmitting } = formik;

    const handleCustomSubmit = async (verify: boolean) => {
        const errors = await formik.validateForm();
        formik.setTouched({
            store_id: true,
            remarks: true,
        });
        if (Object.keys(errors).length === 0) {
            handleSave(formik.values, verify);
        } else {
            Toast.show({ type: 'error', text1: 'Please fix the errors in the form' });
        }
    };

    return (
        <PageContainer
            title={t.new_stock_counting}
            rightAction={
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                    <TouchableOpacity
                        onPress={() => handleCustomSubmit(false)}
                        disabled={!values.store_id || items.length === 0 || isSubmitting}
                        style={[localStyles.button, { backgroundColor: selectedTheme.primary, opacity: (!values.store_id || items.length === 0 || isSubmitting) ? 0.6 : 1 }]}
                    >
                        <Text style={localStyles.buttonText}>{t.save_draft || 'Save as Draft'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => handleCustomSubmit(true)}
                        disabled={!values.store_id || items.length === 0 || isSubmitting}
                        style={[localStyles.button, { backgroundColor: selectedTheme.primary, opacity: (!values.store_id || items.length === 0 || isSubmitting) ? 0.6 : 1 }]}
                    >
                        <Text style={localStyles.buttonText}>{t.save_verify || 'Save & Verify'}</Text>
                    </TouchableOpacity>
                </View>
            }
        >
            <CommonDataTable
                gridName={GRID_NAMES.ADD_STOCK_COUNTING}
                data={items}
                totalRecords={items.length}
                loading={false}
                gridColumns={gridColumns}
                renderCard={(item, index, config) => (
                    <StockCountItemCard
                        item={item}
                        mode="edit"
                        onItemChange={(field, val) => handleItemChange(item, field, val)}
                        onDelete={() => handleDeleteItem(item.store_stock_id)}
                        config={config}
                    />
                )}
                onNewPress={() => setAddModalVisible(true)}
                newButtonLabel={t.add_items}
                showNewButton={!!values.store_id}
                ListHeaderComponent={
                    <View style={styles.formContent}>
                        <Surface style={[styles.card, { padding: 12, gap: 10 }]} elevation={1}>
                            <CustomDropdown
                                label={t.store || "Store"}
                                options={storeOptions}
                                value={values.store_id}
                                onSelect={(val) => {
                                    setFieldValue("store_id", val);
                                    setItems([]);
                                    if (val) dispatch(fetchStoreLocationsByStoreId({ id: val }));
                                }}
                                placeholder={t.select_store || "Select Store"}
                                showClear
                                dense={true}
                                containerStyle={{ marginVertical: 0, width: '100%' }}
                                style={{ height: 38, width: '100%' }}
                                error={touched.store_id && errors.store_id ? String(errors.store_id) : undefined}
                                searchable
                            />

                            {storeLocationData && values.store_id && (
                                <Surface style={styles.addressCard} elevation={0}>
                                    <Text style={{ fontWeight: '700', marginBottom: 4 }}>{storeLocationData.store_name}</Text>
                                    <Text variant="caption" style={{ color: '#64748B' }}>
                                        {`${storeLocationData.line1}${storeLocationData.line2 ? ', ' + storeLocationData.line2 : ''}, ${storeLocationData.city} - ${storeLocationData.zipcode}, ${storeLocationData.state}`}
                                    </Text>
                                </Surface>
                            )}

                            <CustomDropdown
                                label={t.assign_for_approve || "Assign For Approve"}
                                options={userOptions}
                                value={values.assign_for_approve}
                                onSelect={(val) => setFieldValue("assign_for_approve", val)}
                                placeholder={t.select_user || "Select User"}
                                showClear
                                dense={true}
                                containerStyle={{ marginVertical: 0, width: '100%' }}
                                style={{ height: 38, width: '100%' }}
                                searchable
                            />

                            <TextInput
                                label={t.sc_start_date || "Stock Count Start Date"}
                                mode="outlined"
                                dense={true}
                                value={values.sc_start_date}
                                disabled={true}
                                style={localStyles.disabledInput}
                                outlineColor="#E2E8F0"
                                outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                            />

                            <View>
                                <TextInput
                                    label={t.remarks || "Remarks"}
                                    mode="outlined"
                                    dense={true}
                                    value={values.remarks}
                                    onChangeText={handleChange('remarks')}
                                    onBlur={handleBlur('remarks')}
                                    placeholder={t.enter_remarks || "Enter remarks..."}
                                    style={localStyles.input}
                                    outlineColor="#E2E8F0"
                                    outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                    error={touched.remarks && !!errors.remarks}
                                />
                                {touched.remarks && errors.remarks && (
                                    <Text style={{ color: theme.colors.error, fontSize: 11, marginTop: 4 }}>{errors.remarks}</Text>
                                )}
                            </View>
                        </Surface>

                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>{t.products}</Text>
                        </View>
                    </View>
                }
                ListFooterComponent={<View style={{ height: 300 }} />}
            />

            <AddStockCountingItemModal
                visible={addModalVisible}
                onClose={() => setAddModalVisible(false)}
                onSubmit={(newItems) => { handleNewItems(newItems) }}
                store_id={values.store_id}
            />
        </PageContainer>
    );
};

const localStyles = StyleSheet.create({
    button: {
        paddingHorizontal: 12,
        paddingVertical: 9,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: 25,
    },
    buttonText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 13,
    },
    input: {
        backgroundColor: '#fff',
        height: 38,
        width: '100%',
    },
    disabledInput: {
        backgroundColor: '#f1f5f9',
        color: '#64748b',
        height: 38,
        width: '100%',
    },
});

export default NewStockCountForm;
