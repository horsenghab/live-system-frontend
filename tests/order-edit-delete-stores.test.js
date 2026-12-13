import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { createPinia, setActivePinia } from 'pinia';

const require = createRequire(import.meta.url);
const piniaUrl = pathToFileURL(require.resolve('pinia')).href;
const dateRangeUrl = new URL('../src/utils/dateRange.js', import.meta.url).href;

const apiFixtureUrl = `data:text/javascript,${encodeURIComponent('export default {}; // order edit/delete fixtures')}`;
const { default: api } = await import(apiFixtureUrl);

async function loadStoreModule(relPath) {
  let code = await readFile(new URL(relPath, import.meta.url), 'utf8');
  code = code
    .replace("from 'pinia'", `from '${piniaUrl}'`)
    .replace(/from '\.\.\/services\/[^']+'/g, `from '${apiFixtureUrl}'`)
    .replace(/from '\.\.\/utils\/dateRange'/g, `from '${dateRangeUrl}'`);
  return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
}

const { useOrderStore } = await loadStoreModule('../src/stores/order.store.js');
const { useLiveStore } = await loadStoreModule('../src/stores/live.store.js');
const { useDashboardStore } = await loadStoreModule('../src/stores/dashboard.store.js');

test('order.store updates and deletes orders cleanly and stays idempotent with Socket.IO events', async () => {
  setActivePinia(createPinia());
  const store = useOrderStore();
  store.orders = [
    { id: 101, customer_name: 'Old', status: 'NEW', total: 20, items: [] },
    { id: 102, customer_name: 'Keep', status: 'CONFIRMED', total: 50, items: [] },
  ];
  store.total = 2;

  api.update = async (id, payload) => ({
    order: {
      id,
      customer_name: payload.customer.name,
      status: 'CONFIRMED',
      total: 35,
      items: [{ id: 1, product_code: 'A01', quantity: 2 }],
    },
  });
  api.remove = async () => ({ deleted: true });

  const updated = await store.updateOrder(101, { customer: { name: 'Fixed Name' } });
  assert.equal(updated.customer_name, 'Fixed Name');
  assert.equal(store.orders[0].total, 35);
  assert.equal(store.orders[0].status, 'CONFIRMED');

  // Delete via REST then receive duplicate socket event -> total only decrements once
  await store.deleteOrder(101);
  assert.equal(store.orders.length, 1);
  assert.equal(store.total, 1);

  store.handleOrderDeleted({ orderId: 101, status: 'CONFIRMED', total: 35 });
  assert.equal(store.orders.length, 1);
  assert.equal(store.total, 1);

  // Socket-only delete removes remaining order
  store.handleOrderDeleted({ orderId: 102, status: 'CONFIRMED', total: 50 });
  assert.equal(store.orders.length, 0);
  assert.equal(store.total, 0);
});

test('live.store accurately updates confirmedRevenue and orderCount on edit and delete', async () => {
  setActivePinia(createPinia());
  const store = useLiveStore();
  store.activeSession = { id: 7, status: 'LIVE' };
  store.liveOrders = [
    { id: 201, live_session_id: 7, status: 'CONFIRMED', total: 60, customer_name: 'Buyer 1', items: [] },
    { id: 202, live_session_id: 7, status: 'NEW', total: 25, customer_name: 'Buyer 2', items: [] },
  ];
  store.stats = { orderCount: 2, confirmedRevenue: 60, commentCount: 5 };

  api.list = async () => ({ products: [] });
  api.update = async (id, payload) => ({
    order: {
      id,
      live_session_id: 7,
      status: payload.status || 'CONFIRMED',
      total: 40,
      customer_name: 'Buyer 1 Fixed',
      items: [],
    },
  });
  api.remove = async () => ({ deleted: true });

  // Edit confirmed order total from $60 -> $40
  await store.updateLiveOrder(201, { status: 'CONFIRMED' });
  assert.equal(store.stats.confirmedRevenue, 40);
  assert.equal(store.liveOrders[0].customer_name, 'Buyer 1 Fixed');

  // Duplicate socket order.updated must NOT double-adjust confirmedRevenue
  store.handleOrderUpdated({
    orderId: 201,
    liveSessionId: 7,
    status: 'CONFIRMED',
    total: 40,
    previousStatus: 'CONFIRMED',
    previousTotal: 60,
    updateReason: 'EDITED',
  });
  assert.equal(store.stats.confirmedRevenue, 40);

  // Revert confirmed order #201 to CANCELLED via socket -> subtracts $40
  store.handleOrderUpdated({
    orderId: 201,
    liveSessionId: 7,
    status: 'CANCELLED',
    total: 40,
    previousStatus: 'CONFIRMED',
    previousTotal: 40,
    updateReason: 'EDITED',
  });
  assert.equal(store.stats.confirmedRevenue, 0);

  // Delete NEW order #202
  await store.deleteLiveOrder(202);
  assert.equal(store.liveOrders.length, 1);
  assert.equal(store.stats.orderCount, 1);
  assert.equal(store.stats.confirmedRevenue, 0);

  // Duplicate socket order.deleted does not double-decrement
  store.handleOrderDeleted({ orderId: 202, liveSessionId: 7, status: 'NEW', total: 25 });
  assert.equal(store.stats.orderCount, 1);
});

test('dashboard.store reconciles status counts and revenue on edit and delete events', () => {
  setActivePinia(createPinia());
  const store = useDashboardStore();
  store.dateFilter = { preset: 'today', startDate: '', endDate: '' };
  store.stats.orders = { today: 3, total: 3, new: 1, confirmed: 2, cancelled: 0 };
  store.stats.revenue = 100;
  store.stats.revenue_today = 100;

  // Edit a CONFIRMED order from $60 to $45
  store.handleOrderUpdated({
    status: 'CONFIRMED',
    total: 45,
    previousStatus: 'CONFIRMED',
    previousTotal: 60,
    updateReason: 'EDITED',
  });
  assert.equal(store.stats.orders.confirmed, 2);
  assert.equal(store.stats.revenue, 85);

  // Change CONFIRMED ($45) -> CANCELLED
  store.handleOrderUpdated({
    status: 'CANCELLED',
    total: 45,
    previousStatus: 'CONFIRMED',
    previousTotal: 45,
    updateReason: 'EDITED',
  });
  assert.equal(store.stats.orders.confirmed, 1);
  assert.equal(store.stats.orders.cancelled, 1);
  assert.equal(store.stats.revenue, 40);

  // Delete remaining CONFIRMED order ($40)
  store.handleOrderDeleted({ status: 'CONFIRMED', total: 40 });
  assert.equal(store.stats.orders.total, 2);
  assert.equal(store.stats.orders.confirmed, 0);
  assert.equal(store.stats.revenue, 0);
});
