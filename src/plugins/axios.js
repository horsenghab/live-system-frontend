/**
 * axios.js — Configured Axios instance.
 *
 * All API calls must go through this instance so:
 * - The base URL is always set from VITE_API_BASE_URL
 * - Credentials (cookies) are always sent
 * - Errors are normalised to a consistent shape
 */

import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api/v1',
  withCredentials: true, // send HTTP-only cookies with every request
  headers: {
    'Content-Type': 'application/json',
  },
});

// ─── Request interceptor ──────────────────────────
// A good place to attach Authorization headers if needed in future phases.
apiClient.interceptors.request.use(
  (config) => config,
  (error) => Promise.reject(error)
);

// ─── Response interceptor ─────────────────────────
// Unwraps the { success, data } envelope so callers just get the data.
// On error, normalises the backend error shape into a plain JS Error.
apiClient.interceptors.response.use(
  (response) => {
    // Backend always returns { success: true, data: ... }
    return response.data.data ?? response.data;
  },
  async (error) => {
    let apiError = error.response?.data?.error;
    if (!apiError && error.response?.data instanceof Blob && error.response.data.type?.includes('json')) {
      try {
        const parsed = JSON.parse(await error.response.data.text());
        apiError = parsed?.error;
      } catch (_) {}
    }
    const normalised = new Error(apiError?.message || error.message || 'Unknown error');
    normalised.code = apiError?.code || 'UNKNOWN';
    normalised.status = error.response?.status;
    normalised.details = apiError?.details;
    return Promise.reject(normalised);
  }
);

export default apiClient;
