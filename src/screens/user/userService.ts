import api from '@services/api';

const userService = {
  getUsers: async (data: any) => {
    const response = await api.post('/user/list', data);
    return response.data;
  },

  getUserById: async (id: number | string) => {
    const response = await api.get(`/user/${id}`);
    return response.data;
  },

  createUser: async (data: any) => {
    const response = await api.post('/user', data);
    return response.data;
  },

  updateUser: async (id: number | string, data: any) => {
    const response = await api.put(`/user/${id}`, data);
    return response.data;
  },

  deleteUser: async (id: number | string) => {
    const response = await api.delete(`/user/${id}`);
    return response.data;
  },

  activeUser: async (data: { user_id: number | string; is_active: number }) => {
    const response = await api.put(`/user/active/${data.user_id}`, { is_active: data.is_active });
    return response.data;
  },

  lockUser: async (data: { user_id: number | string; is_lock: number }) => {
    const response = await api.put(`/user/lock/${data.user_id}`, { is_lock: data.is_lock });
    return response.data;
  },

  getRoles: async () => {
    const response = await api.get('/role_client');
    return response.data;
  },

  getStores: async () => {
    const response = await api.get('/store');
    return response.data;
  },

  getPermissionTemplates: async () => {
    const response = await api.get('/permission_template');
    return response.data;
  },

  getUsersDropdown: async () => {
    const response = await api.get('/user');
    return response.data;
  },

  getSalespersons: async () => {
    const response = await api.get('/user/salespersons');
    return response.data;
  },

  getDefaultCompany: async () => {
    const response = await api.get('/user/userCompanies');
    return response.data;
  },

  setDefaultCompany: async (companyId: number) => {
    const response = await api.put('/user/defaultCompany', { company_id: companyId });
    return response.data;
  },

  setUserLanguage: async (data: { language: string }) => {
    const response = await api.post('/user/language', data);
    return response.data;
  },

  updateUserProfile: async (data: any) => {
    const response = await api.put('/user/update/profile', data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  uploadUserProfileLogo: async (data: any) => {
    const response = await api.post('/user/upload-logo', data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  getGridConfiguration: async (gridName: string) => {
    const response = await api.get(`/user/gridConfig/${gridName}`);
    return response.data;
  },

  saveGridConfiguration: async (data: any) => {
    const response = await api.post('/user/gridConfig', data);
    return response.data;
  },

  getCompaniesWithStores: async () => {
    const response = await api.get('/companies/companyWithStore');
    return response.data;
  },


  FileUpload: async (data: any) => {
    let response = await api.post(`/upload`, data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response?.data;
  },

  getFiles: async (data: any) => {
    let response = await api.get(`/upload/${data.type}/${data.id}`);
    return response?.data;
  },

  fileDelete: async (id: any) => {
    let response = await api.delete(`/upload/${id}`);
    return response?.data;
  },
};

export default userService;
