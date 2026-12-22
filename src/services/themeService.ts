import api from './api';

export interface ConfigPayload {
  configs: Array<{
    name: string;
    value: string | number;
  }>;
}

const themeService = {
  getConfig: async () => {
    const response = await api.get('/portal/config');
    return response.data;
  },

  createConfig: async (data: ConfigPayload) => {
    const response = await api.post('/portal/config', data);
    return response.data;
  },

  uploadLogo: async (logoFile: any) => {
    const formData = new FormData();
    formData.append('logo', logoFile as any);

    const response = await api.post('/portal/logo', formData);
    return response.data;
  },

  getNotificationList: async (data: any) => {
    const response = await api.post('/notifications/list', data);
    return response.data;
  },
  getNotificationFilterList: async (data: any) => {
    const response = await api.post('/notifications/filter-list', data);
    return response.data;
  },

  createClientQR: async () => {
    const response = await api.post('/accounts/general/client-qr');
    return response.data;
  },
};

export default themeService;
