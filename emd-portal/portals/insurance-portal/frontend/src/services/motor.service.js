import apiClient from './api';

export const motorInsuranceService = {
  getAllMotorPolicies: async () => {
    try {
      const response = await apiClient.get('/motor-policies');
      return response.data;
    } catch (error) {
      console.error('Error fetching motor policies:', error);
      throw error;
    }
  },

  getMotorPolicyById: async (id) => {
    try {
      const response = await apiClient.get(`/motor-policies/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching motor policy:', error);
      throw error;
    }
  },

  createMotorPolicy: async (data) => {
    try {
      const response = await apiClient.post('/motor-policies', data);
      return response.data;
    } catch (error) {
      console.error('Error creating motor policy:', error);
      throw error;
    }
  },

  updateMotorPolicy: async (id, data) => {
    try {
      const response = await apiClient.put(`/motor-policies/${id}`, data);
      return response.data;
    } catch (error) {
      console.error('Error updating motor policy:', error);
      throw error;
    }
  },

  deleteMotorPolicy: async (id) => {
    try {
      const response = await apiClient.delete(`/motor-policies/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting motor policy:', error);
      throw error;
    }
  }
};
