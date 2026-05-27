import axios from 'axios';

// Use the proxy path configured in nginx
let API_BASE_URL = import.meta.env?.VITE_API_BASE_URL;
if (!API_BASE_URL) {
  if (typeof window !== 'undefined' && window.location && window.location.origin) {
    API_BASE_URL = `${window.location.origin}/insurance-api`;
  } else {
    API_BASE_URL = 'http://localhost:5002/api';
  }
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
apiClient.interceptors.request.use(
  (config) => {
    console.log('[API] Making request:', config.method?.toUpperCase(), config.url);
    if (config.method === 'put' || config.method === 'post') {
      console.log('[API] Request data:', config.data);
    }
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    console.error('[API] Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Handle responses and errors
apiClient.interceptors.response.use(
  (response) => {
    console.log('[API] Response received:', response.config.url, response.status, response.data);
    return response;
  },
  (error) => {
    // Handle network errors
    if (!error.response) {
      console.error('[API] Network error:', error);
      return Promise.reject({
        message: 'Network error. Please check your internet connection.',
        originalError: error
      });
    }

    console.error('[API] Error response:', error.config.url, error.response.status, error.response.data);

    // Handle 401 errors (unauthorized)
    if (error.response.status === 401) {
      console.log('[API] 401 Unauthorized - clearing token and redirecting to /login');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
      return Promise.reject({
        message: 'Session expired. Please login again.',
        originalError: error
      });
    }

    // Handle 403 errors (forbidden)
    if (error.response.status === 403) {
      return Promise.reject({
        message: error.response.data?.error || 'Access denied. You do not have permission to perform this action.',
        originalError: error
      });
    }

    // Handle 404 errors
    if (error.response.status === 404) {
      return Promise.reject({
        message: error.response.data?.error || 'Resource not found.',
        originalError: error
      });
    }

    // Handle 500 errors
    if (error.response.status >= 500) {
      return Promise.reject({
        message: error.response.data?.error || 'Server error. Please try again later.',
        originalError: error
      });
    }

    // Handle validation errors (400)
    if (error.response.status === 400) {
      return Promise.reject({
        message: error.response.data?.error || 'Invalid request. Please check your input.',
        originalError: error
      });
    }

    // Default error handling
    return Promise.reject({
      message: error.response.data?.error || 'An unexpected error occurred.',
      originalError: error
    });
  }
);

export default apiClient;
