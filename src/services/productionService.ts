import { api as API } from '@/src/services';

export const getReservedBomsForProduction = async (params: { store_id?: string; company_id?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.store_id) qs.append('store_id', params.store_id);
    if (params.company_id) qs.append('company_id', params.company_id);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const response = await API.get(`/production/reserved-boms${suffix}`);
    return response?.data;
};

export const getBomLoadDataForProduction = async (bomId: string) => {
    const response = await API.get(`/production/from-bom/${bomId}`);
    return response?.data;
};

export const getProductionsList = async (payload: any) => {
    const response = await API.post(`/production/list`, payload);
    return response?.data;
};

export const getProductionById = async (productionId: string) => {
    const response = await API.get(`/production/${productionId}`);
    return response?.data;
};

export const createProduction = async (payload: any) => {
    const response = await API.post(`/production/create`, payload);
    return response?.data;
};

export const updateProduction = async (productionId: string, payload: any) => {
    const response = await API.put(`/production/${productionId}`, payload);
    return response?.data;
};

export const deleteProduction = async (productionId: string) => {
    const response = await API.delete(`/production/${productionId}`);
    return response?.data;
};

export const completeProduction = async (productionId: string, payload: { release_remaining_bom?: boolean } = {}) => {
    const response = await API.post(`/production/${productionId}/complete`, payload);
    return response?.data;
};
