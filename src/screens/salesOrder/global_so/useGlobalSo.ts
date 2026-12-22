import { useEffect, useState } from 'react';
import {
    calculateOrderSummary,
    calculateOrderWithVip,
    resolveVipDiscountOn,
    sumDecimals,
    toCurrency,
} from '@/src/helpers/decimalHelper';

// Each item has two prices that drive each other: selling_price (excl. GST) and incl_price (incl. GST).
// price_inclusive tells which one the user entered; includeGst (customer category) picks the default.
export const useGlobalSo = (includeGst = false) => {
    const [termsId, setTermsId] = useState<any>(null);
    const [items, setItems] = useState<any[]>([]);
    const [soSummary, setSoSummary] = useState<any>({
        total: 0,
        total_gst: 0,
        netTotal: 0,
        net_amount: 0,
        total_discount_amt: 0,
        total_taxable_amt: 0,
        very_special_discount_on: 'before_tax',
        very_special_discount_type: 'percent',
        very_special_discount_value: 0,
        very_special_discount_amt: 0,
        discountedAmount: 0,
        charges: [],
        total_charge: 0,
        total_charge_gst: 0,
        total_amount: 0,
        rawNetPayable: 0,
        round_off: 0,
        is_round_off: true,
    });

    const handleValueChange = (rowData: any, field: string, value: any, rowIndex: number) => {
        let itemData = [...items];
        const item = { ...itemData[rowIndex] };
        if (!item) return;

        const quantity = parseFloat(field === 'quantity' ? value : item.quantity);
        const isPriceField = field === 'selling_price' || field === 'incl_price';
        const selling_price = Number(isPriceField ? value : item.selling_price);
        const enteredPrice = Number(item.price_inclusive ? item.incl_price : item.selling_price);
        const discount_type = field === 'discount_type' ? value : (item.discount_type || 'percent');
        const discount_value = field === 'discount_value' ? Number(value) : (item.discount_value || 0);
        let maxDiscount = discount_type === 'percent' ? 100 : Number(item.quantity) * enteredPrice;

        if (field === 'store_id') {
            const updatedItem = {
                ...item,
                store_id: value,
                store_name: rowData?.store_name || item.store_name,
            };
            itemData[rowIndex] = updatedItem;
            calculationGlobalSO(itemData);
            return;
        }

        let processedValue: any = value;

        if (field === 'store_name') {
            processedValue = value;
        } else if (field === 'discount_type') {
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
                item.errors.quantity = 'Quantity must be valid';
            } else {
                if (item.errors) delete item.errors.quantity;
            }
            let maxDiscountForQuantity = discount_type === 'percent' ? 100 : numValue * enteredPrice;
            item.discount_value = discount_value < maxDiscountForQuantity ? discount_value : maxDiscountForQuantity;
            processedValue = value === '' ? '' : numValue;
        } else if (field === 'uom_id') {
            if (value == null) return;
            processedValue = value;
        } else {
            if (!value || selling_price <= 0) {
                if (!item.errors) item.errors = {};
                item.errors.selling_price = 'selling_price must be valid';
            } else {
                if (item.errors) delete item.errors.selling_price;
            }
            processedValue = Number(value);
        }

        const updatedItem = {
            ...item,
            [field]: processedValue,
            ...(field === 'uom_id' && { quantity: 0 }),
            // Whichever price field the user typed in becomes the source price
            ...(isPriceField && { price_inclusive: field === 'incl_price' }),
        };

        itemData[rowIndex] = updatedItem;
        calculationGlobalSO(itemData);
    };

    const calculateSummaryAndDiscount = (summary: any) => {
        const vipOn = resolveVipDiscountOn({ very_special_discount_on: summary.very_special_discount_on }, 'before_tax');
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
            verySpecialDiscountType: summary.very_special_discount_type || 'percent',
            verySpecialDiscountValue: summary.very_special_discount_value || 0,
            verySpecialDiscountOn: vipOn,
            precomputedVipAmt: vipOn === 'before_tax' ? (summary.very_special_discount_amt || 0) : null,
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
        if (vipError && vipOn !== 'before_tax') {
            nextSummary.errors.very_special_discount_value = vipError;
        } else if (vipOn !== 'before_tax') {
            delete nextSummary.errors.very_special_discount_value;
        }

        return nextSummary;
    };

    const calculationGlobalSO = (data: any[], summaryOverrides?: any) => {
        const mergedSummary = summaryOverrides ? { ...soSummary, ...summaryOverrides } : soSummary;
        const hasItems = Array.isArray(data) && data.length > 0;
        const effectiveVipType = hasItems ? (mergedSummary.very_special_discount_type || 'percent') : 'percent';
        const effectiveVipVal = hasItems ? (mergedSummary.very_special_discount_value || 0) : 0;
        const effectiveVipOn = resolveVipDiscountOn({ very_special_discount_on: mergedSummary.very_special_discount_on }, 'before_tax');
        const isRoundOff = mergedSummary.is_round_off !== undefined ? Boolean(mergedSummary.is_round_off) : true;

        const calcResult = calculateOrderWithVip({
            items: data || [],
            isSameState: true,
            verySpecialDiscountType: effectiveVipType,
            verySpecialDiscountValue: effectiveVipVal,
            verySpecialDiscountOn: effectiveVipOn,
            charges: mergedSummary.charges || [],
            totalCharge: mergedSummary.total_charge || 0,
            totalChargeGst: mergedSummary.total_charge_gst || 0,
            totalAmountWithCharges: mergedSummary.total_amount || 0,
            isRoundOff,
        });

        const updated_items = calcResult.items.map((it: any) => ({
            ...it,
            gst_rate: Number(it.gst_rate || 0),
            gst_amt: sumDecimals([it.cgst_amt, it.sgst_amt, it.igst_amt]),
        }));

        const nextErrors: any = { ...(mergedSummary.errors || {}) };
        if (calcResult.vipError) {
            nextErrors.very_special_discount_value = calcResult.vipError;
        } else {
            delete nextErrors.very_special_discount_value;
        }

        const summary = {
            ...mergedSummary,
            total: calcResult.total,
            total_taxable_amt: calcResult.total_taxable_amt,
            total_gst: sumDecimals([calcResult.cgst, calcResult.sgst, calcResult.igst]),
            netTotal: calcResult.netTotal,
            net_amount: calcResult.netTotal,
            total_discount_amt: calcResult.total_discount_amt,
            very_special_discount_on: calcResult.very_special_discount_on,
            very_special_discount_type: effectiveVipType,
            very_special_discount_value: effectiveVipVal,
            very_special_discount_amt: hasItems ? calcResult.very_special_discount_amt : 0,
            rawNetPayable: calcResult.rawNetPayable,
            round_off: calcResult.round_off,
            is_round_off: isRoundOff,
            discountedAmount: calcResult.discountedAmount,
            errors: nextErrors,
        };

        setItems(updated_items);
        setSoSummary(summary);
        return summary;
    };

    const onDiscountChange = (key: string, value: any) => {
        const overrides: any = { [key]: value };
        if (key === 'very_special_discount_type' && value === 'percent' && Number(soSummary?.very_special_discount_value || 0) > 100) {
            overrides.very_special_discount_value = 100;
        }
        calculationGlobalSO(items, overrides);
    };

    const onRoundOffChange = (val: boolean) => {
        setSoSummary((prev: any) => calculateSummaryAndDiscount({ ...prev, is_round_off: Boolean(val) }));
    };

    const onChargesChange = (data: any) => {
        setSoSummary((prev: any) => calculateSummaryAndDiscount({
            ...prev,
            charges: data.charges || [],
            total_charge: toCurrency(data.total_charge || 0),
            total_charge_gst: toCurrency(data.total_charge_gst || 0),
            total_amount: toCurrency(data.total_amount || 0),
        }));
    };

    /**
     * setDataInItems: Add selected items from AddSoItemModal into the items list.
     * For Global SO (no store_id), auto-assign store from allStores based on company_id.
     */
    const setDataInItems = (dataArray: any[], allStores: any[] = []) => {
        const dataList = Array.isArray(dataArray) ? dataArray : [dataArray];
        let updatedItems = [...items];

        dataList.forEach((data: any) => {
            let assignedStoreId = data.store_id || null;
            let assignedStoreName = data.store_name || '';

            // Auto-assign store if not already assigned
            if (!assignedStoreId && Array.isArray(allStores) && allStores.length > 0) {
                if (data.company_id) {
                    const compStores = allStores.filter(
                        (s: any) => String(s.company_id) === String(data.company_id) && (s.is_active === 1 || s.is_active === true)
                    );
                    if (compStores.length > 0) {
                        assignedStoreId = compStores[0].store_id;
                        assignedStoreName = compStores[0].store_name;
                    } else {
                        const anyCompStores = allStores.filter((s: any) => String(s.company_id) === String(data.company_id));
                        if (anyCompStores.length > 0) {
                            assignedStoreId = anyCompStores[0].store_id;
                            assignedStoreName = anyCompStores[0].store_name;
                        }
                    }
                }
                if (!assignedStoreId && allStores.length > 0) {
                    assignedStoreId = allStores[0].store_id;
                    assignedStoreName = allStores[0].store_name;
                }
            }

            let companyName = data.company_name || '';
            if (!companyName && data.company_id && Array.isArray(allStores)) {
                const foundComp = allStores.find((s: any) => String(s.company_id) === String(data.company_id));
                if (foundComp?.company_name) {
                    companyName = foundComp.company_name;
                }
            }

            if (assignedStoreId && !assignedStoreName && Array.isArray(allStores)) {
                const found = allStores.find((s: any) => String(s.store_id) === String(assignedStoreId));
                if (found) {
                    assignedStoreName = found.store_name;
                    if (!companyName && found.company_name) {
                        companyName = found.company_name;
                    }
                }
            }

            // Dedup: match by store_stock_id (if present) or variant_id + store_id combo
            const alreadyAddedIndex = updatedItems.findIndex((item: any) => {
                if (item.store_stock_id && data.store_stock_id) {
                    return item.store_stock_id === data.store_stock_id;
                }
                return (
                    item.variant_id === data.variant_id &&
                    item.store_id === assignedStoreId &&
                    !item.store_stock_id &&
                    !data.store_stock_id
                );
            });

            const gst_rate = Number(data.gst_rate || 0);
            const selling_price = Number(data.selling_price || 0);

            if (alreadyAddedIndex === -1) {
                const newItem = {
                    allowUoms: data.allowUoms || [],
                    uom_id: data.uom_id,
                    base_uom_id: data.base_uom_id,
                    base_uom_code: data.base_uom_code,
                    uom_code: data.uom_code,
                    uom_name: data.uom_name,
                    product_image: data.product_image,
                    variant_image: data.variant_image,
                    store_stock_id: data.store_stock_id || null,
                    store_id: assignedStoreId,
                    store_name: assignedStoreName,
                    company_id: data.company_id || null,
                    company_name: companyName,
                    product_variant_name: data.product_variant_name,
                    hsn_code: data.hsn_code,
                    variant_id: data.variant_id,
                    vendor_id: data.vendor_id,
                    is_include_gst: data.is_include_gst,
                    selling_price,
                    base_price: selling_price,
                    price_inclusive: includeGst,
                    incl_price: selling_price,
                    store_stock_quantity: Number(data.store_stock_quantity !== undefined ? data.store_stock_quantity : (data.quantity || 0)),
                    quantity: 1.0,
                    discount_type: 'percent',
                    discount_value: 0,
                    discount_amt: 0,
                    gst_rate,
                    sub_total: 0,
                    taxable_amt: 0,
                    gst_amt: 0,
                    total: 0,
                    net_payable: 0,
                    converted_qty: 0.0,
                    errors: {},
                };
                updatedItems.push(newItem);
            } else {
                const existingItem = updatedItems[alreadyAddedIndex];
                const newQuantity = (Number(existingItem.quantity) || 0) + 1;
                updatedItems[alreadyAddedIndex] = {
                    ...existingItem,
                    quantity: newQuantity,
                    gst_rate,
                };
            }
        });

        calculationGlobalSO(updatedItems);
    };

    // Customer changed: re-apply the product price as GST-inclusive or exclusive on every added item
    useEffect(() => {
        if (!items.length) return;
        calculationGlobalSO(items.map((item: any) => {
            if (item.base_price == null) return item;
            return includeGst
                ? { ...item, price_inclusive: true, incl_price: item.base_price }
                : { ...item, price_inclusive: false, selling_price: item.base_price };
        }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [includeGst]);

    return {
        handleValueChange,
        calculationGlobalSO,
        calculateSummaryAndDiscount,
        onDiscountChange,
        items,
        setItems,
        soSummary,
        setSoSummary,
        onChargesChange,
        onRoundOffChange,
        setDataInItems,
        setTermsId,
        termsId,
    };
};
