/**
 * settings.service.js — Axios calls for business settings.
 */

import apiClient from '../plugins/axios';

const SettingsService = {
  getMessageTemplates() {
    return apiClient.get('/settings/message-templates');
  },

  updateMessageTemplate(key, body) {
    return apiClient.put(`/settings/message-templates/${key}`, { body });
  },

  resetMessageTemplate(key) {
    return apiClient.delete(`/settings/message-templates/${key}`);
  },

  getTelegramSettings() {
    return apiClient.get('/settings/telegram');
  },

  updateTelegramSettings(payload) {
    return apiClient.put('/settings/telegram', payload);
  },

  testTelegramSettings(payload = {}) {
    return apiClient.post('/settings/telegram/test', payload);
  },

  getOrderAutomationSettings() {
    return apiClient.get('/settings/order-automation');
  },

  updateOrderAutomationSettings(payload) {
    return apiClient.put('/settings/order-automation', payload);
  },

  getMessengerAutoReplySettings() {
    return apiClient.get('/settings/messenger-auto-reply');
  },

  updateMessengerAutoReplySettings(payload) {
    return apiClient.put('/settings/messenger-auto-reply', payload);
  },
};

export default SettingsService;
