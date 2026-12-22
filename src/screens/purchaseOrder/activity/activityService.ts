import api from "@services/api";

export const getActivityAPI = async (id: number | string) => {
    let response = await api.get(`/purchase_order_activity/${id}`);
    return response?.data;
};

export const getActivityAPIPagi = async (data: any) => {
    let response = await api.post(`/purchase_order_activity/list`, data);
    return response?.data;
};

export const getStockActivityAPIPagi = async (data: any) => {
    let response = await api.post(`/transItem/transstocklist`, data);
    return response?.data;
};

export const getPOReturnActivityAPI = async (id: number | string) => {
    let response = await api.get(`/purchase_order_return_activity/${id}`);
    return response?.data;
};

export const getPOReturnActivityAPIPagi = async (data: any) => {
    let response = await api.post(`purchase_order/return-po/activity`, data);
    return response?.data;
};
