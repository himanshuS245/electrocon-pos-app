import API from "../../services/api";

export const getProduct = async () => {
  let response = await API.get(`/product`);
  return response?.data;
};

export const getProductPagi = async (data: any) => {
  let response = await API.post(`/product/list`, data);
  return response?.data;
};

export const createProduct = async (data: any) => {
  let response = await API.post(`/product`, data);
  return response.data;
};

export const deleteProduct = async (id: any) => {
  let response = await API.delete(`/product/${id}`);
  return response.data;
};

export const singleProduct = async (id: any) => {
  let response = await API.get(`/product/${id}`);
  return response.data;
};

export const updateProduct = async (id: any, data: any) => {
  let response = await API.put(`/product/${id}`, data);
  return response.data;
};

export const searchProduct = async (searchTerm: string, storeId?: any) => {
  const params = new URLSearchParams({ searchTerm });
  if (storeId) params.append("store_id", storeId);
  const response = await API.get(`/product/search?${params.toString()}`);
  return response?.data;
};

export const searchProductSO = async (search: any) => {
  let response = await API.post(`/product/sosearch`, search);
  return response?.data;
};

export const activeProductApi = async ({ product_id, is_active }: { product_id: any; is_active: any }) => {
  const response = await API.put(`/product/active/${product_id}`, { is_active });
  return response.data;
};

export const productByCategory = async (category_id: any, store_id: any) => {
  let response = await API.get(`/product/bycategory/${category_id}?store_id=${store_id}`);
  return response.data;
};

export const importProductApi = async (data: any) => {
  let response = await API.post(`/product/prodct-creation`, data, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response?.data;
};

export const generateProductCode = async (category_id: any) => {
  let response = await API.get(`/product/generateCode/${category_id}`);
  return response.data;
};
