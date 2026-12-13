/**
 * stock.service.js — Axios API service for stock management.
 */

import apiClient from '../plugins/axios';

const StockService = {
  /**
   * Get product stock levels.
   * @param {number} productId
   */
  getProductStock(productId) {
    return apiClient.get(`/products/${productId}/stock`);
  },

  /**
   * Restock product inventory.
   * @param {number} productId
   * @param {{ quantity: number, note?: string }} data
   */
  restock(productId, data) {
    return apiClient.post(`/products/${productId}/stock/restock`, data);
  },

  /**
   * Adjust product inventory.
   * @param {number} productId
   * @param {{ quantity: number, note: string }} data
   */
  adjust(productId, data) {
    return apiClient.post(`/products/${productId}/stock/adjust`, data);
  },

  /**
   * Get product stock movement audit trail.
   * @param {number} productId
   * @param {{ limit?: number, offset?: number }} params
   */
  getMovements(productId, params = {}) {
    return apiClient.get(`/products/${productId}/stock/movements`, { params });
  },

  /**
   * Get all business stock movements.
   * @param {{ limit?: number, offset?: number }} params
   */
  getAllMovements(params = {}) {
    return apiClient.get('/stock/movements', { params });
  },
};

export default StockService;
