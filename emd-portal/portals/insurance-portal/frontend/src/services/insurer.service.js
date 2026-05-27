import apiClient from './api';

export const insurerService = {
  async getAllInsurers() {
    const response = await apiClient.get('/insurers');
    return response.data;
  },

  async getInsurerById(id) {
    const response = await apiClient.get(`/insurers/${id}`);
    return response.data;
  },

  async createInsurer(insurerData) {
    const response = await apiClient.post('/insurers', insurerData);
    return response.data;
  },

  async updateInsurer(id, insurerData) {
    const response = await apiClient.put(`/insurers/${id}`, insurerData);
    return response.data;
  },

  async deleteInsurer(id) {
    const response = await apiClient.delete(`/insurers/${id}`);
    return response.data;
  },
};
