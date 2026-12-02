import api from './api';

export const orderService = {
  create: async (data) => {
    const response = await api.post('/api/orders', data);
    return response.data;
  },

  getAll: async () => {
    const response = await api.get('/api/orders');
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/api/orders/${id}`);
    return response.data;
  },

  uploadPaymentProof: async (id, file) => {
    const formData = new FormData();
    formData.append('proof', file);
    const response = await api.post(`/api/orders/${id}/payment-proof`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  submitOrder: async (id) => {
    const response = await api.post(`/api/orders/${id}/submit`);
    return response.data;
  },

  // Admin only
  getAllAdmin: async (page = 1, perPage = 10, search = '', source = '', status = '') => {
    const params = new URLSearchParams();
    params.set('page', page);
    params.set('per_page', perPage);
    if (search) {
      params.set('search', search);
    }
    if (source) {
      params.set('source', source);
    }
    if (status && status !== 'all') {
      params.set('status', status);
    }
    const response = await api.get(`/api/admin/orders?${params.toString()}`);
    return response.data;
  },

  getByIdAdmin: async (id) => {
    const response = await api.get(`/api/admin/orders/${id}`);
    return response.data;
  },

  updateStatus: async (id, status) => {
    const response = await api.patch(`/api/admin/orders/${id}/status`, { status });
    return response.data;
  },

  // Manual orders (admin CRUD)
  createManual: async (data) => {
    const response = await api.post('/api/admin/orders', data);
    return response.data;
  },

  updateManual: async (id, data) => {
    const response = await api.put(`/api/admin/orders/${id}`, data);
    return response.data;
  },

  deleteManual: async (id) => {
    const response = await api.delete(`/api/admin/orders/${id}`);
    return response.data;
  },
};
