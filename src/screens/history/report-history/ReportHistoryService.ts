import api from "@services/api";

export const createReportTicket = async (data: any) => {
    const response = await api.post(`/report_ticket/`, data);
    return response.data;
};

export const getReportHistoryList = async (data: any) => {
    const response = await api.post(`/report_ticket/list`, data);
    return response.data;
};

export const getReportTicketStatus = async () => {
    const response = await api.get(`/report_ticket/status`);
    return response.data;
};

export const updateReportTicket = async ({ ticket_id, rt_status_id }: { ticket_id: number; rt_status_id: number }) => {
    const response = await api.put(`/report_ticket/${ticket_id}`, { rt_status_id });
    return response.data;
};

export const deleteReportTicket = async (ticket_id: number) => {
    const response = await api.delete(`/report_ticket/${ticket_id}`);
    return response.data;
};

export const getReportActivityList = async (data: any) => {
    const response = await api.post(`/report_ticket/activity`, data);
    return response.data;
};
