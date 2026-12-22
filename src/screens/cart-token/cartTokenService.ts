import API from '@/src/services/api';

export const getCartTokens = async (data: any) => {
    let response = await API.post(`/cart_token/list`, data);
    return response?.data;
};

export const createCartToken = async (data: any) => {
    let response = await API.post(`/cart_token`, data);
    return response?.data;
};

export const editCartToken = async (id: string, data: any) => {
    let response = await API.put(`/cart_token/${id}`, data);
    return response?.data;
};

export const singleCartToken = async (id: string) => {
    let response = await API.get(`/cart_token/${id}`);
    return response?.data;
};

export const removeCartToken = async (id: string) => {
    let response = await API.delete(`/cart_token/${id}`);
    return response?.data;
};

export const changeStatusCartToken = async (id: string, data: any) => {
    let response = await API.put(`/cart_token/active/${id}`, data);
    return response?.data;
};