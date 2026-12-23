import { useState, useCallback } from 'react';
import { Utils } from '@services';

interface UseGrnProps {
    isSameState: boolean;
}

export const useGrn = ({ isSameState }: UseGrnProps) => {
    const [items, setItems] = useState<any[]>([]);
    const [grnSummary, setGRNSummary] = useState({
        total: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        netTotal: 0,
        total_taxable_amt: 0,
        total_discount_amt: 0,
        discountedAmount: 0,
    });
    const [fieldValidationErrors, setFieldValidationErrors] = useState<Record<string, boolean>>({});

    const calculateGRN = useCallback((data: any[]) => {
        let summary = {
            total: 0,
            cgst: 0,
            sgst: 0,
            igst: 0,
            netTotal: 0,
            total_taxable_amt: 0,
            total_discount_amt: 0,
            discountedAmount: 0,
        };

        const updated_items = data.map((item) => {
            const quantity = Number(item.quantity || 0);
            const unit_price = Number(item.unit_price || 0);
            const charges = Number(item.charges || 0);

            // NLC calculation: ((quantity * unit_price) + charges) / quantity
            const nlc_price = quantity > 0 ? ((quantity * unit_price) + charges) / quantity : 0;

            const raw_discount_value = Number(item.discount_value || 0);
            const discount_type = item.discount_type || 'percent';
            const gst_rate = Number(item.gst_rate || 0);

            // Total price before discount but including charges (using NLC)
            const total_price = !isNaN(quantity) && !isNaN(nlc_price) ? (quantity * nlc_price) : 0;

            // Capping discount_value
            let discount_value = raw_discount_value;
            if (discount_type === 'percent' && discount_value > 100) {
                discount_value = 100;
            } else if (discount_type === 'fixed' && discount_value > total_price) {
                discount_value = total_price;
            }

            let calculatedDiscountAmt = 0;
            if (discount_value > 0) {
                if (discount_type === 'percent') {
                    calculatedDiscountAmt = (total_price * discount_value) / 100;
                } else if (discount_type === 'fixed') {
                    calculatedDiscountAmt = discount_value;
                }
            }

            const taxable_amt = total_price - calculatedDiscountAmt;

            const igst_rate = !isSameState ? gst_rate : 0;
            const cgst_rate = isSameState ? gst_rate / 2 : 0;
            const sgst_rate = isSameState ? gst_rate / 2 : 0;

            const igst_amt = (taxable_amt * igst_rate) / 100;
            const cgst_amt = (taxable_amt * cgst_rate) / 100;
            const sgst_amt = (taxable_amt * sgst_rate) / 100;

            const sub_total = taxable_amt + igst_amt + cgst_amt + sgst_amt;

            summary.total += total_price;
            summary.cgst += cgst_amt;
            summary.sgst += sgst_amt;
            summary.igst += igst_amt;
            summary.total_discount_amt += calculatedDiscountAmt;
            summary.total_taxable_amt += taxable_amt;
            summary.netTotal += sub_total;

            return {
                ...item,
                nlc_price,
                charges,
                gst_rate,
                total_price,
                taxable_amt,
                igst_rate,
                sgst_rate,
                cgst_rate,
                igst_amt,
                sgst_amt,
                cgst_amt,
                discount_amt: calculatedDiscountAmt,
                discount_value,
                netTotal: sub_total,
                net_payable: sub_total
            };
        });

        summary.discountedAmount = summary.netTotal;
        setGRNSummary(summary);
        return { updatedItems: updated_items, summary };
    }, [isSameState]);

    const handleItemChange = useCallback((item: any, field: string, value: any) => {
        setItems(prevItems => {
            const index = prevItems.findIndex(i => i.__uid === item.__uid);
            if (index === -1) return prevItems;

            const updatedItems = [...prevItems];
            updatedItems[index] = { ...updatedItems[index], [field]: value };

            // Handle validation
            const errorKey = `${item.variant_id}_${field}`;
            if (field === 'quantity' || field === 'unit_price') {
                const isValid = value !== null && value !== '' && !isNaN(value) && Number(value) >= 0;
                setFieldValidationErrors(prev => ({ ...prev, [errorKey]: !isValid }));
            }

            const { updatedItems: calculated } = calculateGRN(updatedItems);
            return calculated;
        });
    }, [calculateGRN]);

    const handleItemDelete = useCallback((item: any) => {
        setItems(prevItems => {
            const updatedItems = prevItems.filter(i => i.__uid !== item.__uid);
            const { updatedItems: calculated } = calculateGRN(updatedItems);
            return calculated;
        });
    }, [calculateGRN]);

    const setDataInItems = useCallback((newItems: any[]) => {
        setItems(prevItems => {
            const existingUids = new Set(prevItems.map(i => i.__uid));
            const filteredNewItems = newItems.filter(i => !existingUids.has(i.__uid));

            const combined = [...prevItems, ...filteredNewItems];
            const { updatedItems: calculated } = calculateGRN(combined);
            return calculated;
        });
    }, [calculateGRN]);

    const hasValidationError = Object.values(fieldValidationErrors).some(v => v);

    const itemPayloadGanerate = useCallback((items: any[]) => items.map((it: any) => ({
        po_id: it.po_id || 0,
        grn_item_id: it.grn_item_id,
        variant_id: it.variant_id,
        received_qty: it.quantity.toString(),
        unit_price: Number(it.unit_price || 0),
        charges: Number(it.charges || 0),
        nlc_price: Number(it.nlc_price || 0),
        sub_total: Number(it.total_price || 0),
        cgst_rate: Number(it.cgst_rate || 0),
        sgst_rate: Number(it.sgst_rate || 0),
        igst_rate: Number(it.igst_rate || 0),
        cgst_amt: Number(it.cgst_amt || 0),
        sgst_amt: Number(it.sgst_amt || 0),
        igst_amt: Number(it.igst_amt || 0),
        discount_type: it.discount_type,
        discount_value: Number(it.discount_value || 0),
        discount_amt: Number(it.discount_amt || 0),
        taxable_amt: Number(it.taxable_amt || 0),
        total_price: Number(it.net_payable || 0),
        net_payable: Number(it.net_payable || 0),
        uom_id: it.uom_id || it.base_uom_id,
        serial_codes: Array.isArray(it.serial_codes)
            ? it.serial_codes.map((c: any) => (c && typeof c === 'object' ? c.code : c))
            : [],
        removed_serial_code_ids: Array.isArray(it.removed_serial_code_ids) ? it.removed_serial_code_ids : [],
    })), []);

    const summaryPayloadGanerate = useCallback((summary: any) => ({
        grn_total_price: summary.total,
        total_cgst_amt: summary.cgst,
        total_sgst_amt: summary.sgst,
        total_igst_amt: summary.igst,
        grn_sub_total: summary.netTotal,
        total_taxable_amt: summary.total_taxable_amt,
        discount_amt: summary.total_discount_amt,
        grn_net_payable: summary.netTotal,
    }), []);

    const removeErrorsForItem = useCallback((po_id: any, variant_id: any, idx: number) => {
        setFieldValidationErrors(prevErrors => {
            const newErrors = { ...prevErrors };
            delete newErrors[`${variant_id}_quantity`];
            delete newErrors[`${variant_id}_unit_price`];
            delete newErrors[`${variant_id}_discount_value`];
            delete newErrors[`${variant_id}_charges`];
            return newErrors;
        });
    }, []);

    return {
        items,
        setItems,
        grnSummary,
        setGRNSummary,
        calculateGRN,
        handleItemChange,
        handleItemDelete,
        setDataInItems,
        hasValidationError,
        fieldValidationErrors,
        setFieldValidationErrors,
        itemPayloadGanerate,
        summaryPayloadGanerate,
        removeErrorsForItem,
    };
};
