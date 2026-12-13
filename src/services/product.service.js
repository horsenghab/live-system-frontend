/**
 * product.service.js — Axios calls for product endpoints.
 */

import apiClient from '../plugins/axios';

const ProductService = {
  /**
   * Create a new product.
   * @param {{ code, name, price, description?, stock_quantity? }} data
   */
  create(data) {
    return apiClient.post('/products', data);
  },

  /**
   * List products.
   * @param {{ status?: 'ACTIVE'|'ARCHIVED', search?: string }} params
   */
  list(params = {}) {
    return apiClient.get('/products', { params });
  },

  /**
   * Get a single product by ID.
   * @param {number} id
   */
  getById(id) {
    return apiClient.get(`/products/${id}`);
  },

  /**
   * Update product name, description, and/or price.
   * @param {number} id
   * @param {{ name?, description?, price? }} data
   */
  update(id, data) {
    return apiClient.put(`/products/${id}`, data);
  },

  /**
   * Archive a product (soft delete).
   * @param {number} id
   */
  archive(id) {
    return apiClient.delete(`/products/${id}`);
  },
};

export default ProductService;
