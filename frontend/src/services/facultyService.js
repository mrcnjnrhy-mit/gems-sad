import api from './api';

export const facultyService = {
  getAll: async (params = {}) => {
    const response = await api.get('/faculty', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/faculty/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post('/faculty', data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.put(`/faculty/${id}`, data);
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/faculty/${id}`);
    return response.data;
  },

  importCSV: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/faculty/import/csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  exportCSV: async (params = {}) => {
    const response = await api.get('/faculty/export', {
      params,
      responseType: 'blob',
    });
    return response;
  },

  getFilters: async () => {
    const response = await api.get('/faculty/filters');
    return response.data;
  },
};
