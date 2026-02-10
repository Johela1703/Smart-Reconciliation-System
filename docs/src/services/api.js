import api from '../utils/api';

// Auth APIs
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getMe: () => api.get('/auth/me'),
  getAllUsers: () => api.get('/auth/users'),
  updateUserRole: (data) => api.put('/auth/users/role', data),
};

// Upload APIs
export const uploadAPI = {
  uploadFile: (formData) => api.post('/upload/file', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  setColumnMapping: (data) => api.post('/upload/mapping', data),
  getUploadJobStatus: (id) => api.get(`/upload/job/${id}`),
  getAllUploadJobs: (params) => api.get('/upload/jobs', { params }),
};

// Reconciliation APIs
export const reconciliationAPI = {
  getResults: (params) => api.get('/reconciliation/results', { params }),
  getResult: (id) => api.get(`/reconciliation/result/${id}`),
  manualResolve: (data) => api.post('/reconciliation/resolve', data),
  updateRecord: (data) => api.put('/reconciliation/record', data),
  reReconcile: (uploadJobId) => api.post(`/reconciliation/re-reconcile/${uploadJobId}`),
};

// Dashboard APIs
export const dashboardAPI = {
  getSummary: (params) => api.get('/dashboard/summary', { params }),
  getTrends: (params) => api.get('/dashboard/trends', { params }),
  getSystemStatistics: () => api.get('/dashboard/statistics'),
};

// Audit APIs
export const auditAPI = {
  getLogs: (params) => api.get('/audit/logs', { params }),
  getTimeline: (entityType, entityId) => api.get(`/audit/timeline/${entityType}/${entityId}`),
  getStatistics: (params) => api.get('/audit/statistics', { params }),
};
