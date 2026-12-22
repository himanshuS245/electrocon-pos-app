import API from "../../services/api";

export const getProductCat = async () => {
    let response = await API.get(`/product_cat`);
    return response?.data;
};

export const getProductCatPagi = async (data: any) => {
    let response = await API.post(`/product_cat/list`, data);
    return response?.data;
};

export const createProductCat = async (data: any) => {
    let response = await API.post(`/product_cat`, data);
    return response.data;
};

export const deleteProductCat = async (id: any) => {
    let response = await API.delete(`/product_cat/${id}`);
    return response.data;
};

export const singleProductCat = async (id: any) => {
    let response = await API.get(`/product_cat/${id}`);
    return response.data;
};

export const updateProductCat = async (id: any, data: any) => {
    let response = await API.put(`/product_cat/${id}`, data);
    return response.data;
};

export const activeProductCatApi = async ({ category_id, is_active }: { category_id: any, is_active: any }) => {
    const response = await API.put(`/product_cat/active/${category_id}`, { is_active });
    return response.data;
};

export const importCategoryApi = async (data: any) => {
    let response = await API.post(`/product_cat/import-category`, data, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response?.data;
};
