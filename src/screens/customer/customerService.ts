import api from '@services/api';

export const getCustomerListAPI = async (data: any) => {
  const response = await api.post(`/customer/list`, data);
  return response.data;
};

export const getCustomersAPI = async () => {
  const response = await api.get(`/customer`);
  return response.data;
};

export const getStatesAPI = async () => {
  const response = await api.get(`/customer_address/state`);
  return response.data;
};

export const getSingleCustomerAPI = async (id: string | number) => {
  const response = await api.get(`/customer/${id}`);
  return response.data;
};

export const createCustomerAPI = async (data: any) => {
  const response = await api.post(`/customer`, data);
  return response.data;
};

export const updateCustomerAPI = async (id: string | number, data: any) => {
  const response = await api.put(`/customer/${id}`, data);
  return response.data;
};

export const deleteCustomerAPI = async (id: string | number) => {
  const response = await api.delete(`/customer/${id}`);
  return response.data;
};

export const getCustomerAddressAPI = async (id: string | number) => {
  const response = await api.get(`/customer/address/${id}`);
  return response.data;
};

export const getSingleAddressAPI = async (id: string | number) => {
  const response = await api.get(`/customer_address/${id}`);
  return response.data;
};

export const createAddressAPI = async (id: string | number, data: any) => {
  const response = await api.post(`/customer_address/${id}`, data);
  return response.data;
};

export const updateAddressAPI = async (id: string | number, data: any) => {
  const response = await api.put(`/customer_address/${id}`, data);
  return response.data;
};

export const deleteAddressAPI = async (id: string | number) => {
  const response = await api.delete(`/customer_address/address/${id}`);
  return response.data;
};

export const addressDefaultChangeAPI = async (data: any) => {
  const response = await api.put(`/customer_address/default`, data);
  return response.data;
};

export const activeCustomerApi = async ({ customer_id, is_active }: { customer_id: string | number; is_active: number }) => {
  const response = await api.put(`/customer/active/${customer_id}`, { is_active });
  return response.data;
};

export const importCustomerApi = async (data: any) => {
  const response = await api.post(`/customer/import-customer`, data, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const getAllCustomerHistoryAPI = async (data: any) => {
  const response = await api.post(`/customer/all-history`, data);
  return response.data;
};

export const getCustomerHistoryWithIdAPI = async (id: string | number, data: any) => {
  const response = await api.post(`/customer/all-history/${id}`, data);
  return response.data;
};
