import moment from 'moment';
import { ESIGN_BASE64 } from './ESignatureBase64';

/**
 * HTML String Generator for E-Waybill / E-Invoice Receipt Template
 * Ported from EWBReceiptTemplate.jsx (Web)
 * Orchestrates Part A, Part B, and QR codes for Standalone EWB report
 */

interface GenerateEWBReceiptTemplateProps {
    data: any; // eway_einvoice_data from slice
}

const safeJSONParse = (str: string) => {
    try {
        return JSON.parse(str);
    } catch {
        return null;
    }
};

const base64Decode = (str: string) => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
    let output = '';
    str = String(str).replace(/=+$/, '');
    for (
        let bc = 0, bs: any, buffer: any, idx = 0;
        (buffer = str.charAt(idx++));
        ~buffer && ((bs = bc % 4 ? bs * 64 + buffer : buffer), bc++ % 4)
            ? (output += String.fromCharCode(255 & (bs >> ((-2 * bc) & 6))))
            : 0
    ) {
        buffer = chars.indexOf(buffer);
    }
    return output;
};

// Decode base64url JWT payload for React Native
const decodeJWTPayload = (jwt: string) => {
    try {
        const parts = jwt.split(".");
        if (parts.length !== 3) return null;

        let base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const pad = base64.length % 4;
        if (pad === 2) base64 += "==";
        else if (pad === 3) base64 += "=";

        const jsonStr = base64Decode(base64);
        return JSON.parse(jsonStr);
    } catch (e) {
        console.error("JWT decode error:", e);
        return null;
    }
};

export const generateEWBReceiptTemplate = async ({
    data,
}: GenerateEWBReceiptTemplateProps): Promise<string> => {
    if (!data) return '';

    const eway_einvoice_data = data.eway_einvoice_data || data;
    const ewayRaw = eway_einvoice_data.ewaybill;
    const einvoiceRaw = eway_einvoice_data.einvoice;

    const ewayData = ewayRaw?.response ? safeJSONParse(ewayRaw.response)?.data : null;
    const einvoiceData = einvoiceRaw?.response ? safeJSONParse(einvoiceRaw.response)?.data : null;

    // Match Web's DateFormate with default "DD/MM/YYYY hh:mm:ss A"
    const formatDate = (dateStr: string, format = 'DD/MM/YYYY hh:mm:ss A') => {
        if (!dateStr) return '';
        const m = moment(dateStr);
        if (!m.isValid()) return dateStr;
        return m.format(format);
    };

    const fetchQRAsBase64 = async (jwt: string): Promise<string> => {
        if (!jwt) return '';
        try {
            const url = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(jwt)}`;
            const response = await fetch(url);

            if (!response.ok) {
                console.error("DEBUG: Fetch failed with status:", response.status);
                return '';
            }

            const blob = await response.blob();
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => {
                    const base64 = reader.result as string;
                    if (base64?.length < 100) {
                        console.warn("DEBUG: Base64 string looks suspiciously short:", base64);
                    }
                    resolve(base64);
                };
                reader.onerror = (err) => {
                    console.error("DEBUG: FileReader error:", err);
                    reject(err);
                };
                reader.readAsDataURL(blob);
            });
        } catch (e) {
            console.error("DEBUG: QR Fetch Error catch block:", e);
            return '';
        }
    };

    let invoiceDetails: any = null;
    if (einvoiceData?.SignedInvoice) {
        const payload = decodeJWTPayload(einvoiceData.SignedInvoice);
        if (payload?.data) {
            invoiceDetails = typeof payload.data === "string" ? safeJSONParse(payload.data) : payload.data;
        }
    }

    // Use SignedInvoice as fallback if QRCode.data is missing, or vice versa
    const qrSourceData = einvoiceData?.QRCode?.data || einvoiceData?.SignedInvoice || einvoiceData?.qrCodeData;

    const qrImageUrl = await fetchQRAsBase64(qrSourceData);

    return `
        <div class="invoice-container ewb-receipt">
            <!-- E-Invoice and E-Way Bill Details -->
            <div class="e-invoice-ewb">
                ${einvoiceData ? `
                    <div class="panel e-invoice-panel">
                        <h4>e-Invoice Details</h4>
                        <div class="row-item">
                            <span class="label">IRN No :</span>
                            <span class="value" style="word-break: break-all;">${einvoiceData.Irn || "N/A"}</span>
                        </div>
                        <div class="row-item">
                            <span class="label">Ack No :</span>
                            <span class="value">${einvoiceData.AckNo || "N/A"}</span>
                        </div>
                        <div class="row-item">
                            <span class="label">Ack Date :</span>
                            <span class="value">${formatDate(einvoiceData.AckDt)}</span>
                        </div>
                    </div>
                ` : ''}

                ${ewayData ? `
                    <div class="panel eway-panel">
                        <h4>E-Waybill Details</h4>
                        <div class="row-item">
                            <span class="label">EWay Bill No :</span>
                            <span class="value">${ewayData.EwbNo || "N/A"}</span>
                        </div>
                        <div class="row-item">
                            <span class="label">EWay Bill Date :</span>
                            <span class="value">${formatDate(ewayData.EwbDt)}</span>
                        </div>
                        <div class="row-item">
                            <span class="label">Valid From Date :</span>
                            <span class="value">${formatDate(ewayData.EwbDt)} [0KM]</span>
                        </div>
                        <div class="row-item">
                            <span class="label">Valid Till Date :</span>
                            <span class="value">${formatDate(ewayData.EwbValidTill || ewayData.VehUpdDt)}</span>
                        </div>
                        ${invoiceDetails?.SellerDtls ? `
                            <div class="row-item">
                                <span class="label">Generated By :</span>
                                <span class="value">${invoiceDetails.SellerDtls.Gstin || ""} ${invoiceDetails.SellerDtls.LglNm || ""}</span>
                            </div>
                        ` : ''}
                    </div>
                ` : ''}
            </div>

            <hr style="border: 0; border-top: 1px solid #ddd; margin: 20px 0;" />

            <!-- Part A - Invoice Details -->
            ${invoiceDetails ? `
                <section class="part-a">
                    <h4>Part - A</h4>
                    <div class="part-a-rows">
                        <div class="row-item">
                            <div class="label">GSTIN of supplier</div>
                            <div class="value">${invoiceDetails.SellerDtls?.Gstin || "N/A"}</div>
                        </div>
                        <div class="row-item">
                            <div class="label">Supplier Name</div>
                            <div class="value">${invoiceDetails.SellerDtls?.LglNm || "N/A"}</div>
                        </div>
                        <div class="row-item">
                            <div class="label">Place of Dispatch</div>
                            <div class="value">${invoiceDetails.SellerDtls?.Addr1 ? `${invoiceDetails.SellerDtls.Addr1}, ` : ''}${invoiceDetails.SellerDtls?.Loc || ''} ${invoiceDetails.SellerDtls?.Stcd || ''} ${invoiceDetails.SellerDtls?.Pin || ''}</div>
                        </div>
                        <div class="row-item">
                            <div class="label">GSTIN of Recipient</div>
                            <div class="value">${invoiceDetails.BuyerDtls?.Gstin || "N/A"}</div>
                        </div>
                        <div class="row-item">
                            <div class="label">Recipient Name</div>
                            <div class="value">${invoiceDetails.BuyerDtls?.LglNm || "N/A"}</div>
                        </div>
                        <div class="row-item">
                            <div class="label">Place of Delivery</div>
                            <div class="value">${invoiceDetails.ShipDtls?.Addr1 ? `${invoiceDetails.ShipDtls.Addr1}, ` : ''}${invoiceDetails.ShipDtls?.Loc || ''} ${invoiceDetails.ShipDtls?.Stcd || ''} ${invoiceDetails.ShipDtls?.Pin || ''}</div>
                        </div>
                        <div class="row-item">
                            <div class="label">Document No.</div>
                            <div class="value">${invoiceDetails.DocDtls?.No || "N/A"}</div>
                        </div>
                        <div class="row-item">
                            <div class="label">Document Date</div>
                            <div class="value">${invoiceDetails.DocDtls?.Dt || "N/A"}</div>
                        </div>
                        <div class="row-item">
                            <div class="label">Transaction Type</div>
                            <div class="value">${invoiceDetails.TranDtls?.SupTyp || "N/A"}</div>
                        </div>
                        <div class="row-item">
                            <div class="label">Value of Goods</div>
                            <div class="value">${invoiceDetails.ValDtls?.TotInvVal ? new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(invoiceDetails.ValDtls.TotInvVal) : "N/A"}</div>
                        </div>
                        <div class="row-item">
                            <div class="label">HSN Code</div>
                            <div class="value">${invoiceDetails.ItemList?.[0] ? `${invoiceDetails.ItemList[0].HsnCd} - ${invoiceDetails.ItemList[0].PrdDesc}` : "N/A"}</div>
                        </div>
                        <div class="row-item">
                            <div class="label">Reason for Transportation</div>
                            <div class="value">Outward - Supply</div>
                        </div>
                        <div class="row-item">
                            <div class="label">Transporter</div>
                            <div class="value">-</div>
                        </div>
                    </div>
                </section>

                <hr style="border: 0; border-top: 1px solid #ddd; margin: 20px 0;" />

                <!-- Part B - Transport Details -->
                <section class="part-b">
                    <h4>Part - B</h4>
                    <table class="part-b-table">
                        <thead>
                            <tr>
                                <th>Mode</th>
                                <th>Vehicle / Trans Doc No &amp; Dt. From</th>
                                <th>Entered Date</th>
                                <th>Entered By</th>
                                <th>CEWB No. (If any)</th>
                                <th>Multi Vehi. Info (If any)</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>Road</td>
                                <td>-</td>
                                <td>${formatDate(ewayData?.EwbDt)}</td>
                                <td>${invoiceDetails.SellerDtls?.Gstin || "-"}</td>
                                <td>-</td>
                                <td>-</td>
                            </tr>
                        </tbody>
                    </table>
                </section>
            ` : ''}

            ${einvoiceData?.SignedInvoice ? `
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 25px; padding: 12px 16px; background: #ffffff; border: 1px solid #ddd; border-radius: 6px; page-break-inside: avoid;">
                    <!-- QR LEFT -->
                    ${qrImageUrl ? `
                        <div style="display: flex; flex-direction: column; align-items: center;">
                            <img src="${qrImageUrl}" alt="E-Invoice QR Code" style="width: 85px; height: 85px; border: 1px solid #ddd; padding: 4px; border-radius: 4px; background: #fff; object-fit: contain;" />
                        </div>
                    ` : `<div style="width: 85px;"></div>`}

                    <!-- SIGNATURE RIGHT -->
                    <div style="display: flex; flex-direction: column; align-items: flex-end;">
                        <img src="data:image/png;base64,${ESIGN_BASE64}" alt="E-Signature" style="width: 90px; height: auto; object-fit: contain;" />
                        <div style="font-size: 13px; font-weight: 600; margin-top: 4px;">Digitally Signed by NIC-IRP</div>
                        <div style="font-size: 12px; margin-top: 2px;">On: ${formatDate(einvoiceData.AckDt, "DD-MM-YYYY")}</div>
                    </div>
                </div>
            ` : ''}
        </div>
  `;
};
