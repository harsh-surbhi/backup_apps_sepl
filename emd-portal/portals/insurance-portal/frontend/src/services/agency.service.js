import apiClient from './api';

export const agencyService = {
  // Get all agencies
  async getAllAgencies() {
    const response = await apiClient.get('/agencies');
    return response.data;
  },

  // Get agency by ID
  async getAgencyById(id) {
    const response = await apiClient.get(`/agencies/${id}`);
    return response.data;
  },

  // Create new agency (Admin only)
  async createAgency(data) {
    const response = await apiClient.post('/agencies', data);
    return response.data;
  },

  // Update agency (Admin only)
  async updateAgency(id, data) {
    const response = await apiClient.put(`/agencies/${id}`, data);
    return response.data;
  },

  // Delete agency (Admin only)
  async deleteAgency(id) {
    const response = await apiClient.delete(`/agencies/${id}`);
    return response.data;
  },
};
