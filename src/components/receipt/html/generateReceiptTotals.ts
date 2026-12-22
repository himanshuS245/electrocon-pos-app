interface ReceiptTotalsProps {
  totalsData: any;
  headerData: {
    moduleType?: string;
    templateType?: 'standard' | 'tally' | 'proforma';
  };
  translationKeys?: any;
}

/**
 * HTML String Generator for Receipt Totals
 * Matches ReceiptTotals.jsx logic and fields
 */
export const generateReceiptTotals = ({
  totalsData,
  headerData,
  translationKeys = {},
}: ReceiptTotalsProps): string => {
  if (!totalsData) return '';

  const { moduleType, templateType = 'standard' } = headerData;
  const {
    subTotal,
    discount,
    taxable,
    cgst,
    sgst,
    igst,
    roundOff,
    round_off,
    netPayable,
    soSubTotal,
    totalCharge,
    vipDiscount,
    vipDiscountValue,
    vipDiscountOn,
    very_special_discount_on,
    discountType,
    customerPaid,
    cashReturn,
    paymentMode,
    due_date_interval_name,
    due_date_charges,
    is_compound_interest,
    interest_amt,
  } = totalsData;

  const isStandard = templateType === 'standard';
  const isTally = templateType === 'tally';
  const isProforma = templateType === 'proforma';

  const totalChargeGross = Number(totalCharge || totalsData?.total_charge || 0);
  const totalChargeGst = Number(totalsData?.total_charge_gst || totalsData?.totalChargeGst || 0) || (Array.isArray(totalsData?.charges) ? totalsData.charges.reduce((sum: number, c: any) => sum + Number(c.gst_amount || 0), 0) : 0);
  const totalChargeNet = Array.isArray(totalsData?.charges) && totalsData.charges.length > 0
    ? totalsData.charges.reduce((sum: number, c: any) => sum + Number(c.amount || 0), 0)
    : Math.max(0, parseFloat((totalChargeGross - totalChargeGst).toFixed(2)));

  const formatCurrency = (amount: any) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(Number(amount || 0));
  };

  const roundOffNum = Number(roundOff ?? round_off ?? 0);
  const roundOffDisplay = `${roundOffNum > 0 ? '+' : roundOffNum < 0 ? '-' : ''}${formatCurrency(Math.abs(roundOffNum))}`;
  const resolvedVipOn = vipDiscountOn || very_special_discount_on || 'after_tax';
  const isBeforeTaxVip = resolvedVipOn === 'before_tax';
  const vipLabel = `${translationKeys.vip_discount || 'VIP Discount'} ${discountType === 'percent' && vipDiscountValue ? `(${vipDiscountValue}%)` : ''}`.trim();
  const showVipModule = moduleType === 'SO' || moduleType === 'INQ' || moduleType === 'DC' || moduleType === 'SR';
  const showVipRow = Boolean(vipDiscount && Number(vipDiscount) > 0 && showVipModule);
  const computedSubTotalPostTax = soSubTotal !== undefined && soSubTotal !== null
    ? Number(soSubTotal)
    : (Number(taxable || 0) + Number(cgst || 0) + Number(sgst || 0) + Number(igst || 0));

  const renderRow = (label: string, value: any, isTotal: boolean = false, extraStyles: string = '') => `
    <div class="calc-row ${isTotal ? 'total-row' : ''}" style="${extraStyles}">
      <span>${label}</span>
      <span>${value}</span>
    </div>
  `;

  // Standard Template
  if (isStandard) {
    return `
      <div class="right-section">
        <div class="calculations">
          ${renderRow(translationKeys.sub_total || 'Sub Total', formatCurrency(subTotal))}
          
          ${(moduleType === 'SO' || moduleType === 'GRN' || moduleType === 'INQ' || moduleType === 'DC' || moduleType === 'PR' || moduleType === 'SR') ?
        renderRow(translationKeys.discount || 'Discount', formatCurrency(discount)) : ''}

          ${(showVipRow && isBeforeTaxVip) ?
        renderRow(`${vipLabel} (${translationKeys.before_tax || 'Before Tax'})`, `- ${formatCurrency(vipDiscount)}`) : ''}
          
          ${(moduleType === 'SO' || moduleType === 'GRN' || moduleType === 'DC' || moduleType === 'INQ' || moduleType === 'PR' || moduleType === 'SR') ?
        renderRow(`<strong>${translationKeys.taxable_amount || translationKeys.taxable_amt || 'Taxable Amount'}</strong>`, `<strong>${formatCurrency(taxable)}</strong>`, true) : ''}
          
          ${(moduleType === 'SO' || moduleType === 'GRN' || moduleType === 'DC' || moduleType === 'INQ' || moduleType === 'PR' || moduleType === 'SR') ? `
            ${renderRow(translationKeys.cgst || 'CGST Total', formatCurrency(cgst))}
            ${renderRow(translationKeys.sgst || 'SGST Total', formatCurrency(sgst))}
            ${renderRow(translationKeys.igst || 'IGST Total', formatCurrency(igst))}
          ` : ''}

          ${(moduleType === 'GRN' || moduleType === 'PR') ?
        renderRow(`<strong>${translationKeys.total || 'Total'}</strong>`, `<strong>${formatCurrency(netPayable)}</strong>`, true) : ''}

          ${(moduleType === 'SO' || moduleType === 'DC' || moduleType === 'INQ' || moduleType === 'SR') ?
        renderRow(`<strong>${translationKeys.total || 'Total'}</strong>`, `<strong>${formatCurrency(computedSubTotalPostTax || subTotal)}</strong>`, true) : ''}

          ${(showVipRow && !isBeforeTaxVip) ?
        renderRow(`${vipLabel} (${translationKeys.after_tax || 'After Tax'})`, `- ${formatCurrency(vipDiscount)}`) : ''}

          ${(totalChargeGross > 0 && (moduleType === 'SO' || moduleType === 'DC' || moduleType === 'PO' || moduleType === 'GRN' || moduleType === 'SR')) ? `
            ${renderRow(translationKeys.total_charges || 'Total Charge (Net)', formatCurrency(totalChargeNet))}
            ${totalChargeGst > 0 ? renderRow(translationKeys.total_charge_gst || 'Total Charge GST', formatCurrency(totalChargeGst)) : ''}
            ${renderRow(translationKeys.gross_total || 'Total Charge (Gross)', formatCurrency(totalChargeGross), false, 'font-weight: 500;')}
          ` : ''}

          ${(Math.abs(roundOffNum) > 0 && (moduleType === 'SO' || moduleType === 'DC' || moduleType === 'SR')) ?
        renderRow(translationKeys.round_off || 'Round Off', roundOffDisplay) : ''}

          ${renderRow(`<strong>${moduleType === 'PO' ? (translationKeys.total || 'Total') : (translationKeys.net_payable || 'Net Payable')}</strong>`, `<strong>${formatCurrency(netPayable)}</strong>`, true)}

          ${(moduleType === 'SO' && (Number(interest_amt || 0) !== 0)) ? `
            ${renderRow(translationKeys.interest_percentage || 'Interest Rate', `${due_date_charges}%`)}
            ${renderRow(translationKeys.interest_interval || 'Interest Interval', due_date_interval_name)}
            ${renderRow(translationKeys.interest_type || 'Interest Type', is_compound_interest ? "Compound" : "Simple")}
            ${renderRow(translationKeys.interest_amount || 'Interest Amount', formatCurrency(interest_amt))}
            ${renderRow(`<strong>${translationKeys.total_after_due_date_charges || 'Total with Interest'}</strong>`, `<strong>${formatCurrency(Number(netPayable) + Number(interest_amt || 0))}</strong>`, true)}
          ` : ''}

          ${moduleType === 'SO' ? `
            ${renderRow(`${translationKeys.amount_paid || 'Amount Paid'} ${paymentMode}`, formatCurrency(customerPaid))}
            ${(paymentMode === "Cash" && cashReturn) ? renderRow(translationKeys.cash_return || 'Cash Return', formatCurrency(cashReturn)) : ''}
          ` : ''}
        </div>
      </div>
    `;
  }

  // Tally Template
  if (isTally) {
    return `
      <div style="display: flex; width: 100%;">
        <div style="flex: 1;"></div>
        <div style="margin-top: 12px; border-top: 2px solid #000; padding-top: 8px; min-width: 250px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
            <span class="bold">${translationKeys.sub_total || 'Sub Total'}:</span>
            <span>${formatCurrency(subTotal)}</span>
          </div>

          ${(Number(discount) > 0 && moduleType !== 'PO') ? `
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span>${translationKeys.discount || 'Discount'}:</span>
              <span>${formatCurrency(discount)}</span>
            </div>
          ` : ''}

          ${(showVipRow && isBeforeTaxVip) ? `
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span>${vipLabel} (${translationKeys.before_tax || 'Before Tax'}):</span>
              <span>- ${formatCurrency(vipDiscount)}</span>
            </div>
          ` : ''}

          ${(moduleType !== 'PO') ? `
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span>${translationKeys.taxable_amount || translationKeys.taxable_amt || 'Taxable Amount'}:</span>
              <span>${formatCurrency(taxable)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span>${translationKeys.cgst || 'CGST'}:</span>
              <span>${formatCurrency(cgst)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span>${translationKeys.sgst || 'SGST'}:</span>
              <span>${formatCurrency(sgst)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span>${translationKeys.igst || 'IGST'}:</span>
              <span>${formatCurrency(igst)}</span>
            </div>
          ` : ''}

          ${(showVipRow && !isBeforeTaxVip) ? `
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span>${vipLabel} (${translationKeys.after_tax || 'After Tax'}):</span>
              <span>- ${formatCurrency(vipDiscount)}</span>
            </div>
          ` : ''}

          ${(totalChargeGross > 0 && (moduleType === 'SO' || moduleType === 'DC' || moduleType === 'PO' || moduleType === 'GRN' || moduleType === 'SR')) ? `
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span>${translationKeys.total_charges || 'Total Charge (Net)'}:</span>
              <span>${formatCurrency(totalChargeNet)}</span>
            </div>
            ${totalChargeGst > 0 ? `
              <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                <span>${translationKeys.total_charge_gst || 'Total Charge GST'}:</span>
                <span>${formatCurrency(totalChargeGst)}</span>
              </div>
            ` : ''}
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span>${translationKeys.gross_total || 'Total Charge (Gross)'}:</span>
              <span>${formatCurrency(totalChargeGross)}</span>
            </div>
          ` : ''}

          ${(Math.abs(roundOffNum) > 0 && (moduleType === 'SO' || moduleType === 'DC' || moduleType === 'SR')) ? `
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
              <span>${translationKeys.round_off || 'Round Off'}:</span>
              <span>${roundOffDisplay}</span>
            </div>
          ` : ''}

          <div style="display: flex; justify-content: space-between; border-top: 2px solid #000; padding-top: 6px; margin-top: 6px;">
            <span class="bold" style="font-size: 16px;">${translationKeys.total || 'TOTAL AMOUNT'}:</span>
            <span class="bold" style="font-size: 16px;">${formatCurrency(netPayable)}</span>
          </div>

          ${(moduleType === 'SO' && (Number(interest_amt || 0) !== 0)) ? `
            <div style="display: flex; justify-content: space-between; margin-top: 8px; margin-bottom: 3px; color: #555; font-size: 13px;">
              <span>${translationKeys.interest_percentage || 'Interest Rate'}:</span>
              <span>${due_date_charges}%</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 3px; color: #555; font-size: 13px;">
              <span>${translationKeys.interest_interval || 'Interest Interval'}:</span>
              <span>${due_date_interval_name}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 4px; font-size: 14px;">
              <span>${translationKeys.interest_amount || 'Interest Amount'}:</span>
              <span>${formatCurrency(interest_amt)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; border-top: 2px solid #000; padding-top: 6px; margin-top: 6px;">
              <span class="bold" style="font-size: 16px;">${translationKeys.total_with_interest || 'TOTAL WITH INTEREST'}:</span>
              <span class="bold" style="font-size: 16px;">${formatCurrency(Number(netPayable) + Number(interest_amt || 0))}</span>
            </div>
          ` : ''}

          ${moduleType === 'SO' ? `
            <div style="margin-top: 8px;">
              <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                <span>Amount Paid ${paymentMode}:</span>
                <span>${formatCurrency(customerPaid)}</span>
              </div>
              ${(paymentMode === "Cash" && cashReturn) ? `
                <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                  <span>Cash Return:</span>
                  <span>${formatCurrency(cashReturn)}</span>
                </div>
              ` : ''}
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  // Proforma Template
  if (isProforma) {
    return `
      <div style="display: flex; margin-top: 28px; width: 100%;">
        <div style="flex: 1;"></div>
        <div style="min-width: 280px; background-color: #cccccc2d; border-radius: 6px; padding-top: 12px; overflow: hidden;">
          ${(moduleType !== 'PO') ? `
            <div style="display: flex; justify-content: space-between; padding: 12px; border-bottom: 1px solid #e2e8f0;">
              <span>${translationKeys.sub_total || 'Subtotal'}:</span>
              <span>${formatCurrency(subTotal)}</span>
            </div>
            ${Number(discount) > 0 ? `
              <div style="display: flex; justify-content: space-between; padding: 12px; border-bottom: 1px solid #e2e8f0;">
                <span>${translationKeys.discount || 'Discount'}:</span>
                <span>${formatCurrency(discount)}</span>
              </div>
            ` : ''}
            ${(showVipRow && isBeforeTaxVip) ? `
              <div style="display: flex; justify-content: space-between; padding: 12px; border-bottom: 1px solid #e2e8f0;">
                <span>${vipLabel} (${translationKeys.before_tax || 'Before Tax'}):</span>
                <span>- ${formatCurrency(vipDiscount)}</span>
              </div>
            ` : ''}
            <div style="display: flex; justify-content: space-between; padding: 12px; border-bottom: 1px solid #e2e8f0;">
              <span>${translationKeys.taxable_amount || translationKeys.taxable_amt || 'Taxable Amount'}:</span>
              <span>${formatCurrency(taxable)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 12px; border-bottom: 1px solid #e2e8f0;">
              <span>${translationKeys.cgst || 'CGST'}:</span>
              <span>${formatCurrency(cgst)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 12px; border-bottom: 1px solid #e2e8f0;">
              <span>${translationKeys.sgst || 'SGST'}:</span>
              <span>${formatCurrency(sgst)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 12px; border-bottom: 1px solid #e2e8f0;">
              <span>${translationKeys.igst || 'IGST'}:</span>
              <span>${formatCurrency(igst)}</span>
            </div>
            ${(showVipRow && !isBeforeTaxVip) ? `
              <div style="display: flex; justify-content: space-between; padding: 12px; border-bottom: 1px solid #e2e8f0;">
                <span>${vipLabel} (${translationKeys.after_tax || 'After Tax'}):</span>
                <span>- ${formatCurrency(vipDiscount)}</span>
              </div>
            ` : ''}
            ${(totalChargeGross > 0 && (moduleType === 'SO' || moduleType === 'DC' || moduleType === 'PO' || moduleType === 'GRN' || moduleType === 'SR')) ? `
              <div style="display: flex; justify-content: space-between; padding: 12px; border-bottom: 1px solid #e2e8f0;">
                <span>${translationKeys.total_charges || 'Total Charge (Net)'}:</span>
                <span>${formatCurrency(totalChargeNet)}</span>
              </div>
              ${totalChargeGst > 0 ? `
                <div style="display: flex; justify-content: space-between; padding: 12px; border-bottom: 1px solid #e2e8f0;">
                  <span>${translationKeys.total_charge_gst || 'Total Charge GST'}:</span>
                  <span>${formatCurrency(totalChargeGst)}</span>
                </div>
              ` : ''}
              <div style="display: flex; justify-content: space-between; padding: 12px; border-bottom: 1px solid #e2e8f0;">
                <span>${translationKeys.gross_total || 'Total Charge (Gross)'}:</span>
                <span>${formatCurrency(totalChargeGross)}</span>
              </div>
            ` : ''}
            ${(Math.abs(roundOffNum) > 0 && (moduleType === 'SO' || moduleType === 'DC' || moduleType === 'SR')) ? `
              <div style="display: flex; justify-content: space-between; padding: 12px; border-bottom: 1px solid #e2e8f0;">
                <span>${translationKeys.round_off || 'Round Off'}:</span>
                <span>${roundOffDisplay}</span>
              </div>
            ` : ''}
          ` : `
            <div style="display: flex; justify-content: space-between; padding: 12px; border-bottom: 1px solid #e2e8f0;">
              <span>${translationKeys.sub_total || 'Subtotal'}:</span>
              <span>${formatCurrency(subTotal)}</span>
            </div>
          `}

          <div style="display: flex; justify-content: space-between; padding: 12px; background-color: #c3c3c3; border-bottom-left-radius: 6px; border-bottom-right-radius: 6px;">
            <span class="bold" style="font-size: 16px;">${translationKeys.total || 'Total Amount'}:</span>
            <span class="bold" style="font-size: 16px;">${formatCurrency(netPayable)}</span>
          </div>

          ${(moduleType === 'SO' && (Number(interest_amt || 0) !== 0)) ? `
            <div style="margin-top: 12px; background-color: #f8f9fa; border-radius: 6px; padding: 12px;">
              <div style="display: flex; justify-content: space-between; padding: 6px 0; color: #666; font-size: 13px;">
                <span>${translationKeys.interest_percentage || 'Interest Rate'}:</span>
                <span>${due_date_charges}%</span>
              </div>
              <div style="display: flex; justify-content: space-between; padding: 8px 0; border-top: 1px solid #dee2e6; margin-top: 6px;">
                <span>${translationKeys.interest_amount || 'Interest Amount'}:</span>
                <span>${formatCurrency(interest_amt)}</span>
              </div>
              <div style="display: flex; justify-content: space-between; border-top: 2px solid #000; margin-top: 6px; padding-top: 8px;">
                <span class="bold" style="font-size: 16px;">${translationKeys.total_with_interest || 'Total with Interest'}:</span>
                <span class="bold" style="font-size: 16px;">${formatCurrency(Number(netPayable) + Number(interest_amt || 0))}</span>
              </div>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  return '';
};
