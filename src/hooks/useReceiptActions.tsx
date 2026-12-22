import { useCallback, useState } from "react";
import { useDispatch } from "react-redux";
import { Platform } from "react-native";
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import Toast from 'react-native-toast-message';
import { AppDispatch } from "@/src/store";
import {
    GetDeliveryChallanReceipt,
    GetGRNReceipt,
    GetInquiryReceipt,
    GetPOReceipt,
    GetPOReturnReceipt,
    GetSOReceipt,
    GetSOReturnReceipt,
} from "@/src/screens/receipt/receiptSlice";
import { GetCompanyInvoiceTemplate } from "@/src/screens/company/companySlice";
import { receipt_const } from "@/src/constants/common-constants";
import { convertGroupedImages, normalizeIncludeImageFlag } from "@/src/services/receiptHelpers";
import { StorageService, StorageKeys } from "@/src/services/storage";

// HTML Generators
import { generatePOReceiptTemplate } from "@/src/screens/purchaseOrder/components/generatePOReceiptTemplate";
import { generateGRNReceiptTemplate } from "@/src/screens/grn/components/generateGRNReceiptTemplate";
import { commonStyles } from "@/src/components/receipt/styles/commonStyles";
import { generateSOReceiptTemplate } from "../screens/salesOrder/components/generateSOReceiptTemplate";
import { generateThermalPrint } from "@/src/components/receipt/html/generateThermalPrint";
import { generateEnquiryReceiptTemplate } from "../screens/enquiry/components/generateEnquiryReceiptTemplate";
import { generateDeliveryChallanReceiptTemplate } from "../screens/delivery_challan/components/generateDeliveryChallanReceiptTemplate";
import { generatePOReturnReceiptTemplate } from "../screens/purchase_order_return/components/generatePOReturnReceiptTemplate";
import { generateSOReturnReceiptTemplate } from "../screens/sale_order_return/components/generateSOReturnReceiptTemplate";
import { generateEWBReceiptTemplate } from "../screens/salesOrder/components/generateEWBReceiptTemplate";

interface DownloadReceiptParams {
    type: string;
    id: string | number;
    includeImage?: boolean | string;
    itemKey: string;
    productIdKey: string;
    productNameKey: string;
    templateType?: 'standard' | 'tally' | 'proforma' | 'thermal';
    translationKeys: any;
    isPrint?: boolean;
}

const receiptConfigMap: Record<string, any> = {
    [receipt_const[0].type]: { thunk: GetPOReceipt },
    [receipt_const[1].type]: { thunk: GetGRNReceipt },
    [receipt_const[2].type]: { thunk: GetSOReceipt },
    [receipt_const[3].type]: { thunk: GetInquiryReceipt },
    [receipt_const[4].type]: { thunk: GetDeliveryChallanReceipt },
    [receipt_const[5].type]: { thunk: GetSOReceipt },
    [receipt_const[6].type]: { thunk: GetPOReturnReceipt },
    [receipt_const[7].type]: { thunk: GetSOReturnReceipt },
};

/**
 * useReceiptActions Hook for React Native
 * Handles direct document generation and download
 */
export const useReceiptActions = ({ onError }: { onError?: (error: any) => void } = {}) => {
    const dispatch = useDispatch<AppDispatch>();
    const [isDownloading, setIsDownloading] = useState(false);

    const getConfigOrThrow = useCallback((type: string) => {
        const config = receiptConfigMap[type];
        if (!config) {
            throw new Error(`Unsupported receipt type: ${type}`);
        }
        return config;
    }, []);

    const fetchReceiptData = useCallback(async (type: string, id: string | number) => {
        const config = getConfigOrThrow(type);
        const response = await dispatch(config.thunk(id)).unwrap();
        return response?.data;
    }, [dispatch, getConfigOrThrow]);

    const getClientData = useCallback(async () => {
        try {
            const data = await StorageService.getItem(StorageKeys.USER_DATA);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            return null;
        }
    }, []);

    /**
     * Directly generates and downloads the receipt PDF
     */
    const downloadReceipt = useCallback(async ({
        type,
        id,
        includeImage: includeImageProp,
        itemKey,
        productIdKey,
        productNameKey,
        templateType: overrideTemplateType,
        translationKeys,
        isPrint = false
    }: DownloadReceiptParams) => {
        if (!type || !id) return;

        try {
            setIsDownloading(true);
            const clientData = await getClientData();
            let templateType: any = overrideTemplateType;

            // 1. Resolve template type if not provided
            if (!templateType) {
                if (clientData?.default_company_id && clientData.default_company_id !== 0) {
                    const res = await dispatch(GetCompanyInvoiceTemplate(clientData.default_company_id)).unwrap();
                    const companyInvoiceTemplate = res?.data?.raw_data;

                    if (companyInvoiceTemplate?.length > 0) {
                        const moduleTemplateMap: Record<string, string> = {};
                        companyInvoiceTemplate.forEach((inv: any) => {
                            if (inv?.module && inv?.invoice_template_code) {
                                moduleTemplateMap[inv.module.toLowerCase()] = inv.invoice_template_code.toLowerCase();
                            }
                        });
                        templateType = moduleTemplateMap[type] || 'standard';
                    } else {
                        templateType = 'standard';
                    }
                } else {
                    templateType = 'standard';
                }
            }

            // 2. Fetch Data
            const data = await fetchReceiptData(type, id);
            if (!data) {
                throw new Error("Receipt data not found");
            }

            // 3. Pre-process Images to Base64
            const includeImage = normalizeIncludeImageFlag(includeImageProp);
            let groupedImages: any[] = [];
            if (includeImage === 'true') {
                groupedImages = await convertGroupedImages({
                    items: data?.[itemKey] || [],
                    productIdKey: productIdKey,
                    productNameKey: productNameKey,
                });
            }

            // 4. Generate HTML
            let htmlContent = '';
            if (type === receipt_const[0].type) { // PO
                htmlContent = generatePOReceiptTemplate({
                    data,
                    translationKeys,
                    templateType,
                    includeImage: includeImage === 'true',
                    groupedImages
                });
            } else if (type === receipt_const[1].type) { // GRN
                htmlContent = generateGRNReceiptTemplate({
                    data,
                    translationKeys,
                    templateType,
                    includeImage: includeImage === 'true',
                    groupedImages,
                    bankDetails: data?.store_bank_data?.[0] || null,
                });
            } else if (type === receipt_const[2].type) { // SO
                if (templateType === 'thermal') {
                    const salesPersonName = data?.sales_person_name || data?.sales_person || data?.created_by_name || data?.created_name || '';
                    const salesPersonPhone = data?.sales_person_phone || data?.created_by_phone || '';
                    htmlContent = generateThermalPrint({
                        data: {
                            ...data,
                            items: data?.items || data?.sales_items || data?.so_items || [],
                            sales_person_name: salesPersonName,
                            sales_person_phone: salesPersonPhone,
                        },
                        translationKeys,
                    });
                } else {
                    htmlContent = generateSOReceiptTemplate({
                        data,
                        translationKeys,
                        templateType,
                        includeImage: includeImage === 'true',
                        groupedImages,
                    });
                }
            } else if (type === receipt_const[3].type) { // Inquiry
                htmlContent = generateEnquiryReceiptTemplate({
                    data,
                    translationKeys,
                    templateType,
                    includeImage: includeImage === 'true',
                    groupedImages,
                });
            } else if (type === receipt_const[4].type) { // DC
                htmlContent = generateDeliveryChallanReceiptTemplate({
                    data,
                    translationKeys,
                    templateType,
                    includeImage: includeImage === 'true',
                    groupedImages,
                });
            } else if (type === receipt_const[6].type) { // PR
                htmlContent = generatePOReturnReceiptTemplate({
                    data,
                    translationKeys,
                    templateType,
                    includeImage: includeImage === 'true',
                    groupedImages,
                });
            } else if (type === receipt_const[5].type) { // EWB
                htmlContent = await generateEWBReceiptTemplate({
                    data,
                });
            } else if (type === receipt_const[7].type) { // SR
                htmlContent = generateSOReturnReceiptTemplate({
                    data,
                    translationKeys,
                    templateType,
                    includeImage: includeImage === 'true',
                    groupedImages,
                });
            } else {
                throw new Error(`HTML Generator not implemented for type: ${type}`);
            }

            // 5. Wrap with styles (Only if not already a full HTML document from thermal generator)
            let fullHtml = '';
            if (templateType === 'thermal') {
                fullHtml = htmlContent;
            } else {
                fullHtml = `
                    <!DOCTYPE html>
                    <html>
                    <head>
                        <meta charset="utf-8">
                        <title>Receipt</title>
                        <style>${commonStyles}</style>
                    </head>
                    <body>
                        ${htmlContent}
                    </body>
                    </html>
                `;
            }

            // 6. Generate PDF or Print
            if (isPrint) {
                await Print.printAsync({ html: fullHtml });
                return;
            }

            const { uri, base64 } = await Print.printToFileAsync({ html: fullHtml, base64: true });
            const receipt = receipt_const?.find((r: any) => r.type === type);
            // 7. Handle Direct Download vs Share
            const rawDocNo = String(data?.[receipt?.key || 'po_number'] || id);
            const filename = `${receipt?.filename}${rawDocNo}.pdf`.replace(/[/\\:*?"<>|]/g, '_');
            const namedUri = `${FileSystem.cacheDirectory}${filename}`;

            // Write/copy to a named file inside sandboxed cacheDirectory (avoids Expo Go moveAsync permission rejection on cache/Print)
            if (base64) {
                await FileSystem.writeAsStringAsync(namedUri, base64, { encoding: FileSystem.EncodingType.Base64 });
            } else {
                await FileSystem.copyAsync({
                    from: uri,
                    to: namedUri
                });
            }

            if (Platform.OS === 'android') {
                // Android Direct Download using StorageAccessFramework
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
                    } catch (e) {
                        console.error('SAF Save Error:', e);
                        // Fallback to sharing if SAF fails
                    }
                }
            }

            // Fallback for iOS or if Android SAF was cancelled/failed
            await Sharing.shareAsync(namedUri, { UTI: '.pdf', mimeType: 'application/pdf' });

        } catch (error) {
            console.error('Download Receipt Error:', error);
            onError?.(error);
        } finally {
            setIsDownloading(false);
        }
    }, [dispatch, fetchReceiptData, getClientData, onError]);

    return {
        downloadReceipt,
        isDownloading,
    };
};
