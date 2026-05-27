import axios from 'axios';

// Insurance Portal API client using the same token as main app
// Note: nginx proxies /insurance/api/* to the insurance backend
const API_BASE_URL = process.env.REACT_APP_INSURANCE_API_URL || '/insurance/api';

const insuranceApi = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to every request
insuranceApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle responses
insuranceApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Only redirect if we're not already on login page
      const currentPath = window.location.pathname;
      const isOnLoginPage = currentPath === '/login';
      
      if (!isOnLoginPage) {
        console.warn('[Insurance API] 401 Unauthorized, redirecting to login');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const insuranceApiService = {
  // Dashboard
  getDashboard: () => insuranceApi.get('/analytics/dashboard'),
  
  // Policies
  getPolicies: (params?: any) => insuranceApi.get('/policies', { params }),
  getPolicy: (id: string) => insuranceApi.get(`/policies/${id}`),
  createPolicy: (data: any) => insuranceApi.post('/policies', data),
  updatePolicy: (id: string, data: any) => insuranceApi.put(`/policies/${id}`, data),
  deletePolicy: (id: string) => insuranceApi.delete(`/policies/${id}`),
  
  // Payments
  getPayments: (params?: any) => insuranceApi.get('/payments', { params }),
  getPaymentDetails: (id: string) => insuranceApi.get(`/payments/${id}`),
  
  // Categories
  getCategories: () => insuranceApi.get('/categories'),
  getCategoryDetails: (category: string) => insuranceApi.get(`/categories/${category}`),
  
  // Family Members
  getMembers: () => insuranceApi.get('/users'),
  getMember: (id: string) => insuranceApi.get(`/users/${id}`),
  createMember: (data: any) => insuranceApi.post('/users', data),
  updateMember: (id: string, data: any) => insuranceApi.put(`/users/${id}`, data),
  
  // Renewals
  getUpcomingRenewals: (params?: any) => insuranceApi.get('/renewals/upcoming', { params }),
  
  // Analytics
  getDashboardStats: () => insuranceApi.get('/analytics/dashboard'),
  getCategoryPaymentSummary: () => insuranceApi.get('/payments/summary'),
  
  // Insurers
  getInsurers: () => insuranceApi.get('/insurers'),
  getInsurer: (id: string) => insuranceApi.get(`/insurers/${id}`),
  
  // Agencies
  getAgencies: () => insuranceApi.get('/agencies'),
  getAgency: (id: string) => insuranceApi.get(`/agencies/${id}`),
};

export default insuranceApi;
