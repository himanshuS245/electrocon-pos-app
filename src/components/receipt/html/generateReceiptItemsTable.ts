import { Utils } from '@/src/services';

interface ReceiptItemsTableProps {
  itemsData: {
    items: any[];
    gstDetails?: any[];
    tax_type?: string;
    showTax?: boolean;
    showDiscount?: boolean;
    showPOReference?: boolean;
    showSOReference?: boolean;
    showGRNReference?: boolean;
    showDCReference?: boolean;
  };
  headerData: {
    moduleType?: string;
    templateType?: 'standard' | 'tally' | 'proforma';
  };
  translationKeys?: any;
}

/**
 * HTML String Generator for Receipt Items Table
 * Matches ReceiptItemsTable.tsx logic and layout parity
 */
export const generateReceiptItemsTable = ({
  itemsData,
  headerData,
  translationKeys = {},
}: ReceiptItemsTableProps): string => {
  const { moduleType, templateType = 'standard' } = headerData;
  const isStandard = templateType === 'standard';
  const isTally = templateType === 'tally';
  const isProforma = templateType === 'proforma';

  if (!itemsData || !itemsData.items) return '';

  const {
    items,
    showTax,
    showDiscount,
    showPOReference,
    showSOReference,
    showGRNReference = false,
    showDCReference = false,
  } = itemsData;

  const getQty = (item: any) => {
    if (moduleType === 'GRN') return item.received_qty;
    if (moduleType === 'DC') return item.delivery_qty;
    if (moduleType === 'PR' || moduleType === 'SR') return item.return_qty;
    return item.quantity;
  };

  const getRate = (item: any) => (moduleType === 'PO' ? item.po_price : item.unit_price);
  const getAmount = (item: any) => (moduleType === 'PO' ? item.item_total : item.sub_total);

  // Standard Template (Dual Table Structure)
  if (isStandard) {
    const showGSTTable = showTax && (moduleType === 'SO' || moduleType === 'GRN' || moduleType === 'DC' || moduleType === 'INQ' || moduleType === 'PR' || moduleType === 'SR');
    const showVipDiscountCol = (moduleType === 'SO' || moduleType === 'INQ' || moduleType === 'DC' || moduleType === 'SR')
      && items.some((it: any) => Number(it.vip_discount_amt || 0) > 0);

    return `
      <div class="items-section">
        <!-- TABLE 1: ITEM DETAILS -->
        <h4 style="margin-top: 4px; margin-bottom: 4px; font-size: 12px; font-weight: bold;">${translationKeys.item_details_title || 'Item Details'}</h4>
        <table class="invoice-table" style="margin-bottom: 8px;">
          <thead>
            <tr>
              <th style="width: 40px; text-align: center;">#</th>
              <th style="text-align: left;">${translationKeys.item || 'Item'}</th>
              ${(showSOReference && moduleType === 'DC') ? '<th>SO#</th>' : ''}
              ${(showPOReference && moduleType === 'GRN') ? `<th>${translationKeys.po_number || "PO#"}</th>` : ''}
              ${(showGRNReference && moduleType === 'PR') ? `<th>${translationKeys.grn_number || "GRN#"}</th>` : ''}
              ${(showDCReference && moduleType === 'SR') ? `<th>${translationKeys.dc_number || "DC#"}</th>` : ''}
              ${moduleType === 'GRN' ? `<th style="text-align: center;">${translationKeys.ord_qty || 'Ord Qty'}</th>` : ''}
              <th style="text-align: center;">
                ${moduleType === 'GRN' ? (translationKeys.receive_qty || "Rcv Qty") : (moduleType === 'PR' || moduleType === 'SR') ? (translationKeys.return_qty || "Return Qty") : (translationKeys.quantity || "Qty")}
              </th>
              <th style="text-align: right;">${translationKeys.unit_price || "Rate"}</th>
              ${(moduleType === 'PR' || moduleType === 'SR') ? `<th style="text-align: center;">${translationKeys.reason || "Reason"}</th>` : ''}
              <th style="text-align: right;">${moduleType === 'PO' ? (translationKeys.total || "Amount") : (translationKeys.sub_total || "Amount")}</th>
            </tr>
          </thead>
          <tbody>
            ${items.map((item, index) => {
      const itemName = (moduleType === 'DC' ? item.item_name : item.product_variant_name) || '';
      return `
                <tr>
                  <td style="text-align: center;">${index + 1}</td>
                  <td>
                    <div class="bold">${itemName} (${item.hsn_code || 'N/A'})</div>
                    ${item.variant_description ? `<div style="font-size: 10px; color: #666;">${item.variant_description}</div>` : ''}
                  </td>
                  ${(showSOReference && moduleType === 'DC') ? `<td>${item.so_number || ''}</td>` : ''}
                  ${(showPOReference && moduleType === 'GRN') ? `<td>${item.po_number || ''}</td>` : ''}
                  ${(showGRNReference && moduleType === 'PR') ? `<td>${item.grn_number || ''}</td>` : ''}
                  ${(showDCReference && moduleType === 'SR') ? `<td>${item.dc_number || ''}</td>` : ''}
                  ${moduleType === 'GRN' ? `<td style="text-align: center;">${parseFloat(item.ordered_quantity || 0).toFixed(6)} ${item.uom_code || ""}</td>` : ''}
                  <td style="text-align: center;">${parseFloat(getQty(item) || 0).toFixed(6)} ${item.uom_code || ""}</td>
                  <td style="text-align: right;">${Utils.RupeesDisplay(getRate(item) || 0)}</td>
                  ${(moduleType === 'PR' || moduleType === 'SR') ? `<td style="text-align: center;">${item.reason_name || "-"}</td>` : ''}
                  <td style="text-align: right;">${Utils.RupeesDisplay(getAmount(item) || 0)}</td>
                </tr>
              `;
    }).join('')}
          </tbody>
        </table>

        <!-- TABLE 2: GST & TAX CALCULATIONS -->
        ${showGSTTable ? `
          <h4 style="margin-bottom: 8px; font-size: 13px; font-weight: bold;">${translationKeys.gst_tax_details_title || 'GST & Tax Details'}</h4>
          <table class="invoice-table">
            <thead>
              <tr style="background-color: #f9fafb;">
                <th style="width: 40px; text-align: center;">#</th>
                <th style="text-align: left;">${translationKeys.item || 'Item'}</th>
                ${showDiscount ? `<th style="text-align: center;">${translationKeys.discount || 'Discount'}</th>` : ''}
                ${showVipDiscountCol ? `<th style="text-align: center;">${translationKeys.vip_discount || 'VIP Discount'}</th>` : ''}
                ${moduleType === 'GRN' ? `<th style="text-align: center;">${translationKeys.charges || 'Charges'}</th>` : ''}
                ${moduleType === 'GRN' ? `<th style="text-align: center;">${translationKeys.nlc_u || 'NLC/U'}</th>` : ''}
                <th style="text-align: center;">${translationKeys.taxable || 'Taxable'}</th>
                <th style="text-align: center;">${translationKeys.sgst || 'SGST'}</th>
                <th style="text-align: center;">${translationKeys.cgst || 'CGST'}</th>
                <th style="text-align: center;">${translationKeys.igst || 'IGST'}</th>
                <th style="text-align: right;">${translationKeys.total || "Net Total"}</th>
              </tr>
            </thead>
            <tbody>
              ${items.map((item, index) => {
      const itemName = (moduleType === 'DC' ? item.item_name : item.product_variant_name) + ` (${item.hsn_code || 'N/A'})`;
      return `
                  <tr>
                    <td style="text-align: center;">${index + 1}</td>
                    <td>${itemName}</td>
                    ${showDiscount ? `
                      <td style="text-align: center;">
                        ${Utils.RupeesDisplay(item.discount_amt || 0)}
                        ${item.discount_type === "percent" ? ` (${item.discount_value}%)` : ""}
                      </td>
                    ` : ''}
                    ${showVipDiscountCol ? `
                      <td style="text-align: center;">
                        ${Number(item.vip_discount_amt || 0) > 0 ? `-${Utils.RupeesDisplay(item.vip_discount_amt)}` : "-"}
                      </td>
                    ` : ''}
                    ${moduleType === 'GRN' ? `<td style="text-align: center;">${Utils.RupeesDisplay(item.charges || 0)}</td>` : ''}
                    ${moduleType === 'GRN' ? `<td style="text-align: center;">${Utils.RupeesDisplay(item.nlc_price || 0)}</td>` : ''}
                    <td style="text-align: center;">${Utils.RupeesDisplay(item.taxable_amt || 0)}</td>
                    <td style="text-align: center;">
                      ${Number(item.sgst_amt) > 0 ? `${Utils.RupeesDisplay(item.sgst_amt)} (${Number(item.sgst_rate || 0).toFixed(2)}%)` : "-"}
                    </td>
                    <td style="text-align: center;">
                      ${Number(item.cgst_amt) > 0 ? `${Utils.RupeesDisplay(item.cgst_amt)} (${Number(item.cgst_rate || 0).toFixed(2)}%)` : "-"}
                    </td>
                    <td style="text-align: center;">
                      ${Number(item.igst_amt) > 0 ? `${Utils.RupeesDisplay(item.igst_amt)} (${Number(item.igst_rate || 0).toFixed(2)}%)` : "-"}
                    </td>
                    <td style="text-align: right;">${Utils.RupeesDisplay(item.total_price || 0)}</td>
                  </tr>
                `;
    }).join('')}
            </tbody>
          </table>
        ` : ''}
      </div>
    `;
  }

  // Tally / Proforma Template (Single Table Structure)
  const headerBg = isTally ? '#000' : isProforma ? '#f8fafc' : '#f8f9fa';
  const headerColor = isTally ? '#fff' : isProforma ? '#64748b' : '#000';

  return `
    <div class="items-section" style="margin-top: ${isTally ? '12px' : '24px'};">
      <table class="invoice-table">
        <thead>
          <tr style="background-color: ${headerBg}; color: ${headerColor};">
            <th style="width: 40px; text-align: center; color: inherit;">#</th>
            <th style="text-align: left; color: inherit;">${isTally ? (translationKeys.description_of_goods || 'Description of Goods') : isProforma ? (translationKeys.product_details || 'Product Details') : (translationKeys.item_description || 'Item Description')}</th>
            <th style="width: 80px; text-align: center; color: inherit;">${translationKeys.hsn || 'HSN'}</th>
            ${moduleType === 'PR' ? `<th style="width: 80px; text-align: center; color: inherit;">${translationKeys.grn_number || 'GRN#'}</th>` : ''}
            ${moduleType === 'SR' ? `<th style="width: 80px; text-align: center; color: inherit;">${translationKeys.dc_number || 'DC#'}</th>` : ''}
            <th style="width: 90px; text-align: center; color: inherit;">${(moduleType === 'PR' || moduleType === "SR") ? (translationKeys.return_qty || 'Return Qty') : (translationKeys.quantity || 'Qty')}</th>
            <th style="width: 90px; text-align: right; color: inherit;">${isProforma ? (translationKeys.price || 'Price') : (translationKeys.rate || 'Rate')}</th>
            ${(moduleType === 'PR' || moduleType === 'SR') ? `<th style="width: 80px; text-align: center; color: inherit;">${translationKeys.reason || 'Reason'}</th>` : ''}
            <th style="width: 100px; text-align: right; color: inherit;">${isProforma ? (translationKeys.total || 'Total') : (translationKeys.amount || 'Amount')}</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((item, index) => {
    const itemName = (moduleType === 'DC' ? item.item_name : item.product_variant_name) || '';
    const qty = getQty(item);
    const price = getRate(item);
    const total = moduleType === 'PO' ? item.item_total :
      (moduleType === 'SO' || moduleType === 'GRN') ? item.net_payable :
        moduleType === 'DC' ? item.total_price :
          (moduleType === 'PR' || moduleType === 'SR') ? item.sub_total : item.total_price;

    return `
              <tr>
                <td style="text-align: center;">${index + 1}</td>
                <td>
                  <div class="bold" style="color: ${isProforma ? '#1e293b' : '#000'};">${itemName}</div>
                  ${isProforma ? `<div style="font-size: 11px; color: #64748b;">#${item.item_code || 'N/A'}</div>` : ''}
                </td>
                <td style="text-align: center;">${item.hsn_code || 'N/A'}</td>
                ${moduleType === 'PR' ? `<td style="text-align: center;">${item.grn_number || ''}</td>` : ''}
                ${moduleType === 'SR' ? `<td style="text-align: center;">${item.dc_number || ''}</td>` : ''}
                <td style="text-align: center;">${parseFloat(qty || 0).toFixed(6)} ${item.uom_code || ""}</td>
                <td style="text-align: right;">${Utils.RupeesDisplay(price || 0)}</td>
                ${(moduleType === 'PR' || moduleType === 'SR') ? `<td style="text-align: center;">${item.reason_name || ''}</td>` : ''}
                <td style="text-align: right; font-weight: ${isProforma ? '600' : 'normal'};">${Utils.RupeesDisplay(total || 0)}</td>
              </tr>
            `;
  }).join('')}
        </tbody>
      </table>
    </div>
  `;
};
