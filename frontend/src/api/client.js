import axios from 'axios';
import { API_URL, TOKEN_KEY, USER_KEY } from '../constants';

export const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
});

const AUTH_ENDPOINTS = ['/auth/login', '/auth/signup'];

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      error.isNetworkError = true;
      error.friendlyMessage = "Can't reach the server. Check your connection";
      return Promise.reject(error);
    }

    const { status, data, config } = error.response;
    const url = config?.url || '';
    const isAuthAttempt = AUTH_ENDPOINTS.some((path) => url.includes(path));
    const serverMessage = data?.error?.message;

    error.friendlyMessage =
      serverMessage ||
      (status >= 500
        ? 'Something went wrong. Please try again.'
        : 'Request failed. Please try again.');

    if (status === 401 && !isAuthAttempt && localStorage.getItem(TOKEN_KEY)) {
      const message = serverMessage || 'Session expired, please log in again';
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      window.dispatchEvent(
        new CustomEvent('auth:expired', { detail: { message } }),
      );
    }

    return Promise.reject(error);
  },
);

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  return error.friendlyMessage || error.response?.data?.error?.message || fallback;
}

export function getFieldErrors(error) {
  const details = error?.response?.data?.error?.details;
  if (!Array.isArray(details)) return {};
  const fields = {};
  for (const item of details) {
    if (item?.field && !fields[item.field]) {
      fields[item.field] = item.message || 'Invalid value';
    }
  }
  return fields;
}
