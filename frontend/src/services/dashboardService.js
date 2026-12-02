import api from './api';

export const dashboardService = {
  get: async (params = {}) => {
    const qs = new URLSearchParams();

    if (params.days) {
      qs.set('days', params.days);
    }

    if (params.from) {
      qs.set('from', params.from);
    }

    if (params.to) {
      qs.set('to', params.to);
    }

    if (params.source) {
      qs.set('source', params.source);
    }

    const response = await api.get(`/api/admin/dashboard?${qs.toString()}`);
    return response.data;
  },
};
