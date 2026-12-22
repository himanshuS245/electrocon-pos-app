import { generateReceiptHeader } from '@/src/components/receipt/html/generateReceiptHeader';
import { generateReceiptCompanyDetails } from '@/src/components/receipt/html/generateReceiptCompanyDetails';
import { generateReceiptPartyDetails } from '@/src/components/receipt/html/generateReceiptPartyDetails';
import { generateReceiptItemsTable } from '@/src/components/receipt/html/generateReceiptItemsTable';
import { generateReceiptTotals } from '@/src/components/receipt/html/generateReceiptTotals';
import { generateReceiptFooter } from '@/src/components/receipt/html/generateReceiptFooter';
import { generateImagesSectionPDF } from '@/src/components/receipt/html/generateImagesSectionPDF';

interface GeneratePOReceiptTemplateProps {
  data: any;
  translationKeys: any;
  templateType?: 'standard' | 'tally' | 'proforma';
  includeImage?: boolean;
  groupedImages?: any[]; // Base64 encoded images
}

/**
 * HTML String Generator for PO Receipt Template
 * Orchestrates all modular components to create a full document
 * Matches POReceiptTemplate.tsx logic and field mappings
 */
export const generatePOReceiptTemplate = ({
  data,
  translationKeys,
  templateType = 'standard',
  includeImage = false,
  groupedImages = [],
}: GeneratePOReceiptTemplateProps): string => {
  if (!data) return '';

  const purchase_order = data;
  const po_items = data?.po_items || [];

  const logo_url = purchase_order?.logo_url || purchase_order?.company_logo_url;

  // 1. Prepare Header Data
  const headerData = {
    moduleType: 'PO',
    name: purchase_order?.vendor_name,
    storeName: purchase_order?.store_name,
    receiptTitle: translationKeys.purchase_order_receipt,
    receiptNumberLabel: translationKeys.po_number,
    receiptNumber: purchase_order?.po_number,
    templateType: templateType,
    logo_url,
  };

  const salesPersonName = purchase_order?.created_by_name || purchase_order?.created_name || '';
  const salesPersonPhone = purchase_order?.created_by_phone || purchase_order?.sales_person_phone || purchase_order?.created_phone || purchase_order?.phone_no || '';

  // 2. Prepare Company Data
  const companyData = {
    name: purchase_order?.vendor_name,
    line1: purchase_order?.vendor_line1,
    line2: purchase_order?.vendor_line2,
    city: purchase_order?.vendor_city,
    state: purchase_order?.vendor_state,
    zipcode: purchase_order?.vendor_zipcode,
    phone: purchase_order?.vendor_phone,
    gstin: purchase_order?.vendor_gstin,
    email: purchase_order?.vendor_email,
    documentDate: purchase_order?.po_date,
    printDate: new Date().toISOString(),
    managedBy: salesPersonName,
    managedByPhone: salesPersonPhone,
  };

  // 3. Prepare Party Data (Bill To / Ship To)
  const partyData = {
    billToName: purchase_order?.store_name,
    billToLine1: purchase_order?.store_billing_line1,
    billToLine2: purchase_order?.store_billing_line2,
    billToCity: purchase_order?.store_billing_city,
    billToState: purchase_order?.store_billing_state,
    billToZipcode: purchase_order?.store_billing_zipcode,
    billToPhone: purchase_order?.store_billing_phone,
    billToGstin: purchase_order?.customer_gstin,
    shipToName: purchase_order?.store_name,
    shipToLine1: purchase_order?.store_shipping_line1,
    shipToLine2: purchase_order?.store_shipping_line2,
    shipToCity: purchase_order?.store_shipping_city,
    shipToState: purchase_order?.store_shipping_state,
    shipToZipcode: purchase_order?.store_shipping_zipcode,
    shipToPhone: purchase_order?.store_shipping_phone,
    shipToGstin: purchase_order?.store_gstin
  };

  // 4. Prepare Items Data
  const itemsData = {
    items: po_items,
    showTax: false,
    showDiscount: false,
    showPOReference: false,
    showSOReference: false,
    showGRNReference: false,
    showDCReference: false
  };

  // 5. Prepare Totals Data
  const totalsData = {
    subTotal: purchase_order?.total_price,
    discount: 0,
    taxable: 0,
    cgst: 0,
    sgst: 0,
    igst: 0,
    netPayable: purchase_order?.total_price,
    showPayment: false
  };

  // 6. Prepare Footer Data
  const footerData = {
    termsText: purchase_order?.terms_text,
    thankYouMessage: translationKeys.goodbye,
    signatureLabel: translationKeys.receivers_signature || "Receiver's Signature",
    salesPersonName: salesPersonName,
    salesPersonPhone: salesPersonPhone,
  };

  // Orchestrate the HTML string
  return `
    <div class="invoice-container">
      <div class="invoice-card">
        <!-- Header Section -->
        ${generateReceiptHeader({
    headerData,
    companyData,
    translationKeys
  })}

        <hr class="divider" style="margin: 20px 0;" />

        <!-- Company Details Section -->
        ${generateReceiptCompanyDetails({
    companyData,
    headerData,
    translationKeys
  })}

        <!-- Party Details Section -->
        ${generateReceiptPartyDetails({
    partyData,
    headerData,
    translationKeys
  })}

        <!-- Items Table Section -->
        ${generateReceiptItemsTable({
    itemsData,
    headerData,
    translationKeys
  })}

        <!-- Totals Section -->
        <div class="bottom-section" style="margin-top: 20px;">
          <div class="left-section"></div>
          ${generateReceiptTotals({
    totalsData,
    headerData,
    translationKeys
  })}
        </div>

        <!-- Footer Section -->
        ${generateReceiptFooter({
    footerData,
    headerData,
    translationKeys
  })}

        <!-- Images Section -->
        ${generateImagesSectionPDF({
    groupedImagesBase64: groupedImages,
    includeImage,
    translationKeys
  })}
      </div>
    </div>
  `;
};
