import { api as API } from "@/src/services";

export const getProjectStatus = async () => {
    const response = await API.get(`/project/status`);
    return response?.data;
};

export const getProjectsList = async (payload: any) => {
    const response = await API.post(`/project/list`, payload);
    return response?.data;
};

export const getProjectById = async (projectId: string) => {
    const response = await API.get(`/project/${projectId}`);
    return response?.data;
};

export const createProject = async (payload: any) => {
    const response = await API.post(`/project/create`, payload);
    return response?.data;
};

export const updateProject = async (projectId: string, payload: any) => {
    const response = await API.put(`/project/${projectId}`, payload);
    return response?.data;
};

export const deleteProject = async (projectId: string) => {
    const response = await API.delete(`/project/${projectId}`);
    return response?.data;
};

export const deleteProjectItem = async (projectItemId: string) => {
    const response = await API.delete(`/project/item/${projectItemId}`);
    return response?.data;
};

export const approveProject = async (projectId: string) => {
    const response = await API.post(`/project/${projectId}/approve`);
    return response?.data;
};

export const rejectProject = async (projectId: string) => {
    const response = await API.post(`/project/${projectId}/reject`);
    return response?.data;
};

export const getProjectActivityList = async (payload: {
    project_id: string;
    pageSize?: number;
    pageIndex?: number;
    searchValue?: string;
}) => {
    const response = await API.post(`/project/activity/list`, payload);
    return response?.data;
};

export const getCustomerAddressesByCustomer = async (customerId: string) => {
    const response = await API.get(`/customer/address/${customerId}`);
    return response?.data;
};
