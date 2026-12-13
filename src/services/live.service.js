/**
 * live.service.js — Axios calls for live session endpoints.
 */

import apiClient from '../plugins/axios';

const LiveService = {
  updatePreview(sessionId, videoUrl) {
    return apiClient.patch(`/live/${sessionId}/preview`, { video_url: videoUrl }, { timeout: 15000 });
  },

  discoverPreview(sessionId, { signal } = {}) {
    return apiClient.get(`/live/${sessionId}/preview/candidates`, { signal, timeout: 15000 });
  },

  /**
   * List live sessions.
   * @param {{ status?: 'LIVE'|'ENDED', limit?: number, offset?: number }} params
   */
  list(params = {}) {
    return apiClient.get('/live', { params });
  },

  /**
   * Get currently active live session (if any).
   */
  getActiveSession() {
    return apiClient.get('/live/active');
  },

  /**
   * Get single live session by ID.
   * @param {number} id
   */
  getById(id) {
    return apiClient.get(`/live/${id}`);
  },

  /**
   * Start a mock live session.
   * @param {{ facebook_page_id: number, title?: string }} data
   */
  startMockLive(data) {
    return apiClient.post('/dev/mock/live', data);
  },

  /**
   * End an active mock live session.
   * @param {number} id
   */
  endMockLive(id) {
    return apiClient.post(`/dev/mock/live/${id}/end`);
  },

  /**
   * Post a live comment during a live session.
   * @param {number} sessionId
   * @param {{ facebook_comment_id?: string, facebook_user_id: string, customer_name?: string, comment_text: string }} data
   */
  sendComment(sessionId, data) {
    return apiClient.post(`/live/${sessionId}/comments`, data);
  },

  /**
   * Get comments for a live session.
   * @param {number} sessionId
   * @param {{ limit?: number, offset?: number }} params
   */
  getComments(sessionId, params = {}) {
    return apiClient.get(`/live/${sessionId}/comments`, { params });
  },
};

export default LiveService;
