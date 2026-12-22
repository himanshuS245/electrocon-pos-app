import JsBarcode from 'jsbarcode';
import { DOMImplementation, XMLSerializer } from 'xmldom';

export interface BarcodeOptions {
  format?: string;
  width?: number;
  height?: number;
  displayValue?: boolean;
  fontOptions?: string;
  font?: string;
  textAlign?: string;
  textPosition?: string;
  textMargin?: number;
  fontSize?: number;
  background?: string;
  lineColor?: string;
  margin?: number;
}

/**
 * Generates an SVG string for a given text using JsBarcode
 * @param text The data to encode in the barcode
 * @param options JsBarcode configuration options
 * @returns A string containing the raw SVG data
 */
export const generateBarcodeSvg = (text: string, options: BarcodeOptions = {}): string => {
  try {
    const document = new DOMImplementation().createDocument(null, 'html', null);
    const svgNode = document.createElementNS('http://www.w3.org/2000/svg', 'svg');

    JsBarcode(svgNode, text, {
      xmlDocument: document,
      format: options.format || 'CODE128',
      width: options.width || 2,
      height: options.height || 100,
      displayValue: options.displayValue !== undefined ? options.displayValue : true,
      fontSize: options.fontSize || 20,
      background: options.background || '#ffffff',
      lineColor: options.lineColor || '#000000',
      margin: options.margin || 10,
      ...options,
    });

    return new XMLSerializer().serializeToString(svgNode);
  } catch (error) {
    throw error;
  }
};
