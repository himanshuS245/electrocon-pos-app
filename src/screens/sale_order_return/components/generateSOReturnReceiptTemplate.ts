import { generateReceiptHeader } from '@/src/components/receipt/html/generateReceiptHeader';
import { generateReceiptCompanyDetails } from '@/src/components/receipt/html/generateReceiptCompanyDetails';
import { generateReceiptPartyDetails } from '@/src/components/receipt/html/generateReceiptPartyDetails';
import { generateReceiptItemsTable } from '@/src/components/receipt/html/generateReceiptItemsTable';
import { generateReceiptTotals } from '@/src/components/receipt/html/generateReceiptTotals';
import { generateReceiptFooter } from '@/src/components/receipt/html/generateReceiptFooter';
import { generateImagesSectionPDF } from '@/src/components/receipt/html/generateImagesSectionPDF';

interface GenerateSOReturnReceiptTemplateProps {
  data: any;
  translationKeys: any;
  templateType?: 'standard' | 'tally' | 'proforma';
  includeImage?: boolean;
  groupedImages?: any[]; // Base64 encoded images
}

/**
 * HTML String Generator for Sales Order Return Receipt Template
 * Orchestrates all modular components to create a full document
 * Matches SOReturnReceiptTemplate.jsx logic and field mappings for mobile parity
 */
export const generateSOReturnReceiptTemplate = ({
  data,
  translationKeys,
  templateType = 'standard',
  includeImage = false,
  groupedImages = [],
}: GenerateSOReturnReceiptTemplateProps): string => {
  if (!data) return '';

  const so_return_data = data;
  const so_return_items = data?.so_return_items || [];

  const logo_url = so_return_data?.logo_url || so_return_data?.company_logo_url;

  // 1. Prepare Header Data
  const headerData = {
    moduleType: 'SR',
    name: so_return_data.company_name,
    storeName: so_return_data.store_name,
    receiptTitle: translationKeys.so_return_receipt || 'Sales Order Return',
    receiptNumberLabel: translationKeys.so_return_number || 'SO Return #',
    receiptNumber: so_return_data.so_return_number,
    remarksText: translationKeys.remarks || 'Remarks',
    remarks: so_return_data.remarks,
    templateType: templateType,
    logo_url,
  };

  // 2. Prepare Company Data for Header (Company Info)
  const headerCompanyData = {
    name: so_return_data.company_name,
    line1: so_return_data.company_address,
    line2: '',
    city: so_return_data.company_city,
    state: so_return_data.company_state,
    zipcode: so_return_data.company_zipcode,
    phone: so_return_data.company_phone,
    gstin: so_return_data.company_gstin,
    email: so_return_data.company_email,
    documentDate: so_return_data.so_date,
    printDate: new Date().toISOString(),
  };

  const salesPersonName = so_return_data.created_by_name || so_return_data.created_name || '';
  const salesPersonPhone = so_return_data.created_by_phone || so_return_data.sales_person_phone || so_return_data.created_phone || so_return_data.phone_no || '';

  // 3. Prepare Company Data for Details Section (Store Info)
  const detailsCompanyData = {
    name: so_return_data.store_name,
    line1: so_return_data.store_line1,
    line2: '',
    city: so_return_data.store_city,
    state: so_return_data.store_state,
    zipcode: so_return_data.store_zipcode,
    phone: so_return_data.store_phone,
    gstin: so_return_data.store_gstin,
    email: so_return_data.store_email,
    documentDate: so_return_data.so_return_date,
    printDate: new Date().toISOString(),
    managedBy: salesPersonName,
    managedByPhone: salesPersonPhone,
  };

  // 4. Prepare Party Data (Customer Bill To / Ship To)
  const partyData = {
    billToName: so_return_data.customer_name,
    billToLine1: so_return_data.billing_street,
    billToLine2: so_return_data.billing_street2 || '',
    billToCity: so_return_data.billing_city,
    billToState: so_return_data.billing_state,
    billToZipcode: so_return_data.billing_pincode,
    billToPhone: so_return_data.customer_phone,
    billToGstin: so_return_data.customer_gstin,

    shipToName: so_return_data.customer_name,
    shipToLine1: so_return_data.shipping_street,
    shipToLine2: so_return_data.shipping_street2 || '',
    shipToCity: so_return_data.shipping_city,
    shipToState: so_return_data.shipping_state,
    shipToZipcode: so_return_data.shipping_pincode,
    shipToPhone: so_return_data.customer_phone,
    shipToGstin: so_return_data.store_gstin, // Replicating Web parity: maps to store_gstin
  };

  // 5. Prepare Items Data
  const itemsData = {
    items: so_return_items,
    showTax: true,
    showDiscount: true,
    showPOReference: false,
    showSOReference: false,
    showDCReference: true,
  };

  // 6. Prepare Totals Data
  const totalsData = {
    subTotal: so_return_data.sub_total,
    discount: so_return_data.discount_amt,
    taxable: so_return_data.total_taxable_amt,
    cgst: so_return_data.total_cgst_amt,
    sgst: so_return_data.total_sgst_amt,
    igst: so_return_data.total_igst_amt,
    soSubTotal:
      Number(so_return_data.total_taxable_amt || 0) +
      Number(so_return_data.total_cgst_amt || 0) +
      Number(so_return_data.total_sgst_amt || 0) +
      Number(so_return_data.total_igst_amt || 0),
    vipDiscount: Number(so_return_data.very_special_discount_amt ?? 0),
    vipDiscountOn: so_return_data.very_special_discount_on,
    totalCharge: Number(so_return_data.total_charge ?? 0),
    roundOff: Number(so_return_data.round_off ?? 0),
    netPayable: so_return_data.total_amount,
    paymentMode: so_return_data.payment_mode,
    showPayment: !!so_return_data.payment_mode,
  };

  // 7. Prepare Footer Data
  const footerData = {
    termsText: so_return_data.terms_text,
    thankYouMessage: translationKeys.goodbye || 'Thank you! Visit again!',
    signatureLabel: translationKeys.customers_signature || "Customer's Signature",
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
    companyData: headerCompanyData,
    translationKeys,
  })}

        <hr class="divider" style="margin: 20px 0;" />

        <!-- Company Details Section -->
        ${generateReceiptCompanyDetails({
    companyData: detailsCompanyData,
    headerData,
    translationKeys,
  })}

        <!-- Party Details Section (Customer Details as Bill To / Ship To) -->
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
