import api from '@services/api';

export interface ReminderPayload {
  title: string;
  message: string;
  remind_at: string;
  type: string;
  reference_id?: string | null;
  parent_id?: string | null;
  note?: string;
  assigned_users?: string[];
}

export const createReminderAPI = async (data: ReminderPayload) => {
  const response = await api.post(`/notifications/create/0`, data);
  return response.data;
};

export const getRemindersByReferenceAPI = async (reference_type: string, reference_id: string) => {
  const response = await api.get(`/notifications/reminders?reference_type=${reference_type}&reference_id=${reference_id}`);
  return response.data;
};

export const deleteReminderAPI = async (notification_id: string) => {
  const response = await api.delete(`/notifications/delete/${notification_id}`);
  return response.data;
};

export const updateReminderAPI = async (notification_id: string, payload: Partial<ReminderPayload>) => {
  const response = await api.post(`/notifications/create/${notification_id}`, payload);
  return response.data;
};

export const completeNotificationAPI = async (id: number, payload: { note: string; status: 'completed' }) => {
  const response = await api.put(`/notifications/seen/${id}`, payload);
  return response.data;
};

// follow-ups stamped by the FOLLOW_UP_POPUP scheduler job since the previous poll
export const getFollowUpPopupsAPI = async (since?: string | null) => {
  const response = await api.get(`/notifications/popups`, { params: since ? { since } : {} });
  return response.data;
};

const reminderService = {
  createReminderAPI,
  getRemindersByReferenceAPI,
  deleteReminderAPI,
  updateReminderAPI,
  completeNotificationAPI,
};

export default reminderService;
