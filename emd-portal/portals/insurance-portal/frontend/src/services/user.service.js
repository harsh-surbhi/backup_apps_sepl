import apiClient from './api';

export const userService = {
  async getAllUsers() {
    const response = await apiClient.get('/users');
    return response.data;
  },

  async getUserById(id) {
    const response = await apiClient.get(`/users/${id}`);
    return response.data;
  },

  async createUser(userData) {
    const response = await apiClient.post('/users', userData);
    return response.data;
  },

  async updateUser(id, userData) {
    const response = await apiClient.put(`/users/${id}`, userData);
    return response.data;
  },

  async deleteUser(id) {
    const response = await apiClient.delete(`/users/${id}`);
    return response.data;
  },

  async resetPassword(id) {
    const response = await apiClient.post(`/users/${id}/reset-password`);
    return response.data;
  },
};
