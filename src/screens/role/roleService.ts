import API from '@/src/services/api';

const roleService = {
  getRoleListPagination: async (data: any) => {
    const response = await API.post('/role_client/list', data);
    return response.data;
  },
  getRoles: async () => {
    const response = await API.get('/role_client');
    return response.data;
  },
  addRole: async (data: any) => {
    const response = await API.post('/role_client', data);
    return response.data;
  },
  updateRole: async (id: number, data: any) => {
    const response = await API.put(`/role_client/${id}`, data);
    return response.data;
  },
  deleteRole: async (id: number) => {
    const response = await API.delete(`/role_client/${id}`);
    return response.data;
  },
  getSingleRole: async (id: number) => {
    const response = await API.get(`/role_client/${id}`);
    return response.data;
  },
};

export default roleService;
