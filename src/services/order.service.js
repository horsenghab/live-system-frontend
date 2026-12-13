/**
 * order.service.js — Axios API service for order management.
 */

import apiClient from '../plugins/axios';

const OrderService = {
  /**
   * Create a new order with stock reservation.
   * @param {{
   *   customer_id?: number,
   *   customer?: { name?: string, phone?: string, address?: string },
   *   live_session_id?: number,
   *   items: Array<{ product_id?: number, product_code?: string, quantity: number }>,
   *   reservation_minutes?: number
   * }} data
   */
  create(data) {
    return apiClient.post('/orders', data);
  },

  /**
   * List orders with optional status or search filters.
   * @param {{
   *   status?: 'NEW'|'CONFIRMED'|'CANCELLED',
   *   live_session_id?: number,
   *   customer_id?: number,
   *   search?: string,
   *   limit?: number,
   *   offset?: number
   * }} params
   */
  list(params = {}) {
    return apiClient.get('/orders', { params });
  },

  /**
   * Get single order by ID with items and reservation holds.
   * @param {number} orderId
   */
  getById(orderId) {
    return apiClient.get(`/orders/${orderId}`);
  },

  /**
   * Confirm an order (commits inventory).
   * @param {number} orderId
   */
  confirm(orderId) {
    return apiClient.patch(`/orders/${orderId}/status`, { status: 'CONFIRMED' });
  },

  /**
   * Cancel an order (releases held inventory).
   * @param {number} orderId
   */
  cancel(orderId) {
    return apiClient.patch(`/orders/${orderId}/status`, { status: 'CANCELLED' });
  },

  /**
   * Edit an existing order (items, customer details, and/or status).
   * @param {number} orderId
   * @param {{
   *   items?: Array<{ product_id?: number, product_code?: string, quantity: number, unit_price?: number }>,
   *   customer?: { name?: string, phone?: string|null, address?: string|null },
   *   status?: 'NEW'|'CONFIRMED'|'CANCELLED',
   *   reservation_minutes?: number
   * }} data
   */
  update(orderId, data) {
    return apiClient.put(`/orders/${orderId}`, data);
  },

  /**
   * Permanently delete an order and restore held/committed stock.
   * @param {number} orderId
   */
  remove(orderId) {
    return apiClient.delete(`/orders/${orderId}`);
  },
};

export default OrderService;
