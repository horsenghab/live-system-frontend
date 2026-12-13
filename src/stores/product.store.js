/**
 * product.store.js — Product and Stock state (Pinia).
 */

import { defineStore } from 'pinia';
import ProductService from '../services/product.service';
import StockService from '../services/stock.service';

export const useProductStore = defineStore('product', {
  state: () => ({
    products: [],
    loading: false,
    error: null,
  }),

  getters: {
    activeProducts: (state) => state.products.filter((p) => p.status === 'ACTIVE'),
    totalProducts:  (state) => state.products.length,
  },

  actions: {
    async fetchProducts(filters = {}) {
      this.loading = true;
      this.error = null;
      try {
        const data = await ProductService.list(filters);
        this.products = data.products ?? [];
      } catch (err) {
        this.error = err.message;
        throw err;
      } finally {
        this.loading = false;
      }
    },

    async createProduct(formData) {
      const data = await ProductService.create(formData);
      this.products.unshift(data.product);
      return data.product;
    },

    async updateProduct(id, formData) {
      const data = await ProductService.update(id, formData);
      const idx = this.products.findIndex((p) => p.id === id);
      if (idx !== -1) this.products[idx] = data.product;
      return data.product;
    },

    async archiveProduct(id) {
      await ProductService.archive(id);
      this.products = this.products.filter((p) => p.id !== id);
    },

    // ─── Stock Actions ─────────────────────────────────────────────────────────

    async restockProduct(id, { quantity, note }) {
      const res = await StockService.restock(id, { quantity, note });
      const idx = this.products.findIndex((p) => p.id === id);
      if (idx !== -1) {
        this.products[idx] = {
          ...this.products[idx],
          stock_quantity: res.product.stock_quantity,
          reserved_quantity: res.product.reserved_quantity,
          available_quantity: res.product.available_quantity,
        };
      }
      return res.product;
    },

    async adjustProduct(id, { quantity, note }) {
      const res = await StockService.adjust(id, { quantity, note });
      const idx = this.products.findIndex((p) => p.id === id);
      if (idx !== -1) {
        this.products[idx] = {
          ...this.products[idx],
          stock_quantity: res.product.stock_quantity,
          reserved_quantity: res.product.reserved_quantity,
          available_quantity: res.product.available_quantity,
        };
      }
      return res.product;
    },

    async getMovements(productId, params = {}) {
      return StockService.getMovements(productId, params);
    },
  },
});
