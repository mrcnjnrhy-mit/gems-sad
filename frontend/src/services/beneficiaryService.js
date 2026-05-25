import api from './api';

export const beneficiaryService = {
  getAll: async (params = {}) => {
    const response = await api.get('/beneficiaries', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/beneficiaries/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post('/beneficiaries', data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.put(`/beneficiaries/${id}`, data);
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/beneficiaries/${id}`);
    return response.data;
  },

  registerForProgram: async (id, programId) => {
    const response = await api.post(`/beneficiaries/${id}/register`, { program_id: programId });
    return response.data;
  },

  importCSV: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/beneficiaries/import/csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  exportCSV: async (params = {}) => {
    const response = await api.get('/beneficiaries/export', { params, responseType: 'blob' });
    return response;
  },
};
