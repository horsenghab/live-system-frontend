import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { createPinia, setActivePinia } from 'pinia';
import {
  formatLocalDate,
  resolveClientDateSpan,
  buildDateQueryParams,
  isDateWithinSpan,
} from '../src/utils/dateRange.js';
import { escapeHtml, buildSalesReportPrintHtml } from '../src/utils/salesPdfPrint.js';
import { translate } from '../src/composables/useI18n.js';

test('frontend dateRange resolves presets and query params accurately', () => {
  const fixedNow = new Date(2026, 10, 27, 18, 0, 0); // 2026-11-27
  assert.equal(formatLocalDate(fixedNow), '2026-11-27');

  assert.deepEqual(resolveClientDateSpan({ preset: 'today' }, fixedNow), {
    startDate: '2026-11-27',
    endDate: '2026-11-27',
  });
  assert.deepEqual(resolveClientDateSpan({ preset: 'yesterday' }, fixedNow), {
    startDate: '2026-11-26',
    endDate: '2026-11-26',
  });
  assert.deepEqual(resolveClientDateSpan({ preset: 'tomorrow' }, fixedNow), {
    startDate: '2026-11-28',
    endDate: '2026-11-28',
  });
  assert.deepEqual(resolveClientDateSpan({ preset: 'last_7_days' }, fixedNow), {
    startDate: '2026-11-21',
    endDate: '2026-11-27',
  });
  assert.deepEqual(resolveClientDateSpan({ preset: 'last_30_days' }, fixedNow), {
    startDate: '2026-10-29',
    endDate: '2026-11-27',
  });
  assert.equal(resolveClientDateSpan({ preset: 'all' }, fixedNow), null);

  assert.deepEqual(buildDateQueryParams({ preset: 'custom', startDate: '2026-11-01', endDate: '2026-11-10' }), {
    preset: 'custom',
    start_date: '2026-11-01',
    end_date: '2026-11-10',
  });
  assert.equal(isDateWithinSpan('2026-11-27', { startDate: '2026-11-21', endDate: '2026-11-27' }), true);
  assert.equal(isDateWithinSpan('2026-11-20', { startDate: '2026-11-21', endDate: '2026-11-27' }), false);
});

test('salesPdfPrint escapes HTML and renders Khmer + English report markup', () => {
  assert.equal(escapeHtml('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');

  const html = buildSalesReportPrintHtml(
    {
      business: { name: 'Khaima Store <VIP>' },
      range: { preset: 'today', start_date: '2026-11-27', end_date: '2026-11-27' },
      filters: { status: 'ALL' },
      generated_at: '2026-11-27T12:00:00.000Z',
      summary: {
        confirmed_revenue: 42.5,
        confirmed_orders: 2,
        pending_revenue: 10,
        new_orders: 1,
        cancelled_revenue: 0,
        cancelled_orders: 0,
        units_sold: 3,
        average_order_value: 21.25,
      },
      daily_breakdown: [
        { date: '2026-11-27', total_orders: 3, confirmed_orders: 2, new_orders: 1, cancelled_orders: 0, confirmed_revenue: 42.5, pending_revenue: 10 },
      ],
      top_products: [
        { product_code: 'KH01', product_name: 'រ៉ូបសូត្រ Khaima', order_count: 2, units_sold: 3, revenue: 42.5 },
      ],
      orders: [
        { id: 12, created_at: '2026-11-27 11:00:00', status: 'CONFIRMED', customer_name: '<b>Sophea</b>', customer_phone: '012345678', items_summary: 'KH01 x2', total: 28 },
      ],
    },
    (key, params) => translate(key, params, 'km')
  );

  assert.ok(html.includes('Khaima Store &lt;VIP&gt;'));
  assert.ok(html.includes('&lt;b&gt;Sophea&lt;/b&gt;'));
  assert.ok(html.includes('រ៉ូបសូត្រ Khaima'));
  assert.ok(html.includes('របាយការណ៍លក់'));
  assert.ok(html.includes('$42.50'));
});

test('salesPdfPrint renders live session scope badge and escapes session title', () => {
  const htmlSingle = buildSalesReportPrintHtml(
    {
      business: { name: 'Velvet Boutique' },
      live_session: {
        id: 88,
        title: 'Morning Live <Session #1>',
        status: 'ENDED',
        page_name: 'Velvet Official',
        started_at: '2026-12-12T03:00:00.000Z',
        ended_at: '2026-12-12T05:00:00.000Z',
      },
      range: { preset: 'all', start_date: null, end_date: null },
      filters: { status: 'ALL', live_session_id: 88, live_only: false },
      generated_at: '2026-12-12T12:00:00.000Z',
      summary: { confirmed_revenue: 120, confirmed_orders: 3, pending_revenue: 0, new_orders: 0, cancelled_revenue: 0, cancelled_orders: 0, units_sold: 4, average_order_value: 40 },
      daily_breakdown: [],
      top_products: [],
      orders: [],
    },
    (key, params) => translate(key, params, 'en')
  );

  assert.ok(htmlSingle.includes('Live Session'));
  assert.ok(htmlSingle.includes('Morning Live &lt;Session #1&gt;'));
  assert.ok(htmlSingle.includes('#88'));
  assert.ok(htmlSingle.includes('Velvet Official'));

  const htmlLiveOnly = buildSalesReportPrintHtml(
    {
      business: { name: 'Velvet Boutique' },
      live_session: null,
      range: { preset: 'today', start_date: '2026-12-12', end_date: '2026-12-12' },
      filters: { status: 'ALL', live_session_id: null, live_only: true },
      generated_at: '2026-12-12T12:00:00.000Z',
      summary: { confirmed_revenue: 80, confirmed_orders: 2, pending_revenue: 0, new_orders: 0, cancelled_revenue: 0, cancelled_orders: 0, units_sold: 2, average_order_value: 40 },
      daily_breakdown: [],
      top_products: [],
      orders: [],
    },
    (key, params) => translate(key, params, 'km')
  );

  assert.ok(htmlLiveOnly.includes('វគ្គ Live'));
  assert.ok(htmlLiveOnly.includes('តែវគ្គ Live ទាំងអស់ប៉ុណ្ណោះ'));
});

test('report.store builds live_session_id and live_only query params cleanly', async () => {
  const require = createRequire(import.meta.url);
  const piniaUrl = pathToFileURL(require.resolve('pinia')).href;
  const dateRangeUrl = new URL('../src/utils/dateRange.js', import.meta.url).href;
  const apiFixtureUrl = `data:text/javascript,${encodeURIComponent('export default {}; // report store fixture')}`;
  const { default: api } = await import(apiFixtureUrl);

  let code = await readFile(new URL('../src/stores/report.store.js', import.meta.url), 'utf8');
  code = code
    .replace("from 'pinia'", `from '${piniaUrl}'`)
    .replace(/from '\.\.\/services\/[^']+'/g, `from '${apiFixtureUrl}'`)
    .replace(/from '\.\.\/utils\/dateRange'/g, `from '${dateRangeUrl}'`);
  const { useReportStore } = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);

  setActivePinia(createPinia());
  const store = useReportStore();

  // Default: all sources with date preset
  assert.deepEqual(store.buildQueryParams(), { status: 'ALL', preset: 'today' });

  // Live sessions only
  store.setLiveFilter('LIVE_ONLY');
  assert.deepEqual(store.buildQueryParams(), { status: 'ALL', preset: 'today', live_only: 'true' });

  // Specific live session -> omits preset='today' so cross-midnight live orders aren't clipped
  store.setLiveFilter(42);
  assert.deepEqual(store.buildQueryParams(), { status: 'ALL', live_session_id: 42 });

  // Fetch sessions stores sessions list
  api.list = async () => ({
    sessions: [
      { id: 42, title: 'Morning Live', order_count: 5, confirmed_revenue: 100 },
      { id: 43, title: 'Evening Live', order_count: 8, confirmed_revenue: 220 },
    ],
  });
  const list = await store.fetchSessions();
  assert.equal(list.length, 2);
  assert.equal(store.selectedSession?.title, 'Morning Live');

  // Clear filter
  store.setLiveFilter('');
  assert.deepEqual(store.buildQueryParams(), { status: 'ALL', preset: 'today' });
});
