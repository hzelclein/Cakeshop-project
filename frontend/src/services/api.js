import axios from 'axios';

// Derive the API origin from the page itself: same protocol and hostname, port
// 8080. This makes the app work both from the laptop (localhost) and from a
// phone on the same Wi-Fi (http://<laptop-ip>:5173 -> http://<laptop-ip>:8080).
// Override with VITE_API_URL in frontend/.env when the API lives elsewhere.
export const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  `${window.location.protocol}//${window.location.hostname || 'localhost'}:8080`;

// Absolute URLs (e.g. Cloudinary) are used as-is; legacy relative paths are
// prefixed with the API origin.
export const assetUrl = (path) => {
  if (!path) return null;
  if (/^https?:\/\//i.test(path) || path.startsWith('//')) return path;
  return `${API_BASE_URL}/${path}`;
};

let csrfToken = null;

// Fetches (or refreshes) the CSRF token issued by the API. Called on app
// start and after auth actions so every state-changing request carries it.
export const refreshCsrfToken = async () => {
  try {
    const { data } = await axios.get(`${API_BASE_URL}/api/csrf-token`, {
      withCredentials: true,
    });
    csrfToken = data?.data?.csrf_token ?? null;
  } catch {
    csrfToken = null;
  }
  return csrfToken;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Auth is handled server-side via an httpOnly SameSite cookie.
// The browser sends it automatically thanks to withCredentials.

api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toLowerCase();

  if (csrfToken && !['get', 'head', 'options'].includes(method)) {
    config.headers['X-CSRF-Token'] = csrfToken;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config, response } = error;

    // Expired/unknown token: fetch a fresh one and retry once. Safe because a
    // CSRF failure means the server never ran the handler.
    const csrfData = (() => {
      if (typeof response?.data !== 'string') return response?.data;
      try {
        return JSON.parse(response.data);
      } catch {
        return null;
      }
    })();
    const isCsrfReject =
      response?.status === 403 &&
      (csrfData?.errors?.csrf === 'token_mismatch' ||
        csrfData?.errors?.csrf === 'token_missing');

    if (isCsrfReject && config && !config._csrfRetried) {
      config._csrfRetried = true;
      await refreshCsrfToken();

      if (csrfToken) {
        return api.request(config);
      }
    }

    if (response?.status === 401) {
      const isAdminPath = window.location.pathname.startsWith('/admin');
      window.location.href = isAdminPath ? '/admin/login' : '/login';
    }

    return Promise.reject(error);
  }
);

export default api;
