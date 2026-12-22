import api from '@services/api';

export const getInquiry = async () => {
  let response = await api.get(`/inquiry`);
  return response.data;
};

export const getInquiryList = async (data: any) => {
  let response = await api.post(`/inquiry/list`, data);
  return response.data;
};

export const createInquiry = async (data: any) => {
  let response = await api.post(`/inquiry`, data);
  return response.data;
};


export const deleteInquiry = async (id: string) => {
  let response = await api.delete(`/inquiry/${id}`);
  return response.data;
};

export const inquiryDetails = async (id: string) => {
  let response = await api.get(`/inquiry/${id}`);
  return response.data;
}

export const inquiryItems = async (id: string) => {
  let response = await api.get(`/inquiry/items/${id}`);
  return response.data;
}

export const deleteInquiryItem = async (inquiry_item_id: string) => {
  let response = await api.delete(`/inquiry/inquiry_item/${inquiry_item_id}`);
  return response.data;
}

export const saveInquiry = async (id: string, data: any) => {
  let response = await api.post(`/inquiry/inquiry-items/${id}`, data);
  return response.data;
}

export const cancelInquiry = async (id: string, data: any) => {
  const { in_status_id, cancel_reason } = data;
  const response = await api.post(`/inquiry/cancel/${id}?in_status_id=${in_status_id}`, {
    cancel_reason
  });
  return response.data;
};


export const saveInquirySummary = async (id: string, data: any) => {
  let response = await api.post(`/inquiry/summary/${id}`, data);
  return response.data;
}

export const completeInquiry = async (id: string) => {
  let response = await api.post(`/inquiry/complete/${id}`, {});
  return response.data;
}

export const getInquiryStatusApi = async () => {
  let response = await api.get(`/inquiry/status`);
  return response?.data;
};

export const inquiryToSo = async (inq_id: string, data: any) => {
  let response = await api.put(`/inquiry/convert/${inq_id}`, data);
  return response?.data;
};

export const updateInquiryAPI = async (inquiry_id: string, data: any) => {
  let response = await api.put(`/inquiry/${inquiry_id}`, data);
  return response.data;
};

export const addStatusApi = async (data: any) => {
  let response = await api.post(`/inquiry/inquiry-status`, data);
  return response?.data;
}

export const updateStatusApi = async (id: string, data: any) => {
  let response = await api.put(`/inquiry/inquiry-status/${id}`, data);
  return response?.data;
}

export const deleteStatusApi = async (id: string) => {
  let response = await api.delete(`/inquiry/inquiry-status/${id}`);
  return response?.data;
}

export const getStatusListApi = async (company_id: string) => {
  let response = await api.get(`/inquiry/inquiry-status/${company_id}`);
  return response?.data;
}

export const updateStatusSequence = async (data: any) => {
  let response = await api.put(`/inquiry/inquiry-status/sequence/update`, data);
  return response?.data;
}

export const updateInquiryStatus = async (inq_id: string, data: any) => {
  let response = await api.put(`/inquiry/status/${inq_id}`, data);
  return response?.data;
}

