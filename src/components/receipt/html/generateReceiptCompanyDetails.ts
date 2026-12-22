import { Utils } from '@/src/services';

interface ReceiptCompanyDetailsProps {
  companyData: any;
  headerData: {
    moduleType?: string;
    templateType?: 'standard' | 'tally' | 'proforma';
    due_date?: string;
  };
  translationKeys?: any;
}

/**
 * HTML String Generator for Company Details (Standard Template)
 * Matches ReceiptCompanyDetails.tsx logic and fields
 */
export const generateReceiptCompanyDetails = ({
  companyData,
  headerData,
  translationKeys = {},
}: ReceiptCompanyDetailsProps): string => {
  const { moduleType, templateType, due_date } = headerData;
  const isStandard = templateType === 'standard';

  if (!companyData || !isStandard) return '';

  const {
    name,
    line1,
    city,
    state,
    zipcode,
    phone,
    gstin,
    email,
    documentDate,
    printDate,
    managedBy,
    remarksText,
    billNo,
    remarks
  } = companyData;

  // Determine labels based on module type
  let dateLabel = 'Date';
  let dueDateLabel = 'Due Date';

  switch (moduleType) {
    case 'PO':
      dateLabel = translationKeys.po_date || 'PO Date';
      break;
    case 'PR':
      dateLabel = translationKeys.po_return_date || 'Date';
      break;
    case 'SO':
      dateLabel = translationKeys.so_receipt_date || 'SO Date';
      dueDateLabel = translationKeys.due_date || 'Due Date';
      break;
    case 'SR':
      dateLabel = translationKeys.so_return_date || 'SO Return Date';
      break;
    case 'GRN':
      dateLabel = translationKeys.grn_date || 'GRN Date';
      break;
    case 'DC':
      dateLabel = translationKeys.dc_date || 'DC Date';
      break;
    case 'INQ':
      dateLabel = translationKeys.enquiry_date || 'Inquiry Date';
      break;
    default:
      dateLabel = 'Date';
  }

  const formattedAddress = Utils.formatAddress(line1, companyData?.line2, city, state, zipcode);

  return `
    <div class="company-details">
      <div class="company-info">
        <h3 class="company-info-h3">${name || ''}</h3>
        <p class="company-info-p">${formattedAddress}</p>
        <p class="company-info-p">
          <span class="bold">${translationKeys.phone || 'Phone'}: </span>
          ${phone || "N/A"}
        </p>
        <p class="company-info-p">
          <span class="bold">${translationKeys.gstin || 'GSTIN'}: </span>
          ${gstin || "N/A"}
        </p>
        ${email ? `
          <p class="company-info-p">
            <span class="bold">${translationKeys.email || 'Email'}: </span>
            ${email}
          </p>
        ` : ''}
        ${(managedBy && moduleType !== 'PO' && moduleType !== 'GRN' && moduleType !== 'PR') ? `
          <p class="company-info-p">
            <span class="bold">${(moduleType === 'SO' || moduleType === 'DirectSO') ? (translationKeys.sales_person || 'Sales Person') : (translationKeys.managed_by || 'Managed By')}: </span>
            ${managedBy}${companyData?.managedByPhone ? ` (${companyData.managedByPhone})` : ''}
          </p>
        ` : ''}
      </div>

      <div class="invoice-meta">
        <div class="meta-item">
          <span class="meta-label">${dateLabel}:</span>
          <span class="meta-value">${Utils.DateFormate(documentDate, "DD/MM/YYYY")}</span>
        </div>
        ${due_date ? `
          <div class="meta-item">
            <span class="meta-label">${dueDateLabel}:</span>
            <span class="meta-value">${Utils.DateFormate(due_date, "DD/MM/YYYY hh:mm A")}</span>
          </div>
        ` : ''}
        <div class="meta-item">
          <span class="meta-label">${translationKeys.print || 'Print On'}:</span>
          <span class="meta-value">${Utils.DateFormate(printDate, "DD/MM/YYYY hh:mm A")}</span>
        </div>
        ${((billNo || remarks) && moduleType === 'GRN') ? `
          <div class="invoice-meta" style="margin-top: 16px; border-top: none; padding-top: 0;">
            <div class="meta-item">
              <span class="meta-label">${translationKeys.bill_no || 'Vendor Bill No'}:</span>
              <span class="meta-value">${billNo || 'N/A'}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">${remarksText || 'Remarks'}:</span>
              <span class="meta-value">${remarks || 'N/A'}</span>
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;
};
