import API from "../../../services/api";

export const getVariant = async () => {
  let response = await API.get(`/product_var`);
  return response?.data;
};

export const getVariantAllowUOMService = async (id: any) => {
  let response = await API.get(`/product_var/allow-uom-list/${id}`);
  return response?.data;
};

export const getVariantByProductId = async (id: any) => {
  let response = await API.get(`/product_var/${id}`);
  return response?.data;
};

export const getVariantByProductIdPagi = async (id: any, data: any) => {
  let response = await API.post(`/product_var/list/${id}`, data);
  return response?.data;
};

export const createVariant = async (data: any) => {
  let response = await API.post(`/product_var`, data);
  return response.data;
};

export const deleteVariant = async (id: any) => {
  let response = await API.delete(`/product_var/var/${id}`);
  return response.data;
};

export const singleVariant = async (id: any) => {
  let response = await API.get(`/product_var/var/${id}`);
  return response.data;
};

export const updateVariant = async (id: any, data: any) => {
  let response = await API.put(`/product_var/${id}`, data);
  return response.data;
};

export const activeVariantApi = async ({ variant_id, is_active }: { variant_id: any; is_active: any }) => {
  const response = await API.put(`/product_var/active/${variant_id}`, { is_active });
  return response.data;
};

export const getVariantPrint = async (ids: string) => {
  let response = await API.get(`/product_var/print?product_varient_id=${ids}`);
  return response?.data;
};

export const getProductPrint = async (ids: string) => {
  let response = await API.get(`/product_var/print?product_id=${ids}`);
  return response?.data;
};

export const getSearchVariant = async (data: any) => {
  let response = await API.post(`/product_var/search-so`, data);
  return response.data;
};

export const getSearchVariantPO = async (data: any) => {
  let response = await API.post(`/product_var/search-po`, data);
  return response.data;
};

export const getSearchVariantGRN = async (data: any) => {
  let response = await API.post(`/product_var/search-grn`, data);
  return response.data;
};

export const getSearchVariantPOReturn = async (data: any) => {
  let response = await API.post(`/product_var/search-po-return`, data);
  return response.data;
};

export const getSearchVariantSOReturn = async (data: any) => {
  let response = await API.post(`/product_var/search-so-return`, data);
  return response.data;
};

export const getSearchStockService = async (data: any) => {
  let response = await API.post(`/product_var/search-stock`, data);
  return response.data;
};