/**
 * dashboard.store.js — Dashboard summary metrics state (Pinia).
 */

import { defineStore } from 'pinia';
import DashboardService from '../services/dashboard.service';
import { buildDateQueryParams, formatLocalDate, isDateWithinSpan } from '../utils/dateRange';

export const useDashboardStore = defineStore('dashboard', {
  state: () => ({
    dateFilter: {
      preset: 'today',
      startDate: '',
      endDate: '',
    },
    stats: {
      range: null,
      orders: { today: 0, total: 0, new: 0, confirmed: 0, cancelled: 0 },
      revenue_today: 0,
      revenue: 0,
      pending_revenue: 0,
      cancelled_revenue: 0,
      low_stock: [],
      products_active: 0,
      active_live: null,
      customers_total: 0,
      customers_in_range: 0,
    },
    loading: false,
    error: null,
  }),

  actions: {
    setDateFilter(filter) {
      this.dateFilter = {
        preset: filter?.preset || 'today',
        startDate: filter?.startDate || '',
        endDate: filter?.endDate || '',
      };
    },

    isTodayInActiveRange() {
      const range = this.stats.range;
      if (!range || !range.start_date || !range.end_date) {
        return ['today', 'last_7_days', 'last_30_days'].includes(this.dateFilter.preset);
      }
      return isDateWithinSpan(formatLocalDate(new Date()), {
        startDate: range.start_date,
        endDate: range.end_date,
      });
    },

    async fetchStats(filterOverride = null) {
      if (filterOverride) {
        this.setDateFilter(filterOverride);
      }
      this.loading = true;
      this.error = null;
      try {
        const res = await DashboardService.getStats(buildDateQueryParams(this.dateFilter));
        this.stats = {
          ...this.stats,
          ...res,
          orders: {
            today: res?.orders?.today ?? 0,
            total: res?.orders?.total ?? res?.orders?.today ?? 0,
            new: res?.orders?.new ?? 0,
            confirmed: res?.orders?.confirmed ?? 0,
            cancelled: res?.orders?.cancelled ?? 0,
          },
          revenue: res?.revenue ?? res?.revenue_today ?? 0,
          revenue_today: res?.revenue_today ?? res?.revenue ?? 0,
          pending_revenue: res?.pending_revenue ?? 0,
          cancelled_revenue: res?.cancelled_revenue ?? 0,
          customers_in_range: res?.customers_in_range ?? 0,
        };
      } catch (err) {
        this.error = err.message || 'Failed to load dashboard metrics.';
      } finally {
        this.loading = false;
      }
    },

    // ─── Real-time Socket Event Handlers ─────────────────────────────────────

    handleOrderCreated() {
      if (!this.isTodayInActiveRange()) return;
      this.stats.orders.today += 1;
      this.stats.orders.total += 1;
      this.stats.orders.new += 1;
    },

    handleOrderUpdated(data) {
      if (!this.isTodayInActiveRange()) return;

      const statusKey = (s) => (s === 'NEW' ? 'new' : s === 'CONFIRMED' ? 'confirmed' : s === 'CANCELLED' ? 'cancelled' : null);

      if (data.previousStatus) {
        const prevKey = statusKey(data.previousStatus);
        const nextKey = statusKey(data.status);
        if (prevKey && nextKey && prevKey !== nextKey) {
          if (this.stats.orders[prevKey] > 0) this.stats.orders[prevKey] -= 1;
          this.stats.orders[nextKey] += 1;
        }

        const prevConfirmed = data.previousStatus === 'CONFIRMED' ? Number(data.previousTotal || 0) : 0;
        const nextConfirmed = data.status === 'CONFIRMED' ? Number(data.total || 0) : 0;
        const revDelta = nextConfirmed - prevConfirmed;
        if (revDelta !== 0) {
          this.stats.revenue_today = Math.max(0, Number((this.stats.revenue_today + revDelta).toFixed(2)));
          this.stats.revenue = Math.max(0, Number((this.stats.revenue + revDelta).toFixed(2)));
        }
        return;
      }

      if (data.status === 'CONFIRMED') {
        if (this.stats.orders.new > 0) this.stats.orders.new -= 1;
        this.stats.orders.confirmed += 1;
        const amount = Number(data.total || 0);
        this.stats.revenue_today += amount;
        this.stats.revenue += amount;
      } else if (data.status === 'CANCELLED') {
        if (this.stats.orders.new > 0) this.stats.orders.new -= 1;
        this.stats.orders.cancelled += 1;
      }
    },

    handleOrderDeleted(data) {
      if (!this.isTodayInActiveRange()) return;
      if (this.stats.orders.today > 0) this.stats.orders.today -= 1;
      if (this.stats.orders.total > 0) this.stats.orders.total -= 1;

      if (data.status === 'NEW' && this.stats.orders.new > 0) {
        this.stats.orders.new -= 1;
      } else if (data.status === 'CONFIRMED') {
        if (this.stats.orders.confirmed > 0) this.stats.orders.confirmed -= 1;
        const amount = Number(data.total || 0);
        this.stats.revenue_today = Math.max(0, Number((this.stats.revenue_today - amount).toFixed(2)));
        this.stats.revenue = Math.max(0, Number((this.stats.revenue - amount).toFixed(2)));
      } else if (data.status === 'CANCELLED' && this.stats.orders.cancelled > 0) {
        this.stats.orders.cancelled -= 1;
      }
    },

    handleLiveStarted(data) {
      this.stats.active_live = {
        id: data.sessionId,
        title: data.title,
        page_name: data.pageName,
        started_at: data.startedAt,
      };
    },

    handleLiveEnded(data) {
      if (this.stats.active_live?.id === data.sessionId) {
        this.stats.active_live = null;
      }
    },
  },
});
