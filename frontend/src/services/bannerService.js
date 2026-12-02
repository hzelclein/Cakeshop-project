import api from './api';

export const bannerService = {
  getPublic: async () => {
    const response = await api.get('/api/banners');
    return response.data;
  },

  getAll: async () => {
    const response = await api.get('/api/admin/banners');
    return response.data;
  },

  create: async (data) => {
    const response = await api.post('/api/admin/banners', data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.put(`/api/admin/banners/${id}`, data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/api/admin/banners/${id}`);
    return response.data;
  },
};
