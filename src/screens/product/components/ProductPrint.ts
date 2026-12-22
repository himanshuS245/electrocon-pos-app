import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { generateBarcodeSvg } from '../../../utils/barcodeUtils';
import { Utils } from '@/src/services';

export interface ProductPrintData {
  product_name: string;
  product_code: string;
  selling_code: string;
  mrp?: string | number;
  description?: string;
  details?: string;
  variant_code?: string;
  barcodeSvg?: string;
  specification?: { name: string; description: string }[];
}

const PDF_STYLES = `
  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  @page {
    size: A4;
    margin: 8mm;
  }

  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial;
    color: #1a1a1a;
  }

  .container {
    width: 100%;
  }

  .card {
    border-radius: 10px;
    padding: 14px;
    margin-bottom: 10px;
    border: 1px solid #e5e7eb;
    page-break-inside: avoid;
  }

  .barcode {
    text-align: center;
    margin-bottom: 10px;
  }

  .barcode img {
    max-width: 180px;
    margin: 0 auto;
    display: block;
  }

  .barcode-code {
    font-size: 11px;
    letter-spacing: 1px;
    font-weight: 600;
    margin-top: 4px;
  }

  .title {
    font-size: 14px;
    font-weight: 700;
    margin-bottom: 6px;
    text-align: center;
  }

  .row {
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    margin-bottom: 3px;
  }

  .label {
    font-weight: 600;
    color: #555;
  }

  .value {
    text-align: right;
    max-width: 60%;
    word-wrap: break-word;
  }

  .divider {
    border-top: 1px dashed #ddd;
    margin: 8px 0;
  }

  .specs {
    font-size: 11px;
    margin-top: 6px;
  }

  .spec-row {
    display: flex;
    justify-content: space-between;
    margin-bottom: 2px;
  }

  .price {
    font-size: 13px;
    font-weight: 700;
    text-align: right;
    margin-top: 6px;
  }

  .error {
    color: red;
    text-align: center;
    font-size: 11px;
  }
`;

export const generateProductHtml = (items: ProductPrintData[]): string => {
  const content = items.map((item) => {
    const specs = item.specification?.map(
      (attr) => `
      <div class="spec-row">
        <div class="label">${attr.name}</div>
        <div class="value">${attr.description}</div>
      </div>
    `
    ).join('') || '';

    return `
    <div class="card">

      <div class="barcode">
        ${item.selling_code
        ? `
              ${item.barcodeSvg || ''}
              <div class="barcode-code">${item.selling_code}</div>
            `
        : `<div class="error">Selling code not available</div>`
      }
      </div>

      <div class="title">${item.product_name || '-'}</div>

      <div class="row">
        <div class="label">Product Code</div>
        <div class="value">${item.product_code || '-'}</div>
      </div>

      <div class="row">
        <div class="label">Variant Code</div>
        <div class="value">${item.variant_code || '-'}</div>
      </div>

      <div class="row">
        <div class="label">Description</div>
        <div class="value">
          ${(item.description || '') + ' ' + (item.details || '')}
        </div>
      </div>

      <div class="divider"></div>

      <div class="specs">
        ${specs}
      </div>

      ${item.mrp && Number(item.mrp) > 0
        ? `<div class="price">MRP: ${Utils.RupeesDisplay(item.mrp)}</div>`
        : ''
      }

    </div>
  `;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>${PDF_STYLES}</style>
  </head>
  <body>
    <div class="receipt-container">
      ${content}
    </div>
  </body>
</html>`;
};

export const printProducts = async (items: ProductPrintData[]): Promise<void> => {
  const html = generateProductHtml(items);
  await Print.printAsync({ html });
};

export const shareProductsPdf = async (items: ProductPrintData[]): Promise<void> => {
  const html = generateProductHtml(items);
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, {
    UTI: '.pdf',
    mimeType: 'application/pdf',
  });
};
