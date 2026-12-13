/**
 * main.js — Vue application entry point.
 *
 * Boot sequence:
 *   1. Create app + install Pinia + Router + global i18n provider
 *   2. Call auth.fetchMe() — silently restores session from cookie if valid
 *   3. Mount the app
 */

import { createApp } from 'vue';
import { createPinia } from 'pinia';

import App from './App.vue';
import router from './router/index.js';
import { useAuthStore } from './stores/auth.store';
import { useI18n } from './composables/useI18n';

import './style.css';

async function boot() {
  const app = createApp(App);
  const pinia = createPinia();

  app.use(pinia);
  app.use(router);
  app.provide('i18n', useI18n());

  // Restore session before first navigation
  const auth = useAuthStore();
  await auth.fetchMe();

  app.mount('#app');
}

boot();
