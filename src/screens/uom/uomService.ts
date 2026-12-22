import api from '@services/api';

export const getUomList = async (data: any) => {
  const response = await api.post(`/uom/list`, data);
  return response?.data;
};

export const getUom = async () => {
  const response = await api.get(`/uom`);
  return response?.data;
};

export const getSingleUom = async (id: number | string) => {
  const response = await api.get(`/uom/${id}`);
  return response?.data;
};

export const createUom = async (data: any) => {
  const response = await api.post(`/uom`, data);
  return response?.data;
};

export const updateUom = async (id: number | string, data: any) => {
  const response = await api.put(`/uom/${id}`, data);
  return response?.data;
};

export const removeUom = async (id: number | string) => {
  const response = await api.delete(`/uom/${id}`);
  return response?.data;
};

export const updateUomStatus = async (data: { uom_id: number; is_active: number }) => {
  const response = await api.put(`/uom/active/${data.uom_id}`, { is_active: data.is_active });
  return response?.data;
};

export const importUomApi = async (data: FormData) => {
  const response = await api.post(`/uom/import-uom`, data, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response?.data;
};

//! UOM Conversion APIs
export const getUomConversions = async (uom_id: number | string) => {
  const response = await api.get(`/uom/conversion/${uom_id}`);
  return response?.data;
};

export const getUomConversionById = async (data: { from_uom_id: string; to_uom_id: string }) => {
  const response = await api.get(`/uom/conversion/detail/?from_uom_id=${data?.from_uom_id}&to_uom_id=${data?.to_uom_id}`);
  return response?.data;
};

export const getConvertedQuantityService = async (id: number | string, data: any) => {
  const response = await api.post(`/uom/getConvertedQuantity/${id}`, data);
  return response?.data;
};

export const createUomConversion = async (data: any) => {
  const response = await api.post(`/uom/conversion`, data);
  return response?.data;
};

export const updateUomConversion = async (id: number | string, data: any) => {
  const response = await api.put(`/uom/conversion/${id}`, data);
  return response?.data;
};

export const deleteUomConversion = async (id: number | string) => {
  const response = await api.delete(`/uom/conversion/${id}`);
  return response?.data;
};

export const deleteProductUom = async (id: number | string) => {
  const response = await api.delete(`/uom/product-uom/${id}`);
  return response?.data;
};

const uomService = {
  getUomList,
  getUom,
  getSingleUom,
  createUom,
  updateUom,
  removeUom,
  updateUomStatus,
  importUomApi,
  getUomConversions,
  getUomConversionById,
  getConvertedQuantityService,
  createUomConversion,
  updateUomConversion,
  deleteUomConversion,
  deleteProductUom,
};

export default uomService;
