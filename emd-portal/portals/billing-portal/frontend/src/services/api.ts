import axios from 'axios';

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3004/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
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
};

// OEMs API
export const oemsApi = {
  getAll: () => api.get('/oems'),
  getById: (id: number) => api.get(`/oems/${id}`),
  create: (data: any) => api.post('/oems', data),
  update: (id: number, data: any) => api.put(`/oems/${id}`, data),
  delete: (id: number) => api.delete(`/oems/${id}`),
};

// Billing Partners API
export const partnersApi = {
  getAll: () => api.get('/partners'),
  create: (data: any) => api.post('/partners', data),
  update: (id: number, data: any) => api.put(`/partners/${id}`, data),
  delete: (id: number) => api.delete(`/partners/${id}`),
};

// Products API
export const productsApi = {
  getAll: () => api.get('/products'),
  getById: (id: number) => api.get(`/products/${id}`),
  create: (data: any) => api.post('/products', data),
  update: (id: number, data: any) => api.put(`/products/${id}`, data),
  delete: (id: number) => api.delete(`/products/${id}`),
};

// Cloud Discounts by Project API
export const projectDiscountsApi = (projectId: number) => ({
  list: () => api.get(`/projects/${projectId}/discounts`),
  upsert: (data: any) => api.post(`/projects/${projectId}/discounts`, data),
  delete: (id: number) => api.delete(`/projects/${projectId}/discounts/${id}`),
});

// Sales Headers by Project API
export const salesHeadersApi = (projectId: number) => ({
  list: () => api.get(`/projects/${projectId}/sales-headers`),
  create: (data: any) => api.post(`/projects/${projectId}/sales-headers`, data),
  update: (headerId: number, data: any) => api.put(`/projects/${projectId}/sales-headers/${headerId}`, data),
  delete: (headerId: number) => api.delete(`/projects/${projectId}/sales-headers/${headerId}`),
});

// Project Items by Sales Header API
export const projectItemsApi = (projectId: number, headerId: number) => ({
  list: () => api.get(`/projects/${projectId}/sales-headers/${headerId}/items`),
  create: (data: any) => api.post(`/projects/${projectId}/sales-headers/${headerId}/items`, data),
  update: (itemId: number, data: any) => api.put(`/projects/${projectId}/sales-headers/${headerId}/items/${itemId}`, data),
  delete: (itemId: number) => api.delete(`/projects/${projectId}/sales-headers/${headerId}/items/${itemId}`),
  toggle: (itemId: number, isActive: boolean) => api.patch(`/projects/${projectId}/sales-headers/${headerId}/items/${itemId}/toggle`, { is_active: isActive }),
});

export default api;
