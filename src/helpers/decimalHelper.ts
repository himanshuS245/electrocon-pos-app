/**
 * Shared Decimal Conversion & Accounting Calculation Utility (Mobile App)
 *
 * Mirrors wsc-pos-be/common/decimalHelper.js & wsc-pos-client-fe/src/helpers/decimalHelper.js
 * so Mobile UI, Web UI & Backend produce identical numbers to the exact paisa across
 * Sales, Direct SO, Global SO, Cart, Convert-to-SO, Returns, Purchase & JVs.
 */

export type RoundingMode = 'half_up' | 'nearest_int' | 'floor' | 'ceil' | 'truncate';

export interface FormatDecimalOptions {
    decimals?: number;
    mode?: RoundingMode;
    asString?: boolean;
    fallback?: number;
}

export interface RoundOffResult {
    raw_net_payable: number;
    round_off: number;
    net_payable: number;
}

export interface CalculateLineItemParams {
    qty?: number | string | null;
    unitPrice?: number | string | null;
    inclPrice?: number | string | null;
    gstRate?: number | string | null;
    isSameState?: boolean;
    priceInclusive?: boolean;
    discountType?: 'percent' | 'fixed' | string;
    discountValue?: number | string | null;
    decimals?: number;
    rateDecimals?: number;
}

export interface CalculateLineItemResult {
    selling_price: number;
    incl_price: number;
    sub_total: number;
    discount_amt: number;
    taxable_amt: number;
    igst_rate: number;
    cgst_rate: number;
    sgst_rate: number;
    igst_amt: number;
    cgst_amt: number;
    sgst_amt: number;
    total_price: number;
    net_payable: number;
}

export type VipDiscountOn = 'before_tax' | 'after_tax';

export interface CalculateOrderSummaryParams {
    netTotal?: number | string | null;
    verySpecialDiscountType?: 'percent' | 'fixed' | string;
    verySpecialDiscountValue?: number | string | null;
    verySpecialDiscountOn?: VipDiscountOn | 'total' | string | null;
    precomputedVipAmt?: number | string | null;
    charges?: Array<{ amount?: number | string; gst_amount?: number | string; total_amount?: number | string }>;
    totalCharge?: number | string | null;
    totalChargeGst?: number | string | null;
    totalAmountWithCharges?: number | string | null;
    isRoundOff?: boolean;
    decimals?: number;
}

export interface CalculateOrderSummaryResult {
    very_special_discount_amt: number;
    vipError: string | null;
    totalChargeGross: number;
    rawNetPayable: number;
    round_off: number;
    discountedAmount: number;
}

export const toSafeNumber = (value: unknown, fallback = 0): number => {
    if (value === null || value === undefined || value === '') return fallback;
    const num = typeof value === 'number' ? value : Number(String(value).trim());
    return Number.isFinite(num) ? num : fallback;
};

const shiftAndRound = (absNum: number, decimals: number, roundFn: (n: number) => number): number => {
    const expStr = absNum.toExponential();
    const [mantissa, expPart] = expStr.split('e');
    const origExp = parseInt(expPart, 10);
    const shifted = Number(`${mantissa}e${origExp + decimals}`);
    const rounded = roundFn(shifted);
    if (rounded === 0) return 0;
    const [resMantissa, resExpPart] = rounded.toExponential().split('e');
    const resExp = parseInt(resExpPart, 10) - decimals;
    return Number(`${resMantissa}e${resExp}`);
};

export function formatDecimal(value: unknown, options: FormatDecimalOptions & { asString: true }): string;
export function formatDecimal(value: unknown, options?: FormatDecimalOptions & { asString?: false }): number;
export function formatDecimal(value: unknown, options?: FormatDecimalOptions): number | string;
export function formatDecimal(
    value: unknown,
    { decimals = 2, mode = 'half_up', asString = false, fallback = 0 }: FormatDecimalOptions = {}
): number | string {
    const d = mode === 'nearest_int' ? 0 : Math.max(0, Math.min(10, Number(decimals ?? 2)));
    const num = toSafeNumber(value, fallback);
    if (num === 0) {
        return asString ? (0).toFixed(d) : 0;
    }

    const sign = num < 0 ? -1 : 1;
    const absNum = Math.abs(num);
    let result: number;

    if (mode === 'half_up' || mode === 'nearest_int') {
        result = sign * shiftAndRound(absNum, d, Math.round);
    } else if (mode === 'truncate') {
        result = sign * shiftAndRound(absNum, d, Math.floor);
    } else if (mode === 'floor') {
        result = sign > 0 ? shiftAndRound(absNum, d, Math.floor) : -shiftAndRound(absNum, d, Math.ceil);
    } else if (mode === 'ceil') {
        result = sign > 0 ? shiftAndRound(absNum, d, Math.ceil) : -shiftAndRound(absNum, d, Math.floor);
    } else {
        result = sign * shiftAndRound(absNum, d, Math.round);
    }

    if (result === 0) result = 0;
    return asString ? result.toFixed(d) : result;
}

export function toCurrency(value: unknown): number;
export function toCurrency(value: unknown, asString: true): string;
export function toCurrency(value: unknown, asString?: boolean): number | string;
export function toCurrency(value: unknown, asString = false): number | string {
    return formatDecimal(value, { decimals: 2, mode: 'half_up', asString });
}

export function toQty(value: unknown, decimals?: number): number;
export function toQty(value: unknown, decimals: number, asString: true): string;
export function toQty(value: unknown, decimals?: number, asString?: boolean): number | string;
export function toQty(value: unknown, decimals = 6, asString = false): number | string {
    return formatDecimal(value, { decimals, mode: 'half_up', asString });
}

export function toRate(value: unknown, decimals?: number): number;
export function toRate(value: unknown, decimals: number, asString: true): string;
export function toRate(value: unknown, decimals?: number, asString?: boolean): number | string;
export function toRate(value: unknown, decimals = 2, asString = false): number | string {
    return formatDecimal(value, { decimals, mode: 'half_up', asString });
}

/**
 * Sums an array of numbers in scaled integer space to avoid binary float drift.
 */
export const sumDecimals = (values: Array<unknown> = [], decimals = 2): number => {
    const factor = Math.pow(10, decimals);
    const totalScaled = (Array.isArray(values) ? values : []).reduce<number>((acc, v) => {
        const rounded = Number(formatDecimal(v, { decimals }));
        return acc + Math.round(rounded * factor);
    }, 0);
    return Number(formatDecimal(totalScaled / factor, { decimals }));
};

/**
 * Applies Round Off at the very end (after VIP discount + Additional Charges + Charge GST).
 */
export const calculateRoundOff = (
    rawNetPayable: unknown,
    isRoundOff = false,
    { decimals = 2, mode = 'half_up' }: { decimals?: number; mode?: RoundingMode } = {}
): RoundOffResult => {
    const baseNet = Number(formatDecimal(Math.max(0, toSafeNumber(rawNetPayable, 0)), { decimals, mode }));
    if (!isRoundOff || baseNet === 0) {
        return {
            raw_net_payable: baseNet,
            round_off: 0,
            net_payable: baseNet,
        };
    }

    const roundedNet = Number(formatDecimal(baseNet, { decimals: 0, mode }));
    const roundOff = Number(formatDecimal(roundedNet - baseNet, { decimals, mode }));
    return {
        raw_net_payable: baseNet,
        round_off: roundOff,
        net_payable: roundedNet,
    };
};

/**
 * Canonical Line Item calculator matching BE calculateLineItem identically.
 * Guarantees invariant: taxable_amt + cgst_amt + sgst_amt + igst_amt === total_price
 */
export const calculateLineItem = ({
    qty = 0,
    unitPrice = 0,
    inclPrice = 0,
    gstRate = 0,
    isSameState = true,
    priceInclusive = false,
    discountType = 'percent',
    discountValue = 0,
    decimals = 2,
    rateDecimals = 2,
}: CalculateLineItemParams = {}): CalculateLineItemResult => {
    const safeQty = toSafeNumber(qty, 0);
    const safeGstRate = toSafeNumber(gstRate, 0);
    const safeDiscVal = toSafeNumber(discountValue, 0);
    const divisor = 1 + safeGstRate / 100;

    const rawUnit = toSafeNumber(unitPrice, 0);
    const rawIncl = toSafeNumber(inclPrice, 0);
    const selling_price = priceInclusive
        ? Number(formatDecimal(divisor > 0 ? rawIncl / divisor : rawIncl, { decimals: rateDecimals }))
        : Number(formatDecimal(rawUnit, { decimals: rateDecimals }));
    const incl_price = priceInclusive
        ? Number(formatDecimal(rawIncl, { decimals: rateDecimals }))
        : Number(formatDecimal(selling_price * divisor, { decimals: rateDecimals }));

    const igst_rate = !isSameState ? safeGstRate : 0;
    const cgst_rate = isSameState ? safeGstRate / 2 : 0;
    const sgst_rate = isSameState ? safeGstRate / 2 : 0;

    let sub_total = 0;
    let discount_amt = 0;
    let taxable_amt = 0;
    let cgst_amt = 0;
    let sgst_amt = 0;
    let igst_amt = 0;

    if (priceInclusive) {
        const entered_total = Number(formatDecimal(safeQty * incl_price, { decimals }));
        let gross_disc = 0;
        if (safeDiscVal > 0) {
            gross_disc =
                discountType === 'percent'
                    ? Number(formatDecimal((entered_total * safeDiscVal) / 100, { decimals }))
                    : Number(formatDecimal(Math.min(safeDiscVal, entered_total), { decimals }));
        }
        const inclusive_after_disc = Number(formatDecimal(Math.max(0, entered_total - gross_disc), { decimals }));

        taxable_amt = Number(
            formatDecimal(divisor > 0 ? inclusive_after_disc / divisor : inclusive_after_disc, { decimals })
        );
        const gst_total = Number(formatDecimal(inclusive_after_disc - taxable_amt, { decimals }));

        if (isSameState) {
            cgst_amt = Number(formatDecimal(gst_total / 2, { decimals }));
            sgst_amt = Number(formatDecimal(gst_total - cgst_amt, { decimals }));
            igst_amt = 0;
        } else {
            igst_amt = gst_total;
            cgst_amt = 0;
            sgst_amt = 0;
        }

        sub_total = Number(formatDecimal(divisor > 0 ? entered_total / divisor : entered_total, { decimals }));
        discount_amt = Number(formatDecimal(Math.max(0, sub_total - taxable_amt), { decimals }));
    } else {
        sub_total = Number(formatDecimal(safeQty * selling_price, { decimals }));
        if (safeDiscVal > 0) {
            discount_amt =
                discountType === 'percent'
                    ? Number(formatDecimal((sub_total * safeDiscVal) / 100, { decimals }))
                    : Number(formatDecimal(Math.min(safeDiscVal, sub_total), { decimals }));
        }
        taxable_amt = Number(formatDecimal(Math.max(0, sub_total - discount_amt), { decimals }));
        cgst_amt = isSameState ? Number(formatDecimal((taxable_amt * cgst_rate) / 100, { decimals })) : 0;
        sgst_amt = isSameState ? Number(formatDecimal((taxable_amt * sgst_rate) / 100, { decimals })) : 0;
        igst_amt = !isSameState ? Number(formatDecimal((taxable_amt * igst_rate) / 100, { decimals })) : 0;
    }

    const total_price = sumDecimals([taxable_amt, cgst_amt, sgst_amt, igst_amt], decimals);

    return {
        selling_price,
        incl_price,
        sub_total,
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
    };
};

/**
 * Canonical Summary calculator applying:
 *   1. Sum of rounded item totals -> netTotal
 *   2. VIP Discount (% or fixed) -> very_special_discount_amt
 *   3. Additional Charges (Net + GST = Gross) -> totalChargeGross
 *   4. Round Off at VERY LAST if isRoundOff is enabled
 */
export const calculateOrderSummary = ({
    netTotal = 0,
    verySpecialDiscountType = 'percent',
    verySpecialDiscountValue = 0,
    verySpecialDiscountOn = 'after_tax',
    precomputedVipAmt = null,
    charges = [],
    totalCharge = 0,
    totalChargeGst = 0,
    totalAmountWithCharges = 0,
    isRoundOff = false,
    decimals = 2,
}: CalculateOrderSummaryParams = {}): CalculateOrderSummaryResult => {
    const net_amount = Number(formatDecimal(netTotal, { decimals }));
    const vipVal = toSafeNumber(verySpecialDiscountValue, 0);
    const vipType = verySpecialDiscountType || 'percent';
    const isBeforeTax = verySpecialDiscountOn === 'before_tax';

    let vipError: string | null = null;
    let very_special_discount_amt = 0;

    if (isBeforeTax) {
        very_special_discount_amt = Number(formatDecimal(Math.max(0, toSafeNumber(precomputedVipAmt, 0)), { decimals }));
    } else {
        if (vipType === 'percent' && vipVal > 100) {
            vipError = 'Discount cannot exceed 100%';
        } else if (vipType === 'fixed' && vipVal > net_amount) {
            vipError = 'Discount cannot exceed Net Amount';
        }

        if (!vipError && vipVal > 0) {
            very_special_discount_amt =
                vipType === 'percent'
                    ? Number(formatDecimal((net_amount * vipVal) / 100, { decimals }))
                    : Number(formatDecimal(vipVal, { decimals }));
        }
    }

    const afterVip = isBeforeTax
        ? net_amount
        : Number(formatDecimal(Math.max(0, net_amount - very_special_discount_amt), { decimals }));

    let totalChargeGross = 0;
    if (Array.isArray(charges) && charges.length > 0) {
        totalChargeGross = sumDecimals(
            charges.map((c) => {
                const amt = toSafeNumber(c.amount, 0);
                const gstAmt = toSafeNumber(c.gst_amount, 0);
                return toSafeNumber(c.total_amount, 0) || Number(formatDecimal(amt + gstAmt, { decimals }));
            }),
            decimals
        );
    } else {
        totalChargeGross =
            toSafeNumber(totalAmountWithCharges, 0) || sumDecimals([totalCharge, totalChargeGst], decimals);
    }

    const rawNetPayable = sumDecimals([afterVip, totalChargeGross], decimals);
    const { raw_net_payable, round_off, net_payable } = calculateRoundOff(rawNetPayable, isRoundOff, { decimals });

    return {
        very_special_discount_amt,
        vipError,
        totalChargeGross,
        rawNetPayable: raw_net_payable,
        round_off,
        discountedAmount: net_payable,
    };
};

/**
 * Resolves VIP Discount tax mode ('before_tax' | 'after_tax'):
 *   - Persisted legacy records with NULL / 'total' default to 'after_tax'
 *   - New unsaved forms default to 'before_tax'
 */
export const resolveVipDiscountOn = (record: any, defaultMode: VipDiscountOn = 'after_tax'): VipDiscountOn => {
    const raw = typeof record === 'string' ? record : record?.very_special_discount_on;
    if (raw === 'before_tax') return 'before_tax';
    if (raw === 'after_tax' || raw === 'total') return 'after_tax';
    return defaultMode === 'before_tax' ? 'before_tax' : 'after_tax';
};

/**
 * Distributes a non-negative totalAmount equally across itemCaps without letting any item go negative.
 * Uses scaled integer water-filling so sum(allocations) === min(totalAmount, sum(itemCaps)).
 */
export const distributeAmountEqually = (
    totalAmount: unknown = 0,
    itemCaps: Array<unknown> = [],
    decimals = 2
): number[] => {
    const caps = (Array.isArray(itemCaps) ? itemCaps : []).map((cap) =>
        Number(formatDecimal(Math.max(0, toSafeNumber(cap, 0)), { decimals }))
    );
    const allocations = caps.map(() => 0);
    const target = Number(formatDecimal(Math.max(0, toSafeNumber(totalAmount, 0)), { decimals }));

    if (target <= 0 || caps.length === 0) return allocations;

    const totalCap = sumDecimals(caps, decimals);
    if (totalCap <= 0) return allocations;
    if (target >= totalCap) return caps;

    const factor = Math.pow(10, decimals);
    const capsScaled = caps.map((c) => Math.round(c * factor));
    const allocScaled = caps.map(() => 0);
    let remaining = Math.round(target * factor);

    while (remaining > 0) {
        const active: number[] = [];
        for (let i = 0; i < capsScaled.length; i++) {
            if (capsScaled[i] - allocScaled[i] > 0) active.push(i);
        }
        if (active.length === 0) break;

        const baseShare = Math.floor(remaining / active.length);
        if (baseShare === 0) {
            for (let j = active.length - 1; j >= 0 && remaining > 0; j--) {
                const idx = active[j];
                allocScaled[idx] += 1;
                remaining -= 1;
            }
            break;
        }

        let minRoom = capsScaled[active[0]] - allocScaled[active[0]];
        for (let j = 1; j < active.length; j++) {
            const room = capsScaled[active[j]] - allocScaled[active[j]];
            if (room < minRoom) minRoom = room;
        }

        const step = Math.min(baseShare, minRoom);
        for (let j = 0; j < active.length; j++) {
            const idx = active[j];
            allocScaled[idx] += step;
            remaining -= step;
        }
    }

    return allocScaled.map((val) => Number(formatDecimal(val / factor, { decimals })));
};

export interface CalculateOrderWithVipParams<T = any> {
    items?: T[];
    isSameState?: boolean;
    verySpecialDiscountType?: 'percent' | 'fixed' | string;
    verySpecialDiscountValue?: number | string | null;
    verySpecialDiscountOn?: VipDiscountOn | 'total' | string | null;
    charges?: Array<{ amount?: number | string; gst_amount?: number | string; total_amount?: number | string }>;
    totalCharge?: number | string | null;
    totalChargeGst?: number | string | null;
    totalAmountWithCharges?: number | string | null;
    isRoundOff?: boolean;
    decimals?: number;
    rateDecimals?: number;
    getStateForItem?: ((item: T, index: number) => boolean) | null;
}

export interface CalculateOrderWithVipResult<T = any> {
    items: T[];
    baseTaxableTotal: number;
    total: number;
    total_discount_amt: number;
    total_taxable_amt: number;
    cgst: number;
    sgst: number;
    igst: number;
    netTotal: number;
    net_amount: number;
    very_special_discount_on: VipDiscountOn;
    very_special_discount_type: string;
    very_special_discount_value: number;
    very_special_discount_amt: number;
    vipError: string | null;
    totalChargeGross: number;
    rawNetPayable: number;
    round_off: number;
    discountedAmount: number;
}

/**
 * Canonical order calculator supporting both Before-Tax (default for new orders, equal per-item
 * distribution before item GST) and After-Tax (post-GST bill discount) VIP Discount modes.
 * Idempotent: always recomputes from base unit price & item discount, never compounding on re-submit.
 */
export const calculateOrderWithVip = <T extends Record<string, any> = any>({
    items = [],
    isSameState = true,
    verySpecialDiscountType = 'percent',
    verySpecialDiscountValue = 0,
    verySpecialDiscountOn = 'before_tax',
    charges = [],
    totalCharge = 0,
    totalChargeGst = 0,
    totalAmountWithCharges = 0,
    isRoundOff = true,
    decimals = 2,
    rateDecimals = 2,
    getStateForItem = null,
}: CalculateOrderWithVipParams<T> = {}): CalculateOrderWithVipResult<T> => {
    const safeItems = Array.isArray(items) ? items : [];
    const mode = resolveVipDiscountOn(verySpecialDiscountOn, 'before_tax');
    const vipType = verySpecialDiscountType || 'percent';
    const vipVal = Math.max(0, toSafeNumber(verySpecialDiscountValue, 0));

    const baseLineResults = safeItems.map((item, idx) => {
        const itemSameState = typeof getStateForItem === 'function' ? !!getStateForItem(item, idx) : !!isSameState;
        const calc = calculateLineItem({
            qty: item.quantity,
            unitPrice: item.unitPrice !== undefined ? item.unitPrice : (item.selling_price ?? item.unit_price ?? 0),
            inclPrice: item.inclPrice !== undefined ? item.inclPrice : (item.incl_price ?? 0),
            gstRate: item.gst_rate ?? item.gstRate ?? 0,
            isSameState: itemSameState,
            priceInclusive: !!item.price_inclusive,
            discountType: item.discount_type || 'percent',
            discountValue: item.discount_value || 0,
            decimals,
            rateDecimals,
        });
        return { item, itemSameState, calc };
    });

    const baseTaxableTotal = sumDecimals(baseLineResults.map((r) => r.calc.taxable_amt), decimals);

    let vipError: string | null = null;
    let totalBeforeTaxVip = 0;
    let perItemVip = baseLineResults.map(() => 0);

    if (mode === 'before_tax') {
        if (vipType === 'percent' && vipVal > 100) {
            vipError = 'Discount cannot exceed 100%';
        } else if (vipType === 'fixed' && vipVal > baseTaxableTotal) {
            vipError = 'Discount cannot exceed Taxable Amount';
        }

        if (!vipError && vipVal > 0 && baseTaxableTotal > 0) {
            totalBeforeTaxVip =
                vipType === 'percent'
                    ? Number(formatDecimal((baseTaxableTotal * vipVal) / 100, { decimals }))
                    : Number(formatDecimal(Math.min(vipVal, baseTaxableTotal), { decimals }));
            perItemVip = distributeAmountEqually(
                totalBeforeTaxVip,
                baseLineResults.map((r) => r.calc.taxable_amt),
                decimals
            );
            totalBeforeTaxVip = sumDecimals(perItemVip, decimals);
        }
    }

    let total = 0;
    let total_discount_amt = 0;
    let total_taxable_amt = 0;
    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    const computedItems = baseLineResults.map(({ item, itemSameState, calc }, idx) => {
        const vip_discount_amt =
            mode === 'before_tax' ? Number(formatDecimal(perItemVip[idx] || 0, { decimals })) : 0;
        let taxable_amt = calc.taxable_amt;
        let cgst_amt = calc.cgst_amt;
        let sgst_amt = calc.sgst_amt;
        let igst_amt = calc.igst_amt;
        let total_price = calc.total_price;

        if (mode === 'before_tax' && vip_discount_amt > 0) {
            taxable_amt = Number(formatDecimal(Math.max(0, calc.taxable_amt - vip_discount_amt), { decimals }));
            cgst_amt = itemSameState
                ? Number(formatDecimal((taxable_amt * calc.cgst_rate) / 100, { decimals }))
                : 0;
            sgst_amt = itemSameState
                ? Number(formatDecimal((taxable_amt * calc.sgst_rate) / 100, { decimals }))
                : 0;
            igst_amt = !itemSameState
                ? Number(formatDecimal((taxable_amt * calc.igst_rate) / 100, { decimals }))
                : 0;
            total_price = sumDecimals([taxable_amt, cgst_amt, sgst_amt, igst_amt], decimals);
        }

        total = sumDecimals([total, calc.sub_total], decimals);
        total_discount_amt = sumDecimals([total_discount_amt, calc.discount_amt], decimals);
        total_taxable_amt = sumDecimals([total_taxable_amt, taxable_amt], decimals);
        cgst = sumDecimals([cgst, cgst_amt], decimals);
        sgst = sumDecimals([sgst, sgst_amt], decimals);
        igst = sumDecimals([igst, igst_amt], decimals);

        return {
            ...item,
            selling_price: calc.selling_price,
            incl_price: calc.incl_price,
            sub_total: calc.sub_total,
            discount_amt: calc.discount_amt,
            vip_discount_amt,
            taxable_amt,
            igst_rate: calc.igst_rate,
            cgst_rate: calc.cgst_rate,
            sgst_rate: calc.sgst_rate,
            igst_amt,
            cgst_amt,
            sgst_amt,
            igst_price: igst_amt,
            cgst_price: cgst_amt,
            sgst_price: sgst_amt,
            total: total_price,
            total_price,
            net_payable: total_price,
        } as T;
    });

    const netTotal = sumDecimals([total_taxable_amt, cgst, sgst, igst], decimals);
    const summaryCalc = calculateOrderSummary({
        netTotal,
        verySpecialDiscountType: vipType,
        verySpecialDiscountValue: vipVal,
        verySpecialDiscountOn: mode,
        precomputedVipAmt: totalBeforeTaxVip,
        charges,
        totalCharge,
        totalChargeGst,
        totalAmountWithCharges,
        isRoundOff,
        decimals,
    });

    const finalVipError = mode === 'before_tax' ? vipError : summaryCalc.vipError;

    return {
        items: computedItems,
        baseTaxableTotal,
        total,
        total_discount_amt,
        total_taxable_amt,
        cgst,
        sgst,
        igst,
        netTotal,
        net_amount: netTotal,
        very_special_discount_on: mode,
        very_special_discount_type: vipType,
        very_special_discount_value: vipVal,
        very_special_discount_amt:
            mode === 'before_tax'
                ? (finalVipError ? 0 : totalBeforeTaxVip)
                : summaryCalc.very_special_discount_amt,
        vipError: finalVipError,
        totalChargeGross: summaryCalc.totalChargeGross,
        rawNetPayable: summaryCalc.rawNetPayable,
        round_off: summaryCalc.round_off,
        discountedAmount: summaryCalc.discountedAmount,
    };
};

/**
 * Infers whether the Round Off switch should default ON for a loaded record without an is_round_off DB column:
 *   - Explicit boolean/numeric is_round_off when present: honor it
 *   - Non-zero stored round_off: true
 *   - Non-zero fractional netPayable with round_off === 0: false (saved with Round Off turned off)
 *   - Otherwise (new/zero/integer netPayable): true
 */
export const resolveIsRoundOff = (record: any, netPayable?: unknown): boolean => {
    if (record && record.is_round_off !== undefined && record.is_round_off !== null) {
        return typeof record.is_round_off === 'boolean'
            ? record.is_round_off
            : Number(record.is_round_off) !== 0;
    }
    const ro = toSafeNumber(record?.round_off, 0);
    if (ro !== 0) return true;
    const np = toSafeNumber(netPayable ?? record?.so_net_payable ?? record?.total_amount, 0);
    if (np !== 0 && Math.abs(np - Math.round(np)) > 0.001) {
        return false;
    }
    return true;
};

/**
 * Formats signed round_off display text matching Web UI: '+₹0.09', '-₹0.25', '₹0.00'
 */
export const formatSignedRoundOff = (roundOff: unknown, formatPriceFn?: (v: number) => string): string => {
    const val = toCurrency(roundOff || 0);
    const absText = formatPriceFn ? formatPriceFn(Math.abs(val)) : `₹${Math.abs(val).toFixed(2)}`;
    if (val > 0) return `+${absText}`;
    if (val < 0) return `-${absText}`;
    return absText;
};
