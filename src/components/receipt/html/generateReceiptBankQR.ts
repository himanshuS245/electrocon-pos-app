interface ReceiptBankQRProps {
  bankData: any;
  qrData?: any;
  headerData: {
    moduleType?: string;
    templateType?: 'standard' | 'tally' | 'proforma';
  };
  translationKeys?: any;
}

/**
 * HTML String Generator for Bank Details and QR Code
 * Matches ReceiptBankQR.tsx logic and fields
 */
export const generateReceiptBankQR = ({
  bankData,
  qrData,
  headerData,
  translationKeys = {},
}: ReceiptBankQRProps): string => {
  const { moduleType, templateType = 'standard' } = headerData;
  const isStandard = templateType === 'standard';

  // Only show for SO, GRN, INQ
  if (moduleType !== 'SO' && moduleType !== 'GRN' && moduleType !== 'INQ') {
    return '';
  }

  if (!bankData && !qrData) return '';

  // Extract QR image source safely from any structure
  const getQrImageSource = (): string | null => {
    if (!qrData) return null;
    if (typeof qrData === 'string') return qrData;
    if (qrData.imageSource) return qrData.imageSource;
    if (qrData.qr) return qrData.qr;
    if (qrData.data?.qr) return qrData.data.qr;
    if (qrData.data?.data?.qr) return qrData.data.data.qr;
    return null;
  };

  const qrImageSrc = getQrImageSource();

  const renderQrSection = () => {
    if (!qrData || moduleType !== 'SO') return '';

    const isLoading = typeof qrData === 'object' && qrData?.loading;

    return `
      <div class="qr-section" style="margin-top: 6px;">
        <h4 class="qr-section-h4" style="margin: 0 0 3px 0; font-size: 12px; font-weight: 600; color: #333;">
          ${translationKeys.pay_using_upi || 'Pay using UPI'}:
        </h4>
        <div class="qr-container">
          ${isLoading ? `
            <div style="font-size: 11px; color: #666; padding: 4px;">${translationKeys.loading_qr || 'Loading QR...'}</div>
          ` : qrImageSrc ? `
            <img 
              src="${qrImageSrc}" 
              style="width: 100px; height: 100px; border: 1px solid #ddd; border-radius: 6px; display: block; object-fit: contain; background: white;" 
              alt="UPI QR Code"
            />
          ` : `
            <div style="width: 100px; height: 100px; border: 1px dashed #ccc; border-radius: 6px; display: flex; align-items: center; justify-content: center; background-color: #f8f9fa; color: #888; font-size: 11px; font-weight: 600;">
              UPI QR
            </div>
          `}
        </div>
      </div>
    `;
  };

  const renderBankDetails = (compact: boolean = false) => {
    if (!bankData) return '';

    if (compact) {
      return `
        <div style="font-size: 12px; margin-top: 8px; border-radius: 4px; display: flex; flex-direction: column; gap: 2px; width: fit-content; white-space: nowrap; padding: 6px 10px; background-color: #f9fafb; border: 1px solid #eee;">
          <div style="font-weight: bold; margin-bottom: 2px;">${translationKeys.bank_details_title || 'Bank Details'}:</div>
          <div><span class="bold">${translationKeys.bank_name_label || 'Bank Name'}:</span> ${bankData.bank_name || ''}</div>
          <div><span class="bold">${translationKeys.acc_no_label || 'A/C'}:</span> ${bankData.account_number || ''}</div>
          <div><span class="bold">${translationKeys.ifsc_label || 'IFSC'}:</span> ${bankData.ifsc_code || ''}</div>
          <div><span class="bold">${translationKeys.branch_label || 'Branch'}:</span> ${bankData.branch_name || ''}</div>
          ${bankData.upi_id ? `<div><span class="bold">${translationKeys.upi_label || 'UPI'}:</span> ${bankData.upi_id}</div>` : ''}
          ${bankData.swift_code ? `<div><span class="bold">${translationKeys.swift_code_label || 'SWIFT Code'}:</span> ${bankData.swift_code}</div>` : ''}
          ${renderQrSection()}
        </div>
      `;
    }

    return `
      <div class="panel" style="flex: 0; min-width: 220px; padding: 6px 10px;">
        <h4 class="bank-details-h4" style="margin: 0 0 4px 0; font-size: 12px; font-weight: 600;">${translationKeys.bank_details_title || 'Bank Details'}:</h4>
        <p class="bank-details-p" style="margin: 1px 0; font-size: 11px;"><span class="bold">${translationKeys.bank_label || 'Bank'}:</span> ${bankData.bank_name || ''}</p>
        <p class="bank-details-p" style="margin: 1px 0; font-size: 11px;"><span class="bold">${translationKeys.acc_holder_label || 'Account Holder'}:</span> ${bankData.account_holder_name || ''}</p>
        <p class="bank-details-p" style="margin: 1px 0; font-size: 11px;"><span class="bold">${translationKeys.acc_no_label || 'Account #'}:</span> ${bankData.account_number || ''}</p>
        <p class="bank-details-p" style="margin: 1px 0; font-size: 11px;"><span class="bold">${translationKeys.ifsc_label || 'IFSC'}:</span> ${bankData.ifsc_code || ''}</p>
        <p class="bank-details-p" style="margin: 1px 0; font-size: 11px;"><span class="bold">${translationKeys.branch_label || 'Branch'}:</span> ${bankData.branch_name || ''}</p>
        ${bankData.upi_id ? `<p class="bank-details-p" style="margin: 1px 0; font-size: 11px;"><span class="bold">${translationKeys.upi_id_label || 'UPI ID'}:</span> ${bankData.upi_id}</p>` : ''}
        ${bankData.swift_code ? `<p class="bank-details-p" style="margin: 1px 0; font-size: 11px;"><span class="bold">${translationKeys.swift_code_label || 'SWIFT Code'}:</span> ${bankData.swift_code}</p>` : ''}
      </div>
      ${renderQrSection()}
    `;
  };

  // Standard Template
  if (isStandard) {
    return `
      <div class="left-section" style="gap: 4px;">
        ${renderBankDetails(false)}
      </div>
    `;
  }

  // Tally and Proforma Templates
  return renderBankDetails(true);
};
