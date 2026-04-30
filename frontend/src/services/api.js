import axios from 'axios';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  timeout: 10000,
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('fp_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('fp_token');
      localStorage.removeItem('fp_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  register: (data) => API.post('/auth/register', data),
  login: (data) => API.post('/auth/login', data),
  getMe: () => API.get('/auth/me'),
  updateProfile: (data) => API.put('/auth/me', data),
};

export const restaurantAPI = {
  getAll: (params) => API.get('/restaurants', { params }),
  getNearby: (params) => API.get('/restaurants/nearby', { params }),
  getOne: (id) => API.get(`/restaurants/${id}`),
  getMenu: (id) => API.get(`/restaurants/${id}/menu`),
  create: (data) => API.post('/restaurants', data),
  update: (id, data) => API.put(`/restaurants/${id}`, data),
  getMine: () => API.get('/restaurants/merchant/mine'),
};

export const menuAPI = {
  create: (data) => API.post('/menu', data),
  update: (id, data) => API.put(`/menu/${id}`, data),
  delete: (id) => API.delete(`/menu/${id}`),
  toggle: (id) => API.patch(`/menu/${id}/toggle`),
};

export const orderAPI = {
  create: (data) => API.post('/orders', data),
  getMy: (params) => API.get('/orders/my', { params }),
  getOne: (id) => API.get(`/orders/${id}`),
  updateStatus: (id, data) => API.patch(`/orders/${id}/status`, data),
  getRestaurantOrders: (params) => API.get('/orders/restaurant/all', { params }),
  getRestaurantStats: () => API.get('/orders/restaurant/stats'),
};

export const reviewAPI = {
  create: (data) => API.post('/reviews', data),
  getForRestaurant: (id, params) => API.get(`/reviews/restaurant/${id}`, { params }),
  getSuggestions: (restaurantId) => API.get(`/reviews/suggestions/${restaurantId}`),
  merchantResponse: (id, data) => API.post(`/reviews/${id}/merchant-response`, data),
};

export default API;
