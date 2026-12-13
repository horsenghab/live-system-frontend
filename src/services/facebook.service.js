/**
 * facebook.service.js — Axios calls for Facebook pages.
 */

import apiClient from '../plugins/axios';

const FacebookService = {
  /**
   * List connected Facebook pages.
   */
  getPages() {
    return apiClient.get('/facebook/pages');
  },

  /**
   * Get a server-generated Facebook OAuth URL with signed state.
   * @param {{ mode?: 'select' | 'auto' }} [options]
   */
  getOAuthStartUrl({ mode = 'select' } = {}) {
    return apiClient.get('/facebook/oauth/start', { params: { mode } });
  },

  /**
   * List Facebook Pages available to the business's authorized Facebook account.
   */
  getOAuthCandidates() {
    return apiClient.get('/facebook/oauth/candidates');
  },

  /**
   * Connect and subscribe webhooks for the selected Facebook Page IDs.
   * @param {string[]} pageIds
   */
  connectSelectedPages(pageIds) {
    return apiClient.post('/facebook/oauth/connect', { pageIds });
  },

  /**
   * Re-subscribe webhooks for an existing connected Page.
   * @param {number} id
   */
  resubscribePage(id) {
    return apiClient.post(`/facebook/pages/${id}/resubscribe`);
  },

  /**
   * Refresh cached profile picture URL for an existing connected Page.
   * @param {number} id
   */
  refreshPagePicture(id) {
    return apiClient.post(`/facebook/pages/${id}/refresh-picture`);
  },

  /**
   * Connect a new Facebook page manually.
   * @param {{ facebook_page_id: string, page_name: string, page_username?: string }} data
   */
  connectPage(data) {
    return apiClient.post('/facebook/pages', data);
  },

  /**
   * Connect Facebook pages automatically via user OAuth access token.
   * @param {string} accessToken
   */
  connectViaOAuth(accessToken) {
    return apiClient.post('/facebook/pages/oauth', { accessToken });
  },

  /**
   * Disconnect a Facebook page.
   * @param {number} id
   */
  disconnectPage(id) {
    return apiClient.delete(`/facebook/pages/${id}`);
  },
};

export default FacebookService;
