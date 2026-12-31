import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import Toast from 'react-native-toast-message';
import { Utils } from '@services';
import { generateBarcodeSvg } from '@/src/utils/barcodeUtils';
import { StorageKeys, StorageService } from '@/src/services/storage';

const escapeHtml = (value: any): string =>
    String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const formatAddress = (parts: any[] = []): string =>
    parts
        .map((p) => (p ? String(p).trim() : ''))
        .filter(Boolean)
        .join(', ');

const getCodeText = (entry: any): string => {
    if (entry && typeof entry === 'object') return String(entry.code || '').trim();
    return String(entry || '').trim();
};

export const generatePackingSlipHtml = (data: any): string => {
    const packages = Array.isArray(data?.packages) ? data.packages : [];
    const totalBoxes = Number(data?.total_boxes || packages.length || 0);
    const totalWeight = Number(data?.total_weight_kg || 0);

    const storeAddress = formatAddress([
        data?.store_line1,
        data?.store_line2,
        data?.store_city,
        data?.store_state,
        data?.store_zipcode,
    ]);
    const shipAddress = formatAddress([
        data?.ship_street,
        data?.ship_city,
        data?.ship_state,
        data?.ship_pincode,
    ]);

    const boxHtml = packages.length === 0
        ? `<div class="empty">No boxes have been packed for this Delivery Challan.</div>`
        : packages.map((pkg: any) => {
            const weightText = pkg?.weight_kg !== null && pkg?.weight_kg !== undefined
                ? `${Number(pkg.weight_kg).toFixed(3)} kg`
                : '-';
            const rows = (Array.isArray(pkg?.items) ? pkg.items : []).map((it: any, idx: number) => {
                const serials = Array.isArray(it?.serial_codes) && it.serial_codes.length > 0
                    ? it.serial_codes.map(getCodeText).filter(Boolean).join(', ')
                    : '-';
                return `
                    <tr>
                        <td>${idx + 1}</td>
                        <td>
                            <div class="item-name">${escapeHtml(it?.product_variant_name || '-')}</div>
                            ${it?.hsn_code ? `<div class="muted-sm">HSN: ${escapeHtml(it.hsn_code)}</div>` : ''}
                        </td>
                        <td class="nowrap">${Number(it?.qty || 0)} ${escapeHtml(it?.uom_code || '')}</td>
                        <td class="serials">${escapeHtml(serials)}</td>
                    </tr>
                `;
            }).join('');

            return `
                <div class="box-card">
                    <div class="box-head">
                        <div>
                            BOX ${escapeHtml(pkg?.box_no)} OF ${escapeHtml(totalBoxes)} &nbsp;&middot;&nbsp; ${escapeHtml(pkg?.package_code || '-')}
                            ${pkg?.package_label ? ` (${escapeHtml(pkg.package_label)})` : ''}
                        </div>
                        <div class="box-meta">
                            Weight: ${escapeHtml(weightText)}
                            ${pkg?.dimensions ? ` &middot; Dim: ${escapeHtml(pkg.dimensions)}` : ''}
                            &middot; Status: ${escapeHtml(pkg?.status || 'OPEN')}
                        </div>
                    </div>
                    <table>
                        <thead>
                            <tr>
                                <th style="width: 34px;">#</th>
                                <th>Product / Variant</th>
                                <th style="width: 82px;">Qty</th>
                                <th style="width: 220px;">Serial / IMEI Codes</th>
                            </tr>
                        </thead>
                        <tbody>${rows}</tbody>
                    </table>
                    ${pkg?.remarks ? `<div class="remarks"><strong>Remarks:</strong> ${escapeHtml(pkg.remarks)}</div>` : ''}
                </div>
            `;
        }).join('');

    return `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @page { size: A4; margin: 14mm; }
  body { font-family: Arial, sans-serif; color: #0f172a; font-size: 12px; margin: 0; padding: 0; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 10px; margin-bottom: 12px; }
  .company { font-size: 18px; font-weight: 700; margin: 0; }
  .store { font-size: 13px; font-weight: 600; margin-top: 2px; }
  .muted { font-size: 11px; color: #475569; margin-top: 2px; }
  .muted-sm { font-size: 10px; color: #64748b; margin-top: 1px; }
  .doc-title { font-size: 16px; font-weight: 700; text-transform: uppercase; text-align: right; margin: 0 0 4px 0; }
  .meta-right { text-align: right; font-size: 11.5px; line-height: 1.45; }
  .parties { display: flex; justify-content: space-between; gap: 18px; margin-bottom: 14px; }
  .party-col { flex: 1; font-size: 11.5px; line-height: 1.45; }
  .label-uc { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 3px; }
  .box-card { border: 1px solid #cbd5e1; border-radius: 6px; margin-bottom: 12px; overflow: hidden; page-break-inside: avoid; }
  .box-head { display: flex; justify-content: space-between; align-items: center; background: #f1f5f9; padding: 7px 10px; font-size: 11.5px; font-weight: 700; border-bottom: 1px solid #cbd5e1; }
  .box-meta { font-weight: 600; font-size: 10.5px; color: #334155; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th { text-align: left; background: #f8fafc; padding: 5px 8px; border-bottom: 1px solid #e2e8f0; }
  td { text-align: left; padding: 5px 8px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
  .item-name { font-weight: 600; }
  .nowrap { white-space: nowrap; }
  .serials { font-size: 10px; word-break: break-word; }
  .remarks { padding: 5px 8px; font-size: 10.5px; background: #f8fafc; border-top: 1px solid #e2e8f0; }
  .empty { padding: 18px; text-align: center; border: 1px solid #e2e8f0; border-radius: 6px; color: #64748b; }
  .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 24px; padding-top: 10px; border-top: 1px solid #cbd5e1; font-size: 11.5px; }
  .sigs { display: flex; gap: 36px; }
  .sig-line { width: 130px; border-top: 1px solid #111827; padding-top: 4px; text-align: center; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div class="company">${escapeHtml(data?.company_name || data?.store_name || '')}</div>
      ${data?.store_name ? `<div class="store">${escapeHtml(data.store_name)}</div>` : ''}
      ${storeAddress ? `<div class="muted">${escapeHtml(storeAddress)}</div>` : ''}
      ${data?.store_phone ? `<div class="muted">Phone: ${escapeHtml(data.store_phone)}</div>` : ''}
      ${data?.store_gstin ? `<div class="muted">GSTIN: ${escapeHtml(data.store_gstin)}</div>` : ''}
    </div>
    <div>
      <div class="doc-title">Packing Slip</div>
      <div class="meta-right">
        <div><strong>DC #:</strong> ${escapeHtml(data?.dc_number || '-')}</div>
        <div><strong>Date:</strong> ${escapeHtml(data?.dc_date ? Utils.DateFormate(data.dc_date, 'DD/MM/YYYY') : '-')}</div>
        ${data?.so_numbers ? `<div><strong>SO #:</strong> ${escapeHtml(data.so_numbers)}</div>` : ''}
      </div>
    </div>
  </div>

  <div class="parties">
    <div class="party-col">
      <div class="label-uc">Ship To</div>
      <div><strong>${escapeHtml(data?.customer_name || '-')}</strong></div>
      ${shipAddress ? `<div>${escapeHtml(shipAddress)}</div>` : ''}
      ${data?.customer_phone ? `<div>Phone: ${escapeHtml(data.customer_phone)}</div>` : ''}
      ${data?.customer_gstin ? `<div>GSTIN: ${escapeHtml(data.customer_gstin)}</div>` : ''}
    </div>
    <div class="party-col">
      <div class="label-uc">Dispatch Summary</div>
      <div><strong>Total Boxes:</strong> ${totalBoxes}</div>
      <div><strong>Total Weight:</strong> ${totalWeight.toFixed(3)} kg</div>
      ${data?.delivery_by ? `<div><strong>Delivered By:</strong> ${escapeHtml(data.delivery_by)}</div>` : ''}
      ${data?.vehicle_no ? `<div><strong>Vehicle No:</strong> ${escapeHtml(data.vehicle_no)}</div>` : ''}
    </div>
  </div>

  ${boxHtml}

  <div class="footer">
    <div>
      <div><strong>Total Boxes:</strong> ${totalBoxes}</div>
      <div><strong>Total Weight:</strong> ${totalWeight.toFixed(3)} kg</div>
    </div>
    <div class="sigs">
      <div class="sig-line">Packed By</div>
      <div class="sig-line">Receiver's Signature</div>
    </div>
  </div>
</body>
</html>
    `;
};

export const generateBoxLabelsHtml = (data: any): string => {
    const packages = Array.isArray(data?.packages) ? data.packages : [];
    const totalBoxes = Number(data?.total_boxes || packages.length || 0);
    const storeAddress = formatAddress([
        data?.store_line1,
        data?.store_line2,
        data?.store_city,
        data?.store_state,
        data?.store_zipcode,
    ]);
    const shipAddress = formatAddress([
        data?.ship_street,
        data?.ship_city,
        data?.ship_state,
        data?.ship_pincode,
    ]);

    const stickersHtml = packages.length === 0
        ? `<div style="padding:20px;text-align:center;color:#64748b;">No boxes available to print.</div>`
        : packages.map((pkg: any, idx: number) => {
            const codeVal = String(pkg?.package_code || `${data?.dc_number || 'BOX'}-B${pkg?.box_no || idx + 1}`);
            let barcodeSvg = '';
            try {
                barcodeSvg = generateBarcodeSvg(codeVal, {
                    width: 1.5,
                    height: 36,
                    displayValue: true,
                    fontSize: 11,
                    margin: 4,
                });
            } catch {
                barcodeSvg = '';
            }

            const weightText = pkg?.weight_kg !== null && pkg?.weight_kg !== undefined && pkg?.weight_kg !== ''
                ? `${Number(pkg.weight_kg).toFixed(3)} kg`
                : '-';

            const rows = (Array.isArray(pkg?.items) ? pkg.items : []).map((it: any) => {
                const serials = Array.isArray(it?.serial_codes) && it.serial_codes.length > 0
                    ? it.serial_codes.map(getCodeText).filter(Boolean).join(', ')
                    : '';
                return `
                    <tr>
                        <td>
                            <div class="item-name">${escapeHtml(it?.product_variant_name || '-')}</div>
                            ${serials ? `<div class="sn"><strong>S/N:</strong> ${escapeHtml(serials)}</div>` : ''}
                        </td>
                        <td class="qty">${Number(it?.qty || 0)} ${escapeHtml(it?.uom_code || '')}</td>
                    </tr>
                `;
            }).join('');

            return `
                <div class="sticker">
                    <div class="st-head">
                        <div class="st-company-col">
                            <div class="st-company">${escapeHtml(data?.company_name || data?.store_name || 'PACKING LABEL')}</div>
                            ${data?.store_name ? `<div class="st-store">${escapeHtml(data.store_name)}</div>` : ''}
                            ${storeAddress ? `<div class="st-sm">${escapeHtml(storeAddress)}</div>` : ''}
                            ${data?.store_phone ? `<div class="st-sm">Ph: ${escapeHtml(data.store_phone)}</div>` : ''}
                        </div>
                        <div class="st-barcode">
                            ${barcodeSvg || `<div><strong>${escapeHtml(codeVal)}</strong></div>`}
                        </div>
                    </div>

                    <div class="box-badge">
                        <div class="box-num">BOX ${escapeHtml(pkg?.box_no || idx + 1)} OF ${escapeHtml(totalBoxes || 1)}</div>
                        <div class="box-wt">
                            <div><strong>WT:</strong> ${escapeHtml(weightText)}</div>
                            ${pkg?.dimensions ? `<div><strong>DIM:</strong> ${escapeHtml(pkg.dimensions)}</div>` : ''}
                        </div>
                    </div>

                    <div class="meta-row">
                        <div><strong>DC #:</strong> ${escapeHtml(data?.dc_number || '-')}</div>
                        <div><strong>Date:</strong> ${escapeHtml(data?.dc_date ? Utils.DateFormate(data.dc_date, 'DD/MM/YYYY') : '-')}</div>
                        ${data?.so_numbers ? `<div style="width:100%;"><strong>SO #:</strong> ${escapeHtml(data.so_numbers)}</div>` : ''}
                        ${pkg?.package_label ? `<div style="width:100%;"><strong>Label:</strong> ${escapeHtml(pkg.package_label)}</div>` : ''}
                    </div>

                    <div class="ship-to">
                        <div class="uc">SHIP TO</div>
                        <div class="cust">${escapeHtml(data?.customer_name || '-')}</div>
                        ${shipAddress ? `<div class="st-sm">${escapeHtml(shipAddress)}</div>` : ''}
                        ${data?.customer_phone ? `<div class="st-sm"><strong>Ph:</strong> ${escapeHtml(data.customer_phone)}</div>` : ''}
                    </div>

                    <div class="uc" style="margin-bottom:3px;">BOX CONTENTS</div>
                    <table>
                        <thead>
                            <tr>
                                <th>Item</th>
                                <th style="width:62px;">Qty</th>
                            </tr>
                        </thead>
                        <tbody>${rows}</tbody>
                    </table>

                    ${pkg?.remarks ? `<div class="note"><strong>Note:</strong> ${escapeHtml(pkg.remarks)}</div>` : ''}
                </div>
            `;
        }).join('');

    return `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @page { size: 4in 6in; margin: 0.1in; }
  body { font-family: Arial, sans-serif; color: #111827; margin: 0; padding: 0; font-size: 11px; }
  .sticker { width: 3.8in; min-height: 5.5in; margin: 0 auto; border: 2px solid #111827; padding: 10px 12px; box-sizing: border-box; page-break-after: always; }
  .sticker:last-child { page-break-after: auto; }
  .st-head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111827; padding-bottom: 6px; margin-bottom: 8px; gap: 6px; }
  .st-company-col { flex: 1; }
  .st-company { font-size: 12px; font-weight: 700; text-transform: uppercase; }
  .st-store { font-size: 10px; font-weight: 600; }
  .st-sm { font-size: 9px; color: #374151; margin-top: 1px; }
  .st-barcode { max-width: 140px; text-align: center; flex-shrink: 0; }
  .st-barcode svg { width: 130px; height: auto; }
  .box-badge { display: flex; justify-content: space-between; align-items: center; border: 2px solid #111827; background: #f3f4f6; padding: 6px 8px; margin-bottom: 8px; }
  .box-num { font-size: 15px; font-weight: 800; }
  .box-wt { text-align: right; font-size: 10.5px; }
  .meta-row { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 3px; font-size: 10px; border-bottom: 1px dashed #6b7280; padding-bottom: 5px; margin-bottom: 7px; }
  .ship-to { border-bottom: 1px solid #111827; padding-bottom: 6px; margin-bottom: 7px; }
  .uc { font-size: 9px; font-weight: 700; text-transform: uppercase; color: #374151; }
  .cust { font-size: 11.5px; font-weight: 700; }
  table { width: 100%; border-collapse: collapse; font-size: 10px; }
  th { text-align: left; border-bottom: 1px solid #111827; background: #f9fafb; padding: 3px 4px; }
  td { text-align: left; border-bottom: 1px solid #e5e7eb; padding: 4px; vertical-align: top; }
  .item-name { font-weight: 600; }
  .sn { font-size: 9px; color: #374151; margin-top: 2px; word-break: break-word; }
  .qty { font-weight: 600; white-space: nowrap; }
  .note { margin-top: 8px; padding-top: 4px; border-top: 1px dashed #9ca3af; font-size: 9.5px; }
</style>
</head>
<body>
  ${stickersHtml}
</body>
</html>
    `;
};

export const exportPackingHtmlPdf = async (html: string, rawFilename: string) => {
    const filename = rawFilename.replace(/[/\\:*?"<>|]/g, '_');
    const { uri, base64 } = await Print.printToFileAsync({ html, base64: true });
    const namedUri = `${FileSystem.cacheDirectory}${filename}`;

    if (base64) {
        await FileSystem.writeAsStringAsync(namedUri, base64, { encoding: FileSystem.EncodingType.Base64 });
    } else {
        await FileSystem.copyAsync({ from: uri, to: namedUri });
    }

    if (Platform.OS === 'android') {
        let downloadFolderUri = await StorageService.getItem(StorageKeys.DOWNLOAD_FOLDER_URI);
        if (!downloadFolderUri) {
            const permissions = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
            if (permissions.granted) {
                downloadFolderUri = permissions.directoryUri;
                if (downloadFolderUri) {
                    await StorageService.setItem(StorageKeys.DOWNLOAD_FOLDER_URI, downloadFolderUri);
                }
            }
        }

        if (downloadFolderUri) {
            try {
                const pdfBase64 = base64 || await FileSystem.readAsStringAsync(namedUri, { encoding: FileSystem.EncodingType.Base64 });
                const createdFileUri = await FileSystem.StorageAccessFramework.createFileAsync(
                    downloadFolderUri,
                    filename,
                    'application/pdf'
                );
                await FileSystem.writeAsStringAsync(createdFileUri, pdfBase64, { encoding: FileSystem.EncodingType.Base64 });
                Toast.show({ type: 'success', text1: 'Download Complete', text2: `Saved as ${filename}` });
                return;
            } catch {
                // Fallback to share sheet below
            }
        }
    }

    await Sharing.shareAsync(namedUri, { UTI: '.pdf', mimeType: 'application/pdf' });
};
