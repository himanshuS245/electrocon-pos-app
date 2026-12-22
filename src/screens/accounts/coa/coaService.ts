import api from '@services/api';

export const getAllAccountsAPI = async (company_id: string | number, status: string | number, fy_id?: string | number | null) => {
  let url = `/accounts/coa?company_id=${company_id}&status=${status}`;
  if (fy_id) {
    url += `&fy_id=${fy_id}`;
  }
  const response = await api.get(url);
  return response.data;
};

export const addAccountAPI = async (data: any) => {
  let response = await api.post(`/accounts/coa`, data);
  return response?.data;
};

export const updateAccountAPI = async (account_id: string | number, data: any) => {
  let response = await api.put(`/accounts/coa/${account_id}`, data);
  return response?.data;
};

export const getAccountsAPI = async (parent_id: string | number | null, company_id: string | number, fy_id?: string | number | null) => {
  let pid = parent_id == null ? 0 : parent_id;
  let url = `/accounts/coa/children/${pid}?company_id=${company_id}`;
  if (fy_id) {
    url += `&fy_id=${fy_id}`;
  }
  let response = await api.get(url);
  return response?.data;
};

export const disableAccountAPI = async (account_id: string | number) => {
  let response = await api.delete(`/accounts/coa/${account_id}`);
  return response?.data;
};

export const getSingleAccountAPI = async (account_id: string | number) => {
  let response = await api.get(`/accounts/coa/${account_id}`);
  return response?.data;
};

export const uploadCOAAccountExcel = async (company_id: string | number, data: any) => {
  let response = await api.post(`/accounts/coa/import-excel/${company_id}`, data, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
  return response?.data;
};


export const getPaymentList = async (data: any) => {
  let response = await api.post(`/accounts/payment_receipt/list`, data);
  return response?.data;
};

export const getPaymentReceiptByID = async (id: string | number) => {
  let response = await api.get(`/accounts/payment_receipt/${id}`);
  return response?.data;
};

export const addPayment = async (data: any) => {
  const isFormData = data instanceof FormData;
  let response = await api.post(`/accounts/payment_receipt`, data, {
    headers: isFormData ? { "Content-Type": "multipart/form-data" } : {}
  });
  return response?.data;
};

export const getPRStatus = async () => {
  let response = await api.get(`/accounts/payment_receipt/pr-status`);
  return response?.data;
};

export const deletePR = async (id: string | number) => {
  let response = await api.delete(`/accounts/payment_receipt/${id}`);
  return response?.data;
};

export const completePR = async (id: string | number) => {
  let response = await api.post(`/accounts/payment_receipt/paid/${id}`, {});
  return response?.data;
};

export const pendingCustomerAmount = async (id: string | number, company_id: string | number | null = null, store_id: string | number | null = null) => {
  let url = `/accounts/payment_receipt/pending/customer/${id}`;
  if (company_id) {
    url += `?company_id=${company_id}`;
  }
  if (store_id) {
    url += company_id ? `&store_id=${store_id}` : `?store_id=${store_id}`;
  }
  let response = await api.get(url);
  return response?.data;
};
//! customer payment history
export const customerPaymentHistory = async (id: string | number, company_id: string | number | null = null) => {
  let url = `/accounts/payment_receipt/payment/customer/${id}`;
  if (company_id) {
    url += `?company_id=${company_id}`;
  }
  let response = await api.get(url);
  return response?.data;
};

//! Vendor Payment History
export const vendorPaymentHistory = async (id: string | number, company_id: string | number | null = null) => {
  let url = `/accounts/payment_receipt/payment/vendor/${id}`;
  if (company_id) {
    url += `?company_id=${company_id}`;
  }
  let response = await api.get(url);
  return response?.data;
};

export const pendingVendorAmount = async (id: string | number, type: string, company_id: string | number | null = null, store_id: string | number | null = null) => {
  let url = `/accounts/payment_receipt/pending/vendor/${id}?type=${type}`;
  if (company_id) {
    url += `&company_id=${company_id}`;
  }
  if (store_id) {
    url += `&store_id=${store_id}`;
  }
  let response = await api.get(url);
  return response?.data;
};

export const updatePayment = async (id: string | number, data: any) => {
  let response = await api.put(`/accounts/payment_receipt/${id}`, data);
  return response?.data;
};

export const deleteCheque = async (upload_id: string | number) => {
  let response = await api.delete(`/accounts/payment_receipt/cheque/${upload_id}`);
  return response?.data;
};

