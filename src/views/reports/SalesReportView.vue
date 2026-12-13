<template>
  <div class="reports-view">
    <div class="page-header">
      <div>
        <h1 class="page-title font-editorial">{{ t('reports.title') }}</h1>
        <p class="page-subtitle">{{ t('reports.subtitle') }}</p>
      </div>

      <ReportExportButtons
        :date-filter="reportStore.dateFilter"
        :status="reportStore.status"
        :search="reportStore.search"
        :live-session-id="reportStore.liveSessionId"
        :live-session-title="reportStore.selectedSession?.title || ''"
        :live-only="reportStore.liveOnly"
        :report-data="reportStore.report"
        :disabled="reportStore.loading"
      />
    </div>

    <DateRangeFilter
      v-model="reportStore.dateFilter"
      :allow-all="true"
      :resolved-range="reportStore.report?.range"
      @change="handleDateRangeChange"
    />

    <!-- Live Session Filter Bar -->
    <div class="live-filter-card">
      <div class="live-filter-top">
        <div class="live-filter-label">
          <Radio :size="15" class="text-rose" />
          <span>{{ t('reports.liveSessionFilterLabel') }}</span>
        </div>

        <div class="live-filter-controls">
          <select
            :value="liveFilterSelectValue"
            class="live-session-select"
            :aria-label="t('reports.liveSessionFilterLabel')"
            @change="handleLiveSelectChange($event.target.value)"
          >
            <option value="">{{ t('reports.allSourcesOption') }}</option>
            <option value="LIVE_ONLY">{{ t('reports.liveSessionsOnlyOption') }}</option>
            <optgroup
              v-if="sessionOptions.length > 0"
              :label="t('reports.liveSessionsGroupLabel', { count: sessionOptions.length })"
            >
              <option
                v-for="sess in sessionOptions"
                :key="sess.id"
                :value="String(sess.id)"
              >
                {{ formatSessionOption(sess) }}
              </option>
            </optgroup>
          </select>

          <button
            v-if="reportStore.liveSessionId || reportStore.liveOnly"
            type="button"
            class="btn-clear-live"
            @click="selectLiveFilter('')"
          >
            <X :size="13" />
            <span>{{ t('reports.clearLiveFilter') }}</span>
          </button>
        </div>
      </div>

      <!-- Quick-switch chips for Live Sessions in this date range (great when live 2+ times/day) -->
      <div v-if="sessionOptions.length > 0" class="live-session-chips">
        <button
          type="button"
          class="live-chip"
          :class="{ 'live-chip--active': !reportStore.liveSessionId && reportStore.liveOnly }"
          @click="selectLiveFilter(reportStore.liveOnly ? '' : 'LIVE_ONLY')"
        >
          <Radio :size="12" />
          <span>{{ t('reports.liveSessionsOnlyShort') }}</span>
        </button>

        <button
          v-for="sess in sessionOptions.slice(0, 8)"
          :key="sess.id"
          type="button"
          class="live-chip"
          :class="{ 'live-chip--active': Number(reportStore.liveSessionId) === Number(sess.id) }"
          @click="selectLiveFilter(Number(reportStore.liveSessionId) === Number(sess.id) ? '' : sess.id)"
        >
          <span v-if="sess.status === 'LIVE'" class="live-dot"></span>
          <span class="live-chip-title">{{ sess.title || t('reports.liveSessionFallback', { id: sess.id }) }}</span>
          <span class="live-chip-meta">{{ formatSessionShortTime(sess) }} · {{ sess.order_count ?? 0 }}</span>
        </button>
      </div>

      <p v-else-if="!reportStore.sessionsLoading" class="live-sessions-empty-hint">
        {{ t('reports.noLiveSessionsInRange') }}
      </p>

      <!-- Active Live Session Banner -->
      <div v-if="activeLiveSession" class="active-live-banner">
        <div class="active-live-info">
          <span class="live-status-tag" :class="activeLiveSession.status === 'LIVE' ? 'live-status-tag--live' : 'live-status-tag--ended'">
            {{ activeLiveSession.status === 'LIVE' ? t('live.liveNow') : t('reports.sessionEndedBadge') }}
          </span>
          <strong>{{ activeLiveSession.title || t('reports.liveSessionFallback', { id: activeLiveSession.id }) }}</strong>
          <span class="active-live-meta">
            #{{ activeLiveSession.id }}
            <template v-if="activeLiveSession.page_name"> · {{ activeLiveSession.page_name }}</template>
            <template v-if="activeLiveSession.started_at"> · {{ formatSessionWindow(activeLiveSession) }}</template>
          </span>
        </div>
        <span class="active-live-export-note">{{ t('reports.exportScopedToLiveNote') }}</span>
      </div>
    </div>

    <!-- Filter Toolbar -->
    <div class="toolbar">
      <div class="search-wrap">
        <Search :size="16" class="search-icon text-muted" />
        <input
          v-model="reportStore.search"
          type="text"
          class="search-input"
          :placeholder="t('orders.searchPlaceholder')"
          @input="debouncedFetch"
        />
      </div>

      <div class="filter-tabs">
        <button
          v-for="tab in statusTabs"
          :key="tab.value"
          type="button"
          class="tab"
          :class="{ 'tab--active': reportStore.status === tab.value }"
          @click="setStatus(tab.value)"
        >
          {{ t(tab.labelKey) }}
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="reportStore.loading" class="metrics-grid">
      <AppSkeleton height="118px" v-for="i in 4" :key="i" />
    </div>

    <!-- Error -->
    <div v-else-if="reportStore.error" class="state-box state-box--error">
      <p>{{ reportStore.error }}</p>
      <button type="button" class="btn btn-outline" @click="loadReport">{{ t('common.retry') }}</button>
    </div>

    <template v-else-if="reportStore.report">
      <!-- KPI Summary -->
      <div class="metrics-grid">
        <MetricCard
          :label="t('reports.confirmedSales')"
          :value="`$${Number(summary.confirmed_revenue || 0).toFixed(2)}`"
          :icon="DollarSign"
          accent="success"
          :subtext="t('reports.confirmedOrdersCount', { count: summary.confirmed_orders || 0 })"
        />
        <MetricCard
          :label="t('reports.pendingValue')"
          :value="`$${Number(summary.pending_revenue || 0).toFixed(2)}`"
          :icon="Clock"
          accent="primary"
          :subtext="t('reports.pendingOrdersCount', { count: summary.new_orders || 0 })"
        />
        <MetricCard
          :label="t('reports.cancelledValue')"
          :value="`$${Number(summary.cancelled_revenue || 0).toFixed(2)}`"
          :icon="XCircle"
          accent="danger"
          :subtext="t('reports.cancelledOrdersCount', { count: summary.cancelled_orders || 0 })"
        />
        <MetricCard
          :label="t('reports.unitsAndAov')"
          :value="summary.units_sold || 0"
          :unit="t('reports.unitsLabel')"
          :icon="PackageCheck"
          accent="info"
          :subtext="`${t('reports.avgOrderValue')}: $${Number(summary.average_order_value || 0).toFixed(2)}`"
        />
      </div>

      <!-- Daily Breakdown + Top Products -->
      <div class="report-columns">
        <section class="panel-card">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">{{ t('reports.dailyBreakdownTitle') }}</h2>
              <p class="panel-sub">{{ t('reports.dailyBreakdownSub') }}</p>
            </div>
          </div>

          <div v-if="dailyRows.length === 0" class="panel-empty">
            {{ t('reports.noDailyData') }}
          </div>

          <div v-else class="table-wrap">
            <table class="report-table">
              <thead>
                <tr>
                  <th>{{ t('reports.colDate') }}</th>
                  <th class="num">{{ t('reports.colTotalOrders') }}</th>
                  <th class="num">{{ t('orders.statusConfirmed') }}</th>
                  <th class="num">{{ t('orders.statusNew') }}</th>
                  <th class="num">{{ t('reports.colConfirmedRevenue') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="day in dailyRows" :key="day.date">
                  <td class="font-mono">{{ day.date }}</td>
                  <td class="num">{{ day.total_orders }}</td>
                  <td class="num text-green">{{ day.confirmed_orders }}</td>
                  <td class="num text-rose">{{ day.new_orders }}</td>
                  <td class="num font-bold text-green">${{ Number(day.confirmed_revenue).toFixed(2) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="panel-card">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">{{ t('reports.topProductsTitle') }}</h2>
              <p class="panel-sub">{{ t('reports.topProductsSub') }}</p>
            </div>
          </div>

          <div v-if="topProducts.length === 0" class="panel-empty">
            {{ t('reports.noTopProducts') }}
          </div>

          <div v-else class="table-wrap">
            <table class="report-table">
              <thead>
                <tr>
                  <th>{{ t('products.colCode') }}</th>
                  <th>{{ t('products.colName') }}</th>
                  <th class="num">{{ t('reports.colUnitsSold') }}</th>
                  <th class="num">{{ t('reports.colRevenue') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="prod in topProducts" :key="`${prod.product_id}-${prod.product_code}`">
                  <td><span class="code-pill">{{ prod.product_code }}</span></td>
                  <td class="font-medium">{{ prod.product_name || '—' }}</td>
                  <td class="num">{{ prod.units_sold }}</td>
                  <td class="num font-bold text-green">${{ Number(prod.revenue).toFixed(2) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <!-- Orders in Range -->
      <section class="panel-card">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">{{ t('reports.ordersListTitle') }} ({{ reportOrders.length }})</h2>
            <p class="panel-sub">{{ t('reports.ordersListSub') }}</p>
          </div>
        </div>

        <div v-if="reportOrders.length === 0" class="panel-empty">
          {{ t('reports.noOrdersInPeriod') }}
        </div>

        <div v-else class="table-wrap">
          <table class="report-table">
            <thead>
              <tr>
                <th>{{ t('orders.colOrder') }}</th>
                <th>{{ t('reports.colDate') }}</th>
                <th>{{ t('orders.colCustomer') }}</th>
                <th>{{ t('orders.colItems') }}</th>
                <th>{{ t('orders.colStatus') }}</th>
                <th class="num">{{ t('orders.colTotal') }}</th>
                <th>{{ t('orders.colActions') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="order in reportOrders" :key="order.id">
                <td>
                  <span class="order-id">#{{ order.id }}</span>
                  <div v-if="order.live_session_title" class="order-live-badge">
                    <Radio :size="10" />
                    <span>{{ order.live_session_title }}</span>
                  </div>
                </td>
                <td class="font-mono text-xs">{{ order.created_at }}</td>
                <td>
                  <div class="font-medium">{{ order.customer_name }}</div>
                  <div v-if="order.customer_phone" class="sub-text">{{ order.customer_phone }}</div>
                </td>
                <td>{{ order.items_summary || '—' }}</td>
                <td>
                  <span class="status-pill" :class="`status-pill--${order.status.toLowerCase()}`">
                    {{ statusLabel(order.status) }}
                  </span>
                </td>
                <td class="num font-bold text-green">${{ Number(order.total).toFixed(2) }}</td>
                <td>
                  <button type="button" class="action-btn" @click="viewOrderDetails(order)">
                    <Eye :size="13" />
                    <span>{{ t('common.details') }}</span>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <OrderDetailsModal
      v-model="detailsModal.open"
      :order="detailsModal.order"
      @confirm="handleOrderUpdated"
      @cancel="handleOrderCancelled"
      @edit="openEditOrderModal"
      @delete="openDeleteOrderDialog"
    />

    <OrderEditModal
      v-model="editModal.open"
      :order="editModal.order"
      :saving="editModal.saving"
      :error="editModal.error"
      @save="handleSaveEditOrder"
    />

    <AppConfirmDialog
      v-model="deleteDialog.open"
      :title="t('orders.deleteConfirmTitle', { id: deleteDialog.order?.id })"
      :message="deleteConfirmMessage"
      :confirm-text="t('orders.deleteConfirmBtn')"
      variant="danger"
      :loading="deleteDialog.deleting"
      @confirm="handleConfirmDeleteOrder"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Search, DollarSign, Clock, XCircle, PackageCheck, Eye, Radio, X } from 'lucide-vue-next';
import { useReportStore } from '../../stores/report.store';
import { useOrderStore } from '../../stores/order.store';
import { useI18n } from '../../composables/useI18n';
import { useToast } from '../../composables/useToast';
import DateRangeFilter from '../../components/ui/DateRangeFilter.vue';
import ReportExportButtons from '../../components/reports/ReportExportButtons.vue';
import MetricCard from '../../components/dashboard/MetricCard.vue';
import AppSkeleton from '../../components/ui/AppSkeleton.vue';
import AppConfirmDialog from '../../components/ui/AppConfirmDialog.vue';
import OrderDetailsModal from '../../components/orders/OrderDetailsModal.vue';
import OrderEditModal from '../../components/orders/OrderEditModal.vue';

const route = useRoute();
const router = useRouter();
const reportStore = useReportStore();
const orderStore = useOrderStore();
const { t } = useI18n();
const toast = useToast();

const statusTabs = [
  { labelKey: 'orders.tabAll', value: 'ALL' },
  { labelKey: 'orders.tabConfirmed', value: 'CONFIRMED' },
  { labelKey: 'orders.tabNew', value: 'NEW' },
  { labelKey: 'orders.tabCancelled', value: 'CANCELLED' },
];

const summary = computed(() => reportStore.report?.summary || {});
const dailyRows = computed(() => reportStore.report?.daily_breakdown || []);
const topProducts = computed(() => reportStore.report?.top_products || []);
const reportOrders = computed(() => reportStore.report?.orders || []);
const activeLiveSession = computed(() => reportStore.report?.live_session || null);

const sessionOptions = computed(() => {
  const list = [...(reportStore.sessions || [])];
  if (
    activeLiveSession.value
    && !list.some((s) => Number(s.id) === Number(activeLiveSession.value.id))
  ) {
    list.unshift({
      ...activeLiveSession.value,
      order_count: summary.value?.total_orders ?? 0,
      confirmed_revenue: summary.value?.confirmed_revenue ?? 0,
    });
  }
  return list;
});

const liveFilterSelectValue = computed(() => {
  if (reportStore.liveSessionId) return String(reportStore.liveSessionId);
  if (reportStore.liveOnly) return 'LIVE_ONLY';
  return '';
});

function formatSessionShortTime(sess) {
  if (!sess?.started_at) return `#${sess?.id}`;
  const d = new Date(sess.started_at);
  if (Number.isNaN(d.getTime())) return `#${sess.id}`;
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const isToday = new Date().toDateString() === d.toDateString();
  if (isToday) return time;
  const dateStr = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  return `${dateStr} ${time}`;
}

function formatSessionWindow(sess) {
  if (!sess?.started_at) return '';
  const start = new Date(sess.started_at);
  const startStr = start.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  if (!sess.ended_at) {
    return `${startStr} — ${t('live.liveNow')}`;
  }
  const end = new Date(sess.ended_at);
  const endStr =
    start.toDateString() === end.toDateString()
      ? end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : end.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  return `${startStr} – ${endStr}`;
}

function formatSessionOption(sess) {
  const prefix = sess.status === 'LIVE' ? '● ' : '';
  const title = sess.title || t('reports.liveSessionFallback', { id: sess.id });
  const time = formatSessionShortTime(sess);
  const count = Number(sess.order_count || 0);
  const rev = Number(sess.confirmed_revenue || 0).toFixed(2);
  return `${prefix}${title} (${time} · ${count} ${t('dashboard.ordersUnit')} · $${rev})`;
}

async function handleDateRangeChange() {
  // Reset specific session when switching date window so sessions match the newly chosen dates
  if (reportStore.liveSessionId) {
    reportStore.liveSessionId = '';
    if (route.query.live_session_id) {
      router.replace({ query: { ...route.query, live_session_id: undefined } }).catch(() => {});
    }
  }
  await Promise.all([reportStore.fetchSessions(), loadReport()]);
}

function handleLiveSelectChange(val) {
  selectLiveFilter(val);
}

async function selectLiveFilter(val) {
  reportStore.setLiveFilter(val);
  const nextQuery = { ...route.query };
  if (reportStore.liveSessionId) {
    nextQuery.live_session_id = String(reportStore.liveSessionId);
  } else {
    delete nextQuery.live_session_id;
  }
  router.replace({ query: nextQuery }).catch(() => {});
  await loadReport();
}

const detailsModal = reactive({
  open: false,
  order: null,
});

function statusLabel(status) {
  const s = (status || '').toLowerCase();
  if (s === 'new') return t('orders.statusNew');
  if (s === 'confirmed') return t('orders.statusConfirmed');
  if (s === 'cancelled') return t('orders.statusCancelled');
  return status;
}

async function loadReport() {
  try {
    await reportStore.fetchReport();
  } catch (_) {}
}

let debounceTimer = null;
function debouncedFetch() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(loadReport, 350);
}

function setStatus(nextStatus) {
  reportStore.status = nextStatus;
  loadReport();
}

async function viewOrderDetails(order) {
  try {
    detailsModal.order = await orderStore.getOrderDetails(order.id);
    detailsModal.open = true;
  } catch (err) {
    toast.error(err.message || 'Failed to load order details.');
  }
}

async function handleOrderUpdated(order) {
  try {
    detailsModal.order = await orderStore.confirmOrder(order.id);
    await loadReport();
  } catch (err) {
    toast.error(err.message || 'Failed to confirm order.');
  }
}

async function handleOrderCancelled(order) {
  if (!confirm(t('orders.confirmCancelPrompt', { id: order.id }))) return;
  try {
    detailsModal.order = await orderStore.cancelOrder(order.id);
    await loadReport();
  } catch (err) {
    toast.error(err.message || 'Failed to cancel order.');
  }
}

const editModal = reactive({
  open: false,
  order: null,
  saving: false,
  error: '',
});

async function openEditOrderModal(order) {
  editModal.error = '';
  try {
    editModal.order = await orderStore.getOrderDetails(order.id);
  } catch {
    editModal.order = order;
  }
  editModal.open = true;
}

async function handleSaveEditOrder({ orderId, payload }) {
  editModal.error = '';
  editModal.saving = true;
  try {
    const updated = await orderStore.updateOrder(orderId, payload);
    editModal.open = false;
    if (detailsModal.open && detailsModal.order?.id === orderId) {
      detailsModal.order = updated;
    }
    await loadReport();
    toast.success(t('orders.toastUpdated', { id: orderId }));
  } catch (err) {
    editModal.error = err.message || t('orders.toastUpdateFailed');
  } finally {
    editModal.saving = false;
  }
}

const deleteDialog = reactive({
  open: false,
  order: null,
  deleting: false,
});

const deleteConfirmMessage = computed(() => {
  const ord = deleteDialog.order;
  if (!ord) return '';
  if (ord.status === 'CONFIRMED') return t('orders.deleteConfirmConfirmed', { id: ord.id });
  if (ord.status === 'NEW') return t('orders.deleteConfirmNew', { id: ord.id });
  return t('orders.deleteConfirmCancelled', { id: ord.id });
});

function openDeleteOrderDialog(order) {
  deleteDialog.order = order;
  deleteDialog.open = true;
}

async function handleConfirmDeleteOrder() {
  const ord = deleteDialog.order;
  if (!ord) return;
  deleteDialog.deleting = true;
  try {
    await orderStore.deleteOrder(ord.id);
    deleteDialog.open = false;
    if (detailsModal.open && detailsModal.order?.id === ord.id) {
      detailsModal.open = false;
      detailsModal.order = null;
    }
    await loadReport();
    toast.success(t('orders.toastDeleted', { id: ord.id }));
  } catch (err) {
    toast.error(err.message || t('orders.toastDeleteFailed'));
  } finally {
    deleteDialog.deleting = false;
  }
}

onMounted(async () => {
  const querySessionId = Number(route.query.live_session_id);
  if (Number.isInteger(querySessionId) && querySessionId > 0) {
    reportStore.setLiveFilter(querySessionId);
  }
  await Promise.all([reportStore.fetchSessions(), loadReport()]);
});
</script>

<style scoped>
.reports-view {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.page-title {
  font-size: 1.85rem;
  font-weight: 700;
  margin: 0;
  color: var(--color-text);
}

.page-subtitle {
  font-size: 0.9rem;
  color: var(--color-text-muted);
  margin: 0.25rem 0 0;
}

/* Live Session Filter Bar */
.live-filter-card {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-lg);
  padding: 0.9rem 1.15rem;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
}

.live-filter-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.85rem;
  flex-wrap: wrap;
}

.live-filter-label {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--color-text);
}

.live-filter-controls {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex: 1;
  min-width: 240px;
  max-width: 560px;
}

.live-session-select {
  flex: 1;
  min-width: 0;
  padding: 0.5rem 0.8rem;
  border-radius: var(--radius-md);
  border: var(--border-muted);
  background: var(--color-bg);
  color: var(--color-text);
  font-size: 0.85rem;
  font-weight: 600;
  font-family: inherit;
  outline: none;
}

.live-session-select:focus {
  border-color: var(--color-primary);
  background: var(--color-bg-surface);
}

.btn-clear-live {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.45rem 0.7rem;
  border-radius: var(--radius-md);
  border: var(--border-subtle);
  background: var(--color-bg);
  color: var(--color-text-muted);
  font-size: 0.78rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  white-space: nowrap;
}

.btn-clear-live:hover {
  background: var(--color-danger-tint);
  border-color: var(--color-danger-border);
  color: var(--color-danger);
}

.live-session-chips {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  flex-wrap: wrap;
}

.live-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.38rem;
  padding: 0.35rem 0.7rem;
  border-radius: var(--radius-full);
  border: var(--border-subtle);
  background: var(--color-bg);
  color: var(--color-text-muted);
  font-size: 0.78rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: all var(--transition-fast);
  max-width: 100%;
}

.live-chip:hover {
  background: var(--color-bg-elevated);
  color: var(--color-text);
}

.live-chip--active {
  background: var(--color-primary-tint);
  border-color: var(--color-primary-border);
  color: var(--color-primary);
}

.live-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--color-primary);
  flex-shrink: 0;
}

.live-chip-title {
  max-width: 190px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.live-chip-meta {
  font-size: 0.72rem;
  opacity: 0.8;
}

.live-sessions-empty-hint {
  margin: 0;
  font-size: 0.8rem;
  color: var(--color-text-muted);
}

.active-live-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  padding: 0.65rem 0.9rem;
  border-radius: var(--radius-md);
  background: var(--color-primary-tint);
  border: 1px solid var(--color-primary-border);
  font-size: 0.82rem;
}

.active-live-info {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  color: var(--color-text);
}

.active-live-meta {
  color: var(--color-text-muted);
  font-size: 0.78rem;
}

.active-live-export-note {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-primary);
}

.live-status-tag {
  font-size: 0.68rem;
  font-weight: 800;
  text-transform: uppercase;
  padding: 0.14rem 0.48rem;
  border-radius: var(--radius-full);
}

.live-status-tag--live {
  background: var(--color-primary);
  color: #ffffff;
}

.live-status-tag--ended {
  background: var(--color-bg-surface);
  color: var(--color-text-muted);
  border: var(--border-subtle);
}

.order-live-badge {
  margin-top: 0.2rem;
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--color-primary);
  background: var(--color-primary-tint);
  padding: 0.1rem 0.4rem;
  border-radius: var(--radius-sm);
  max-width: 165px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.toolbar {
  display: flex;
  gap: 1rem;
  align-items: center;
  flex-wrap: wrap;
}

.search-wrap {
  position: relative;
  flex: 1;
  min-width: 240px;
}

.search-icon {
  position: absolute;
  left: 0.8rem;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
  color: var(--color-text-muted);
}

.search-input {
  width: 100%;
  padding: 0.6rem 0.9rem 0.6rem 2.3rem;
  border-radius: var(--radius-md);
  border: var(--border-muted);
  background: var(--color-bg-surface);
  color: var(--color-text);
  font-size: 0.9rem;
  font-family: inherit;
  outline: none;
}

.search-input:focus {
  border-color: var(--color-primary);
}

.filter-tabs {
  display: flex;
  gap: 0.35rem;
  flex-wrap: wrap;
}

.tab {
  padding: 0.45rem 0.9rem;
  border-radius: var(--radius-full);
  font-size: 0.82rem;
  font-weight: 600;
  font-family: inherit;
  border: var(--border-subtle);
  background: var(--color-bg-surface);
  color: var(--color-text-muted);
  cursor: pointer;
}

.tab--active {
  background: var(--color-primary-tint);
  border-color: var(--color-primary-border);
  color: var(--color-primary);
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 1.25rem;
}

.report-columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
}

.panel-card {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 1.35rem 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.panel-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.panel-title {
  font-size: 1.05rem;
  font-weight: 700;
  margin: 0;
  color: var(--color-text);
}

.panel-sub {
  font-size: 0.8rem;
  color: var(--color-text-muted);
  margin: 0.2rem 0 0;
}

.panel-empty {
  padding: 1.75rem 1rem;
  text-align: center;
  color: var(--color-text-muted);
  font-size: 0.85rem;
  background: var(--color-bg);
  border-radius: var(--radius-md);
}

.table-wrap {
  overflow-x: auto;
}

.report-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.85rem;
}

.report-table th {
  padding: 0.7rem 0.8rem;
  text-align: left;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-text-muted);
  background: var(--color-bg);
  border-bottom: var(--border-subtle);
}

.report-table td {
  padding: 0.72rem 0.8rem;
  border-bottom: var(--border-subtle);
  vertical-align: middle;
}

.report-table th.num,
.report-table td.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.code-pill {
  font-weight: 700;
  font-size: 0.76rem;
  padding: 0.16rem 0.5rem;
  border-radius: 6px;
  background: var(--color-primary-tint);
  color: var(--color-primary);
  border: 1px solid var(--color-primary-border);
  font-family: monospace;
}

.order-id {
  font-weight: 700;
  color: var(--color-primary);
  font-family: monospace;
}

.status-pill {
  display: inline-block;
  padding: 0.2rem 0.6rem;
  border-radius: var(--radius-full);
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
}

.status-pill--new       { background: var(--color-primary-tint); color: var(--color-primary); border: 1px solid var(--color-primary-border); }
.status-pill--confirmed { background: var(--color-success-tint); color: var(--color-success); border: 1px solid var(--color-success-border); }
.status-pill--cancelled { background: var(--color-danger-tint); color: var(--color-danger); border: 1px solid var(--color-danger-border); }

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.3rem 0.65rem;
  border-radius: var(--radius-sm);
  border: var(--border-subtle);
  background: var(--color-bg);
  color: var(--color-text);
  font-size: 0.76rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.action-btn:hover {
  background: var(--color-bg-elevated);
}

.state-box {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-lg);
  padding: 2rem;
  text-align: center;
}

.state-box--error {
  border-color: var(--color-danger-border);
  color: var(--color-danger);
}

.btn-outline {
  margin-top: 0.75rem;
  padding: 0.5rem 1rem;
  border-radius: var(--radius-md);
  border: var(--border-subtle);
  background: var(--color-bg-surface);
  color: var(--color-text);
  font-weight: 600;
  cursor: pointer;
}

.font-mono { font-family: monospace; }
.font-bold { font-weight: 700; }
.font-medium { font-weight: 600; }
.text-xs { font-size: 0.78rem; }
.text-green { color: var(--color-success); }
.text-rose { color: var(--color-primary); }
.sub-text { font-size: 0.75rem; color: var(--color-text-muted); }

@media (max-width: 960px) {
  .report-columns {
    grid-template-columns: 1fr;
  }
}
</style>
