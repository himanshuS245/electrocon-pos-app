import { api as API } from '@/src/services';

export const getProjectQuotationStatus = async () => {
    const response = await API.get(`/project-quotation/status`);
    return response?.data;
};

export const getApprovedProjectsForQuotation = async (companyId?: string) => {
    const qs = companyId ? `?company_id=${encodeURIComponent(companyId)}` : '';
    const response = await API.get(`/project-quotation/approved-projects${qs}`);
    return response?.data;
};

export const getProjectQuotationsList = async (payload: any) => {
    const response = await API.post(`/project-quotation/list`, payload);
    return response?.data;
};

export const getProjectQuotationById = async (quotationId: string) => {
    const response = await API.get(`/project-quotation/${quotationId}`);
    return response?.data;
};

export const createProjectQuotation = async (payload: any) => {
    const response = await API.post(`/project-quotation/create`, payload);
    return response?.data;
};

export const updateProjectQuotation = async (quotationId: string, payload: any) => {
    const response = await API.put(`/project-quotation/${quotationId}`, payload);
    return response?.data;
};

export const deleteProjectQuotation = async (quotationId: string) => {
    const response = await API.delete(`/project-quotation/${quotationId}`);
    return response?.data;
};

export const sendProjectQuotation = async (quotationId: string) => {
    const response = await API.post(`/project-quotation/${quotationId}/send`);
    return response?.data;
};

export const approveProjectQuotation = async (quotationId: string) => {
    const response = await API.post(`/project-quotation/${quotationId}/approve`);
    return response?.data;
};

export const rejectProjectQuotation = async (quotationId: string) => {
    const response = await API.post(`/project-quotation/${quotationId}/reject`);
    return response?.data;
};

export const getProjectQuotationActivityList = async (payload: {
    project_quotation_id: string;
    pageSize?: number;
    pageIndex?: number;
    searchValue?: string;
}) => {
    const response = await API.post(`/project-quotation/activity/list`, payload);
    return response?.data;
};
