import apiClient from './api';

export const authService = {
  async login() {
    // Login is handled by the EasyReminder app; redirect there.
    window.location.href = '/login';
    throw new Error('Authentication is handled by EasyReminder');
  },

  async getCurrentUser() {
    const response = await apiClient.get('/auth/me');
    return response.data;
  },

  async getAllUserNames() {
    const response = await apiClient.get('/auth/user-names');
    return response.data;
  },

  async changePassword(currentPassword, newPassword) {
    const response = await apiClient.post('/auth/change-password', {
      currentPassword,
      newPassword
    });
    // Update stored user to clear must_reset_password flag
    const storedUser = this.getStoredUser();
    if (storedUser) {
      storedUser.mustResetPassword = false;
      localStorage.setItem('user', JSON.stringify(storedUser));
    }
    return response.data;
  },

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  getStoredUser() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  isAuthenticated() {
    return !!localStorage.getItem('token');
  },
};
