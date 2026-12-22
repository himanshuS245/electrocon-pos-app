import { api as API } from "@/src/services";

export const getGrnList = async (data: any) => {
    let response = await API.post(`/grn/list`, data);
    return response?.data;
};

export const getPayableGst = async (data: any) => {
    let response = await API.post(`/grn/payable_gst`, data);
    return response?.data;
};

export const getpendingPOAPI = async (data: any) => {
    let response = await API.post(`/grn/GRNPendingreportlist`, data);
    return response?.data;
};

export const getGrnDistinct = async (companyId: number | string) => {
    let response = await API.get(`/grn?company_id=${companyId}`);
    return response?.data;
};

export const getGrnSingle = async (id: number | string) => {
    let response = await API.get(`/grn/${id}`);
    return response?.data;
};

export const createGrn = async (data: any) => {
    let response = await API.post(`/grn`, data);
    return response?.data;
};

export const grnOneShot = async (data: any) => {
    let response = await API.post(`/grn/GRNoneShot`, data);
    return response?.data;
};

export const updateGrn = async (id: number | string, data: any) => {
    let response = await API.put(`/grn/${id}`, data);
    return response?.data;
};

export const removeGrn = async (id: number | string) => {
    let response = await API.delete(`/grn/${id}`);
    return response?.data;
};

export const removeGrnItem = async (id: number | string) => {
    let response = await API.delete(`/grn_items/${id}`);
    return response?.data;
};

export const submitGRNItems = async (id: number | string, data: any) => {
    let response = await API.put(`/grn_items/${id}/items`, data);
    return response?.data;
};

export const getGRNItems = async (id: number | string) => {
    let response = await API.get(`/grn_items/items/${id}`);
    return response?.data;
};

export const grnApprove = async (id: any, settle_items: any = null) => {
    const payload = settle_items ? { settle_items } : {};
    let response = await API.post(`/grn/approve/${id}`, payload);
    return response?.data;
};

export const checkUnassignedStock = async (data: any) => {
    let response = await API.post(`/grn/check-unassigned-stock`, data);
    return response?.data;
};

export const grnSummary = async (id: string, data: any) => {
    let response = await API.put(`/grn_items/${id}/summary`, data);
    return response?.data;
};

export const grnActivity = async (data: any) => {
    let response = await API.post(`/grn_activity/list`, data);
    return response?.data;
};

export const grnStatus = async () => {
    let response = await API.get(`/grn/status`);
    return response?.data;
};

export const grnCheckIn = async (grn_id: number | string) => {
    let response = await API.put(`/grn/check-in/${grn_id}`);
    return response?.data;
};

export const grnNotApprove = async (grn_id: number | string, reason: string) => {
    let response = await API.put(`/grn/not-approve/${grn_id}`, { reason });
    return response?.data;
};

export const grnFileUpload = async (data: any) => {
    let response = await API.post(`/upload`, data);
    return response?.data;
};

export const getFiles = async (data: any) => {
    let response = await API.get(`/upload/${data.type}/${data.id}`);
    return response?.data;
};

export const fileDelete = async (id: string) => {
    let response = await API.delete(`/upload/${id}`);
    return response?.data;
};