<template>
  <div class="dashboard-layout">
    <!-- App Toast Overlay -->
    <AppToast />

    <!-- Sidebar Navigation (Velvet Boutique Editorial Style) -->
    <aside class="sidebar">
      <!-- Brand Logo -->
      <div class="sidebar__brand">
        <RouterLink to="/dashboard" class="brand-link">
          <img
            :src="brandLogo"
            :alt="t('brand.systemName')"
            class="brand-logo-img"
            width="40"
            height="40"
          />
          <div class="brand-text-wrap">
            <span class="brand-text font-editorial">{{ t('brand.name') }}</span>
            <span class="brand-badge">{{ t('brand.edition') }}</span>
          </div>
        </RouterLink>
      </div>

      <!-- Main Navigation Links -->
      <nav class="sidebar__nav">
        <div class="nav-group">
          <span class="nav-group__label">{{ t('nav.overviewSection') }}</span>

          <RouterLink to="/dashboard" class="nav-item" active-class="nav-item--active">
            <LayoutDashboard class="nav-item__icon" :size="18" />
            <span class="nav-item__text">{{ t('nav.dashboard') }}</span>
          </RouterLink>

          <RouterLink to="/live" class="nav-item nav-item--live" active-class="nav-item--active">
            <Radio class="nav-item__icon" :size="18" />
            <span class="nav-item__text">{{ t('nav.liveControl') }}</span>
            <span v-if="liveStore.isLive" class="live-pill">{{ t('nav.liveBadge') }}</span>
          </RouterLink>
        </div>

        <div class="nav-group">
          <span class="nav-group__label">{{ t('nav.commerceSection') }}</span>

          <RouterLink to="/orders" class="nav-item" active-class="nav-item--active">
            <ShoppingBag class="nav-item__icon" :size="18" />
            <span class="nav-item__text">{{ t('nav.orders') }}</span>
            <span v-if="newOrdersCount > 0" class="count-pill">
              {{ newOrdersCount }}
            </span>
          </RouterLink>

          <RouterLink to="/reports" class="nav-item" active-class="nav-item--active">
            <BarChart3 class="nav-item__icon" :size="18" />
            <span class="nav-item__text">{{ t('nav.reports') }}</span>
          </RouterLink>

          <RouterLink to="/products" class="nav-item" active-class="nav-item--active">
            <Tag class="nav-item__icon" :size="18" />
            <span class="nav-item__text">{{ t('nav.products') }}</span>
          </RouterLink>

          <RouterLink to="/keywords" class="nav-item" active-class="nav-item--active">
            <Hash class="nav-item__icon" :size="18" />
            <span class="nav-item__text">{{ t('nav.keywords') }}</span>
          </RouterLink>

          <RouterLink to="/stock" class="nav-item" active-class="nav-item--active">
            <Boxes class="nav-item__icon" :size="18" />
            <span class="nav-item__text">{{ t('nav.inventory') }}</span>
          </RouterLink>

          <RouterLink to="/customers" class="nav-item" active-class="nav-item--active">
            <Users class="nav-item__icon" :size="18" />
            <span class="nav-item__text">{{ t('nav.customers') }}</span>
          </RouterLink>
        </div>

        <div class="nav-group">
          <span class="nav-group__label">{{ t('nav.platformSection') }}</span>

          <RouterLink to="/facebook" class="nav-item" active-class="nav-item--active">
            <Globe class="nav-item__icon" :size="18" />
            <span class="nav-item__text">{{ t('nav.facebookPages') }}</span>
          </RouterLink>

          <RouterLink to="/settings" class="nav-item" active-class="nav-item--active">
            <Settings class="nav-item__icon" :size="18" />
            <span class="nav-item__text">{{ t('nav.settings') }}</span>
          </RouterLink>
        </div>

        <!-- Floating Live Broadcast Widget in Sidebar -->
        <div class="sidebar-widget" :class="{ 'sidebar-widget--live': liveStore.isLive }">
          <div class="widget-header">
            <span class="widget-dot" :class="{ 'widget-dot--live': liveStore.isLive }"></span>
            <span class="widget-title">
              {{ liveStore.isLive ? t('nav.broadcastRunning') : t('nav.streamReady') }}
            </span>
          </div>
          <p class="widget-desc">
            {{
              liveStore.isLive
                ? t('nav.ordersReceivedLive', { count: liveStore.liveOrders.length })
                : t('nav.startSessionPrompt')
            }}
          </p>
          <RouterLink to="/live" class="widget-btn">
            {{ liveStore.isLive ? t('nav.openConsole') : t('nav.goLive') }}
          </RouterLink>
        </div>
      </nav>

      <!-- User / Business Profile Footer -->
      <div class="sidebar__footer">
        <div class="user-profile">
          <div class="user-avatar">
            {{ userInitial }}
          </div>
          <div class="user-info">
            <span class="user-name">{{ auth.currentUser?.name || t('nav.owner') }}</span>
            <span class="user-business">{{ auth.currentBusiness?.name || t('nav.myShop') }}</span>
          </div>
        </div>

        <button
          id="btn-sidebar-logout"
          class="btn-logout"
          :title="t('common.signOut')"
          @click="handleLogout"
        >
          <LogOut :size="18" />
        </button>
      </div>
    </aside>

    <!-- Main Content Area -->
    <div class="main-wrapper">
      <!-- Top Header (Velvet Boutique Frosted Ivory) -->
      <header class="top-header">
        <div class="top-header__left">
          <div class="shop-badge">
            <Store :size="15" class="shop-icon" />
            <span class="shop-name">{{ auth.currentBusiness?.name || t('nav.myShop') }}</span>
          </div>

          <div
            class="realtime-status-tag"
            :class="isConnected ? 'status--connected' : isConnecting ? 'status--connecting' : 'status--disconnected'"
          >
            <span class="status-dot"></span>
            {{
              isConnected
                ? t('nav.liveRealtime')
                : isConnecting
                  ? t('nav.connecting')
                  : t('nav.offlineMode')
            }}
          </div>
        </div>

        <div class="top-header__right">
          <LanguageSwitcher />

          <RouterLink v-if="!liveStore.isLive" to="/live" class="header-live-btn">
            <Radio :size="14" />
            <span>{{ t('nav.goLive') }}</span>
          </RouterLink>
          <RouterLink v-else to="/live" class="header-live-btn header-live-btn--active">
            <Radio :size="14" />
            <span>{{ t('nav.liveNowCount', { count: liveStore.liveOrders.length }) }}</span>
          </RouterLink>

          <button class="header-logout-btn" @click="handleLogout">
            {{ t('common.signOut') }}
          </button>
        </div>
      </header>

      <!-- Routed View Container -->
      <main class="page-content">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted } from 'vue';
import { useAuthStore } from '../stores/auth.store';
import { useLiveStore } from '../stores/live.store';
import { useOrderStore } from '../stores/order.store';
import { useI18n } from '../composables/useI18n';
import { connectSocket, disconnectSocket, isConnected, isConnecting } from '../services/socket.service';
import {
  LayoutDashboard,
  Radio,
  ShoppingBag,
  BarChart3,
  Tag,
  Hash,
  Boxes,
  Users,
  Globe,
  Settings,
  LogOut,
  Store,
} from 'lucide-vue-next';
import brandLogo from '../assets/sh-live-logo.png';
import AppToast from '../components/ui/AppToast.vue';
import LanguageSwitcher from '../components/ui/LanguageSwitcher.vue';

const auth = useAuthStore();
const liveStore = useLiveStore();
const orderStore = useOrderStore();
const { t } = useI18n();

const userInitial = computed(() => {
  const name = auth.currentUser?.name || 'O';
  return name.charAt(0).toUpperCase();
});

const newOrdersCount = computed(() => {
  return orderStore.newOrders.length;
});

onMounted(() => {
  if (auth.isAuthenticated) {
    connectSocket();
  }
  liveStore.fetchActiveLive();
  orderStore.fetchOrders({ limit: 20 });
});

onUnmounted(() => {
  disconnectSocket();
});

function handleLogout() {
  disconnectSocket();
  auth.logout();
}
</script>

<style scoped>
.dashboard-layout {
  display: flex;
  min-height: 100vh;
  background-color: var(--color-bg);
}

/* ─── Sidebar (Velvet Boutique Ivory) ─────────────────────────────────────── */
.sidebar {
  width: 256px;
  background: var(--color-bg-surface);
  border-right: var(--border-subtle);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  position: sticky;
  top: 0;
  height: 100vh;
  z-index: 50;
  box-shadow: var(--shadow-xs);
}

.sidebar__brand {
  padding: 1.25rem 1.4rem;
  border-bottom: var(--border-subtle);
}

.brand-link {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  text-decoration: none;
}

.brand-logo-img {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
  display: block;
  flex-shrink: 0;
  background: #ffffff;
  box-shadow: 0 2px 10px rgba(41, 37, 36, 0.12);
}

.brand-text-wrap {
  display: flex;
  align-items: center;
  gap: 0.45rem;
}

.brand-text {
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--color-text);
  letter-spacing: -0.01em;
}

.brand-badge {
  font-size: 0.65rem;
  font-weight: 700;
  background: var(--color-primary-tint);
  color: var(--color-primary);
  padding: 0.14rem 0.5rem;
  border-radius: var(--radius-full);
  border: 1px solid var(--color-primary-border);
}

.sidebar__nav {
  flex: 1;
  padding: 1.25rem 1rem;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.nav-group {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.nav-group__label {
  font-size: 0.68rem;
  font-weight: 700;
  color: var(--color-text-faint);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  padding: 0 0.65rem 0.35rem;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.6rem 0.85rem;
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  text-decoration: none;
  font-size: 0.875rem;
  font-weight: 600;
  transition: all var(--transition-fast);
  position: relative;
}

.nav-item:hover {
  color: var(--color-text);
  background: var(--color-bg-elevated);
}

/* Velvet Rose Active State */
.nav-item--active {
  color: #ffffff !important;
  background: linear-gradient(135deg, var(--color-primary), var(--color-primary-hover)) !important;
  box-shadow: 0 4px 14px rgba(225, 29, 72, 0.22);
}

.nav-item__icon {
  width: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.nav-item__text {
  flex: 1;
}

.live-pill {
  font-size: 0.64rem;
  font-weight: 800;
  background: var(--color-primary);
  color: #fff;
  padding: 0.15rem 0.48rem;
  border-radius: var(--radius-full);
  letter-spacing: 0.05em;
  animation: pulse-live 1.5s infinite;
}

.nav-item--active .live-pill {
  background: rgba(255, 255, 255, 0.25);
}

.count-pill {
  font-size: 0.7rem;
  font-weight: 700;
  background: var(--color-primary-tint);
  color: var(--color-primary);
  padding: 0.14rem 0.48rem;
  border-radius: var(--radius-full);
  border: 1px solid var(--color-primary-border);
}

.nav-item--active .count-pill {
  background: rgba(255, 255, 255, 0.25);
  color: #ffffff;
  border-color: transparent;
}

/* ─── Sidebar Floating Widget ──────────────────────────────────────────────── */
.sidebar-widget {
  margin-top: auto;
  background: var(--color-bg);
  border: var(--border-subtle);
  border-radius: var(--radius-lg);
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.sidebar-widget--live {
  background: var(--color-primary-tint);
  border-color: var(--color-primary-border);
}

.widget-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.widget-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-text-faint);
}

.widget-dot--live {
  background: var(--color-primary);
  animation: pulse-live 1.5s infinite;
}

.widget-title {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--color-text);
}

.widget-desc {
  font-size: 0.75rem;
  color: var(--color-text-muted);
  line-height: 1.45;
  margin: 0;
}

.widget-btn {
  margin-top: 0.25rem;
  font-size: 0.76rem;
  font-weight: 700;
  color: var(--color-primary);
  text-decoration: none;
  display: inline-flex;
  align-items: center;
}

.widget-btn:hover {
  text-decoration: underline;
}

.sidebar__footer {
  padding: 1rem 1.2rem;
  border-top: var(--border-subtle);
  background: var(--color-bg-surface);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.user-profile {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  overflow: hidden;
}

.user-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--color-primary), #fb7185);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 0.85rem;
  flex-shrink: 0;
  box-shadow: 0 2px 8px rgba(225, 29, 72, 0.22);
}

.user-info {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.user-name {
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--color-text);
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}

.user-business {
  font-size: 0.75rem;
  color: var(--color-text-muted);
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}

.btn-logout {
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0.35rem;
  border-radius: var(--radius-sm);
  color: var(--color-text-muted);
  transition: all var(--transition-fast);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.btn-logout:hover {
  background: var(--color-danger-tint);
  color: var(--color-danger);
}

/* ─── Main Content ─────────────────────────────────────────────────────────── */
.main-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow-x: hidden;
}

.top-header {
  min-height: 64px;
  border-bottom: var(--border-subtle);
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(12px);
  position: sticky;
  top: 0;
  z-index: 40;
  padding: 0.5rem 2rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.top-header__left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.65rem;
}

.shop-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-text);
  padding: 0.35rem 0.85rem;
  border-radius: var(--radius-full);
  background: var(--color-bg);
  border: var(--border-subtle);
}

.shop-icon {
  color: var(--color-primary);
}

.realtime-status-tag {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.25rem 0.7rem;
  border-radius: var(--radius-full);
  letter-spacing: 0.01em;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.status--connected {
  background: var(--color-success-tint);
  color: var(--color-success);
  border: 1px solid var(--color-success-border);
}

.status--connected .status-dot {
  background: var(--color-success);
  animation: pulse-live 2s infinite;
}

.status--connecting {
  background: var(--color-warning-tint);
  color: var(--color-warning);
  border: 1px solid var(--color-warning-border);
}

.status--connecting .status-dot {
  background: var(--color-warning);
}

.status--disconnected {
  background: var(--color-bg-elevated);
  color: var(--color-text-muted);
  border: var(--border-subtle);
}

.status--disconnected .status-dot {
  background: var(--color-text-faint);
}

.top-header__right {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.header-live-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.45rem 1rem;
  border-radius: var(--radius-full);
  font-size: 0.8rem;
  font-weight: 700;
  text-decoration: none;
  background: var(--color-primary-tint);
  color: var(--color-primary);
  border: 1px solid var(--color-primary-border);
  transition: all var(--transition-fast);
}

.header-live-btn:hover {
  background: #ffe4e6;
  color: var(--color-primary-hover);
}

.header-live-btn--active {
  background: linear-gradient(135deg, var(--color-primary), var(--color-primary-hover));
  color: white;
  border-color: transparent;
  box-shadow: 0 4px 14px rgba(225, 29, 72, 0.32);
}

.header-live-btn--active:hover {
  color: white;
}

.header-logout-btn {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  color: var(--color-text-muted);
  border-radius: var(--radius-full);
  padding: 0.4rem 0.95rem;
  font-size: 0.8rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.header-logout-btn:hover {
  border-color: var(--color-danger-border);
  color: var(--color-danger);
  background: var(--color-danger-tint);
}

.page-content {
  flex: 1;
  padding: 2rem;
  max-width: 1400px;
  width: 100%;
  margin: 0 auto;
}

@keyframes pulse-live {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

@media (max-width: 900px) {
  .sidebar { width: 70px; }
  .brand-text-wrap, .nav-item__text, .nav-group__label, .user-info, .live-pill, .count-pill, .sidebar-widget { display: none; }
  .sidebar__brand { padding: 1.25rem 0.75rem; justify-content: center; }
  .sidebar__nav { padding: 1rem 0.5rem; }
  .nav-item { justify-content: center; padding: 0.6rem; }
  .sidebar__footer { padding: 1rem 0.5rem; justify-content: center; }
  .top-header { padding: 0.6rem 1.25rem; }
  .page-content { padding: 1.25rem; }
}
</style>
