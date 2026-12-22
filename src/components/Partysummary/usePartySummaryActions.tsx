import { useSelector } from "react-redux";
import { currentScreenLangData } from "@store";
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Utils } from "@constants/utils";

interface UsePartySummaryActionsProps {
    type?: string;
    data: any;
    paymentHistory?: any[];
    label?: string;
}

export const usePartySummaryActions = ({ type, data, paymentHistory = [], label = "Summary" }: UsePartySummaryActionsProps) => {
    const t = useSelector(currentScreenLangData("purchase_enquiry"));
    const c = useSelector(currentScreenLangData("common"));

    if (!data) return { handlePrint: () => { }, handleDownload: () => { } };

    const partyInfo = type === "GRN" ? data.vendor : type === "SO" ? data.customer : null;
    const summary = data.summary || {};
    const orders = type === "GRN" ? data.pending_grn || [] : data.pending_sales_orders || [];

    const generateHTML = () => {
        const advanceAmount = Math.abs(Number(summary?.advance || 0)).toFixed(2);
        const outstandingAmount = Number(summary?.total_outstanding_amount || 0).toFixed(2);

        let html = `
            <html>
            <head>
                <style>
                    body { font-family: sans-serif; padding: 20px; color: #333; }
                    h2 { color: #1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; }
                    h3 { color: #475569; margin-top: 20px; }
                    .section { margin-bottom: 25px; }
                    .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9; }
                    .label { color: #64748b; font-size: 14px; }
                    .value { font-weight: bold; font-size: 14px; }
                    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
                    th { background-color: #f8fafc; text-align: left; padding: 10px; font-size: 12px; border: 1px solid #e2e8f0; }
                    td { padding: 10px; font-size: 12px; border: 1px solid #e2e8f0; }
                    .text-right { text-align: right; }
                    .outstanding { color: #ef4444; }
                    .advance { color: #10b981; }
                </style>
            </head>
            <body>
                <h2>${label}</h2>
                
                ${partyInfo ? `
                <div class="section">
                    <h3>${type === "GRN" ? t.vendor_details : t.customer_details}</h3>
                    <div class="row"><span class="label">${t.name}</span> <span class="value">${partyInfo.vendor_name || partyInfo.customer_name}</span></div>
                    ${partyInfo.phone_no ? `<div class="row"><span class="label">${t.phone || "Phone"}</span> <span class="value">${partyInfo.phone_no}</span></div>` : ''}
                </div>
                ` : ''}

                <div class="section">
                    <h3>${c.party_summary}</h3>
                    <div class="row"><span class="label">${type === "PO" ? t.pending_pos : type === "GRN" ? t.pending_grn_payments : t.pending_sos}</span> <span class="value">${type === "PO" ? summary.total_pending_pos : type === "GRN" ? summary.total_pending_grn : summary.total_pending_sos}</span></div>
                    <div class="row"><span class="label">${t.advance_amount}</span> <span class="value advance">${Utils.RupeesDisplay(advanceAmount as any)}</span></div>
                    <div class="row"><span class="label">${t.total_outstanding}</span> <span class="value outstanding">${Utils.RupeesDisplay(outstandingAmount as any)}</span></div>
                </div>

                ${orders.length > 0 ? `
                <div class="section">
                    <h3>${type === "PO" ? t.pending_pos : type === "GRN" ? t.pending_grn_payments : t.pending_sos}</h3>
                    <table>
                        <thead>
                            <tr>
                                <th>${c.company || "Company"}</th>
                                <th>${c.stores}</th>
                                <th>${c.no || "No."}</th>
                                <th class="text-right">${c.total}</th>
                                <th class="text-right">${type === "GRN" ? c.paid : c.received}</th>
                                <th class="text-right">${c.outstanding}</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${orders.map((order: any) => `
                                <tr>
                                    <td>${order.company_name || "N/A"}</td>
                                    <td>${order.store_name || "N/A"}</td>
                                    <td>${order.number ?? order[type?.toLowerCase() + "_number"]}</td>
                                    <td class="text-right">${Utils.RupeesDisplay((type === "SO" ? order.total_with_interest : order.total_amount) as any)}</td>
                                    <td class="text-right">${Utils.RupeesDisplay(order.paid_amount as any)}</td>
                                    <td class="text-right">${Utils.RupeesDisplay(order.outstanding_amount as any)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
                ` : ''}

                ${paymentHistory.length > 0 ? `
                <div class="section">
                    <h3>${c.payment_history}</h3>
                    <table>
                        <thead>
                            <tr>
                                <th>${c.company || "Company"}</th>
                                <th>${c.stores || "Store"}</th>
                                <th>${c.no || "No."}</th>
                                <th>${c.mode || "Mode"}</th>
                                <th class="text-right">${c.amount_paid || "Amount"}</th>
                                <th class="text-right">${c.date || "Date"}</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${paymentHistory.map(order => `
                                <tr>
                                    <td>${order?.company_name || "N/A"}</td>
                                    <td>${order?.store_name || "N/A"}</td>
                                    <td>${order?.so_number || order?.grn_number}</td>
                                    <td>${order?.mode_of_payment}</td>
                                    <td class="text-right">${Utils.RupeesDisplay(order?.amount_paid as any)}</td>
                                    <td class="text-right">${Utils.DateFormate(order?.payment_date)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
                ` : ''}
            </body>
            </html>
        `;
        return html;
    };

    const handlePrint = async () => {
        const html = generateHTML();
        await Print.printAsync({ html });
    };

    const handleDownload = async () => {
        const html = generateHTML();
        const { uri } = await Print.printToFileAsync({ html });
        await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
    };

    return {
        handlePrint,
        handleDownload
    };
};
