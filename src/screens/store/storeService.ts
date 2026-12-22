import api from '@services/api';

export const getStore = async (userId?: number, forceAll = false) => {
  let url = `/store`;
  if (!forceAll && userId) {
    url += `?user_id=${userId}`;
  }
  const response = await api.get(url);
  return response?.data;
};

export const getStorePagi = async (data: any) => {
  let response = await api.post(`/store/list`, data);
  return response?.data;
};

export const createStore = async (data: any) => {
  let response = await api.post(`/store`, data);
  return response.data;
};

export const deleteStore = async (id: number | string) => {
  let response = await api.delete(`/store/${id}`);
  return response.data;
}

export const singleStore = async (id: number | string) => {
  let response = await api.get(`/store/${id}`);
  return response.data;
}

export const updateStore = async (id: number | string, data: any) => {
  let response = await api.put(`/store/${id}`, data);
  return response.data;
}

export const getStoreLocations = async () => {
  let response = await api.get(`/store_location`);
  return response?.data;
};

export const getStoreLocationById = async (location_id: number | string) => {
  let response = await api.get(`/store_location/${location_id}`);
  return response?.data;
};

export const getStoreLocationList = async (data: any) => {
  let response = await api.post(`/store_location/list`, data);
  return response?.data;
};

export const createStoreLocation = async (data: any) => {
  let response = await api.post(`/store_location`, data);
  return response?.data;
};

export const updateStoreLocation = async (id: number | string, data: any) => {
  let response = await api.put(`/store_location/${id}`, data);
  return response?.data;
};

export const deleteStoreLocation = async (id: number | string) => {
  let response = await api.delete(`/store_location/${id}`);
  return response?.data;
};

export const getStoreWithLocationByIdApi = async (id: number | string, isAll = false) => {
  let url = `/store/location/${id}`;
  if (isAll) {
    url += `?all_location=true`;
  }
  let response = await api.get(url);
  return response?.data;
};

export const activeStoreApi = async ({ store_id, is_active }: { store_id: number | string, is_active: number }) => {
  const response = await api.put(`/store/active/${store_id}`, { is_active });
  return response.data;
};

export const defaultStoreApi = async (data: any) => {
  const response = await api.put(`/store_location/default`, data);
  return response.data;
};
