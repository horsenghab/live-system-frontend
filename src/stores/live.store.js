/**
 * live.store.js — Live Control Center state management (Pinia).
 *
 * Implements lightweight polling to refresh active live data every 4-5 seconds.
 * Structure is designed so Socket.IO can later cleanly update these exact state fields.
 */

import { defineStore } from 'pinia';
import LiveService from '../services/live.service';
import OrderService from '../services/order.service';
import ProductService from '../services/product.service';

const GENERIC_VIEWER_NAMES = new Set([
  'facebook viewer',
  'guest customer',
  'unknown',
]);

function isGenericViewerName(name) {
  if (typeof name !== 'string') return true;
  const trimmed = name.trim();
  if (!trimmed) return true;
  return GENERIC_VIEWER_NAMES.has(trimmed.toLowerCase());
}

function pickBestCommenterName(primary, fallback) {
  if (!isGenericViewerName(primary)) return primary.trim();
  if (!isGenericViewerName(fallback)) return fallback.trim();
  if (typeof primary === 'string' && primary.trim()) return primary.trim();
  if (typeof fallback === 'string' && fallback.trim()) return fallback.trim();
  return null;
}

export const useLiveStore = defineStore('live', {
  state: () => ({
    activeSession: null,
    liveOrders: [],
    recentComments: [],
    commentsDelivery: null,
    commentsSummary: null,
    commentsLoading: false,
    commentsRequestId: 0,
    lowStockProducts: [],
    stats: {
      orderCount: 0,
      confirmedRevenue: 0,
      commentCount: 0,
    },
    loading: false,
    pollTimer: null,
    isPolling: false,
    error: null,
    sessionRequestId: 0,
    previewSaving: false,
  }),

  getters: {
    isLive: (state) => !!state.activeSession && state.activeSession.status === 'LIVE',
    newOrders: (state) => state.liveOrders.filter((o) => o.status === 'NEW'),
    confirmedOrders: (state) => state.liveOrders.filter((o) => o.status === 'CONFIRMED'),
    cancelledOrders: (state) => state.liveOrders.filter((o) => o.status === 'CANCELLED'),
  },

  actions: {
    async fetchActiveLive() {
      if (this.previewSaving) return;
      const requestId = ++this.sessionRequestId;
      try {
        const res = await LiveService.getActiveSession();
        if (requestId !== this.sessionRequestId) return;
        if (String(this.activeSession?.id) !== String(res.session?.id)) {
          this.recentComments = [];
          this.commentsDelivery = null;
        }
        this.activeSession = res.session || null;

        if (this.activeSession) {
          this.stats.orderCount = Number(this.activeSession.order_count || 0);
          this.stats.confirmedRevenue = Number(this.activeSession.confirmed_revenue || 0);
          this.stats.commentCount = Number(this.activeSession.comment_count || 0);

          // Fetch orders and comments for this live session
          await Promise.all([
            this.fetchLiveOrders(this.activeSession.id),
            this.fetchLiveComments(this.activeSession.id),
            this.fetchLowStock(),
          ]);
        } else {
          this.liveOrders = [];
          this.recentComments = [];
          await this.fetchLowStock();
        }
      } catch (err) {
        this.error = err.message;
      }
    },

    async fetchLiveOrders(sessionId) {
      try {
        const res = await OrderService.list({ live_session_id: sessionId, limit: 50 });
        this.liveOrders = res.orders || [];
      } catch (err) {
        console.warn('Failed to fetch live orders:', err);
      }
    },

    async fetchLiveComments(sessionId) {
      const requestId = ++this.commentsRequestId;
      const videoId = this.activeSession?.facebook_live_id;
      this.commentsLoading = true;
      try {
        const res = await LiveService.getComments(sessionId, { limit: 30, include_facebook: true });
        if (requestId !== this.commentsRequestId || String(this.activeSession?.id) !== String(sessionId)
          || this.activeSession?.facebook_live_id !== videoId) return;
        const previousById = new Map(
          this.recentComments
            .filter((c) => c?.facebook_comment_id)
            .map((c) => [c.facebook_comment_id, c])
        );
        this.recentComments = (res.comments || []).map((c) => {
          const prev = c?.facebook_comment_id ? previousById.get(c.facebook_comment_id) : null;
          const bestName = pickBestCommenterName(c.customer_name, prev?.customer_name);
          return bestName !== c.customer_name ? { ...c, customer_name: bestName } : c;
        });
        this.commentsDelivery = res.delivery || null;
        this.commentsSummary = res.summary || null;
      } catch (err) {
        if (requestId !== this.commentsRequestId || String(this.activeSession?.id) !== String(sessionId)
          || this.activeSession?.facebook_live_id !== videoId) return;
        this.commentsDelivery = { status: 'UNAVAILABLE', message: err.message || 'Comments could not be refreshed. Retry the connection.' };
      } finally {
        if (requestId === this.commentsRequestId) this.commentsLoading = false;
      }
    },

    async fetchLowStock() {
      try {
        const res = await ProductService.list({ status: 'ACTIVE' });
        const prods = res.products || [];
        this.lowStockProducts = prods
          .map((p) => ({
            ...p,
            available_quantity: Number(p.stock_quantity) - Number(p.reserved_quantity),
          }))
          .filter((p) => p.available_quantity <= 5)
          .sort((a, b) => a.available_quantity - b.available_quantity);
      } catch (err) {
        console.warn('Failed to fetch low stock products:', err);
      }
    },

    async updateVideoPreview(sessionId, videoUrl) {
      if (this.previewSaving) return;
      this.previewSaving = true;
      this.sessionRequestId += 1;
      try {
        const res = await LiveService.updatePreview(sessionId, videoUrl);
        if (String(this.activeSession?.id) === String(sessionId)) {
          this.activeSession = res.session;
        }
        return res.session;
      } finally {
        this.sessionRequestId += 1;
        this.previewSaving = false;
      }
    },

    async startLiveSession({ facebookPageId, title, facebookVideoUrl }) {
      this.loading = true;
      this.error = null;
      try {
        const res = await LiveService.startMockLive({
          facebook_page_id: facebookPageId,
          title,
          facebook_video_url: facebookVideoUrl || undefined,
        });
        this.activeSession = res.session;
        await this.fetchActiveLive();
        return res.session;
      } catch (err) {
        this.error = err.message;
        throw err;
      } finally {
        this.loading = false;
      }
    },

    async endLiveSession(sessionId) {
      this.loading = true;
      this.error = null;
      try {
        const id = sessionId || this.activeSession?.id;
        if (!id) return;
        await LiveService.endMockLive(id);
        this.sessionRequestId += 1;
        this.activeSession = null;
        this.liveOrders = [];
        this.recentComments = [];
      } catch (err) {
        this.error = err.message;
        throw err;
      } finally {
        this.loading = false;
      }
    },

    async confirmLiveOrder(orderId) {
      const res = await OrderService.confirm(orderId);
      const updated = res.order;
      const idx = this.liveOrders.findIndex((o) => o.id === orderId);
      if (idx !== -1) {
        this.liveOrders[idx] = updated;
      }
      this.stats.confirmedRevenue += Number(updated.total || 0);
      await this.fetchLowStock();
      return updated;
    },

    async cancelLiveOrder(orderId) {
      const res = await OrderService.cancel(orderId);
      const updated = res.order;
      const idx = this.liveOrders.findIndex((o) => o.id === orderId);
      if (idx !== -1) {
        this.liveOrders[idx] = updated;
      }
      await this.fetchLowStock();
      return updated;
    },

    async updateLiveOrder(orderId, payload) {
      const res = await OrderService.update(orderId, payload);
      const updated = res.order;
      const idx = this.liveOrders.findIndex((o) => Number(o.id) === Number(orderId));
      if (idx !== -1) {
        const prevStatus = this.liveOrders[idx].status;
        const prevTotal = Number(this.liveOrders[idx].total || 0);
        const nextTotal = Number(updated.total || 0);
        this.liveOrders[idx] = updated;

        const prevConfirmed = prevStatus === 'CONFIRMED' ? prevTotal : 0;
        const nextConfirmed = updated.status === 'CONFIRMED' ? nextTotal : 0;
        this.stats.confirmedRevenue = Math.max(
          0,
          Number((this.stats.confirmedRevenue + (nextConfirmed - prevConfirmed)).toFixed(2))
        );
      }
      await this.fetchLowStock();
      return updated;
    },

    async deleteLiveOrder(orderId) {
      const res = await OrderService.remove(orderId);
      const idx = this.liveOrders.findIndex((o) => Number(o.id) === Number(orderId));
      if (idx !== -1) {
        const removed = this.liveOrders[idx];
        this.liveOrders.splice(idx, 1);
        this.stats.orderCount = Math.max(0, this.stats.orderCount - 1);
        if (removed.status === 'CONFIRMED') {
          this.stats.confirmedRevenue = Math.max(
            0,
            Number((this.stats.confirmedRevenue - Number(removed.total || 0)).toFixed(2))
          );
        }
      }
      await this.fetchLowStock();
      return res;
    },

    async simulateComment({ text, customerName = 'Live Customer', facebookUserId = null }) {
      if (!this.activeSession) throw new Error('No active live session.');
      const fbUser = facebookUserId || `fb_viewer_${Date.now()}`;
      const res = await LiveService.sendComment(this.activeSession.id, {
        facebook_comment_id: `cmt_sim_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        facebook_user_id: fbUser,
        customer_name: customerName,
        comment_text: text,
      });

      // Instantly refresh
      await this.fetchActiveLive();
      return res;
    },

    startPolling(intervalMs = 4000) {
      if (this.isPolling) return;
      this.isPolling = true;
      this.fetchActiveLive();
      this.pollTimer = setInterval(() => {
        this.fetchActiveLive();
      }, intervalMs);
    },

    stopPolling() {
      if (this.pollTimer) {
        clearInterval(this.pollTimer);
        this.pollTimer = null;
      }
      this.isPolling = false;
    },

    // ─── Real-time Socket Event Handlers ─────────────────────────────────────

    isCurrentLiveSession(data) {
      if (!data?.liveSessionId || !this.activeSession?.id) return true;
      return Number(data.liveSessionId) === Number(this.activeSession.id);
    },

    handleCommentReceived(data) {
      if (!this.isCurrentLiveSession(data)) return;

      // Check if comment belongs to current session or general stream
      const commentObj = {
        id: data.commentId || `cmt_${Date.now()}`,
        live_session_id: data.liveSessionId,
        facebook_comment_id: data.commentId,
        facebook_user_id: data.facebookUserId,
        customer_name: data.customerName,
        comment_text: data.text,
        intent: data.intent,
        product_code: data.productCode,
        quantity: data.quantity,
        confidence: data.confidence,
        processed_at: data.createdAt,
      };

      const existingIdx = this.recentComments.findIndex(
        (c) => c.facebook_comment_id === commentObj.facebook_comment_id
      );
      if (existingIdx !== -1) {
        const prev = this.recentComments[existingIdx];
        this.recentComments[existingIdx] = {
          ...prev,
          ...commentObj,
          customer_name: pickBestCommenterName(commentObj.customer_name, prev?.customer_name),
        };
      } else {
        this.recentComments.unshift(commentObj);
        if (this.recentComments.length > 50) this.recentComments.pop();
        this.stats.commentCount += 1;
      }
    },

    handleOrderCreated(data) {
      if (!this.isCurrentLiveSession(data)) return;

      const orderId = data.orderId || data.id;
      const orderObj = {
        id: orderId,
        live_session_id: data.liveSessionId,
        customer_id: data.customerId,
        customer_name: data.customerName || 'Live Viewer',
        customer_phone: data.customerPhone,
        customer_address: data.customerAddress,
        total: Number(data.total || 0),
        status: data.status || 'NEW',
        items: data.items || [],
        reserved_until: data.reservedUntil,
        created_at: data.createdAt || new Date().toISOString(),
      };

      const existingIdx = this.liveOrders.findIndex((o) => o.id === orderId);
      if (existingIdx !== -1) {
        const prevStatus = this.liveOrders[existingIdx].status;
        const prevTotal = Number(this.liveOrders[existingIdx].total || 0);
        this.liveOrders[existingIdx] = { ...this.liveOrders[existingIdx], ...orderObj };
        if (orderObj.status === 'CONFIRMED' && prevStatus !== 'CONFIRMED') {
          this.stats.confirmedRevenue += orderObj.total;
        } else if (orderObj.status === 'CONFIRMED' && prevStatus === 'CONFIRMED') {
          this.stats.confirmedRevenue += (orderObj.total - prevTotal);
        }
      } else {
        this.liveOrders.unshift(orderObj);
        this.stats.orderCount += 1;
        if (orderObj.status === 'CONFIRMED') {
          this.stats.confirmedRevenue += orderObj.total;
        }
      }
    },

    handleOrderUpdated(data) {
      if (!this.isCurrentLiveSession(data)) return;

      const orderId = Number(data.orderId || data.id);
      const idx = this.liveOrders.findIndex((o) => Number(o.id) === orderId);
      if (idx !== -1) {
        const prevStatus = this.liveOrders[idx].status;
        const prevTotal = Number(this.liveOrders[idx].total || 0);
        const nextTotal = data.total !== undefined ? Number(data.total) : prevTotal;
        const nextStatus = data.status || prevStatus;
        this.liveOrders[idx] = {
          ...this.liveOrders[idx],
          subtotal: data.subtotal !== undefined ? Number(data.subtotal) : this.liveOrders[idx].subtotal,
          total: nextTotal,
          items: data.items || this.liveOrders[idx].items,
          status: nextStatus,
          reserved_until:
            data.reservedUntil !== undefined
              ? data.reservedUntil
              : data.reserved_until !== undefined
                ? data.reserved_until
                : this.liveOrders[idx].reserved_until,
          customer_name:
            data.customerName !== undefined
              ? data.customerName
              : data.customer_name !== undefined
                ? data.customer_name
                : this.liveOrders[idx].customer_name,
          customer_phone:
            data.customerPhone !== undefined
              ? data.customerPhone
              : data.customer_phone !== undefined
                ? data.customer_phone
                : this.liveOrders[idx].customer_phone,
          customer_address:
            data.customerAddress !== undefined
              ? data.customerAddress
              : data.customer_address !== undefined
                ? data.customer_address
                : this.liveOrders[idx].customer_address,
          confirmed_at: data.confirmedAt ?? data.confirmed_at ?? null,
          cancelled_at: data.cancelledAt ?? data.cancelled_at ?? null,
        };

        const prevConfirmed = prevStatus === 'CONFIRMED' ? prevTotal : 0;
        const nextConfirmed = nextStatus === 'CONFIRMED' ? nextTotal : 0;
        if (nextConfirmed !== prevConfirmed) {
          this.stats.confirmedRevenue = Math.max(
            0,
            Number((this.stats.confirmedRevenue + (nextConfirmed - prevConfirmed)).toFixed(2))
          );
        }
      }
    },

    handleOrderDeleted(data) {
      if (!this.isCurrentLiveSession(data)) return;

      const orderId = Number(data?.orderId ?? data?.id);
      if (!orderId) return;
      const idx = this.liveOrders.findIndex((o) => Number(o.id) === orderId);
      if (idx !== -1) {
        const removed = this.liveOrders[idx];
        this.liveOrders.splice(idx, 1);
        this.stats.orderCount = Math.max(0, this.stats.orderCount - 1);
        if (removed.status === 'CONFIRMED') {
          this.stats.confirmedRevenue = Math.max(
            0,
            Number((this.stats.confirmedRevenue - Number(removed.total || 0)).toFixed(2))
          );
        }
      }
    },

    handleStockUpdated(data) {
      const prodId = data.productId;
      const available = Number(data.availableQuantity);

      const idx = this.lowStockProducts.findIndex((p) => p.id === prodId);
      if (available <= 5) {
        const item = {
          id: prodId,
          code: data.productCode,
          name: data.productName || data.productCode,
          stock_quantity: data.stockQuantity,
          reserved_quantity: data.reservedQuantity,
          available_quantity: available,
        };
        if (idx !== -1) {
          this.lowStockProducts[idx] = item;
        } else {
          this.lowStockProducts.push(item);
        }
      } else if (idx !== -1) {
        this.lowStockProducts.splice(idx, 1);
      }
    },

    handleLiveStarted(data) {
      this.commentsDelivery = null;
      this.sessionRequestId += 1;
      this.activeSession = {
        id: data.sessionId,
        title: data.title,
        facebook_page_id: data.facebookPageId,
        facebook_live_id: data.facebookLiveId || null,
        page_name: data.pageName,
        started_at: data.startedAt,
        status: 'LIVE',
      };
      this.liveOrders = [];
      this.recentComments = [];
      this.stats.orderCount = 0;
      this.stats.confirmedRevenue = 0;
      this.stats.commentCount = 0;
    },

    handleLiveEnded(data) {
      this.sessionRequestId += 1;
      if (this.activeSession?.id === data.sessionId) {
        this.activeSession.status = 'ENDED';
        this.activeSession = null;
      }
    },
  },
});
