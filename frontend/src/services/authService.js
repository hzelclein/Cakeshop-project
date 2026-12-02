import api from './api';

export const authService = {
  register: async (data) => {
    const response = await api.post('/api/register', data);
    return response.data;
  },

  login: async (data) => {
    const response = await api.post('/api/login', data);
    return response.data;
  },

  logout: async () => {
    const response = await api.post('/api/logout');
    return response.data;
  },

  getMe: async () => {
    const response = await api.get('/api/me');
    return response.data;
  },

  updateProfile: async (data) => {
    const response = await api.patch('/api/profile', data);
    return response.data;
  },
};
