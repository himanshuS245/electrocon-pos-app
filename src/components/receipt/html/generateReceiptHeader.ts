import { Utils } from '@/src/services';

interface ReceiptHeaderProps {
  headerData: {
    name?: string;
    moduleType?: string;
    storeName?: string;
    receiptTitle?: string;
    receiptNumberLabel?: string;
    receiptNumber?: string;
    templateType?: 'standard' | 'tally' | 'proforma';
    billNo?: string;
    remarks?: string;
    remarksText?: string;
    due_date?: string;
    logo_url?: string;
  };
  companyData?: any;
  translationKeys?: any;
}

export const generateReceiptHeader = ({
  headerData,
  companyData,
  translationKeys = {},
}: ReceiptHeaderProps): string => {
  const {
    moduleType,
    storeName,
    receiptTitle,
    receiptNumberLabel,
    receiptNumber,
    templateType,
    billNo,
    remarks,
    remarksText,
    due_date,
    name,
    logo_url,
  } = headerData;

  const isStandard = templateType === 'standard';
  const isTally = templateType === 'tally';
  const isProforma = templateType === 'proforma';

  const rawLogo = logo_url || companyData?.logo_url || companyData?.company_logo_url;
  const minioBucketPath = process.env.EXPO_PUBLIC_MINIO_BUCKET_PATH || '';
  const logoSrc = rawLogo
    ? (rawLogo.startsWith('http') || rawLogo.startsWith('data:')
        ? rawLogo
        : `${minioBucketPath}${rawLogo}`)
    : null;

  const formattedAddress = Utils.formatAddress(
    companyData?.line1,
    companyData?.line2,
    companyData?.city,
    companyData?.state,
    companyData?.zipcode
  );

  const formattedDate = companyData?.documentDate
    ? Utils.DateFormate(companyData.documentDate, 'DD/MM/YYYY')
    : 'N/A';

  const formattedDueDate = due_date
    ? Utils.DateFormate(due_date, 'DD/MM/YYYY')
    : 'N/A';

  const currentTime = new Date().toLocaleTimeString();

  // Standard Template
  if (isStandard) {
    return `
      <div class="invoice-header">
        <div class="company-logo">
          ${logoSrc ? `
            <img src="${logoSrc}" alt="Company Logo" style="width:45px;height:45px;object-fit:contain;margin-right:8px;" />
          ` : (moduleType === 'PO' || moduleType === 'GRN' || moduleType === 'PR') ? `
            <div class="logo-circle">
              <span style="font-size: 28px;">🏢</span>
            </div>
          ` : ''}
          <div class="company-info-header">
            <span class="company-name">${storeName || ''}</span>
            ${(companyData && moduleType !== 'PO' && moduleType !== 'GRN' && moduleType !== 'PR') ? `
              <div style="margin-top: 4px;">
                <p>${formattedAddress}</p>
                <p><span class="bold">${translationKeys.phone || 'Phone'}: </span>${companyData?.phone || 'N/A'}</p>
                ${companyData?.email ? `<p><span class="bold">${translationKeys.email || 'Email'}: </span>${companyData?.email || 'N/A'}</p>` : ''}
                <p><span class="bold">${translationKeys.gstin || 'GSTIN'}: </span>${companyData?.gstin || 'N/A'}</p>
              </div>
            ` : ''}
          </div>
        </div>
        <div class="invoice-title">
          <h2>${receiptTitle || ''}</h2>
          <div style="margin-top: 8px;">
            <p>${receiptNumberLabel || ''}: <span class="bold">${receiptNumber || ''}</span></p>
          </div>
        </div>
      </div>
    `;
  }

  // Tally Template
  if (isTally) {
    return `
      <div class="section">
        <div class="tally-store-name">
          ${logoSrc ? `<img src="${logoSrc}" alt="Company Logo" style="width:40px;height:40px;object-fit:contain;vertical-align:middle;margin-right:8px;" />` : ''}
          ${storeName || ''}
        </div>
        <div class="tally-main-table">
          <table width="100%">
            <tr>
              <td width="60%" valign="top">
                <div class="company-info-header">
                  ${companyData ? `
                    <h4>${name || ''}</h4>
                    <p><span class="bold">${translationKeys.address || 'Address'}: </span>${formattedAddress}</p>
                    <p><span class="bold">${translationKeys.phone || 'Phone'}: </span>${companyData?.phone || 'N/A'}</p>
                    ${(moduleType === 'SO' || moduleType === 'DC' || moduleType === 'INQ') ? `
                      <p><span class="bold">${translationKeys.email || 'Email'}: </span>${companyData?.email || 'N/A'}</p>
                    ` : ''}
                    <p><span class="bold">${translationKeys.gstin || 'GSTIN'}: </span>${companyData?.gstin || 'N/A'}</p>
                  ` : ''}
                </div>
              </td>
              <td width="40%" valign="top" class="text-right">
                <p><span class="bold">${receiptTitle || ''} ${translationKeys.no_suffix || 'No'}: </span>${receiptNumber || ''}</p>
                ${companyData ? `
                  <p><span class="bold">${translationKeys.date || 'Date'}: </span>${formattedDate}</p>
                  ${moduleType === 'SO' ? `<p><span class="bold">${translationKeys.due_date || 'Due Date'}: </span>${formattedDueDate}</p>` : ''}
                  <p><span class="bold">${translationKeys.time || 'Time'}: </span>${currentTime}</p>
                  ${moduleType === 'GRN' ? `
                    <p><span class="bold">${translationKeys.bill_no || 'Vendor Bill No'}: </span>${billNo || 'N/A'}</p>
                  ` : ''}
                  ${(moduleType === 'GRN' || moduleType === 'SR' || moduleType === 'PR') ? `
                    <p><span class="bold">${remarksText || 'Remarks'}: </span>${remarks || 'N/A'}</p>
                  ` : ''}
                ` : ''}
              </td>
            </tr>
          </table>
        </div>
      </div>
    `;
  }

  // Proforma Template
  if (isProforma) {
    return `
      <div class="section">
        <div class="proforma-store-name">
          ${logoSrc ? `<img src="${logoSrc}" alt="Company Logo" style="width:40px;height:40px;object-fit:contain;vertical-align:middle;margin-right:8px;" />` : ''}
          ${storeName || ''}
        </div>
        <div class="tally-main-table">
          <table width="100%">
            <tr>
              <td width="60%" valign="top">
                <div class="company-info-header">
                  ${companyData ? `
                    <h4>${name || ''}</h4>
                    <p>${formattedAddress}</p>
                    <p><span class="bold">${translationKeys.phone || 'Phone'}: </span>${companyData?.phone || 'N/A'}</p>
                    ${companyData?.email ? `<p><span class="bold">${translationKeys.email || 'Email'}: </span>${companyData?.email || 'N/A'}</p>` : ''}
                    <p><span class="bold">${translationKeys.gstin || 'GSTIN'}: </span>${companyData?.gstin || 'N/A'}</p>
                  ` : ''}
                </div>
              </td>
              <td width="40%" valign="top" class="text-right">
                <div class="proforma-badge">
                  <span class="badge-label">${receiptTitle || ''} ${translationKeys.no_suffix || 'No.'}</span>
                  <span class="badge-value">${receiptNumber || ''}</span>
                </div>
                ${companyData ? `
                  <div class="text-right">
                    <p><span class="bold">${translationKeys.date || 'Date'}: </span>${formattedDate}</p>
                    ${moduleType === 'SO' ? `<p><span class="bold">${translationKeys.due_date || 'Due Date'}: </span>${formattedDueDate}</p>` : ''}
                    <p><span class="bold">${translationKeys.currency_label || 'Currency'}: </span>INR (₹)</p>
                    ${moduleType === 'GRN' ? `
                      <p><span class="bold">${translationKeys.bill_no || 'Vendor Bill No'}: </span>${billNo || 'N/A'}</p>
                    ` : ''}
                    ${(moduleType === 'GRN' || moduleType === 'SR' || moduleType === 'PR') ? `
                      <p><span class="bold">${remarksText || 'Remarks'}: </span>${remarks || 'N/A'}</p>
                    ` : ''}
                  </div>
                ` : ''}
              </td>
            </tr>
          </table>
        </div>
      </div>
    `;
  }

  return '';
};
