import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// Auto-attach Authorization: Bearer <token> header from localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('joineazy-token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle 401 responses globally by logging out and redirecting to /login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear localStorage and redirect to login
      localStorage.removeItem('joineazy-token');
      localStorage.removeItem('joineazy-user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
