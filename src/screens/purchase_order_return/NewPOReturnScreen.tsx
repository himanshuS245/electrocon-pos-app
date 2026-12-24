import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import moment from 'moment';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { TextInput, Surface, Divider } from 'react-native-paper';

import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CustomDropdown from '@components/CustomDropdown';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import { AppDispatch, RootState, currentScreenLangData, setGlobalLoading } from '@store';
import { theme } from '@theme';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { Utils } from '@services';
import {
    createPOReturnAction,
    fetchPurchaseStatus,
    get_damage_reason,
    fetchDamageReasons,
    fetchAllPurchaseOrders,
} from '../purchaseOrder/purchaseOrderSlice';
import { vendors_list, getAllVendors } from '../vendor/vendorSlice';
import { selectStoresGrouped, fetchAllStores } from '../store/storeSlice';
import { user_company, getDefaultCompany } from '../user/userSlice';
import { GetConvertedQuantity } from '../uom/uomSlice';
import POReturnItemCard from './components/POReturnItemCard';
import AddPOReturnModal from './components/AddPOReturnModal';
import { usePOReturnCalculation } from '@/src/hooks/usePOReturnCalculation';
import CommonDataTable from '@/src/components/CommonDataTable';
import useImageUpload from '@/src/hooks/useImageUpload';
import CustomImageUpload from '@/src/components/CustomImageUpload';
import { GRID_NAMES } from '@/src/constants/common-constants';
import { userTheme } from '@store';
import { CommonStyles } from '@/src/styles/common-styles';
import PermissionGuard from '@/src/components/PermissionGuard';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
import { pastOrTodayDateValidation } from '@/src/constants/validations';
import ROUTES from '@/src/constants/route-constants';
import ReturnSerialCodeModal from '@/src/components/ReturnSerialCodeModal';

const NewPOReturnScreen: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const params = useLocalSearchParams();
    const t = useSelector(currentScreenLangData('purchase_return'));
    const c = useSelector(currentScreenLangData('common'));

    const vendors = useSelector(vendors_list) || [];
    const stores = useSelector(selectStoresGrouped) || [];
    const damageReasons = useSelector(get_damage_reason) || [];
    const companiesData = useSelector(user_company) || [];

    const findStore = (storeId: string | number | null) => {
        if (!storeId) return null;
        for (const company of stores) {
            const store = company.items?.find((item: any) => item.store_id === storeId);
            if (store) return store;
        }
        return null;
    };

    // For Add Mode
    const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
    const [poStatusIds, setPoStatusIds] = useState<number[]>([]);
    const [items, setItems] = useState<any[]>([]);
    const [showItemModal, setShowItemModal] = useState(false);
    const [serialModal, setSerialModal] = useState<{ visible: boolean; rowIndex: number | null }>({ visible: false, rowIndex: null });
    const { localImages, pickImages, removeLocalImage, handleUpload } = useImageUpload('po_return');
    const { calculateSummary, prepareItemPayload, prepareSummaryPayload } = usePOReturnCalculation();
    const [summary, setSummary] = useState<any>({
        total: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        total_discount_amt: 0,
        total_taxable_amt: 0,
        netTotal: 0,
    });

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
            po_return_date: moment().format('YYYY-MM-DD'),
            vendor_id: params.vendor_id ? (params.vendor_id as string) : (null as string | null),
            store_id: params.store_id ? (params.store_id as string) : (null as string | null),
            po_id: params.po_id ? (params.po_id as string) : (null as string | null),
            remarks: '',
        },
        validationSchema: Yup.object({
            po_return_date: pastOrTodayDateValidation,
            vendor_id: Yup.mixed().required(c.required),
            store_id: Yup.mixed().required(c.required),
            po_id: Yup.mixed().required(c.required),
        }),
        onSubmit: async (values) => {
            const returnItems = items.filter(it => Number(it.quantity || 0) > 0);
            if (returnItems.length === 0) {
                Toast.show({ type: 'error', text1: 'Please add return quantity for at least one item' });
                return;
            }

            const missingReason = returnItems.find(it => !it.reason_id);
            if (missingReason) {
                Toast.show({ type: 'error', text1: `Please select a reason for ${missingReason.product_variant_name}` });
                return;
            }

            dispatch(setGlobalLoading(true));
            const payload = {
                po_return: {
                    po_return_date: values.po_return_date,
                    vendor_id: values.vendor_id,
                    store_id: values.store_id,
                    po_id: values.po_id,
                    remarks: values.remarks,
                },
                items: prepareItemPayload(returnItems),
                summary: prepareSummaryPayload(summary)
            };

            const res = await dispatch(createPOReturnAction(payload))

            if (createPOReturnAction.fulfilled.match(res)) {
                const poReturnId = res.payload?.data?.po_return_id;
                if (poReturnId) {
                    await handleUpload(poReturnId);
                }
                dispatch(setGlobalLoading(false));
                Toast.show({ type: 'success', text1: `PO Return Created Successfully` });
                if (router.canGoBack()) {
                    router.back();
                } else {
                    router.replace(ROUTES.MAIN.PURCHASE_RETURN as any);
                }
            } else {
                dispatch(setGlobalLoading(false));
                Toast.show({ type: 'error', text1: res.payload as string || 'Operation failed' });
            }
        }
    });

    const isSameState = useMemo(() => {
        const vendor = vendors.find((v: any) => v.vendor_id === formik.values.vendor_id);
        const allStores = stores.flatMap((group: any) => group.items) || [];
        const store = allStores.find((s: any) => s.store_id === formik.values.store_id);

        if (!vendor || !store) return true;
        return vendor.state && store.state ? vendor.state === store.state : true;
    }, [vendors, stores, formik.values.vendor_id, formik.values.store_id]);

    const gridColumns = useMemo(() => {
        const baseColumns = [
            { field: 'product_image', header: t.product_image, required: true },
            { field: 'grn_number', header: t.grn_number },
            { field: 'product_name', header: t.product_name, required: true },
            { field: 'uom_code', header: t.uom },
            { field: 'grn_qty', header: t.grn_qty },
            { field: 'already_returned_qty', header: t.already_returned_qty },
            { field: 'return_qty', header: t.return_qty },
            { field: 'charges', header: t.charges },
            { field: 'price', header: t.price },
            { field: 'reason', header: t.reason },
            { field: 'nlc', header: t.nlc },
            { field: 'sub_total', header: t.sub_total },
            { field: 'discount_type', header: t.discount_type },
            { field: 'total_discount', header: t.total_discount },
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

    const calculateGST = useCallback((data: any[]) => {
        const { updatedItems, summary: newSummary } = calculateSummary(data, isSameState);
        setItems(updatedItems);
        setSummary(newSummary);
    }, [isSameState]);

    const resolvedFyName = useMemo(() => {
        const currentStoreId = formik.values.store_id;
        if (!currentStoreId) return "-";

        const selectedStoreObj = findStore(currentStoreId);
        const selectedCompany = companiesData?.find((comp: any) => comp.company_id === selectedStoreObj?.company_id);
        return selectedCompany?.fy_name || "-";
    }, [formik.values.store_id, companiesData, stores]);

    const handleItemChange = (rowData: any, field: string, value: any) => {
        const updatedItems = items.map(it => {
            if (it.variant_id === rowData.variant_id && it.grn_item_id === rowData.grn_item_id) {
                return { ...it, [field]: value };
            }
            return it;
        });
        calculateGST(updatedItems);
    };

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
        dispatch(fetchAllStores());
        dispatch(fetchDamageReasons(0));
        dispatch(getDefaultCompany());
        fetchStatuses();
    }, []);

    // global vendors + vendors assigned to the selected store
    useEffect(() => {
        dispatch(getAllVendors(formik.values.store_id));
    }, [dispatch, formik.values.store_id]);

    const handleVendorStoreChange = async (v_id: string | number | null, s_id: string | number | null) => {
        if (v_id && s_id && poStatusIds.length > 0) {
            const res = await dispatch(fetchAllPurchaseOrders({ vendor_id: v_id, store_id: s_id, status_ids: poStatusIds.join(',') }));
            if (fetchAllPurchaseOrders.fulfilled.match(res)) {
                setPurchaseOrders(res.payload?.data || []);
            }
        }
    };

    useEffect(() => {
        handleVendorStoreChange(formik.values.vendor_id, formik.values.store_id);
    }, [formik.values.vendor_id, formik.values.store_id, poStatusIds]);

    const handlePoChange = (po_id: string | number | null) => {
        formik.setFieldValue('po_id', po_id);
        setItems([]);
    };

    const handleAddItems = (newItems: any[]) => {
        const existingUids = new Set(items.map(it => it.__uid || `${it.grn_item_id}_${it.variant_id}`));
        const filtered = newItems.filter(it => !existingUids.has(it.__uid || `${it.grn_item_id}_${it.variant_id}`));

        if (filtered.length === 0 && newItems.length > 0) {
            Toast.show({ type: 'info', text1: 'Selected items already in list' });
            return;
        }

        const combined = [...items, ...filtered];
        calculateGST(combined);
    };

    const handleItemDelete = (rowData: any) => {
        const updated = items.filter(it => {
            const uid = it.__uid || `${it.grn_item_id}_${it.variant_id}`;
            const rowUid = rowData.__uid || `${rowData.grn_item_id}_${rowData.variant_id}`;
            return uid !== rowUid;
        });
        calculateGST(updated);
    };

    const handleGetConvertedQTY = async ({ data, uomID, physicalQty, rowIndex }: any) => {
        const variantId = data?.variant_id;
        const uom_id = uomID ?? data?.uom_id;
        const phy_qty = physicalQty ?? data?.quantity;

        if (!uom_id || !phy_qty || !variantId || phy_qty <= 0) return;

        const res = await dispatch(GetConvertedQuantity({ id: uom_id, data: { quantity: phy_qty, variant_id: variantId } }));
        if (GetConvertedQuantity.fulfilled.match(res)) {
            const convertedQTY = res.payload?.data?.quantity;
            if (convertedQTY === undefined) return;

            setItems(prevItems => {
                const updatedItems = [...prevItems];
                const currentItem = updatedItems[rowIndex];
                if (!currentItem) return prevItems;

                currentItem.converted_qty = convertedQTY;
                if (!currentItem.errors) currentItem.errors = {};

                if (convertedQTY > (currentItem.base_received_qty - currentItem.already_returned_qty)) {
                    currentItem.errors.quantity = `Insufficient stock: Re-check store quantity`;
                } else {
                    delete currentItem.errors.quantity;
                }
                return updatedItems;
            });
        }
    };

    const debounceGetConvertedQTY = useCallback((args: any) => {
        if ((global as any).stockTimer) clearTimeout((global as any).stockTimer);
        (global as any).stockTimer = setTimeout(() => handleGetConvertedQTY(args), 300);
    }, []);

    return (
        <PermissionGuard resource={permissionModule.PURCHASE_RETURN} action={permissionActions.ADD}>
            <PageContainer
                title={t.new_po_return}
                onSubmit={formik.handleSubmit}
                isSubmitLoading={formik.isSubmitting}
            >
                <View style={CommonStyles.screenContainer}>
                    <CommonDataTable
                        gridName={GRID_NAMES.PO_RETURN_ITEM_DETAILS_EDIT}
                        data={items}
                        gridColumns={gridColumns}
                        totalRecords={items.length}
                        ListHeaderComponent={
                            <Surface style={[styles.card, { margin: 12 }]} elevation={1}>
                                <View style={{ gap: 12 }}>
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
                                        label={t.vendor}
                                        placeholder={t.select_vendor}
                                        options={vendorOptions}
                                        value={formik.values.vendor_id}
                                        onSelect={(val) => formik.setFieldValue('vendor_id', val)}
                                        disabled={items.length > 0}
                                        showClear={items.length === 0}
                                        searchable={true}
                                        dense={true}
                                        containerStyle={{ marginVertical: 0, width: '100%' }}
                                        style={{ height: 38, width: '100%' }}
                                        error={formik.touched.vendor_id && formik.errors.vendor_id ? String(formik.errors.vendor_id) : undefined}
                                    />
                                    <CustomDropdown
                                        label={t.store}
                                        placeholder={t.select_store}
                                        options={storeOptions}
                                        value={formik.values.store_id}
                                        onSelect={(val) => formik.setFieldValue('store_id', val)}
                                        disabled={items.length > 0}
                                        showClear={items.length === 0}
                                        searchable={true}
                                        dense={true}
                                        containerStyle={{ marginVertical: 0, width: '100%' }}
                                        style={{ height: 38, width: '100%' }}
                                        error={formik.touched.store_id && formik.errors.store_id ? String(formik.errors.store_id) : undefined}
                                    />
                                    {formik.values.store_id && (
                                        <TextInput
                                            label={c.financial_year || "Financial Year"}
                                            value={resolvedFyName}
                                            mode="outlined"
                                            dense={true}
                                            style={{ height: 38, width: '100%', backgroundColor: '#f1f5f9', color: '#64748b', fontSize: 13 }}
                                            outlineColor="#E2E8F0"
                                            outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                            disabled={true}
                                        />
                                    )}
                                    <CustomDropdown
                                        label={t.purchase_order}
                                        placeholder={t.select_po}
                                        options={poOptions}
                                        value={formik.values.po_id}
                                        onSelect={handlePoChange}
                                        disabled={!formik.values.vendor_id || !formik.values.store_id || items.length > 0}
                                        showClear={items.length === 0}
                                        searchable={true}
                                        dense={true}
                                        containerStyle={{ marginVertical: 0, width: '100%' }}
                                        style={{ height: 38, width: '100%' }}
                                        error={formik.touched.po_id && formik.errors.po_id ? String(formik.errors.po_id) : undefined}
                                    />

                                    <TextInput
                                        label={t.remarks}
                                        placeholder={t.enter_remarks || 'Enter Remarks'}
                                        value={formik.values.remarks}
                                        onChangeText={formik.handleChange('remarks')}
                                        mode="outlined"
                                        dense={true}
                                        style={{ height: 38, width: '100%', backgroundColor: '#fff', fontSize: 13 }}
                                        outlineColor="#E2E8F0"
                                        outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                    />
                                </View>
                            </Surface>
                        }
                        renderCard={(item, index, config) => (
                            <POReturnItemCard
                                key={item.__uid || `${item.grn_item_id}_${item.variant_id}_${index}`}
                                item={item}
                                mode={'edit'}
                                onItemChange={handleItemChange}
                                onStockCheck={(data, uomID, phyQty) => debounceGetConvertedQTY({ data, uomID, physicalQty: phyQty, rowIndex: index })}
                                onDelete={handleItemDelete}
                                reasons={damageReasons}
                                isSameState={isSameState}
                                config={config}
                                serialCount={Array.isArray(item.serial_codes) ? item.serial_codes.length : 0}
                                canEditSerial={true}
                                onOpenSerialModal={() => setSerialModal({ visible: true, rowIndex: index })}
                            />
                        )}
                        showNewButton={!!formik.values.po_id}
                        onNewPress={() => setShowItemModal(true)}
                        newButtonLabel={t.add_po_return_items || 'Add Items'}
                        ListFooterComponent={
                            <View style={{ paddingHorizontal: 16, paddingBottom: 40 }}>
                                {summary.netTotal > 0 && (
                                    <Surface style={[styles.card, { marginTop: 16 }]} elevation={2}>
                                         <Text style={{
                                             fontSize: 16,
                                             fontWeight: '800',
                                             color: theme.colors.secondary,
                                             marginBottom: 12,
                                         }}>Summary</Text>
                                        <View style={styles.summaryRow}>
                                            <Text style={styles.summaryLabel}>Taxable Amount</Text>
                                            <Text style={styles.summaryValue}>{Utils.RupeesDisplay(summary.total_taxable_amt)}</Text>
                                        </View>
                                        <View style={styles.summaryRow}>
                                            <Text style={styles.summaryLabel}>{isSameState ? 'CGST' : 'IGST'}</Text>
                                            <Text style={styles.summaryValue}>{isSameState ? Utils.RupeesDisplay(summary.cgst) : Utils.RupeesDisplay(summary.igst)}</Text>
                                        </View>
                                        {isSameState && (
                                            <View style={styles.summaryRow}>
                                                <Text style={styles.summaryLabel}>SGST</Text>
                                                <Text style={styles.summaryValue}>{Utils.RupeesDisplay(summary.sgst)}</Text>
                                            </View>
                                        )}
                                        <Divider style={{ marginVertical: 8 }} />
                                        <View style={styles.summaryRow}>
                                            <Text style={styles.netTotalLabel}>Grand Total</Text>
                                            <Text style={styles.netTotalValue}>{Utils.RupeesDisplay(summary.netTotal)}</Text>
                                        </View>
                                    </Surface>
                                )}

                                <Surface style={[CommonStyles.formCard, { marginTop: 16 }]} elevation={1}>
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
                </View>

                <AddPOReturnModal
                    visible={showItemModal}
                    onClose={() => setShowItemModal(false)}
                    onSubmit={handleAddItems}
                    store_id={formik.values.store_id}
                    vendor_id={formik.values.vendor_id}
                    po_id={formik.values.po_id}
                    title={t.add_po_return_items || 'Add Items'}
                />

                {(() => {
                    const activeRow = serialModal.rowIndex !== null ? items[serialModal.rowIndex] : null;
                    return (
                        <ReturnSerialCodeModal
                            visible={serialModal.visible && Boolean(activeRow)}
                            onHide={() => setSerialModal({ visible: false, rowIndex: null })}
                            type="po_return"
                            productName={activeRow?.product_variant_name || ''}
                            qty={Number(activeRow?.quantity || 0)}
                            grnItemId={activeRow?.grn_item_id || null}
                            initialCodes={activeRow?.serial_codes || []}
                            initialRemovedCodes={activeRow?.removed_serial_codes || []}
                            apiMode={false}
                            canEdit={true}
                            onSaveLocal={({ codes, removedCodes }) => {
                                if (serialModal.rowIndex === null) return;
                                setItems((prev: any[]) =>
                                    prev.map((it: any, i: number) =>
                                        i === serialModal.rowIndex
                                            ? { ...it, serial_codes: codes, removed_serial_codes: removedCodes }
                                            : it
                                    )
                                );
                            }}
                        />
                    );
                })()}
            </PageContainer >
        </PermissionGuard>
    );
};

export default NewPOReturnScreen;
