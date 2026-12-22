import { AppDispatch, currentScreenLangData, userTheme } from '@/src/store';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import {
    cart,
    cart_loading,
    removeCartOrderDataLocally,
    GetCartOrderView,
    GetCartItemById,
    ScanCartToken,
    CartItemDelete,
    CartSummary,
    CartSubmit,
    CartCancel
} from './cartSlice';
import { selectUser } from '../auth/authSlice';
import { GetConvertedQuantity } from '../../screens/uom/uomSlice';
import { getVariantAllowUOM } from '../../screens/product/Variant/variantSlice';
import { fetchItemDataBySKU } from '../../screens/salesOrder/salesOrderSlice';
import PageContainer from '@components/PageContainer';
import { AppText as Text } from '@components/AppText';
import CommonDataTable from '@components/CommonDataTable';
import ConfirmDialog from '@components/ConfirmDialog';
import CustomDropdown from '@components/CustomDropdown';
import InputNumber from '@components/InputNumber';
import CartItemCard from './components/CartItemCard';
import { Utils } from '@services';
import { calculateLineItem, sumDecimals, toCurrency, toQty } from '@/src/helpers/decimalHelper';
import { theme } from '@theme';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { permissionModule, permissionActions } from '@constants/permission-constants';
import { ROUTES } from '@constants/route-constants';
import { GRID_NAMES } from '@constants/common-constants';
import { Surface, Divider } from 'react-native-paper';
import { inventoryStyles } from '@styles/inventory-styles';
import usePermission from '@/src/hooks/use-permission';
import CartActivityModal from './components/CartActivityModal';
import AddSoItemModal from '../../screens/salesOrder/components/AddSoItemModal';
import useAllowNegativeStock from '@/src/hooks/useAllowNegativeStock';
import CommonProductSearch from '@components/CommonProductSearch';

function CartDetailsScreen() {
    const dispatch = useDispatch<AppDispatch>();
    const router = useRouter();
    const searchParams = useLocalSearchParams();
    const id = (searchParams.id || "") as string;
    const mode = searchParams.mode as 'view' | 'edit';
    const cart_token_id = (searchParams.cart_token_id || "") as string;

    const t = useSelector(currentScreenLangData("cart"));
    const c = useSelector(currentScreenLangData("common"));
    const selectedTheme = useSelector(userTheme);
    const profile = useSelector(selectUser);
    const { hasPermission } = usePermission();

    const isSameState = profile?.store_state_id === profile?.company_state_id;
    const [activityFlag, setActivityFlag] = useState(false);
    const [addItemModalVisible, setAddItemModalVisible] = useState(false);
    const [cartCode, setCartCode] = useState("0");
    const [ids, setIds] = useState<any>({
        cart_id: id,
        cart_token_id: cart_token_id
    });
    const [items, setItems] = useState<any[]>([]);
    const [cartSummary, setCartSummary] = useState<any>({
        total_amount: 0,
        gst_amt: 0,
        net_payable: 0
    });
    const [submitLoading, setSubmitLoading] = useState<boolean>(false);
    const [confirmConfig, setConfirmConfig] = useState<any>({
        visible: false,
        message: "",
        onConfirm: () => { },
        onCancel: () => { },
    });

    const cartOrder = useSelector(cart);
    const cartOrderLoading = useSelector(cart_loading);
    const inputRef = useRef<TextInput>(null);
    const debounceTimerRef = useRef<any>(null);
    const allowNegativeStock = useAllowNegativeStock();
    const allowNegativeStockRef = useRef(allowNegativeStock);

    useEffect(() => {
        allowNegativeStockRef.current = allowNegativeStock;
    }, [allowNegativeStock]);

    // When negative stock is toggled ON, clear any existing stock errors on items
    useEffect(() => {
        if (allowNegativeStock && items?.length > 0) {
            setItems((prevItems: any[]) => {
                let changed = false;
                const updated = prevItems.map((item: any) => {
                    if (item.errors?.quantity?.includes?.('Insufficient stock') || item.errors?.stock) {
                        changed = true;
                        const newErrors = { ...item.errors };
                        delete newErrors.quantity;
                        delete newErrors.stock;
                        return { ...item, errors: newErrors };
                    }
                    return item;
                });
                return changed ? updated : prevItems;
            });
        }
    }, [allowNegativeStock]);

    const hasErrors = items.some(item => item.errors && Object.keys(item.errors).length > 0);

    //save cart_token_id
    useEffect(() => {
        if (cart_token_id) {
            setIds((prev: any) => ({ ...prev, cart_token_id }));
        }
    }, [cart_token_id]);

    //save id
    useEffect(() => {
        if (id) {
            setIds((prev: any) => ({ ...prev, cart_id: id }));
            if (id !== "0") {
                getCartOrder(id);
                getCartItems(id);
            }
        }
    }, [id]);

    // Sync cart_id from cartOrder to avoid "Cart ID is required" error
    useEffect(() => {
        if (cartOrder?.cart_id && cartOrder.cart_id !== ids.cart_id) {
            setIds((prev: any) => ({ ...prev, cart_id: cartOrder.cart_id }));
        }
    }, [cartOrder?.cart_id]);

    const setToDefault = () => {
        dispatch(removeCartOrderDataLocally({}));
        setItems([]);
        setCartCode("0");
    }

    // Cleanup debounce timer on unmount
    useEffect(() => {
        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
        };
    }, []);

    const getCartOrder = async (cart_id: string | number) => {
        let res = await dispatch(GetCartOrderView(cart_id));
        if (!GetCartOrderView.fulfilled.match(res)) {
            Toast.show({ type: 'error', text1: 'Error', text2: res.payload as string });
            setToDefault();
        }
    }

    const getCartItems = async (cart_id: string | number) => {
        let res = await dispatch(GetCartItemById(cart_id));
        if (GetCartItemById.fulfilled.match(res)) {
            setFreshItemsForCodeScan(res?.payload?.data || []);
        } else {
            Toast.show({ type: 'error', text1: 'Error', text2: res.payload as string });
        }
    }

    useEffect(() => {
        calculateSummary(items);
    }, [items]);

    const calculateSummary = (dataArray: any[]) => {
        if (!Array.isArray(dataArray) || dataArray.length === 0) {
            const empty = { total_amount: 0, gst_amt: 0, net_payable: 0 };
            setCartSummary(empty);
            return empty;
        }

        const lineCalcs = dataArray.map((data) => {
            const price = Number(data.price || 0);
            const quantity = parseFloat(data.quantity || 0);
            const gst_rate = Number(data.gst_rate || 0);
            return calculateLineItem({
                qty: quantity,
                unitPrice: price,
                gstRate: gst_rate,
                isSameState: true,
                priceInclusive: false,
            });
        });

        const total_amount = sumDecimals(lineCalcs.map((c) => c.sub_total));
        const gst_amt = sumDecimals(lineCalcs.map((c) => sumDecimals([c.cgst_amt, c.sgst_amt, c.igst_amt])));
        const net_payable = sumDecimals(lineCalcs.map((c) => c.total_price));

        const summary = {
            total_amount,
            gst_amt,
            net_payable,
        };
        setCartSummary(summary);
        return summary;
    };

    const getAllowUOM = async (variant_id: number) => {
        const res = await dispatch(getVariantAllowUOM(variant_id));
        if (getVariantAllowUOM.fulfilled.match(res)) {
            const data = res?.payload?.data;
            return data.map((uom: any) => ({
                uom_id: uom?.uom_id,
                uom_code: uom?.uom_code,
                uom_name: uom?.uom_name,
                is_decimal_allow: uom?.is_decimal_allow
            }));
        }
        return [];
    }

    const setFreshItemsForCodeScan = async (dataArray: any[]) => {
        if (!Array.isArray(dataArray)) return;

        const newItems = await Promise.all(
            dataArray.map(async (data) => {
                const price = toCurrency(data.price || 0);
                const gst_rate = Number(data.gst_rate || 0);
                const calc = calculateLineItem({
                    qty: data.quantity,
                    unitPrice: price,
                    gstRate: gst_rate,
                    isSameState: true,
                    priceInclusive: false,
                });
                const gst_amt = sumDecimals([calc.cgst_amt, calc.sgst_amt, calc.igst_amt]);

                let allowUoms = data?.allowUoms || [];
                if (allowUoms?.length === 0) {
                    allowUoms = await getAllowUOM(data.variant_id);
                }

                return {
                    ...data,
                    store_stock_id: data.store_stock_id,
                    cart_items_id: data.cart_items_id || null,
                    product_variant_name: data.product_variant_name,
                    hsn_code: data.hsn_code,
                    variant_id: data.variant_id,
                    vendor_id: data.vendor_id,
                    price: calc.selling_price,
                    gst_rate,
                    gst_amt,
                    store_quantity: data?.store_stock_quantity || data.store_quantity || 0,
                    quantity: toQty(data?.quantity, 6),
                    total: calc.total_price,
                    sub_total: calc.sub_total,
                    allowUoms: allowUoms || [],
                    base_uom_code: data.base_uom_code,
                    uom_id: data.uom_id || data.base_uom_id || null,
                    uom_code: data.uom_code,
                    errors: {},
                    converted_qty: 0,
                    is_decimal_allow: Utils.getAllowDecimal({ ...data, allowUoms })
                };
            })
        );

        setItems(newItems);
    };

    const handleCartTokenScan = async (token: string) => {
        if (!token.trim()) return;
        let res = await dispatch(ScanCartToken(token.trim()));
        if (ScanCartToken.fulfilled.match(res)) {
            const data = res.payload.data;
            setIds({
                cart_id: data.cart_id || 0,
                cart_token_id: data.cart_token_id || 0
            });
            setCartCode(data.cart_token_code || "-");
            if (data.cart_id) {
                getCartOrder(data.cart_id);
                getCartItems(data.cart_id);
            } else {
                setItems([]);
            }
            Toast.show({ type: 'success', text1: 'Success', text2: 'Token scanned successfully' });
        } else {
            Toast.show({ type: 'error', text1: 'Error', text2: res.payload as string || 'Token scan failed' });
            setToDefault();
        }
    }

    const setDataInItemsForSkuScan = async (data: any) => {
        if (!data) {
            Toast.show({ type: 'error', text1: 'Error', text2: 'Item Not Found' });
            return;
        }
        const gst_rate = parseFloat(data.gst_rate || 0);
        const price = parseFloat(data.purchase_price || 0);

        const allowUoms = await getAllowUOM(data?.variant_id);

        const existingIndex = items.findIndex((item: any) => {
            if (item.store_stock_id && data.store_stock_id) {
                return item.store_stock_id === data.store_stock_id;
            }
            return item.variant_id === data.variant_id && !item.store_stock_id && !data.store_stock_id;
        });

        if (existingIndex !== -1) {
            const existingItem = items[existingIndex];
            const variantId = existingItem?.variant_id;
            const uom_id = existingItem?.uom_id;
            const phy_qty = Number(existingItem?.quantity);

            const newPhysicalQty = phy_qty + 1;

            const payload = {
                quantity: newPhysicalQty,
                variant_id: variantId
            };

            const res = await dispatch(GetConvertedQuantity({ id: uom_id, data: payload }));
            let convertedQTY = 0;
            if (GetConvertedQuantity.fulfilled.match(res)) {
                convertedQTY = res.payload?.data?.quantity;
            }

            if (!allowNegativeStockRef.current && convertedQTY > existingItem.store_quantity) {
                Toast.show({ type: 'info', text1: 'Limit Exceeded', text2: 'Cannot add more than available stock.' });
                return;
            }
            const calc = calculateLineItem({
                qty: newPhysicalQty,
                unitPrice: price,
                gstRate: gst_rate,
                isSameState: true,
                priceInclusive: false,
            });
            const gst_amt = sumDecimals([calc.cgst_amt, calc.sgst_amt, calc.igst_amt]);

            const updatedItems = [...items];
            updatedItems[existingIndex] = {
                ...existingItem,
                quantity: toQty(newPhysicalQty, 6),
                converted_qty: toQty(convertedQTY, 6),
                sub_total: calc.sub_total,
                gst_amt,
                total: calc.total_price,
            };

            setItems(updatedItems);
        } else {
            const initialQuantity = 1;
            const calc = calculateLineItem({
                qty: initialQuantity,
                unitPrice: price,
                gstRate: gst_rate,
                isSameState: true,
                priceInclusive: false,
            });
            const gst_amt = sumDecimals([calc.cgst_amt, calc.sgst_amt, calc.igst_amt]);

            const newItem = {
                ...data,
                store_stock_id: data.store_stock_id,
                cart_items_id: data.cart_items_id || null,
                product_variant_name: data.product_variant_name,
                hsn_code: data.hsn_code,
                variant_id: data.variant_id,
                vendor_id: data.vendor_id,
                price: toCurrency(data.purchase_price),
                quantity: initialQuantity,
                store_quantity: data.store_stock_quantity ?? data.quantity ?? 0,
                sub_total: calc.sub_total,
                gst_amt,
                gst_rate,
                total: calc.total_price,
                allowUoms,
                uom_id: data?.uom_id || data?.base_uom_id,
                uom_code: data?.uom_code || data?.base_uom_code,
                base_uom_id: data?.base_uom_id,
                base_uom_code: data?.base_uom_code,
                errors: {},
                converted_qty: initialQuantity,
                is_decimal_allow: Utils.getAllowDecimal({ ...data, allowUoms })
            };
            setItems([...items, newItem]);
        }

        Toast.show({ type: 'success', text1: 'Success', text2: 'Item Scanned Successfully' });
    };

    const handleGetConvertedQTY = async (item: any) => {
        const variantId = item?.variant_id;
        const uom_id = item?.uom_id;
        const phy_qty = item?.quantity;

        if (uom_id == null || phy_qty == null || variantId == null) return;

        const payload = {
            quantity: phy_qty,
            variant_id: variantId
        };

        const res = await dispatch(GetConvertedQuantity({ id: uom_id, data: payload }));
        if (GetConvertedQuantity.fulfilled.match(res)) {
            const convertedQTY = res.payload?.data?.quantity;
            if (convertedQTY !== undefined) {
                setItems(prevItems => {
                    return prevItems.map(it => {
                        if ((it.cart_items_id && it.cart_items_id === item.cart_items_id) || (it.store_stock_id === item.store_stock_id)) {
                            const storeQuantity = parseFloat(it.store_quantity);
                            const updatedIt = {
                                ...it,
                                converted_qty: Number(convertedQTY?.toFixed(2)),
                                errors: { ...it.errors }
                            };
                            if (!allowNegativeStockRef.current && convertedQTY > storeQuantity) {
                                updatedIt.errors.quantity = `Insufficient stock: Re-check store quantity`;
                            } else {
                                delete updatedIt.errors.quantity;
                            }
                            return updatedIt;
                        }
                        return it;
                    });
                });
            }
        }
    };

    const debounceGetConvertedQTY = (args: any) => {
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = setTimeout(() => {
            handleGetConvertedQTY(args);
        }, 300);
    };

    const handleValueChange = (item: any, field: string, value: any) => {
        setItems(prevItems => prevItems.map((it: any) => {
            if ((it.cart_items_id && it.cart_items_id === item.cart_items_id) || (it.store_stock_id === item.store_stock_id)) {
                let updatedItem = {
                    ...it,
                    [field]: value,
                    ...(field === "uom_id" && { quantity: 0, converted_qty: 0 }),
                    errors: { ...it.errors },
                };

                if (field === 'uom_id') {
                    updatedItem.is_decimal_allow = Utils.getAllowDecimal(updatedItem);
                    const selectedUom = updatedItem.allowUoms?.find((u: any) => u.uom_id === value);
                    updatedItem.uom_code = selectedUom?.uom_code || updatedItem.uom_code;
                }

                const rawQty = field === 'quantity' ? value : updatedItem.quantity;
                const quantity = (rawQty === '' || rawQty === undefined || rawQty === null || isNaN(parseFloat(rawQty))) ? 0 : parseFloat(rawQty);
                const price = isNaN(parseFloat(updatedItem.price)) ? 0 : parseFloat(updatedItem.price);

                if (field === 'quantity') {
                    if (value === '' || !value || quantity <= 0) {
                        updatedItem.errors.quantity = `Quantity must be greater than 0`;
                    } else {
                        delete updatedItem.errors.quantity;
                    }
                }
                if (field === 'uom_id') {
                    if (!value || value === null) {
                        updatedItem.errors.uom_id = `UOM is required`;
                    } else {
                        delete updatedItem.errors.uom_id;
                    }
                }

                const gstRate = Number(updatedItem.gst_rate || 0);
                const calc = calculateLineItem({
                    qty: quantity,
                    unitPrice: price,
                    gstRate,
                    isSameState: true,
                    priceInclusive: false,
                });
                const gst_amt = sumDecimals([calc.cgst_amt, calc.sgst_amt, calc.igst_amt]);

                updatedItem.gst_amt = gst_amt;
                updatedItem.sub_total = calc.sub_total;
                updatedItem.total = calc.total_price;
                updatedItem.quantity = field === 'quantity' && value === '' ? '' : toQty(quantity, 6);

                return updatedItem;
            }
            return it;
        }));
    };

    const handleDelete = async (index: number) => {
        const rowData = items[index];
        if (!rowData.cart_items_id) {
            setItems(prev => prev.filter((_, i) => i !== index));
            Toast.show({ type: 'success', text1: 'Success', text2: 'Item Removed' });
        } else {
            setSubmitLoading(true);
            try {
                let res = await dispatch(CartItemDelete(rowData.cart_items_id));
                if (CartItemDelete.fulfilled.match(res)) {
                    const updatedItems = items.filter((_, i) => i !== index);
                    setItems(updatedItems);
                    const summary = calculateSummary(updatedItems);
                    const payload = {
                        total_gst_amt: Number(summary.gst_amt?.toFixed(2)),
                        total_price: Number(summary.total_amount?.toFixed(2)),
                        cart_net_payable: Number(summary.net_payable?.toFixed(2))
                    }
                    await dispatch(CartSummary({ id: cartOrder?.cart_id, data: payload }));
                    Toast.show({ type: 'success', text1: 'Success', text2: 'Item Deleted Successfully' });
                } else {
                    Toast.show({ type: 'error', text1: 'Error', text2: res.payload as string });
                }
            } finally {
                setSubmitLoading(false);
            }
        }
    };

    const handleSubmit = async () => {
        const hasInvalidQty = items.length === 0 || items.some(item => !item.quantity || Number(item.quantity) <= 0);
        const hasStockErrors = !allowNegativeStockRef.current && items.some(item => item.errors?.quantity?.includes?.('Insufficient stock') || item.errors?.stock);
        const isInvalid = items.length === 0 || hasErrors || hasInvalidQty || hasStockErrors || (!ids.cart_id && !ids.cart_token_id);

        if (isInvalid) {
            let errorMsg = "Please correct errors before submitting.";
            if (items.length === 0) {
                errorMsg = "Your cart is empty. Please add items to proceed.";
            } else if (hasInvalidQty) {
                errorMsg = "Some items have zero or invalid quantity.";
            } else if (hasStockErrors) {
                errorMsg = "Some items exceed available store stock.";
            } else if (hasErrors) {
                errorMsg = "Please resolve item-level validation errors.";
            } else if (!ids.cart_id && !ids.cart_token_id) {
                errorMsg = "Valid Cart ID or Token is required.";
            }

            Toast.show({
                type: 'error',
                text1: 'Validation Error',
                text2: errorMsg
            });
            return;
        }

        setSubmitLoading(true);
        const itemsPayload = items.map((data) => ({
            store_stock_id: data.store_stock_id,
            cart_items_id: data.cart_items_id ?? null,
            product_variant_name: data.product_variant_name,
            hsn_code: data.hsn_code,
            variant_id: data.variant_id,
            vendor_id: data.vendor_id,
            price: toCurrency(data.price || 0).toFixed(2),
            store_quantity: Number(data.store_quantity || 0).toFixed(6),
            quantity: toQty(data.quantity || 0, 6),
            gst_rate: toCurrency(data.gst_rate || 0).toFixed(2),
            sub_total: toCurrency(data.sub_total || 0),
            gst_amt: toCurrency(data.gst_amt || 0),
            total: toCurrency(data.total || 0),
            allowUoms: data.allowUoms || [],
            uom_id: data.uom_id ?? data.base_uom_id,
            uom_code: data.uom_code,
            base_uom_code: data.base_uom_code,
        }));

        const payload = {
            cart_token_id: ids?.cart_token_id ? String(ids.cart_token_id) : "0",
            cart_id: ids?.cart_id ? String(ids.cart_id) : "0",
            items: itemsPayload,
        }

        const summary = {
            total_gst_amt: toCurrency(cartSummary.gst_amt),
            total_price: toCurrency(cartSummary.total_amount),
            cart_net_payable: toCurrency(cartSummary.net_payable)
        }
        let res = await dispatch(CartSubmit(payload));
        if (CartSubmit.fulfilled.match(res)) {
            await dispatch(CartSummary({ id: res.payload.data.cart_id, data: summary }));
            Toast.show({ type: 'success', text1: 'Success', text2: "Cart Submitted Successfully!" });
            setSubmitLoading(false);
            setToDefault();
            setIds({ cart_id: 0, cart_token_id: 0 });
            router.back();
        } else {
            Toast.show({ type: 'error', text1: 'Error', text2: res.payload as string });
            setSubmitLoading(false);
        }
    }

    const handleCartCancel = async () => {
        setConfirmConfig({
            visible: true,
            message: "Are you sure you want to cancel this cart?",
            onConfirm: async () => {
                let res = await dispatch(CartCancel(cartOrder?.cart_id));
                if (CartCancel.fulfilled.match(res)) {
                    Toast.show({ type: 'success', text1: 'Success', text2: "Cart Cancelled Successfully" });
                    router.back();
                } else {
                    Toast.show({ type: 'error', text1: 'Error', text2: res.payload as string });
                }
                setConfirmConfig((prev: any) => ({ ...prev, visible: false }));
            },
            onCancel: () => setConfirmConfig((prev: any) => ({ ...prev, visible: false }))
        });
    }

    const handleCartConvert = async () => {
        if (cartOrder?.cart_id) {
            router.push({
                pathname: ROUTES.MAIN.CART_CONVERT_TO_SO as any,
                params: { id: cartOrder.cart_id, type: 'cart' }
            });
        }
    }

    // Cart -> Direct Sale Draft: same convert screen (one customer); one draft is made per store
    const handleConvertToDraft = () => {
        if (cartOrder?.cart_id) {
            router.push({
                pathname: ROUTES.MAIN.CART_CONVERT_TO_DRAFT as any,
                params: { id: cartOrder.cart_id, type: 'cart' }
            });
        }
    }

    const handleSoNavigate = () => {
        router.push({ pathname: ROUTES.MAIN.SALES_FORM as any, params: { id: cartOrder?.so_id, mode: 'view' } });
    }

    const setDataInItems = (dataArray: any[]) => {
        if (!Array.isArray(dataArray) || dataArray.length === 0) return;

        let updatedItems = [...items];
        let hasWarning = false;

        dataArray.forEach((data) => {
            const gst_rate: any = parseFloat(data.gst_rate || 0).toFixed(2);
            const price: any = parseFloat(data.selling_price).toFixed(2);

            const existingIndex = updatedItems.findIndex((item: any) => {
                if (item.store_stock_id && data.store_stock_id) {
                    return item.store_stock_id === data.store_stock_id;
                }
                return item.variant_id === data.variant_id && !item.store_stock_id && !data.store_stock_id;
            });

            if (existingIndex !== -1) {
                // Item already in list → increase quantity
                const existingItem = updatedItems[existingIndex];

                const newQuantity = existingItem.quantity + 1;

                // Check stock limit
                if (!allowNegativeStockRef.current && newQuantity > existingItem.store_quantity) {
                    hasWarning = true;
                    // return; // Skip this item
                }

                const sub_total = price * newQuantity;
                const gst_amt = (sub_total * gst_rate) / 100;
                const total = sub_total + gst_amt;

                updatedItems[existingIndex] = {
                    ...existingItem,
                    quantity: newQuantity,
                    sub_total,
                    gst_amt,
                    total,
                };
            } else {
                // New item
                const initialQuantity = 1;
                const sub_total = price * initialQuantity;
                const gst_amt = (sub_total * gst_rate) / 100;
                const total = sub_total + gst_amt;

                updatedItems.push({
                    store_stock_id: data.store_stock_id,
                    cart_items_id: data.cart_items_id || null,
                    product_variant_name: data.product_variant_name,
                    hsn_code: data.hsn_code,
                    variant_id: data.variant_id,
                    vendor_id: data.vendor_id,
                    price,
                    store_quantity: data.store_stock_quantity ?? data.quantity ?? 0,
                    quantity: initialQuantity,
                    gst_rate,
                    sub_total,
                    gst_amt,
                    total,
                    allowUoms: data?.allowUoms || [],
                    uom_id: data?.uom_id || data?.base_uom_id,
                    uom_code: data?.uom_code || data?.base_uom_code,
                    base_uom_id: data?.base_uom_id,
                    base_uom_code: data?.base_uom_code,
                });
            }
        });

        setItems(updatedItems);

        if (hasWarning) {
            Toast.show({
                type: 'warn',
                text1: 'Stock Limit',
                text2: 'Some items exceeded available stock.',
            });
        } else {
            Toast.show({
                type: 'success',
                text1: 'Added',
                text2: 'Items added successfully.',
            });
        }
    };

    const isCartOrderEmpty = !cartOrder || Object.keys(cartOrder).length === 0;
    const submitValidation = hasErrors || items.length === 0 || items.some(item => item.quantity === 0) || (ids.cart_id === 0 && ids.cart_token_id === 0);
    const isAddEdit = hasPermission(permissionModule.CART, permissionActions.ADD) && hasPermission(permissionModule.CART, permissionActions.EDIT);
    const canSubmit = (isCartOrderEmpty || cartOrder?.config?.submit === true) && mode !== "view" && isAddEdit;
    const canCancel = (isCartOrderEmpty || cartOrder?.config?.cancel === true) && mode === "view" && hasPermission(permissionModule.CART, permissionActions.CANCEL);
    const canConvert = (isCartOrderEmpty || cartOrder?.config?.convert === true) && mode === "view" && hasPermission(permissionModule.CART, permissionActions.CONVERT_TO_SO);
    const canConvertDraft = !!cartOrder?.cart_id && cartOrder?.config?.convert === true && mode === "view" && hasPermission(permissionModule.DIRECT_SALE_DRAFT, permissionActions.CONVERT_FROM_CART);

    const gridColumns = useMemo(() => [
        { field: "product_name", header: t.product_name, required: true },
        { field: "store_qty", header: t.store_qty },
        { field: "uom", header: c.uom },
        { field: "quantity", header: t.quantity, required: true },
        { field: "price", header: t.price },
        { field: "sub_total", header: t.sub_total },
        { field: "gst", header: t.gst },
        { field: "total", header: mode === "view" ? t.total_price : t.total, required: mode === "view" },
    ], [t, c, mode]);

    const renderHeader = () => (
        <>
            <Surface style={[inventoryStyles.headerCard, { marginHorizontal: 16, marginVertical: 8, padding: 12 }]} elevation={1}>
                <View style={inventoryStyles.infoCardHeader}>
                    <View style={{ flex: 1 }}>
                        <Text style={inventoryStyles.infoCardTitle}>
                            {t.cart_number || 'Cart Number'}: {cartOrder?.cart_number || cartCode || '-'}
                        </Text>
                        <Text style={inventoryStyles.infoCardSubtitle}>
                            {t.cart_token || 'Cart Token'}: {cartOrder?.cart_token_code || '-'}
                        </Text>
                        {!isCartOrderEmpty && cartOrder?.so_id && (
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Text style={{ fontWeight: 'bold' }}>{t.so_number || 'SO #'}: </Text>
                                <TouchableOpacity onPress={handleSoNavigate}>
                                    <Text style={{ color: selectedTheme.primary, textDecorationLine: 'underline' }}>
                                        {cartOrder?.so_number}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                    {cartOrder?.cart_status_name && (
                        <Text style={[
                            inventoryStyles.badge,
                            inventoryStyles[`badge-${cartOrder?.config?.severity}` as keyof typeof inventoryStyles] || inventoryStyles['badge-1']
                        ]}>
                            {cartOrder?.cart_status_name}
                        </Text>
                    )}

                </View>

                {mode !== 'view' && (
                    <View style={styles.scanningSection}>
                        {(isCartOrderEmpty || cartOrder?.config?.can_scan) && isAddEdit && (
                            <View style={styles.searchBox}>
                                <MaterialCommunityIcons name="tag-outline" size={20} color="#64748B" />
                                <TextInput
                                    ref={inputRef}
                                    style={styles.searchInput}
                                    placeholder={t.scan_cart_token || "Scan Token..."}
                                    placeholderTextColor="#94A3B8"
                                    onSubmitEditing={(e) => {
                                        handleCartTokenScan(e.nativeEvent.text);
                                        inputRef.current?.clear();
                                    }}
                                />
                            </View>
                        )}

                        <CommonProductSearch
                            storeId={profile?.store_id}
                            onSelect={(item) => setDataInItems([item])}
                            onPlusPress={() => setAddItemModalVisible(true)}
                            showAddButton={false}
                        />
                    </View>
                )}
            </Surface>
            <View style={inventoryStyles.itemsHeader}>
                <Text style={inventoryStyles.sectionTitle}>{t.items || 'Items'}</Text>
            </View>
        </>
    );

    const renderFooter = () => (
        <View style={[styles.footerContainer, { paddingBottom: 160 }]}>
            <Surface style={inventoryStyles.summaryCard} elevation={2}>
                <Text style={inventoryStyles.summaryTitle}>{t.order_summary || 'Order Summary'}</Text>
                <View style={inventoryStyles.summaryRow}>
                    <Text style={inventoryStyles.summaryLabel}>{t.total_amount || 'Total Amount'}</Text>
                    <Text style={inventoryStyles.summaryValue}>{Utils.RupeesDisplay(cartSummary.total_amount)}</Text>
                </View>
                <View style={inventoryStyles.summaryRow}>
                    <Text style={inventoryStyles.summaryLabel}>{t.gst}</Text>
                    <Text style={inventoryStyles.summaryValue}>{Utils.RupeesDisplay(cartSummary.gst_amt)}</Text>
                </View>
                <Divider style={{ marginVertical: 8 }} />
                <View style={inventoryStyles.summaryRow}>
                    <Text style={inventoryStyles.netTotalLabel}>{t.net_amount}</Text>
                    <Text style={inventoryStyles.netTotalValue}>{Utils.RupeesDisplay(cartSummary.net_payable)}</Text>
                </View>
            </Surface>
        </View>
    );

    const renderRightAction = () => (
        <View style={styles.rightActionContainer}>
            {canCancel && (
                <TouchableOpacity
                    style={[inventoryStyles.headerRightBtn, { backgroundColor: selectedTheme.primary }]}
                    onPress={handleCartCancel}
                >
                    <Text style={inventoryStyles.headerRightBtnText}>
                        {t.cancel || 'Cancel Cart'}
                    </Text>
                </TouchableOpacity>
            )}
            {/* Convert to SO hidden for now (Convert to Direct Sale Draft is used); code kept
            {canConvert && (
                <TouchableOpacity
                    style={[inventoryStyles.headerRightBtn, { backgroundColor: selectedTheme.primary }]}
                    onPress={handleCartConvert}
                >
                    <Text style={inventoryStyles.headerRightBtnText}>
                        {t.convert_to_so || 'Convert to SO'}
                    </Text>
                </TouchableOpacity>
            )} */}
            {canConvertDraft && (
                <TouchableOpacity
                    style={[inventoryStyles.headerRightBtn, { backgroundColor: selectedTheme.primary }]}
                    onPress={handleConvertToDraft}
                >
                    <Text style={inventoryStyles.headerRightBtnText}>
                        {t.convert_to_direct_sale_draft || 'Convert to Direct Sale Draft'}
                    </Text>
                </TouchableOpacity>
            )}
        </View>
    );

    const renderActivityIcon = () => {
        if (cartOrderLoading || !cartOrder || !cartOrder.cart_id) return null;
        return (
            <TouchableOpacity 
                style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: '#F8FAFC',
                    borderWidth: 1,
                    borderColor: '#E2E8F0',
                }} 
                onPress={() => setActivityFlag(true)}
            >
                <MaterialCommunityIcons name="clock-outline" size={20} color={theme.colors.onSurface} />
            </TouchableOpacity>
        );
    };

    return (
        <PageContainer
            title={t.cart_details || 'Cart Details'}
            isSubmitLoading={cartOrderLoading || submitLoading}
            onSubmit={canSubmit ? handleSubmit : undefined}
            submitDisabled={submitValidation}
            rightAction={renderRightAction()}
        >
            <CommonDataTable
                gridName={mode === 'view' ? GRID_NAMES.CART_ITEM_DETAILS_VIEW : GRID_NAMES.CART_ITEM_DETAILS_EDIT}
                data={items}
                totalRecords={items.length}
                gridColumns={gridColumns}
                renderCard={(item, index, config) => (
                    <CartItemCard
                        item={item}
                        mode={mode}
                        onItemChange={handleValueChange}
                        onDelete={() => handleDelete(index)}
                        isSameState={isSameState}
                        config={config}
                        onGetConvertedQty={debounceGetConvertedQTY}
                    />
                )}
                ListHeaderComponent={renderHeader()}
                ListFooterComponent={renderFooter()}
                showNewButton={mode !== 'view'}
                onNewPress={() => setAddItemModalVisible(true)}
                headerLeftOfNewButton={mode === 'view' ? renderActivityIcon() : undefined}
                headerRight={mode !== 'view' ? renderActivityIcon() : undefined}
            />

            <ConfirmDialog
                visible={confirmConfig.visible}
                message={confirmConfig.message}
                onConfirm={confirmConfig.onConfirm}
                onCancel={confirmConfig.onCancel}
                type={confirmConfig.message.toLowerCase().includes('delete') ? 'delete' : 'confirm'}
            />

            <CartActivityModal
                visible={activityFlag}
                onClose={() => setActivityFlag(false)}
                cartId={cartOrder?.cart_id}
            />

            <AddSoItemModal
                visible={addItemModalVisible}
                onClose={() => setAddItemModalVisible(false)}
                onSubmit={setDataInItems}
                store_id={null}
                title={t?.add_item || "Add Item"}
                stock_mode={0}
            />
        </PageContainer>
    );
}

const styles = StyleSheet.create({
    headerContainer: {
        padding: theme.spacing.m,
        backgroundColor: theme.colors.surface,
        gap: theme.spacing.s,
    },
    tokenRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    searchRow: {
        marginTop: theme.spacing.s,
    },
    scanningSection: {
        marginTop: theme.spacing.m,
        gap: theme.spacing.s,
    },
    searchBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F1F5F9',
        borderRadius: 8,
        paddingHorizontal: theme.spacing.s,
        height: 42,
        gap: theme.spacing.s,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        color: '#1E293B',
    },
    footerContainer: {
        padding: theme.spacing.m,
        backgroundColor: theme.colors.surface,
    },
    rightActionContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.s,
    },
    headerActionBtn: {
        padding: theme.spacing.xs,
    },
    summaryCard: {
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        padding: theme.spacing.m,
        gap: theme.spacing.s,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    summaryLabel: {
        fontSize: 14,
        color: '#64748B',
    },
    summaryValue: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1E293B',
    },
    netPayableRow: {
        marginTop: theme.spacing.xs,
        paddingTop: theme.spacing.s,
        borderTopWidth: 1,
        borderTopColor: '#E2E8F0',
    },
    netPayableLabel: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1E293B',
    },
    netPayableValue: {
        fontSize: 18,
        fontWeight: '800',
        color: theme.colors.primary,
    },
    actionButtons: {
        flexDirection: 'row',
        gap: theme.spacing.s,
    },
    submitBtn: {
        flex: 1,
        height: 48,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cancelBtn: {
        flex: 1,
        height: 48,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
    },
    convertBtn: {
        flex: 1,
        height: 48,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    viewSoBtn: {
        flex: 1,
        height: 48,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    disabledBtn: {
        opacity: 0.5,
    },
    btnText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#FFFFFF',
    },
    errorText: {
        fontSize: 12,
        color: theme.colors.error,
        marginTop: 4,
    }
});

export default CartDetailsScreen;
