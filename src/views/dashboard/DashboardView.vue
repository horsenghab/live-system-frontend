<template>
  <div class="dashboard-view">
    <!-- Page Header (Velvet Boutique Editorial Style) -->
    <div class="dashboard-header">
      <div>
        <h1 class="page-title font-editorial">
          <span>{{ t('dashboard.greeting', { name: ownerName }) }}</span>
          <Sparkles class="inline-icon text-primary" :size="22" />
        </h1>
        <p class="page-subtitle">{{ t('dashboard.subtitle') }}</p>
      </div>

      <div class="header-actions">
        <RouterLink to="/reports" class="btn btn-outline">
          <BarChart3 :size="16" />
          <span>{{ t('dashboard.salesReportsBtn') }}</span>
        </RouterLink>
        <RouterLink to="/live" class="btn btn-live">
          <span class="pulse-dot" v-if="dashboardStore.stats.active_live"></span>
          <Radio :size="16" />
          <span>{{ t('dashboard.liveCenterBtn') }}</span>
        </RouterLink>
        <RouterLink to="/products" class="btn btn-primary">
          <Plus :size="16" />
          <span>{{ t('dashboard.addProductBtn') }}</span>
        </RouterLink>
      </div>
    </div>

    <!-- Date Range Filter + Quick Export -->
    <div class="dashboard-filter-row">
      <DateRangeFilter
        v-model="dashboardStore.dateFilter"
        :resolved-range="dashboardStore.stats.range"
        @change="onDateFilterChange"
      />
      <ReportExportButtons :date-filter="dashboardStore.dateFilter" />
    </div>

    <!-- Active Live Alert Banner -->
    <div v-if="dashboardStore.stats.active_live" class="live-active-banner">
      <div class="banner-left">
        <div class="live-badge-glow">
          <Radio :size="12" />
          <span>{{ t('dashboard.liveNowBadge') }}</span>
        </div>
        <div>
          <h3 class="banner-title">{{ dashboardStore.stats.active_live.title }}</h3>
          <p class="banner-sub">
            {{ t('dashboard.broadcastingOn') }}
            <img
              v-if="activeLiveAvatarUrl"
              :src="activeLiveAvatarUrl"
              :alt="dashboardStore.stats.active_live.page_name || 'Facebook Page'"
              referrerpolicy="no-referrer"
              class="banner-page-avatar"
              @error="activeLiveAvatarBroken = true"
            />
            <strong>{{ dashboardStore.stats.active_live.page_name || 'Facebook Page' }}</strong>
          </p>
        </div>
      </div>
      <RouterLink to="/live" class="btn btn-live-cta">
        <span>{{ t('dashboard.openLiveConsole') }}</span>
        <ArrowRight :size="16" />
      </RouterLink>
    </div>

    <!-- Metrics Grid (4-card row) -->
    <div class="metrics-grid">
      <MetricCard
        :label="revenueMetricLabel"
        :value="`$${Number(dashboardStore.stats.revenue ?? dashboardStore.stats.revenue_today ?? 0).toFixed(2)}`"
        :icon="DollarSign"
        accent="success"
        :subtext="t('dashboard.pendingRevenueSubtext', { amount: Number(dashboardStore.stats.pending_revenue || 0).toFixed(2) })"
      />

      <MetricCard
        :label="ordersMetricLabel"
        :value="dashboardStore.stats.orders.total ?? dashboardStore.stats.orders.today"
        :unit="t('dashboard.ordersUnit')"
        :icon="ShoppingBag"
        accent="primary"
        :subtext="t('dashboard.ordersSubtext', { pending: dashboardStore.stats.orders.new, confirmed: dashboardStore.stats.orders.confirmed })"
      />

      <MetricCard
        :label="t('dashboard.broadcastStatus')"
        :value="dashboardStore.stats.active_live ? t('dashboard.statusLive') : t('dashboard.statusOffline')"
        :icon="Radio"
        :accent="dashboardStore.stats.active_live ? 'danger' : 'info'"
        :subtext="dashboardStore.stats.active_live ? dashboardStore.stats.active_live.page_name : t('dashboard.noStreamActive')"
      />

      <MetricCard
        :label="t('dashboard.totalCustomers')"
        :value="dashboardStore.stats.customers_total"
        :icon="Users"
        accent="info"
        :subtext="t('dashboard.customersRangeSubtext', { count: dashboardStore.stats.customers_in_range || 0 })"
      />
    </div>

    <!-- Dashboard Content Columns: Low Stock Alerts + Quick Stream Status -->
    <div class="dashboard-columns">
      <!-- Low Stock Column -->
      <div class="column-card">
        <div class="column-header">
          <div>
            <h2 class="column-title">
              <AlertTriangle class="title-icon text-amber" :size="18" />
              <span>{{ t('dashboard.lowStockTitle') }}</span>
            </h2>
            <p class="column-subtitle">{{ t('dashboard.lowStockSubtitle') }}</p>
          </div>
          <RouterLink to="/stock" class="column-link">{{ t('dashboard.viewInventory') }}</RouterLink>
        </div>

        <div v-if="dashboardStore.loading" class="column-loading">
          <AppSkeleton height="44px" v-for="i in 3" :key="i" style="margin-bottom: 0.75rem;" />
        </div>

        <div v-else-if="dashboardStore.stats.low_stock.length === 0" class="empty-column">
          <CheckCircle class="empty-icon text-green" :size="36" />
          <p class="empty-text">{{ t('dashboard.allStockHealthy') }}</p>
        </div>

        <div v-else class="low-stock-list">
          <div
            v-for="item in dashboardStore.stats.low_stock"
            :key="item.id"
            class="low-stock-item"
          >
            <div class="item-info">
              <span class="product-code-badge">{{ item.code }}</span>
              <span v-if="item.name" class="product-name">{{ item.name }}</span>
            </div>

            <div class="item-stock">
              <StockIndicator :available="item.available_quantity" />
              <RouterLink :to="{ path: '/stock', query: { search: item.code } }" class="btn-restock">
                <Plus :size="12" />
                <span>{{ t('dashboard.restock') }}</span>
              </RouterLink>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Stream Status & Real-time Info -->
      <div class="column-card">
        <div class="column-header">
          <div>
            <h2 class="column-title">
              <Zap class="title-icon text-primary" :size="18" />
              <span>{{ t('dashboard.liveOverviewTitle') }}</span>
            </h2>
            <p class="column-subtitle">{{ t('dashboard.liveOverviewSubtitle') }}</p>
          </div>
          <RouterLink to="/orders" class="column-link">{{ t('dashboard.allOrders') }}</RouterLink>
        </div>

        <div class="stream-status-box">
          <div class="status-row">
            <span class="status-label">{{ t('dashboard.broadcastStatus') }}</span>
            <span class="status-val" :class="dashboardStore.stats.active_live ? 'text-danger font-bold' : 'text-muted'">
              {{ dashboardStore.stats.active_live ? t('dashboard.broadcastingLive') : t('dashboard.offline') }}
            </span>
          </div>

          <div class="status-row">
            <span class="status-label">{{ t('dashboard.pendingConfirmation') }}</span>
            <span class="status-val text-primary font-bold">
              {{ dashboardStore.stats.orders.new }}
            </span>
          </div>

          <div class="status-row">
            <span class="status-label">{{ t('dashboard.confirmedInRange') }}</span>
            <span class="status-val text-green font-bold">
              {{ dashboardStore.stats.orders.confirmed }}
            </span>
          </div>

          <div class="status-row">
            <span class="status-label">{{ t('dashboard.activeCatalogue') }}</span>
            <span class="status-val font-bold">
              {{ dashboardStore.stats.products_active }}
            </span>
          </div>

          <div class="quick-cta-row">
            <RouterLink to="/live" class="btn btn-primary btn-block">
              <span>{{ t('dashboard.openOrderConsole') }}</span>
              <ArrowRight :size="16" />
            </RouterLink>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useAuthStore } from '../../stores/auth.store';
import { useDashboardStore } from '../../stores/dashboard.store';
import { useI18n } from '../../composables/useI18n';
import MetricCard from '../../components/dashboard/MetricCard.vue';
import StockIndicator from '../../components/stock/StockIndicator.vue';
import AppSkeleton from '../../components/ui/AppSkeleton.vue';
import DateRangeFilter from '../../components/ui/DateRangeFilter.vue';
import ReportExportButtons from '../../components/reports/ReportExportButtons.vue';
import {
  Sparkles,
  DollarSign,
  ShoppingBag,
  Radio,
  Users,
  AlertTriangle,
  CheckCircle,
  Plus,
  Zap,
  ArrowRight,
  BarChart3,
} from 'lucide-vue-next';

const auth = useAuthStore();
const dashboardStore = useDashboardStore();
const { t } = useI18n();

const ownerName = computed(() => auth.currentUser?.name || t('nav.owner'));
const activeLiveAvatarBroken = ref(false);
const activeLiveAvatarUrl = computed(() => {
  if (activeLiveAvatarBroken.value) return null;
  return dashboardStore.stats.active_live?.page_picture_url || null;
});

watch(
  () => dashboardStore.stats.active_live?.page_picture_url,
  () => {
    activeLiveAvatarBroken.value = false;
  }
);

const revenueMetricLabel = computed(() => {
  const preset = dashboardStore.dateFilter.preset || 'today';
  return preset === 'today'
    ? t('dashboard.revenueToday')
    : `${t('reports.confirmedSales')} (${t(`dateRange.${preset}`)})`;
});

const ordersMetricLabel = computed(() => {
  const preset = dashboardStore.dateFilter.preset || 'today';
  return preset === 'today'
    ? t('dashboard.ordersToday')
    : `${t('nav.orders')} (${t(`dateRange.${preset}`)})`;
});

function onDateFilterChange(nextFilter) {
  dashboardStore.fetchStats(nextFilter);
}

onMounted(() => {
  dashboardStore.fetchStats();
});
</script>

<style scoped>
.dashboard-view {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.dashboard-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1.5rem;
  flex-wrap: wrap;
}

.page-title {
  font-size: 1.9rem;
  font-weight: 700;
  color: var(--color-text);
  margin: 0 0 0.35rem;
  display: flex;
  align-items: center;
  gap: 0.55rem;
}

.inline-icon {
  display: inline-block;
  vertical-align: middle;
}

.title-icon {
  margin-right: 0.35rem;
  vertical-align: -2px;
}

.page-subtitle {
  font-size: 0.95rem;
  color: var(--color-text-muted);
  margin: 0;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.6rem 1.25rem;
  border-radius: var(--radius-md);
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  border: 1px solid transparent;
  transition: all var(--transition-fast);
}

.btn-primary {
  background: linear-gradient(135deg, var(--color-primary), var(--color-primary-hover));
  color: white;
  box-shadow: 0 4px 14px rgba(225, 29, 72, 0.22);
}
.btn-primary:hover {
  background: linear-gradient(135deg, var(--color-primary-hover), #9f1239);
  transform: translateY(-1px);
  color: white;
  box-shadow: 0 6px 18px rgba(225, 29, 72, 0.3);
}

.btn-outline {
  background: var(--color-bg-surface);
  color: var(--color-text);
  border-color: #d6cec2;
}
.btn-outline:hover {
  background: var(--color-bg-elevated);
  color: var(--color-text);
}

.dashboard-filter-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.btn-live {
  background: var(--color-primary-tint);
  color: var(--color-primary);
  border-color: var(--color-primary-border);
}
.btn-live:hover {
  background: #ffe4e6;
  color: var(--color-primary-hover);
}

.btn-live-cta {
  background: var(--color-bg-surface);
  color: var(--color-primary);
  font-weight: 700;
  box-shadow: var(--shadow-sm);
}
.btn-live-cta:hover {
  background: var(--color-bg);
}

.btn-block {
  width: 100%;
  justify-content: center;
}

.pulse-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-primary);
  animation: pulse-dot 1.5s infinite;
}

/* ─── Live Active Banner (Velvet Rose Glow) ─────────────────────────────── */
.live-active-banner {
  background: linear-gradient(90deg, var(--color-primary-tint), #fff7ed);
  border: 1px solid var(--color-primary-border);
  border-radius: var(--radius-lg);
  padding: 1.25rem 1.75rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  flex-wrap: wrap;
  box-shadow: 0 4px 16px rgba(225, 29, 72, 0.08);
}

.banner-left {
  display: flex;
  align-items: center;
  gap: 1.25rem;
}

.live-badge-glow {
  background: var(--color-primary);
  color: white;
  font-size: 0.75rem;
  font-weight: 800;
  padding: 0.35rem 0.85rem;
  border-radius: var(--radius-full);
  box-shadow: 0 0 14px rgba(225, 29, 72, 0.35);
  letter-spacing: 0.05em;
  display: flex;
  align-items: center;
  gap: 0.35rem;
}

.banner-title {
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--color-text);
  margin: 0 0 0.15rem;
}

.banner-sub {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  flex-wrap: wrap;
  font-size: 0.825rem;
  color: var(--color-text-muted);
  margin: 0;
}

.banner-page-avatar {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid rgba(15, 23, 42, 0.12);
}

/* ─── Metrics Grid ───────────────────────────────────────────────────────── */
.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1.25rem;
}

/* ─── Dashboard Columns ─────────────────────────────────────────────────── */
.dashboard-columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
}

.column-card {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.column-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  border-bottom: var(--border-subtle);
  padding-bottom: 1rem;
}

.column-title {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--color-text);
  margin: 0 0 0.2rem;
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.column-subtitle {
  font-size: 0.825rem;
  color: var(--color-text-muted);
  margin: 0;
}

.column-link {
  font-size: 0.825rem;
  font-weight: 600;
  color: var(--color-primary);
  text-decoration: none;
  white-space: nowrap;
}
.column-link:hover {
  text-decoration: underline;
}

.empty-column {
  padding: 2.5rem 1rem;
  text-align: center;
  color: var(--color-text-muted);
  font-size: 0.875rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.low-stock-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.low-stock-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.85rem 1.15rem;
  border-radius: var(--radius-md);
  background: var(--color-bg);
  border: var(--border-subtle);
}

.item-info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.product-code-badge {
  font-weight: 800;
  font-size: 0.8rem;
  padding: 0.2rem 0.55rem;
  border-radius: 6px;
  background: var(--color-primary-tint);
  color: var(--color-primary);
  border: 1px solid var(--color-primary-border);
  font-family: monospace;
}

.product-name {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-text);
}

.item-stock {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.btn-restock {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--color-primary);
  text-decoration: none;
  padding: 0.28rem 0.7rem;
  border-radius: var(--radius-full);
  background: var(--color-primary-tint);
  border: 1px solid var(--color-primary-border);
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
}
.btn-restock:hover {
  background: #ffe4e6;
}

.stream-status-box {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.65rem 0;
  border-bottom: var(--border-subtle);
  font-size: 0.875rem;
}

.status-label {
  color: var(--color-text-muted);
}

.status-val {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.text-green { color: var(--color-success); }
.text-primary { color: var(--color-primary); }
.text-danger { color: var(--color-danger); }
.text-amber { color: var(--color-warning); }
.text-muted { color: var(--color-text-faint); }
.font-bold { font-weight: 700; }

.quick-cta-row {
  margin-top: 0.75rem;
}

@keyframes pulse-dot {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

@media (max-width: 900px) {
  .dashboard-columns {
    grid-template-columns: 1fr;
  }
}
</style>
