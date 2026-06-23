import axios from 'axios';

import { env } from '../env';
import { clearStoredRefreshToken, clearStoredToken, clearStoredUser, getStoredToken } from './storage';

export const api = axios.create({
  baseURL: env.apiUrl,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearStoredToken();
      clearStoredRefreshToken();
      clearStoredUser();
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);
