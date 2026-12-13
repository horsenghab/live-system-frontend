/**
 * dashboard.service.js — Axios calls for dashboard analytics and metrics.
 */

import apiClient from '../plugins/axios';

const DashboardService = {
  /**
   * Get aggregated dashboard statistics (orders, revenue, low stock, active live).
   * @param {{ preset?: string, start_date?: string, end_date?: string }} [params]
   */
  getStats(params = {}) {
    return apiClient.get('/dashboard/stats', { params });
  },
};

export default DashboardService;
