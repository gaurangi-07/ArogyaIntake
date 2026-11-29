import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const API_URL_STORAGE_KEY = '@hdims_api_url';

// Default LAN host for physical mobile APK builds; localhost on web
export const DEFAULT_API_BASE_URL =
  Platform.OS === 'web'
    ? 'http://localhost:5001/api'
    : 'http://11.6.1.156:5001/api';

let currentBaseUrl = DEFAULT_API_BASE_URL;

export const getCurrentApiBaseUrl = () => currentBaseUrl;

export const setApiBaseUrl = async (newUrl) => {
  const cleaned = (newUrl || '').trim().replace(/\/+$/, '');
  const finalUrl = cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
  currentBaseUrl = finalUrl;
  api.defaults.baseURL = finalUrl;
  await AsyncStorage.setItem(API_URL_STORAGE_KEY, finalUrl);
  return finalUrl;
};

export const loadStoredApiBaseUrl = async () => {
  try {
    const saved = await AsyncStorage.getItem(API_URL_STORAGE_KEY);
    if (saved) {
      currentBaseUrl = saved;
      api.defaults.baseURL = saved;
    }
  } catch (e) {
    // keep default
  }
  return currentBaseUrl;
};

const api = axios.create({
  baseURL: DEFAULT_API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token & stored base URL
api.interceptors.request.use(
  async (config) => {
    try {
      const savedUrl = await AsyncStorage.getItem(API_URL_STORAGE_KEY);
      if (savedUrl) {
        config.baseURL = savedUrl;
      }
      const token = await AsyncStorage.getItem('@hdims_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      console.warn('Failed to get token from storage', e);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response && error.response.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      await AsyncStorage.removeItem('@hdims_token');
      await AsyncStorage.removeItem('@hdims_user');
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (credentials) => api.post('/auth/login', credentials),
  getProfile: () => api.get('/auth/profile'),
  changePassword: (data) => api.post('/auth/change-password', data),
};

export const reportApi = {
  create: (data) => api.post('/reports', data),
  getAll: (params) => api.get('/reports', { params }),
  getById: (id) => api.get(`/reports/${id}`),
  update: (id, data) => api.put(`/reports/${id}`, data),
  submit: (id) => api.post(`/reports/${id}/submit`),
};

export const approvalApi = {
  getPending: () => api.get('/approvals/pending'),
  approve: (id, data) => api.post(`/approvals/${id}/approve`, data),
  reject: (id, data) => api.post(`/approvals/${id}/reject`, data),
};

export const dashboardApi = {
  getHospital: () => api.get('/dashboard/hospital'),
  getDistrict: (params) => api.get('/dashboard/district', { params }),
  getAdmin: (params) => api.get('/dashboard/admin', { params }),
};

export const hospitalApi = {
  getAll: (params) => api.get('/hospitals', { params }),
  getDistricts: () => api.get('/hospitals/districts'),
  getById: (id) => api.get(`/hospitals/${id}`),
  create: (data) => api.post('/hospitals', data),
  update: (id, data) => api.put(`/hospitals/${id}`, data),
  remove: (id, permanent = false) => api.delete(`/hospitals/${id}${permanent ? '?permanent=true' : ''}`),
};

export const notificationApi = {
  getAll: () => api.get('/notifications'),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
};

export const insightsApi = {
  getInsights: () => api.get('/insights'),
  askAi: (question) => api.post('/insights/ask', { question }),
};

export default api;
