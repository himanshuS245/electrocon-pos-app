import api from "@services/api";

export const postLoginHistoryList = async (data: any) => {
    const response = await api.post(`/history/login/list`, data);
    return response.data;
};

