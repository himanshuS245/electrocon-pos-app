import api from '@services/api';

export const createQuotation = async (data: any) => {
    const response = await api.post(`/quotation`, data);
    return response.data;
};

export const getQuotation = async () => {
    const response = await api.get(`/quotation`);
    return response.data;
};

export const getQuotationList = async (data: any) => {
    const response = await api.post(`/quotation/list`, data);
    return response.data;
};

export const deleteQuotation = async (quotation_id: string) => {
    const response = await api.delete(`/quotation/${quotation_id}`);
    return response.data;
};

export const quotationDetails = async (quotation_id: string) => {
    const response = await api.get(`/quotation/${quotation_id}`);
    return response.data;
};

export const quotationItems = async (quotation_id: string) => {
    const response = await api.get(`/quotation/items/${quotation_id}`);
    return response.data;
};

export const deleteQuotationItem = async (quotation_item_id: string) => {
    const response = await api.delete(`/quotation/quotation_item/${quotation_item_id}`);
    return response.data;
};

export const saveQuotation = async (quotation_id: string, data: any) => {
    const response = await api.post(`/quotation/quotation-items/${quotation_id}`, data);
    return response.data;
};

export const cancelQuotation = async (quotation_id: string, data: any) => {
    const response = await api.post(`/quotation/cancel/${quotation_id}`, data || {});
    return response.data;
};

export const getQuotationStatusApi = async () => {
    const response = await api.get(`/quotation/status`);
    return response?.data;
};

export const addQuotationStatusApi = async (data: any) => {
    const response = await api.post(`/quotation/quotation-status`, data);
    return response?.data;
};

export const updateQuotationStatusConfigApi = async (qt_status_id: string, data: any) => {
    const response = await api.put(`/quotation/quotation-status/${qt_status_id}`, data);
    return response?.data;
};

export const deleteQuotationStatusConfigApi = async (qt_status_id: string) => {
    const response = await api.delete(`/quotation/quotation-status/${qt_status_id}`);
    return response?.data;
};

export const getStatusListApi = async (company_id: string) => {
    const response = await api.get(`/quotation/quotation-status/${company_id}`);
    return response?.data;
};

export const updateStatusSequence = async (data: any) => {
    const response = await api.put(`/quotation/quotation-status/sequence/update`, data);
    return response?.data;
};

export const updateQuotationStatusApi = async (quotation_id: string, data: any) => {
    const response = await api.put(`/quotation/status/${quotation_id}`, data);
    return response?.data;
};

export const addQuotationReason = async (data: any) => {
    const response = await api.post(`/quotation/cancel/${data.id}?qt_status_id=${data.qt_status_id}`, data);
    return response?.data;
};

export const convertQuotation = async (quotation_id: string, data: any) => {
    const response = await api.put(`/quotation/convert/${quotation_id}`, data);
    return response?.data;
};

export const updateQuotationAPI = async (quotation_id: string, data: any) => {
    const response = await api.put(`/quotation/${quotation_id}`, data);
    return response.data;
};

export const searchQuotationProducts = async (params: any) => {
    const response = await api.get(`/quotation/search`, { params });
    return response.data;
};

export const quotationOneShot = async (data: any) => {
    const response = await api.post(`/quotation/quotation-one-shot`, data);
    return response.data;
};

export const quotationConvertToPo = async (id: string, data: any) => {
    const response = await api.put(`/quotation/convert/${id}`, data);
    return response.data;
};


