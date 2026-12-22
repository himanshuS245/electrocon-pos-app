import { useState } from "react";
import { resolveVipDiscountOn, sumDecimals, toCurrency } from "@/src/helpers/decimalHelper";

interface ConfirmConfig {
    is_dc: boolean;
    visible: boolean;
    message: string;
    onConfirm?: () => void;
    onCancel?: () => void;
    forceItems?: any[];
    dialogWidth?: string;
    ok?: boolean;
}

export const useDC = () => {

    const [confirmConfig, setConfirmConfig] = useState<ConfirmConfig>({
        is_dc: true,
        visible: false,
        message: "",
        onConfirm: () => { },
        onCancel: () => { },
        forceItems: [],
        dialogWidth: "300px",
    });

    const calculateRow = (row: any, allowNegativeStock: boolean = false) => {
        const deliveryQty = parseFloat(row.delivery_qty || 0);
        const soQty = parseFloat(row.so_quantity || 0);
        const Price = toCurrency(row.price || 0);
        const item_count = Number(row.item_count || 1);
        const sub_total = toCurrency(deliveryQty * Price);
        const discount_value = Number(row.discount_value || 0);
        const very_special_discount_amt = toCurrency(row.very_special_discount_amt || 0);
        const vipOn = resolveVipDiscountOn(
            { very_special_discount_on: row.very_special_discount_on || row.so_very_special_discount_on },
            "after_tax"
        );
        const discount_type = row.discount_type || "percent";
        let discount_amt = 0, vip = 0;
        if (discount_type == "percent") {
            discount_amt = toCurrency(sub_total * (discount_value / 100));
        } else {
            discount_amt = toCurrency(deliveryQty * discount_value);
        }

        if (vipOn === "before_tax") {
            const soItemVip = toCurrency(row.so_vip_discount_amt ?? row.vip_discount_amt ?? 0);
            vip = soQty > 0 ? toCurrency((soItemVip / soQty) * deliveryQty) : 0;
        } else if (very_special_discount_amt != 0 && soQty > 0) {
            let calculatedVip = (very_special_discount_amt / item_count) / soQty;
            vip = toCurrency(calculatedVip * deliveryQty);
        }

        let taxableAmt = vipOn === "before_tax"
            ? toCurrency(Math.max(0, sub_total - discount_amt - vip))
            : toCurrency(sub_total - discount_amt);
        const igst_amt = toCurrency((taxableAmt * Number(row.igst_rate || 0)) / 100);
        const cgst_amt = toCurrency((taxableAmt * Number(row.cgst_rate || 0)) / 100);
        const sgst_amt = toCurrency((taxableAmt * Number(row.sgst_rate || 0)) / 100);
        const totalTax = sumDecimals([igst_amt, cgst_amt, sgst_amt]);

        const total = sumDecimals([taxableAmt, totalTax]);

        // validate delivery qty against remaining (so_quantity - delivered_quantity)
        const delivered_quantity = parseFloat(row.delivered_quantity || 0);
        const remaining = soQty - delivered_quantity;
        const availableStoreQuantity = parseFloat(row.available_quantity || 0);

        const errors = { ...(row.errors || {}) };
        if (deliveryQty > remaining) {
            errors.delivery_qty = `Insufficient quantity: Re-check remaining SO quantity.`;
        } else if (!allowNegativeStock && deliveryQty > availableStoreQuantity) {
            errors.delivery_qty = `Insufficient stock: Re-check store quantity`;
        } else {
            if (errors.delivery_qty) delete errors.delivery_qty;
        }

        return {
            ...row,
            igst_amt,
            cgst_amt,
            sgst_amt,
            sub_total,
            vip,
            vip_discount_amt: vipOn === "before_tax" ? vip : 0,
            very_special_discount_on: vipOn,
            delivery_qty: deliveryQty,
            discount_amt: discount_amt,
            taxable_amt: taxableAmt,
            total,
            total_tax: totalTax,
            errors: Object.keys(errors).length ? errors : undefined
        };
    };

    const calculateSummary = (items: any[] = []) => {
        return items.reduce((acc: any, r: any) => {
            acc.sub_total = sumDecimals([acc.sub_total, r.sub_total || 0]);
            acc.discount_amt = sumDecimals([acc.discount_amt, r.discount_amt || 0]);
            acc.vip_discount_amt = sumDecimals([acc.vip_discount_amt, r.vip_discount_amt || 0]);
            acc.taxable = sumDecimals([acc.taxable, r.taxable_amt || 0]);

            const igst = toCurrency(r.igst_amt || 0);
            const cgst = toCurrency(r.cgst_amt || 0);
            const sgst = toCurrency(r.sgst_amt || 0);

            acc.tax = sumDecimals([acc.tax, igst, cgst, sgst]);

            const isBeforeTaxVip = r.very_special_discount_on === "before_tax";
            acc.very_special_discount_on = isBeforeTaxVip ? "before_tax" : (acc.very_special_discount_on || "after_tax");
            acc.total_price = sumDecimals([acc.total_price, r.total || 0]);
            acc.vip = sumDecimals([acc.vip, r.vip || 0]);
            acc.total = sumDecimals([acc.total, r.total || 0, isBeforeTaxVip ? 0 : -Number(r.vip || 0)]);
            acc.igst_amt = sumDecimals([acc.igst_amt, igst]);
            acc.cgst_amt = sumDecimals([acc.cgst_amt, cgst]);
            acc.sgst_amt = sumDecimals([acc.sgst_amt, sgst]);

            return acc;
        }, {
            qty: 0,
            sub_total: 0,
            discount_amt: 0,
            vip_discount_amt: 0,
            taxable: 0,
            tax: 0,
            igst_amt: 0,
            cgst_amt: 0,
            sgst_amt: 0,
            total_price: 0,
            vip: 0,
            very_special_discount_on: "after_tax",
            total: 0
        });
    };

    const formatSummaryPayload = (summary: any) => {
        if (!summary) return {};

        return {
            dc_total_price: toCurrency(summary.sub_total || 0),
            discount_amt: toCurrency(summary.discount_amt || 0),
            total_taxable_amt: toCurrency(summary.taxable || 0),
            total_sgst_amt: toCurrency(summary.sgst_amt || 0),
            total_cgst_amt: toCurrency(summary.cgst_amt || 0),
            total_igst_amt: toCurrency(summary.igst_amt || 0),
            dc_sub_total: toCurrency(summary.total_price || 0),
            very_special_discount_amt: toCurrency(summary.vip || 0),
            very_special_discount_on: summary.very_special_discount_on || "after_tax",
            dc_net_payable: toCurrency(summary.total || 0)
        };
    };

    const handleDcStatusChnageResponse = (res: any) => {
        let status = res?.payload?.data?.tempStatus;
        let lowStockItems = res?.payload?.data?.lowStockItems;
        let msg = res?.payload?.data?.message;

        if (status && status == "1") {
            setConfirmConfig({
                is_dc: true,
                visible: true,
                message: "There is no item available. Can not Change DC status.",
                onCancel: () => setConfirmConfig(prev => ({ ...prev, visible: false })),
                dialogWidth: "300px",
                forceItems: [],
                ok: true
            });
            return false;
        }

        if (status && status == "2") {
            setConfirmConfig({
                is_dc: true,
                visible: true,
                message: msg,
                forceItems: lowStockItems,
                dialogWidth: "500px",
                onCancel: () => setConfirmConfig(prev => ({ ...prev, visible: false })),
                ok: true,
            });
            return false;
        }
        return true;
    };

    return { calculateRow, calculateSummary, formatSummaryPayload, handleDcStatusChnageResponse, confirmConfig, setConfirmConfig };
};
