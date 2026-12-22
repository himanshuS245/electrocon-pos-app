import { useCallback, useState, useEffect, useRef } from "react";
import useAllowNegativeStock from "@/src/hooks/useAllowNegativeStock";
import {
    calculateLineItem,
    calculateRoundOff,
    sumDecimals,
    toCurrency,
    toQty,
} from "@/src/helpers/decimalHelper";

// includeGst: customer category treats the cart price as GST-inclusive (backend splits it the same way)
export const useSoCart = ({
    isSameState,
    includeGst = false,
    storeStateMap = {},
    customerState = "",
}: {
    isSameState: boolean;
    includeGst?: boolean;
    storeStateMap?: Record<string, string>;
    customerState?: string;
}) => {
    const allowNegativeStock = useAllowNegativeStock();
    const allowNegativeStockRef = useRef(allowNegativeStock);
    const [items, setItems] = useState<any[]>([]);
    const [soSummary, setSoSummary] = useState<any>({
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
    const [hasValidationError, setHasValidationError] = useState(false);
    const [fieldValidationErrors, setFieldValidationErrors] = useState<any>({});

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

    const computeGroupedRoundOff = useCallback((updatedItems: any[], isRoundOffFlag: boolean) => {
        const storeTotals = new Map<string, number[]>();
        updatedItems.forEach((item: any) => {
            const key = String(item.store_id ?? 'default');
            if (!storeTotals.has(key)) storeTotals.set(key, []);
            storeTotals.get(key)!.push(toCurrency(item.total || 0));
        });

        const roundOffs: number[] = [];
        const netTotals: number[] = [];
        const rawTotals: number[] = [];

        storeTotals.forEach((vals) => {
            const storeRaw = sumDecimals(vals);
            const ro = calculateRoundOff(storeRaw, isRoundOffFlag);
            rawTotals.push(ro.raw_net_payable);
            roundOffs.push(ro.round_off);
            netTotals.push(ro.net_payable);
        });

        return {
            raw_net_payable: sumDecimals(rawTotals),
            round_off: sumDecimals(roundOffs),
            netTotal: sumDecimals(netTotals),
        };
    }, []);

    const calculateSO = useCallback((list: any[], overrideRoundOff?: boolean) => {
        const activeRoundOff =
            overrideRoundOff !== undefined
                ? Boolean(overrideRoundOff)
                : (soSummary.is_round_off !== undefined ? Boolean(soSummary.is_round_off) : true);

        if (!list || list.length === 0) {
            return {
                updatedItems: [],
                summary: {
                    total: 0,
                    gst_amt: 0,
                    cgst: 0,
                    sgst: 0,
                    igst: 0,
                    netTotal: 0,
                    raw_net_payable: 0,
                    round_off: 0,
                    is_round_off: activeRoundOff,
                    total_taxable_amt: 0,
                }
            };
        }

        const updatedItems = list.map((data: any) => {
            const price = Number(data.price || 0);
            const rawQty = data.quantity;
            const quantity = (rawQty === '' || rawQty === undefined || rawQty === null || isNaN(parseFloat(rawQty))) ? 0 : parseFloat(rawQty);
            const gst_rate = Number(data.gst_rate || 0);

            const storeState = storeStateMap?.[String(data.store_id)] || '';
            const custState = customerState || '';
            const itemIsSameState = (storeState && custState)
                ? storeState.trim().toLowerCase() === custState.trim().toLowerCase()
                : isSameState;

            const calc = calculateLineItem({
                qty: quantity,
                unitPrice: price,
                inclPrice: price,
                gstRate: gst_rate,
                isSameState: itemIsSameState,
                priceInclusive: includeGst,
            });
            const item_gst_amt = sumDecimals([calc.cgst_amt, calc.sgst_amt, calc.igst_amt]);

            return {
                ...data,
                excl_price: calc.selling_price,
                incl_price: calc.incl_price,
                sub_total: calc.sub_total,
                taxable_amt: calc.taxable_amt,
                gst_amt: item_gst_amt,
                igst_rate: calc.igst_rate,
                cgst_rate: calc.cgst_rate,
                sgst_rate: calc.sgst_rate,
                igst_amt: calc.igst_amt,
                cgst_amt: calc.cgst_amt,
                sgst_amt: calc.sgst_amt,
                total: calc.total_price,
                total_amount: calc.sub_total,
                net_payable: calc.net_payable,
            };
        });

        const total_taxable_amt = sumDecimals(updatedItems.map((i) => i.taxable_amt));
        const total_cgst = sumDecimals(updatedItems.map((i) => i.cgst_amt));
        const total_sgst = sumDecimals(updatedItems.map((i) => i.sgst_amt));
        const total_igst = sumDecimals(updatedItems.map((i) => i.igst_amt));
        const total_gst_amt = sumDecimals([total_cgst, total_sgst, total_igst]);
        const { raw_net_payable, round_off, netTotal } = computeGroupedRoundOff(updatedItems, activeRoundOff);

        return {
            updatedItems,
            summary: {
                total: total_taxable_amt,
                gst_amt: total_gst_amt,
                cgst: total_cgst,
                sgst: total_sgst,
                igst: total_igst,
                raw_net_payable,
                round_off,
                is_round_off: activeRoundOff,
                netTotal,
                total_taxable_amt
            }
        };
    }, [isSameState, includeGst, storeStateMap, customerState, soSummary.is_round_off, computeGroupedRoundOff]);

    const onRoundOffChange = useCallback((val: boolean) => {
        const nextFlag = Boolean(val);
        const { raw_net_payable, round_off, netTotal } = computeGroupedRoundOff(items, nextFlag);
        setSoSummary((prev: any) => ({
            ...prev,
            is_round_off: nextFlag,
            raw_net_payable,
            round_off,
            netTotal,
        }));
    }, [items, computeGroupedRoundOff]);

    const handleItemChange = (rowData: any, field: string, value: any) => {
        // Use composite key for robust item identification
        const index = items.findIndex((item: any) =>
            (item.cart_items_id && item.cart_items_id === rowData.cart_items_id) ||
            (!item.cart_items_id && item.variant_id === rowData.variant_id)
        );

        if (field === 'uom_id' && value == null) return;
        if (index === -1) return;

        const updatedItems: any[] = [...items];
        const currentItem = updatedItems[index];

        const errors: any = { ...fieldValidationErrors };
        const validations: any = {
            quantity: { isValid: value !== null && value !== '' && !Number.isNaN(value) && value > 0 },
            price: { isValid: value !== null && value !== '' && !isNaN(value) && value > 0 },
            uom_id: { isValid: value !== null && value !== '' && !isNaN(value) && value > 0 },
        };

        if (validations[field]) {
            if (!validations[field].isValid) {
                errors[`${rowData.variant_id}_${field}`] = true;
            } else {
                delete errors[`${rowData.variant_id}_${field}`];
            }
        }

        setFieldValidationErrors(errors);

        const hasError = Object.keys(errors).length > 0;
        setHasValidationError(hasError);

        // Update item - keep quantity when UOM changes for better UX
        updatedItems[index] = {
            ...currentItem,
            [field]: value,
            ...(field === "uom_id" && { quantity: 0, converted_qty: 0 })
        };

        // Recalculate for all field changes including converted_qty
        const { updatedItems: calcItems, summary }: any = calculateSO(updatedItems);

        // VALIDATION PASS with edge case handling
        const validatedItems: any[] = calcItems.map((item: any) => {
            if (!item.errors) item.errors = {};

            // Handle missing store_stock_quantity (use total_quantity as fallback)
            const storeQty: number = parseFloat(
                item.store_stock_quantity ||
                item.total_quantity ||
                0
            );

            // Only validate if UOM conversion has occurred
            const hasConvertedQty = item.converted_qty !== undefined &&
                item.converted_qty !== null &&
                item.converted_qty !== '';

            if (hasConvertedQty) {
                const convertedQty = parseFloat(item.converted_qty);

                // Handle NaN from parseFloat
                if (!isNaN(convertedQty) && !isNaN(storeQty)) {
                    if (!allowNegativeStockRef.current && convertedQty > storeQty) {
                        item.errors.quantity = 'Insufficient stock: Re-check store quantity';
                    } else if (item.errors.quantity?.includes('Insufficient stock')) {
                        // Only remove stock-related errors, preserve other validation errors
                        delete item.errors.quantity;
                    }
                }
            }

            return item;
        });

        setItems(validatedItems);
        setSoSummary(summary);
    };

    const itemPayloadGenerate = (items: any[]) => items.map((it: any) => ({
        ...it,
        cart_items_id: it.cart_items_id,
        cart_token_id: it.cart_token_id,
        variant_id: it.variant_id,
        uom_id: it.uom_id || it.base_uom_id,
        quantity: toQty(it.quantity || 0, 6),
        price: toCurrency(it.price || 0),
        igst_rate: Number(it.igst_rate || 0),
        igst_amt: toCurrency(it.igst_amt || 0),
        cgst_rate: Number(it.cgst_rate || 0),
        cgst_amt: toCurrency(it.cgst_amt || 0),
        sgst_rate: Number(it.sgst_rate || 0),
        sgst_amt: toCurrency(it.sgst_amt || 0),
        sub_total: toCurrency(it.sub_total ?? (Number(it.quantity || 0) * Number(it.price || 0))),
        total: toCurrency(it.total ?? 0),
        taxable_amt: toCurrency(it.taxable_amt ?? (Number(it.quantity || 0) * Number(it.price || 0))),
        converted_qty: toQty(it.converted_qty || it.quantity || 0, 6)
    }));

    const summaryPayloadGenerate = (summary: any) => ({
        total_gst_amt: toCurrency(summary.gst_amt),
        total_price: toCurrency(summary.total),
        round_off: toCurrency(summary.round_off || 0),
        is_round_off: summary.is_round_off !== undefined ? Boolean(summary.is_round_off) : true,
        cart_net_payable: toCurrency(summary.netTotal),
        total_taxable_amt: toCurrency(summary.total_taxable_amt),
        sub_total: toCurrency(summary.total)
    });

    return {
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
    }
}