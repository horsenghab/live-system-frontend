/**
 * business.store.js — Current business/tenant state.
 *
 * Will hold: current business profile, update actions.
 * To be implemented in Phase 2 (Business).
 */

import { defineStore } from 'pinia';

export const useBusinessStore = defineStore('business', {
  state: () => ({
    business: null,
  }),

  getters: {
    currentBusiness: (state) => state.business,
  },

  actions: {
    // TODO Phase 2: implement fetchBusiness()
    // TODO Phase 2: implement updateBusiness(data)
  },
});
