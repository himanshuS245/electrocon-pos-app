import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import Toast from 'react-native-toast-message';
import { TextInput, Divider } from 'react-native-paper';

import { AppText as Text } from '@components/AppText';
import BottomModal from '@components/BottomModal';
import CustomDropdown from '@components/CustomDropdown';
import InputNumber from '@components/InputNumber';
import { theme } from '@theme';
import { AppDispatch, currentScreenLangData, userTheme, fetchCustomerAddresses, fetchStoreLocationsByStoreId, fetchStates, selectStates } from '@store';
import useGSTINVerifier from '../../../hooks/useGSTINVerifier';
import { generateEinvoiceAction } from '../salesOrderSlice';
import { Utils } from '@services';

interface GenerateEinvoiceModalProps {
    visible: boolean;
    onHide: () => void;
    sales_order: any;
    eInvoiceCreationType: number; // 1: E-Invoice, 2: E-Invoice + E-Way Bill
    onSuccess: () => void;
}

const GenerateEinvoiceModal: React.FC<GenerateEinvoiceModalProps> = ({
    visible,
    onHide,
    sales_order,
    eInvoiceCreationType,
    onSuccess,
}) => {
    const dispatch = useDispatch<AppDispatch>();
    const selectedTheme = useSelector(userTheme);
    const t = useSelector(currentScreenLangData('sales')) || {} as any;
    const c = useSelector(currentScreenLangData('common')) || {} as any;

    const [step, setStep] = useState(1);
    const [activeTab, setActiveTab] = useState<'customer' | 'store'>('customer');
    const [fetching, setFetching] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const timeoutsRef = useRef<any[]>([]);

    const billingGstinVerifier = useGSTINVerifier();
    const shippingGstinVerifier = useGSTINVerifier();
    const storeGstinVerifier = useGSTINVerifier();
    const dispatchGstinVerifier = useGSTINVerifier();

    const statesList = useSelector(selectStates) || [];
    const stateOptions = useMemo(() => statesList.map((s: any) => ({ label: s.label, value: s.value })), [statesList]);

    const validationSchema = useMemo(() => {
        return Yup.object().shape({
            transaction_type: Yup.number().required('Required'),
            billing_street: Yup.string().required('Required'),
            billing_state: Yup.string().required('Required'),
            billing_city: Yup.string().required('Required'),
            billing_pincode: Yup.string().required('Required'),
            shipping_street: Yup.string().required('Required'),
            shipping_state: Yup.string().required('Required'),
            shipping_city: Yup.string().required('Required'),
            shipping_pincode: Yup.string().required('Required'),
            store_line1: Yup.string().required('Required'),
            store_state: Yup.string().required('Required'),
            store_city: Yup.string().required('Required'),
            store_zipcode: Yup.string().required('Required'),
            dispatch_line1: Yup.string().required('Required'),
            dispatch_state: Yup.string().required('Required'),
            dispatch_city: Yup.string().required('Required'),
            dispatch_zipcode: Yup.string().required('Required'),
            billing_gstin: Yup.string()
                .matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$|^[0-9]{2}[A-Z0-9]{13}$/, 'Invalid GSTIN format')
                .required('Required'),
            shipping_gstin: Yup.string()
                .matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$|^[0-9]{2}[A-Z0-9]{13}$/, 'Invalid GSTIN format')
                .required('Required'),
            store_gstin: Yup.string()
                .matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$|^[0-9]{2}[A-Z0-9]{13}$/, 'Invalid GSTIN format')
                .required('Required'),
            dispatch_gstin: Yup.string()
                .matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$|^[0-9]{2}[A-Z0-9]{13}$/, 'Invalid GSTIN format')
                .required('Required'),
            vehNo: eInvoiceCreationType === 2 ? Yup.string().required('Required') : Yup.string().notRequired(),
            distanceKm: eInvoiceCreationType === 2
                ? Yup.string()
                    .required('Required')
                    .test('is-number', 'Must be a number', (val) => !val || !isNaN(Number(val)))
                : Yup.string().notRequired(),
        });
    }, [eInvoiceCreationType]);

    const formik = useFormik({
        initialValues: {
            transaction_type: 0,
            billing_street: '',
            billing_street_line2: '',
            billing_city: '',
            billing_state: '',
            billing_pincode: '',
            shipping_street: '',
            shipping_street_line2: '',
            shipping_city: '',
            shipping_state: '',
            shipping_pincode: '',
            store_line1: '',
            store_line2: '',
            store_city: '',
            store_state: '',
            store_zipcode: '',
            dispatch_line1: '',
            dispatch_line2: '',
            dispatch_city: '',
            dispatch_state: '',
            dispatch_zipcode: '',
            billing_gstin: '',
            shipping_gstin: '',
            store_gstin: '',
            dispatch_gstin: '',
            vehNo: '',
            distanceKm: '',
        },
        validationSchema,
        onSubmit: async (values) => {
            setSubmitting(true);
            try {
                const payloadData = {
                    eInvoiceCreationType,
                    vehNo: eInvoiceCreationType === 2 ? values.vehNo : '',
                    distanceKm: eInvoiceCreationType === 2 ? values.distanceKm : '',
                    transaction_type: values.transaction_type,
                    billing_street: values.billing_street,
                    billing_street_line2: values.billing_street_line2,
                    billing_city: values.billing_city,
                    billing_state: values.billing_state,
                    billing_pincode: values.billing_pincode,
                    shipping_street: values.shipping_street,
                    shipping_street_line2: values.shipping_street_line2,
                    shipping_city: values.shipping_city,
                    shipping_state: values.shipping_state,
                    shipping_pincode: values.shipping_pincode,
                    store_line1: values.store_line1,
                    store_line2: values.store_line2,
                    store_city: values.store_city,
                    store_state: values.store_state,
                    store_zipcode: values.store_zipcode,
                    dispatch_line1: values.dispatch_line1,
                    dispatch_line2: values.dispatch_line2,
                    dispatch_city: values.dispatch_city,
                    dispatch_state: values.dispatch_state,
                    dispatch_zipcode: values.dispatch_zipcode,
                    billing_gstin: values.billing_gstin,
                    shipping_gstin: values.shipping_gstin,
                    store_gstin: values.store_gstin,
                    dispatch_gstin: values.dispatch_gstin,
                };

                const res: any = await dispatch(
                    generateEinvoiceAction({
                        so_id: sales_order.so_id,
                        data: payloadData,
                    })
                );
                // console.log(res.meta.arg.data, "res");

                if (generateEinvoiceAction.fulfilled.match(res)) {
                    Toast.show({
                        type: 'success',
                        text1: eInvoiceCreationType === 2
                            ? 'E-Invoice with E-Way Bill generated successfully'
                            : 'E-Invoice generated successfully',
                    });
                    onSuccess();
                    onHide();
                } else {
                    Toast.show({
                        type: 'error',
                        text1: res.payload || 'Failed to generate E-Invoice',
                    });
                }
            } catch (error: any) {
                Toast.show({
                    type: 'error',
                    text1: error.message || 'Failed to generate E-Invoice',
                });
            } finally {
                setSubmitting(false);
            }
        },
    });

    const loadAddresses = useCallback(async () => {
        if (!sales_order) return;
        setFetching(true);
        try {
            const custId = sales_order.customer_id;
            const storeId = sales_order.store_id;

            const custRes: any = await dispatch(fetchCustomerAddresses(custId));
            const storeRes: any = await dispatch(fetchStoreLocationsByStoreId({ id: storeId }));

            const custAddresses = custRes.payload?.data || [];
            const storeLocations = storeRes.payload?.data || [];

            const custBilling = custAddresses.find((a: any) => a.is_default === 1 && a.type === 'billing') || {};
            const custShipping = custAddresses.find((a: any) => a.is_default === 1 && a.type === 'shipping') || {};

            const storeBilling = storeLocations.find((a: any) => a.is_default === 1 && a.type === 'billing') || {};
            const storeShipping = storeLocations.find((a: any) => a.is_default === 1 && a.type === 'shipping') || {};

            formik.setValues({
                transaction_type: 0,
                billing_street: custBilling.street || '',
                billing_street_line2: custBilling.street_line2 || '',
                billing_state: custBilling.state || '',
                billing_city: custBilling.city || '',
                billing_pincode: custBilling.pincode?.toString() || '',

                shipping_street: custShipping.street || '',
                shipping_street_line2: custShipping.street_line2 || '',
                shipping_state: custShipping.state || '',
                shipping_city: custShipping.city || '',
                shipping_pincode: custShipping.pincode?.toString() || '',

                store_line1: storeBilling.line1 || '',
                store_line2: storeBilling.line2 || '',
                store_state: storeBilling.state || '',
                store_city: storeBilling.city || '',
                store_zipcode: storeBilling.zipcode?.toString() || storeBilling.pincode?.toString() || '',

                dispatch_line1: storeShipping.line1 || '',
                dispatch_line2: storeShipping.line2 || '',
                dispatch_state: storeShipping.state || '',
                dispatch_city: storeShipping.city || '',
                dispatch_zipcode: storeShipping.zipcode?.toString() || storeShipping.pincode?.toString() || '',

                billing_gstin: sales_order.customer_gstin || '',
                shipping_gstin: sales_order.customer_gstin || '',
                store_gstin: sales_order.store_gstin || '',
                dispatch_gstin: sales_order.store_gstin || '',
                vehNo: '',
                distanceKm: '',
            });

            // Trigger initial GSTIN verification with staggered delays to prevent concurrent database writes / token collision
            if (sales_order.customer_gstin) {
                billingGstinVerifier.verifyGSTIN(sales_order.customer_gstin);
                const t1 = setTimeout(() => {
                    shippingGstinVerifier.verifyGSTIN(sales_order.customer_gstin);
                }, 500);
                timeoutsRef.current.push(t1);
            }
            if (sales_order.store_gstin) {
                const t2 = setTimeout(() => {
                    storeGstinVerifier.verifyGSTIN(sales_order.store_gstin);
                }, 1000);
                const t3 = setTimeout(() => {
                    dispatchGstinVerifier.verifyGSTIN(sales_order.store_gstin);
                }, 1500);
                timeoutsRef.current.push(t2, t3);
            }
        } catch (error) {
            console.error('Error fetching addresses: ', error);
            Toast.show({ type: 'error', text1: 'Failed to fetch addresses' });
        } finally {
            setFetching(false);
        }
    }, [sales_order, dispatch]);

    useEffect(() => {
        if (visible && sales_order) {
            setStep(1);
            setActiveTab('customer');
            loadAddresses();
            dispatch(fetchStates());
        } else {
            formik.resetForm();
            billingGstinVerifier.resetVerification();
            shippingGstinVerifier.resetVerification();
            storeGstinVerifier.resetVerification();
            dispatchGstinVerifier.resetVerification();
            // Clear staggered timeouts when modal is hidden
            timeoutsRef.current.forEach(clearTimeout);
            timeoutsRef.current = [];
        }
    }, [visible, sales_order]);

    useEffect(() => {
        return () => {
            timeoutsRef.current.forEach(clearTimeout);
        };
    }, []);

    const handleNextStep = async () => {
        const errors = await formik.validateForm();
        const requiredFields = [
            'billing_street',
            'billing_state',
            'billing_city',
            'billing_pincode',
            'billing_gstin',
            'shipping_street',
            'shipping_state',
            'shipping_city',
            'shipping_pincode',
            'shipping_gstin',
            'store_line1',
            'store_state',
            'store_city',
            'store_zipcode',
            'store_gstin',
            'dispatch_line1',
            'dispatch_state',
            'dispatch_city',
            'dispatch_zipcode',
            'dispatch_gstin',
        ];

        const hasAddressErrors = requiredFields.some((field) => errors[field as keyof typeof errors]);

        if (hasAddressErrors) {
            const touchedFields = requiredFields.reduce((acc: any, field) => {
                acc[field] = true;
                return acc;
            }, {});
            formik.setTouched(touchedFields);
            Toast.show({ type: 'error', text1: 'Please fill all required address details' });
            return;
        }

        if (
            billingGstinVerifier.gstinValidating ||
            shippingGstinVerifier.gstinValidating ||
            storeGstinVerifier.gstinValidating ||
            dispatchGstinVerifier.gstinValidating
        ) {
            Toast.show({ type: 'info', text1: 'GSTIN verification in progress. Please wait.' });
            return;
        }

        const checkFailed = (verifier: any) => verifier.gstinChecked && !verifier.gstinVerified;

        if (
            checkFailed(billingGstinVerifier) ||
            checkFailed(shippingGstinVerifier) ||
            checkFailed(storeGstinVerifier) ||
            checkFailed(dispatchGstinVerifier)
        ) {
            Toast.show({ type: 'error', text1: 'One or more GSTINs failed verification. Please enter valid GSTINs.' });
            return;
        }

        setStep(2);
    };

    const handleGSTINChange = (val: string, gstinKey: string, verifier: any) => {
        const upperVal = val.toUpperCase();
        formik.setFieldValue(gstinKey, upperVal);
        if (upperVal.length === 15) {
            verifier.verifyGSTIN(upperVal);
        } else {
            verifier.setGstinVerified(false);
            verifier.setGstinChecked(false);
        }
    };

    const renderAddressFields = (
        title: string,
        streetKey: string,
        line2Key: string,
        cityKey: string,
        stateKey: string,
        pincodeKey: string,
        gstinKey: string,
        verifier: any
    ) => {
        const isTouched = (key: string) => formik.touched[key as keyof typeof formik.touched];
        const hasError = (key: string) => formik.errors[key as keyof typeof formik.errors];

        return (
            <View style={localStyles.addressSection}>
                <Text style={localStyles.sectionTitle}>{title}</Text>

                <TextInput
                    label="Street Line 1 *"
                    value={formik.values[streetKey as keyof typeof formik.values] as string}
                    onChangeText={(val) => formik.setFieldValue(streetKey, val)}
                    mode="outlined"
                    style={localStyles.input}
                    outlineStyle={{ borderRadius: 8 }}
                    error={isTouched(streetKey) && !!hasError(streetKey)}
                />

                <TextInput
                    label="Street Line 2"
                    value={formik.values[line2Key as keyof typeof formik.values] as string}
                    onChangeText={(val) => formik.setFieldValue(line2Key, val)}
                    mode="outlined"
                    style={localStyles.input}
                    outlineStyle={{ borderRadius: 8 }}
                />

                <View style={localStyles.gridRow}>
                    <View style={localStyles.gridCol}>
                        <TextInput
                            label="City *"
                            value={formik.values[cityKey as keyof typeof formik.values] as string}
                            onChangeText={(val) => formik.setFieldValue(cityKey, val)}
                            mode="outlined"
                            style={localStyles.input}
                            outlineStyle={{ borderRadius: 8 }}
                            error={isTouched(cityKey) && !!hasError(cityKey)}
                        />
                    </View>
                    <View style={localStyles.gridCol}>
                        <TextInput
                            label="Pincode *"
                            value={formik.values[pincodeKey as keyof typeof formik.values] as string}
                            onChangeText={(val) => formik.setFieldValue(pincodeKey, val)}
                            mode="outlined"
                            keyboardType="numeric"
                            maxLength={6}
                            style={localStyles.input}
                            outlineStyle={{ borderRadius: 8 }}
                            error={isTouched(pincodeKey) && !!hasError(pincodeKey)}
                        />
                    </View>
                </View>

                <View style={{ marginBottom: 12 }}>
                    <Text style={localStyles.dropdownLabel}>State *</Text>
                    <CustomDropdown
                        options={stateOptions}
                        value={formik.values[stateKey as keyof typeof formik.values]}
                        onSelect={(val) => formik.setFieldValue(stateKey, val)}
                        placeholder="Select State"
                        searchable
                        error={isTouched(stateKey) && hasError(stateKey) ? String(hasError(stateKey)) : undefined}
                    />
                </View>

                <View style={{ marginBottom: 8 }}>
                    <TextInput
                        label="GSTIN *"
                        value={formik.values[gstinKey as keyof typeof formik.values] as string}
                        onChangeText={(val) => handleGSTINChange(val, gstinKey, verifier)}
                        mode="outlined"
                        style={localStyles.input}
                        outlineStyle={{ borderRadius: 8 }}
                        maxLength={15}
                        error={isTouched(gstinKey) && !!hasError(gstinKey)}
                        right={
                            verifier.gstinValidating ? (
                                <TextInput.Icon icon={() => <ActivityIndicator size="small" color={selectedTheme.primary} />} />
                            ) : null
                        }
                    />
                    {verifier.gstinChecked && verifier.gstinVerified && (
                        <Text style={localStyles.verifiedText}>GSTIN verified successfully</Text>
                    )}
                    {verifier.gstinChecked && !verifier.gstinVerified && (
                        <Text style={localStyles.errorText}>GSTIN verification failed</Text>
                    )}
                </View>
            </View>
        );
    };

    const renderStep1 = () => {
        return (
            <View>
                {/* Custom Tab Switcher */}
                <View style={localStyles.tabContainer}>
                    <TouchableOpacity
                        style={[
                            localStyles.tabButton,
                            activeTab === 'customer' && { borderBottomColor: selectedTheme.primary },
                        ]}
                        onPress={() => setActiveTab('customer')}
                    >
                        <Text
                            style={[
                                localStyles.tabText,
                                activeTab === 'customer' && { color: selectedTheme.primary, fontWeight: '700' },
                            ]}
                        >
                            Customer Details
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[
                            localStyles.tabButton,
                            activeTab === 'store' && { borderBottomColor: selectedTheme.primary },
                        ]}
                        onPress={() => setActiveTab('store')}
                    >
                        <Text
                            style={[
                                localStyles.tabText,
                                activeTab === 'store' && { color: selectedTheme.primary, fontWeight: '700' },
                            ]}
                        >
                            Store Details
                        </Text>
                    </TouchableOpacity>
                </View>

                {activeTab === 'customer' ? (
                    <View>
                        {renderAddressFields(
                            'Billing Address',
                            'billing_street',
                            'billing_street_line2',
                            'billing_city',
                            'billing_state',
                            'billing_pincode',
                            'billing_gstin',
                            billingGstinVerifier
                        )}
                        <Divider style={localStyles.divider} />
                        {renderAddressFields(
                            'Shipping Address',
                            'shipping_street',
                            'shipping_street_line2',
                            'shipping_city',
                            'shipping_state',
                            'shipping_pincode',
                            'shipping_gstin',
                            shippingGstinVerifier
                        )}
                    </View>
                ) : (
                    <View>
                        {renderAddressFields(
                            'Billing Address',
                            'store_line1',
                            'store_line2',
                            'store_city',
                            'store_state',
                            'store_zipcode',
                            'store_gstin',
                            storeGstinVerifier
                        )}
                        <Divider style={localStyles.divider} />
                        {renderAddressFields(
                            'Shipping Address',
                            'dispatch_line1',
                            'dispatch_line2',
                            'dispatch_city',
                            'dispatch_state',
                            'dispatch_zipcode',
                            'dispatch_gstin',
                            dispatchGstinVerifier
                        )}
                    </View>
                )}
            </View>
        );
    };

    const renderStep2 = () => {
        return (
            <View style={{ gap: 16 }}>
                <View style={{ marginBottom: 8 }}>
                    <CustomDropdown
                        label="Transaction Type *"
                        placeholder="Select Transaction Type"
                        options={[
                            { label: 'Regular', value: 0 },
                            { label: 'Bill To - Ship To', value: 1 },
                            { label: 'Bill From - Ship From', value: 2 },
                        ]}
                        value={formik.values.transaction_type}
                        onSelect={(val) => formik.setFieldValue('transaction_type', val)}
                    />
                </View>

                {eInvoiceCreationType === 2 && (
                    <View style={{ gap: 16 }}>
                        <TextInput
                            label="Vehicle Number *"
                            value={formik.values.vehNo}
                            onChangeText={(val) => formik.setFieldValue('vehNo', val)}
                            placeholder="e.g. MH01AB1234"
                            autoCapitalize="characters"
                            mode="outlined"
                            style={{ backgroundColor: '#fff' }}
                            outlineStyle={{ borderRadius: 8 }}
                            error={formik.touched.vehNo && !!formik.errors.vehNo}
                        />
                        {formik.touched.vehNo && formik.errors.vehNo ? (
                            <Text style={localStyles.errorText}>{formik.errors.vehNo}</Text>
                        ) : null}

                        <InputNumber
                            label="Distance (KM) *"
                            value={formik.values.distanceKm}
                            onChangeText={(val) => formik.setFieldValue('distanceKm', val)}
                            placeholder="e.g. 150"
                            error={formik.touched.distanceKm && !!formik.errors.distanceKm}
                        />
                        {formik.touched.distanceKm && formik.errors.distanceKm ? (
                            <Text style={localStyles.errorText}>{formik.errors.distanceKm}</Text>
                        ) : null}
                    </View>
                )}
            </View>
        );
    };

    const renderFooter = () => {
        if (step === 1) {
            return (
                <View style={localStyles.footer}>
                    <TouchableOpacity style={[localStyles.btn, localStyles.btnCancel]} onPress={onHide}>
                        <Text style={localStyles.btnCancelText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[localStyles.btn, localStyles.btnSubmit, { backgroundColor: selectedTheme.primary }]}
                        onPress={handleNextStep}
                    >
                        <Text style={localStyles.btnSubmitText}>Next</Text>
                    </TouchableOpacity>
                </View>
            );
        }

        return (
            <View style={localStyles.footer}>
                <TouchableOpacity style={[localStyles.btn, localStyles.btnCancel]} onPress={() => setStep(1)} disabled={submitting}>
                    <Text style={localStyles.btnCancelText}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[localStyles.btn, localStyles.btnSubmit, { backgroundColor: selectedTheme.primary }]}
                    onPress={() => formik.handleSubmit()}
                    disabled={submitting}
                >
                    {submitting ? (
                        <ActivityIndicator color="#fff" size="small" />
                    ) : (
                        <Text style={localStyles.btnSubmitText}>Generate</Text>
                    )}
                </TouchableOpacity>
            </View>
        );
    };

    return (
        <BottomModal
            visible={visible}
            onHide={onHide}
            title={eInvoiceCreationType === 2 ? 'Generate E-Invoice & E-Way Bill' : 'Generate E-Invoice'}
            showFooter={false} // Use our custom footer with back button support
        >
            {fetching ? (
                <View style={{ padding: 40, alignItems: 'center' }}>
                    <ActivityIndicator size="large" color={selectedTheme.primary} />
                    <Text style={{ marginTop: 12, color: '#64748B' }}>Loading Addresses...</Text>
                </View>
            ) : (
                <View style={{ flex: 1 }}>
                    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                        {step === 1 ? renderStep1() : renderStep2()}
                    </ScrollView>
                    {renderFooter()}
                </View>
            )}
        </BottomModal>
    );
};

const localStyles = StyleSheet.create({
    tabContainer: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
        marginBottom: 16,
    },
    tabButton: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        borderBottomWidth: 2,
        borderBottomColor: 'transparent',
    },
    tabText: {
        fontSize: 14,
        color: '#64748B',
    },
    addressSection: {
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: '#334155',
        marginBottom: 12,
    },
    input: {
        marginBottom: 12,
        backgroundColor: '#fff',
    },
    dropdownLabel: {
        fontSize: 13,
        color: '#475569',
        fontWeight: '600',
        marginBottom: 6,
    },
    gridRow: {
        flexDirection: 'row',
        gap: 12,
    },
    gridCol: {
        flex: 1,
    },
    divider: {
        marginVertical: 16,
        backgroundColor: '#E2E8F0',
    },
    verifiedText: {
        color: '#10B981',
        fontSize: 12,
        marginTop: -8,
        marginBottom: 8,
        marginLeft: 4,
        fontWeight: 'bold',
    },
    errorText: {
        color: theme.colors.error,
        fontSize: 12,
        marginTop: 4,
        marginBottom: 8,
        marginLeft: 4,
    },
    footer: {
        flexDirection: 'row',
        gap: 12,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#E2E8F0',
        marginTop: 16,
    },
    btn: {
        flex: 1,
        height: 48,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    btnCancel: {
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.outline,
    },
    btnSubmit: {
        backgroundColor: theme.colors.primary,
    },
    btnCancelText: {
        color: theme.colors.onSurface,
        fontWeight: '600',
        fontSize: 15,
    },
    btnSubmitText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 15,
    },
});

export default GenerateEinvoiceModal;
