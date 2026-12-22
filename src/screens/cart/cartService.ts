import { api } from "@/src/services";

export const getCartOrder = async (code: string) => {
    let response = await api.get(`/cart/${code}`);
    return response?.data;
};

export const getCartOrderOnView = async (id: string | number) => {
    let response = await api.get(`/cart/view/${id}`);
    return response?.data;
};

export const cartTokenScan = async (code: string) => {
    let response = await api.get(`/cart/cart_token_code?cart_token_code=${code}`);
    return response?.data;
};

export const getCartItems = async (cart_id: string | number) => {
    let response = await api.get(`/cart/get-store-items/${cart_id}`);
    return response?.data;
};

export const getCartList = async (data: any) => {
    let response = await api.post(`/cart/list`, data);
    return response?.data;
};

export const scanCartToken = async (token: string) => {
    let response = await api.get(`/cart/cartItemsByCode?cart_token_code=${token}`);
    return response?.data;
};

export const getCartItemById = async (id: string | number) => {
    let response = await api.get(`/cart/cart-item-view?cart_id=${id}`);
    return response?.data;
};

export const cartSubmit = async (data: any) => {
    let response = await api.put(`/cart/addItems`, data);
    return response?.data;
};

export const cartItemDelete = async (id: string | number) => {
    let response = await api.delete(`/cart/cart_item/${id}`);
    return response?.data;
};

export const cartCancel = async (id: string | number) => {
    let response = await api.post(`/cart/cancel/${id}`, {});
    return response?.data;
};

export const cartSummary = async (id: string | number, data: any) => {
    let response = await api.put(`/cart/${id}/summary`, data);
    return response?.data;
};

export const cartActivity = async (data: any) => {
    let response = await api.post(`/cart_activity/list`, data);
    return response?.data;
};

export const cartStatus = async () => {
    let response = await api.get(`/cart/status`);
    return response?.data;
};

export const cartNumber = async () => {
    let response = await api.get(`/cart`);
    return response?.data;
};

export const cartAttach = async (id: string | number, data: any) => {
    let response = await api.put(`/cart/tokenAttach/${id}`, data);
    return response?.data;
}

export const cartDetach = async (id: string | number) => {
    let response = await api.put(`/cart/tokenDetach/${id}`);
    return response?.data;
}

export const convertCartToSO = async (cart_id: string | number, data: any) => {
    let response = await api.put(`/cart/convert/${cart_id}`, data);
    return response?.data;
}   