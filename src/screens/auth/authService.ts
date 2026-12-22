import api from '@services/api';

export interface LoginResponse {
  token: string;
  user: any;
  companiesList?: any[];
  max_login_reached?: boolean;
  is_web?: boolean;
  sessions?: any[];
  max_web_login_count?: number;
  max_app_login_count?: number;
}

export interface AuthApiResponse<T> {
  data: T;
  message?: string;
  status: number;
}

const authService = {
  login: async (data: any): Promise<AuthApiResponse<LoginResponse>> => {
    const res = await api.post('/authentication/login', data);
    return res.data;
  },

  sendOtp: async (data: { email: string }): Promise<AuthApiResponse<any>> => {
    const res = await api.post('/authentication/send-otp', data);
    return res.data;
  },

  verifyOtp: async (data: { email: string; otp: string; user_native: any }): Promise<AuthApiResponse<LoginResponse>> => {
    const res = await api.post('/authentication/verify-otp', data);
    return res.data;
  },

  forgotPassword: async (data: { email: string }): Promise<AuthApiResponse<any>> => {
    const res = await api.put('/authentication/forget_password', data);
    return res.data;
  },

  verifyToken: async (token: string): Promise<AuthApiResponse<{ email: string }>> => {
    const res = await api.get(`/authentication/verify_token?token=${token}`);
    return res.data;
  },

  resetPassword: async (data: any): Promise<AuthApiResponse<any>> => {
    const res = await api.put('/authentication/reset_password', data);
    return res.data;
  },

  setDefaultCompany: async (data: { company_id: number; token: string }): Promise<AuthApiResponse<any>> => {
    const res = await api.put(
      '/user/defaultCompany',
      { company_id: data.company_id },
      { headers: { auth: data.token } }
    );
    return res.data;
  },

  getProfile: async (): Promise<AuthApiResponse<any>> => {
    const res = await api.get('/authentication/profile');
    return res.data;
  },

  changePassword: async (data: any): Promise<AuthApiResponse<any>> => {
    const res = await api.put('/authentication/change-password', data);
    return res.data;
  },

  getSessions: async (userId: number | string): Promise<AuthApiResponse<any>> => {
    const res = await api.get(`/authentication/sessions/${userId}`);
    return res.data;
  },

  logoutSessions: async (accesstoken_ids: string[]): Promise<AuthApiResponse<any>> => {
    const res = await api.delete('/authentication/sessions', { data: { accesstoken_ids } });
    return res.data;
  },

  updateLoginLimits: async (data: { user_id: number | string; max_web_login_count: number; max_app_login_count: number }): Promise<AuthApiResponse<any>> => {
    const res = await api.put('/authentication/sessions/limits', data);
    return res.data;
  },

  logoutCurrent: async (): Promise<AuthApiResponse<any>> => {
    const res = await api.post('/authentication/logout');
    return res.data;
  }
};

export default authService;
