import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
});

console.log('[API] Initializing API with baseURL:', import.meta.env.VITE_API_URL || 'http://localhost:5000');

// Add a request interceptor to attach the token
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    console.log('[API] Attaching token to request:', config.method?.toUpperCase(), config.url);
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    console.log('[API] No token found for request:', config.method?.toUpperCase(), config.url);
  }
  return config;
}, (error) => {
  console.error('[API] Request interceptor error:', error);
  return Promise.reject(error);
});

// Add a response interceptor to handle 401 Unauthorized
API.interceptors.response.use(
  (response) => {
    console.log('[API] Response successful:', response.status, response.config.url);
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      console.warn('[API] Unauthorized (401) - Clearing auth data and redirecting to login');
      localStorage.removeItem('userInfo');
      localStorage.removeItem('token');
      // Potential: window.location.href = '/login';
    } else if (error.response) {
      console.error('[API] Response error:', error.response.status, error.response.data);
    } else if (error.request) {
      console.error('[API] No response received:', error.request);
    } else {
      console.error('[API] Error:', error.message);
    }
    return Promise.reject(error);
  }
);

export default API;
