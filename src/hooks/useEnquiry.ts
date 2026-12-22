import { useState } from 'react';
import {
    calculateOrderSummary,
    calculateOrderWithVip,
    resolveVipDiscountOn,
    toCurrency,
    toQty,
} from '@/src/helpers/decimalHelper';

// includeGst: inquiry's customer category snapshot; product price is treated as GST-inclusive for newly added items
export const useEnquiry = ({ isSameState, includeGst = false }: { isSameState: boolean; includeGst?: boolean }) => {
    const [items, setItems] = useState<any[]>([]);
    const [enquirySummury, setEnquirySummury] = useState<any>({
        total: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        netTotal: 0,
        total_taxable_amt: 0,
        total_discount_amt: 0,
        very_special_discount_on: "before_tax",
        very_special_discount_type: "percent",
        very_special_discount_value: 0,
        very_special_discount_amt: 0,
        discountedAmount: 0,
        errors: {}
    });

    const discountArray = [
        { label: '%', value: 'percent' },
        { label: '₹', value: 'fixed' }
    ];

    const calculateSummaryAndDiscount = (updatedEnquirySummury: any) => {
        const vipOn = resolveVipDiscountOn({ very_special_discount_on: updatedEnquirySummury.very_special_discount_on }, "before_tax");
        const {
            very_special_discount_amt,
            vipError,
            discountedAmount,
        } = calculateOrderSummary({
            netTotal: updatedEnquirySummury.netTotal || 0,
            verySpecialDiscountType: updatedEnquirySummury.very_special_discount_type || "percent",
            verySpecialDiscountValue: updatedEnquirySummury.very_special_discount_value || 0,
            verySpecialDiscountOn: vipOn,
            precomputedVipAmt: vipOn === "before_tax" ? (updatedEnquirySummury.very_special_discount_amt || 0) : null,
            isRoundOff: false,
        });

        const nextErrors = { ...(updatedEnquirySummury.errors || {}) };
        if (vipError && vipOn !== "before_tax") {
            nextErrors.very_special_discount_value = vipError;
        } else if (vipOn !== "before_tax") {
            delete nextErrors.very_special_discount_value;
        }

        return {
            ...updatedEnquirySummury,
            very_special_discount_on: vipOn,
            very_special_discount_amt,
            discountedAmount,
            errors: nextErrors,
        };
    };

    const onDiscountChange = (key: string, value: any) => {
        const overrides: any = { [key]: value };
        if (key === "very_special_discount_type" && value === "percent" && Number(enquirySummury?.very_special_discount_value || 0) > 100) {
            overrides.very_special_discount_value = 100;
        }
        calculateEnquiry(items, overrides);
    };

    const handleValueChange = (rowData: any, field: string, value: any, rowIndex: number) => {
        let itemData = [...items];
        const item = { ...itemData[rowIndex] };

        const quantity = Number(field === 'quantity' ? value : item.quantity);
        const isPriceField = field === 'selling_price' || field === 'incl_price';
        const selling_price = Number(isPriceField ? value : item.selling_price);
        // Discount applies to whichever price the user entered
        const entered_price = isPriceField ? Number(value) : Number(item.price_inclusive ? item.incl_price : item.selling_price);
        const discount_type = field === 'discount_type' ? value : (item.discount_type || 'percent');
        const discount_value = field === 'discount_value' ? Number(value) : (item.discount_value || 0);

        const current_total_price = quantity * entered_price;
        const maxDiscount = discount_type === 'percent' ? 100 : current_total_price;

        let processedValue = value;

        // handle on_demand_flag and on_demand_qty specially (minimal validation)
        if (field === 'on_demand_flag') {
            processedValue = Number(value) ? 1 : 0;
        } else if (field === 'uom_id') {
            if (value == null) return;
            processedValue = Number(value);
        } else if (field === 'on_demand_qty') {
            processedValue = value === '' ? 0 : Number(value);
            if (processedValue < 0) processedValue = 0;
        }

        let updatedDiscountValue = discount_value;

        if (field === 'discount_type') {
            if (discount_value > maxDiscount) {
                updatedDiscountValue = maxDiscount;
            }
            processedValue = value;
        } else if (field === 'discount_value') {
            processedValue = discount_value < maxDiscount ? discount_value : maxDiscount;
            updatedDiscountValue = processedValue;
        } else if (field === 'quantity') {
            if (!value || quantity <= 0) {
                item.errors = { ...item.errors, quantity: `Quantity must be valid` };
            } else {
                if (item.errors?.quantity) delete item.errors.quantity;
            }
            updatedDiscountValue = discount_value < maxDiscount ? discount_value : maxDiscount;
            processedValue = value === '' ? 0 : Number(value);
        } else if (isPriceField) {
            if (!value || selling_price <= 0) {
                item.errors = { ...item.errors, selling_price: `Price must be valid` };
            } else {
                if (item.errors?.selling_price) delete item.errors.selling_price;
            }
            updatedDiscountValue = discount_value < maxDiscount ? discount_value : maxDiscount;
            processedValue = value === '' ? 0 : Number(value);
        }

        const updatedItem = {
            ...item,
            [field]: processedValue,
            discount_value: updatedDiscountValue,
            ...(field === "uom_id" && { quantity: 0 }),
            ...(field === 'on_demand_flag' && processedValue === 0 && { on_demand_qty: 0 }),
            // Whichever price field the user typed in becomes the source price
            ...(isPriceField && { price_inclusive: field === 'incl_price' }),
        };

        itemData[rowIndex] = updatedItem;
        calculateEnquiry(itemData);
    };

    const calculateEnquiry = (data: any[], summaryOverrides?: any) => {
        const mergedSummary = summaryOverrides ? { ...enquirySummury, ...summaryOverrides } : enquirySummury;
        const vipOn = resolveVipDiscountOn({ very_special_discount_on: mergedSummary?.very_special_discount_on }, "before_tax");

        const calcResult = calculateOrderWithVip({
            items: data || [],
            isSameState,
            verySpecialDiscountType: mergedSummary?.very_special_discount_type || "percent",
            verySpecialDiscountValue: mergedSummary?.very_special_discount_value || 0,
            verySpecialDiscountOn: vipOn,
            isRoundOff: false,
        });

        const updated_items = calcResult.items.map((it: any) => ({
            ...it,
            total_price: it.sub_total,
            netTotal: it.total_price,
        }));

        const nextErrors = { ...(mergedSummary?.errors || {}) };
        if (calcResult.vipError) {
            nextErrors.very_special_discount_value = calcResult.vipError;
        } else {
            delete nextErrors.very_special_discount_value;
        }

        const newSummary = {
            ...mergedSummary,
            total: calcResult.total,
            cgst: calcResult.cgst,
            sgst: calcResult.sgst,
            igst: calcResult.igst,
            netTotal: calcResult.netTotal,
            total_discount_amt: calcResult.total_discount_amt,
            total_taxable_amt: calcResult.total_taxable_amt,
            very_special_discount_on: calcResult.very_special_discount_on,
            very_special_discount_amt: calcResult.very_special_discount_amt,
            discountedAmount: calcResult.discountedAmount,
            errors: nextErrors,
        };

        setItems(updated_items);
        setEnquirySummury(newSummary);
    };

    const calculateEnquirySummaryForDelete = (data: any[]) => {
        const remaining = (data || []).filter((item) => item.inquiry_item_id);
        const vipOn = resolveVipDiscountOn({ very_special_discount_on: enquirySummury?.very_special_discount_on }, "before_tax");
        const calcResult = calculateOrderWithVip({
            items: remaining,
            isSameState,
            verySpecialDiscountType: enquirySummury?.very_special_discount_type || "percent",
            verySpecialDiscountValue: enquirySummury?.very_special_discount_value || 0,
            verySpecialDiscountOn: vipOn,
            isRoundOff: false,
        });
        return {
            ...enquirySummury,
            total: calcResult.total,
            cgst: calcResult.cgst,
            sgst: calcResult.sgst,
            igst: calcResult.igst,
            netTotal: calcResult.netTotal,
            total_discount_amt: calcResult.total_discount_amt,
            total_taxable_amt: calcResult.total_taxable_amt,
            very_special_discount_on: calcResult.very_special_discount_on,
            very_special_discount_amt: calcResult.very_special_discount_amt,
            discountedAmount: calcResult.discountedAmount,
        };
    };

    const setDataInItems = (dataArray: any[]) => {
        const dataList = Array.isArray(dataArray) ? dataArray : [dataArray];
        let updatedItems = [...items];

        dataList.forEach((data: any) => {
            const alreadyAddedIndex = updatedItems.findIndex(
                (item: any) => item.store_stock_id === data.store_stock_id
            );

            const gst_rate = Number(data.gst_rate || 0);
            const selling_price = Number(data.selling_price || 0);
            const allowUoms = data.allowUoms || [];

            if (alreadyAddedIndex === -1) {
                const newItem = {
                    base_uom_id: data.base_uom_id,
                    uom_id: data.uom_id,
                    uom_code: data.uom_code,
                    base_uom_code: data.base_uom_code,
                    product_image: data.product_image,
                    variant_image: data.variant_image,
                    store_stock_id: data.store_stock_id,
                    product_variant_name: data.product_variant_name,
                    hsn_code: data.hsn_code,
                    variant_id: data.variant_id,
                    vendor_id: data.vendor_id,
                    selling_price,
                    price_inclusive: includeGst,
                    incl_price: selling_price,
                    store_stock_quantity: data.quantity,
                    quantity: 1,
                    discount_type: "percent",
                    discount_value: 0,
                    discount_amt: 0,
                    gst_rate,
                    total_price: selling_price,
                    taxable_amt: 0,
                    igst_rate: 0,
                    cgst_rate: 0,
                    sgst_rate: 0,
                    igst_price: 0,
                    cgst_price: 0,
                    sgst_price: 0,
                    total: 0,
                    net_payable: 0,
                    on_demand_flag: 0,
                    on_demand_qty: 0,
                    allowUoms,
                    errors: {}
                };

                updatedItems.push(newItem);
            } else {
                const existingItem = updatedItems[alreadyAddedIndex];
                const newQuantity = existingItem.quantity + 1;

                updatedItems[alreadyAddedIndex] = {
                    ...existingItem,
                    quantity: newQuantity,
                    gst_rate
                };
            }
        });

        calculateEnquiry(updatedItems);
    };

    const buildPayload = (itemsList: any[]) => itemsList.map((it: any) => ({
        inquiry_item_id: it.inquiry_item_id || null,
        variant_id: it.variant_id,
        uom_id: it.uom_id || it.base_uom_id,
        unit_price: toCurrency(it.selling_price),
        quantity: toQty(it.quantity, 2),
        discount_type: it.discount_type || 'percent',
        discount_value: toCurrency(it.discount_value),
        discount_amt: toCurrency(it.discount_amt),
        vip_discount_amt: toCurrency(it.vip_discount_amt || 0),
        taxable_amt: toCurrency(it.taxable_amt),
        sgst_rate: toCurrency(it.sgst_rate),
        cgst_rate: toCurrency(it.cgst_rate),
        igst_rate: toCurrency(it.igst_rate),
        sgst_amt: toCurrency(it.sgst_amt),
        cgst_amt: toCurrency(it.cgst_amt),
        igst_amt: toCurrency(it.igst_amt),
        total_price: toCurrency(it.total_price),
        sub_total: toCurrency(it.netTotal),
        net_payable: toCurrency(it.netTotal),
        on_demand_flag: it.on_demand_flag || 0,
        on_demand_qty: toQty(it.on_demand_qty, 2),
    }));

    const enquirySummaryPayload = (summary: any) => ({
        enquiry_total_price: toCurrency(summary.total),
        total_sgst_amt: toCurrency(summary.sgst),
        total_cgst_amt: toCurrency(summary.cgst),
        total_igst_amt: toCurrency(summary.igst),
        enquiry_sub_total: toCurrency(summary.netTotal),
        total_taxable_amt: toCurrency(summary.total_taxable_amt),
        discount_amt: toCurrency(summary.total_discount_amt),
        very_special_discount_on: resolveVipDiscountOn({ very_special_discount_on: summary.very_special_discount_on }, "before_tax"),
        very_special_discount_type: summary.very_special_discount_type,
        very_special_discount_value: toCurrency(summary.very_special_discount_value),
        very_special_discount_amt: toCurrency(summary.very_special_discount_amt),
        enquiry_net_payable: toCurrency(summary.discountedAmount),
    });

    return {
        items,
        setItems,
        enquirySummury,
        setEnquirySummury,
        onDiscountChange,
        handleValueChange,
        calculateEnquiry,
        calculateEnquirySummaryForDelete,
        setDataInItems,
        buildPayload,
        enquirySummaryPayload,
        discountArray
    };
};

export default useEnquiry;
