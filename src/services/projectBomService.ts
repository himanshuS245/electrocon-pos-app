import { api as API } from '@/src/services';

export const getBomStatus = async () => {
    const response = await API.get(`/project-bom/status`);
    return response?.data;
};

export const getEligibleProjectsForBom = async (companyId?: string) => {
    const qs = companyId ? `?company_id=${encodeURIComponent(companyId)}` : '';
    const response = await API.get(`/project-bom/eligible-projects${qs}`);
    return response?.data;
};

export const checkBomStockAvailability = async (items: any[]) => {
    const response = await API.post(`/project-bom/stock-availability`, { items });
    return response?.data;
};

export const getProjectBomsList = async (payload: any) => {
    const response = await API.post(`/project-bom/list`, payload);
    return response?.data;
};

export const getProjectBomById = async (bomId: string) => {
    const response = await API.get(`/project-bom/${bomId}`);
    return response?.data;
};

export const createProjectBom = async (payload: any) => {
    const response = await API.post(`/project-bom/create`, payload);
    return response?.data;
};

export const updateProjectBom = async (bomId: string, payload: any) => {
    const response = await API.put(`/project-bom/${bomId}`, payload);
    return response?.data;
};

export const deleteProjectBom = async (bomId: string) => {
    const response = await API.delete(`/project-bom/${bomId}`);
    return response?.data;
};

export const finalizeProjectBom = async (bomId: string) => {
    const response = await API.post(`/project-bom/${bomId}/finalize`);
    return response?.data;
};

export const reopenProjectBom = async (bomId: string) => {
    const response = await API.post(`/project-bom/${bomId}/reopen`);
    return response?.data;
};

export const reserveProjectBom = async (bomId: string) => {
    const response = await API.post(`/project-bom/${bomId}/reserve`);
    return response?.data;
};

export const getBomActivityList = async (payload: {
    bom_id: string;
    pageSize?: number;
    pageIndex?: number;
    searchValue?: string;
}) => {
    const response = await API.post(`/project-bom/activity/list`, payload);
    return response?.data;
};

export const getTemplatesForProjectBom = async (params: { company_id?: string; project_id?: string } = {}) => {
    const queryParts: string[] = [];
    if (params.company_id) queryParts.push(`company_id=${encodeURIComponent(params.company_id)}`);
    if (params.project_id) queryParts.push(`project_id=${encodeURIComponent(params.project_id)}`);
    const query = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
    const response = await API.get(`/project-bom/templates${query}`);
    return response?.data;
};

export const applyBomTemplateToStore = async (payload: {
    bom_template_id: string;
    store_id: string;
    qty: number;
}) => {
    const response = await API.post(`/project-bom/apply-template`, payload);
    return response?.data;
};
