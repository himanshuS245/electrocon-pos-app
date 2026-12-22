import api from "@services/api";

export const getStorageUsageAPI = async () => {
    const response = await api.get(`/history/storage-usage`);
    return response.data;
};
