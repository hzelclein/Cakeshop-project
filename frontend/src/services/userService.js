import api from './api';

export const userService = {
  // Admin only
  getCustomers: async () => {
    const response = await api.get('/api/admin/customers');
    return response.data;
  },
};
