import { generateReceiptHeader } from '@/src/components/receipt/html/generateReceiptHeader';
import { generateReceiptCompanyDetails } from '@/src/components/receipt/html/generateReceiptCompanyDetails';
import { generateReceiptPartyDetails } from '@/src/components/receipt/html/generateReceiptPartyDetails';
import { generateReceiptItemsTable } from '@/src/components/receipt/html/generateReceiptItemsTable';
import { generateReceiptTotals } from '@/src/components/receipt/html/generateReceiptTotals';
import { generateReceiptFooter } from '@/src/components/receipt/html/generateReceiptFooter';
import { generateReceiptBankQR } from '@/src/components/receipt/html/generateReceiptBankQR';
import { generateImagesSectionPDF } from '@/src/components/receipt/html/generateImagesSectionPDF';

interface GenerateSOReceiptTemplateProps {
  data: any;
  translationKeys: any;
  templateType?: 'standard' | 'tally' | 'proforma';
  includeImage?: boolean;
  groupedImages?: any[]; // Base64 encoded images
}

/**
 * HTML String Generator for Sales Order Receipt Template
 * Orchestrates all modular components to create a full document
 * Matches SOReceiptTemplate.jsx logic and field mappings
 */
export const generateSOReceiptTemplate = ({
  data,
  translationKeys,
  templateType = 'standard',
  includeImage = false,
  groupedImages = [],
}: GenerateSOReceiptTemplateProps): string => {
  if (!data) return '';

  const so = data;
  const soItems = data?.sales_items || [];
  const bankDetails = data?.bankDetails || null;
  const ewayData = data?.eway_einvoice_data?.ewaybill || null;
  const einvoiceData = data?.eway_einvoice_data?.einvoice || null;
  const qrData = data?.upi_qr_data || null;

  // Formatting date helper for e-invoice/ewaybill
  const formatDate = (dateStr: string) => {
    if (!dateStr) return "N/A";
    try {
      const date = new Date(dateStr);
      return new Intl.DateTimeFormat('en-GB', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: true
      }).format(date).replace(',', '');
    } catch {
      return dateStr;
    }
  };

  const logo_url = so?.logo_url || so?.company_logo_url;

  // 1. Prepare Header Data
  const headerData = {
    moduleType: 'SO',
    name: so?.store_name, // Matches Web sales_order.store_name
    storeName: so?.company_name, // Matches Web sales_order.company_name
    receiptTitle: translationKeys.sale_receipt || 'Tax Invoice',
    receiptNumberLabel: translationKeys.so_receipt_no || 'Invoice No',
    receiptNumber: so?.so_number,
    receiptDateLabel: translationKeys.so_receipt_date || 'Invoice Date',
    receiptDate: so?.so_date,
    due_date: so?.due_date, // Lowercase to match component destructuring
    dueDateLabel: translationKeys.due_date || 'Due Date',
    templateType: templateType,
    remarks: so?.remarks,
    remarksText: translationKeys.remarks || 'Remarks',
    billNo: so?.bill_no,
    logo_url,
  };

  // 2. Prepare Company Data for Header (Company Info)
  const headerCompanyData = {
    name: so?.company_name,
    line1: so?.company_line1, // In Web it uses company_address, mapping to company_line1 here
    line2: so?.company_line2,
    city: so?.company_city,
    state: so?.company_state,
    zipcode: so?.company_zipcode,
    phone: so?.company_phone,
    gstin: so?.company_gstin,
    email: so?.company_email,
    documentDate: so?.so_date,
    printDate: new Date().toISOString(),
  };

  const salesPersonName = so?.sales_person_name || so?.sales_person || '';
  const salesPersonPhone = so?.sales_person_phone || '';

  // 3. Prepare Company Data for Details Section (Store Info)
  const detailsCompanyData = {
    name: so?.store_name,
    line1: so?.store_line1,
    line2: so?.store_line2,
    city: so?.store_city,
    state: so?.store_state,
    zipcode: so?.store_zipcode,
    phone: so?.store_phone,
    gstin: so?.store_gstin,
    email: so?.store_email,
    documentDate: so?.so_date,
    printDate: new Date().toISOString(),
    managedBy: salesPersonName,
    managedByPhone: salesPersonPhone,
    billNo: so?.bill_no,
    remarks: so?.remarks,
    remarksText: translationKeys.remarks || 'Remarks',
  };

  // 4. Prepare Party Data (Customer Bill To / Ship To)
  const partyData = {
    billToName: so?.customer_name,
    billToLine1: so?.billing_street, // Matches Web billing_street
    billToLine2: so?.billing_street_line2 || '',
    billToCity: so?.billing_city,
    billToState: so?.billing_state,
    billToZipcode: so?.billing_pincode, // Matches Web billing_pincode
    billToPhone: so?.customer_phone || so?.phone_no, // Web uses customer_phone
    billToGstin: so?.customer_gstin,

    shipToName: so?.customer_name,
    shipToLine1: so?.shipping_street, // Matches Web shipping_street
    shipToLine2: so?.shipping_street_line2 || '',
    shipToCity: so?.shipping_city,
    shipToState: so?.shipping_state,
    shipToZipcode: so?.shipping_pincode, // Matches Web shipping_pincode
    shipToPhone: so?.customer_phone || so?.phone_no,
    shipToGstin: so?.customer_gstin,
  };

  // 5. Prepare Items Data
  const itemsData = {
    items: soItems,
    showTax: true,
    showDiscount: true,
    showPOReference: false,
    showSOReference: false,
  };

  // 6. Prepare Totals Data
  const totalsData = {
    subTotal: Number(so?.so_total_price ?? so?.sub_total ?? so?.so_sub_total ?? 0),
    discount: Number(so?.discount_amt ?? 0),
    taxable: Number(so?.total_taxable_amt ?? so?.taxable_amt ?? 0),
    cgst: Number(so?.total_cgst_amt ?? so?.cgst_amt ?? 0),
    sgst: Number(so?.total_sgst_amt ?? so?.sgst_amt ?? 0),
    igst: Number(so?.total_igst_amt ?? so?.igst_amt ?? 0),
    netPayable: Number(so?.so_net_payable ?? so?.total_net_amount ?? so?.net_payable ?? 0),
    roundOff: Number(so?.round_off ?? 0),
    soSubTotal: Number(so?.so_sub_total ?? so?.sub_total ?? so?.so_total_price ?? 0),
    totalCharge: Number(so?.total_charge ?? 0),
    total_charge_gst: Number(so?.total_charge_gst ?? 0),
    charges: Array.isArray(so?.charges) ? so.charges : [],
    showPayment: true, // Always show payment breakdown for SO
    vipDiscount: Number(so?.very_special_discount_amt ?? 0), // Matches Web very_special_discount_amt
    vipDiscountValue: so?.very_special_discount_value,
    vipDiscountOn: so?.very_special_discount_on,
    discountType: so?.very_special_discount_type || so?.discount_type,
    customerPaid: so?.customer_paid,
    cashReturn: so?.customer_to_cash_return, // Matches Web customer_to_cash_return
    paymentMode: so?.payment_mode,
    due_date_interval_name: so?.due_date_interval_name,
    due_date_charges: so?.due_date_charges,
    is_compound_interest: so?.is_compound_interest,
    interest_amt: so?.interest_amt,
  };

  // 7. Prepare Footer Data
  const footerData = {
    termsText: so?.terms_text || null,
    thankYouMessage: translationKeys.goodbye,
    signatureLabel: "Customer's Signature", // Matches Web exactly for SO
    salesPersonName: salesPersonName,
    salesPersonPhone: salesPersonPhone,
  };

  // 8. Prepare Bank/QR Data
  const bankQRData = {
    bankData: bankDetails,
    qrData: qrData,
  };

  // 9. E-Invoice and E-Waybill HTML Builder
  let ewayEinvoiceHTML = '';
  if (einvoiceData || ewayData) {
    ewayEinvoiceHTML += `
      <div class="divider" style="border-top: 1px dashed #ccc; margin: 20px 0;"></div>
      <div class="e-invoice-ewb" style="display: flex; gap: 20px;">
    `;

    if (einvoiceData) {
      const einvParsed = typeof einvoiceData.response === 'string' ? JSON.parse(einvoiceData.response) : einvoiceData;
      const einv = einvParsed?.data || einvParsed;

      ewayEinvoiceHTML += `
        <div class="panel e-invoice-panel" style="flex: 1; border: 1px solid #eee; border-radius: 8px; padding: 15px; background-color: #fafafa;">
          <h4 style="margin-top: 0; margin-bottom: 12px; font-size: 14px; font-weight: 600; color: #333;">${translationKeys.e_invoice_details || 'e-Invoice Details'}</h4>
          <div class="row-item" style="display: flex; margin-bottom: 8px; font-size: 12px;">
            <span class="label" style="color: #666; width: 80px;">${translationKeys.irn_no || 'IRN No :'}</span>
            <span class="value" style="font-weight: 500; color: #333; word-break: break-all; flex: 1;">${einv.Irn || "N/A"}</span>
          </div>
          <div class="row-item" style="display: flex; margin-bottom: 8px; font-size: 12px;">
            <span class="label" style="color: #666; width: 80px;">${translationKeys.ack_no || 'Ack No :'}</span>
            <span class="value" style="font-weight: 500; color: #333; flex: 1;">${einv.AckNo || "N/A"}</span>
          </div>
          <div class="row-item" style="display: flex; margin-bottom: 8px; font-size: 12px;">
            <span class="label" style="color: #666; width: 80px;">${translationKeys.ack_date || 'Ack Date :'}</span>
            <span class="value" style="font-weight: 500; color: #333; flex: 1;">${formatDate(einv.AckDt)}</span>
          </div>
        </div>
      `;
    }

    if (ewayData) {
      const ewbParsed = typeof ewayData.response === 'string' ? JSON.parse(ewayData.response) : ewayData;
      const ewb = ewbParsed?.data || ewbParsed;

      ewayEinvoiceHTML += `
        <div class="panel eway-panel" style="flex: 1; border: 1px solid #eee; border-radius: 8px; padding: 15px; background-color: #fafafa;">
          <h4 style="margin-top: 0; margin-bottom: 12px; font-size: 14px; font-weight: 600; color: #333;">${translationKeys.ewaybill_details || 'E-Waybill Details'}</h4>
          <div class="row-item" style="display: flex; margin-bottom: 8px; font-size: 12px;">
            <span class="label" style="color: #666; width: 120px;">${translationKeys.eway_bill_no || 'EWay Bill No :'}</span>
            <span class="value" style="font-weight: 500; color: #333; flex: 1;">${ewb.EwbNo || ewb.ewayBillNo || "N/A"}</span>
          </div>
          <div class="row-item" style="display: flex; margin-bottom: 8px; font-size: 12px;">
            <span class="label" style="color: #666; width: 120px;">${translationKeys.eway_bill_date || 'EWay Bill Date :'}</span>
            <span class="value" style="font-weight: 500; color: #333; flex: 1;">${formatDate(ewb.EwbDt || ewb.ewayBillDate)}</span>
          </div>
          <div class="row-item" style="display: flex; margin-bottom: 8px; font-size: 12px;">
            <span class="label" style="color: #666; width: 120px;">${translationKeys.valid_from_date || 'Valid From Date :'}</span>
            <span class="value" style="font-weight: 500; color: #333; flex: 1;">${formatDate(ewb.EwbDt || ewb.ewayBillDate)} [0KM]</span>
          </div>
          <div class="row-item" style="display: flex; margin-bottom: 8px; font-size: 12px;">
            <span class="label" style="color: #666; width: 120px;">${translationKeys.valid_till_date || 'Valid Till Date :'}</span>
            <span class="value" style="font-weight: 500; color: #333; flex: 1;">${formatDate(ewb.EwbValidTill || ewb.validUpto)}</span>
          </div>
        </div>
      `;
    }

    ewayEinvoiceHTML += `</div>`;
  }

  // Orchestrate the HTML string
  return `
    <div class="invoice-container">
      <div class="invoice-card">
        <!-- Header Section -->
        ${generateReceiptHeader({
    headerData,
    companyData: headerCompanyData,
    translationKeys,
  })}

        <!-- E-Invoice and E-Waybill Section -->
        ${ewayEinvoiceHTML}

        <hr class="divider" style="margin: 6px 0; border: none; border-top: 1px dashed #ccc;" />

        <!-- Company Details Section (Store Details on Web) -->
        ${generateReceiptCompanyDetails({
    companyData: detailsCompanyData,
    headerData,
    translationKeys,
  })}

        <!-- Party Details Section (Bill To / Ship To) -->
        ${generateReceiptPartyDetails({
    partyData,
    headerData,
    translationKeys,
  })}

        <!-- Items Table Section -->
        ${generateReceiptItemsTable({
    itemsData,
    headerData,
    translationKeys,
  })}

        <!-- Bottom Section with Bank Details, QR, and Totals -->
        <div class="bottom-section" style="margin-top: 4px;">
          ${generateReceiptBankQR({
    bankData: bankQRData.bankData,
    qrData: bankQRData.qrData,
    headerData,
    translationKeys,
  })}
          ${generateReceiptTotals({
    totalsData,
    headerData,
    translationKeys,
  })}
        </div>

        <!-- Footer Section -->
        ${generateReceiptFooter({
    footerData,
    headerData,
    translationKeys,
  })}

        <!-- Images Section -->
        ${generateImagesSectionPDF({
    groupedImagesBase64: groupedImages,
    includeImage,
    translationKeys,
  })}
      </div>
    </div>
  `;
};
