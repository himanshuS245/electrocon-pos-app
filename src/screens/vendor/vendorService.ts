import api from '../../services/api';

// store_id given: only global vendors + vendors assigned to that store
export const getVendors = async (store_id?: string | number | null) => {
  let response = await api.get(`/supplier`, { params: store_id ? { store_id } : {} });
  return response.data;
}

export const getVendorsPagi = async (data: any) => {
  let response = await api.post(`/supplier/list`, data);
  return response.data;
}

export const createVendor = async (data: any) => {
  let response = await api.post(`/supplier`, data);
  return response.data;
};

export const deleteVendor = async (id: number) => {
  let response = await api.delete(`/supplier/${id}`);
  return response.data;
}

export const singleVendor = async (id: number) => {
  let response = await api.get(`/supplier/${id}`);
  return response.data;
}

export const updateVendor = async (id: number, data: any) => {
  let response = await api.put(`/supplier/${id}`, data);
  return response.data;
}

export const findVendor = async (storeId: number, variantId: number) => {
  let response = await api.get(`/product/vendor?storeId=${storeId}&variantId=${variantId}`);
  return response.data;
}

export const activeVendorApi = async ({ vendor_id, is_active }: { vendor_id: number, is_active: boolean }) => {
  const response = await api.put(`supplier/active/${vendor_id}`, { is_active });
  return response.data;
};

export const getVendorInfo = async (id: number) => {
  const response = await api.get(`/supplier_info/for-vendor/${id}`);
  return response.data;
}

export const getDefaultVendorInfo = async (id: number) => {
  const response = await api.get(`/supplier_info/default/${id}`);
  return response.data;
}

export const createVendorInfo = async (data: any) => {
  const response = await api.post(`/supplier_info`, data);
  return response.data;
}

export const getSingleVendorInfo = async (id: number) => {
  const response = await api.get(`/supplier_info/${id}`);
  return response.data;
}

export const updateVendorInfo = async (id: number, data: any) => {
  const response = await api.put(`/supplier_info/${id}`, data);
  return response.data;
}

export const deleteVendorInfo = async (id: number) => {
  const response = await api.delete(`/supplier_info/${id}`);
  return response.data;
}

export const updateVendorInfoDefault = async (data: any) => {
  const response = await api.put(`/supplier_info/default`, data);
  return response.data;
}
export const importVendorApi = async (data: any) => {
  let response = await api.post(`/supplier/import-vendor`, data, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response?.data;
};

export const approveVendorApi = async (id: number) => {
  let response = await api.put(`/supplier/approve/${id}`);
  return response.data;
}
