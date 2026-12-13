/**
 * customer.store.js — Customer list and details state (Pinia).
 */

import { defineStore } from 'pinia';
import CustomerService from '../services/customer.service';

export const useCustomerStore = defineStore('customer', {
  state: () => ({
    customers: [],
    selectedCustomer: null,
    total: 0,
    loading: false,
    error: null,
  }),

  actions: {
    async fetchCustomers(params = {}) {
      this.loading = true;
      this.error = null;
      try {
        const res = await CustomerService.list(params);
        this.customers = res.customers || [];
        this.total = res.total || 0;
      } catch (err) {
        this.error = err.message || 'Failed to load customers.';
        throw err;
      } finally {
        this.loading = false;
      }
    },

    async fetchCustomerById(id) {
      this.loading = true;
      this.error = null;
      try {
        const res = await CustomerService.getById(id);
        this.selectedCustomer = res.customer;
        return res.customer;
      } catch (err) {
        this.error = err.message || 'Failed to load customer.';
        throw err;
      } finally {
        this.loading = false;
      }
    },

    async updateCustomer(id, data) {
      const res = await CustomerService.update(id, data);
      const updated = res.customer;
      const idx = this.customers.findIndex((c) => c.id === id);
      if (idx !== -1) {
        this.customers[idx] = { ...this.customers[idx], ...updated };
      }
      if (this.selectedCustomer?.id === id) {
        this.selectedCustomer = { ...this.selectedCustomer, ...updated };
      }
      return updated;
    },

    async fetchCustomerOrders(id, params = {}) {
      const res = await CustomerService.getOrders(id, params);
      return res.orders || [];
    },

    async fetchCustomerMessages(id, params = {}) {
      const res = await CustomerService.getMessages(id, params);
      return res.messages || [];
    },
  },
});
