import API from "../../services/api";

export const getProductPricePagi = async (data: any) => {
  const response = await API.post('/product_price/list', data);
  return response.data;
};

export const updateProductPrice = async (data: { variant_ids: string[]; selling_price: number }) => {
  const response = await API.put('/product_price', data);
  return response.data;
};
