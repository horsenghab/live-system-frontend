/**
 * router/index.js — Vue Router configuration with full Owner Dashboard navigation.
 *
 * Auth guard:
 *  - requiresAuth: true  → redirect to /login if not authenticated
 *  - guestOnly: true     → redirect to /dashboard if already authenticated
 */

import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth.store';
import { translate } from '../composables/useI18n';

const routes = [
  // ── Guest-only (auth pages) ─────────────────────────────────────────────
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/auth/LoginView.vue'),
    meta: { title: 'Sign In', titleKey: 'routes.login', guestOnly: true },
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('../views/auth/RegisterView.vue'),
    meta: { title: 'Create Account', titleKey: 'routes.register', guestOnly: true },
  },

  // ── App Shell (DashboardLayout wraps all protected routes) ───────────────
  {
    path: '/',
    component: () => import('../layouts/DashboardLayout.vue'),
    children: [
      {
        path: '',
        name: 'home',
        redirect: '/dashboard',
      },
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('../views/dashboard/DashboardView.vue'),
        meta: { title: 'Dashboard', titleKey: 'routes.dashboard', requiresAuth: true },
      },
      {
        path: 'live',
        name: 'live',
        component: () => import('../views/live/LiveView.vue'),
        meta: { title: 'Live Studio', titleKey: 'routes.live', requiresAuth: true },
      },
      {
        path: 'orders',
        name: 'orders',
        component: () => import('../views/orders/OrdersView.vue'),
        meta: { title: 'Orders', titleKey: 'routes.orders', requiresAuth: true },
      },
      {
        path: 'reports',
        name: 'reports',
        component: () => import('../views/reports/SalesReportView.vue'),
        meta: { title: 'Sales Reports', titleKey: 'routes.reports', requiresAuth: true },
      },
      {
        path: 'products',
        name: 'products',
        component: () => import('../views/products/ProductsView.vue'),
        meta: { title: 'Products', titleKey: 'routes.products', requiresAuth: true },
      },
      {
        path: 'keywords',
        name: 'keywords',
        component: () => import('../views/keywords/KeywordsView.vue'),
        meta: { title: 'Comment Keywords', titleKey: 'routes.keywords', requiresAuth: true },
      },
      {
        path: 'stock',
        name: 'stock',
        component: () => import('../views/stock/StockView.vue'),
        meta: { title: 'Stock & Inventory', titleKey: 'routes.stock', requiresAuth: true },
      },
      {
        path: 'customers',
        name: 'customers',
        component: () => import('../views/customers/CustomersView.vue'),
        meta: { title: 'Customers', titleKey: 'routes.customers', requiresAuth: true },
      },
      {
        path: 'facebook',
        name: 'facebook',
        component: () => import('../views/facebook/FacebookPagesView.vue'),
        meta: { title: 'Facebook Pages', titleKey: 'routes.facebook', requiresAuth: true },
      },
      {
        path: 'settings',
        name: 'settings',
        component: () => import('../views/settings/SettingsView.vue'),
        meta: { title: 'Settings', titleKey: 'routes.settings', requiresAuth: true },
      },
    ],
  },

  // ── 404 ──────────────────────────────────────────────────────────────────
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('../views/NotFoundView.vue'),
    meta: { title: 'Page Not Found', titleKey: 'routes.notFound' },
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    return { top: 0 };
  },
});

// ── Navigation guard ─────────────────────────────────────────────────────────
router.beforeEach(async (to) => {
  const auth = useAuthStore();

  if (!auth.initialized) {
    await auth.fetchMe();
  }

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }

  if (to.meta.guestOnly && auth.isAuthenticated) {
    return { name: 'dashboard' };
  }
});

// ── Document title ───────────────────────────────────────────────────────────
router.afterEach((to) => {
  const appName = import.meta.env.VITE_APP_NAME || translate('brand.systemName');
  const title = to.meta.titleKey ? translate(to.meta.titleKey) : to.meta.title;
  document.title = title ? `${title} — ${appName}` : appName;
});

export default router;
