import api from './api';

export const paymentService = {
  getActive: async () => {
    const response = await api.get('/api/payment-settings');
    return response.data;
  },

  // Admin only
  getAll: async () => {
    const response = await api.get('/api/admin/payment-settings');
    return response.data;
  },

  updateCOD: async (data) => {
    const response = await api.put('/api/admin/payment-settings/cod', data);
    return response.data;
  },

  updateTransfer: async (data) => {
    const response = await api.put('/api/admin/payment-settings/transfer', data);
    return response.data;
  },

  updateQRIS: async (data) => {
    const response = await api.put('/api/admin/payment-settings/qris', data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};
