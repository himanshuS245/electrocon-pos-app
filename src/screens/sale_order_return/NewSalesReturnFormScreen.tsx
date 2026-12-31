import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import moment from 'moment';
import { TextInput, Surface, Divider } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppDispatch, currentScreenLangData, GetConvertedQuantity, setGlobalLoading, userTheme } from '@store';
import CustomDropdown from '@components/CustomDropdown';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import { Utils } from '@services';
import { pastOrTodayDateValidation } from '@/src/constants/validations';
import { fetchAllStores, selectStoresRaw } from '../store/storeSlice';
import { fetchCustomers, selectCustomers } from '../customer/customerSlice';
import { fetchAllSalesOrders, createSOReturnAction, fetchSalesStatus, selectSalesStatus } from '../salesOrder/salesOrderSlice';
import { fetchDamageReasons, get_damage_reason } from '../purchaseOrder/purchaseOrderSlice';
import useSOReturnCalculation from './useSOReturnCalculation';
import { useImageUpload } from '@/src/hooks/useImageUpload';
import CustomImageUpload from '@/src/components/CustomImageUpload';
import Toast from 'react-native-toast-message';
import { ROUTES } from '@/src/constants/route-constants';
import PageContainer from '@/src/components/PageContainer';
import AddSOReturnItemModal from './components/AddSOReturnItemModal';
import { AppText as Text } from '@components/AppText';
import CommonDataTable from '@/src/components/CommonDataTable';
import SOReturnItemCard from './components/SOReturnItemCard';
import { theme } from '@theme';
import { inventoryStyles } from '@styles/inventory-styles';
import { GRID_NAMES } from '@/src/constants/common-constants';
import { CommonStyles } from '@/src/styles/common-styles';
import { router, useLocalSearchParams } from 'expo-router';
import PermissionGuard from '@components/PermissionGuard';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import VipDiscountInfo from '@components/VipDiscountInfo';
import AppSwitch from '@components/AppSwitch';
import { formatSignedRoundOff } from '@/src/helpers/decimalHelper';
import ReturnSerialCodeModal from '@/src/components/ReturnSerialCodeModal';

const NewSalesReturnFormScreen = () => {
    const dispatch = useDispatch<AppDispatch>();
    const route = useLocalSearchParams();
    const { so_id: paramSoId, store_id: paramStoreId, customer_id: paramCustomerId } = route || {};

    const t = useSelector(currentScreenLangData('sale_return'));
    const c = useSelector(currentScreenLangData('common'));
    const l = useSelector(currentScreenLangData('layout'));
    const selectedTheme = useSelector(userTheme);

    const stores = useSelector(selectStoresRaw);
    const reasons = useSelector(get_damage_reason);
    const customers = useSelector(selectCustomers);
    const salesStatuses = useSelector(selectSalesStatus);

    const { localImages, pickImages, removeLocalImage, handleUpload, isUploading } = useImageUpload('so_return');

    const [saleOrders, setSaleOrders] = useState<any[]>([]);
    const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
    const [selectedStore, setSelectedStore] = useState<any>(null);
    const [modalVisible, setModalVisible] = useState(false);
    const [serialModal, setSerialModal] = useState<{ visible: boolean; rowIndex: number | null }>({ visible: false, rowIndex: null });
    const [soStatusIds, setSOStatusIds] = useState<number[]>([]);
    const [submitLoading, setSubmitLoading] = useState(false);

    const isSameState = useMemo(() => {
        if (!selectedCustomer || !selectedStore || !selectedCustomer.state || !selectedStore.state) {
            return true; // Fallback to intra-state as per web logic
        }
        return selectedCustomer.state === selectedStore.state;
    }, [selectedCustomer, selectedStore]);

    const {
        items,
        setItems,
        soReturnSummary,
        handleItemChange,
        handleSOItemsFromPopup,
        deleteLocalItem,
        validationState,
        onRoundOffChange,
        prepareItemPayload,
        prepareSummaryPayload,
    } = useSOReturnCalculation(isSameState);

    const soReturnFormik = useFormik({
        initialValues: {
            so_return_date: moment().format('YYYY-MM-DD'),
            customer_id: null as string | null,
            customer_name: null as string | null,
            store_id: null as string | null,
            so_id: null as string | null,
            remarks: "",
        },
        validationSchema: Yup.object({
            so_return_date: pastOrTodayDateValidation,
            customer_id: Yup.string().required("is required"),
            store_id: Yup.string().required("is required"),
            so_id: Yup.string().required("is required"),
        }),
        onSubmit: async (values) => {
            if (validationState.allItemsHaveZeroReceivedQty) {
                Toast.show({ type: 'info', text1: 'Warning', text2: 'Please enter return quantities.' });
                return;
            }

            if (validationState.missingReasons) {
                Toast.show({ type: 'error', text1: 'Validation Error', text2: 'Return reason required for all items with quantity.' });
                return;
            }

            if (validationState.approveValidation) {
                Toast.show({ type: 'error', text1: 'Validation Error', text2: 'Please fix errors in items before submitting.' });
                return;
            }

            const returnItems = items.filter(item => Number(item.quantity || 0) > 0);

            try {
                setSubmitLoading(true);
                dispatch(setGlobalLoading(true));
                const itemsPayload = prepareItemPayload(returnItems);
                const totalQty = returnItems.reduce((sum, item) => sum + Number(item.converted_qty || item.quantity || 0), 0);

                const payload = {
                    so_return: {
                        so_return_date: values.so_return_date,
                        customer_id: values.customer_id,
                        store_id: values.store_id,
                        so_id: values.so_id,
                        remarks: values.remarks || ""
                    },
                    items: itemsPayload,
                    summary: {
                        ...prepareSummaryPayload(soReturnSummary),
                        total_qty: totalQty,
                    }
                };

                const res = await dispatch(createSOReturnAction(payload));

                if (createSOReturnAction.fulfilled.match(res)) {
                    const so_return_id = res.payload?.data?.so_return_id || res.payload?.so_return_id;
                    if (so_return_id) {
                        await handleUpload(so_return_id);
                    }
                    Toast.show({ type: 'success', text1: 'Success', text2: 'SO Return created successfully' });
                    router.push({ pathname: ROUTES.MAIN.SORETURNDETAILS as any, params: { id: so_return_id, mode: 'edit' } });
                } else {
                    throw new Error((res.payload as any)?.message || 'Failed to create SO Return');
                }
            } catch (error: any) {
                console.error('SO Return submission error:', error);
                Toast.show({
                    type: 'error',
                    text1: 'Submission Failed',
                    text2: error.message || 'An unexpected error occurred. Please try again.'
                });
            } finally {
                setSubmitLoading(false);
                dispatch(setGlobalLoading(false));
            }
        }
    });

    // Initial Data Fetch
    useEffect(() => {
        dispatch(fetchAllStores());
        dispatch(fetchCustomers());
        dispatch(fetchDamageReasons(0));
        dispatch(fetchSalesStatus());
    }, [dispatch]);

    // Resolve Status IDs dynamically
    useEffect(() => {
        if (salesStatuses && salesStatuses.length > 0) {
            const statusIds = salesStatuses
                .filter((s: any) => s.so_status_name === 'Completed' || s.so_status_name === 'Partial Complete')
                .map((s: any) => s.so_status_id);
            setSOStatusIds(statusIds);
        }
    }, [salesStatuses]);

    const storeOptions = useMemo(() =>
        stores.map(s => ({ label: s.store_name, value: s.store_id, state: s.state })),
        [stores]);

    const customerOptions = useMemo(() =>
        customers.map((cust: any) => ({ label: `${cust.customer_name} (${cust.phone_no})`, value: cust.customer_id, state: cust.billing_address?.state })),
        [customers]);

    const soOptions = useMemo(() =>
        saleOrders.map((so: any) => ({ label: so.so_number, value: so.so_id })),
        [saleOrders]);


    const gridColumns = useMemo(() => {
        const baseColumns = [
            { field: 'product_image', header: t.product_image, required: true },
            { field: 'invoice_number', header: t.invoice_number },
            { field: 'product_name', header: t.product_name, required: true },
            { field: 'uom_code', header: t.uom },
            { field: 'invoiced_qty', header: t.invoiced_qty },
            { field: 'already_returned_qty', header: t.already_returned_qty },
            { field: 'return_qty', header: t.return_qty },
            { field: 'reason', header: t.reason },
            { field: 'price', header: t.price },
            { field: 'nlc', header: t.nlc },
            { field: 'sub_total', header: t.sub_total },
            { field: 'discount_type', header: t.discount_type },
            { field: 'total_discount', header: t.total_discount },
            { field: 'vip_discount_amt', header: t.vip_discount || 'VIP Discount' },
            { field: 'taxable_amt', header: t.taxable_amt },
            { field: 'item_total', header: t.item_total },
        ];

        if (isSameState) {
            baseColumns.splice(15, 0,
                { field: 'sgst', header: t.sgst },
                { field: 'cgst', header: t.cgst }
            );
        } else {
            baseColumns.splice(15, 0, { field: 'igst', header: t.igst });
        }

        return baseColumns;
    }, [t, isSameState]);

    const fetchSOs = useCallback(async (customerId: number, storeId: number, statusIds: number[]) => {
        if (statusIds.length === 0) return;
        try {
            const res = await dispatch(fetchAllSalesOrders({
                customer_id: customerId,
                store_id: storeId,
                status_ids: statusIds.join(',')
            }));
            if (res.meta.requestStatus === 'fulfilled') {
                setSaleOrders(res.payload?.data || []);
            }
        } catch (error) {
            console.error('Fetch SO error:', error);
        }
    }, [dispatch]);

    // Pre-population logic from route params
    useEffect(() => {
        if (paramCustomerId && customerOptions.length > 0) {
            const custId = Number(paramCustomerId);
            const cust = customerOptions.find(c => c.value === custId);
            if (cust) {
                soReturnFormik.setFieldValue('customer_id', custId);
                setSelectedCustomer(cust);
            }
        }
    }, [paramCustomerId, customerOptions]);

    useEffect(() => {
        if (paramStoreId && storeOptions.length > 0) {
            const strId = Number(paramStoreId);
            const store = storeOptions.find(s => s.value === strId);
            if (store) {
                soReturnFormik.setFieldValue('store_id', strId);
                setSelectedStore(store);
            }
        }
    }, [paramStoreId, storeOptions]);

    useEffect(() => {
        if (paramSoId && saleOrders.length > 0) {
            const sid = Number(paramSoId);
            const exists = saleOrders.find(so => so.so_id === sid);
            if (exists) {
                soReturnFormik.setFieldValue('so_id', sid);
            }
        }
    }, [paramSoId, saleOrders]);

    // Dependent SO fetch
    useEffect(() => {
        const { customer_id, store_id } = soReturnFormik.values;
        if (customer_id && store_id && soStatusIds.length > 0) {
            fetchSOs(customer_id, store_id, soStatusIds);
        }
    }, [soReturnFormik.values.customer_id, soReturnFormik.values.store_id, soStatusIds, fetchSOs]);

    const handleAddItems = (newItems: any[]) => {
        handleSOItemsFromPopup(newItems);
    };

    const onItemChange = useCallback((item: any, field: string, value: any) => {
        const index = items.findIndex(i => i.dc_item_id === item.dc_item_id && i.variant_id === item.variant_id);
        handleItemChange(index, item, field, value);
    }, [items, handleItemChange]);

    const onDelete = useCallback((item: any) => {
        const index = items.findIndex(i => i.dc_item_id === item.dc_item_id && i.variant_id === item.variant_id);
        deleteLocalItem(item, index);
    }, [items, deleteLocalItem]);

    const renderHeader = () => (
        <View style={{ padding: 12 }}>
            <Surface style={styles.headerCard} elevation={1}>
                <View style={styles.inputContainer}>
                    <SimpliDateTimePicker
                        label={t.return_date || 'Return Date'}
                        required
                        placeholder={t.select_return_date || 'Select Return Date'}
                        value={soReturnFormik.values.so_return_date}
                        onChange={(val) => soReturnFormik.setFieldValue('so_return_date', val)}
                        maximumDate={new Date()}
                        dense={true}
                        containerStyle={{ marginBottom: 0, width: '100%' }}
                        outlineStyle={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
                        error={soReturnFormik.touched.so_return_date && soReturnFormik.errors.so_return_date ? String(soReturnFormik.errors.so_return_date) : undefined}
                    />

                    <CustomDropdown
                        label={t.customer || 'Customer'}
                        options={customerOptions}
                        value={soReturnFormik.values.customer_id}
                        onSelect={(val) => {
                            soReturnFormik.setFieldValue('customer_id', val);
                            const cust = customerOptions.find(c => c.value === val);
                            setSelectedCustomer(cust);
                            soReturnFormik.setFieldValue('so_id', null);
                            setItems([]);
                        }}
                        placeholder={t.select_customer}
                        error={(soReturnFormik.touched.customer_id && soReturnFormik.errors.customer_id) ? String(soReturnFormik.errors.customer_id) : ""}
                        searchable
                        showClear
                        dense={true}
                        style={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0', width: '100%' }}
                        containerStyle={{ marginVertical: 0 }}
                    />

                    <CustomDropdown
                        label={t.store || 'Store'}
                        options={storeOptions}
                        value={soReturnFormik.values.store_id}
                        onSelect={(val) => {
                            soReturnFormik.setFieldValue('store_id', val);
                            const store = storeOptions.find(s => s.value === val);
                            setSelectedStore(store);
                            soReturnFormik.setFieldValue('so_id', '');
                            setItems([]);
                        }}
                        placeholder={t.select_store}
                        error={(soReturnFormik.touched.store_id && soReturnFormik.errors.store_id) ? String(soReturnFormik.errors.store_id) : ""}
                        searchable
                        showClear
                        dense={true}
                        style={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0', width: '100%' }}
                        containerStyle={{ marginVertical: 0 }}
                    />

                    <CustomDropdown
                        label={t.sale_order || 'Sale Order'}
                        options={soOptions}
                        value={soReturnFormik.values.so_id}
                        disabled={!soReturnFormik.values.customer_id || !soReturnFormik.values.store_id}
                        onSelect={(val) => {
                            soReturnFormik.setFieldValue('so_id', val);
                            setItems([]);
                        }}
                        placeholder={t.select_so}
                        error={(soReturnFormik.touched.so_id && soReturnFormik.errors.so_id) ? String(soReturnFormik.errors.so_id) : ""}
                        searchable
                        showClear
                        dense={true}
                        style={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0', width: '100%' }}
                        containerStyle={{ marginVertical: 0 }}
                    />

                    <TextInput
                        label={t.remarks || 'Remarks'}
                        value={soReturnFormik.values.remarks}
                        onChangeText={(val) => soReturnFormik.setFieldValue('remarks', val)}
                        placeholder={t.remarks}
                        mode="outlined"
                        dense
                        style={styles.remarksInput}
                        outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                    />
                </View>
            </Surface>
        </View>
    );

    const renderFooter = () => {
        const isBeforeTaxVip = soReturnSummary?.very_special_discount_on === 'before_tax';
        return (
            <View style={{ padding: 12, paddingBottom: 40 }}>
                {(items.length > 0 || soReturnSummary?.netTotal > 0 || soReturnSummary?.finalNetTotal > 0) && (
                    <Surface style={styles.summaryCard} elevation={2}>
                        <Text style={styles.summaryTitle}>{t.so_summary || 'Sales Order Return Summary'}</Text>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>{t.sub_total || 'Sub Total'}</Text>
                            <Text style={styles.summaryValue}>{Utils.RupeesDisplay(soReturnSummary?.total || 0)}</Text>
                        </View>
                        {Number(soReturnSummary?.total_discount_amt || 0) > 0 && (
                            <View style={styles.summaryRow}>
                                <Text style={[styles.summaryLabel, { color: '#10B981' }]}>{t.discount || 'Discount'}</Text>
                                <Text style={[styles.summaryValue, { color: '#10B981' }]}>-{Utils.RupeesDisplay(soReturnSummary?.total_discount_amt || 0)}</Text>
                            </View>
                        )}
                        {isBeforeTaxVip && Number(soReturnSummary?.vip || 0) > 0 && (
                            <View style={styles.summaryRow}>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <Text style={[styles.summaryLabel, { color: theme.colors.error }]}>
                                        {t.vip_discount || 'VIP Discount'} ({t.before_tax || 'Before Tax'})
                                    </Text>
                                    <VipDiscountInfo />
                                </View>
                                <Text style={[styles.summaryValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(soReturnSummary?.vip || 0)}</Text>
                            </View>
                        )}
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>{t.taxable_amt || 'Taxable Amount'}</Text>
                            <Text style={styles.summaryValue}>{Utils.RupeesDisplay(soReturnSummary?.total_taxable_amt || 0)}</Text>
                        </View>
                        {isSameState ? (
                            <>
                                <View style={styles.summaryRow}>
                                    <Text style={styles.summaryLabel}>{t.cgst || 'CGST'}</Text>
                                    <Text style={styles.summaryValue}>+{Utils.RupeesDisplay(soReturnSummary?.cgst || 0)}</Text>
                                </View>
                                <View style={styles.summaryRow}>
                                    <Text style={styles.summaryLabel}>{t.sgst || 'SGST'}</Text>
                                    <Text style={styles.summaryValue}>+{Utils.RupeesDisplay(soReturnSummary?.sgst || 0)}</Text>
                                </View>
                            </>
                        ) : (
                            <View style={styles.summaryRow}>
                                <Text style={styles.summaryLabel}>{t.igst || 'IGST'}</Text>
                                <Text style={styles.summaryValue}>+{Utils.RupeesDisplay(soReturnSummary?.igst || 0)}</Text>
                            </View>
                        )}
                        <View style={styles.summaryRow}>
                            <Text style={[styles.summaryLabel, { fontWeight: '600' }]}>{t.total || t.grand_total || 'Total'}</Text>
                            <Text style={[styles.summaryValue, { fontWeight: '600' }]}>{Utils.RupeesDisplay(soReturnSummary?.netTotal || 0)}</Text>
                        </View>
                        {!isBeforeTaxVip && Number(soReturnSummary?.vip || 0) > 0 && (
                            <View style={styles.summaryRow}>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <Text style={[styles.summaryLabel, { color: theme.colors.error }]}>
                                        {t.vip_discount || 'VIP Discount'} ({t.after_tax || 'After Tax'})
                                    </Text>
                                    <VipDiscountInfo />
                                </View>
                                <Text style={[styles.summaryValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(soReturnSummary?.vip || 0)}</Text>
                            </View>
                        )}
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>{t.total_charge || 'Total Charge'}</Text>
                            <Text style={styles.summaryValue}>{Utils.RupeesDisplay(soReturnSummary?.totalCharge || 0)}</Text>
                        </View>
                        <View style={[styles.summaryRow, { alignItems: 'center', marginVertical: 2 }]}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <AppSwitch
                                    value={soReturnSummary?.is_round_off !== undefined ? Boolean(soReturnSummary.is_round_off) : true}
                                    onValueChange={(val) => onRoundOffChange(val)}
                                />
                                <Text style={styles.summaryLabel}>{t.round_off || 'Round Off'}</Text>
                            </View>
                            <Text style={styles.summaryValue}>
                                {formatSignedRoundOff(soReturnSummary?.round_off, Utils.RupeesDisplay)}
                            </Text>
                        </View>
                        <Divider style={{ marginVertical: 8 }} />
                        <View style={styles.summaryRow}>
                            <Text style={styles.netTotalLabel}>{t.net_payable || 'Net Payable'}</Text>
                            <Text style={styles.netTotalValue}>{Utils.RupeesDisplay(soReturnSummary?.finalNetTotal !== undefined ? soReturnSummary.finalNetTotal : (soReturnSummary?.netTotal || 0))}</Text>
                        </View>
                    </Surface>
                )}

                <Surface style={[CommonStyles.formCard, { marginTop: 16 }]} elevation={1}>
                    <CustomImageUpload
                        title={c.attachments || 'Attachments'}
                        backendImages={[]}
                        localImages={localImages}
                        onPickImages={pickImages}
                        onRemoveLocal={removeLocalImage}
                        onBackendDeleteSuccess={() => { }}
                    />
                </Surface>
            </View>
        );
    };

    return (
        <PermissionGuard resource={permissionModule.SALES_RETURN} action={permissionActions.ADD}>
            <PageContainer
                title={l.new_sales_order_return || 'New Sales Return'}
                rightAction={
                    <TouchableOpacity
                        onPress={() => soReturnFormik.handleSubmit()}
                        disabled={submitLoading || items.length === 0}
                        style={[styles.submitBtn, { backgroundColor: selectedTheme.primary }, { opacity: (submitLoading || items.length === 0) ? 0.5 : 1 }]}
                    >
                        {submitLoading || isUploading ? (
                            <ActivityIndicator size="small" color="#fff" />
                        ) : (
                            <Text style={styles.submitBtnText}>{c.submit || 'Submit'}</Text>
                        )}
                    </TouchableOpacity>
                }
            >
                <View style={{ flex: 1 }}>
                    <CommonDataTable
                        gridName={GRID_NAMES.SO_RETURN_ITEM_DETAILS_EDIT}
                        data={items}
                        gridColumns={gridColumns}
                        totalRecords={items.length}
                        keyExtractor={(item: any) => `${item.dc_item_id}_${item.variant_id}`}
                        renderCard={(item: any, index: number) => (
                            <SOReturnItemCard
                                item={item}
                                mode="edit"
                                onItemChange={onItemChange}
                                onDelete={onDelete}
                                reasons={reasons}
                                isSameState={isSameState}
                                errors={soReturnFormik.errors}
                                serialCount={Array.isArray(item.serial_codes) ? item.serial_codes.length : 0}
                                canEditSerial={true}
                                onOpenSerialModal={() => setSerialModal({ visible: true, rowIndex: index })}
                            />
                        )}
                        showNewButton={!!soReturnFormik.values.so_id}
                        onNewPress={() => setModalVisible(true)}
                        newButtonLabel={c.add_item || 'Add Item'}
                        ListHeaderComponent={renderHeader()}
                        ListFooterComponent={renderFooter()}
                    />

                    <AddSOReturnItemModal
                        visible={modalVisible}
                        onClose={() => setModalVisible(false)}
                        onSubmit={handleAddItems}
                        store_id={soReturnFormik.values.store_id}
                        customer_id={soReturnFormik.values.customer_id}
                        so_id={soReturnFormik.values.so_id}
                        title={t.add_item || 'Add Item'}
                    />

                    {(() => {
                        const activeRow = serialModal.rowIndex !== null ? items[serialModal.rowIndex] : null;
                        return (
                            <ReturnSerialCodeModal
                                visible={serialModal.visible && Boolean(activeRow)}
                                onHide={() => setSerialModal({ visible: false, rowIndex: null })}
                                type="so_return"
                                productName={activeRow?.product_variant_name || ''}
                                qty={Number(activeRow?.quantity || 0)}
                                dcItemId={activeRow?.dc_item_id || null}
                                initialCodes={activeRow?.serial_codes || []}
                                initialRemovedCodes={activeRow?.removed_serial_codes || []}
                                apiMode={false}
                                canEdit={true}
                                onSaveLocal={({ codes, removedCodes }) => {
                                    if (serialModal.rowIndex === null) return;
                                    setItems((prev) =>
                                        prev.map((it, i) =>
                                            i === serialModal.rowIndex
                                                ? { ...it, serial_codes: codes, removed_serial_codes: removedCodes }
                                                : it
                                        )
                                    );
                                }}
                            />
                        );
                    })()}
                </View>
            </PageContainer>
        </PermissionGuard>
    );
};

const styles = StyleSheet.create({
    headerCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
    },
    inputContainer: {
        gap: 8,
    },
    remarksInput: {
        height: 38,
        backgroundColor: '#fff',
        fontSize: 14,
        width: '100%',
    },
    summaryCard: {
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#E2E8F0',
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
        marginBottom: 4,
    },
    summaryLabel: {
        color: '#64748B',
        fontSize: 14,
    },
    summaryValue: {
        fontWeight: '600',
        color: '#1E293B',
    },
    netTotalLabel: {
        fontSize: 16,
        fontWeight: '900',
        color: '#1E293B',
    },
    netTotalValue: {
        fontSize: 18,
        fontWeight: '900',
        color: theme.colors.primary,
    },
    submitBtn: {
        backgroundColor: theme.colors.primary,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    submitBtnText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },
});

export default NewSalesReturnFormScreen;
