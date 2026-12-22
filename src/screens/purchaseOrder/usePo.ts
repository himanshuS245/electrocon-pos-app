import { useCallback, useState } from "react";

export const usePo = ({ isSameState }: { isSameState: boolean }) => {
    const [items, setItems] = useState<any[]>([]);
    const [termsId, setTermsId] = useState<any>(null);
    const [poSummary, setPoSummary] = useState<any>({
        total: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        netTotal: 0,
        total_taxable_amt: 0,
        total_discount_amt: 0,
        terms_id: null,
        charges: [],
        total_charge: 0,
        total_charge_gst: 0,
        total_amount: 0,
    });
    const [hasValidationError, setHasValidationError] = useState(false);
    const [fieldValidationErrors, setFieldValidationErrors] = useState({});

    const calculatePO = useCallback((list: any[]) => {
        if (!list || list.length === 0) {
            return {
                updatedItems: [],
                summary: { total: 0, cgst: 0, sgst: 0, igst: 0, netTotal: 0, total_taxable_amt: 0 }
            };
        }
        let total = 0, cgst = 0, sgst = 0, igst = 0, total_taxable_amt = 0, total_discount_amt = 0;
        const updatedItems = list.map((it) => {
            const qty = Number(it.quantity || 0);
            const price = Number(it.price || 0);
            const charges = Number(it.charges || 0);
            const nlc_price = qty > 0 ? ((qty * price) + charges) / qty : price;
            const raw_discount_value = Number(it.discount_value || 0);
            const discount_type = it.discount_type || 'percent';
            const sub_total = qty * nlc_price;

            // Capping discount_value
            let discount_value = raw_discount_value;
            if (discount_type === 'percent' && discount_value > 100) {
                discount_value = 100;
            } else if (discount_type === 'fixed' && discount_value > sub_total) {
                discount_value = sub_total;
            }
            it.discount_value = discount_value;

            let discount_amt = 0;
            if (discount_type === 'percent') {
                discount_amt = (sub_total * discount_value) / 100;
            } else if (discount_type === 'fixed') {
                discount_amt = discount_value;
            }

            const taxable_amt = sub_total - discount_amt;
            const gst_rate = Number(it.gst_rate || 0);

            const igst_rate = isSameState ? 0 : gst_rate;
            const cgst_rate = isSameState ? (gst_rate / 2) : 0;
            const sgst_rate = isSameState ? (gst_rate / 2) : 0;

            const igst_amt = (taxable_amt * igst_rate) / 100;
            const cgst_amt = (taxable_amt * cgst_rate) / 100;
            const sgst_amt = (taxable_amt * sgst_rate) / 100;
            const total_item = taxable_amt + igst_amt + cgst_amt + sgst_amt;

            total += sub_total;
            cgst += igst_rate ? 0 : cgst_amt;
            sgst += igst_rate ? 0 : sgst_amt;
            igst += igst_amt;
            total_taxable_amt += taxable_amt;
            total_discount_amt += discount_amt;

            return {
                ...it,
                charges,
                discount_type,
                discount_value,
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
                total: total_item
            };
        });

        const totalChargesGross = Array.isArray(poSummary.charges)
            ? poSummary.charges.reduce((sum: number, c: any) => sum + (Number(c.total_amount) || (Number(c.amount || 0) + Number(c.gst_amount || 0))), 0)
            : (Number(poSummary.total_amount || 0) || (Number(poSummary.total_charge || 0) + Number(poSummary.total_charge_gst || 0)));

        const netTotal = Number((total_taxable_amt + cgst + sgst + igst + totalChargesGross).toFixed(2));
        return {
            updatedItems,
            summary: {
                total: Number(total.toFixed(2)),
                cgst: Number(cgst.toFixed(2)),
                sgst: Number(sgst.toFixed(2)),
                igst: Number(igst.toFixed(2)),
                netTotal,
                total_taxable_amt: Number(total_taxable_amt.toFixed(2)),
                total_discount_amt: Number(total_discount_amt.toFixed(2)),
                charges: poSummary.charges,
                total_charge: poSummary.total_charge,
                total_charge_gst: poSummary.total_charge_gst,
                total_amount: poSummary.total_amount,
            }
        };
    }, [isSameState, poSummary.charges, poSummary.total_charge, poSummary.total_charge_gst, poSummary.total_amount]);

    const handleItemChange = (rowData: any, field: string, value: any) => {
        if (field === 'uom_id' && value == null) return;
        const index = items.findIndex((item: any) => item.variant_id === rowData.variant_id);
        if (index === -1) return;
        const updatedItems: any = [...items];
        const currentItem: any = updatedItems[index];

        const errors: any = { ...fieldValidationErrors };
        const validations: any = {
            quantity: { isValid: value !== null && value !== '' && !Number.isNaN(value) && value >= 0, },
            price: { isValid: value !== null && value !== '' && !isNaN(value) && value > 0, },
            uom_id: { isValid: value !== null && value !== '' && !isNaN(value) && value > 0, },
            charges: { isValid: value === '' || (value !== null && !isNaN(value) && value >= 0), },
            discount_value: { isValid: value === '' || (value !== null && !isNaN(value) && value >= 0), },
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

        let processedValue: any = value;
        if (field === 'discount_value') {
            const numVal = Number(value || 0);
            const discount_type = currentItem.discount_type || 'percent';
            const maxLimit = discount_type === 'percent' ? 100 : Number(currentItem.sub_total || 0);
            if (numVal > maxLimit) {
                processedValue = String(maxLimit);
            } else {
                processedValue = value;
            }
        } else if (field === 'discount_type') {
            processedValue = value;
        } else {
            processedValue = value; // Keep original for non-discount (numbers are handled by InputNumber)
        }

        updatedItems[index] = {
            ...currentItem,
            [field]: processedValue,
            ...(field === "uom_id" && { quantity: 0 }),
        };

        const { updatedItems: calcItems, summary }: { updatedItems: any[], summary: any } = calculatePO(updatedItems);
        setItems(calcItems);
        setPoSummary(summary);
    };

    const setDataInItems = (data: any) => {
        const dataArray = Array.isArray(data) ? data : [data];

        setItems((prevItems) => {
            let updatedItems = [...prevItems];

            dataArray.forEach((item) => {
                const index = updatedItems.findIndex(
                    (existingItem) => existingItem.variant_id === item.variant_id
                );

                if (index !== -1) {
                    updatedItems[index] = {
                        ...updatedItems[index],
                        quantity: updatedItems[index].quantity + 1
                    };
                } else {
                    //# Item doesn't exist, add new item with all data
                    updatedItems = [
                        ...updatedItems,
                        {
                            ...item,//# Spread all item properties
                            quantity: 1,//# Set initial quantity to 1
                            price: item.last_purchase_price || 0,//# pre-fill last purchase price
                            gst_rate: item.gst_rate,
                            charges: 0,
                            nlc_price: item.last_purchase_price || 0,
                            discount_type: 'percent',
                            discount_value: 0,
                            discount_amt: 0
                        }
                    ];
                }
            });

            const { updatedItems: calcItems, summary } = calculatePO(updatedItems);

            setPoSummary(summary);

            return calcItems;
        });
    };

    const itemPayloadGanerate = (items: any[]) => items.map((it: any) => ({
        ...it,
        uom_id: it.uom_id || it.base_uom_id,
        quantity: Number(it.quantity || 0),
        price: Number(it.price || 0),
        charges: Number(it.charges || 0),
        nlc_price: Number(it.nlc_price || 0),
        discount_type: it.discount_type,
        discount_value: Number(it.discount_value || 0),
        discount_amt: Number(it.discount_amt || 0),
        igst_rate: Number(it.igst_rate || 0),
        igst_amt: Number(it.igst_amt || 0),
        cgst_rate: Number(it.cgst_rate || 0),
        cgst_amt: Number(it.cgst_amt || 0),
        sgst_rate: Number(it.sgst_rate || 0),
        sgst_amt: Number(it.sgst_amt || 0),
        sub_total: Number(it.sub_total ?? (Number(it.quantity || 0) * Number(it.price || 0))),
        total: Number(it.total ?? 0),
        taxable_amt: Number(it.taxable_amt ?? (Number(it.quantity || 0) * Number(it.price || 0)))
    }));

    const onChargesChange = (data: any) => {
        setPoSummary((prev: any) => {
            const totalChargesGross = Number(data.total_amount || 0) || (Number(data.total_charge || 0) + Number(data.total_charge_gst || 0));
            const netTotal = prev.total_taxable_amt + prev.cgst + prev.sgst + prev.igst + totalChargesGross;
            return {
                ...prev,
                charges: data.charges || [],
                total_charge: data.total_charge || 0,
                total_charge_gst: data.total_charge_gst || 0,
                total_amount: data.total_amount || 0,
                netTotal: Number(netTotal.toFixed(2)),
            };
        });
    };

    const summaryPayloadGanerate = (summary: any) => {
        const filteredCharges = (summary.charges || [])
            .filter((c: any) => c.charge_type_id && Number(c.amount || 0) > 0)
            .map((c: any) => {
                const amt = Number(c.amount) || 0;
                const gstAmt = Number(c.gst_amount) || 0;
                const totAmt = Number(c.total_amount) || (amt + gstAmt);
                return {
                    ...(c.charge_id && { charge_id: c.charge_id }),
                    charge_type_id: c.charge_type_id,
                    charge_name: c.charge_name,
                    amount: amt,
                    gst_percentage: Number(c.gst_percentage || 0),
                    gst_amount: gstAmt,
                    total_amount: totAmt,
                    account_id: (c.account_id && !isNaN(Number(c.account_id))) ? Number(c.account_id) : null,
                    purchase_accounting_treatment: c.purchase_accounting_treatment || 'EXPENSE',
                };
            });

        const totalChargesGross = filteredCharges.reduce((sum: number, c: any) => sum + Number(c.total_amount || 0), 0);
        const totalChargesGst = filteredCharges.reduce((sum: number, c: any) => sum + Number(c.gst_amount || 0), 0);

        return {
            total_cgst_amt: summary.cgst,
            total_sgst_amt: summary.sgst,
            total_igst_amt: summary.igst,
            total_taxable_amt: summary.total_taxable_amt,
            total_price: summary.netTotal,
            sub_total: summary.total,
            terms_id: termsId,
            charges: filteredCharges,
            total_charge: totalChargesGross,
            total_charge_gst: totalChargesGst,
        };
    };

    const handleItemDelete = (variantId: string) => {
        const updatedItems = items.filter((item: any) => item.variant_id !== variantId);
        const { updatedItems: calcItems, summary }: { updatedItems: any[], summary: any } = calculatePO(updatedItems);
        setItems(calcItems);
        setPoSummary(summary);
    };

    return {
        items,
        setItems,
        poSummary,
        setPoSummary,
        calculatePO,
        handleItemChange,
        handleItemDelete,
        hasValidationError,
        fieldValidationErrors,
        setDataInItems,
        termsId,
        setTermsId,
        itemPayloadGanerate,
        summaryPayloadGanerate,
        setFieldValidationErrors,
        onChargesChange,
    }
}