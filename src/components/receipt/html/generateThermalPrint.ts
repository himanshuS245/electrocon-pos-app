import { Utils } from '@/src/constants/utils';
import { commonStyles } from '../styles/commonStyles';

export const thermalStyles = `
  @page {
    size: 80mm auto;
    margin: 0;
  }
  body {
    margin: 0;
    padding: 0;
    background: #fff;
    font-family: 'Courier New', Courier, monospace;
    color: #000;
  }
  .thermal-receipt {
    width: 80mm;
    background-color: #fff;
    padding: 2mm;
    margin: 0 auto;
    font-family: 'Courier New', Courier, monospace;
    font-size: 10pt;
    font-weight: bold;
    line-height: 1.2;
    color: #000;
    box-sizing: border-box;
  }
  .thermal-receipt hr {
    border: none;
    border-top: 1px dashed #000;
    margin: 2mm 0;
  }
  .flex-row {
    display: flex;
    justify-content: space-between;
    margin: 0.5mm 0;
  }
  .table-header {
    display: flex;
    justify-content: space-between;
    font-weight: bold;
    border-bottom: 1px dashed #000;
    padding-bottom: 1mm;
    margin-bottom: 1mm;
  }
  .text-center { text-align: center; }
  .text-right { text-align: right; }
  .bold { font-weight: bold; }
`;

/**
 * Generates the inner HTML for a single 80mm thermal receipt.
 * Matches ThermalPrintReceipt.jsx from Web POS exactly with accurate GST and Grand Total calculations.
 */
export const generateSingleThermalReceiptHtml = (data: any, translationKeys: any = {}): string => {
  const items = data?.items || data?.sales_items || data?.so_items || data?.po_items || data?.grn_items || [];
  const totalItemsCount = items.length;
  const totalQty = items.reduce((acc: number, item: any) => acc + (Number(item.qty ?? item.quantity ?? 0) || 0), 0);

  // Per-item calculated values
  const mappedItems = items.map((item: any) => {
    const qty = Number(item.qty ?? item.quantity ?? 0);
    const rate = Number(item.rate ?? item.unit_price ?? item.selling_price ?? item.price ?? 0);
    const discount = Number(item.discount_amt ?? 0);
    const itemSubTotal = Number(item.item_sub_total ?? item.sub_total ?? (qty * rate) ?? 0);
    const taxable = Number(item.taxable_amt ?? item.taxable ?? (itemSubTotal - discount) ?? 0);
    const cgstRate = Number(item.cgst_rate ?? 0);
    const sgstRate = Number(item.sgst_rate ?? 0);
    const igstRate = Number(item.igst_rate ?? (item.gst_rate && cgstRate === 0 && sgstRate === 0 ? item.gst_rate : 0) ?? 0);
    const cgst = Number(item.cgst_price ?? item.cgst_amt ?? item.cgst ?? (taxable * (cgstRate / 100)) ?? 0);
    const sgst = Number(item.sgst_price ?? item.sgst_amt ?? item.sgst ?? (taxable * (sgstRate / 100)) ?? 0);
    const igst = Number(item.igst_price ?? item.igst_amt ?? item.igst ?? (taxable * (igstRate / 100)) ?? 0);
    const total = Number(item.value ?? item.total ?? item.total_price ?? item.net_payable ?? item.item_total ?? (taxable + cgst + sgst + igst) ?? (qty * rate) ?? 0);

    return {
      ...item,
      qty,
      rate,
      discount,
      itemSubTotal,
      taxable,
      cgstRate,
      sgstRate,
      igstRate,
      cgst,
      sgst,
      igst,
      total,
      hsn: item.hsn_code || item.hsn || '-',
      particulars: item.particulars || item.product_variant_name || item.product_name || item.item_name || 'Item',
    };
  });

  // Aggregated totals calculated from items
  const calcSubTotal = mappedItems.reduce((acc: number, it: any) => acc + (it.itemSubTotal || (it.qty * it.rate)), 0);
  const calcDiscount = mappedItems.reduce((acc: number, it: any) => acc + it.discount, 0);
  const calcTaxable = mappedItems.reduce((acc: number, it: any) => acc + it.taxable, 0);
  const calcCGST = mappedItems.reduce((acc: number, it: any) => acc + it.cgst, 0);
  const calcSGST = mappedItems.reduce((acc: number, it: any) => acc + it.sgst, 0);
  const calcIGST = mappedItems.reduce((acc: number, it: any) => acc + it.igst, 0);
  const calcGrandTotal = mappedItems.reduce((acc: number, it: any) => acc + it.total, 0);

  // Values from data matching Web POS field precedence
  const subTotal = Number(data?.so_total_price ?? data?.sub_total ?? data?.so_sub_total ?? data?.total_amount ?? (calcSubTotal > 0 ? calcSubTotal : 0));
  const itemDiscount = Number(data?.savings ?? data?.discount_amt ?? data?.total_discount_amount ?? (calcDiscount > 0 ? calcDiscount : 0));
  const vipDiscount = Number(data?.special_discount ?? data?.very_special_discount_amt ?? 0);
  const vipDiscountOn = data?.special_discount_on || data?.very_special_discount_on;
  const isBeforeTaxVip = vipDiscountOn === 'before_tax';
  const totalTaxable = Number(data?.total_taxable ?? data?.total_taxable_amt ?? data?.taxable_amt ?? data?.total_taxable_amount ?? (calcTaxable > 0 ? calcTaxable : (subTotal - itemDiscount)));
  const totalDiscount = Number(data?.totalDiscount ?? data?.discount_amt ?? data?.total_discount_amount ?? itemDiscount ?? 0);
  const totalCGST = Number(data?.total_cgst ?? data?.total_cgst_amt ?? data?.cgst_amt ?? data?.total_cgst_amount ?? (calcCGST > 0 ? calcCGST : 0));
  const totalSGST = Number(data?.total_sgst ?? data?.total_sgst_amt ?? data?.sgst_amt ?? data?.total_sgst_amount ?? (calcSGST > 0 ? calcSGST : 0));
  const totalIGST = Number(data?.total_igst ?? data?.total_igst_amt ?? data?.igst_amt ?? data?.total_igst_amount ?? (calcIGST > 0 ? calcIGST : 0));
  const preVipGrandTotal = Number(data?.so_sub_total ?? (calcGrandTotal > 0 ? calcGrandTotal : (totalTaxable + totalCGST + totalSGST + totalIGST)));
  const grandTotal = Number(data?.grand_total ?? data?.so_net_payable ?? data?.total_payable ?? data?.total_net_amount ?? data?.net_payable ?? preVipGrandTotal);
  const roundOffAmt = Number(data?.round_off ?? data?.roundOff ?? 0);
  const discountedAmount = Number(data?.discountedAmount ?? data?.so_net_payable ?? data?.total_payable ?? grandTotal);

  const totalChargeGross = Number(data?.totalCharge ?? data?.total_charge ?? 0);
  const totalChargeGst = Number(data?.total_charge_gst ?? data?.totalChargeGst ?? 0) || (Array.isArray(data?.charges) ? data.charges.reduce((sum: number, c: any) => sum + Number(c.gst_amount || 0), 0) : 0);
  const totalChargeNet = Array.isArray(data?.charges) && data.charges.length > 0
    ? data.charges.reduce((sum: number, c: any) => sum + Number(c.amount || 0), 0)
    : Math.max(0, parseFloat((totalChargeGross - totalChargeGst).toFixed(2)));

  const invoiceNo = data?.bill_no || data?.so_number || data?.po_number || data?.grn_number || data?.inquiry_number || data?.dc_number || 'N/A';
  const invoiceDate = data?.date || data?.so_date || data?.po_date || data?.grn_date || data?.inquiry_date || data?.dc_date || data?.created_on || data?.created_at || new Date();

  const storeAddress = data?.store_address || [data?.store_line1, data?.store_line2, data?.store_city, data?.store_state, data?.store_zipcode].filter(Boolean).join(', ') || data?.company_address || '';
  const storePhone = data?.companyData?.phone || data?.store_phone || data?.company_phone || 'N/A';
  const storeGstin = data?.store_gstin || data?.company_gstin || data?.gstin || 'N/A';

  const customerName = data?.customer_name || data?.vendor_name || 'Walk-in';
  const customerPhone = data?.phone_no || data?.customer_phone || data?.vendor_phone || '';

  const bank = data?.bankDetails || data?.bank_details || data?.company_bank_data?.[0] || data?.store_bank_data?.[0] || {};
  const cashier = data?.created_by_name || data?.created_name || data?.cashier || data?.sales_person_name || 'ADMIN';
  const salesPersonName = data?.sales_person_name || data?.cashier || data?.created_by_name || 'ADMIN';
  const salesPersonPhone = data?.sales_person_phone || data?.created_by_phone || '';

  // GST breakup rows
  const gstDetails = mappedItems.map((item: any, index: number) => ({
    index: index + 1,
    discount_amt: item.discount.toFixed(2),
    taxable: item.taxable.toFixed(2),
    cgst: item.cgst.toFixed(2),
    sgst: item.sgst.toFixed(2),
    igst: item.igst.toFixed(2),
    total: item.total.toFixed(2),
  }));

  const vipDiscountType = data?.special_discount_type || data?.very_special_discount_type;
  const vipDiscountValue = data?.special_discount_value || data?.very_special_discount_value;

  return `
    <div class="thermal-receipt">
      <!-- Header -->
      <div class="text-center" style="margin-bottom: 3mm; font-weight: bold;">
        <div style="font-size: 16pt; font-weight: bold;">${data?.company_name || ''}</div>
        <div style="font-size: 8pt; font-weight: bold;">${data?.store_name || ''}</div>
        <div style="font-size: 8pt; margin-top: 1mm; font-weight: bold;">
          GSTIN : ${storeGstin}<br />
        </div>
        ${storeAddress ? `
          <div style="font-size: 8pt; margin-top: 1mm; font-weight: bold;">
            ${storeAddress}
          </div>
        ` : ''}
        <div style="font-size: 7pt; font-weight: bold;">
          Phone: ${storePhone}
        </div>
      </div>

      <hr />
      <div class="text-center" style="font-weight: bold; font-size: 11pt;">TAX INVOICE</div>
      <hr />

      <!-- Bill Info -->
      <div style="font-size: 8pt; font-weight: bold;">
        <div class="flex-row">
          <span>Customer: ${customerName}${customerPhone ? ` (${customerPhone})` : ''}</span>
        </div>
        <div class="flex-row">
          <span>Invoice No: ${invoiceNo}</span>
          <span>Date: ${Utils.DateFormate(invoiceDate, 'DD/MM/YYYY')}</span>
        </div>
        <div class="flex-row">
          <span>Created By: ${cashier}</span>
          ${data?.due_date ? `<span>Due Date: ${Utils.DateFormate(data.due_date, 'DD/MM/YYYY')}</span>` : ''}
        </div>
      </div>

      <hr />

      <!-- Items Table -->
      <div style="font-size: 7pt; font-weight: bold;">
        <div class="table-header">
          <span style="width: 10mm;">HSN</span>
          <span style="flex: 1;">Item Name</span>
          <span style="width: 8mm;" class="text-right">Qty</span>
          <span style="width: 12mm;" class="text-right">Price</span>
          <span style="width: 15mm;" class="text-right">Total</span>
        </div>
        ${mappedItems.map((item: any) => `
          <div style="margin-bottom: 1mm; font-weight: bold;">
            <div class="flex-row">
              <span style="width: 15mm;">${item.hsn}</span>
              <span style="flex: 1;">${item.particulars}</span>
            </div>
            <div class="flex-row">
              <span style="width: 15mm;"></span>
              <span style="flex: 1;">
                ${item.igstRate > 0 ? `(IGST(${item.igstRate}%))` : (item.cgstRate > 0 || item.sgstRate > 0) ? `(CGST ${item.cgstRate}%,SGST ${item.sgstRate}%)` : ''}
              </span>
              <span style="width: 8mm;" class="text-right">${item.qty}</span>
              <span style="width: 12mm;" class="text-right">${item.rate.toFixed(2)}</span>
              <span style="width: 15mm;" class="text-right">${item.itemSubTotal.toFixed(2)}</span>
            </div>
          </div>
        `).join('')}
      </div>

      <hr />

      <!-- Totals Section -->
      <div style="font-size: 9pt; font-weight: bold;">
        <div class="flex-row">
          <span>Sub Total:</span>
          <span>${subTotal.toFixed(2)}</span>
        </div>
        ${itemDiscount > 0 ? `
          <div class="flex-row">
            <span>Item Discount:</span>
            <span>-${itemDiscount.toFixed(2)}</span>
          </div>
        ` : ''}
        ${isBeforeTaxVip && vipDiscount > 0 ? `
          <div class="flex-row">
            <span>VIP Discount ${vipDiscountType === 'percent' && vipDiscountValue ? `(${vipDiscountValue}%)` : ''} (Before Tax):</span>
            <span>-${vipDiscount.toFixed(2)}</span>
          </div>
        ` : ''}
        <div class="flex-row">
          <span>Total Taxable:</span>
          <span>${totalTaxable.toFixed(2)}</span>
        </div>

        <div class="flex-row" style="font-size: 8pt;">
          <span>Items: ${totalItemsCount}</span>
          <span>Qty: ${totalQty}</span>
        </div>
      </div>

      <hr />

      <!-- GST Details -->
      <div style="font-size: 7pt; font-weight: bold;">
        <div class="text-center" style="margin-bottom: 1mm;">&lt;--------- GST Breakup Details ---------&gt; <br /> (Amount INR)</div>
        <div class="table-header">
          <span style="width: 5mm;">#</span>
          <span style="width: 15mm;">Discount</span>
          <span style="flex: 1;" class="text-right">Taxable</span>
          <span style="width: 12mm;" class="text-right">CGST</span>
          <span style="width: 12mm;" class="text-right">SGST</span>
          <span style="width: 12mm;" class="text-right">IGST</span>
          <span style="width: 15mm;" class="text-right">Total</span>
        </div>
        ${gstDetails.map((d: any) => `
          <div class="flex-row">
            <span style="width: 5mm;">${d.index}</span>
            <span style="width: 15mm;">${d.discount_amt}</span>
            <span style="flex: 1;" class="text-right">${d.taxable}</span>
            <span style="width: 12mm;" class="text-right">${d.cgst}</span>
            <span style="width: 12mm;" class="text-right">${d.sgst}</span>
            <span style="width: 12mm;" class="text-right">${d.igst}</span>
            <span style="width: 15mm;" class="text-right">${d.total}</span>
          </div>
        `).join('')}
        ${Math.abs(roundOffAmt) > 0 ? `
        <div class="flex-row">
          <span>${translationKeys.round_off || 'Round Off'}:</span>
          <span>${roundOffAmt > 0 ? '+' : '-'}${Math.abs(roundOffAmt).toFixed(2)}</span>
        </div>
      ` : ''}

      <div class="flex-row" style="font-weight: bold; border-top: 1px dashed #000; margin-top: 1mm; padding-top: 0.5mm;">
          <span style="width: 5mm;">T:</span>
          <span style="width: 15mm;">${totalDiscount.toFixed(2)}</span>
          <span style="flex: 1;" class="text-right">${totalTaxable.toFixed(2)}</span>
          <span style="width: 12mm;" class="text-right">${totalCGST.toFixed(2)}</span>
          <span style="width: 12mm;" class="text-right">${totalSGST.toFixed(2)}</span>
          <span style="width: 12mm;" class="text-right">${totalIGST.toFixed(2)}</span>
          <span style="width: 15mm;" class="text-right">${preVipGrandTotal.toFixed(2)}</span>
        </div>
      </div>

      ${!isBeforeTaxVip && vipDiscount > 0 ? `
        <div class="flex-row">
          <span>VIP Discount ${vipDiscountType === 'percent' && vipDiscountValue ? `(${vipDiscountValue}%)` : ''} (After Tax):</span>
          <span>-${vipDiscount.toFixed(2)}</span>
        </div>
      ` : ''}

      ${totalChargeGross > 0 ? `
        <div class="flex-row">
          <span>${translationKeys.total_charges || 'Total Charges'} (Net):</span>
          <span>+${totalChargeNet.toFixed(2)}</span>
        </div>
        ${totalChargeGst > 0 ? `
          <div class="flex-row">
            <span>${translationKeys.total_charge_gst || 'Total Charge GST'}:</span>
            <span>+${totalChargeGst.toFixed(2)}</span>
          </div>
        ` : ''}
        <div class="flex-row">
          <span>${translationKeys.gross_total || 'Total Charge (Gross)'}:</span>
          <span>+${totalChargeGross.toFixed(2)}</span>
        </div>
      ` : ''}

      ${Math.abs(roundOffAmt) > 0 ? `
        <div class="flex-row">
          <span>${translationKeys.round_off || 'Round Off'}:</span>
          <span>${roundOffAmt > 0 ? '+' : '-'}${Math.abs(roundOffAmt).toFixed(2)}</span>
        </div>
      ` : ''}

      <div class="flex-row" style="font-weight: bold; border-top: 1px dashed #000; margin-top: 1mm; padding-top: 0.5mm;">
        <span>Net Total:</span>
        <span>${discountedAmount.toFixed(2)}</span>
      </div>

      ${Number(data?.interest_amt || 0) > 0 ? `
        <div class="flex-row" style="font-size: 8pt; margin-top: 1mm;">
          <span>Interest (${data.interest_percentage}% ${data.interest_interval}):</span>
          <span>+${Number(data.interest_amt).toFixed(2)}</span>
        </div>
        <div style="font-size: 7pt; font-style: italic;" class="text-right">
          (${data.interest_type} Interest Applied)
        </div>
      ` : ''}

      <div class="flex-row" style="font-weight: bold; border-top: 1px solid #000; margin-top: 1mm; padding-top: 1mm; font-size: 12pt;">
        <span>GRAND TOTAL:</span>
        <span>₹${(Number(data?.total_payable ?? discountedAmount ?? grandTotal ?? 0)).toFixed(2)}</span>
      </div>

      <hr />

      <!-- Payment & Footer -->
      <div style="font-size: 7pt; font-style: italic; margin-bottom: 2mm;" class="text-center">
        (Inclusive of all taxes)
      </div>

      ${(itemDiscount + vipDiscount) > 0 ? `
        <div class="text-center" style="margin: 2mm 0; font-weight: bold; font-size: 10pt;">
          ** Total Savings: Rs. ${(itemDiscount + vipDiscount).toFixed(2)} **
        </div>
      ` : ''}

      <div class="text-center" style="font-size: 7pt; margin-top: 2mm; border-top: 1px dashed #000; padding-top: 2mm;">
        ${bank?.bank_name ? `
          <div class="bold">${bank.bank_name}</div>
          A/C Holder Name: ${bank.account_holder_name || 'N/A'}<br />
          A/C Number: ${bank.account_number || 'N/A'}<br />
          IFSC Code: ${bank.ifsc_code || 'N/A'}<br />
          Branch: ${bank.branch_name || 'N/A'}<br />
        ` : `
          <div style="font-style: italic;">BANK DETAILS NOT CONFIGURED</div>
        `}

        <div style="margin-top: 3mm;">
          <strong>Thank you for shopping with us!</strong><br />
          Visit again!
        </div>
        <div style="margin-top: 2mm; font-size: 7pt; color: #5b5858;">
          ${Utils.DateFormate(new Date(), 'DD/MM/YYYY HH:mm:ss')}
        </div>
        <div style="margin-top: 3mm; border-top: 1px dashed #000; padding-top: 2mm; font-weight: bold; font-size: 8pt;">
          Sales Person: ${salesPersonName}${salesPersonPhone ? ` (${salesPersonPhone})` : ''}
        </div>
      </div>
    </div>
  `;
};

/**
 * Generates full HTML document for a single thermal print.
 */
export const generateThermalPrint = ({
  data,
  translationKeys = {},
}: {
  data: any;
  translationKeys?: any;
}): string => {
  const receiptHtml = generateSingleThermalReceiptHtml(data, translationKeys);
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
      <style>
        ${commonStyles}
        ${thermalStyles}
      </style>
    </head>
    <body>
      ${receiptHtml}
    </body>
    </html>
  `;
};

/**
 * Generates sequential multi-SO thermal print HTML for all stores in Global SO.
 * Matches SequentialThermalReceipts in Web POS.
 */
export const generateSequentialThermalPrint = ({
  soList,
  buildDataFn,
  translationKeys = {},
}: {
  soList: any[];
  buildDataFn: (so: any) => any;
  translationKeys?: any;
}): string => {
  const receiptSections = (soList || []).map((so) => {
    const formattedData = typeof buildDataFn === 'function' ? buildDataFn(so) : so;
    return generateSingleThermalReceiptHtml(formattedData, translationKeys);
  });

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
      <style>
        ${commonStyles}
        ${thermalStyles}
      </style>
    </head>
    <body>
      <div style="width: 80mm; margin: 0 auto;">
        ${receiptSections.join(`
          <div style="border-top: 2px dashed #000; margin: 6mm 0; text-align: center; font-family: monospace; font-size: 9pt; font-weight: bold;">
            --------------------------------
          </div>
        `)}
      </div>
    </body>
    </html>
  `;
};
