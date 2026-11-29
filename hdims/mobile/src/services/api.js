import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// In Android Emulator localhost is 10.0.2.2; on iOS Simulator or Web it is localhost.
const getBaseUrl = () => {
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5001/api';
  }
  return 'http://localhost:5001/api';
};

export const API_BASE_URL = getBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  async (config) => {
    try {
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
      // Session expired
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
