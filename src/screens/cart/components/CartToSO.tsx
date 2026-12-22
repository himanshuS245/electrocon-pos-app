import React, { useEffect, useRef, useState, useMemo } from "react";
import { View, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
import { useDispatch, useSelector } from "react-redux";
import { router, useLocalSearchParams } from "expo-router";
import moment from "moment";
import { useFormik } from "formik";
import Toast from "react-native-toast-message";
import { TextInput, Surface, Divider, ActivityIndicator, List } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useCart } from "../useCart";
import { cart_store_items, CartItemDelete, CartSummary, GetCartStoreItems } from "../cartSlice";
import useGSTINVerifier from "@/src/hooks/useGSTINVerifier";
import { Utils } from "@/src/services";
import { AppDispatch, currentScreenLangData, fetchStates, GetConvertedQuantity, getVariantAllowUOM, selectStates, userTheme } from "@/src/store";
import { useSoCart } from "./useSoCart";
import { soSchema } from "@/src/constants/validations";
import { PRICE_TYPE_OPTIONS, DEFAULT_PRICE_TYPE } from "@/src/constants/priceType";
import useAllowNegativeStock from "@/src/hooks/useAllowNegativeStock";
import { AppText as Text } from '@components/AppText';
import PageContainer from '@components/PageContainer';
import CustomDropdown from '@components/CustomDropdown';
import ConfirmDialog from '@components/ConfirmDialog';
import CommonDataTable from '@components/CommonDataTable';
import CartItemCard from './CartItemCard';
import CommonCustomerSearch from '@components/CommonCustomerSearch';
import InputNumber from '@components/InputNumber';
import SimpliDateTimePicker from '@components/SimpliDateTimePicker';
import { inventoryStyles as styles } from '@styles/inventory-styles';
import { theme } from '@theme';
import { fetchCustomerNameSearch, fetchCustomerNumberSearch } from "../../salesOrder/salesOrderSlice";
import { permissionActions, permissionModule } from "@/src/constants/permission-constants";
import PermissionGuard from "@/src/components/PermissionGuard";
import AppSwitch from "@components/AppSwitch";
import { formatSignedRoundOff } from "@/src/helpers/decimalHelper";
import { createDirectSoDraftsFromCart } from "../../salesOrder/salesOrderService";
import ROUTES from "@/src/constants/route-constants";

const initialAddress = {
    street: "",
    street_line2: "",
    city: "",
    pincode: "",
    state: "",
};

// isDraft: Cart -> Direct Sale Draft. Same screen and one customer; the API makes one draft per store.
function CartToSO({ isDraft = false }: { isDraft?: boolean }) {
    const dispatch = useDispatch<AppDispatch>();
    const searchParams = useLocalSearchParams();
    const type = searchParams.type;
    const id = searchParams.id;
    const selectedTheme = useSelector(userTheme);

    const flag = type === "cart";

    // Language and state options
    const t = useSelector(currentScreenLangData("cart"));
    const s = useSelector(currentScreenLangData("sales"));
    const c = useSelector(currentScreenLangData("common"));
    const states = useSelector(selectStates) || [];
    const cartStoreItems = useSelector(cart_store_items);
    const stateOptions = useMemo(() => states.map((state: any) => ({ label: state.label, value: state.value })), [states]);

    // State management
    const allowNegativeStock = useAllowNegativeStock();
    const allowNegativeStockRef = useRef(allowNegativeStock);

    const [stores, setStores] = useState<any[]>([]);
    const [companyStores, setCompanyStores] = useState<any[]>([]);
    const [submitLoading, setSubmitLoading] = useState(false);
    const [confirmConfig, setConfirmConfig] = useState<any>({
        visible: false,
        message: '',
        onConfirm: () => { },
        onCancel: () => { },
        forceItems: []
    });
    const [sameAsBilling, setSameAsBilling] = useState(false);
    const cartProcessedRef = useRef(false);
    const debounceTimerRef = useRef<any>(null);

    // Formik for customer and address management
    const soFormik = useFormik({
        initialValues: {
            so_date: moment().format("YYYY-MM-DD"),
            include_gst: 0,
            phone_no: "",
            customer_name: "",
            gstin: "",
            aadhar_no: "",
            pan_no: "",
            due_date: null,
            price_type: DEFAULT_PRICE_TYPE,
            store_id: null,
            billing_address: { ...initialAddress },
            shipping_address: { ...initialAddress }
        },
        validationSchema: soSchema,
        onSubmit: () => handleSubmit(),
    });

    const isSameState = useMemo(() => {
        return soFormik.values.billing_address?.state && soFormik.values.shipping_address?.state
            ? soFormik.values.billing_address?.state === soFormik.values.shipping_address?.state
            : true;
    }, [soFormik.values.billing_address?.state, soFormik.values.shipping_address?.state]);

    const storeStateMap = useMemo(() => {
        const map: Record<string, string> = {};
        [...(companyStores || []), ...(stores || [])].forEach((st: any) => {
            if (st?.store_id != null && st?.state) {
                map[String(st.store_id)] = st.state;
            }
        });
        return map;
    }, [stores, companyStores]);

    // Use SO cart hook for items management
    const {
        items,
        setItems,
        soSummary,
        setSoSummary,
        calculateSO,
        handleItemChange,
        onRoundOffChange,
        hasValidationError,
        fieldValidationErrors,
        itemPayloadGenerate,
        summaryPayloadGenerate,
        setFieldValidationErrors
    } = useSoCart({
        isSameState,
        includeGst: soFormik.values.include_gst === 1,
        storeStateMap,
        customerState: soFormik.values.shipping_address?.state || soFormik.values.billing_address?.state || "",
    });

    useEffect(() => {
        allowNegativeStockRef.current = allowNegativeStock;
        if (allowNegativeStock && items?.length > 0) {
            setItems((prevItems: any[]) => {
                let changed = false;
                const updated = prevItems.map((item: any) => {
                    if (item.errors?.quantity?.includes?.('Insufficient stock')) {
                        changed = true;
                        const newErrors = { ...item.errors };
                        delete newErrors.quantity;
                        return { ...item, errors: newErrors };
                    }
                    return item;
                });
                return changed ? updated : prevItems;
            });
        }
    }, [allowNegativeStock]);

    useEffect(() => {
        dispatch(fetchStates());
    }, [dispatch]);

    useEffect(() => {
        if (flag && id) {
            dispatch(GetCartStoreItems(id as string));
        }
    }, [flag, id, dispatch]);

    const getAllowUOM = async (variant_id: string) => {
        const res = await dispatch(getVariantAllowUOM(variant_id));
        if (getVariantAllowUOM.fulfilled.match(res)) {
            const data = res?.payload?.data;
            const allowUoms = data.map((uom: any) => ({
                uom_id: uom?.uom_id,
                uom_code: uom?.uom_code,
                uom_name: uom?.uom_name,
                is_decimal_allow: uom?.is_decimal_allow
            }));
            return allowUoms;
        }
        return [];
    }

    useEffect(() => {
        const processCart = async () => {
            if (!cartStoreItems?.stores || cartProcessedRef.current) return;

            const fixedStores = cartStoreItems.stores || [];
            const allCompStores = cartStoreItems.company_stores || [];

            setStores(fixedStores);
            setCompanyStores(allCompStores);
            if (fixedStores.length > 0) {
                soFormik.setFieldValue("store_id", fixedStores[0].store_id);
            }

            const fetchedItems = cartStoreItems.items || [];
            const resolvedItems = await Promise.all(
                fetchedItems.map(async (item: any) => {
                    const allowUoms = await getAllowUOM(item.variant_id);
                    let assignedStoreId = item.store_id;
                    let assignedStoreName = item.store_name;

                    if (!assignedStoreId) {
                        const fixedForComp = fixedStores.find((s: any) => s.company_id === item.company_id);
                        if (fixedForComp) {
                            assignedStoreId = fixedForComp.store_id;
                            assignedStoreName = fixedForComp.store_name;
                        } else {
                            const compStores = allCompStores.filter((s: any) => s.company_id === item.company_id);
                            if (compStores.length > 0) {
                                assignedStoreId = compStores[0].store_id;
                                assignedStoreName = compStores[0].store_name;
                            }
                        }
                    } else if (!assignedStoreName) {
                        const foundStore = (allCompStores || []).find((s: any) => s.store_id === assignedStoreId) ||
                                          (fixedStores || []).find((s: any) => s.store_id === assignedStoreId);
                        if (foundStore) {
                            assignedStoreName = foundStore.store_name;
                        }
                    }

                    return {
                        ...item,
                        store_id: assignedStoreId,
                        store_name: assignedStoreName,
                        store_quantity: Number(item.store_stock_quantity || item.total_quantity || 0).toFixed(2),
                        allowUoms: allowUoms || [],
                    };
                })
            );

            const { updatedItems, summary } = calculateSO(resolvedItems);

            const validatedItems = updatedItems.map(item => {
                if (!item.errors) item.errors = {};
                const convertedQty = parseFloat(item.converted_qty || 0);
                const storeQty = parseFloat(item.store_stock_quantity || item.total_quantity || 0);

                if (item.converted_qty !== undefined && item.converted_qty !== null) {
                    if (!isNaN(convertedQty) && !isNaN(storeQty)) {
                        if (!allowNegativeStockRef.current && convertedQty > storeQty) {
                            item.errors.quantity = 'Insufficient stock: Re-check store quantity';
                        }
                    }
                }
                return item;
            });

            setItems(validatedItems);
            setSoSummary(summary);
            cartProcessedRef.current = true;
        };

        processCart();

        return () => {
            setItems([]);
            setStores([]);
            setCompanyStores([]);
            setSoSummary({
                total: 0,
                gst_amt: 0,
                cgst: 0,
                sgst: 0,
                igst: 0,
                netTotal: 0,
                raw_net_payable: 0,
                round_off: 0,
                is_round_off: true,
                total_taxable_amt: 0
            });
            setFieldValidationErrors({});
            cartProcessedRef.current = false;
        }
    }, [cartStoreItems]);

    useEffect(() => {
        if (items.length > 0) {
            const { updatedItems, summary } = calculateSO(items);
            setItems(updatedItems);
            setSoSummary(summary);
        }
    }, [isSameState, calculateSO]);

    const { onSoCreate } = useCart({
        showToast: (config: { text1: string, type: 'success' | 'error' | 'info' }) => Toast.show(config),
        setConfirmConfig,
        setSoVisible: () => { },
        setSubmitLoading,
    });

    const handleGetConvertedQTY = async ({ item, uomID, physicalQty }: any) => {
        const variantId = item?.variant_id;
        const uom_id = uomID ?? item?.uom_id;
        const phy_qty = physicalQty ?? item?.quantity;

        if (!uom_id || !phy_qty || !variantId || phy_qty <= 0) {
            return;
        }

        const payload = {
            quantity: phy_qty,
            variant_id: variantId
        };

        const res = await dispatch(GetConvertedQuantity({ id: uom_id, data: payload }) as any);
        if (GetConvertedQuantity.fulfilled.match(res)) {
            const convertedQTY = res.payload?.data?.quantity;
            if (convertedQTY === undefined) return;

            setItems((prevItems: any[]) => {
                return prevItems.map((it: any) => {
                    if (it.cart_items_id === item.cart_items_id) {
                        const updatedItem = { ...it, converted_qty: convertedQTY };
                        if (!updatedItem.errors) updatedItem.errors = {};

                        const storeQty = parseFloat(updatedItem.store_stock_quantity || updatedItem.total_quantity || 0);
                        if (!allowNegativeStockRef.current && convertedQTY > storeQty) {
                            updatedItem.errors.quantity = `Insufficient stock: Re-check store quantity`;
                        } else {
                            delete updatedItem.errors.quantity;
                        }
                        return updatedItem;
                    }
                    return it;
                });
            });
        }
    };

    const debounceGetConvertedQTY = (args: any) => {
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = setTimeout(() => {
            handleGetConvertedQTY(args);
        }, 300);
    };

    const handleSubmit = async (shouldFinalize = false) => {
        if (!items || items.length === 0) {
            Toast.show({ type: 'warn', text1: 'Validation Error', text2: 'Please add at least one item to create Sales Order.' });
            return;
        }

        if (hasValidationError) {
            Toast.show({ type: 'error', text1: 'Validation Error', text2: 'Please fix all item errors before submitting.' });
            return;
        }

        const hasInvalidQty = items.some(item => !item.quantity || item.quantity <= 0);
        if (hasInvalidQty) {
            Toast.show({ type: 'error', text1: 'Validation Error', text2: 'All items must have quantity greater than 0.' });
            return;
        }

        const hasStockError = !allowNegativeStockRef.current && items.some(item => item.errors?.quantity?.includes?.('Insufficient stock'));
        if (hasStockError) {
            Toast.show({ type: 'error', text1: 'Validation Error', text2: 'Some items exceed available store stock. Please adjust quantities.' });
            return;
        }

        setSubmitLoading(true);

        try {
            const itemsPayload = itemPayloadGenerate(items);
            const summaryPayload = summaryPayloadGenerate(soSummary);

            const payload = {
                ...soFormik.values,
                due_date: soFormik.values.due_date ? Utils.DateFormate(soFormik.values.due_date, "YYYY-MM-DD") : null,
                ...summaryPayload,
                items: itemsPayload,
                store_ids: stores.map(store => store?.store_id),
                cart_token_id: cartStoreItems?.cart_token_id,
                cart_id: id,
                is_finalize: shouldFinalize ? 1 : 0
            };

            if (isDraft) {
                const res = await createDirectSoDraftsFromCart(String(id), payload);
                const numbers = (res?.data?.drafts || []).map((d: any) => d.draft_number).join(", ");
                Toast.show({ type: 'success', text1: t.drafts_created || 'Direct Sale Draft created', text2: numbers });
                router.replace(ROUTES.MAIN.DIRECT_SALE_DRAFTS as any);
            } else {
                await onSoCreate(payload, id, flag);
            }
        } catch (err: any) {
            Toast.show({ type: 'error', text1: 'Error', text2: err.message || 'An error occurred' });
        } finally {
            setSubmitLoading(false);
        }
    };

    const { gstinValidating, gstinVerified, gstinChecked, verifyGSTIN, resetVerification } = useGSTINVerifier();

    const handleGSTChange = (val: string) => {
        const value = val.toUpperCase();
        verifyGSTIN(value);
        soFormik.setFieldValue("gstin", value);
    };

    const handleItemDelete = async (cart_items_id: any) => {
        const findItem = items.find(item => item.cart_items_id === cart_items_id);
        let res: any = await dispatch(CartItemDelete(cart_items_id));
        if (CartItemDelete.fulfilled.match(res)) {
            const updatedItems = items.filter(item => item.cart_items_id !== cart_items_id);
            const updatedErrors: any = { ...fieldValidationErrors };
            delete updatedErrors[`${findItem?.variant_id}_price`];
            delete updatedErrors[`${findItem?.variant_id}_quantity`];
            delete updatedErrors[`${findItem?.variant_id}_uom_id`];
            setFieldValidationErrors(updatedErrors);

            const { updatedItems: calcItems, summary } = calculateSO(updatedItems);
            setItems(calcItems);
            setSoSummary(summary);

            Toast.show({ type: 'success', text1: 'Success', text2: 'Item removed successfully' });
            let payload = {
                total_gst_amt: summary.gst_amt,
                total_price: summary.total,
                cart_net_payable: summary.raw_net_payable ?? summary.netTotal
            }
            await dispatch(CartSummary({ id: (Array.isArray(id) ? id[0] : id) || '', data: payload }));
        } else {
            const errorMessage = res.payload && typeof res.payload === 'object' ? res.payload?.message || res.payload?.error : res.payload || "Failed to delete item";
            Toast.show({ type: 'error', text1: 'Error', text2: errorMessage });
        }
    };

    const applySuggestionToForm = (obj: any) => {
        if (!obj || typeof obj === "string") return;
        soFormik.setFieldValue("customer_name", obj.customer_name ?? "");
        soFormik.setFieldValue("include_gst", Number(obj.include_gst) === 1 ? 1 : 0);
        soFormik.setFieldValue("phone_no", obj.phone_no ?? obj.phone ?? "");
        if (obj?.gstin) handleGSTChange(obj.gstin);
        soFormik.setFieldValue("aadhar_no", obj.aadhar_no ?? "");
        soFormik.setFieldValue("pan_no", obj.pan_no ?? "");

        const billing = obj.billing_address ?? obj.address ?? (obj.street ? {
            street: obj.street || "",
            street_line2: obj.street_line2 || "",
            city: obj.city || "",
            pincode: obj.pincode ? String(obj.pincode) : "",
            state: obj.state || "",
        } : initialAddress);

        const shipping = obj.shipping_address ?? obj.address ?? billing ?? initialAddress;
        soFormik.setFieldValue("billing_address", billing);
        soFormik.setFieldValue("shipping_address", shipping);
    };

    useEffect(() => {
        if (sameAsBilling) soFormik.setFieldValue("shipping_address", { ...soFormik.values.billing_address });
    }, [sameAsBilling, soFormik.values.billing_address]);

    const renderHeaderActions = () => {
        const isSubmitDisabled = submitLoading || items.length === 0 || !soFormik.values.customer_name?.trim() || !soFormik.values.phone_no?.trim();
        return (
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <TouchableOpacity 
                    onPress={() => handleSubmit(false)} 
                    disabled={isSubmitDisabled}
                    style={[styles.headerRightBtn, { backgroundColor: isSubmitDisabled ? '#E2E8F0' : selectedTheme.primary }]}
                >
                    <Text style={[styles.headerRightBtnText, { color: isSubmitDisabled ? '#94A3B8' : '#fff' }]}>
                        {isDraft ? (t.create_draft || 'Create Draft') : (s.submit || 'Submit')}
                    </Text>
                </TouchableOpacity>
                {!isDraft && <TouchableOpacity 
                    onPress={() => handleSubmit(true)} 
                    disabled={isSubmitDisabled}
                    style={[styles.headerRightBtn, { backgroundColor: isSubmitDisabled ? '#E2E8F0' : selectedTheme.primary }]}
                >
                    <Text style={[styles.headerRightBtnText, { color: isSubmitDisabled ? '#94A3B8' : '#fff' }]}>
                        {s.submit_finalize || 'Submit & Finalize'}
                    </Text>
                </TouchableOpacity>}
            </View>
        );
    };

    const renderHeader = () => (
        <View style={styles.formContent}>
            {/* Store Card */}
            {stores.length > 0 && (
                <Surface style={styles.card} elevation={1}>
                    <Text style={styles.sectionTitle}>{s.store || 'Store'}</Text>
                    {stores.map((store, index) => (
                        <View key={index} style={styles.addressCard}>
                            <Text style={[styles.addressText, { fontWeight: '700', marginBottom: 4 }]}>{store.store_name}</Text>
                            <Text style={styles.addressText}>{store.line1}</Text>
                            {store.line2 && <Text style={styles.addressText}>{store.line2}</Text>}
                            <Text style={styles.addressText}>{store.city} - {store.zipcode}</Text>
                            <Text style={styles.addressText}>{store.state}</Text>
                            <Text style={styles.addressText}>{s.phone_number}: {store.phone_no}</Text>
                        </View>
                    ))}
                </Surface>
            )}

            {/* Customer Details - Collapsible */}
            <List.Accordion
                title={s.customer_details || 'Customer Details'}
                left={props => <MaterialCommunityIcons {...props} name="account-tie" size={24} color={selectedTheme.primary} />}
                style={styles.accordion}
                titleStyle={styles.cardTitle}
            >
                <View style={styles.accordionCollapsibleContent}>
                    <Surface style={styles.nestedCardFullWidth} elevation={1}>
                        <CommonCustomerSearch
                            label={s.customer_name || 'Customer Name'}
                            value={soFormik.values.customer_name}
                            onChange={(val) => soFormik.setFieldValue('customer_name', val)}
                            onSelect={applySuggestionToForm}
                            searchType="name"
                            searchByNameAction={fetchCustomerNameSearch}
                            placeholder={s.search_by_customer || 'Search by Name'}
                            error={soFormik.touched.customer_name && soFormik.errors.customer_name ? String(soFormik.errors.customer_name) : undefined}
                            t={s}
                            dense={true}
                        />
                        <CommonCustomerSearch
                            label={s.customer_no || 'Phone Number'}
                            value={soFormik.values.phone_no}
                            onChange={(val) => soFormik.setFieldValue('phone_no', val)}
                            onSelect={applySuggestionToForm}
                            searchType="phone"
                            searchByPhoneAction={fetchCustomerNumberSearch}
                            placeholder={s.enter_customer_no || 'Search by Phone'}
                            error={soFormik.touched.phone_no && soFormik.errors.phone_no ? String(soFormik.errors.phone_no) : undefined}
                            t={s}
                            maxLength={10}
                            dense={true}
                        />

                        <View style={localStyles.inputContainer}>
                            <TextInput
                                label={s.gstin || 'GSTIN'}
                                value={soFormik.values.gstin}
                                onChangeText={handleGSTChange}
                                mode="outlined"
                                dense={true}
                                style={[styles.input, { height: 38, backgroundColor: '#fff' }]}
                                outlineStyle={{ borderRadius: 10 }}
                                right={gstinValidating ? <TextInput.Icon icon={() => <ActivityIndicator size="small" color={theme.colors.primary} />} /> : null}
                            />
                            {soFormik.values.gstin && !gstinValidating && gstinChecked && gstinVerified === true && <Text style={localStyles.verifiedText}>Verified</Text>}
                            {soFormik.values.gstin && !gstinValidating && gstinChecked && gstinVerified === false && <Text style={localStyles.unverifiedText}>Verification Failed</Text>}
                        </View>

                        <TextInput
                            label={s.pan_no || 'PAN No'}
                            value={soFormik.values.pan_no}
                            onChangeText={(val) => soFormik.setFieldValue('pan_no', val.toUpperCase())}
                            mode="outlined"
                            dense={true}
                            style={[styles.input, { height: 38, backgroundColor: '#fff', marginBottom: 12 }]}
                            outlineStyle={{ borderRadius: 10 }}
                        />

                        <View style={{ marginBottom: 12 }}>
                            <InputNumber
                                label={s.aadhar_no || 'Aadhar No'}
                                value={soFormik.values.aadhar_no}
                                onChangeText={(val) => soFormik.setFieldValue('aadhar_no', val)}
                                allowDecimal={false}
                                dense={true}
                                style={{ height: 38, backgroundColor: '#fff' }}
                                placeholder={s.enter_aadhar_no || "Enter Aadhar No"}
                            />
                        </View>

                        <SimpliDateTimePicker
                            label={s.so_date || 'SO Date'}
                            required
                            value={soFormik.values.so_date || ""}
                            onChange={(val) => soFormik.setFieldValue('so_date', val)}
                            mode="date"
                            maximumDate={new Date()}
                            placeholder={s.select_so_date || 'Select SO Date'}
                            error={soFormik.touched.so_date && soFormik.errors.so_date ? String(soFormik.errors.so_date) : undefined}
                        />

                        <SimpliDateTimePicker
                            label={s.due_date || 'Due Date'}
                            value={soFormik.values.due_date || ""}
                            onChange={(val) => soFormik.setFieldValue('due_date', val)}
                            mode="date"
                            minimumDate={moment().add(1, 'days').toDate()}
                            placeholder={s.select_due_date || 'Select Due Date'}
                        />
                        <View style={{ marginTop: 12 }}>
                            <Text style={styles.label}>{s.price_type || 'Price Type'}</Text>
                            <CustomDropdown
                                options={PRICE_TYPE_OPTIONS}
                                value={soFormik.values.price_type}
                                onSelect={(val) => soFormik.setFieldValue('price_type', val)}
                                disabled
                                placeholder={s.select_price_type || 'Select Price Type'}
                                dense={true}
                            />
                        </View>
                    </Surface>
                </View>
            </List.Accordion>

            {/* Address Details - Collapsible */}
            <List.Accordion
                title={s.address_details || 'Address Details'}
                left={props => <MaterialCommunityIcons {...props} name="map-marker-radius" size={24} color={selectedTheme.primary} />}
                style={styles.accordion}
                titleStyle={styles.cardTitle}
            >
                <View style={styles.accordionCollapsibleContent}>
                    <Surface style={styles.nestedCardFullWidth} elevation={1}>
                        <Text style={styles.sectionTitle}>{s.billing_address || 'Billing Address'}</Text>
                        <TextInput
                            label={s.street || 'Street'}
                            value={soFormik.values.billing_address.street}
                            onChangeText={(val) => soFormik.setFieldValue('billing_address.street', val)}
                            mode="outlined"
                            dense={true}
                            style={[styles.input, { height: 38, backgroundColor: '#fff' }]}
                            outlineStyle={{ borderRadius: 10 }}
                        />
                        <TextInput
                            label={s.street_line2 || 'Address Line 2'}
                            value={soFormik.values.billing_address.street_line2}
                            onChangeText={(val) => soFormik.setFieldValue('billing_address.street_line2', val)}
                            mode="outlined"
                            dense={true}
                            style={[styles.input, { height: 38, backgroundColor: '#fff' }]}
                            outlineStyle={{ borderRadius: 10 }}
                        />
                        <View style={styles.gridRow}>
                            <View style={styles.gridCol}>
                                <TextInput
                                    label={s.city || 'City'}
                                    value={soFormik.values.billing_address.city}
                                    onChangeText={(val) => soFormik.setFieldValue('billing_address.city', val)}
                                    mode="outlined"
                                    dense={true}
                                    style={[styles.input, { height: 38, backgroundColor: '#fff' }]}
                                    outlineStyle={{ borderRadius: 10 }}
                                />
                            </View>
                            <View style={styles.gridCol}>
                                <InputNumber
                                    label={s.pincode || 'Pincode'}
                                    value={soFormik.values.billing_address.pincode}
                                    onChangeText={(val) => soFormik.setFieldValue('billing_address.pincode', val)}
                                    allowDecimal={false}
                                    dense={true}
                                    style={{ height: 38, backgroundColor: '#fff' }}
                                    placeholder={s.enter_pincode || "Enter Pincode"}
                                />
                            </View>
                        </View>
                        <View style={{ marginBottom: 12 }}>
                            <Text style={styles.label}>{s.state || 'State'}</Text>
                            <CustomDropdown
                                options={stateOptions}
                                value={soFormik.values.billing_address.state}
                                onSelect={(val) => soFormik.setFieldValue('billing_address.state', val)}
                                placeholder={s.select_state || 'Select State'}
                                searchable
                                dense={true}
                            />
                        </View>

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
                                <Text style={{ marginLeft: 8, fontWeight: '600' }}>{s.same_ad || 'Same as billing address'}</Text>
                            </TouchableOpacity>
                        </View>

                        <Divider style={{ marginVertical: 16 }} />

                        <Text style={styles.sectionTitle}>{s.shipping_address || 'Shipping Address'}</Text>
                        <TextInput
                            label={s.street || 'Street'}
                            value={soFormik.values.shipping_address.street}
                            onChangeText={(val) => soFormik.setFieldValue('shipping_address.street', val)}
                            mode="outlined"
                            dense={true}
                            style={[styles.input, { height: 38, backgroundColor: '#fff' }]}
                            outlineStyle={{ borderRadius: 10 }}
                            disabled={sameAsBilling}
                        />
                        <View style={styles.gridRow}>
                            <View style={styles.gridCol}>
                                <TextInput
                                    label={s.city || 'City'}
                                    value={soFormik.values.shipping_address.city}
                                    onChangeText={(val) => soFormik.setFieldValue('shipping_address.city', val)}
                                    mode="outlined"
                                    dense={true}
                                    style={[styles.input, { height: 38, backgroundColor: '#fff' }]}
                                    outlineStyle={{ borderRadius: 10 }}
                                    disabled={sameAsBilling}
                                />
                            </View>
                            <View style={styles.gridCol}>
                                <InputNumber
                                    label={s.pincode || 'Pincode'}
                                    value={soFormik.values.shipping_address.pincode}
                                    onChangeText={(val) => soFormik.setFieldValue('shipping_address.pincode', val)}
                                    allowDecimal={false}
                                    dense={true}
                                    style={{ height: 38, backgroundColor: '#fff' }}
                                    placeholder={s.enter_pincode || "Enter Pincode"}
                                    disabled={sameAsBilling}
                                />
                            </View>
                        </View>
                        <View style={{ marginBottom: 12 }}>
                            <Text style={styles.label}>{s.state || 'State'}</Text>
                            <CustomDropdown
                                options={stateOptions}
                                value={soFormik.values.shipping_address.state}
                                onSelect={(val) => soFormik.setFieldValue('shipping_address.state', val)}
                                placeholder={s.select_state || 'Select State'}
                                searchable
                                disabled={sameAsBilling}
                                dense={true}
                            />
                        </View>
                    </Surface>
                </View>
            </List.Accordion>

            <View style={styles.soItemsHeader}>
                <Text style={styles.sectionTitle}>{t.items || 'Items'}</Text>
            </View>
        </View>
    );

    const renderFooter = () => (
        <View style={[styles.footerContainer, { padding: 8, paddingBottom: 160 }]}>
            <Surface style={[styles.card, { padding: 10, gap: 6, margin: 8 }]} elevation={1}>
                <Text style={styles.summaryTitleSecondary}>
                    {t.cart_order_summary || 'Cart Order Summary'}
                </Text>
                <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>{s.taxable_amt || 'Taxable Amount'}:</Text>
                    <Text style={styles.summaryValue}>{Utils.PRICE_DECIMAL(soSummary.total_taxable_amt)}</Text>
                </View>
                <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>{s.gst || 'GST'}:</Text>
                    <Text style={styles.summaryValue}>{Utils.RupeesDisplay(soSummary.gst_amt)}</Text>
                </View>
                <View style={[styles.summaryRow, { alignItems: 'center', marginVertical: 2 }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <AppSwitch
                            value={soSummary.is_round_off !== undefined ? Boolean(soSummary.is_round_off) : true}
                            onValueChange={(val) => onRoundOffChange(val)}
                        />
                        <Text style={styles.summaryLabel}>{s.round_off || t.round_off || 'Round Off'}:</Text>
                    </View>
                    <Text style={styles.summaryValue}>
                        {formatSignedRoundOff(soSummary.round_off, Utils.RupeesDisplay)}
                    </Text>
                </View>
                <Divider style={{ marginVertical: 4 }} />
                <View style={styles.summaryRow}>
                    <Text style={[styles.summaryLabel, { fontWeight: '700', fontSize: 16 }]}>{s.net_payable || 'Net Payable'}:</Text>
                    <Text style={[styles.summaryValue, { fontWeight: '700', fontSize: 16, color: selectedTheme.primary }]}>
                        {Utils.RupeesDisplay(soSummary.netTotal)}
                    </Text>
                </View>
            </Surface>
        </View>
    );

    const gridColumns = useMemo(() => [
        { field: "product_name", header: t.product_name, required: true },
        { field: "store_name", header: t.store || s.store || 'Store' },
        { field: "store_qty", header: t.store_qty },
        { field: "uom", header: c.uom },
        { field: "quantity", header: t.quantity, required: true },
        { field: "price", header: t.price },
        { field: "sub_total", header: t.sub_total },
        { field: "gst_amt", header: t.gst },
        { field: "total", header: t.total, required: true },
    ], [t, c, s]);

    return (
        <PermissionGuard
            resource={isDraft ? permissionModule.DIRECT_SALE_DRAFT : permissionModule.SALES}
            action={isDraft ? permissionActions.CONVERT_FROM_CART : permissionActions.ADD}
        >
            <PageContainer
                title={isDraft ? (t.convert_to_direct_sale_draft || 'Convert to Direct Sale Draft') : (t.convert_to_so || 'Cart To SO')}
                rightAction={renderHeaderActions()}
            >
                <CommonDataTable
                    data={items}
                    totalRecords={items.length}
                    gridColumns={gridColumns}
                    ListHeaderComponent={renderHeader()}
                    ListFooterComponent={renderFooter()}
                    showNewButton={false}
                    showFilter={false}
                    renderCard={(item, index, config) => {
                        const itemStoreOptions = (companyStores || [])
                            .filter((st: any) => st.company_id === item.company_id)
                            .map((st: any) => ({ label: st.store_name, value: st.store_id }));

                        return (
                            <CartItemCard
                                item={item}
                                mode="edit"
                                onItemChange={handleItemChange}
                                onDelete={handleItemDelete}
                                onGetConvertedQty={(it) => debounceGetConvertedQTY({ item: it })}
                                isSameState={isSameState}
                                errors={item.errors}
                                config={config}
                                storeOptions={itemStoreOptions}
                            />
                        );
                    }}
                />

                <ConfirmDialog
                    visible={confirmConfig.visible}
                    message={confirmConfig.message}
                    onConfirm={confirmConfig.onConfirm}
                    onCancel={confirmConfig.onCancel}
                    forceItems={confirmConfig.forceItems}
                />
            </PageContainer>
        </PermissionGuard>
    );
}

const localStyles = StyleSheet.create({
    inputContainer: {
        marginBottom: 12,
    },
    verifiedText: {
        color: '#10B981',
        fontSize: 12,
        marginTop: -8,
        marginBottom: 8,
        marginLeft: 4,
        fontWeight: 'bold',
    },
    unverifiedText: {
        color: '#EF4444',
        fontSize: 12,
        marginTop: -8,
        marginBottom: 8,
        marginLeft: 4,
        fontWeight: 'bold',
    },
    tableHeader: {
        paddingHorizontal: theme.spacing.m,
        paddingTop: theme.spacing.m,
        paddingBottom: theme.spacing.s,
    },
});

export default CartToSO;
