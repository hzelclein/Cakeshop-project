import api from './api';

export const productService = {
  getAll: async (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.set(key, value);
      }
    });
    const query = params.toString() ? `?${params.toString()}` : '';
    const response = await api.get(`/api/products${query}`);
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/api/products/${id}`);
    return response.data;
  },

  // Admin only
  getAllAdmin: async () => {
    const response = await api.get('/api/admin/products');
    return response.data;
  },

  create: async (data) => {
    const response = await api.post('/api/admin/products', data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.put(`/api/admin/products/${id}`, data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/api/admin/products/${id}`);
    return response.data;
  },
};
