import apiClient from './api';

export const analyticsService = {
  async getDashboardAnalytics(params = {}) {
    const response = await apiClient.get('/analytics/dashboard', { params });
    return response.data;
  },

  async getPolicyTrends() {
    const response = await apiClient.get('/analytics/trends');
    return response.data;
  },

  async getPolicyHolders() {
    const response = await apiClient.get('/analytics/policy-holders');
    return response.data;
  },

  async getUserStats(params = {}) {
    const response = await apiClient.get('/analytics/user-stats', { params });
    return response.data;
  },

  async getPoliciesByCategory(params = {}) {
    const response = await apiClient.get('/analytics/policies-by-category', { params });
    return response.data;
  },

  async getUpcomingRenewalsByCategory(params = {}) {
    const response = await apiClient.get('/analytics/upcoming-renewals-by-category', { params });
    return response.data;
  },

  async getCategoryDetails(category, params = {}) {
    const response = await apiClient.get(`/analytics/category-details/${encodeURIComponent(category)}`, { params });
    return response.data;
  }
};