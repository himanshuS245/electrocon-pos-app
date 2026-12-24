import { useState, useCallback, useMemo, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { AppDispatch, GetConvertedQuantity } from '@store';
import {
    calculateRoundOff,
    resolveVipDiscountOn,
    sumDecimals,
    toCurrency,
    toQty,
} from '@/src/helpers/decimalHelper';

export const calculateItemTotals = (item: any, isSameState: boolean) => {
    const return_qty = toQty(item.quantity || 0, 6);
    const unit_price = toCurrency(item.unit_price || 0);
    const gst_rate = Number(item.gst_rate || 0);
    const discount_type = item.discount_type || 'percent';
    const discount_value = toCurrency(item.discount_value || 0);

    const original_qty = toQty(item.delivery_qty || item.received_qty || 1, 6);
    const soOriginalQty = toQty(item.so_qty || original_qty, 6);
    const item_count = Number(item.item_count || 1);
    const soQty = toQty(item.so_qty_base || item.delivery_qty || item.received_qty || 0, 6);
    const converted_qty = toQty(item.converted_qty || 0, 6);
    const nlc_price = toCurrency(item.nlc_price || 0);

    const igst_rate = !isSameState ? gst_rate : 0;
    const cgst_rate = isSameState ? gst_rate / 2 : 0;
    const sgst_rate = isSameState ? gst_rate / 2 : 0;

    // Detect 100% full line return matching original SO item to eliminate inclusive/exclusive rounding drift (e.g. 126.00 vs 125.98)
    const hasExactSoTotals =
        item.so_net_payable !== undefined &&
        item.so_net_payable !== null &&
        toCurrency(item.so_net_payable) > 0;
    const isSameQtyAsSo =
        (soQty > 0 && converted_qty > 0 && Math.abs(converted_qty - soQty) <= 0.00001) ||
        (soOriginalQty > 0 &&
            return_qty > 0 &&
            Math.abs(return_qty - soOriginalQty) <= 0.00001 &&
            (!item.so_uom_id || String(item.uom_id) === String(item.so_uom_id)));

    // Resolve VIP mode & per-item before-tax VIP share upfront so inclusive-GST partial returns don't fold VIP into item discount_amt
    const vipOn = resolveVipDiscountOn(item, 'after_tax');
    let vip = 0;
    let vip_discount_amt = 0;
    if (vipOn === 'before_tax') {
        const soItemVip = toCurrency(item.so_vip_discount_amt ?? item.vip_discount_amt ?? 0);
        const lineRatio = (hasExactSoTotals && isSameQtyAsSo)
            ? 1
            : (soQty > 0 && converted_qty > 0
                ? Math.min(1, converted_qty / soQty)
                : (soOriginalQty > 0 ? Math.min(1, return_qty / soOriginalQty) : 0));
        vip_discount_amt = toCurrency(soItemVip * lineRatio);
        vip = vip_discount_amt;
    }

    let sub_total = 0;
    let discount_amt = 0;
    let taxable_amt = 0;
    let igst_amt = 0;
    let cgst_amt = 0;
    let sgst_amt = 0;
    let total_price = 0;

    if (hasExactSoTotals && isSameQtyAsSo) {
        sub_total = toCurrency(item.so_sub_total);
        discount_amt = toCurrency(item.so_discount_amt);
        taxable_amt = toCurrency(item.so_taxable_amt);
        const origGstTotal = sumDecimals([item.so_cgst_amt || 0, item.so_sgst_amt || 0, item.so_igst_amt || 0]);
        if (isSameState) {
            const storedSumIntra = sumDecimals([item.so_cgst_amt || 0, item.so_sgst_amt || 0]);
            if (storedSumIntra === origGstTotal && origGstTotal > 0) {
                cgst_amt = toCurrency(item.so_cgst_amt);
                sgst_amt = toCurrency(item.so_sgst_amt);
            } else {
                cgst_amt = toCurrency(origGstTotal / 2);
                sgst_amt = toCurrency(origGstTotal - cgst_amt);
            }
            igst_amt = 0;
        } else {
            igst_amt = origGstTotal;
            cgst_amt = 0;
            sgst_amt = 0;
        }
        total_price = sumDecimals([taxable_amt, cgst_amt, sgst_amt, igst_amt]);
    } else if (hasExactSoTotals && Number(item.include_gst) === 1 && soQty > 0 && converted_qty > 0) {
        // GST-inclusive SO partial return: prorate from exact stored net_payable & split balancing GST
        const ratio = converted_qty / soQty;
        const divisor = 1 + gst_rate / 100;
        total_price = toCurrency(toCurrency(item.so_net_payable) * ratio);
        sub_total = toCurrency(toCurrency(item.so_sub_total) * ratio);
        taxable_amt = toCurrency(divisor > 0 ? total_price / divisor : total_price);
        discount_amt = toCurrency(Math.max(0, sub_total - taxable_amt - (vipOn === 'before_tax' ? vip_discount_amt : 0)));
        const gst_total = toCurrency(Math.max(0, total_price - taxable_amt));
        if (isSameState) {
            cgst_amt = toCurrency(gst_total / 2);
            sgst_amt = toCurrency(gst_total - cgst_amt);
            igst_amt = 0;
        } else {
            igst_amt = gst_total;
            cgst_amt = 0;
            sgst_amt = 0;
        }
        total_price = sumDecimals([taxable_amt, cgst_amt, sgst_amt, igst_amt]);
    } else {
        sub_total = toCurrency(return_qty * unit_price);
        if (discount_value > 0) {
            if (discount_type === 'percent') {
                discount_amt = toCurrency((sub_total * discount_value) / 100);
            } else if (discount_type === 'fixed') {
                const denom = original_qty > 0 ? original_qty : 1;
                discount_amt = toCurrency(Math.min((discount_value / denom) * return_qty, sub_total));
            }
        }
        taxable_amt = toCurrency(Math.max(0, sub_total - discount_amt));
        igst_amt = !isSameState ? toCurrency((taxable_amt * igst_rate) / 100) : 0;
        cgst_amt = isSameState ? toCurrency((taxable_amt * cgst_rate) / 100) : 0;
        sgst_amt = isSameState ? toCurrency((taxable_amt * sgst_rate) / 100) : 0;
        total_price = sumDecimals([taxable_amt, igst_amt, cgst_amt, sgst_amt]);
    }

    // Proportional VIP / Charge share (value-weighted when order subtotal is known, else qty fallback)
    const orderSubTotal = toCurrency(item.order_sub_total || 0);
    const shareRatio = orderSubTotal > 0
        ? Math.min(1, total_price / orderSubTotal)
        : (soQty > 0 && item_count > 0 ? Math.min(1, converted_qty / (soQty * item_count)) : 0);

    const very_special_discount_amt = toCurrency(item.very_special_discount_amt || 0);

    if (vipOn === 'before_tax') {
        // Non-full, non-inclusive partial return: adjust taxable_amt & taxes with Before-Tax VIP
        if (!(hasExactSoTotals && isSameQtyAsSo) && !(hasExactSoTotals && Number(item.include_gst) === 1 && soQty > 0 && converted_qty > 0)) {
            taxable_amt = toCurrency(Math.max(0, sub_total - discount_amt - vip_discount_amt));
            igst_amt = !isSameState ? toCurrency((taxable_amt * igst_rate) / 100) : 0;
            cgst_amt = isSameState ? toCurrency((taxable_amt * cgst_rate) / 100) : 0;
            sgst_amt = isSameState ? toCurrency((taxable_amt * sgst_rate) / 100) : 0;
            total_price = sumDecimals([taxable_amt, igst_amt, cgst_amt, sgst_amt]);
        }
    } else {
        vip = very_special_discount_amt !== 0 ? toCurrency(very_special_discount_amt * shareRatio) : 0;
    }

    const total_charge_amt = toCurrency(item.total_charge || 0);
    const totalCharge = total_charge_amt !== 0 ? toCurrency(total_charge_amt * shareRatio) : 0;

    return {
        ...item,
        sub_total,
        nlc_price,
        discount_amt,
        vip_discount_amt,
        taxable_amt,
        igst_rate,
        cgst_rate,
        sgst_rate,
        igst_amt,
        cgst_amt,
        sgst_amt,
        total_price,
        vip,
        very_special_discount_on: vipOn,
        totalCharge,
        received_qty: item.delivery_qty || item.received_qty,
        net_payable: total_price,
        netTotal: total_price,
    };
};

export const calculateSummary = (items: any[], isSameState: boolean, isRoundOff = true) => {
    const summary: any = {
        total: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        total_discount_amt: 0,
        total_taxable_amt: 0,
        netTotal: 0,
        discountedAmount: 0,
        vip: 0,
        vip_discount_amt: 0,
        very_special_discount_on: 'after_tax',
        totalCharge: 0,
        is_round_off: Boolean(isRoundOff),
        rawNetTotal: 0,
        round_off: 0,
        finalNetTotal: 0,
    };

    const updatedItems = (items || []).map((item) => {
        const calculatedItem = calculateItemTotals(item, isSameState);

        summary.total = sumDecimals([summary.total, calculatedItem.sub_total]);
        summary.cgst = sumDecimals([summary.cgst, calculatedItem.cgst_amt]);
        summary.sgst = sumDecimals([summary.sgst, calculatedItem.sgst_amt]);
        summary.igst = sumDecimals([summary.igst, calculatedItem.igst_amt]);
        summary.total_discount_amt = sumDecimals([summary.total_discount_amt, calculatedItem.discount_amt]);
        summary.total_taxable_amt = sumDecimals([summary.total_taxable_amt, calculatedItem.taxable_amt]);
        summary.netTotal = sumDecimals([summary.netTotal, calculatedItem.total_price]);
        summary.vip = sumDecimals([summary.vip, calculatedItem.vip]);
        summary.vip_discount_amt = sumDecimals([summary.vip_discount_amt, calculatedItem.vip_discount_amt || 0]);
        summary.totalCharge = sumDecimals([summary.totalCharge, calculatedItem.totalCharge]);

        return calculatedItem;
    });

    // If full SO is returned cleanly, carry exact order VIP & Charge (do NOT carry SO round_off)
    const first = updatedItems[0];
    const vipOn = resolveVipDiscountOn(first, 'after_tax');
    if (first && vipOn !== 'before_tax' && toCurrency(first.order_sub_total) > 0 && summary.netTotal === toCurrency(first.order_sub_total)) {
        summary.vip = toCurrency(first.very_special_discount_amt || 0);
        summary.totalCharge = toCurrency(first.total_charge || 0);
    } else if (first && toCurrency(first.order_sub_total) > 0 && summary.netTotal === toCurrency(first.order_sub_total)) {
        summary.totalCharge = toCurrency(first.total_charge || 0);
    }

    summary.very_special_discount_on = vipOn;
    summary.discountedAmount = summary.netTotal;
    const rawNetTotal = vipOn === 'before_tax'
        ? sumDecimals([summary.netTotal, summary.totalCharge])
        : sumDecimals([Math.max(0, toCurrency(summary.netTotal - summary.vip)), summary.totalCharge]);
    const roCalc = calculateRoundOff(rawNetTotal, Boolean(isRoundOff));
    summary.is_round_off = Boolean(isRoundOff);
    summary.rawNetTotal = roCalc.raw_net_payable;
    summary.round_off = roCalc.round_off;
    summary.finalNetTotal = roCalc.net_payable;

    return { updatedItems, summary };
};

export const prepareItemPayload = (items: any[]) => {
    return items
        .filter(item => Number(item.quantity || 0) > 0)
        .map(item => ({
            product_id: item.product_id,
            variant_id: item.variant_id,
            uom_id: item.uom_id,
            dc_id: item.dc_id,
            dc_item_id: item.dc_item_id,
            reason_id: item.reason_id,
            created_by: item.created_by,

            converted_qty: toQty(item.converted_qty || 0, 6, true),
            return_qty: toQty(item.quantity || 0, 6, true),
            unit_price: toCurrency(item.unit_price || 0, true),
            charges: toCurrency(item.charges || 0),
            nlc_price: toCurrency(item.nlc_price || 0),

            sub_total: toCurrency(item.sub_total || 0, true),
            taxable_amt: toCurrency(item.taxable_amt || 0, true),
            total_price: toCurrency(item.total_price || 0, true),
            net_payable: toCurrency(item.net_payable || 0, true),

            discount_type: item.discount_type || "percent",
            discount_value: toCurrency(item.discount_value || 0, true),
            discount_amt: toCurrency(item.discount_amt || 0, true),
            vip_discount_amt: toCurrency(item.vip_discount_amt || 0, true),

            cgst_rate: toCurrency(item.cgst_rate || 0, true),
            sgst_rate: toCurrency(item.sgst_rate || 0, true),
            igst_rate: toCurrency(item.igst_rate || 0, true),

            cgst_amt: toCurrency(item.cgst_amt || 0, true),
            sgst_amt: toCurrency(item.sgst_amt || 0, true),
            igst_amt: toCurrency(item.igst_amt || 0, true),

            ...(Array.isArray(item.serial_codes) ? { serial_codes: item.serial_codes } : {}),
            ...(Array.isArray(item.removed_serial_codes) ? { removed_serial_codes: item.removed_serial_codes } : {}),
        }));
};

export const prepareSummaryPayload = (summary: any) => ({
    total_amount: toCurrency(summary.finalNetTotal !== undefined ? summary.finalNetTotal : (summary.netTotal || 0)),
    round_off: toCurrency(summary.round_off || 0),
    is_round_off: summary.is_round_off !== undefined ? Boolean(summary.is_round_off) : true,
    sub_total: toCurrency(summary.total || 0),
    total_sgst_amt: toCurrency(summary.sgst || 0),
    total_cgst_amt: toCurrency(summary.cgst || 0),
    total_igst_amt: toCurrency(summary.igst || 0),
    total_taxable_amt: toCurrency(summary.total_taxable_amt || 0),
    discount_amt: toCurrency(summary.total_discount_amt || 0),
    very_special_discount_amt: toCurrency(summary.vip || 0),
    very_special_discount_on: summary.very_special_discount_on || 'after_tax',
    total_charge: toCurrency(summary.totalCharge || 0),
});

export const useSOReturnCalculation = (isSameState: boolean) => {
    const dispatch = useDispatch<AppDispatch>();
    const [items, setItems] = useState<any[]>([]);
    const [soReturnSummary, setSoReturnSummary] = useState<any>({
        total: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        netTotal: 0,
        total_taxable_amt: 0,
        total_discount_amt: 0,
        discountedAmount: 0,
        vip: 0,
        vip_discount_amt: 0,
        very_special_discount_on: 'after_tax',
        totalCharge: 0,
        is_round_off: true,
        rawNetTotal: 0,
        round_off: 0,
        finalNetTotal: 0,
    });
    const isRoundOffRef = useRef<boolean>(true);
    const [fieldValidationErrors, setFieldValidationErrors] = useState<Record<string, boolean>>({});
    const [hasValidationError, setHasValidationError] = useState(false);
    const requestIdRef = useRef<number>(0);
    const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

    const calculateGST = useCallback((data: any[], sameState: boolean, overrideRoundOff?: boolean) => {
        const activeRoundOff =
            overrideRoundOff !== undefined ? Boolean(overrideRoundOff) : isRoundOffRef.current;
        isRoundOffRef.current = activeRoundOff;

        if (!data || !Array.isArray(data) || data.length === 0) {
            const emptySummary = {
                total: 0,
                cgst: 0,
                sgst: 0,
                igst: 0,
                netTotal: 0,
                total_taxable_amt: 0,
                total_discount_amt: 0,
                discountedAmount: 0,
                vip: 0,
                vip_discount_amt: 0,
                very_special_discount_on: 'after_tax',
                totalCharge: 0,
                is_round_off: activeRoundOff,
                rawNetTotal: 0,
                round_off: 0,
                finalNetTotal: 0,
            };
            setItems([]);
            setSoReturnSummary(emptySummary);
            return emptySummary;
        }

        const { updatedItems, summary } = calculateSummary(data, sameState, activeRoundOff);
        setItems(updatedItems);
        setSoReturnSummary(summary);
        return summary;
    }, []);

    const onRoundOffChange = useCallback((val: boolean) => {
        const nextFlag = Boolean(val);
        isRoundOffRef.current = nextFlag;
        setItems((prevItems) => {
            const { updatedItems, summary } = calculateSummary(prevItems, isSameState, nextFlag);
            setSoReturnSummary(summary);
            return updatedItems;
        });
    }, [isSameState]);

    const onGetConvertedQty = useCallback(async (args: { item: any, uom_id?: number, quantity?: number, rowIndex: number, requestId: number }) => {
        const { item, uom_id, quantity, rowIndex, requestId } = args;
        const variantId = item.variant_id;
        const uomId = uom_id ?? item.uom_id;
        const qty = quantity ?? item.quantity;

        if (!uomId || qty === undefined || qty === null || qty === '' || !variantId || Number(qty) <= 0) {
            setItems(prevItems => {
                if (requestId !== requestIdRef.current) return prevItems;
                const updatedItems = [...prevItems];
                const currentItem = updatedItems[rowIndex];
                if (!currentItem) return prevItems;

                const newItem = { ...currentItem, converted_qty: 0 };
                const newErrors = { ...newItem.errors };
                delete newErrors.quantity;
                newItem.errors = newErrors;

                updatedItems[rowIndex] = newItem;
                const { updatedItems: finalItems, summary: newSummary } = calculateSummary(updatedItems, isSameState, isRoundOffRef.current);
                setSoReturnSummary(newSummary);
                return finalItems;
            });
            return;
        }

        let convertedQty: number | undefined;
        if (item.base_uom_id && uomId === item.base_uom_id) {
            convertedQty = Number(qty);
        } else {
            const res = await dispatch(GetConvertedQuantity({
                id: uomId,
                data: { quantity: Number(qty), variant_id: variantId }
            }));

            if (requestId !== requestIdRef.current) return;

            if (GetConvertedQuantity.fulfilled.match(res)) {
                convertedQty = res.payload?.data?.quantity;
            }
        }

        if (convertedQty === undefined) return;

        setItems(prevItems => {
            if (requestId !== requestIdRef.current) return prevItems;
            const updatedItems = [...prevItems];
            const currentItem = updatedItems[rowIndex];
            if (!currentItem) return prevItems;

            const newItem = { ...currentItem, converted_qty: convertedQty };

            // Stock validation
            const base_delivery_qty = Number(newItem.base_delivery_qty || newItem.delivery_qty || 0);
            const already_returned_qty = Number(newItem.already_returned_qty || 0);
            if (convertedQty > (base_delivery_qty - already_returned_qty)) {
                newItem.errors = { ...newItem.errors, quantity: 'Insufficient stock: Re-check store quantity' };
            } else {
                const newErrors = { ...newItem.errors };
                delete newErrors.quantity;
                newItem.errors = newErrors;
            }

            updatedItems[rowIndex] = newItem;
            const { updatedItems: finalItems, summary: newSummary } = calculateSummary(updatedItems, isSameState, isRoundOffRef.current);
            setSoReturnSummary(newSummary);
            return finalItems;
        });
    }, [dispatch, isSameState]);

    const debounceGetConvertedQty = useCallback((args: { item: any, uom_id?: number, quantity?: number, rowIndex: number }) => {
        const requestId = ++requestIdRef.current;
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = setTimeout(() => {
            onGetConvertedQty({ ...args, requestId });
        }, 300);
    }, [onGetConvertedQty]);

    const removeErrorsForItem = useCallback((so_id: any, variant_id: any, idx: number) => {
        const soKey = so_id || 'direct';
        const prefix = `${soKey}_${variant_id}_`;
        const suffix = `_${idx}`;

        setFieldValidationErrors(prevErrors => {
            const newErrors = { ...prevErrors };
            Object.keys(newErrors).forEach(key => {
                if (key.startsWith(prefix) && key.endsWith(suffix)) {
                    delete newErrors[key];
                }
            });
            return newErrors;
        });

        setHasValidationError(prev => {
            const remainingErrors = Object.keys(fieldValidationErrors).filter(key =>
                !(key.startsWith(prefix) && key.endsWith(suffix))
            );
            return remainingErrors.length > 0;
        });
    }, [fieldValidationErrors]);

    const handleItemChange = useCallback((index: number, rowData: any, field: string, value: any) => {
        if (field === 'uom_id' && value == null) return;
        if (index === -1) return;

        // Validation configuration
        const validationRules: Record<string, (val: any) => boolean> = {
            quantity: (val) => val === '' || val === '.' || (val !== null && !isNaN(Number(val))),
            unit_price: (val) => val !== null && val !== '' && !isNaN(Number(val)),
            reason_id: (val) => val !== null && val !== ''
        };

        // Handle validation
        const validationRule = validationRules[field];
        if (validationRule) {
            const isValid = validationRule(value);
            const errorKey = `${rowData?.dc_item_id}_${rowData?.variant_id}_${field}_${index}`;

            setFieldValidationErrors(prev => {
                const errors = { ...prev };
                if (!isValid) errors[errorKey] = true;
                else delete errors[errorKey];
                return errors;
            });

            setHasValidationError(prev => {
                const errors = { ...fieldValidationErrors, [errorKey]: !isValid };
                if (isValid) delete errors[errorKey];
                return Object.keys(errors).length > 0;
            });

            if (!isValid && value !== '') return;
        }

        setItems(prevItems => {
            const updatedItems = [...prevItems];
            const currentItem = { ...updatedItems[index] };
            const discount_type = currentItem.discount_type || 'percent';

            let processedValue = value;

            if (field === 'discount_type') {
                let discount_value = Number(currentItem.discount_value);
                const maxDiscount = value === 'percent' ? 100 : Number(currentItem.sub_total);
                if (discount_value > maxDiscount) {
                    currentItem.discount_value = maxDiscount;
                }

                processedValue = value;
            } else if (field === 'discount_value') {
                let discount_value = Number(value);
                const maxDiscount = discount_type === 'percent' ? 100 : Number(currentItem.sub_total);

                processedValue = discount_value < maxDiscount ? discount_value : maxDiscount;

            } else if (field === 'quantity') {
                processedValue = value;
            } else if (field === 'unit_price') {
                processedValue = value === '' ? '' : Number(value);
            }

            // Update item
            const updatedItem = {
                ...currentItem,
                [field]: processedValue,
                ...(field === 'uom_id' && { quantity: 0, converted_qty: 0 })
            };

            updatedItems[index] = updatedItem;

            // Trigger conversion if qty or uom changed
            if (field === 'quantity' || field === 'uom_id') {
                debounceGetConvertedQty({
                    item: updatedItem,
                    rowIndex: index,
                    ...(field === 'quantity' && { quantity: value === '' ? 0 : Number(value) }),
                    ...(field === 'uom_id' && { uom_id: value })
                });
            }

            const { updatedItems: finalItems, summary: newSummary } = calculateSummary(updatedItems, isSameState, isRoundOffRef.current);
            setSoReturnSummary(newSummary);
            return finalItems;
        });
    }, [isSameState, fieldValidationErrors, debounceGetConvertedQty]);

    const deleteLocalItem = useCallback((rowData: any, index: number) => {
        setItems(prevItems => {
            const updatedItems = [...prevItems];
            updatedItems.splice(index, 1);
            const { updatedItems: finalItems, summary: newSummary } = calculateSummary(updatedItems, isSameState, isRoundOffRef.current);
            setSoReturnSummary(newSummary);
            removeErrorsForItem(rowData?.dc_item_id || 'direct', rowData?.variant_id, index);
            return finalItems;
        });
    }, [isSameState, removeErrorsForItem]);

    const handleSOItemsFromPopup = useCallback((newItems: any[]) => {
        const prevItems = [...items];

        const existingSoReturnItemIds = new Set(prevItems.map(item => item.dc_item_id));
        const newItemsToAdd = newItems.filter(item => !existingSoReturnItemIds.has(item.dc_item_id));

        if (newItemsToAdd.length === 0) {
            return;
        }

        const data = [...prevItems, ...newItemsToAdd];
        calculateGST(data, isSameState);
    }, [items, isSameState, calculateGST]);

    const validationState = useMemo(() => ({
        allItemsHaveZeroReceivedQty: items.length > 0 && items.every(
            item => Number(item.quantity || 0) === 0
        ),
        ItemsHaveZeroPriceWithNoZeroQuantity: items.length > 0 && items.every(
            item => Number(item.unit_price || 0) === 0 &&
                Number(item.quantity || 0) !== 0 &&
                item.reason_id != null
        ),
        missingReasons: items.some(
            item => Number(item.quantity || 0) > 0 && !item.reason_id
        ),
        approveValidation: hasValidationError || items.length === 0 ||
            items.some(item => item.errors?.quantity),
    }), [items, hasValidationError]);

    const soSumaryPayload = useCallback((summary: any) => {
        return prepareSummaryPayload(summary);
    }, []);

    return {
        items,
        setItems,
        soReturnSummary,
        setSoReturnSummary,
        fieldValidationErrors,
        hasValidationError,
        handleItemChange,
        handleSOItemsFromPopup,
        deleteLocalItem,
        validationState,
        soSumaryPayload,
        calculateGST,
        onRoundOffChange,
        prepareItemPayload,
        prepareSummaryPayload,
    };
};

export default useSOReturnCalculation;
