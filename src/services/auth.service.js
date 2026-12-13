/**
 * auth.service.js — Axios calls for auth endpoints.
 *
 * All API communication for auth goes through here.
 * Stores call these functions — never use apiClient directly for auth.
 */

import apiClient from '../plugins/axios';

const AuthService = {
  /**
   * Register a new owner account.
   * @param {{ name, email, password, businessName }} data
   */
  register(data) {
    return apiClient.post('/auth/register', data);
  },

  /**
   * Log in with email + password.
   * @param {{ email, password }} data
   */
  login(data) {
    return apiClient.post('/auth/login', data);
  },

  /**
   * Log out — clears server-side cookies.
   */
  logout() {
    return apiClient.post('/auth/logout');
  },

  /**
   * Fetch the currently authenticated user + business.
   */
  getMe() {
    return apiClient.get('/auth/me');
  },
};

export default AuthService;
