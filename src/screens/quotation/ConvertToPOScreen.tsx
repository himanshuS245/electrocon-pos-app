import React, { useEffect, useState, useMemo } from 'react';
import { View, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useFormik } from 'formik';
import moment from 'moment';
import * as Yup from 'yup';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { TextInput, Surface, Divider, Button } from 'react-native-paper';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';

import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CustomDropdown from '@components/CustomDropdown';
import { AppDispatch, currentScreenLangData, setGlobalLoading } from '@store';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { theme } from '@theme';

import {
    GetQuotationDetails,
    GetQuotationItems,
    QuotationConvertToPo,
    quotation_details,
    quotation_items
} from './quotationSlice';
import {
    getAllVendors,
    vendors_list,
    GetDefaultVendorInfoSL,
    GetvendorInfoList,
} from '../vendor/vendorSlice';
import {
    fetchAllStores,
    fetchStoreLocationsByStoreId,
    selectStoreLocation,
} from '../store/storeSlice';
import { fetchStates, selectStates } from '../customer/customerSlice';
import { Utils } from '@/src/services';
import { permissionActions, permissionModule } from '@/src/constants/permission-constants';
import PermissionGuard from '@/src/components/PermissionGuard';
import { pastOrTodayDateValidation } from '@/src/constants/validations';
import ROUTES from '@/src/constants/route-constants';

const initialAddress = {
    street: '',
    street_line2: '',
    city: '',
    pincode: '',
    state: '',
    phone_no: '',
};

const ConvertToPOScreen: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const { id } = useLocalSearchParams<{ id: string }>();

    const t = useSelector(currentScreenLangData('purchase'));
    const te = useSelector(currentScreenLangData('purchase_enquiry'));
    const c = useSelector(currentScreenLangData('common'));

    const vendorList = useSelector(vendors_list) || [];
    const states = useSelector(selectStates) || [];
    const quotationData = useSelector(quotation_details);
    const quotationItemsList = useSelector(quotation_items) || [];
    const storeLocation = useSelector(selectStoreLocation);

    const [confirmVisible, setConfirmVisible] = useState(false);

    const [vendorAddressList, setVendorAddressList] = useState<any[]>([]);
    const [selectedVendorAddressId, setSelectedVendorAddressId] = useState<string | null>(null);

    const stateOptions = useMemo(() => states.map((s: any) => ({ label: s.label, value: s.value })), [states]);

    // Restricted Vendor List: Only vendors present in the Enquiry
    const vendorOptions = useMemo(() => {
        const enquiryVendorIds = Array.isArray(quotationData?.vendors)
            ? quotationData.vendors.map((v: any) => v.vendor_id)
            : [];

        return vendorList
            .filter((v: any) => enquiryVendorIds.includes(v.vendor_id))
            .map((v: any) => ({ label: v.vendor_name, value: v.vendor_id }));
    }, [vendorList, quotationData]);

    const vendorAddressOptions = useMemo(() => {
        return vendorAddressList.map((addr: any) => {
            const fullAddress = [addr.line1, addr.line2, addr.city, addr.state, addr.zipcode].filter(Boolean).join(", ");
            return {
                label: (addr.is_default === 1 || addr.is_default === '1') ? `${fullAddress} (Default)` : fullAddress,
                value: addr.vendor_info_id
            };
        });
    }, [vendorAddressList]);

    const validationSchema = Yup.object().shape({
        po_date: pastOrTodayDateValidation,
        vendor_id: Yup.string().nullable().required('Required'),
        store_id: Yup.string().nullable().required('Required'),
        shipping_address: Yup.object().shape({
            street: Yup.string().required('Required'),
            city: Yup.string().required('Required'),
            state: Yup.string().required('Required'),
            pincode: Yup.string().required('Required'),
        }),
    });

    const formik = useFormik({
        initialValues: {
            po_date: moment().format("YYYY-MM-DD"),
            vendor_id: quotationData?.vendors?.[0]?.vendor_id || null,
            vendor_location_id: null as string | null,
            store_id: quotationData?.store_id || null,
            shipping_address: { ...initialAddress },
            billing_address: { ...initialAddress },
            vendor_address: {
                vendor_name: '',
                line1: '',
                line2: '',
                city: '',
                zipcode: '',
                state: '',
                phone_no: '',
            },
        },
        enableReinitialize: true,
        validationSchema,
        onSubmit: async (values) => {
            handleFinalSubmit(false);
        },
    });

    const [sameAsBilling, setSameAsBilling] = useState(false);
    const [originalShipping, setOriginalShipping] = useState(initialAddress);

    const handleFinalSubmit = async (isForce = false) => {
        if (!quotationItemsList.length && !isForce) {
            setConfirmVisible(true);
            return;
        }

        dispatch(setGlobalLoading(true));
        const payload = {
            po_date: formik.values.po_date,
            vendor_id: formik.values.vendor_id,
            vendor_location_id: formik.values.vendor_location_id || selectedVendorAddressId || null,
            store_id: formik.values.store_id,
            vendor_address: {
                line1: formik.values.vendor_address.line1 || formik.values.vendor_address.street || "",
                line2: formik.values.vendor_address.line2 || formik.values.vendor_address.street_line2 || "",
                city: formik.values.vendor_address.city || "",
                state: formik.values.vendor_address.state || "",
                zipcode: formik.values.vendor_address.zipcode || formik.values.vendor_address.pincode || "",
                phone_no: formik.values.vendor_address.phone_no || ""
            },
            shipping_address: formik.values.shipping_address,
            validate: !isForce,
        };

        try {
            const res = await dispatch(QuotationConvertToPo({ id: id as string, data: payload }) as any);
            if (QuotationConvertToPo.fulfilled.match(res)) {
                const tempStatus = res.payload?.data?.tempStatus;
                const po_id = res.payload?.data?.po_id;

                if ((tempStatus == 1 || tempStatus == "1") && !isForce) {
                    setConfirmVisible(true);
                } else {
                    Toast.show({ type: 'success', text1: 'Success', text2: 'Converted to Purchase Order successfully' });
                    router.replace(`${ROUTES.MAIN.PURCHASE_FORM}?id=${po_id}` as any);
                }
            } else {
                Toast.show({ type: 'error', text1: 'Error', text2: res.payload as string || 'Conversion failed' });
            }
        } catch (error: any) {
            Toast.show({ type: 'error', text1: 'Error', text2: error.message || 'An error occurred' });
        } finally {
            dispatch(setGlobalLoading(false));
            setConfirmVisible(false);
        }
    };

    useEffect(() => {
        if (id) {
            dispatch(setGlobalLoading(true));
            Promise.all([
                dispatch(fetchStates()),
                dispatch(fetchAllStores()),
                dispatch(GetQuotationDetails(id as string)),
                dispatch(GetQuotationItems(id as string)),
            ]).finally(() => dispatch(setGlobalLoading(false)));
        }
    }, [dispatch, id]);

    // global vendors + vendors assigned to the selected store
    useEffect(() => {
        dispatch(getAllVendors(formik.values.store_id));
    }, [dispatch, formik.values.store_id]);

    useEffect(() => {
        if (quotationData?.store_id) {
            dispatch(fetchStoreLocationsByStoreId({ id: quotationData.store_id }));
        }
    }, [quotationData?.store_id]);

    useEffect(() => {
        if (storeLocation) {
            formik.setFieldValue('billing_address', storeLocation.billing_address || initialAddress);
            formik.setFieldValue('shipping_address', storeLocation.shipping_address || initialAddress);
        }
    }, [storeLocation]);

    useEffect(() => {
        if (formik.values.vendor_id) {
            handleVendorChange(formik.values.vendor_id);
        }
    }, [formik.values.vendor_id]);

    const handleVendorAddressSelect = (vendor_info_id: string | null) => {
        setSelectedVendorAddressId(vendor_info_id);
        formik.setFieldValue('vendor_location_id', vendor_info_id);
        const selectedAddr = vendorAddressList.find((a: any) => a.vendor_info_id === vendor_info_id);
        if (selectedAddr) {
            formik.setFieldValue('vendor_address', {
                vendor_name: selectedAddr.vendor_name || '',
                line1: selectedAddr.line1 || '',
                line2: selectedAddr.line2 || '',
                city: selectedAddr.city || '',
                zipcode: selectedAddr.zipcode || '',
                state: selectedAddr.state || '',
                phone_no: selectedAddr.phone_no || '',
            });
        }
    };

    const handleVendorChange = async (vendor_id: string | null) => {
        formik.setFieldValue('vendor_id', vendor_id);
        if (!vendor_id) {
            setVendorAddressList([]);
            setSelectedVendorAddressId(null);
            formik.setFieldValue('vendor_location_id', null);
            formik.setFieldValue('vendor_address', {
                vendor_name: '',
                line1: '',
                line2: '',
                city: '',
                zipcode: '',
                state: '',
                phone_no: '',
            });
            return;
        }

        const resInfoList = await dispatch(GetvendorInfoList(vendor_id as any) as any);
        if (GetvendorInfoList.fulfilled.match(resInfoList)) {
            const addresses = resInfoList?.payload?.data || resInfoList?.payload || [];
            setVendorAddressList(addresses);
            const defaultAddr = addresses.find((a: any) => a.is_default === 1 || a.is_default === '1') || addresses[0];
            if (defaultAddr) {
                setSelectedVendorAddressId(defaultAddr.vendor_info_id);
                formik.setFieldValue('vendor_location_id', defaultAddr.vendor_info_id);
                formik.setFieldValue('vendor_address', {
                    vendor_name: defaultAddr.vendor_name || '',
                    line1: defaultAddr.line1 || '',
                    line2: defaultAddr.line2 || '',
                    city: defaultAddr.city || '',
                    zipcode: defaultAddr.zipcode || '',
                    state: defaultAddr.state || '',
                    phone_no: defaultAddr.phone_no || '',
                });
            } else {
                setSelectedVendorAddressId(null);
                formik.setFieldValue('vendor_location_id', null);
                formik.setFieldValue('vendor_address', {
                    vendor_name: '',
                    line1: '',
                    line2: '',
                    city: '',
                    zipcode: '',
                    state: '',
                    phone_no: '',
                });
            }
        }
    };

    // Handle same as billing checkbox
    useEffect(() => {
        if (sameAsBilling) {
            setOriginalShipping(formik.values.shipping_address);
            formik.setFieldValue('shipping_address', { ...formik.values.billing_address });
        } else {
            formik.setFieldValue('shipping_address', { ...originalShipping });
        }
    }, [sameAsBilling]);

    return (
        <PermissionGuard resource={permissionModule.PURCHASE_ENQUIRY} action={permissionActions.CONVERT_TO_PO}>
            <PageContainer
                title={te.convert_to_po || 'Convert to PO'}
                onSubmit={formik.handleSubmit}
                isSubmitLoading={formik.isSubmitting}
            >
                <ScrollView style={styles.formScroll} contentContainerStyle={[styles.formContent, { paddingBottom: 300 }]} keyboardShouldPersistTaps="handled">
                    <View style={[styles.card, { gap: 10 }]}>
                        <SimpliDateTimePicker
                            label={t.po_date || 'PO Date'}
                            required
                            placeholder={t.select_po_date || 'Select PO Date'}
                            value={formik.values.po_date}
                            onChange={(val) => formik.setFieldValue('po_date', val)}
                            maximumDate={new Date()}
                            dense={true}
                            containerStyle={{ marginBottom: 0 }}
                            outlineStyle={{ height: 38, borderRadius: 10, borderColor: '#E2E8F0' }}
                            error={formik.touched.po_date && formik.errors.po_date ? String(formik.errors.po_date) : undefined}
                        />

                        <TextInput
                            label={t.store || 'Store'}
                            value={quotationData?.store_name || ''}
                            mode="outlined"
                            disabled
                            style={localStyles.disabledInput}
                            outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                            dense={true}
                        />

                        <CustomDropdown
                            label={t.vendor || 'Vendor'}
                            placeholder={t.select_vendor || 'Select Vendor'}
                            options={vendorOptions}
                            value={formik.values.vendor_id}
                            onSelect={handleVendorChange}
                            searchable
                            dense={true}
                            containerStyle={{ marginVertical: 0, width: '100%' }}
                            style={{ height: 38, width: '100%' }}
                            error={formik.touched.vendor_id && formik.errors.vendor_id ? String(formik.errors.vendor_id) : undefined}
                        />

                        {/* Vendor Details Info Card */}
                        {formik.values.vendor_id && (
                            <Surface style={[styles.infoCard, { marginTop: 16, padding: 12 }]} elevation={1}>
                                <View style={styles.infoCardHeader}>
                                    <Text style={styles.infoCardTitle}>{formik.values.vendor_address.vendor_name || 'Vendor Details'}</Text>
                                </View>

                                {vendorAddressOptions.length > 0 && (
                                    <View style={{ marginTop: 8, marginBottom: 8 }}>
                                        <CustomDropdown
                                            label={t.vendor_address || 'Vendor Address Location'}
                                            options={vendorAddressOptions}
                                            value={selectedVendorAddressId}
                                            onSelect={handleVendorAddressSelect}
                                            placeholder={t.select_vendor_address || 'Select Vendor Address'}
                                            dense={true}
                                            containerStyle={{ marginVertical: 0, width: '100%' }}
                                            style={{ height: 38, width: '100%' }}
                                        />
                                    </View>
                                )}

                                <View style={{ marginTop: 8, marginBottom: 8, gap: 8 }}>
                                    <Text style={styles.sectionTitle}>{t.vendor_address_details || 'Vendor Address Details'}</Text>

                                    <TextInput
                                        label={t.line1 || 'Address Line 1'}
                                        value={formik.values.vendor_address.line1}
                                        onChangeText={(val) => formik.setFieldValue('vendor_address.line1', val)}
                                        mode="outlined"
                                        dense
                                        style={localStyles.input}
                                        outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                    />
                                    <TextInput
                                        label={t.line2 || 'Address Line 2'}
                                        value={formik.values.vendor_address.line2}
                                        onChangeText={(val) => formik.setFieldValue('vendor_address.line2', val)}
                                        mode="outlined"
                                        dense
                                        style={localStyles.input}
                                        outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                    />
                                    <View style={styles.gridRow}>
                                        <View style={styles.gridCol}>
                                            <TextInput
                                                label={t.city || 'City'}
                                                value={formik.values.vendor_address.city}
                                                onChangeText={(val) => formik.setFieldValue('vendor_address.city', val)}
                                                mode="outlined"
                                                dense
                                                style={localStyles.input}
                                                outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                            />
                                        </View>
                                        <View style={styles.gridCol}>
                                            <TextInput
                                                label={t.pincode || 'Pincode'}
                                                value={formik.values.vendor_address.zipcode}
                                                onChangeText={(val) => formik.setFieldValue('vendor_address.zipcode', val.replace(/[^0-9]/g, '').slice(0, 6))}
                                                keyboardType="numeric"
                                                maxLength={6}
                                                mode="outlined"
                                                dense
                                                style={localStyles.input}
                                                outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                            />
                                        </View>
                                    </View>

                                    <View style={{ marginBottom: 0 }}>
                                        <CustomDropdown
                                            label={t.state || 'State'}
                                            options={stateOptions}
                                            value={formik.values.vendor_address.state}
                                            onSelect={(val) => formik.setFieldValue('vendor_address.state', val)}
                                            placeholder={t.select_state || 'Select State'}
                                            searchable={true}
                                            dense={true}
                                            containerStyle={{ marginVertical: 0, width: '100%' }}
                                            style={{ height: 38, width: '100%' }}
                                        />
                                    </View>

                                    <TextInput
                                        label={t.phone_no || 'Phone Number'}
                                        value={formik.values.vendor_address.phone_no}
                                        onChangeText={(val) => formik.setFieldValue('vendor_address.phone_no', val.replace(/[^0-9]/g, '').slice(0, 10))}
                                        keyboardType="phone-pad"
                                        maxLength={10}
                                        mode="outlined"
                                        dense
                                        style={localStyles.input}
                                        outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                    />
                                </View>
                            </Surface>
                        )}
                    </View>

                    {/* Billing Address Section */}
                    <View style={[styles.card, { gap: 10 }]}>
                        <Text style={styles.sectionTitle}>{t.billing_address || 'Billing Address'}</Text>

                        <TextInput
                            label={t.street || 'Street'}
                            value={formik.values.billing_address.street}
                            mode="outlined"
                            disabled={true}
                            style={localStyles.disabledInput}
                            outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                            dense={true}
                        />
                        <TextInput
                            label={t.street_line2 || 'Street Line 2'}
                            value={formik.values.billing_address.street_line2}
                            mode="outlined"
                            disabled={true}
                            style={localStyles.disabledInput}
                            outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                            dense={true}
                        />
                        <View style={styles.gridRow}>
                            <View style={styles.gridCol}>
                                <TextInput
                                    label={t.city || 'City'}
                                    value={formik.values.billing_address.city}
                                    mode="outlined"
                                    disabled={true}
                                    style={localStyles.disabledInput}
                                    outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                    dense={true}
                                />
                            </View>
                            <View style={styles.gridCol}>
                                <TextInput
                                    label={t.pincode || 'Pincode'}
                                    value={formik.values.billing_address.pincode}
                                    mode="outlined"
                                    disabled={true}
                                    style={localStyles.disabledInput}
                                    outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                    dense={true}
                                />
                            </View>
                        </View>

                        <View style={{ marginBottom: 0 }}>
                            <CustomDropdown
                                label={t.state || 'State'}
                                options={stateOptions}
                                value={formik.values.billing_address.state}
                                onSelect={() => { }}
                                placeholder={t.select_state || 'Select State'}
                                disabled={true}
                                dense={true}
                                containerStyle={{ marginVertical: 0, width: '100%' }}
                                style={{ height: 38, width: '100%' }}
                            />
                        </View>

                        <TextInput
                            label={t.phone_no || 'Phone Number'}
                            value={formik.values.billing_address.phone_no}
                            mode="outlined"
                            disabled={true}
                            style={localStyles.disabledInput}
                            outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                            dense={true}
                        />

                        <View style={styles.checkboxContainer}>
                            <TouchableOpacity
                                onPress={() => setSameAsBilling(!sameAsBilling)}
                                style={styles.row}
                            >
                                <MaterialCommunityIcons
                                    name={sameAsBilling ? 'checkbox-marked' : 'checkbox-blank-outline'}
                                    size={24}
                                    color={theme.colors.primary}
                                />
                                <Text style={{ marginLeft: 8, fontWeight: '600',marginTop:5 }}>{t.same_ad || 'Same as billing address'}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Shipping Address Section */}
                    <View style={[styles.card, { gap: 10 }]}>
                        <Text style={styles.sectionTitle}>{t.shipping_address || 'Shipping Address'}</Text>

                        <TextInput
                            label={t.street || 'Street'}
                            value={formik.values.shipping_address.street}
                            onChangeText={(val) => formik.setFieldValue('shipping_address.street', val)}
                            mode="outlined"
                            style={localStyles.input}
                            outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                            error={formik.touched.shipping_address?.street && !!formik.errors.shipping_address?.street}
                            dense={true}
                        />

                        <TextInput
                            label={t.street_line2 || 'Street Line 2'}
                            value={formik.values.shipping_address.street_line2}
                            onChangeText={(val) => formik.setFieldValue('shipping_address.street_line2', val)}
                            mode="outlined"
                            style={localStyles.input}
                            outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                            dense={true}
                        />

                        <View style={styles.gridRow}>
                            <View style={styles.gridCol}>
                                <TextInput
                                    label={t.city || 'City'}
                                    value={formik.values.shipping_address.city}
                                    onChangeText={(val) => formik.setFieldValue('shipping_address.city', val)}
                                    mode="outlined"
                                    style={localStyles.input}
                                    outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                    error={formik.touched.shipping_address?.city && !!formik.errors.shipping_address?.city}
                                    dense={true}
                                />
                            </View>
                            <View style={styles.gridCol}>
                                <TextInput
                                    label={t.pincode || 'Pincode'}
                                    value={formik.values.shipping_address.pincode}
                                    onChangeText={(val) => formik.setFieldValue('shipping_address.pincode', val)}
                                    mode="outlined"
                                    style={localStyles.input}
                                    outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                                    keyboardType="numeric"
                                    maxLength={6}
                                    error={formik.touched.shipping_address?.pincode && !!formik.errors.shipping_address?.pincode}
                                    dense={true}
                                />
                            </View>
                        </View>

                        <View style={{ marginBottom: 0 }}>
                            <CustomDropdown
                                label={t.state || 'State'}
                                options={stateOptions}
                                value={formik.values.shipping_address.state}
                                onSelect={(val) => formik.setFieldValue('shipping_address.state', val)}
                                placeholder={t.select_state || 'Select State'}
                                searchable
                                dense={true}
                                containerStyle={{ marginVertical: 0, width: '100%' }}
                                style={{ height: 38, width: '100%' }}
                                error={formik.touched.shipping_address?.state && formik.errors.shipping_address?.state ? String(formik.errors.shipping_address.state) : undefined}
                            />
                        </View>

                        <TextInput
                            label={t.phone_no || 'Phone Number'}
                            value={formik.values.shipping_address.phone_no}
                            onChangeText={(val) => formik.setFieldValue('shipping_address.phone_no', val)}
                            mode="outlined"
                            style={localStyles.input}
                            outlineStyle={{ borderRadius: 10, borderColor: '#E2E8F0' }}
                            keyboardType="phone-pad"
                            maxLength={10}
                            dense={true}
                        />
                    </View>

                    {/* Confirmation Dialog for empty items */}
                    {confirmVisible && (
                        <Surface style={[styles.card, { marginTop: 20, padding: 16, borderLeftWidth: 4, borderLeftColor: theme.colors.error }]}>
                            <Text style={{ fontSize: 16, fontWeight: 'bold', color: theme.colors.error, marginBottom: 8 }}>
                                {te.warning || 'Warning'}
                            </Text>
                            <Text style={{ marginBottom: 16 }}>
                                {te.no_items_convert_msg || 'There are no items available. Are you sure you want to convert to PO?'}
                            </Text>
                            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 12 }}>
                                <Button mode="outlined" onPress={() => setConfirmVisible(false)}>{c.cancel || 'Cancel'}</Button>
                                <Button mode="contained" onPress={() => handleFinalSubmit(true)}>{c.confirm || 'Confirm'}</Button>
                            </View>
                        </Surface>
                    )}
                </ScrollView>
            </PageContainer>
        </PermissionGuard>
    );
};

const localStyles = StyleSheet.create({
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

export default ConvertToPOScreen;
