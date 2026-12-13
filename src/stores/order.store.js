/**
 * order.store.js — Order state management (Pinia).
 */

import { defineStore } from 'pinia';
import OrderService from '../services/order.service';

export const useOrderStore = defineStore('order', {
  state: () => ({
    orders: [],
    total: 0,
    loading: false,
    error: null,
  }),

  getters: {
    newOrders:       (state) => state.orders.filter((o) => o.status === 'NEW'),
    confirmedOrders: (state) => state.orders.filter((o) => o.status === 'CONFIRMED'),
    cancelledOrders: (state) => state.orders.filter((o) => o.status === 'CANCELLED'),
  },

  actions: {
    async fetchOrders(filters = {}) {
      this.loading = true;
      this.error = null;
      try {
        const res = await OrderService.list(filters);
        this.orders = res.orders || [];
        this.total = res.total || 0;
      } catch (err) {
        this.error = err.message || 'Failed to load orders.';
        throw err;
      } finally {
        this.loading = false;
      }
    },

    async createOrder(payload) {
      const res = await OrderService.create(payload);
      const newOrder = res.order;
      this.orders.unshift(newOrder);
      this.total += 1;
      return newOrder;
    },

    async confirmOrder(orderId) {
      const res = await OrderService.confirm(orderId);
      const updated = res.order;
      const idx = this.orders.findIndex((o) => o.id === orderId);
      if (idx !== -1) {
        this.orders[idx] = updated;
      }
      return updated;
    },

    async cancelOrder(orderId) {
      const res = await OrderService.cancel(orderId);
      const updated = res.order;
      const idx = this.orders.findIndex((o) => o.id === orderId);
      if (idx !== -1) {
        this.orders[idx] = updated;
      }
      return updated;
    },

    async updateOrder(orderId, payload) {
      const res = await OrderService.update(orderId, payload);
      const updated = res.order;
      const idx = this.orders.findIndex((o) => o.id === orderId);
      if (idx !== -1) {
        this.orders[idx] = updated;
      }
      return updated;
    },

    async deleteOrder(orderId) {
      const res = await OrderService.remove(orderId);
      const idx = this.orders.findIndex((o) => o.id === orderId);
      if (idx !== -1) {
        this.orders.splice(idx, 1);
        this.total = Math.max(0, this.total - 1);
      }
      return res;
    },

    async getOrderDetails(orderId) {
      const res = await OrderService.getById(orderId);
      return res.order;
    },

    // ─── Real-time Socket Event Handlers ─────────────────────────────────────

    handleOrderCreated(data) {
      const orderId = data.orderId || data.id;
      const orderObj = {
        id: orderId,
        live_session_id: data.liveSessionId,
        customer_id: data.customerId,
        customer_name: data.customerName || 'Customer',
        customer_phone: data.customerPhone,
        customer_address: data.customerAddress,
        subtotal: Number(data.subtotal ?? data.total ?? 0),
        total: Number(data.total || 0),
        status: data.status || 'NEW',
        items: data.items || [],
        reserved_until: data.reservedUntil,
        created_at: data.createdAt || new Date().toISOString(),
      };

      const idx = this.orders.findIndex((o) => o.id === orderId);
      if (idx !== -1) {
        this.orders[idx] = { ...this.orders[idx], ...orderObj };
      } else {
        this.orders.unshift(orderObj);
        this.total += 1;
      }
    },

    handleOrderUpdated(data) {
      const orderId = data.orderId || data.id;
      const idx = this.orders.findIndex((o) => o.id === orderId);
      if (idx !== -1) {
        this.orders[idx] = {
          ...this.orders[idx],
          subtotal: data.subtotal !== undefined ? Number(data.subtotal) : this.orders[idx].subtotal,
          total: data.total !== undefined ? Number(data.total) : this.orders[idx].total,
          items: data.items || this.orders[idx].items,
          status: data.status || this.orders[idx].status,
          customer_name:
            data.customerName !== undefined
              ? data.customerName
              : data.customer_name !== undefined
                ? data.customer_name
                : this.orders[idx].customer_name,
          customer_phone:
            data.customerPhone !== undefined
              ? data.customerPhone
              : data.customer_phone !== undefined
                ? data.customer_phone
                : this.orders[idx].customer_phone,
          customer_address:
            data.customerAddress !== undefined
              ? data.customerAddress
              : data.customer_address !== undefined
                ? data.customer_address
                : this.orders[idx].customer_address,
          reserved_until:
            data.reservedUntil !== undefined
              ? data.reservedUntil
              : data.reserved_until !== undefined
                ? data.reserved_until
                : this.orders[idx].reserved_until,
          confirmed_at: data.confirmedAt ?? data.confirmed_at ?? null,
          cancelled_at: data.cancelledAt ?? data.cancelled_at ?? null,
        };
      }
    },

    handleOrderDeleted(data) {
      const orderId = Number(data?.orderId ?? data?.id);
      if (!orderId) return;
      const idx = this.orders.findIndex((o) => Number(o.id) === orderId);
      if (idx !== -1) {
        this.orders.splice(idx, 1);
        this.total = Math.max(0, this.total - 1);
      }
    },
  },
});
