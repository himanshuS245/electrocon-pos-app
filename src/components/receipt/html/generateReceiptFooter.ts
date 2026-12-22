interface ReceiptFooterProps {
  footerData: {
    termsText?: string | null;
    thankYouMessage?: string;
    signatureLabel?: string;
    salesPersonName?: string;
    salesPersonPhone?: string;
  };
  headerData: {
    moduleType?: string;
    templateType?: 'standard' | 'tally' | 'proforma';
  };
  translationKeys?: any;
}

/**
 * HTML String Generator for Receipt Footer
 * Matches ReceiptFooter.jsx logic and fields
 */
export const generateReceiptFooter = ({
  footerData,
  headerData,
  translationKeys = {},
}: ReceiptFooterProps): string => {
  if (!footerData) return '';

  const { moduleType, templateType = 'standard' } = headerData;
  const { termsText, thankYouMessage, signatureLabel, salesPersonName, salesPersonPhone } = footerData;

  const isStandard = templateType === 'standard';
  const isTally = templateType === 'tally';
  const isProforma = templateType === 'proforma';

  // Helper to strip HTML tags
  const stripHtml = (html: string) => {
    if (!html) return '';
    return html.replace(/<[^>]*>?/gm, '').replace(/&nbsp;/g, ' ');
  };

  // Determine signature label
  let finalSignatureLabel = signatureLabel;
  if (!finalSignatureLabel) {
    switch (moduleType) {
      case 'PO':
      case 'GRN':
      case 'PR':
      case 'SR':
        finalSignatureLabel = translationKeys.receivers_signature || "Receiver's Signature";
        break;
      case 'SO':
      case 'DC':
        finalSignatureLabel = translationKeys.customers_signature || "Customer's Signature";
        break;
      case 'INQ':
        finalSignatureLabel = translationKeys.authorized_signatory || "Authorized Signatory";
        break;
      default:
        finalSignatureLabel = translationKeys.signature_label || "Signature";
    }
  }

  // Standard Template
  if (isStandard) {
    return `
      <div class="section">
        <div class="notes-section">
          ${termsText ? `
            <div style="margin-bottom: 6px;">
              <h4 class="notes-h4" style="margin: 4px 0 2px 0; font-size: 12px;">${translationKeys.terms_conditions || 'Terms and Conditions'}:</h4>
              <div class="panel" style="background-color: #fafafa; margin-top: 3px; border: 1px solid #eee; padding: 6px 10px; border-radius: 4px;">
                <p class="notes-p" style="margin: 0; font-size: 11px;">${stripHtml(termsText)}</p>
              </div>
            </div>
          ` : ''}
          <p class="notes-p" style="text-align: center; margin-top: 6px; margin-bottom: 4px; font-weight: bold; font-size: 12px;">
            ${thankYouMessage || translationKeys.goodbye || 'Thank you! Visit again!'}
          </p>
        </div>

        <div class="signature-section-custom" style="display: flex; justify-content: space-between; align-items: flex-end; margin-top: 8px; padding-top: 6px; width: 100%;">
          <div style="text-align: left; flex: 1;">
            ${(salesPersonName || salesPersonPhone) ? `
              <div style="font-size: 11.5px; color: #334155;">
                <strong>Sales Person:</strong> ${salesPersonName || ''} ${salesPersonPhone ? `(${salesPersonPhone})` : ''}
              </div>
            ` : ''}
          </div>
          <div style="text-align: center; min-width: 180px;">
            <div style="border-top: 1px solid #333; padding-top: 4px; margin-top: 16px; font-size: 12px; font-weight: bold; color: #333;">
              ${finalSignatureLabel}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // Tally Template
  if (isTally) {
    return `
      <div class="section">
        ${termsText ? `
          <div style="margin-top: 12px; padding: 8px; border: 1px solid #000; background-color: #f9f9f9;">
            <span class="bold">${translationKeys.terms_conditions || 'Terms & Conditions:'}</span>
            <p class="notes-p" style="color: #000; margin-top: 4px;">${stripHtml(termsText)}</p>
          </div>
        ` : ''}

        <div style="margin-top: 20px; display: flex; justify-content: space-between; align-items: flex-end;">
          <div style="text-align: left;">
            ${(salesPersonName || salesPersonPhone) ? `
              <div style="font-size: 12px; color: #000;">
                <strong>Sales Person:</strong> ${salesPersonName || ''} ${salesPersonPhone ? `(${salesPersonPhone})` : ''}
              </div>
            ` : ''}
          </div>
          <div style="border-top: 1px solid #000; padding-top: 4px; min-width: 200px; text-align: center; font-size: 14px;">
            <span class="bold">${finalSignatureLabel}</span>
          </div>
        </div>
      </div>
    `;
  }

  // Proforma Template
  if (isProforma) {
    return `
      <div class="section">
        ${termsText ? `
          <div class="panel" style="margin-bottom: 24px; background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 12px; border-radius: 8px;">
            <span class="bold" style="margin-bottom: 8px; display: block; font-size: 14px;">
              ${translationKeys.terms_conditions || 'Terms & Conditions:'}
            </span>
            <p style="font-size: 12px; color: #475569; margin: 0;">
              ${stripHtml(termsText)}
            </p>
          </div>
        ` : ''}

        <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
          <div style="text-align: left; min-width: 180px;">
            ${(salesPersonName || salesPersonPhone) ? `
              <div style="font-size: 12px; color: #334155; margin-bottom: 20px;">
                <strong>Sales Person:</strong> ${salesPersonName || ''} ${salesPersonPhone ? `(${salesPersonPhone})` : ''}
              </div>
            ` : ''}
          </div>
          <div style="display: flex; gap: 40px;">
            <div style="text-align: center; min-width: 180px;">
              <div style="border-top: 1px solid #334155; padding-top: 8px; margin-top: 50px; width: 100%;">
                <span class="bold" style="font-size: 12px;">${translationKeys.customer_acceptance || 'Customer Acceptance'}</span>
              </div>
              <p style="font-size: 11px; color: #64748b; margin-top: 4px;">
                ${translationKeys.signature_date || 'Signature & Date'}
              </p>
            </div>
            <div style="text-align: center; min-width: 180px;">
              <div style="border-top: 1px solid #334155; padding-top: 8px; margin-top: 50px; width: 100%;">
                <span class="bold" style="font-size: 12px;">${finalSignatureLabel}</span>
              </div>
              <p style="font-size: 11px; color: #64748b; margin-top: 4px;">
                ${translationKeys.for_company || 'For Company'}
              </p>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  return '';
};
