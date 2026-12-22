import axios, { AxiosError, AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import axiosRetry from 'axios-retry';
import { StorageService, StorageKeys } from './storage';
import { Utils } from '../constants/utils';
import { router } from 'expo-router';

/**
 * Enterprise API Layer for SimpliPOS
 * Handles: Base configuration, Retries, and Auth Interceptors
 */
const api: AxiosInstance = axios.create({
  // Use environment variables for the API URL
  baseURL: process.env.EXPO_PUBLIC_API_URL || '',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

/**
 * Reliability: Retry strategy for transient network failures
 */
// axiosRetry(api, {
//   retries: 3,
//   retryDelay: axiosRetry.exponentialDelay,
//   retryCondition: (error) => {
//     // Check if it's a 500 error - usually these shouldn't be retried as they aren't transient
//     if (error.response?.status === 500) return false;
//     return axiosRetry.isNetworkOrIdempotentRequestError(error) || error.code === 'ECONNABORTED';
//   },
// });

/**
 * Request Interceptor: Transparent Auth Token injection
 */
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await StorageService.getItem(StorageKeys.AUTH_TOKEN);
    if (token && config.headers) {
      config.headers.auth = token;
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

/**
 * Response Interceptor: Global Error and 401 (Unauthorized) handling
 */
api.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  async (error: AxiosError) => {
    // 401 Unauthorized handling (Global Session Management)
    if (error.response?.status === 401) {
      await Utils.clearAuthData();
      const { store } = await import('@store');
      const { logout } = await import('@/src/screens/auth/authSlice');
      store.dispatch(logout());
      router.replace('/(auth)/login');
    }

    if (error.response && error.response.data) {
      return Promise.reject(error.response.data);
    }

    return Promise.reject(error.message || 'An unknown error occurred');
  }
);

export default api;
