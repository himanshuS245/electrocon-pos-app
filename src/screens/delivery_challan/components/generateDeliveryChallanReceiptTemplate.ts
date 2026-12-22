import { generateReceiptHeader } from '@/src/components/receipt/html/generateReceiptHeader';
import { generateReceiptCompanyDetails } from '@/src/components/receipt/html/generateReceiptCompanyDetails';
import { generateReceiptPartyDetails } from '@/src/components/receipt/html/generateReceiptPartyDetails';
import { generateReceiptItemsTable } from '@/src/components/receipt/html/generateReceiptItemsTable';
import { generateReceiptTotals } from '@/src/components/receipt/html/generateReceiptTotals';
import { generateReceiptFooter } from '@/src/components/receipt/html/generateReceiptFooter';
import { generateImagesSectionPDF } from '@/src/components/receipt/html/generateImagesSectionPDF';

interface GenerateDeliveryChallanReceiptTemplateProps {
  data: any;
  translationKeys: any;
  templateType?: 'standard' | 'tally' | 'proforma';
  includeImage?: boolean;
  groupedImages?: any[]; // Base64 encoded images
}

/**
 * HTML String Generator for Delivery Challan Receipt Template
 * Orchestrates all modular components to create a full document
 * Matches DeliveryReceiptTemplate.jsx logic and field mappings
 */
export const generateDeliveryChallanReceiptTemplate = ({
  data,
  translationKeys,
  templateType = 'standard',
  includeImage = false,
  groupedImages = [],
}: GenerateDeliveryChallanReceiptTemplateProps): string => {
  if (!data) return '';

  const dc = data;
  const dcItems = data?.items || [];
  const summary = dcItems.reduce((acc: any, r: any) => {
    acc.sub_total += Number(r.sub_total || 0);
    acc.discount_amt += Number(r.discount_amt || 0);
    acc.vip_discount_amt += Number(r.vip_discount_amt || 0);
    acc.taxable += Number(r.taxable_amt || 0);
    acc.cgst_amt += Number(r.cgst_amt || 0);
    acc.sgst_amt += Number(r.sgst_amt || 0);
    acc.igst_amt += Number(r.igst_amt || 0);
    acc.total += Number(r.total_price || 0);
    return acc;
  }, { sub_total: 0, discount_amt: 0, vip_discount_amt: 0, taxable: 0, cgst_amt: 0, sgst_amt: 0, igst_amt: 0, total: 0 });

  const logo_url = dc?.logo_url || dc?.company_logo_url;

  // 1. Prepare Header Data
  const headerData = {
    moduleType: 'DC',
    name: dc?.store_name,
    storeName: dc?.company_name,
    receiptTitle: translationKeys.dc_receipt || 'Delivery Challan',
    receiptNumberLabel: translationKeys.dc_no || 'DC No',
    receiptNumber: dc?.dc_number,
    receiptDateLabel: translationKeys.date || 'Date',
    receiptDate: dc?.so_date, // Web uses so_date for documentDate
    templateType: templateType,
    logo_url,
  };

  // 2. Prepare Company Data for Header (Company Info)
  const headerCompanyData = {
    name: dc?.company_name,
    line1: dc?.company_address, // Matches Web DeliveryReceiptTemplate line 137
    line2: '',
    city: dc?.company_city,
    state: dc?.company_state,
    zipcode: dc?.company_zipcode,
    phone: dc?.company_phone,
    gstin: dc?.company_gstin,
    email: dc?.company_email,
    documentDate: dc?.so_date,
    printDate: new Date().toISOString(),
  };

  const salesPersonName = dc?.created_by_name || dc?.created_name || '';
  const salesPersonPhone = dc?.created_by_phone || dc?.sales_person_phone || dc?.created_phone || dc?.phone_no || '';

  // 3. Prepare Company Data for Details Section (Store Info)
  const detailsCompanyData = {
    name: dc?.store_name,
    line1: dc?.store_line1,
    line2: '',
    city: dc?.store_city,
    state: dc?.store_state,
    zipcode: dc?.store_zipcode,
    phone: dc?.store_phone,
    gstin: dc?.store_gstin,
    email: dc?.store_email,
    documentDate: dc?.so_date,
    printDate: new Date().toISOString(),
    managedBy: salesPersonName,
    managedByPhone: salesPersonPhone,
  };

  // 4. Prepare Party Data (Customer Bill To / Ship To)
  const partyData = {
    billToName: dc?.customer_name,
    billToLine1: dc?.billing_street,
    billToLine2: '',
    billToCity: dc?.billing_city,
    billToState: dc?.billing_state,
    billToZipcode: dc?.billing_pincode,
    billToPhone: dc?.customer_phone || dc?.phone_no,
    billToGstin: dc?.customer_gstin,

    shipToName: dc?.customer_name,
    shipToLine1: dc?.shipping_street,
    shipToLine2: '',
    shipToCity: dc?.shipping_city,
    shipToState: dc?.shipping_state,
    shipToZipcode: dc?.shipping_pincode,
    shipToPhone: dc?.customer_phone || dc?.phone_no,
    shipToGstin: dc?.store_gstin, // Replicating Web bug/behavior: maps to store_gstin
  };

  // 5. Prepare Items Data
  const itemsData = {
    items: dcItems,
    showTax: true,
    showDiscount: true,
    showPOReference: false,
    showSOReference: true,
  };

  // 6. Prepare Totals Data
  const totalsData = {
    subTotal: Number(dc?.dc_total_price ?? summary.sub_total),
    discount: Number(dc?.discount_amt ?? summary.discount_amt),
    taxable: Number(dc?.total_taxable_amt ?? summary.taxable),
    cgst: Number(dc?.total_cgst_amt ?? summary.cgst_amt),
    sgst: Number(dc?.total_sgst_amt ?? summary.sgst_amt),
    igst: Number(dc?.total_igst_amt ?? summary.igst_amt),
    soSubTotal: Number(dc?.dc_sub_total ?? summary.total),
    vipDiscount: Number(dc?.very_special_discount_amt ?? summary.vip_discount_amt ?? 0),
    vipDiscountValue: dc?.very_special_discount_value,
    vipDiscountOn: dc?.very_special_discount_on || dc?.so_very_special_discount_on,
    discountType: dc?.very_special_discount_type,
    totalCharge: Number(dc?.total_charge ?? 0),
    roundOff: Number(dc?.round_off ?? 0),
    netPayable: Number(dc?.dc_net_payable ?? summary.total),
    showPayment: false,
  };

  // 7. Prepare Delivery Details HTML
  const deliveryBy = dc?.delivery_by;
  const vehicleNo = dc?.vehicle_no;
  const deliveryDetailsHTML = (deliveryBy || vehicleNo) ? `
    <div class="delivery-details" style="margin-top: 16px;">
      <h4 style="margin-bottom: 8px; font-size: 16px; color: #333;">${translationKeys.delivery_details || 'Delivery Details'}:</h4>
      ${deliveryBy ? `<p style="margin: 4px 0; font-size: 14px; color: #666;"><span class="bold">${translationKeys.delivered_by || 'Delivered By'}:</span> ${deliveryBy}</p>` : ''}
      ${vehicleNo ? `<p style="margin: 4px 0; font-size: 14px; color: #666;"><span class="bold">${translationKeys.vehicle_no || 'Vehicle No'}:</span> ${vehicleNo}</p>` : ''}
    </div>
  ` : '';

  // 8. Prepare Footer Data
  const footerData = {
    termsText: null,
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
    companyData: headerCompanyData,
    translationKeys,
  })}

        <hr class="divider" style="margin: 20px 0;" />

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

        <!-- Bottom Section with Delivery Details and Totals -->
        <div class="bottom-section" style="margin-top: 20px; display: flex; justify-content: space-between; gap: 40px;">
          <div class="left-section" style="flex: 1;">
            ${deliveryDetailsHTML}
          </div>
          <div class="right-section" style="flex: 1; min-width: 250px;">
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
