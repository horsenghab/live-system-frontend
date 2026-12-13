/**
 * auth.store.js — Authentication state (Pinia).
 *
 * Manages: current user, business, login/logout/register/fetchMe actions.
 *
 * isAuthenticated is the single source of truth for the router guard.
 */

import { defineStore } from 'pinia';
import AuthService from '../services/auth.service';
import router from '../router/index.js';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    business: null,
    isAuthenticated: false,
    initialized: false,
    loading: false,
    error: null,
  }),

  getters: {
    currentUser:     (state) => state.user,
    currentBusiness: (state) => state.business,
    userRole:        (state) => state.user?.role ?? null,
  },

  actions: {
    // ─── Internal: set auth state after a successful API call ──────────────
    _setAuth({ user, business }) {
      this.user = user;
      this.business = business;
      this.isAuthenticated = true;
      this.initialized = true;
      this.error = null;
    },

    // ─── Internal: clear all auth state ────────────────────────────────────
    _clearAuth() {
      this.user = null;
      this.business = null;
      this.isAuthenticated = false;
      this.initialized = true;
      this.error = null;
    },

    /**
     * Register a new owner account.
     * On success, redirects to the home/dashboard page.
     */
    async register(name, email, password, businessName) {
      this.loading = true;
      this.error = null;
      try {
        const data = await AuthService.register({ name, email, password, businessName });
        this._setAuth(data);
        const redirect = router.currentRoute.value.query?.redirect || { name: 'dashboard' };
        router.push(redirect);
      } catch (err) {
        this.error = err.message || 'Registration failed.';
        throw err; // let the component handle field-level errors too
      } finally {
        this.loading = false;
      }
    },

    /**
     * Log in with email + password.
     * On success, redirects to the dashboard page (or redirect target).
     */
    async login(email, password) {
      this.loading = true;
      this.error = null;
      try {
        const data = await AuthService.login({ email, password });
        this._setAuth(data);
        const redirect = router.currentRoute.value.query?.redirect || { name: 'dashboard' };
        router.push(redirect);
      } catch (err) {
        this.error = err.message || 'Login failed.';
        throw err;
      } finally {
        this.loading = false;
      }
    },

    /**
     * Log out — clears cookies server-side and resets local state.
     */
    async logout() {
      try {
        await AuthService.logout();
      } catch {
        // Even if the server call fails, clear client state
      } finally {
        this._clearAuth();
        router.push({ name: 'login' });
      }
    },

    /**
     * Fetch the current user on app boot (e.g. page refresh).
     * Silently fails if no session — does not redirect.
     */
    async fetchMe() {
      try {
        const data = await AuthService.getMe();
        this._setAuth(data);
      } catch {
        this._clearAuth();
      }
    },
  },
});
