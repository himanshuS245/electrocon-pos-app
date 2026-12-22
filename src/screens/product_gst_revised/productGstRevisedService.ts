import API from "../../services/api";

export const getProductGstRevisedPagi = async (data: any) => {
  const response = await API.post('/product_gst_revised/list', data);
  return response.data;
};

export const createProductGstRevised = async (data: any) => {
  const response = await API.post('/product_gst_revised', data);
  return response.data;
};

export const updateProductGstRevised = async (id: any, data: any) => {
  const response = await API.put(`/product_gst_revised/${id}`, data);
  return response.data;
};

export const deleteProductGstRevised = async (id: any) => {
  const response = await API.delete(`/product_gst_revised/${id}`);
  return response.data;
};

export const singleProductGstRevised = async (id: any) => {
  const response = await API.get(`/product_gst_revised/${id}`);
  return response.data;
};

export const getActiveProducts = async () => {
  const response = await API.get('/product');
  return response.data;
};

const productGstRevisedService = {
  getProductGstRevisedPagi,
  createProductGstRevised,
  updateProductGstRevised,
  deleteProductGstRevised,
  singleProductGstRevised,
  getActiveProducts,
};

export default productGstRevisedService;
