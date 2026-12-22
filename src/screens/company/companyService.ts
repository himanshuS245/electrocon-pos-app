import api from '@services/api';
export const getAllCompanyDueIntervalsAPI = async () => {
  const response = await api.get('/companies/due-intervals');
  return response.data;
};

export const getCompany = async () => {
  let response = await api.get(`/companies`);
  return response?.data;
};

export const getCompanyWithStore = async () => {
  let response = await api.get(`/companies/companyWithStore`);
  return response?.data;
};

export const getCompanyPagi = async (data: any) => {
  let response = await api.post(`/companies/list`, data);
  return response?.data;
};

export const createCompany = async (data: any) => {
  let response = await api.post(`/companies`, data);
  return response.data;
};

export const deleteCompany = async (id: number | string) => {
  let response = await api.delete(`/companies/${id}`);
  return response.data;
}

export const singleCompany = async (id: number | string) => {
  let response = await api.get(`/companies/${id}`);
  return response.data;
}

export const updateComapny = async (id: number | string, data: any) => {
  let response = await api.put(`/companies/${id}`, data);
  return response.data;
}

export const activeCompanyApi = async ({ company_id, is_active }: { company_id: number | string, is_active: boolean }) => {
  const response = await api.put(`/companies/active/${company_id}`, { is_active });
  return response.data;
};

export const getCompanySettings = async (id: number | string) => {
  const response = await api.get(`/companies/settings/${id}`);
  return response.data;
}

export const updateCompanySettings = async (data: any) => {
  const response = await api.put(`/companies/settings/${data.company_id}`, data);
  return response.data;
}

export const createBankApi = async (data: any) => {
  let response = await api.post(`/accounts/general/bank`, data);
  return response.data;
};

export const getBanksApi = async (company_id: number | string) => {
  let response = await api.get(`/accounts/general/bank/${company_id}`);
  return response.data;
};

export const updateBankApi = async (bank_id: number | string, data: any) => {
  let response = await api.put(`/accounts/general/bank/${bank_id}`, data);
  return response.data;
};

export const deleteBankApi = async (bank_id: number | string) => {
  let response = await api.delete(`/accounts/general/bank/${bank_id}`);
  return response.data;
};

export const createClientQrApi = async (data: any) => {
  let response = await api.post(`/accounts/general/client-qr`, data);
  return response.data;
};

//! Invoice Template Service
export const getInvoiceTemplate = async (company_id: number | string) => {
  let response = await api.get(`/receipt/settings/invoice-template/${company_id}`);
  return response.data;
};
export const getAllInvoiceTemplates = async () => {
  let response = await api.get(`/receipt/settings/invoice-template/0`);
  return response.data;
};
export const updateInvoiceTemplate = async (data: any) => {
  let response = await api.put(`/companies/settings/invoice-template/${data?.company_id}`, data);
  return response.data;
};

export const getValidationSettings = async (company_id: number | string) => {
  let response = await api.get(`/companies/validation-settings/${company_id}`);
  return response.data;
};

export const updateValidationSettings = async (data: any) => {
  let response = await api.put(`/companies/validation-settings/${data.company_id}`, { settings: data.settings });
  return response.data;
};


// Message (WhatsApp) + Email Settings: switches + templates per company
export const getMessageSettings = async (company_id: number | string) => {
  const response = await api.get(`/companies/message-settings/${company_id}`);
  return response.data;
};

export const updateMessageSettings = async (company_id: number | string, data: { audiences: any; events: any[] }) => {
  const response = await api.put(`/companies/message-settings/${company_id}`, data);
  return response.data;
};
