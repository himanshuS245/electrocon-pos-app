import api from '@services/api';

export const getFinancialYearsPagi = async (data: any) => {
  const response = await api.post(`/financial_year/list`, data);
  return response?.data;
};

export const getSingleFinancialYear = async (id: number | string) => {
  const response = await api.get(`/financial_year/${id}`);
  return response?.data;
};

export const createFinancialYear = async (data: any) => {
  const response = await api.post(`/financial_year`, data);
  return response?.data;
};

export const updateFinancialYear = async (id: number | string, data: any) => {
  const response = await api.put(`/financial_year/${id}`, data);
  return response?.data;
};

export const deleteFinancialYear = async (id: number | string) => {
  const response = await api.delete(`/financial_year/${id}`);
  return response?.data;
};

export const activateFinancialYear = async (id: number | string) => {
  const response = await api.put(`/financial_year/${id}/activate`);
  return response?.data;
};

export const closeFinancialYear = async (id: number | string) => {
  const response = await api.put(`/financial_year/${id}/close`);
  return response?.data;
};

export const getFinancialYearDropdown = async () => {
  const response = await api.get(`/financial_year/dropdown`);
  return response?.data;
};

const financialYearService = {
  getFinancialYearsPagi,
  getSingleFinancialYear,
  getFinancialYearDropdown,
  createFinancialYear,
  updateFinancialYear,
  deleteFinancialYear,
  activateFinancialYear,
  closeFinancialYear,
};

export default financialYearService;
