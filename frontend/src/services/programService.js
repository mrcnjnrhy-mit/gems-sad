import api from './api';

export const programService = {
  getAll: async (params = {}) => {
    const response = await api.get('/programs', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/programs/${id}`);
    return response.data;
  },

  create: async (data) => {
    const response = await api.post('/programs', data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.put(`/programs/${id}`, data);
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/programs/${id}`);
    return response.data;
  },

  approve: async (id, action, remarks = '') => {
    const response = await api.patch(`/programs/${id}/approve`, { action, remarks });
    return response.data;
  },

  getStats: async (params = {}) => {
    const response = await api.get('/programs/stats', { params });
    return response.data;
  },

  addBeneficiary: async (programId, beneficiaryId) => {
    const response = await api.patch(`/programs/${programId}/beneficiaries`, { beneficiary_id: beneficiaryId });
    return response.data;
  },
};
