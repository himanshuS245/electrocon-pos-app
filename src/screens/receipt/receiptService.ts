import { api as API } from "@/src/services";

export const getPOReceipt = async (id: number | string) => {
    let response = await API.get(`/receipt/purchase_order/${id}`);
    return response?.data;
};
export const getPOReturnReceipt = async (id: number | string) => {
    let response = await API.get(`/receipt/po_return/${id}`);
    return response?.data;
};

export const getGRNReceipt = async (id: number | string) => {
    let response = await API.get(`/receipt/grn/${id}`);
    return response?.data;
};

export const getSOReceipt = async (id: number | string) => {
    let response = await API.get(`/receipt/sale_order/${id}`);
    return response?.data;
};

export const getSOReturnReceipt = async (id: number | string) => {
    let response = await API.get(`/receipt/so_return/${id}`);
    return response?.data;
};

export const getInquiryReceipt = async (id: number | string) => {
    let response = await API.get(`/receipt/inquiry/${id}`);
    return response?.data;
};

export const getDCReceipt = async (id: number | string) => {
    let response = await API.get(`/receipt/delivery_challan/${id}`);
    return response?.data;
};