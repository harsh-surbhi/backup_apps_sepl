import apiClient from './api';

export const policyService = {
  async getAllPolicies() {
    const response = await apiClient.get('/policies');
    return response.data;
  },

  async getPolicyById(id) {
    const response = await apiClient.get(`/policies/${id}`);
    return response.data;
  },

  async createPolicy(policyData) {
    const response = await apiClient.post('/policies', policyData);
    return response.data;
  },

  async updatePolicy(id, policyData) {
    const response = await apiClient.put(`/policies/${id}`, policyData);
    return response.data;
  },

  async deletePolicy(id) {
    const response = await apiClient.delete(`/policies/${id}`);
    return response.data;
  },
};
