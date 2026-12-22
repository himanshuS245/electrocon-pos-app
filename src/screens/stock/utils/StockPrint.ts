import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { generateBarcodeSvg } from '../../../utils/barcodeUtils';
import { Utils } from '../../../services';

export interface StockPrintData {
  store_stock_sku: string;
  product_variant_name: string;
  product: string;
  variant: string;
  vendor: string;
  purchase_price: number | string;
  master_quantity: number | string;
  store_name: string;
  store_quantity: number | string;
  uom_code: string;
  barcodeSvg: string;
}

const PDF_STYLES = `
  * { box-sizing: border-box; margin: 0; padding: 0; }

  @page {
    size: A4;
    margin: 10mm;
  }

  body {
    font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
    background: #ffffff;
    color: #000000;
  }

  .receipt-container {
    width: 100%;
  }

  .receipt-item {
    padding: 15px;
    border-bottom: 1px dashed #999;
    page-break-inside: avoid;
  }

  .barcode-section {
    text-align: center;
    margin-bottom: 10px;
  }

  .barcode-section svg {
    max-width: 250px;
    height: auto;
    display: block;
    margin: 0 auto 4px;
  }

  .sku-text {
    font-size: 12px;
    font-weight: bold;
    margin-top: 4px;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 11px;
  }

  td {
    padding: 4px;
    width: 50%;
    vertical-align: top;
  }

  strong {
    color: #555;
  }
`;

const formatDate = (): string => {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const generateStockBarcodeHtml = async (
  data: StockPrintData[]
): Promise<string> => {
  const printedOn = formatDate();

  const items = data
    .map((item) => {
      return `
        <div class="receipt-item">
          <div class="barcode-section">
            ${item.barcodeSvg || ''}
            <div class="sku-text">${item.store_stock_sku}</div>
          </div>

          <table>
            <tr>
              <td><strong>Product Code:</strong> ${item.product_variant_name || "-"}</td>
              <td><strong>Product:</strong> ${item.product || "-"}</td>
            </tr>
            <tr>
              <td><strong>Variant Code:</strong> ${item.variant || "-"}</td>
              <td><strong>Vendor:</strong> ${item.vendor || "-"}</td>
            </tr>
            <tr>
              <td><strong>Purchase Price:</strong> ${Utils.RupeesDisplay(item.purchase_price) || "-"}</td>
              <td><strong>Total Quantity:</strong> ${Utils.QUANTITY_DECIMAL(item.master_quantity) || "-"} ${item?.uom_code || ""}</td>
            </tr>
            <tr>
              <td><strong>Stores:</strong> ${item.store_name || "-"}</td>
              <td><strong>Store Quantity:</strong> ${Utils.QUANTITY_DECIMAL(item.store_quantity) || "-"} ${item?.uom_code || ""}</td>
            </tr>
          </table>
        </div>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>${PDF_STYLES}</style>
  </head>
  <body>
    <div class="receipt-container">${items}</div>
  </body>
</html>`;
};

export const printStockBarcodes = async (
  data: StockPrintData[]
): Promise<void> => {
  const html = await generateStockBarcodeHtml(data);
  await Print.printAsync({ html });
};

export const shareStockBarcodesPdf = async (
  data: StockPrintData[]
): Promise<void> => {
  const html = await generateStockBarcodeHtml(data);
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, {
    UTI: '.pdf',
    mimeType: 'application/pdf',
  });
};
