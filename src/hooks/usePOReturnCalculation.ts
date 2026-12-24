import { sumDecimals, toCurrency, toQty } from '@/src/helpers/decimalHelper';

export const calculateItemTotals = (item: any, isSameState: boolean) => {
    const return_qty = toQty(item.quantity || 0, 6);
    const unit_price = toCurrency(item.unit_price || 0);
    const nlc_price = toCurrency(item.nlc_price || 0);
    const charges_of_po_return = toCurrency(return_qty * toCurrency(nlc_price - unit_price));
    const gst_rate = Number(item.gst_rate || 0);
    const discount_type = item.discount_type || 'percent';
    const discount_value = toCurrency(item.discount_value || 0);

    const original_qty = toQty(item.received_qty || item.grn_qty || item.quantity || 1, 6);

    const sub_total = toCurrency(return_qty * nlc_price);

    let discount_amt = 0;
    if (discount_value > 0) {
        if (discount_type === 'percent') {
            discount_amt = toCurrency((sub_total * discount_value) / 100);
        } else if (discount_type === 'fixed') {
            const prorated_discount = (discount_value / (original_qty || 1)) * return_qty;
            discount_amt = toCurrency(Math.min(prorated_discount, sub_total));
        }
    }

    const taxable_amt = toCurrency(Math.max(0, sub_total - discount_amt));

    const igst_rate = !isSameState ? gst_rate : 0;
    const cgst_rate = isSameState ? gst_rate / 2 : 0;
    const sgst_rate = isSameState ? gst_rate / 2 : 0;

    const igst_amt = toCurrency((taxable_amt * igst_rate) / 100);
    const cgst_amt = toCurrency((taxable_amt * cgst_rate) / 100);
    const sgst_amt = toCurrency((taxable_amt * sgst_rate) / 100);
    const total_price = sumDecimals([taxable_amt, igst_amt, cgst_amt, sgst_amt]);

    return {
        ...item,
        charges: charges_of_po_return,
        sub_total,
        nlc_price,
        discount_amt,
        taxable_amt,
        igst_rate,
        cgst_rate,
        sgst_rate,
        igst_amt,
        cgst_amt,
        sgst_amt,
        total_price,
        net_payable: total_price,
        netTotal: total_price,
    };
};

export const calculateSummary = (items: any[], isSameState: boolean) => {
    const summary = {
        total: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        total_discount_amt: 0,
        total_taxable_amt: 0,
        netTotal: 0,
        discountedAmount: 0,
    };

    const updatedItems = items.map((item) => {
        const calculatedItem = calculateItemTotals(item, isSameState);

        summary.total = sumDecimals([summary.total, calculatedItem.sub_total]);
        summary.cgst = sumDecimals([summary.cgst, calculatedItem.cgst_amt]);
        summary.sgst = sumDecimals([summary.sgst, calculatedItem.sgst_amt]);
        summary.igst = sumDecimals([summary.igst, calculatedItem.igst_amt]);
        summary.total_discount_amt = sumDecimals([summary.total_discount_amt, calculatedItem.discount_amt]);
        summary.total_taxable_amt = sumDecimals([summary.total_taxable_amt, calculatedItem.taxable_amt]);
        summary.netTotal = sumDecimals([summary.netTotal, calculatedItem.total_price]);

        return calculatedItem;
    });

    summary.discountedAmount = summary.netTotal;

    return { updatedItems, summary };
};

export const prepareItemPayload = (items: any[]) => {
    return items
        .filter(item => Number(item.quantity || 0) > 0)
        .map(item => ({
            // Identity fields
            product_id: item.product_id,
            variant_id: item.variant_id,
            uom_id: item.uom_id,
            grn_id: item.grn_id,
            grn_item_id: item.grn_item_id,
            reason_id: item.reason_id,

            // Quantity and price
            return_qty: toQty(item.quantity || 0, 6, true),
            unit_price: toCurrency(item.unit_price || 0, true),
            charges: toCurrency(item.charges || 0),
            nlc_price: toCurrency(item.nlc_price || 0),

            // Calculated amounts
            sub_total: toCurrency(item.sub_total || 0, true),
            taxable_amt: toCurrency(item.taxable_amt || 0, true),
            total_price: toCurrency(item.total_price || 0, true),

            // Discount
            discount_type: item.discount_type || "percent",
            discount_value: toCurrency(item.discount_value || 0, true),
            discount_amt: toCurrency(item.discount_amt || 0, true),

            // Tax rates
            cgst_rate: toCurrency(item.cgst_rate || 0, true),
            sgst_rate: toCurrency(item.sgst_rate || 0, true),
            igst_rate: toCurrency(item.igst_rate || 0, true),

            // Tax amounts
            cgst_amt: toCurrency(item.cgst_amt || 0, true),
            sgst_amt: toCurrency(item.sgst_amt || 0, true),
            igst_amt: toCurrency(item.igst_amt || 0, true),

            ...(Array.isArray(item.serial_codes) ? { serial_codes: item.serial_codes } : {}),
            ...(Array.isArray(item.removed_serial_codes) ? { removed_serial_codes: item.removed_serial_codes } : {}),
        }));
};

export const prepareSummaryPayload = (summary: any) => ({
    total_amount: toCurrency(summary.netTotal || 0),
    sub_total: toCurrency(summary.total || 0),
    total_sgst_amt: toCurrency(summary.sgst || 0),
    total_cgst_amt: toCurrency(summary.cgst || 0),
    total_igst_amt: toCurrency(summary.igst || 0),
    total_taxable_amt: toCurrency(summary.total_taxable_amt || 0),
    discount_amt: toCurrency(summary.total_discount_amt || 0),
});

export const usePOReturnCalculation = () => {
    return {
        calculateItemTotals,
        calculateSummary,
        prepareItemPayload,
        prepareSummaryPayload,
    };
};

export default usePOReturnCalculation;
