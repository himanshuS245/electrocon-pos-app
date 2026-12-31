import { useCallback, useEffect, useState } from "react";
import {
    calculateOrderSummary,
    calculateOrderWithVip,
    resolveVipDiscountOn,
    sumDecimals,
    toCurrency,
    toQty,
    toSafeNumber,
} from "@/src/helpers/decimalHelper";

// Each item has two prices that drive each other:
//   selling_price - excl. GST, incl_price - incl. GST.
// price_inclusive tells which one the user entered; includeGst (customer category) picks the
// default for newly added items: product price goes into incl_price when on, selling_price when off.
export const useSo = ({ isSameState, includeGst = false }: { isSameState: boolean; includeGst?: boolean }) => {
    const [termsId, setTermsId] = useState<any>(null);
    const [items, setItems] = useState<any>([]);
    // Commission agents state
    const [selectedCommissions, setSelectedCommissions] = useState<any[]>([]);

    const [soSummary, setSoSummary] = useState<any>({
        total: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        netTotal: 0,
        very_special_discount_on: "before_tax",
        very_special_discount_type: "percent",
        very_special_discount_value: 0,
        very_special_discount_amt: 0,
        discountedAmount: 0,
        customer_paid: 0,
        payment_type: 'Cash',
        total_discount_amt: 0,
        net_amount: 0,
        total_paid: 0,
        charges: [],
        total_charge: 0,
        total_charge_gst: 0,
        total_amount: 0,
        rawNetPayable: 0,
        round_off: 0,
        is_round_off: true,
    });

    const calculateSummaryAndDiscount = (summary: any) => {
        const vipOn = resolveVipDiscountOn({ very_special_discount_on: summary.very_special_discount_on }, "before_tax");
        const baseNetAmount = summary.net_amount ?? summary.netTotal ?? 0;
        const isRoundOff = summary.is_round_off !== undefined ? Boolean(summary.is_round_off) : true;
        const {
            very_special_discount_amt,
            vipError,
            rawNetPayable,
            round_off,
            discountedAmount,
        } = calculateOrderSummary({
            netTotal: baseNetAmount,
            verySpecialDiscountType: summary.very_special_discount_type || "percent",
            verySpecialDiscountValue: summary.very_special_discount_value || 0,
            verySpecialDiscountOn: vipOn,
            precomputedVipAmt: vipOn === "before_tax" ? (summary.very_special_discount_amt || 0) : null,
            charges: summary.charges || [],
            totalCharge: summary.total_charge || 0,
            totalChargeGst: summary.total_charge_gst || 0,
            totalAmountWithCharges: summary.total_amount || 0,
            isRoundOff,
        });

        const nextSummary: any = {
            ...summary,
            errors: { ...(summary.errors || {}) },
            net_amount: baseNetAmount,
            very_special_discount_on: vipOn,
            very_special_discount_amt,
            rawNetPayable,
            round_off,
            is_round_off: isRoundOff,
            discountedAmount,
        };
        if (vipError && vipOn !== "before_tax") {
            nextSummary.errors.very_special_discount_value = vipError;
        } else if (vipOn !== "before_tax") {
            delete nextSummary.errors.very_special_discount_value;
        }

        return nextSummary;
    };

    const discountArray = [
        { label: '%', value: 'percent' },
        { label: '₹', value: 'fixed' }
    ];

    const getCalculatedSO = (data: any[], currentSummary = soSummary, overrideIsSameState?: boolean) => {
        const activeIsSameState = overrideIsSameState !== undefined ? overrideIsSameState : isSameState;
        const vipOn = resolveVipDiscountOn({ very_special_discount_on: currentSummary?.very_special_discount_on }, "before_tax");
        const isRoundOff = currentSummary?.is_round_off !== undefined ? Boolean(currentSummary.is_round_off) : true;

        const calcResult = calculateOrderWithVip({
            items: data || [],
            isSameState: activeIsSameState,
            verySpecialDiscountType: currentSummary?.very_special_discount_type || "percent",
            verySpecialDiscountValue: currentSummary?.very_special_discount_value || 0,
            verySpecialDiscountOn: vipOn,
            charges: currentSummary?.charges || [],
            totalCharge: currentSummary?.total_charge || 0,
            totalChargeGst: currentSummary?.total_charge_gst || 0,
            totalAmountWithCharges: currentSummary?.total_amount || 0,
            isRoundOff,
        });

        const nextErrors: any = { ...(currentSummary?.errors || {}) };
        if (calcResult.vipError) {
            nextErrors.very_special_discount_value = calcResult.vipError;
        } else {
            delete nextErrors.very_special_discount_value;
        }

        const summary = {
            ...currentSummary,
            total: calcResult.total,
            cgst: calcResult.cgst,
            sgst: calcResult.sgst,
            igst: calcResult.igst,
            netTotal: calcResult.netTotal,
            total_discount_amt: calcResult.total_discount_amt,
            net_amount: calcResult.netTotal,
            total_taxable_amt: calcResult.total_taxable_amt,
            very_special_discount_on: calcResult.very_special_discount_on,
            very_special_discount_amt: calcResult.very_special_discount_amt,
            rawNetPayable: calcResult.rawNetPayable,
            round_off: calcResult.round_off,
            is_round_off: isRoundOff,
            discountedAmount: calcResult.discountedAmount,
            errors: nextErrors,
        };

        return { updated_items: calcResult.items, summary };
    };

    const recalculateCommissions = (taxableAmt: number) => {
        const safeTaxable = toSafeNumber(taxableAmt, 0);
        setSelectedCommissions((prev: any[]) =>
            prev.map((c: any) => {
                const val = toSafeNumber(c.commission_value, 0);
                const amt = c.commission_type === 'Percentage'
                    ? toCurrency((safeTaxable * val) / 100)
                    : toCurrency(val);
                return { ...c, commission_amount: amt };
            })
        );
    };

    const calculationSO = (data: any[], initialSummary?: any, overrideIsSameState?: boolean) => {
        const mergedSummary = initialSummary ? { ...soSummary, ...initialSummary } : soSummary;
        const { updated_items, summary } = getCalculatedSO(data, mergedSummary, overrideIsSameState);
        setItems(updated_items);
        setSoSummary(summary);

        // Auto-recalculate commissions whenever items change (matching web useSo.js behavior)
        recalculateCommissions(summary.total_taxable_amt || 0);

        return summary;
    };

    const handleValueChange = (rowData: any, field: string, value: any, rowIndex: number) => {
        setItems((prevItems: any[]) => {
            const itemData = [...prevItems];
            const item = { ...itemData[rowIndex] };

            const quantity = parseFloat(field === 'quantity' ? (value || '0') : item.quantity) || 0;
            const isPriceField = field === 'selling_price' || field === 'incl_price';
            const selling_price = Number(isPriceField ? value : item.selling_price);
            const enteredPrice = Number(item.price_inclusive ? item.incl_price : item.selling_price);
            const discount_type = field === 'discount_type' ? value : (item.discount_type || 'percent');
            const discount_value = field === 'discount_value' ? Number(value) : (item.discount_value || 0);
            const maxDiscount = discount_type === 'percent' ? 100 : Number(item.quantity) * enteredPrice;

            let processedValue = value;

            let isDecimalAllow = item.is_decimal_allow;
            if (field === 'uom_id') {
                const selectedUom = item.allowUoms?.find((u: any) => u.uom_id === Number(value));
                if (selectedUom) {
                    isDecimalAllow = selectedUom.is_decimal_allow === 1;
                }
            }

            if (field === 'discount_type') {
                if (discount_value > maxDiscount) {
                    item.discount_value = maxDiscount;
                }
                processedValue = value;
            } else if (field === 'discount_value') {
                processedValue = discount_value < maxDiscount ? discount_value : maxDiscount;
            } else if (field === 'quantity') {
                const numValue = (value === '' || isNaN(parseFloat(value))) ? 0 : parseFloat(value);
                if (value === '' || !value || numValue <= 0) {
                    if (!item.errors) item.errors = {};
                    item.errors.quantity = `Quantity must be valid`;
                } else {
                    if (item.errors) delete item.errors.quantity;
                }
                let maxDiscountForQuantity = discount_type === 'percent' ? 100 : numValue * enteredPrice;
                item.discount_value = discount_value < maxDiscountForQuantity ? discount_value : maxDiscountForQuantity;
                processedValue = value === '' ? '' : (isDecimalAllow ? numValue : Math.floor(numValue));
            } else if (field === 'uom_id') {
                if (value == null) return prevItems;
                processedValue = Number(value);
            } else {
                if (!value || selling_price <= 0) {
                    if (!item.errors) item.errors = {};
                    item.errors.selling_price = `selling_price must be valid`;
                } else {
                    if (item.errors) delete item.errors.selling_price;
                }
                processedValue = Number(value);
            }

            const updatedItem = {
                ...item,
                [field]: processedValue,
                ...(field === "uom_id" && {
                    quantity: 0,
                    is_decimal_allow: isDecimalAllow
                }),
                // Whichever price field the user typed in becomes the source price
                ...(isPriceField && { price_inclusive: field === 'incl_price' }),
            };

            itemData[rowIndex] = updatedItem;
            const { updated_items, summary } = getCalculatedSO(itemData);
            setSoSummary(summary);
            recalculateCommissions(summary.total_taxable_amt || 0);
            return updated_items;
        });
    };


    const onDiscountChange = (key: string, value: any) => {
        const overrides: any = { [key]: value };
        if (key === 'very_special_discount_type' && value === 'percent' && Number(soSummary?.very_special_discount_value || 0) > 100) {
            overrides.very_special_discount_value = 100;
        }
        calculationSO(items, overrides);
    };

    const onRoundOffChange = (val: boolean) => {
        setSoSummary((prev: any) => calculateSummaryAndDiscount({ ...prev, is_round_off: Boolean(val) }));
    };

    const setDataInItems = (dataArray: any[]) => {
        const dataList = Array.isArray(dataArray) ? dataArray : [dataArray];

        setItems((prevItems: any[]) => {
            let updatedItems = [...prevItems];

            dataList.forEach((data: any) => {
                const alreadyAddedIndex = updatedItems.findIndex((item: any) => {
                    if (item.store_stock_id && data.store_stock_id) {
                        return item.store_stock_id === data.store_stock_id;
                    }
                    return item.variant_id === data.variant_id && !item.store_stock_id && !data.store_stock_id;
                });

                const gst_rate = Number(data.gst_rate || 0);
                const selling_price = Number(data.selling_price || 0);

                if (alreadyAddedIndex === -1) {
                    const newItem = {
                        allowUoms: data.allowUoms,
                        uom_id: data.uom_id,
                        base_uom_id: data.base_uom_id,
                        base_uom_code: data.base_uom_code,
                        uom_code: data.uom_code,
                        uom_name: data.uom_name,
                        product_image: data.product_image,
                        variant_image: data.variant_image,
                        store_stock_id: data.store_stock_id,
                        product_variant_name: data.product_variant_name,
                        hsn_code: data.hsn_code,
                        variant_id: data.variant_id,
                        vendor_id: data.vendor_id,
                        is_include_gst: data.is_include_gst,
                        selling_price,
                        base_price: selling_price,
                        price_inclusive: data.price_inclusive !== undefined ? !!data.price_inclusive : includeGst,
                        incl_price: data.incl_price !== undefined ? Number(data.incl_price) : selling_price,
                        so_item_id: data.so_item_id,
                        store_stock_quantity: Number(data.store_stock_quantity !== undefined ? data.store_stock_quantity : (data.quantity || 0)),
                        quantity: (data.quantity !== undefined && Number(data.quantity) > 0) ? Number(data.quantity) : 1.00,
                        discount_type: data.discount_type || "percent",
                        discount_value: data.discount_value !== undefined ? Number(data.discount_value) : 0,
                        discount_amt: Number(data.discount_amt || 0),
                        gst_rate,
                        sub_total: Number(data.sub_total || 0),
                        taxable_amt: Number(data.taxable_amt || 0),
                        igst_rate: Number(data.igst_rate || 0),
                        cgst_rate: Number(data.cgst_rate || 0),
                        sgst_rate: Number(data.sgst_rate || 0),
                        igst_amt: Number(data.igst_amt || 0),
                        cgst_amt: Number(data.cgst_amt || 0),
                        sgst_amt: Number(data.sgst_amt || 0),
                        total: Number(data.total || 0),
                        net_payable: Number(data.net_payable || 0),
                        converted_qty: (data.converted_qty !== undefined && Number(data.converted_qty) > 0) ? Number(data.converted_qty) : 1.00,
                        is_decimal_allow: data.allowUoms?.find((u: any) => u.uom_id === (data.uom_id || data.base_uom_id))?.is_decimal_allow === 1,
                        serial_codes: data.matched_serial_code ? [data.matched_serial_code] : (Array.isArray(data.serial_codes) ? data.serial_codes : []),
                        removed_serial_codes: Array.isArray(data.removed_serial_codes) ? data.removed_serial_codes : [],
                        errors: {}
                    };
                    updatedItems.push(newItem);
                } else {
                    const existingItem = updatedItems[alreadyAddedIndex];
                    const existingSerials = Array.isArray(existingItem.serial_codes) ? existingItem.serial_codes : [];
                    const matchedSerial = data.matched_serial_code || null;
                    if (matchedSerial) {
                        const dup = existingSerials.some((sc: any) => {
                            const codeVal = (sc && typeof sc === 'object') ? sc.code : sc;
                            return String(codeVal || '').trim().toLowerCase() === String(matchedSerial.code || '').trim().toLowerCase();
                        });
                        if (dup) {
                            return;
                        }
                    }
                    const newQuantity = (Number(existingItem.quantity) || 0) + 1;
                    updatedItems[alreadyAddedIndex] = {
                        ...existingItem,
                        quantity: newQuantity,
                        gst_rate,
                        serial_codes: matchedSerial ? [...existingSerials, matchedSerial] : existingSerials
                    };
                }
            });

            // Re-calculate summary after updating items
            const { updated_items, summary } = getCalculatedSO(updatedItems);
            setSoSummary(summary);
            recalculateCommissions(summary.total_taxable_amt || 0);
            return updated_items;
        });
    };

    // Customer changed: re-apply the product price as GST-inclusive or exclusive on every added item
    useEffect(() => {
        if (!items.length) return;
        calculationSO(items.map((item: any) => {
            if (item.base_price == null) return item;
            return includeGst
                ? { ...item, price_inclusive: true, incl_price: item.base_price }
                : { ...item, price_inclusive: false, selling_price: item.base_price };
        }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [includeGst]);

    const buildPayload = (itemsList: any[]) => itemsList.map((it: any) => ({
        variant_id: it.variant_id,
        quantity: toQty(it.quantity, 6),
        store_stock_id: it.store_stock_id,
        so_item_id: it.so_item_id,
        unit_price: toCurrency(it.selling_price),
        igst_amt: toCurrency(it.igst_amt),
        cgst_amt: toCurrency(it.cgst_amt),
        sgst_amt: toCurrency(it.sgst_amt),
        cgst_rate: it.cgst_rate,
        sgst_rate: it.sgst_rate,
        igst_rate: it.igst_rate,
        total_price: toCurrency(it.total),
        sub_total: toCurrency(it.sub_total),
        discount_type: it.discount_type,
        discount_value: it.discount_value,
        discount_amt: toCurrency(it.discount_amt),
        vip_discount_amt: toCurrency(it.vip_discount_amt || 0),
        net_payable: toCurrency(it.net_payable),
        taxable_amt: toCurrency(it.taxable_amt),
        uom_id: it.uom_id || it.base_uom_id,
        converted_qty: toQty(it.converted_qty || it.quantity, 6),
        is_include_gst: it.is_include_gst || false,
        serial_codes: Array.isArray(it.serial_codes)
            ? it.serial_codes.map((sc: any) => (sc && typeof sc === 'object' ? sc.code : sc))
            : [],
        removed_serial_codes: Array.isArray(it.removed_serial_codes) ? it.removed_serial_codes : [],
    }));

    const soSumaryPayload = (summary: any) => {
        const filteredCharges = (summary.charges || [])
            .filter((c: any) => c.charge_type_id && toSafeNumber(c.amount, 0) > 0)
            .map((c: any) => {
                const amt = toCurrency(c.amount);
                const gstAmt = toCurrency(c.gst_amount);
                const totAmt = toSafeNumber(c.total_amount, 0) ? toCurrency(c.total_amount) : toCurrency(amt + gstAmt);
                return {
                    ...(c.charge_id && { charge_id: c.charge_id }),
                    charge_type_id: c.charge_type_id,
                    charge_name: c.charge_name,
                    amount: amt,
                    gst_percentage: toCurrency(c.gst_percentage || 0),
                    gst_amount: gstAmt,
                    total_amount: totAmt,
                    account_id: (c.account_id && !isNaN(Number(c.account_id))) ? Number(c.account_id) : null,
                    is_gst_applicable: c.is_gst_applicable || 0,
                };
            });

        const totalChargeGross = sumDecimals(filteredCharges.map((c: any) => c.total_amount));
        const totalChargeGst = sumDecimals(filteredCharges.map((c: any) => c.gst_amount));

        return {
            so_total_price: toCurrency(summary.total),
            total_cgst_amt: toCurrency(summary.cgst),
            total_sgst_amt: toCurrency(summary.sgst),
            total_igst_amt: toCurrency(summary.igst),
            so_sub_total: toCurrency(summary.netTotal),
            total_taxable_amt: toCurrency(summary.total_taxable_amt),
            discount_amt: toCurrency(summary.total_discount_amt),
            very_special_discount_on: resolveVipDiscountOn({ very_special_discount_on: summary.very_special_discount_on }, "before_tax"),
            very_special_discount_type: summary.very_special_discount_type,
            very_special_discount_value: summary.very_special_discount_value,
            very_special_discount_amt: toCurrency(summary.very_special_discount_amt),
            round_off: toCurrency(summary.round_off || 0),
            is_round_off: summary.is_round_off !== undefined ? Boolean(summary.is_round_off) : true,
            so_net_payable: toCurrency(summary.discountedAmount),
            terms_id: termsId,
            charges: filteredCharges,
            total_charge: totalChargeGross,
            total_charge_gst: totalChargeGst,
            commissions: selectedCommissions.map((c: any) => ({
                ...(c.so_commission_id && { so_commission_id: c.so_commission_id }),
                commission_person_id: c.commission_person_id,
                commission_type: c.commission_type || 'Percentage',
                commission_value: toCurrency(c.commission_value),
                commission_amount: toCurrency(c.commission_amount),
            }))
        }
    };

    const onChargesChange = (data: any) => {
        setSoSummary((prev: any) => {
            const updated = {
                ...prev,
                charges: data.charges || [],
                total_charge: data.total_charge || 0,
                total_charge_gst: data.total_charge_gst || 0,
                total_amount: data.total_amount || 0,
            };
            return calculateSummaryAndDiscount(updated);
        });
    };

    const handleItemDelete = (index: number) => {
        setItems((prevItems: any[]) => {
            const updatedItems = [...prevItems];
            updatedItems.splice(index, 1);

            const { updated_items, summary } = getCalculatedSO(updatedItems);
            setSoSummary(summary);
            recalculateCommissions(summary.total_taxable_amt || 0);
            return updated_items;
        });
    };

    const handleWeightSelect = (weight: number, rowIndex: number) => {
        handleValueChange(null, 'quantity', weight, rowIndex);
    };

    // ── Commission helpers ───────────────────────────────────────────────────
    const addCommissionAgent = (agent: any) => {
        setSelectedCommissions((prev: any[]) => {
            if (prev.some((c) => c.commission_person_id === agent.commission_person_id)) return prev;
            // Calculate commission_amount immediately on add
            const taxable = soSummary.total_taxable_amt || 0;
            const rate = Number(agent.commission_value || 0);
            const type = agent.commission_type || 'Percentage';
            const amt = type === 'Percentage'
                ? Number(((taxable * rate) / 100).toFixed(2))
                : rate;
            return [
                ...prev,
                {
                    commission_person_id: agent.commission_person_id,
                    name: agent.name || '',
                    role: agent.role || '',
                    commission_type: type,
                    commission_value: rate,
                    commission_amount: amt,
                    default_rate: rate,
                },
            ];
        });
    };

    const removeCommissionAgent = (id: string | number) => {
        setSelectedCommissions((prev: any[]) => prev.filter((c) => c.commission_person_id !== id));
    };

    const updateCommissionAgent = (id: string | number, field: string, value: any, netPayable = 0) => {
        setSelectedCommissions((prev: any[]) =>
            prev.map((c: any) => {
                if (c.commission_person_id !== id) return c;
                const updated = { ...c, [field]: value };
                // Use total_taxable_amt as base (matching web behavior)
                const taxable = soSummary.total_taxable_amt || netPayable;
                const type = field === 'commission_type' ? value : updated.commission_type;
                const val = Number(field === 'commission_value' ? value : updated.commission_value) || 0;
                if (field === 'commission_type') {
                    // When switching type, preserve current amount
                    if (value === 'Fixed') {
                        updated.commission_value = Number(c.commission_amount || 0);
                        updated.commission_amount = Number(c.commission_amount || 0);
                    } else {
                        const rate = Number(c.default_rate || c.commission_value || 0);
                        updated.commission_value = rate;
                        updated.commission_amount = Number(((taxable * rate) / 100).toFixed(2));
                    }
                } else if (field === 'commission_value') {
                    if (type === 'Fixed') {
                        updated.commission_amount = val;
                    } else {
                        updated.commission_amount = Number(((taxable * val) / 100).toFixed(2));
                    }
                }
                return updated;
            })
        );
    };

    const recalcCommissions = (netPayable: number) => {
        setSelectedCommissions((prev: any[]) =>
            prev.map((c) => ({
                ...c,
                commission_amount:
                    c.commission_type === 'Percentage'
                        ? (netPayable * Number(c.commission_value)) / 100
                        : Number(c.commission_value),
            }))
        );
    };

    return {
        items,
        setItems,
        soSummary,
        setSoSummary,
        calculationSO,
        handleValueChange,
        handleItemDelete,
        setDataInItems,
        termsId,
        setTermsId,
        buildPayload,
        soSumaryPayload,
        onDiscountChange,
        handleWeightSelect,
        discountArray,
        selectedCommissions,
        setSelectedCommissions,
        addCommissionAgent,
        removeCommissionAgent,
        updateCommissionAgent,
        recalcCommissions,
        onChargesChange,
        onRoundOffChange,
        calculateSummaryAndDiscount,
    };
};
