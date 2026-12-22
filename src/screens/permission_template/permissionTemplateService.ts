import api from '../../services/api';

export const permissionTemplateService = {
  getPermissionTemplatesPagination: async (payload: any) => {
    const response = await api.post('/permission_template/list', payload);
    return response.data;
  },

  getSinglePermissionTemplate: async (template_id: number | string) => {
    const response = await api.get(`/permission_template/${template_id}`);
    return response.data;
  },

  createPermissionTemplate: async (payload: any) => {
    const response = await api.post('/permission_template', payload);
    return response.data;
  },

  updatePermissionTemplate: async (template_id: number | string, payload: any) => {
    const response = await api.put(`/permission_template/${template_id}`, payload);
    return response.data;
  },

  activePermissionTemplate: async (template_id: number | string, payload: { is_active: number }) => {
    const response = await api.put(`/permission_template/active/${template_id}`, payload);
    return response.data;
  },

  deletePermissionTemplate: async (template_id: number | string) => {
    const response = await api.delete(`/permission_template/${template_id}`);
    return response.data;
  },

  getSuperAdminPermissions: async () => {
    const response = await api.get('/permission_template/super_admin_permissions');
    return response.data;
  },
};

export default permissionTemplateService;
