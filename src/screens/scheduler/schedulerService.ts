import api from '@services/api';

export const getSchedulerJobs = async () => {
  const response = await api.get('/scheduler');
  return response.data;
};

export const updateSchedulerJob = async (id: number | string, data: { cron_expression?: string; is_active?: boolean | number; settings?: any }) => {
  const response = await api.put(`/scheduler/${id}`, data);
  return response.data;
};

export const runSchedulerJobNow = async (id: number | string) => {
  const response = await api.post(`/scheduler/${id}/run-now`);
  return response.data;
};

export default {
  getSchedulerJobs,
  updateSchedulerJob,
  runSchedulerJobNow,
};
