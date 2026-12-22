import api from '@services/api';

export const postLocationsAPI = async (data: any) => {
  let response = await api.post(`/locations`, data);
  return response?.data;
};

export const getLocationsAPI = async (parent_location_id: string, store_id: string) => {
  let response = await api.get(`/locations/${parent_location_id}?store_id=${store_id}`);
  return response?.data;
};

export const getFullLocation = async (id: string) => {
  let response = await api.get(`/locations/getLocationFullPath/${id}`);
  return response?.data;
};
export const importLocationApi = async (data: any) => {
  let response = await api.post(`/locations/import-location`, data, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response?.data;
};

export const deleteLocationAPI = async (id: string) => {
  let response = await api.delete(`/locations/${id}`);
  return response?.data;
};