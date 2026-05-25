import api from './api';
import { saveAs } from 'file-saver';

export const auditService = {
  getAll: async (params = {}) => {
    const response = await api.get('/audit-logs', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/audit-logs/${id}`);
    return response.data;
  },

  getStats: async () => {
    const response = await api.get('/audit-logs/stats');
    return response.data;
  },

  exportCSV: async (params = {}) => {
    const response = await api.get('/audit-logs/export', { params, responseType: 'blob' });
    saveAs(new Blob([response.data]), `audit_logs_${Date.now()}.csv`);
    return response;
  },
};
