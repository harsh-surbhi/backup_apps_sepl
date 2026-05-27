import apiClient from './api';

const paymentService = {
  // Get all payments
  getAllPayments: async (params = {}) => {
    const response = await apiClient.get('/payments', { params });
    return response.data;
  },

  // Get payments for specific policy
  getPaymentsByPolicy: async (policyId) => {
    const response = await apiClient.get(`/payments/policy/${policyId}`);
    return response.data;
  },

  // Get payment analytics
  getPaymentAnalytics: async (params = {}) => {
    const response = await apiClient.get('/payments/analytics', { params });
    return response.data;
  },

  // Get payment summary by category
  getPaymentsByCategory: async (params = {}) => {
    const response = await apiClient.get('/payments/category/summary/all', { params });
    return response.data;
  },

  // Get detailed payments for a specific category
  getPaymentsByCategoryDetail: async (categoryId, params = {}) => {
    const response = await apiClient.get(`/payments/category/details/${encodeURIComponent(categoryId)}`, { params });
    return response.data;
  },

  // Create new payment
  createPayment: async (paymentData) => {
    const response = await apiClient.post('/payments', paymentData);
    return response.data;
  },

  // Update payment
  updatePayment: async (id, paymentData) => {
    const response = await apiClient.put(`/payments/${id}`, paymentData);
    return response.data;
  },

  // Delete payment
  deletePayment: async (id) => {
    const response = await apiClient.delete(`/payments/${id}`);
    return response.data;
  }
};

export default paymentService;
