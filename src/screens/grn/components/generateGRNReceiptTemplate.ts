import { generateReceiptHeader } from '@/src/components/receipt/html/generateReceiptHeader';
import { generateReceiptCompanyDetails } from '@/src/components/receipt/html/generateReceiptCompanyDetails';
import { generateReceiptPartyDetails } from '@/src/components/receipt/html/generateReceiptPartyDetails';
import { generateReceiptItemsTable } from '@/src/components/receipt/html/generateReceiptItemsTable';
import { generateReceiptTotals } from '@/src/components/receipt/html/generateReceiptTotals';
import { generateReceiptFooter } from '@/src/components/receipt/html/generateReceiptFooter';
import { generateReceiptBankQR } from '@/src/components/receipt/html/generateReceiptBankQR';
import { generateImagesSectionPDF } from '@/src/components/receipt/html/generateImagesSectionPDF';

interface GenerateGRNReceiptTemplateProps {
  data: any;
  translationKeys: any;
  templateType?: 'standard' | 'tally' | 'proforma';
  includeImage?: boolean;
  groupedImages?: any[]; // Base64 encoded images
  bankDetails?: any;
}

/**
 * HTML String Generator for GRN Receipt Template
 * Orchestrates all modular components to create a full document
 * Matches GRNReceiptTemplate.jsx logic and field mappings
 */
export const generateGRNReceiptTemplate = ({
  data,
  translationKeys,
  templateType = 'standard',
  includeImage = false,
  groupedImages = [],
  bankDetails = null,
}: GenerateGRNReceiptTemplateProps): string => {
  if (!data) return '';

  const grn = data;
  const grnItems = data?.grn_items || [];

  const logo_url = grn?.logo_url || grn?.company_logo_url;

  // 1. Prepare Header Data
  const headerData = {
    moduleType: 'GRN',
    name: grn?.vendor_name,
    storeName: grn?.store_name,
    receiptTitle: translationKeys.grn_receipt || 'GRN',
    receiptNumberLabel: translationKeys.grn_number || 'GRN #',
    receiptNumber: grn?.grn_number,
    templateType: templateType,
    remarks: grn?.remarks,
    remarksText: translationKeys.remarks || 'Remarks',
    billNo: grn?.bill_no,
    logo_url,
  };

  const salesPersonName = grn?.created_by_name || grn?.created_name || '';
  const salesPersonPhone = grn?.created_by_phone || grn?.sales_person_phone || grn?.created_phone || grn?.phone_no || '';

  // 2. Prepare Company Data (Vendor Info)
  const companyData = {
    name: grn?.vendor_name,
    line1: grn?.vendor_line1,
    city: grn?.vendor_city,
    state: grn?.vendor_state,
    zipcode: grn?.vendor_zipcode,
    phone: grn?.vendor_phone,
    gstin: grn?.vendor_gstin,
    email: grn?.vendor_email,
    documentDate: grn?.grn_date,
    printDate: new Date().toISOString(),
    managedBy: salesPersonName,
    managedByPhone: salesPersonPhone,
    billNo: grn?.bill_no,
    remarks: grn?.remarks,
    remarksText: translationKeys.remarks || 'Remarks',
  };

  // 3. Prepare Party Data (Store Bill To / Ship To)
  const partyData = {
    billToName: grn?.store_name,
    billToLine1: grn?.store_billing_line1,
    billToLine2: grn?.store_billing_line2,
    billToCity: grn?.store_billing_city,
    billToState: grn?.store_billing_state,
    billToZipcode: grn?.store_billing_zipcode,
    billToPhone: grn?.store_billing_phone,
    billToGstin: grn?.customer_gstin, // Kept for backend parity as in React Web
    shipToName: grn?.store_name,
    shipToLine1: grn?.store_shipping_line1,
    shipToLine2: grn?.store_shipping_line2,
    shipToCity: grn?.store_shipping_city,
    shipToState: grn?.store_shipping_state,
    shipToZipcode: grn?.store_shipping_zipcode,
    shipToPhone: grn?.store_shipping_phone,
    shipToGstin: grn?.store_gstin,
  };

  // 4. Prepare Items Data
  const itemsData = {
    items: grnItems,
    showTax: true,
    showDiscount: true,
    showPOReference: true,
    showSOReference: false,
  };

  // 5. Prepare Totals Data
  const totalsData = {
    subTotal: grn?.grn_total_price,
    discount: grn?.discount_amt,
    taxable: grn?.total_taxable_amt,
    cgst: grn?.total_cgst_amt,
    sgst: grn?.total_sgst_amt,
    igst: grn?.total_igst_amt,
    netPayable: grn?.grn_net_payable,
    showPayment: false,
  };

  // 6. Prepare Footer Data
  const footerData = {
    termsText: grn?.terms_text || null,
    defaultTerms: [
      "Goods received must be inspected immediately for any damage or discrepancy.",
      "Claims for damaged/missing items should be made within 24 hours of receipt.",
      "All returns must be authorized and are subject to verification.",
      "Company is not liable for delays due to shipping or customs issues.",
      "All disputes are subject to jurisdiction of the registered office.",
      "Company reserves the right to modify terms at any point.",
      "Receiving this GRN confirms the acknowledgement of goods received in proper condition."
    ],
    thankYouMessage: translationKeys.goodbye,
    signatureLabel: translationKeys.receivers_signature || "Receiver's Signature",
    salesPersonName: salesPersonName,
    salesPersonPhone: salesPersonPhone,
  };

  // 7. Prepare Bank/QR Data
  const bankQRData = {
    bankData: bankDetails,
  };

  // Orchestrate the HTML string
  return `
    <div class="invoice-container">
      <div class="invoice-card">
        <!-- Header Section -->
        ${generateReceiptHeader({
    headerData,
    companyData,
    translationKeys,
  })}

        <hr class="divider" style="margin: 20px 0;" />

        <!-- Company Details Section (Vendor Info) -->
        ${generateReceiptCompanyDetails({
    companyData,
    headerData,
    translationKeys,
  })}

        <!-- Party Details Section (Store Info) -->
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

        <!-- Bottom Section with Bank Details and Totals -->
        <div class="bottom-section" style="margin-top: 20px;">
          ${generateReceiptBankQR({
    bankData: bankQRData.bankData,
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
