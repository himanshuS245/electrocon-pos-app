import { api as API } from "@/src/services";

// JOURNAL VOUCHER API
export const getJournalVoucherAPI = async () => {
    let response = await API.get(`/accounts/journals`);
    return response?.data;
}

export const getJournalVoucherListAPI = async (data: any) => {
    let response = await API.post(`/accounts/journals/list`, data);
    return response?.data;
}

export const createJournalVoucher = async (data: any) => {
    let response = await API.post(`/accounts/journals`, data);
    return response?.data;
}

export const getJournalVoucherDetails = async (id: number | string) => {
    let response = await API.get(`/accounts/journals/${id}`);
    return response?.data;
}

export const getJournalVoucherSODetails = async (type: string, id: number | string) => {
    let response = await API.get(`/accounts/journals/so_data?type=${type}&id=${id}`);
    return response?.data;
}

export const getJournalVoucherActivity = async (data: any) => {
    let response = await API.post(`/accounts/journals/activity/list`, data);
    return response?.data;
}

export const getJVStatus = async () => {
    let response = await API.get(`/accounts/journals/status`);
    return response?.data;
}

export const updateJournalVoucherStatus = async (id: number | string, status_id: number | string) => {
    let response = await API.post(`/accounts/journals/status/${id}`, { jv_status_id: status_id });
    return response?.data;
}

export const updateJournalVoucherDetails = async (id: number | string, data: any) => {
    let response = await API.put(`/accounts/journals/${id}`, data);
    return response?.data;
}

// export const deleteJournalVoucher = async (id) => {
//     let response = await API.delete(`/accounts/journals/${id}`);
//     return response?.data;
// }