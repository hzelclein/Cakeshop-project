import api from './api';

export const notificationService = {
  getAll: async (page = 1, perPage = 20) => {
    const response = await api.get(`/api/notifications?page=${page}&per_page=${perPage}`);
    return response.data;
  },

  getUnreadCount: async () => {
    const response = await api.get('/api/notifications/unread-count');
    return response.data;
  },

  markRead: async (id) => {
    const response = await api.patch(`/api/notifications/${id}/read`);
    return response.data;
  },

  markAllRead: async () => {
    const response = await api.patch('/api/notifications/read-all');
    return response.data;
  },
};
