/**
 * socket.service.js — Socket.IO client service.
 *
 * Manages real-time connection with the backend, tracks connection state,
 * handles automatic reconnection, and routes incoming domain events to Pinia stores.
 */

import { io } from 'socket.io-client';
import { ref } from 'vue';
import { useLiveStore } from '../stores/live.store';
import { useOrderStore } from '../stores/order.store';
import { useStockStore } from '../stores/stock.store';
import { useDashboardStore } from '../stores/dashboard.store';
import { useToast } from '../composables/useToast';

export const isConnected = ref(false);
export const isConnecting = ref(false);
export const socketError = ref(null);

let socket = null;

export function getSocket() {
  return socket;
}

function refreshStoresAfterRealtimeConnect() {
  try {
    const liveStore = useLiveStore();
    const orderStore = useOrderStore();
    const stockStore = useStockStore();
    const dashboardStore = useDashboardStore();

    liveStore.fetchActiveLive();
    orderStore.fetchOrders({ limit: 30 });
    stockStore.fetchStock();
    dashboardStore.fetchStats();
  } catch (e) {}
}

/**
 * Initialize and connect the Socket.IO client.
 */
export function connectSocket() {
  if (socket?.connected) return socket;

  const url = import.meta.env.VITE_WS_BASE_URL || (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001').replace(/\/api\/v1\/?$/, '');

  isConnecting.value = true;
  socketError.value = null;

  socket = io(url, {
    withCredentials: true,
    transports: ['websocket', 'polling'],
    autoConnect: true,
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: Infinity,
  });

  // ── Connection Handlers ──────────────────────────────────────────────────
  socket.on('connect', () => {
    isConnected.value = true;
    isConnecting.value = false;
    socketError.value = null;
    refreshStoresAfterRealtimeConnect();
  });

  socket.on('disconnect', (reason) => {
    isConnected.value = false;
    isConnecting.value = false;
    if (reason === 'io server disconnect') {
      // Server disconnected socket; manual reconnect
      socket.connect();
    }
  });

  socket.on('connect_error', (err) => {
    isConnecting.value = false;
    socketError.value = err.message;
  });

  socket.io.on('reconnect', () => {
    isConnected.value = true;
    isConnecting.value = false;
    // On reconnect, trigger store refreshes to guarantee synchronisation
    refreshStoresAfterRealtimeConnect();
  });

  // ── Domain Event Listeners ───────────────────────────────────────────────

  // 1. comment.received
  socket.on('comment.received', (data) => {
    const liveStore = useLiveStore();
    liveStore.handleCommentReceived(data);
  });

  // 2. order.created
  socket.on('order.created', (data) => {
    const liveStore = useLiveStore();
    const orderStore = useOrderStore();
    const dashboardStore = useDashboardStore();
    const toast = useToast();

    liveStore.handleOrderCreated(data);
    orderStore.handleOrderCreated(data);
    dashboardStore.handleOrderCreated(data);

    toast.success(`New order #${data.orderId} created for ${data.customerName || 'customer'}!`, '🎉 New Order');
  });

  // 3. order.updated
  socket.on('order.updated', (data) => {
    const liveStore = useLiveStore();
    const orderStore = useOrderStore();
    const dashboardStore = useDashboardStore();
    const toast = useToast();

    liveStore.handleOrderUpdated(data);
    orderStore.handleOrderUpdated(data);
    dashboardStore.handleOrderUpdated(data);

    const isCartMerge =
      data.updateReason === 'MERGED'
      || (!data.updateReason && data.status === 'NEW' && data.items && data.items.length > 0);
    if (isCartMerge) {
      toast.info(`Cart #${data.orderId} updated for ${data.customerName || 'customer'} ($${Number(data.total).toFixed(2)})!`, '🛒 Live Cart Merged');
    }
  });

  // 3b. order.deleted
  socket.on('order.deleted', (data) => {
    const liveStore = useLiveStore();
    const orderStore = useOrderStore();
    const dashboardStore = useDashboardStore();

    liveStore.handleOrderDeleted(data);
    orderStore.handleOrderDeleted(data);
    dashboardStore.handleOrderDeleted(data);
  });

  // 4. stock.updated
  socket.on('stock.updated', (data) => {
    const stockStore = useStockStore();
    const liveStore = useLiveStore();

    stockStore.handleStockUpdated(data);
    liveStore.handleStockUpdated(data);
  });

  // 5. stock.low
  socket.on('stock.low', (data) => {
    const toast = useToast();
    toast.info(`Product ${data.productCode} is low on stock (${data.availableQuantity} units left)!`, '⚠️ Low Stock Warning');
  });

  // 6. live.started
  socket.on('live.started', (data) => {
    const liveStore = useLiveStore();
    const dashboardStore = useDashboardStore();
    const toast = useToast();

    liveStore.handleLiveStarted(data);
    dashboardStore.handleLiveStarted(data);
    toast.info(`Live broadcast "${data.title}" started!`, '🔴 Broadcast Started');
  });

  // 7. live.ended
  socket.on('live.ended', (data) => {
    const liveStore = useLiveStore();
    const dashboardStore = useDashboardStore();
    const toast = useToast();

    liveStore.handleLiveEnded(data);
    dashboardStore.handleLiveEnded(data);
    toast.info('Live broadcast has ended.', 'Live Ended');
  });

  return socket;
}

/**
 * Disconnect socket cleanly on logout.
 */
export function disconnectSocket() {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
  isConnected.value = false;
  isConnecting.value = false;
}

export default {
  connectSocket,
  disconnectSocket,
  getSocket,
  isConnected,
  isConnecting,
  socketError,
};
