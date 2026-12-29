import { api as API } from '@/src/services';

export const getBomTemplatesList = async (payload: any) => {
    const response = await API.post(`/bom-template/list`, payload);
    return response?.data;
};

export const getBomTemplateById = async (bomTemplateId: string) => {
    const response = await API.get(`/bom-template/${bomTemplateId}`);
    return response?.data;
};

export const createBomTemplate = async (payload: any) => {
    const response = await API.post(`/bom-template/create`, payload);
    return response?.data;
};

export const updateBomTemplate = async (bomTemplateId: string, payload: any) => {
    const response = await API.put(`/bom-template/${bomTemplateId}`, payload);
    return response?.data;
};

export const deleteBomTemplate = async (bomTemplateId: string) => {
    const response = await API.delete(`/bom-template/${bomTemplateId}`);
    return response?.data;
};
