/**
 * stock.store.js — Dedicated Stock and Inventory Movement state (Pinia).
 */

import { defineStore } from 'pinia';
import StockService from '../services/stock.service';
import ProductService from '../services/product.service';

export const useStockStore = defineStore('stock', {
  state: () => ({
    stockItems: [],
    movements: [],
    loading: false,
    error: null,
  }),

  getters: {
    lowStockItems: (state) =>
      state.stockItems.filter((item) => (item.stock_quantity - item.reserved_quantity) <= 5),
    outOfStockItems: (state) =>
      state.stockItems.filter((item) => (item.stock_quantity - item.reserved_quantity) <= 0),
  },

  actions: {
    async fetchStock(params = {}) {
      this.loading = true;
      this.error = null;
      try {
        const res = await ProductService.list(params);
        this.stockItems = (res.products || []).map((p) => ({
          ...p,
          available_quantity: Number(p.stock_quantity) - Number(p.reserved_quantity),
        }));
      } catch (err) {
        this.error = err.message || 'Failed to fetch inventory.';
        throw err;
      } finally {
        this.loading = false;
      }
    },

    async restock(productId, { quantity, note }) {
      const res = await StockService.restock(productId, { quantity, note });
      const idx = this.stockItems.findIndex((p) => p.id === productId);
      if (idx !== -1) {
        this.stockItems[idx] = {
          ...this.stockItems[idx],
          stock_quantity: res.product.stock_quantity,
          reserved_quantity: res.product.reserved_quantity,
          available_quantity: Number(res.product.stock_quantity) - Number(res.product.reserved_quantity),
        };
      }
      return res.product;
    },

    async adjust(productId, { quantity, note }) {
      const res = await StockService.adjust(productId, { quantity, note });
      const idx = this.stockItems.findIndex((p) => p.id === productId);
      if (idx !== -1) {
        this.stockItems[idx] = {
          ...this.stockItems[idx],
          stock_quantity: res.product.stock_quantity,
          reserved_quantity: res.product.reserved_quantity,
          available_quantity: Number(res.product.stock_quantity) - Number(res.product.reserved_quantity),
        };
      }
      return res.product;
    },

    async fetchProductMovements(productId, params = {}) {
      const res = await StockService.getMovements(productId, params);
      return res.movements || [];
    },

    async fetchAllMovements(params = {}) {
      const res = await StockService.getAllMovements(params);
      this.movements = res.movements || [];
      return this.movements;
    },

    // ─── Real-time Socket Event Handlers ─────────────────────────────────────

    handleStockUpdated(data) {
      const prodId = data.productId || data.id;
      const idx = this.stockItems.findIndex((p) => p.id === prodId);
      const updatedItem = {
        id: prodId,
        code: data.productCode,
        name: data.productName,
        stock_quantity: Number(data.stockQuantity),
        reserved_quantity: Number(data.reservedQuantity),
        available_quantity: Number(data.availableQuantity),
      };

      if (idx !== -1) {
        this.stockItems[idx] = { ...this.stockItems[idx], ...updatedItem };
      } else if (data.productCode) {
        this.stockItems.push(updatedItem);
      }
    },
  },
});
