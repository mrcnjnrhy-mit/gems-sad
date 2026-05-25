import api from './api';

export const studentService = {
  getAll: async (params = {}) => {
    const response = await api.get('/students', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/students/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post('/students', data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.put(`/students/${id}`, data);
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/students/${id}`);
    return response.data;
  },

  toggleAnonymize: async (id) => {
    const response = await api.patch(`/students/${id}/anonymize`);
    return response.data;
  },

  importCSV: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/students/import/csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  exportCSV: async (params = {}) => {
    const response = await api.get('/students/export', { params, responseType: 'blob' });
    return response;
  },

  getFilters: async () => {
    const response = await api.get('/students/filters');
    return response.data;
  },
};
