import { api as API } from "@/src/services";

export const getPaymentList = async (data: any) => {
    let response = await API.post(`/accounts/payment_receipt/list`, data);
    return response?.data;
};

export const getPaymentReceiptByID = async (id: string) => {
    let response = await API.get(`/accounts/payment_receipt/${id}`);
    return response?.data;
};

export const addPayment = async (data: any) => {
    const isFormData = data instanceof FormData;
    let response = await API.post(`/accounts/payment_receipt`, data, {
        headers: isFormData ? { "Content-Type": "multipart/form-data" } : {}
    });
    return response?.data;
};

export const getPRStatus = async () => {
    let response = await API.get(`/accounts/payment_receipt/pr-status`);
    return response?.data;
};

export const deletePR = async (id: string) => {
    let response = await API.delete(`/accounts/payment_receipt/${id}`);
    return response?.data;
};

export const completePR = async (id: string) => {
    let response = await API.post(`/accounts/payment_receipt/paid/${id}`, {});
    return response?.data;
};

export const pendingCustomerAmount = async (id: string, company_id: string | null = null, store_id: string | null = null) => {
    let url = `/accounts/payment_receipt/pending/customer/${id}`;
    if (company_id) {
        url += `?company_id=${company_id}`;
    }
    if (store_id) {
        url += company_id ? `&store_id=${store_id}` : `?store_id=${store_id}`;
    }
    let response = await API.get(url);
    return response?.data;
};
//! customer payment history
export const customerPaymentHistory = async (id: string, company_id: string | null = null) => {
    let url = `/accounts/payment_receipt/payment/customer/${id}`;
    if (company_id) {
        url += `?company_id=${company_id}`;
    }
    let response = await API.get(url);
    return response?.data;
};

//! Vendor Payment History
export const vendorPaymentHistory = async (id: string, company_id: string | null = null) => {
    let url = `/accounts/payment_receipt/payment/vendor/${id}`;
    if (company_id) {
        url += `?company_id=${company_id}`;
    }
    let response = await API.get(url);
    return response?.data;
};

export const pendingVendorAmount = async (id: string, type: string, company_id: string | null = null, store_id: string | null = null) => {
    let url = `/accounts/payment_receipt/pending/vendor/${id}?type=${type}`;
    if (company_id) {
        url += `&company_id=${company_id}`;
    }
    if (store_id) {
        url += `&store_id=${store_id}`;
    }
    let response = await API.get(url);
    return response?.data;
};

export const updatePayment = async (id: string, data: any) => {
    const isFormData = data instanceof FormData;
    let response = await API.put(`/accounts/payment_receipt/${id}`, data, {
        headers: isFormData ? { "Content-Type": "multipart/form-data" } : {}
    });
    return response?.data;
};

export const deleteCheque = async (upload_id: string) => {
    let response = await API.delete(`/accounts/payment_receipt/cheque/${upload_id}`);
    return response?.data;
};