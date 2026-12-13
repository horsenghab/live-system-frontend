/**
 * keyword.store.js — Custom comment keyword state (Pinia).
 */

import { defineStore } from 'pinia';
import KeywordService from '../services/keyword.service';

export const useKeywordStore = defineStore('keyword', {
  state: () => ({
    keywords: [],
    presets: {
      BUY_TRIGGER: [],
      QUESTION: [],
      IGNORE: [],
    },
    loading: false,
    error: null,
  }),

  getters: {
    activeCount: (state) => state.keywords.filter((k) => k.is_active).length,
    countsByType: (state) => {
      const counts = { ALL: state.keywords.length, PRODUCT_ALIAS: 0, BUY_TRIGGER: 0, QUESTION: 0, IGNORE: 0 };
      for (const kw of state.keywords) {
        if (counts[kw.keyword_type] !== undefined) counts[kw.keyword_type] += 1;
      }
      return counts;
    },
  },

  actions: {
    async fetchKeywords(filters = {}) {
      this.loading = true;
      this.error = null;
      try {
        const data = await KeywordService.list(filters);
        this.keywords = data.keywords ?? [];
      } catch (err) {
        this.error = err.message || 'Failed to load comment keywords.';
        throw err;
      } finally {
        this.loading = false;
      }
    },

    async createKeyword(payload) {
      const data = await KeywordService.create(payload);
      if (data.keyword) {
        this.keywords.unshift(data.keyword);
      }
      return data.keyword;
    },

    async updateKeyword(id, payload) {
      const data = await KeywordService.update(id, payload);
      const idx = this.keywords.findIndex((k) => k.id === id);
      if (idx !== -1 && data.keyword) {
        this.keywords[idx] = data.keyword;
      }
      return data.keyword;
    },

    async toggleActive(keyword) {
      return this.updateKeyword(keyword.id, { is_active: !keyword.is_active });
    },

    async deleteKeyword(id) {
      await KeywordService.remove(id);
      this.keywords = this.keywords.filter((k) => k.id !== id);
    },

    async fetchPresets() {
      const data = await KeywordService.getPresets();
      this.presets = data.presets ?? { BUY_TRIGGER: [], QUESTION: [], IGNORE: [] };
      return this.presets;
    },

    async applyStarterPresets(types = null) {
      const data = await KeywordService.applyPresets(types);
      if (Array.isArray(data.keywords)) {
        this.keywords = data.keywords;
      } else {
        await this.fetchKeywords();
      }
      return data;
    },

    async testParse(text) {
      return KeywordService.testParse(text);
    },
  },
});
