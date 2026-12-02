import api from './api';

export const storeService = {
  getPublic: async () => {
    const response = await api.get('/api/store-settings');
    return response.data;
  },

  // Admin only
  get: async () => {
    const response = await api.get('/api/admin/store-settings');
    return response.data;
  },

  update: async (data) => {
    const response = await api.put('/api/admin/store-settings', data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};