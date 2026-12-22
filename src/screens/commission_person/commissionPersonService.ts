import { api as API } from "@/src/services";

// ── Pagination list ──────────────────────────────────────────────────────────
export const getCommissionPersonsPagi = async (data: any) => {
    const response = await API.post(`/commission_person/list`, data);
    return response?.data;
};

// ── Active dropdown list ──────────────────────────────────────────────────────
export const getActiveCommissionPersonsAPI = async (company_id?: string | number) => {
    const query = company_id ? `?company_id=${company_id}` : '';
    const response = await API.get(`/customer/commission/active${query}`);
    return response?.data;
};

// ── CRUD ──────────────────────────────────────────────────────────────────────
export const createCommissionPersonAPI = async (data: any) => {
    const response = await API.post(`/commission_person`, data);
    return response?.data;
};

export const updateCommissionPersonAPI = async (id: string | number, data: any) => {
    const response = await API.put(`/commission_person/${id}`, data);
    return response?.data;
};

export const deleteCommissionPersonAPI = async (id: string | number) => {
    const response = await API.delete(`/commission_person/${id}`);
    return response?.data;
};

export const getCommissionPersonByIdAPI = async (id: string | number) => {
    const response = await API.get(`/commission_person/${id}`);
    return response?.data;
};

// ── Report APIs ───────────────────────────────────────────────────────────────
export const getCommissionPersonReportListAPI = async (data: any) => {
    const response = await API.post(`/commission_person/report/list`, data);
    return response?.data;
};

export const getCommissionPersonReportSummaryAPI = async (data: any) => {
    const response = await API.post(`/commission_person/report/summary`, data);
    return response?.data;
};

export const getCommissionPersonReportHistoryAPI = async (data: any) => {
    const response = await API.post(`/commission_person/report/history`, data);
    return response?.data;
};

export const getCommissionPersonCompanyBreakdownAPI = async (data: any) => {
    const response = await API.post(`/commission_person/report/company-breakdown`, data);
    return response?.data;
};
