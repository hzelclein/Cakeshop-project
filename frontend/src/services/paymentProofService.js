import api from './api';

export const paymentProofService = {
  // Admin only
  getAll: async (search = '', status = '') => {
    const params = new URLSearchParams();
    if (search) {
      params.set('search', search);
    }
    if (status && status !== 'all') {
      params.set('status', status);
    }
    const query = params.toString() ? `?${params.toString()}` : '';
    const response = await api.get(`/api/admin/payment-proofs${query}`);
    return response.data;
  },

  approve: async (id) => {
    const response = await api.post(`/api/admin/payment-proofs/${id}/approve`);
    return response.data;
  },

  reject: async (id, reason) => {
    const response = await api.post(`/api/admin/payment-proofs/${id}/reject`, {
      rejection_reason: reason,
    });
    return response.data;
  },
};
