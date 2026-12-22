import { generateReceiptHeader } from '@/src/components/receipt/html/generateReceiptHeader';
import { generateReceiptCompanyDetails } from '@/src/components/receipt/html/generateReceiptCompanyDetails';
import { generateReceiptPartyDetails } from '@/src/components/receipt/html/generateReceiptPartyDetails';
import { generateReceiptItemsTable } from '@/src/components/receipt/html/generateReceiptItemsTable';
import { generateReceiptTotals } from '@/src/components/receipt/html/generateReceiptTotals';
import { generateReceiptFooter } from '@/src/components/receipt/html/generateReceiptFooter';
import { generateReceiptBankQR } from '@/src/components/receipt/html/generateReceiptBankQR';
import { generateImagesSectionPDF } from '@/src/components/receipt/html/generateImagesSectionPDF';

interface GenerateEnquiryReceiptTemplateProps {
  data: any;
  translationKeys: any;
  templateType?: 'standard' | 'tally' | 'proforma';
  includeImage?: boolean;
  groupedImages?: any[];
}

/**
 * HTML String Generator for Enquiry Receipt Template
 * Orchestrates all modular components to create a full document
 * Matches InquiryReceiptTemplate.jsx logic and field mappings
 */
export const generateEnquiryReceiptTemplate = ({
  data,
  translationKeys,
  templateType = 'standard',
  includeImage = false,
  groupedImages = [],
}: GenerateEnquiryReceiptTemplateProps): string => {
  if (!data) return '';

  const inquiry = data;
  const inquiryItems = data?.inquiry_items || [];
  const bankDetails = data?.bankDetails || null;

  const logo_url = inquiry?.logo_url || inquiry?.company_logo_url;

  // 1. Prepare Header Data
  const headerData = {
    moduleType: 'INQ',
    name: inquiry?.store_name,
    storeName: inquiry?.company_name,
    receiptTitle: translationKeys.enquiry_receipt || 'Enquiry',
    receiptNumberLabel: translationKeys.enquiry_number || 'Enquiry #',
    receiptNumber: inquiry?.inquiry_no,
    templateType: templateType,
    logo_url,
  };

  // 2. Prepare Company Data for Header (Company Info)
  const headerCompanyData = {
    name: inquiry?.company_name,
    line1: inquiry?.company_address,
    city: inquiry?.company_city,
    state: inquiry?.company_state,
    zipcode: inquiry?.company_zipcode,
    phone: inquiry?.company_phone,
    gstin: inquiry?.company_gstin,
    email: inquiry?.company_email,
    documentDate: inquiry?.inquiry_date,
    printDate: new Date().toISOString(),
  };

  const salesPersonName = inquiry?.created_by_name || inquiry?.created_name || '';
  const salesPersonPhone = inquiry?.created_by_phone || inquiry?.sales_person_phone || inquiry?.created_phone || inquiry?.phone_no || '';

  // 3. Prepare Company Data for Details Section (Store Info)
  const detailsCompanyData = {
    name: inquiry?.store_name,
    line1: inquiry?.store_line1,
    city: inquiry?.store_city,
    state: inquiry?.store_state,
    zipcode: inquiry?.store_zipcode,
    phone: inquiry?.store_phone,
    gstin: inquiry?.store_gstin,
    email: inquiry?.store_email,
    documentDate: inquiry?.inquiry_date,
    printDate: new Date().toISOString(),
    managedBy: salesPersonName,
    managedByPhone: salesPersonPhone,
  };

  // 4. Prepare Party Data (Customer Bill To / Ship To)
  const partyData = {
    billToName: inquiry?.customer_name,
    billToLine1: inquiry?.billing_street,
    billToLine2: '',
    billToCity: inquiry?.billing_city,
    billToState: inquiry?.billing_state,
    billToZipcode: inquiry?.billing_pincode,
    billToPhone: inquiry?.customer_phone,
    billToGstin: inquiry?.customer_gstin,
    shipToName: inquiry?.customer_name,
    shipToLine1: inquiry?.shipping_street,
    shipToLine2: '',
    shipToCity: inquiry?.shipping_city,
    shipToState: inquiry?.shipping_state,
    shipToZipcode: inquiry?.shipping_pincode,
    shipToPhone: inquiry?.customer_phone,
    shipToGstin: inquiry?.store_gstin
  };

  // 5. Prepare Items Data
  const itemsData = {
    items: inquiryItems,
    showTax: true,
    showDiscount: true,
    showPOReference: false,
    showSOReference: false
  };

  // 6. Prepare Totals Data
  const totalsData = {
    subTotal: inquiry?.enquiry_total_price,
    discount: inquiry?.discount_amt,
    taxable: inquiry?.total_taxable_amt,
    cgst: inquiry?.total_cgst_amt,
    sgst: inquiry?.total_sgst_amt,
    igst: inquiry?.total_igst_amt,
    soSubTotal: inquiry?.enquiry_sub_total,
    netPayable: inquiry?.enquiry_net_payable,
    vipDiscount: inquiry?.very_special_discount_amt,
    vipDiscountValue: inquiry?.very_special_discount_value,
    vipDiscountOn: inquiry?.very_special_discount_on,
    discountType: inquiry?.very_special_discount_type || inquiry?.discount_type,
    showPayment: false
  };

  // 7. Prepare Footer Data
  const footerData = {
    termsText: null,
    thankYouMessage: translationKeys.goodbye,
    signatureLabel: "Authorized Signatory",
    salesPersonName: salesPersonName,
    salesPersonPhone: salesPersonPhone,
  };

  // 8. Cancelled Enquiry Section
  let cancelledHTML = '';
  if (inquiry?.in_status_id === 2) {
    cancelledHTML = `
      <div class="cancelled-section" style="margin-bottom: 20px; border: 1px solid red; padding: 15px; background-color: #fff5f5; border-radius: 4px;">
        <h4 style="color: red; margin: 0 0 10px 0; font-size: 16px;">${translationKeys.enquiry_cancelled || 'Enquiry Cancelled'}</h4>
        <p style="color: #c00; margin: 0; font-size: 14px;">
          <strong>${translationKeys.cancel_reason || 'Reason'}:</strong> ${inquiry?.cancel_reason || "N/A"}
        </p>
      </div>
      <hr class="divider" style="margin: 20px 0; border: 0; border-top: 1px solid #eee;" />
    `;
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

        <hr class="divider" style="margin: 20px 0; border: 0; border-top: 1px solid #eee;" />

        <!-- Cancelled Section -->
        ${cancelledHTML}

        <!-- Company Details Section -->
        ${generateReceiptCompanyDetails({
    companyData: detailsCompanyData,
    headerData,
    translationKeys,
  })}

        <!-- Party Details Section -->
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
        <div class="bottom-section" style="display: flex; justify-content: space-between; margin-top: 20px; gap: 20px;">
          <div style="flex: 1;">
            ${generateReceiptBankQR({
    bankData: bankDetails,
    qrData: undefined,
    headerData,
    translationKeys,
  })}
          </div>
          <div style="flex: 1;">
            ${generateReceiptTotals({
    totalsData,
    headerData,
    translationKeys,
  })}
          </div>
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
