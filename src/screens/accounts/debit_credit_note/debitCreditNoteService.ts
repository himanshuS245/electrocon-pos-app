import { api as API } from "@/src/services";

// Credit Note APIs
export const createCreditNoteAPI = async (data: any) => {
    let response = await API.post(`/accounts/credit_note/create`, data);
    return response?.data;
};

export const postCreditNoteAPI = async (cn_id: string | number) => {
    let response = await API.post(`/accounts/credit_note/post/${cn_id}`);
    return response?.data;
};

export const cancelCreditNoteAPI = async (cn_id: string | number) => {
    let response = await API.post(`/accounts/credit_note/cancel/${cn_id}`);
    return response?.data;
};

export const getCreditNoteListAPI = async (data: any) => {
    let response = await API.post(`/accounts/credit_note/list`, data);
    return response?.data;
};

export const getCreditNoteByIdAPI = async (cn_id: string | number) => {
    let response = await API.get(`/accounts/credit_note/${cn_id}`);
    return response?.data;
};

// Debit Note APIs
export const createDebitNoteAPI = async (data: any) => {
    let response = await API.post(`/accounts/debit_note/create`, data);
    return response?.data;
};

export const postDebitNoteAPI = async (dn_id: string | number) => {
    let response = await API.post(`/accounts/debit_note/post/${dn_id}`);
    return response?.data;
};

export const cancelDebitNoteAPI = async (dn_id: string | number) => {
    let response = await API.post(`/accounts/debit_note/cancel/${dn_id}`);
    return response?.data;
};

export const getDebitNoteListAPI = async (data: any) => {
    let response = await API.post(`/accounts/debit_note/list`, data);
    return response?.data;
};

export const getDebitNoteByIdAPI = async (dn_id: string | number) => {
    let response = await API.get(`/accounts/debit_note/${dn_id}`);
    return response?.data;
};
