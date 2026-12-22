import { generateReceiptHeader } from '@/src/components/receipt/html/generateReceiptHeader';
import { generateReceiptCompanyDetails } from '@/src/components/receipt/html/generateReceiptCompanyDetails';
import { generateReceiptPartyDetails } from '@/src/components/receipt/html/generateReceiptPartyDetails';
import { generateReceiptItemsTable } from '@/src/components/receipt/html/generateReceiptItemsTable';
import { generateReceiptTotals } from '@/src/components/receipt/html/generateReceiptTotals';
import { generateReceiptFooter } from '@/src/components/receipt/html/generateReceiptFooter';
import { generateImagesSectionPDF } from '@/src/components/receipt/html/generateImagesSectionPDF';

interface GeneratePOReturnReceiptTemplateProps {
  data: any;
  translationKeys: any;
  templateType?: 'standard' | 'tally' | 'proforma';
  includeImage?: boolean;
  groupedImages?: any[]; // Base64 encoded images
}

/**
 * HTML String Generator for Purchase Order Return Receipt Template
 * Orchestrates all modular components to create a full document
 * Matches POReturnReceiptTemplate.jsx logic and field mappings for mobile parity
 */
export const generatePOReturnReceiptTemplate = ({
  data,
  translationKeys,
  templateType = 'standard',
  includeImage = false,
  groupedImages = [],
}: GeneratePOReturnReceiptTemplateProps): string => {
  if (!data) return '';

  const po_return_data = data;
  const po_return_items = data?.po_return_items || [];

  const logo_url = po_return_data?.logo_url || po_return_data?.company_logo_url;

  // 1. Prepare Header Data
  const headerData = {
    moduleType: 'PR',
    name: po_return_data.vendor_name,
    storeName: po_return_data.store_name,
    receiptTitle: translationKeys.po_return_receipt || 'Purchase Order Return',
    receiptNumberLabel: translationKeys.po_return_number || 'PO Return #',
    receiptNumber: po_return_data.po_return_number,
    remarksText: translationKeys.remarks || 'Remarks',
    remarks: po_return_data.remarks,
    templateType: templateType,
    logo_url,
  };

  const salesPersonName = po_return_data.created_by_name || po_return_data.created_name || '';
  const salesPersonPhone = po_return_data.created_by_phone || po_return_data.sales_person_phone || po_return_data.created_phone || po_return_data.phone_no || '';

  // 2. Prepare Company Data (Vendor Details)
  const companyData = {
    name: po_return_data.vendor_name,
    line1: po_return_data.vendor_line1,
    line2: po_return_data.vendor_line2 || '',
    city: po_return_data.vendor_city,
    state: po_return_data.vendor_state,
    zipcode: po_return_data.vendor_zipcode,
    phone: po_return_data.vendor_phone,
    gstin: po_return_data.vendor_gstin,
    email: po_return_data.vendor_email,
    documentDate: po_return_data.po_return_date,
    printDate: new Date().toISOString(),
    managedBy: salesPersonName,
    managedByPhone: salesPersonPhone,
  };

  // 3. Prepare Party Data (Store Details as Bill To/Ship To)
  const partyData = {
    billToName: po_return_data.store_name,
    billToLine1: po_return_data.store_billing_line1,
    billToLine2: po_return_data.store_billing_line2 || '',
    billToCity: po_return_data.store_billing_city,
    billToState: po_return_data.store_billing_state,
    billToZipcode: po_return_data.store_billing_zipcode,
    billToPhone: po_return_data.store_billing_phone,
    billToGstin: po_return_data.store_gstin,

    shipToName: po_return_data.store_name,
    shipToLine1: po_return_data.store_shipping_line1,
    shipToLine2: po_return_data.store_shipping_line2 || '',
    shipToCity: po_return_data.store_shipping_city,
    shipToState: po_return_data.store_shipping_state,
    shipToZipcode: po_return_data.store_shipping_zipcode,
    shipToPhone: po_return_data.store_shipping_phone,
    shipToGstin: po_return_data.store_gstin,
  };

  // 4. Prepare Items Data
  const itemsData = {
    items: po_return_items,
    showTax: true,
    showDiscount: true,
    showPOReference: false,
    showSOReference: false,
    showGRNReference: true,
  };

  // 5. Prepare Totals Data
  const totalsData = {
    subTotal: po_return_data.sub_total,
    discount: po_return_data.discount_amt,
    taxable: po_return_data.total_taxable_amt,
    cgst: po_return_data.total_cgst_amt,
    sgst: po_return_data.total_sgst_amt,
    igst: po_return_data.total_igst_amt,
    netPayable: po_return_data.total_amount,
    showPayment: false,
  };

  // 6. Prepare Footer Data
  const footerData = {
    termsText: po_return_data.terms_text,
    thankYouMessage: translationKeys.goodbye || 'Thank you! Visit again!',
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
    companyData: companyData,
    translationKeys,
  })}

        <hr class="divider" style="margin: 20px 0;" />

        <!-- Company Details Section -->
        ${generateReceiptCompanyDetails({
    companyData: companyData,
    headerData,
    translationKeys,
  })}

        <!-- Party Details Section (Store Details as Bill To / Ship To) -->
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

        <!-- Bottom Section with Totals -->
        <div class="bottom-section" style="margin-top: 20px;">
          <div class="left-section"></div>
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
