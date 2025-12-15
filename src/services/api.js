import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: true // VAŽNO: šalje cookies sa svakim requestom
});

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const isAuthEndpoint = error.config?.url?.includes('/auth/');
    const isOnLoginPage = window.location.pathname === '/login';

    // Redirect na login samo ako:
    // - 401 greška
    // - NIJE auth endpoint (login, register, itd.)
    // - NISMO već na login stranici
    if (error.response?.status === 401 && !isAuthEndpoint && !isOnLoginPage) {
      window.location.href = '/login';
    }
    return Promise.reject(error.response?.data || error);
  }
);

// Auth
export const authAPI = {
  initiateRegistration: (data) => api.post('/auth/register', data),
  completeRegistration: (data) => api.post('/auth/complete-registration', data),
  verifyToken: (token) => api.get(`/auth/verify-token/${token}`),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me')
};

// Menu
export const menuAPI = {
  getAll: () => api.get('/menu'),
  create: (data) => api.post('/menu', data),
  update: (id, data) => api.put(`/menu/${id}`, data),
  delete: (id) => api.delete(`/menu/${id}`),
  toggle: (id) => api.patch(`/menu/${id}/toggle`),
  bulkImport: (items) => api.post('/menu/import', { items }),
  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return api.post('/menu/upload-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  }
};

// Categories
export const categoriesAPI = {
  getAll: () => api.get('/categories'),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`),
  reorder: (orderedIds) => api.patch('/categories/reorder', { orderedIds })
};

// Tables
export const tablesAPI = {
  getAll: () => api.get('/tables'),
  create: (data) => api.post('/tables', data),
  update: (id, data) => api.put(`/tables/${id}`, data),
  delete: (id) => api.delete(`/tables/${id}`),
  resetToken: (id) => api.post(`/tables/${id}/reset-token`),
  getQRCodes: () => api.get('/tables/qr-codes', { responseType: 'blob' }),
  getQRCode: (id) => api.get(`/tables/${id}/qr`, { responseType: 'blob' }),
  bulkImport: (tables) => api.post('/tables/import', { tables })
};

// Onboarding
export const onboardingAPI = {
  getStatus: () => api.get('/onboarding/status'),
  complete: () => api.post('/onboarding/complete'),
  getMenuTemplate: () => api.get('/onboarding/templates/menu', { responseType: 'text' }),
  getTablesTemplate: () => api.get('/onboarding/templates/tables', { responseType: 'text' }),
  generateTables: (count, prefix) =>
    api.get('/onboarding/generate-tables', { params: { count, prefix } })
};

// Orders
export const ordersAPI = {
  getAll: (params) => api.get('/orders', { params }),
  updateStatus: (id, status) => api.patch(`/orders/${id}/status`, { status }),
  getWaiterCalls: () => api.get('/orders/waiter-calls'),
  acknowledgeCall: (id) => api.patch(`/orders/waiter-calls/${id}/acknowledge`)
};

// Analytics
export const analyticsAPI = {
  getSummary: (period = 'today') => api.get('/analytics/summary', { params: { period } }),
  getTopItems: (period = 'month', limit = 5) =>
    api.get('/analytics/top-items', { params: { period, limit } }),
  getHourly: (period = 'week') => api.get('/analytics/hourly', { params: { period } }),
  getVoiceStats: (period = 'month') => api.get('/analytics/voice-stats', { params: { period } }),
  getTableStats: (period = 'month', limit = 10) =>
    api.get('/analytics/tables', { params: { period, limit } }),
  getCancellation: (period = 'month') => api.get('/analytics/cancellation', { params: { period } }),
  getPrepTime: (period = 'month') => api.get('/analytics/prep-time', { params: { period } }),
  getBusiestDays: (period = 'month') => api.get('/analytics/busiest-days', { params: { period } }),
  getCategoryRevenue: (period = 'month') =>
    api.get('/analytics/category-revenue', { params: { period } })
};

// Public (za goste - bez auth)
export const publicAPI = {
  getTableInfo: (token) => api.get(`/public/${token}`),
  createOrder: (token, data) => api.post(`/public/${token}/order`, data),
  callWaiter: (token, message) => api.post(`/public/${token}/call`, { message }),
  parseOrder: (token, transcript) => api.post(`/public/${token}/parse`, { transcript }),
  transcribe: async (token, audioBlob) => {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.webm');
    return api.post('/public/transcribe', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  }
};

export default api;
