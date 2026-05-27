import axios from 'axios';

// Use main backend as proxy to billing portal backend
const API_BASE_URL = window.location.hostname === 'localhost' 
  ? 'http://localhost:3004/api'
  : '/api/billing';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach auth token if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Dashboard API
export const dashboardApi = {
  getStats: () => api.get('/dashboard/stats'),
};

// Projects API
export const projectsApi = {
  getAll: () => api.get('/projects'),
  getById: (id: number) => api.get(`/projects/${id}`),
  create: (data: any) => api.post('/projects', data),
  update: (id: number, data: any) => api.put(`/projects/${id}`, data),
  delete: (id: number) => api.delete(`/projects/${id}`),
  updateLicenseDetails: (projectId: number, data: any) => 
    api.put(`/projects/${projectId}/license-details`, data),
};

// License & Billing API
export const billingApi = {
  getStats: (projectId: number) => api.get(`/projects/${projectId}/billing-stats`),
  getEntries: (projectId: number) => api.get(`/projects/${projectId}/billing-entries`),
  getInvoices: (projectId: number) => api.get(`/projects/${projectId}/invoices`),
  upsertEntry: (projectId: number, data: any) => api.post(`/projects/${projectId}/billing-entries`, data),
  upsertInvoice: (projectId: number, data: any) => api.post(`/projects/${projectId}/invoices`, data),
  deleteEntry: (projectId: number, entryId: number) => 
    api.delete(`/projects/${projectId}/billing-entries/${entryId}`),
  deleteEntryType: (projectId: number, entryId: number, billingType: 'portal' | 'sales' | 'purchase') =>
    api.delete(`/projects/${projectId}/billing-entries/${entryId}/${billingType}`),
  deleteInvoice: (projectId: number, invoiceId: number) => api.delete(`/projects/${projectId}/invoices/${invoiceId}`),
};

// OEMs API
export const oemsApi = {
  getAll: () => api.get('/oems'),
  getById: (id: number) => api.get(`/oems/${id}`),
  create: (data: any) => api.post('/oems', data),
  update: (id: number, data: any) => api.put(`/oems/${id}`, data),
  delete: (id: number) => api.delete(`/oems/${id}`),
};

// Products API
export const productsApi = {
  getAll: () => api.get('/products'),
  getById: (id: number) => api.get(`/products/${id}`),
  create: (data: any) => api.post('/products', data),
  update: (id: number, data: any) => api.put(`/products/${id}`, data),
  delete: (id: number) => api.delete(`/products/${id}`),
};

// Billing Partners API
export const partnersApi = {
  getAll: () => api.get('/partners'),
  create: (data: any) => api.post('/partners', data),
  update: (id: number, data: any) => api.put(`/partners/${id}`, data),
  delete: (id: number) => api.delete(`/partners/${id}`),
};

// Purchase Headers API
export const purchaseHeadersApi = {
  getAll: () => api.get('/purchase-headers'),
  getById: (id: number) => api.get(`/purchase-headers/${id}`),
  create: (data: any) => api.post('/purchase-headers', data),
  update: (id: number, data: any) => api.put(`/purchase-headers/${id}`, data),
  delete: (id: number) => api.delete(`/purchase-headers/${id}`),
};

// Sales Headers API
export const salesHeadersApi = {
  getAll: (projectId: number) => api.get(`/projects/${projectId}/sales-headers`),
  create: (projectId: number, data: any) => api.post(`/projects/${projectId}/sales-headers`, data),
  update: (projectId: number, headerId: number, data: any) => api.put(`/projects/${projectId}/sales-headers/${headerId}`, data),
  delete: (projectId: number, headerId: number) => api.delete(`/projects/${projectId}/sales-headers/${headerId}`),
};

// Project Items API
export const projectItemsApi = {
  getAll: (projectId: number, headerId: number) => api.get(`/projects/${projectId}/sales-headers/${headerId}/items`),
  create: (projectId: number, headerId: number, data: any) => api.post(`/projects/${projectId}/sales-headers/${headerId}/items`, data),
  update: (projectId: number, headerId: number, itemId: number, data: any) => api.put(`/projects/${projectId}/sales-headers/${headerId}/items/${itemId}`, data),
  delete: (projectId: number, headerId: number, itemId: number) => api.delete(`/projects/${projectId}/sales-headers/${headerId}/items/${itemId}`),
};

// Cloud Discounts API
export const discountsApi = {
  list: (projectId: number) => api.get(`/projects/${projectId}/discounts`),
  upsert: (projectId: number, data: any) => api.post(`/projects/${projectId}/discounts`, data),
  delete: (projectId: number, discountId: number) => api.delete(`/projects/${projectId}/discounts/${discountId}`),
};

// AD user search (uses main backend directly)
export const adUsersApi = {
  search: (query: string) => {
    const token = localStorage.getItem('token');
    return axios.get('/api/users/search', {
      params: { query },
      headers: {
        Authorization: token ? `Bearer ${token}` : '',
      },
    });
  },
};

export default api;
