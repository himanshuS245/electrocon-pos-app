import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { generateBarcodeSvg } from '../../../utils/barcodeUtils';

export interface CartTokenPrintData {
  cart_token_code: string;
  cart_token_name: string;
}

const PDF_STYLES = `
  * { box-sizing: border-box; margin: 0; padding: 0; }

  @page {
    size: A4;
    margin: 24mm 16mm;
  }

  body {
    font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
    background: #ffffff;
    color: #000000;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .token-page {
    width: 100%;
    max-width: 560px;
    margin: 0 auto;
    padding: 0 0 32px;
  }

  /* ── Header ── */
  .page-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1.5px solid #000000;
    padding-bottom: 10px;
    margin-bottom: 22px;
  }

  .page-header__title {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: #555555;
  }

  .page-header__badge {
    font-size: 10px;
    background: #f2f2f2;
    border: 1px solid #cccccc;
    padding: 2px 9px;
    border-radius: 4px;
    color: #444444;
  }

  /* ── Barcode ── */
  .barcode-section {
    border: 1px solid #e0e0e0;
    border-radius: 6px;
    background: #fafafa;
    padding: 18px 16px 14px;
    text-align: center;
    margin-bottom: 16px;
  }

  .barcode-section svg {
    max-width: 100%;
    height: auto;
    display: block;
    margin: 0 auto;
  }

  .barcode-section__code {
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.14em;
    color: #000000;
    margin-top: 8px;
  }

  /* ── Info grid ── */
  .info-grid {
    display: table;
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 20px;
  }

  .info-grid__row {
    display: table-row;
  }

  .info-cell {
    display: table-cell;
    width: 50%;
    border: 1px solid #e0e0e0;
    border-radius: 0;
    padding: 10px 14px;
    vertical-align: top;
  }

  .info-cell:first-child {
    border-right: none;
  }

  .info-cell__label {
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #999999;
    margin-bottom: 4px;
  }

  .info-cell__value {
    font-size: 13px;
    font-weight: 600;
    color: #000000;
    word-break: break-all;
  }

  /* ── Footer ── */
  .page-footer {
    border-top: 1px solid #e8e8e8;
    padding-top: 10px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .page-footer__text {
    font-size: 9px;
    color: #bbbbbb;
    letter-spacing: 0.03em;
  }

  /* ── Mobile fallback (screen only) ── */
  @media screen and (max-width: 480px) {
    .info-grid, .info-grid__row, .info-cell {
      display: block;
      width: 100%;
    }
    .info-cell:first-child { border-right: 1px solid #e0e0e0; border-bottom: none; }
  }

  @media print {
    .info-grid { display: table !important; }
    .info-grid__row { display: table-row !important; }
    .info-cell { display: table-cell !important; width: 50% !important; }
  }
`;

const formatDate = (): string => {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const generateCartTokenHtml = async (
  tokens: CartTokenPrintData[]
): Promise<string> => {
  const total = tokens.length;
  const printedOn = formatDate();

  const pages = tokens
    .map((token, index) => {
      let barcodeSvg = '';
      try {
        barcodeSvg = generateBarcodeSvg(token.cart_token_code, {
          format: 'CODE128',
          width: 2,
          height: 56,
          displayValue: false,
          background: '#fafafa',
          lineColor: '#000000',
          margin: 6,
        });
      } catch (err) {
      }

      return `
        <div class="token-page">
          <div class="page-header">
            <span class="page-header__title">Cart Token</span>
            <span class="page-header__badge">Token ${index + 1} of ${total}</span>
          </div>

          <div class="barcode-section">
            ${barcodeSvg || ''}
            <div class="barcode-section__code">${token.cart_token_code}</div>
          </div>

          <div class="info-grid">
            <div class="info-grid__row">
              <div class="info-cell">
                <div class="info-cell__label">Token code</div>
                <div class="info-cell__value">${token.cart_token_code}</div>
              </div>
              <div class="info-cell">
                <div class="info-cell__label">Token name</div>
                <div class="info-cell__value">${token.cart_token_name}</div>
              </div>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no"
    />
    <style>${PDF_STYLES}</style>
  </head>
  <body>${pages}</body>
</html>`;
};

export const printCartTokens = async (
  tokens: CartTokenPrintData[]
): Promise<void> => {
  const html = await generateCartTokenHtml(tokens);
  await Print.printAsync({ html });
};

export const shareCartTokensPdf = async (
  tokens: CartTokenPrintData[]
): Promise<void> => {
  const html = await generateCartTokenHtml(tokens);
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, {
    UTI: '.pdf',
    mimeType: 'application/pdf',
  });
};