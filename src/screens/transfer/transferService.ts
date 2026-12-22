import { api as API } from "@/src/services";

export const getTransferListAPI = async (data: any) => {
    let response = await API.post(`/transfer/list`, data);
    return response?.data;
};

export const getTransferApi = async () => {
    let response = await API.get(`/transfer`);
    return response?.data;
}

export const createTransferAPI = async (data: any) => {
    let response = await API.post(`/transfer`, data);
    return response?.data;
}

export const updateTransferAPI = async (id: string, data: any) => {
    let response = await API.put(`/transfer/${id}`, data);
    return response?.data;
}

export const deleteTransferAPI = async (id: string) => {
    let response = await API.delete(`/transfer/${id}`);
    return response?.data;
}

export const getSingleTransferApi = async (id: string) => {
    let response = await API.get(`/transfer/${id}`);
    return response?.data;
};

export const getTransferItemApiPagi = async (data: any) => {
    let response = await API.post(`/transferItem/list`, data);
    return response?.data;
}

export const saveTransferItemApi = async (id: string, data: any) => {
    let response = await API.put(`/transferItem/items/${id}`, data);
    return response.data;
}

export const deletetransferItemApi = async (id: string) => {
    let response = await API.delete(`/transferItem/${id}`);
    return response?.data;
}

export const transferFinalizeApi = async (id: string) => {
    let response = await API.put(`/transfer/${id}/finalize`);
    return response.data;
}

export const transferReceiveApi = async (id: string, data: any) => {
    let response = await API.put(`/transfer/${id}/receive`, data);
    return response.data;
}

export const transferRemainingAPi = async (id: string) => {
    let response = await API.get(`/transfer/${id}/receiveItems`);
    return response.data;
}

export const getTransferReceiveItemApiPagi = async (data: any) => {
    let response = await API.post(`/transferItem/receivelist`, data);
    return response?.data;
}

export const getTransferActivityListApi = async (data: any) => {
    let response = await API.post(`/transfer_activity/list`, data);
    return response?.data;
}
export const getTransferTransactionListApi = async (data: any) => {
    let response = await API.post(`/transItem/transferlist`, data);
    return response?.data;
}

export const getTransferStatusApi = async () => {
    let response = await API.get(`/transfer/status`);
    return response?.data;
}