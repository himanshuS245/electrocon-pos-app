import api from "@services/api";

export const postEmailHistoryList = async (data: any) => {
    const response = await api.post(`/history/email/list`, data);
    return response.data;
};
