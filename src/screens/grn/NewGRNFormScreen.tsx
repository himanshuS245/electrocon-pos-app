import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Surface, Divider, TextInput as PaperInput } from 'react-native-paper';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import Toast from 'react-native-toast-message';
import moment from 'moment';

import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CustomDropdown from '@components/CustomDropdown';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import { AppDispatch, RootState, currentScreenLangData, fetchUomConversionDetail, setGlobalLoading, userTheme } from '@store';
import { theme } from '@theme';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { Utils } from '@services';
import { hasPermission } from '@helpers/permission-helper';
import { permissionActions, permissionModule } from '@constants/permission-constants';
import CommonDataTable from '@/src/components/CommonDataTable';
import { GRID_NAMES } from '@/src/constants/common-constants';
import ROUTES from '@/src/constants/route-constants';
import usePermission from '@/src/hooks/use-permission';
import CustomImageUpload from '@/src/components/CustomImageUpload';
import useImageUpload from '@/src/hooks/useImageUpload';
import { pastOrTodayDateValidation } from '@/src/constants/validations';

import { vendors_list, getAllVendors } from '../vendor/vendorSlice';
import { selectStoresGrouped, fetchAllStores } from '../store/storeSlice';
import { user_company, getDefaultCompany } from '../user/userSlice';
import { GRNoneShot } from './grnSlice';
import { useGrn } from './useGrn';
import GRNItemCard from './components/GRNItemCard';
import AddGRNItemModal from './components/AddGRNItemModal';
import SerialCodeScannerModal from '@/src/components/SerialCodeScannerModal';

const NewGRNFormScreen: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const t = useSelector(currentScreenLangData('grn'));
    const c = useSelector(currentScreenLangData('common'));
    const vendors = useSelector(vendors_list);
    const stores = useSelector(selectStoresGrouped);
    const selectedTheme = useSelector(userTheme);
    const companiesData = useSelector(user_company) || [];

    const findStore = (storeId: string | null) => {
        if (!storeId) return null;
        for (const company of stores) {
            const store = company.items?.find((item: any) => item.store_id === storeId);
            if (store) return store;
        }
        return null;
    };

    const [addModalVisible, setAddModalVisible] = useState(false);
    const [headerExpanded, setHeaderExpanded] = useState(true);
    const [scannerVisible, setScannerVisible] = useState(false);
    const [scannerRowIndex, setScannerRowIndex] = useState<number | null>(null);

    const grnSchema = Yup.object().shape({
        vendor_id: Yup.string().required(t.vendor_required || 'Vendor is required'),
        store_id: Yup.string().required(t.store_required || 'Store is required'),
        bill_no: Yup.string().required(t.bill_no_required || 'Bill No is required'),
        grn_date: pastOrTodayDateValidation,
    });

    const formik = useFormik({
        initialValues: {
            grn_date: moment().format('YYYY-MM-DD'),
            vendor_id: null as string | null,
            store_id: null as string | null,
            bill_no: '',
            remarks: ''
        },
        validationSchema: grnSchema,
        onSubmit: (values) => handleFinalSubmit(values)
    });

    const isSameState = useMemo(() => {
        const vendor = vendors?.find(v => v.vendor_id === formik.values.vendor_id);
        const allStores = stores?.flatMap(group => group.items) || [];
        const store = allStores.find(s => s.store_id === formik.values.store_id);

        if (vendor && store) {
            return vendor.state && store.state ? vendor.state === store.state : true;
        }
        return true;
    }, [vendors, stores, formik.values.vendor_id, formik.values.store_id]);

    const gridColumns = [
        { field: "product_image", header: t.product_image, required: true },
        { field: "po_number", header: t.po_number },
        { field: "product_name", header: t.product_name, required: true },
        { field: "uom_code", header: t.uom },
        { field: "ordered_quantity", header: t.order_qty },
        { field: "po_price", header: t.po_price },
        { field: "received_quantity", header: t.receive_qty },
        { field: "quantity", header: t.receiving_qty, required: true },
        { field: "unit_price", header: t.price },
        { field: "charges", header: t.charges },
        { field: "nlc_price", header: t.nlc },
        { field: "total_price", header: t.sub_total },
        { field: "discount_type", header: t.discount_type, required: true },
        { field: "discount_amt", header: t.total_discount },
        { field: "taxable_amt", header: t.taxable_amt },
        { field: "igst", header: t.igst },
        { field: "sgst", header: t.sgst },
        { field: "cgst", header: t.cgst },
        { field: "net_payable", header: t.item_total, required: true }
    ]
    const {
        items,
        setItems,
        grnSummary,
        calculateGRN,
        handleItemChange,
        handleItemDelete,
        setDataInItems,
        hasValidationError,
        fieldValidationErrors,
        setFieldValidationErrors
    } = useGrn({ isSameState });

    const { localImages, pickImages, removeLocalImage, handleUpload, isUploading } = useImageUpload('grn');

    const resolvedFyName = useMemo(() => {
        const currentStoreId = formik.values.store_id;
        if (!currentStoreId) return "-";

        const selectedStoreObj = findStore(currentStoreId);
        const selectedCompany = companiesData?.find((comp: any) => comp.company_id === selectedStoreObj?.company_id);
        return selectedCompany?.fy_name || "-";
    }, [formik.values.store_id, companiesData, stores]);

    useEffect(() => {
        dispatch(fetchAllStores());
        dispatch(getDefaultCompany());
    }, [dispatch]);

    // global vendors + vendors assigned to the selected store
    useEffect(() => {
        dispatch(getAllVendors(formik.values.store_id));
    }, [dispatch, formik.values.store_id]);

    // Recalculate when isSameState changes
    useEffect(() => {
        if (items.length > 0) {
            const { updatedItems } = calculateGRN(items);
            setItems(updatedItems);
        }
    }, [isSameState]);

    const handleFinalSubmit = async (values: any) => {
        if (items.length === 0) {
            Toast.show({ type: 'error', text1: 'Please add at least one item' });
            return;
        }

        const grnItems = items.filter(item => Number(item.quantity || 0) > 0).map(item => ({
            po_id: item.po_id,
            variant_id: item.variant_id,
            received_qty: Number(item.quantity || 0),
            unit_price: Number(item.unit_price || 0),
            charges: Number(item.charges || 0),
            nlc_price: Number(item.nlc_price || 0),
            sub_total: Number(item.total_price || 0),
            cgst_rate: Number(item.cgst_rate || 0),
            sgst_rate: Number(item.sgst_rate || 0),
            igst_rate: Number(item.igst_rate || 0),
            cgst_amt: Number(item.cgst_amt || 0),
            sgst_amt: Number(item.sgst_amt || 0),
            igst_amt: Number(item.igst_amt || 0),
            discount_type: item.discount_type || "percent",
            discount_value: Number(item.discount_value || 0),
            discount_amt: Number(item.discount_amt || 0),
            taxable_amt: Number(item.taxable_amt || 0),
            total_price: Number(item.net_payable || 0),
            net_payable: Number(item.net_payable || 0),
            uom_id: item.uom_id,
            serial_codes: Array.isArray(item.serial_codes)
                ? item.serial_codes.map((sc: any) => (sc && typeof sc === 'object' ? sc.code : sc))
                : []
        }));

        const payload = {
            items: grnItems,
            summary: {
                grn_total_price: Number(grnSummary.total),
                total_cgst_amt: Number(grnSummary.cgst),
                total_sgst_amt: Number(grnSummary.sgst),
                total_igst_amt: Number(grnSummary.igst),
                grn_sub_total: Number(grnSummary.netTotal),
                total_taxable_amt: Number(grnSummary.total_taxable_amt),
                discount_amt: Number(grnSummary.total_discount_amt),
                grn_net_payable: Number(grnSummary.discountedAmount),
            },
            grn: {
                grn_date: values.grn_date,
                vendor_id: values.vendor_id,
                store_id: values.store_id,
                bill_no: values.bill_no,
                remarks: values.remarks
            }
        };

        try {
            dispatch(setGlobalLoading(true));
            const res: any = await dispatch(GRNoneShot(payload));
            if (GRNoneShot.fulfilled.match(res)) {
                const grnId = res.payload?.data?.grn_id;
                if (grnId) {
                    await handleUpload(grnId);
                }
                Toast.show({ type: 'success', text1: 'GRN Created Successfully' });
                router.replace(ROUTES.MAIN.GRN as any);
            } else {
                Toast.show({ type: 'error', text1: res.payload || 'Failed to create GRN' });
            }
        } finally {
            dispatch(setGlobalLoading(false));
        }
    };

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

    const isSubmitDisabled = hasValidationError || items.length === 0 || items.every(i => Number(i.quantity) === 0);

    return (
        <PageContainer
            title={t.new_grn || 'New GRN'}
            rightAction={
                <TouchableOpacity
                    onPress={() => formik.handleSubmit()}
                    disabled={isSubmitDisabled}
                    style={[
                        localStyles.submitBtn,
                        { backgroundColor: isSubmitDisabled ? '#94A3B8' : selectedTheme.primary }
                    ]}
                >
                    <Text style={localStyles.submitBtnText}>{c.submit || 'Submit'}</Text>
                </TouchableOpacity>
            }
        >
            <CommonDataTable
                gridName={GRID_NAMES.GRN_ITEM_DETAILS_EDIT}
                data={items}
                totalRecords={items.length}
                gridColumns={gridColumns}
                renderCard={(item, index, config) => (
                    <GRNItemCard
                        item={item}
                        mode="edit"
                        onItemChange={handleItemChange}
                        onDelete={handleItemDelete}
                        showScanButton={true}
                        scannedCodeCount={Array.isArray(item?.serial_codes) ? item.serial_codes.length : 0}
                        onScanPress={() => {
                            setScannerRowIndex(index);
                            setScannerVisible(true);
                        }}
                        isSameState={isSameState}
                        errors={fieldValidationErrors}
                        config={config}
                        gridColumns={gridColumns}
                    />
                )}
                onNewPress={() => setAddModalVisible(true)}
                newButtonLabel={c.add || 'Add Item'}
                showNewButton={(formik.values.vendor_id != null && formik.values.store_id != null)}
                ListHeaderComponent={
                    <View style={localStyles.headerContainer}>
                        <Surface style={localStyles.card} elevation={1}>
                            <TouchableOpacity
                                style={localStyles.headerToggle}
                                onPress={() => setHeaderExpanded(!headerExpanded)}
                            >
                                <Text style={localStyles.headerTitle}>{t.grn_details || 'GRN Details'}</Text>
                                <MaterialCommunityIcons
                                    name={headerExpanded ? 'chevron-up' : 'chevron-down'}
                                    size={24}
                                    color={theme.colors.primary}
                                />
                            </TouchableOpacity>

                            {headerExpanded && (
                                <View style={localStyles.formFields}>
                                    <SimpliDateTimePicker
                                        label={t.grn_date || 'GRN Date'}
                                        required
                                        placeholder={t.select_grn_date || 'Select GRN Date'}
                                        value={formik.values.grn_date}
                                        onChange={(val) => formik.setFieldValue('grn_date', val)}
                                        maximumDate={new Date()}
                                        dense={true}
                                        containerStyle={{ marginBottom: 0, width: '100%' }}
                                        outlineStyle={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
                                        error={formik.touched.grn_date && formik.errors.grn_date ? String(formik.errors.grn_date) : undefined}
                                    />
                                    <CustomDropdown
                                        label={t.vendor}
                                        placeholder={t.select_vendor}
                                        options={vendorOptions}
                                        value={formik.values.vendor_id}
                                        onSelect={(val) => formik.setFieldValue('vendor_id', val)}
                                        searchable={true}
                                        containerStyle={{ marginVertical: 0 }}
                                        style={{ height: 38, width: '100%' }}
                                        error={formik.touched.vendor_id ? (formik.errors.vendor_id as string) : undefined}
                                    />
                                    <CustomDropdown
                                        label={t.store}
                                        placeholder={t.select_store}
                                        options={storeOptions}
                                        value={formik.values.store_id}
                                        onSelect={(val) => formik.setFieldValue('store_id', val)}
                                        searchable={true}
                                        containerStyle={{ marginVertical: 0 }}
                                        style={{ height: 38, width: '100%' }}
                                        error={formik.touched.store_id ? (formik.errors.store_id as string) : undefined}
                                    />
                                    {formik.values.store_id && (
                                        <PaperInput
                                            label={c.financial_year || "Financial Year"}
                                            value={resolvedFyName}
                                            mode="outlined"
                                            dense={true}
                                            style={[localStyles.input, { height: 38, backgroundColor: '#f1f5f9', color: '#64748b' }]}
                                            outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                            disabled={true}
                                        />
                                    )}
                                    <PaperInput
                                        label={t.bill_no}
                                        mode="outlined"
                                        dense={true}
                                        value={formik.values.bill_no}
                                        onChangeText={formik.handleChange('bill_no')}
                                        error={formik.touched.bill_no && !!formik.errors.bill_no}
                                        style={[localStyles.input, { height: 38 }]}
                                        outlineColor="#E2E8F0"
                                        outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                    />
                                    <PaperInput
                                        label={t.remarks}
                                        mode="outlined"
                                        dense={true}
                                        value={formik.values.remarks}
                                        onChangeText={formik.handleChange('remarks')}
                                        style={[localStyles.input, { height: 38 }]}
                                        outlineColor="#E2E8F0"
                                        outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                    />
                                </View>
                            )}
                        </Surface>
                    </View>
                }
                ListFooterComponent={
                    <View style={localStyles.footerContainer}>
                        <Surface style={localStyles.summaryCard} elevation={2}>
                             <Text style={localStyles.summaryTitle}>{t.grn_summary || 'GRN Summary'}</Text>
                            <View style={localStyles.summaryRow}>
                                <Text style={localStyles.summaryLabel}>{t.base_amt}</Text>
                                <Text style={localStyles.summaryValue}>{Utils.RupeesDisplay(grnSummary.total)}</Text>
                            </View>
                            <View style={localStyles.summaryRow}>
                                <Text style={localStyles.summaryLabel}>{t.total_discount}</Text>
                                <Text style={[localStyles.summaryValue, { color: theme.colors.error }]}>-{Utils.RupeesDisplay(grnSummary.total_discount_amt)}</Text>
                            </View>
                            <View style={localStyles.summaryRow}>
                                <Text style={localStyles.summaryLabel}>{t.taxable_amt}</Text>
                                <Text style={localStyles.summaryValue}>{Utils.RupeesDisplay(grnSummary.total_taxable_amt)}</Text>
                            </View>
                            {isSameState ? (
                                <>
                                    <View style={localStyles.summaryRow}>
                                        <Text style={localStyles.summaryLabel}>{t.cgst}</Text>
                                        <Text style={localStyles.summaryValue}>{Utils.RupeesDisplay(grnSummary.cgst)}</Text>
                                    </View>
                                    <View style={localStyles.summaryRow}>
                                        <Text style={localStyles.summaryLabel}>{t.sgst}</Text>
                                        <Text style={localStyles.summaryValue}>{Utils.RupeesDisplay(grnSummary.sgst)}</Text>
                                    </View>
                                </>
                            ) : (
                                <View style={localStyles.summaryRow}>
                                    <Text style={localStyles.summaryLabel}>{t.igst}</Text>
                                    <Text style={localStyles.summaryValue}>{Utils.RupeesDisplay(grnSummary.igst)}</Text>
                                </View>
                            )}
                            <Divider style={{ marginVertical: 12 }} />
                            <View style={localStyles.summaryRow}>
                                <Text style={localStyles.totalLabel}>{t.net_payable}</Text>
                                <Text style={localStyles.totalValue}>{Utils.RupeesDisplay(grnSummary.netTotal)}</Text>
                            </View>
                        </Surface>

                        <CustomImageUpload
                            backendImages={[]}
                            localImages={localImages}
                            title={c.attachments}
                            onPickImages={() => pickImages(localImages.length)}
                            onRemoveLocal={removeLocalImage}
                            onBackendDeleteSuccess={() => { }}
                            disabled={isUploading}
                        />
                    </View>
                }
            />

            <AddGRNItemModal
                title={t.add_po_items}
                grn_id={null}
                visible={addModalVisible}
                onClose={() => setAddModalVisible(false)}
                onSubmit={(newItems) => setDataInItems(newItems)}
                vendor_id={formik.values.vendor_id}
                store_id={formik.values.store_id}
            />

            {scannerVisible && scannerRowIndex !== null && items[scannerRowIndex] && (
                <SerialCodeScannerModal
                    visible={scannerVisible}
                    onHide={() => {
                        setScannerVisible(false);
                        setScannerRowIndex(null);
                    }}
                    productName={items[scannerRowIndex]?.product_variant_name || ''}
                    qty={Number(items[scannerRowIndex]?.quantity || 0)}
                    grnItemId={null}
                    storeId={formik.values.store_id || null}
                    initialCodes={items[scannerRowIndex]?.serial_codes || []}
                    apiMode={false}
                    canEdit={true}
                    onSaveLocal={({ codes }) => {
                        setItems((prev) =>
                            prev.map((row, idx) =>
                                idx === scannerRowIndex
                                    ? { ...row, serial_codes: codes }
                                    : row
                            )
                        );
                    }}
                />
            )}
        </PageContainer>
    );
};

const localStyles = StyleSheet.create({
    headerContainer: {
        padding: 16,
        paddingBottom: 0,
    },
    footerContainer: {
        padding: 16,
        gap: 16,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 12,
    },
    headerToggle: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: theme.colors.secondary,
    },
    submitBtn: {
        paddingVertical: 10,
        paddingHorizontal: 14,
        borderRadius: 8,
        minHeight: 30,
        justifyContent: 'center',
        alignItems: 'center',
    },
    submitBtnText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 14,
    },
    formFields: {
        marginTop: 12,
        gap: 8,
    },
    input: {
        backgroundColor: '#fff',
        fontSize: 14,
        height: 38,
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
        fontSize: 16,
        fontWeight: '800',
        color: theme.colors.secondary,
        marginBottom: 12,
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    summaryLabel: {
        fontSize: 14,
        color: '#64748B',
    },
    summaryValue: {
        fontSize: 14,
        color: '#1E293B',
        fontWeight: '600',
    },
    totalLabel: {
        fontSize: 16,
        fontWeight: '900',
        color: '#1E293B',
    },
    totalValue: {
        fontSize: 20,
        fontWeight: '900',
        color: theme.colors.primary,
    },
});

export default NewGRNFormScreen;
