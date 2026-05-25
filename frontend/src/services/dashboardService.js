import api from './api';

export const dashboardService = {
  getStats: async (params = {}) => {
    const response = await api.get('/dashboard/stats', { params });
    return response.data;
  },

  getDepartmentBreakdown: async (params = {}) => {
    const response = await api.get('/dashboard/department-breakdown', { params });
    return response.data;
  },

  getTrends: async () => {
    const response = await api.get('/dashboard/trends');
    return response.data;
  },

  getGADTrainingStats: async (params = {}) => {
    const response = await api.get('/dashboard/gad-training', { params });
    return response.data;
  },
};
