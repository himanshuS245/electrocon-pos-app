import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import Toast from 'react-native-toast-message';
import moment from 'moment';
import * as XLSX from 'xlsx';
import { Utils } from './utils';
import { StorageService, StorageKeys } from '../services/storage';

const XLSX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/**
 * Pure-JS ArrayBuffer to Base64 encoder safe across Hermes, JSC, and web runtimes.
 */
export const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  const len = bytes.length;
  let base64 = '';

  for (let i = 0; i < len; i += 3) {
    const b0 = bytes[i];
    const hasB1 = i + 1 < len;
    const hasB2 = i + 2 < len;
    const b1 = hasB1 ? bytes[i + 1] : 0;
    const b2 = hasB2 ? bytes[i + 2] : 0;

    base64 += BASE64_ALPHABET[b0 >> 2];
    base64 += BASE64_ALPHABET[((b0 & 3) << 4) | (b1 >> 4)];
    base64 += hasB1 ? BASE64_ALPHABET[((b1 & 15) << 2) | (b2 >> 6)] : '=';
    base64 += hasB2 ? BASE64_ALPHABET[b2 & 63] : '=';
  }

  return base64;
};

/**
 * Extracts a human-readable error message from Axios responses including ArrayBuffer payloads.
 */
export const extractBinaryApiError = (error: any, fallback: string): string => {
  try {
    if (!error) return fallback;
    if (typeof error === 'string') return error;
    if (error instanceof ArrayBuffer || ArrayBuffer.isView(error)) {
      const bytes = error instanceof ArrayBuffer ? new Uint8Array(error) : new Uint8Array(error.buffer, error.byteOffset, error.byteLength);
      let text = '';
      if (typeof TextDecoder !== 'undefined') {
        text = new TextDecoder('utf-8').decode(bytes);
      } else {
        for (let i = 0; i < bytes.length; i += 1) {
          text += String.fromCharCode(bytes[i]);
        }
      }
      const parsed = JSON.parse(text);
      return parsed?.message || parsed?.error || fallback;
    }
    return error?.message || fallback;
  } catch {
    return fallback;
  }
};

/**
 * Saves a base64 `.xlsx` file using Android StorageAccessFramework or shares via native sheet.
 */
export const saveOrShareExcelBase64 = async (base64Data: string, fileName: string): Promise<void> => {
  const safeFileName = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`;
  const fileUri = `${FileSystem.cacheDirectory}${safeFileName}`;

  await FileSystem.writeAsStringAsync(fileUri, base64Data, {
    encoding: FileSystem.EncodingType.Base64,
  });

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
        const createdFileUri = await FileSystem.StorageAccessFramework.createFileAsync(
          downloadFolderUri,
          safeFileName,
          XLSX_MIME_TYPE
        );
        await FileSystem.writeAsStringAsync(createdFileUri, base64Data, {
          encoding: FileSystem.EncodingType.Base64,
        });
        Toast.show({ type: 'success', text1: 'Download Complete', text2: `Saved as ${safeFileName}` });
        return;
      } catch (e) {
        console.error('SAF Save Error:', e);
        // Fallback to sharing if SAF fails
      }
    }
  }

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(fileUri, {
      mimeType: XLSX_MIME_TYPE,
      UTI: 'org.openxmlformats.spreadsheetml.sheet',
    });
  } else {
    throw new Error('Sharing/Saving is not available on this device');
  }
};

export const exportToExcel = async (
  data: any[],
  columns: any[],
  fileName: string,
  sheetName: string = 'Sheet1',
  title?: string
) => {
  try {
    if (!Array.isArray(data) || data.length === 0) {
      console.warn("No data to export.");
      Toast.show({ type: 'info', text1: 'Export Info', text2: 'No data available to export' });
      return;
    }

    const formattedDateTime = moment().format('DD/MM/YYYY hh:mm A');
    
    // Filter out any columns that don't have a field or are 'action' columns
    const exportColumns = columns.filter(col => col.field && col.field !== 'action');
    const headerRow = exportColumns.map(col => col.header);

    const formattedData = data.map((item) => {
      const row: Record<string, any> = {};
      exportColumns.forEach((col) => {
        let val = item[col.field];
        if (typeof col.body === 'function') {
          const bodyVal = col.body(item);
          if (bodyVal && typeof bodyVal === 'object' && (bodyVal.$$typeof || bodyVal.props || bodyVal.type)) {
            // If body returns a JSX element, fallback to status text or raw field
            if (col.field === 'qt_status_id' || col.field === 'status' || col.field === 'in_status_id') {
              val = item.status || (item.po_id ? 'Converted to PO' : (item.so_id ? 'Converted to SO' : ''));
            } else {
              val = item[col.field];
            }
          } else {
            val = bodyVal;
          }
        } else {
          // Fallback formatting based on field type
          if (col.field.includes('price') || col.field.includes('amount')) {
            val = Utils.RupeesDisplay(val);
          } else if (col.field.includes('date')) {
            val = Utils.DateFormate(val);
          } else if (col.field.includes('qty') || col.field.includes('quantity')) {
            val = Utils.QUANTITY_DECIMAL(val);
          }
        }
        row[col.header] = val ?? '';
      });
      return row;
    });

    const displayTitle = title || fileName.replace(/_/g, ' ');

    const worksheet = XLSX.utils.aoa_to_sheet([[displayTitle]]);
    XLSX.utils.sheet_add_aoa(worksheet, [[`Download Date: ${formattedDateTime}`]], { origin: 'A2' });
    XLSX.utils.sheet_add_aoa(worksheet, [headerRow], { origin: 'A3' });
    XLSX.utils.sheet_add_json(worksheet, formattedData, { origin: 'A4', skipHeader: true });

    worksheet['!merges'] = worksheet['!merges'] || [];
    worksheet['!merges'].push({ s: { r: 0, c: 0 }, e: { r: 0, c: exportColumns.length - 1 } });
    worksheet['!merges'].push({ s: { r: 1, c: 0 }, e: { r: 1, c: exportColumns.length - 1 } });

    worksheet["A1"] = { t: 's', v: displayTitle };
    worksheet["A2"] = { t: 's', v: `Download Date: ${formattedDateTime}` };
    headerRow.forEach((_, colIndex) => {
      const cellAddress = XLSX.utils.encode_cell({ r: 2, c: colIndex });
      worksheet[cellAddress] = { t: 's', v: headerRow[colIndex] };
    });

    worksheet['!cols'] = headerRow.map(() => ({ wch: 20 }));

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

    // Generate base64 representation of the workbook
    const wbout = XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' });
    const timestampFilename = `${fileName}_${moment().format('YYYYMMDD_HHmmss')}.xlsx`;
    await saveOrShareExcelBase64(wbout, timestampFilename);

  } catch (error) {
    console.error('Error exporting to Excel:', error);
    Toast.show({ type: 'error', text1: 'Export Error', text2: (error as any)?.message || 'An error occurred during Excel export' });
  }
};
