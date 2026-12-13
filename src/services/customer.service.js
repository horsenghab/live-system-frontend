/**
 * customer.service.js — Axios calls for customer endpoints.
 */

import apiClient from '../plugins/axios';

const CustomerService = {
  /**
   * List customers with pagination and optional search query.
   * @param {{ search?: string, limit?: number, offset?: number }} params
   */
  list(params = {}) {
    return apiClient.get('/customers', { params });
  },

  /**
   * Get single customer with order history by ID.
   * @param {number} id
   */
  getById(id) {
    return apiClient.get(`/customers/${id}`);
  },

  /**
   * Update customer information.
   * @param {number} id
   * @param {{ name?: string, phone?: string, address?: string }} data
   */
  update(id, data) {
    return apiClient.put(`/customers/${id}`, data);
  },

  /**
   * Get customer order history.
   * @param {number} id
   * @param {{ limit?: number, offset?: number }} params
   */
  getOrders(id, params = {}) {
    return apiClient.get(`/customers/${id}/orders`, { params });
  },

  /**
   * Get customer messenger logs.
   * @param {number} id
   * @param {{ limit?: number, offset?: number }} params
   */
  getMessages(id, params = {}) {
    return apiClient.get(`/customers/${id}/messages`, { params });
  },
};

export default CustomerService;
