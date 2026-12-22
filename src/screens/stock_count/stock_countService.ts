import { api as API } from "@/src/services";

export const getStockCounting = async (data: any) => {
    let response = await API.post(`/stock_count/list`, data);
    return response?.data;
};

export const createStockCountOneShotService = async (data: any) => {
    let response = await API.post(`/stock_count/stock-one-shot`, data);
    return response.data;
};

export const deleteStockCounting = async (id: string) => {
    let response = await API.delete(`/stock_count/${id}`);
    return response.data;
}

export const getAllStockCountingService = async () => {
    let response = await API.get(`/stock_count/`);
    return response.data;
}
export const singleStockCounting = async (id: string) => {
    let response = await API.get(`/stock_count/${id}`);
    return response.data;
}

export const updateStockCounting = async (id: string, data: any) => {
    let response = await API.put(`/stock_count/update/${id}`, data);
    return response.data;
}

export const upsertStockCountingItems = async (id: string, data: any) => {
    let response = await API.post(`/stock_count/upsert-items/${id}`, data);
    return response.data;
}

export const deleteStockCountingItemByIdAPI = async (id: string) => {
    let response = await API.delete(`/stock_count/item/${id}`);
    return response.data;
}

export const getSCStatus = async () => {
    let response = await API.get(`/stock_count/status/`);
    return response.data;
}

export const finalizeStockCounting = async (id: string) => {
    let response = await API.put(`/stock_count/status/verify/${id}`);
    return response.data;
}

export const getSCActivityAPIPagi = async (data: any) => {
    let response = await API.post(`/stock_count/activity/list`, data);
    return response?.data;
};