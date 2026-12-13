/**
 * facebook.store.js — Facebook pages state management (Pinia).
 */

import { defineStore } from 'pinia';
import FacebookService from '../services/facebook.service';

export const useFacebookStore = defineStore('facebook', {
  state: () => ({
    pages: [],
    candidates: [],
    hasOAuthConnection: false,
    loading: false,
    candidatesLoading: false,
    connectingSelected: false,
    error: null,
  }),

  getters: {
    activePages: (state) => state.pages.filter((p) => p.status === 'ACTIVE'),
  },

  actions: {
    _upsertPages(list) {
      for (const p of list) {
        const idx = this.pages.findIndex((item) => item.id === p.id);
        if (idx !== -1) {
          this.pages[idx] = p;
        } else {
          this.pages.unshift(p);
        }
      }
    },

    async fetchPages() {
      this.loading = true;
      this.error = null;
      try {
        const res = await FacebookService.getPages();
        this.pages = res.pages || [];
        this.hasOAuthConnection = Boolean(res.hasOAuthConnection);
      } catch (err) {
        this.error = err.message || 'Failed to load Facebook pages.';
        throw err;
      } finally {
        this.loading = false;
      }
    },

    async getOAuthStartUrl(options = { mode: 'select' }) {
      this.error = null;
      try {
        return await FacebookService.getOAuthStartUrl(options);
      } catch (err) {
        this.error = err.message || 'Failed to start Facebook Login.';
        throw err;
      }
    },

    async fetchOAuthCandidates() {
      this.candidatesLoading = true;
      this.error = null;
      try {
        const res = await FacebookService.getOAuthCandidates();
        this.candidates = res.candidates || [];
        this.hasOAuthConnection = true;
        return this.candidates;
      } catch (err) {
        if (err.code === 'FACEBOOK_USER_AUTH_REQUIRED') {
          this.hasOAuthConnection = false;
        }
        throw err;
      } finally {
        this.candidatesLoading = false;
      }
    },

    async connectSelectedPages(pageIds) {
      this.connectingSelected = true;
      this.error = null;
      try {
        const res = await FacebookService.connectSelectedPages(pageIds);
        const connectedPages = res.pages || [];
        this._upsertPages(connectedPages);
        return connectedPages;
      } catch (err) {
        this.error = err.message || 'Failed to connect selected Facebook pages.';
        throw err;
      } finally {
        this.connectingSelected = false;
      }
    },

    async resubscribePage(id) {
      const res = await FacebookService.resubscribePage(id);
      if (res.page) {
        this._upsertPages([res.page]);
      }
      return res.page;
    },

    async refreshPagePicture(id) {
      const res = await FacebookService.refreshPagePicture(id);
      if (res.page) {
        this._upsertPages([res.page]);
      }
      return res.page;
    },

    async connectPage(payload) {
      this.loading = true;
      this.error = null;
      try {
        const res = await FacebookService.connectPage(payload);
        const newPage = res.page;
        const idx = this.pages.findIndex((p) => p.id === newPage.id);
        if (idx !== -1) {
          this.pages[idx] = newPage;
        } else {
          this.pages.unshift(newPage);
        }
        return newPage;
      } catch (err) {
        this.error = err.message || 'Failed to connect page.';
        throw err;
      } finally {
        this.loading = false;
      }
    },

    async connectViaOAuth(accessToken) {
      this.loading = true;
      this.error = null;
      try {
        const res = await FacebookService.connectViaOAuth(accessToken);
        const connectedPages = res.pages || [];
        for (const p of connectedPages) {
          const idx = this.pages.findIndex((item) => item.id === p.id);
          if (idx !== -1) {
            this.pages[idx] = p;
          } else {
            this.pages.unshift(p);
          }
        }
        return connectedPages;
      } catch (err) {
        this.error = err.message || 'Failed to connect Facebook pages via OAuth.';
        throw err;
      } finally {
        this.loading = false;
      }
    },

    async disconnectPage(id) {
      this.loading = true;
      this.error = null;
      try {
        await FacebookService.disconnectPage(id);
        const idx = this.pages.findIndex((p) => p.id === id);
        if (idx !== -1) {
          this.pages[idx].status = 'DISCONNECTED';
        }
      } catch (err) {
        this.error = err.message || 'Failed to disconnect page.';
        throw err;
      } finally {
        this.loading = false;
      }
    },
  },
});
