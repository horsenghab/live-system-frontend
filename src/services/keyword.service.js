/**
 * keyword.service.js — Axios calls for custom comment keyword rules and comment parser tester.
 */

import apiClient from '../plugins/axios';

const KeywordService = {
  list(params = {}) {
    return apiClient.get('/keywords', { params });
  },

  create(data) {
    return apiClient.post('/keywords', data);
  },

  update(id, data) {
    return apiClient.put(`/keywords/${id}`, data);
  },

  remove(id) {
    return apiClient.delete(`/keywords/${id}`);
  },

  getPresets() {
    return apiClient.get('/keywords/presets');
  },

  applyPresets(types = null) {
    return apiClient.post('/keywords/presets', types ? { types } : {});
  },

  testParse(text) {
    return apiClient.post('/comments/parse', { text });
  },
};

export default KeywordService;
