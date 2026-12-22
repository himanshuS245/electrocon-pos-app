import api from "@services/api";

export const postSchedulerHistoryList = async (data: any) => {
    const response = await api.post(`/scheduler/runs/list`, data);
    return response.data;
};

export const getSchedulerJobs = async () => {
    const response = await api.get(`/scheduler`);
    return response.data;
};

export default {
    postSchedulerHistoryList,
    getSchedulerJobs,
};
