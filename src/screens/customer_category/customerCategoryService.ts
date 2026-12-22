import { api as API } from "@/src/services";

export interface CustomerCategoryItem {
    customer_category_id: string;
    category_name: string;
    include_gst: number;
    is_active: number;
}

// ── Paginated List ─────────────────────────────────────────────────────────────
export const getCustomerCategoryListAPI = async (data: any) => {
    const response = await API.post(`/customer_category/list`, data);
    return response?.data;
};

// ── Active Categories (For Customer Dropdown) ─────────────────────────────────
export const getActiveCustomerCategoriesAPI = async () => {
    const response = await API.get(`/customer_category/active`);
    return response?.data;
};

// ── Get Single Category ──────────────────────────────────────────────────────
export const getCustomerCategoryByIdAPI = async (id: string | number) => {
    const response = await API.get(`/customer_category/${id}`);
    return response?.data;
};

// ── Create Category ──────────────────────────────────────────────────────────
export const createCustomerCategoryAPI = async (data: any) => {
    const response = await API.post(`/customer_category`, data);
    return response?.data;
};

// ── Update Category ──────────────────────────────────────────────────────────
export const updateCustomerCategoryAPI = async (id: string | number, data: any) => {
    const response = await API.put(`/customer_category/${id}`, data);
    return response?.data;
};

// ── Delete Category ──────────────────────────────────────────────────────────
export const deleteCustomerCategoryAPI = async (id: string | number) => {
    const response = await API.delete(`/customer_category/${id}`);
    return response?.data;
};
