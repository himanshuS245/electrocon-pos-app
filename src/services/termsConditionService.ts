import API from './api';

export const getTermsConditionListByType = async (type: string) => {
  let response = await API.get(`/terms_and_conditions/getTerms?type=${type}`);
  return response?.data;
};

export const getTermsConditionPagination = async (data: any) => {
  const response = await API.post('/terms_and_conditions/list', data);
  return response?.data;
};

export const createTermsCondition = async (data: any) => {
  const response = await API.post('/terms_and_conditions', data);
  return response.data;
};

export const updateTermsCondition = async (id: number, data: any) => {
  const response = await API.put(`/terms_and_conditions/${id}`, data);
  return response.data;
};

export const getTermsConditionById = async (id: number) => {
  const response = await API.get(`/terms_and_conditions/${id}`);
  return response.data;
};

export const deleteTermsCondition = async (id: number) => {
  const response = await API.delete(`/terms_and_conditions/${id}`);
  return response.data;
};

export const getTermsByVendor = async (vendor_id: number) => {
  const response = await API.get(`/terms_and_conditions/vendor/${vendor_id}`);
  return response?.data;
};
