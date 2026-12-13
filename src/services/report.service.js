/**
 * report.service.js — Sales report API & file export helpers.
 */

import apiClient from '../plugins/axios';
import { printSalesReportPdf } from '../utils/salesPdfPrint';

function buildExportFilename(params = {}, format = 'xlsx', { liveSessionTitle = '' } = {}) {
  const ext = format === 'csv' ? 'csv' : 'xlsx';
  const preset = params.preset || 'today';
  const rangePart =
    preset === 'custom' && params.start_date && params.end_date
      ? `${params.start_date}_to_${params.end_date}`
      : preset;

  if (params.live_session_id) {
    const titleSlug = String(liveSessionTitle || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32);
    const parts = [`live-${params.live_session_id}`];
    if (titleSlug) parts.push(titleSlug);
    return `sales-report-${parts.join('-')}.${ext}`;
  }

  if (params.live_only === 'true' || params.live_only === true || params.live_only === '1') {
    return `sales-report-live-only-${rangePart}.${ext}`;
  }

  return `sales-report-${rangePart}.${ext}`;
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const ReportService = {
  getSalesReport(params = {}) {
    return apiClient.get('/reports/sales', { params });
  },

  async downloadSalesExport(params = {}, format = 'xlsx', options = {}) {
    const blob = await apiClient.get('/reports/sales/export', {
      params: { ...params, format },
      responseType: 'blob',
    });
    triggerBlobDownload(blob, buildExportFilename(params, format, options));
  },

  async printPdf(params = {}, t) {
    const report = await this.getSalesReport(params);
    await printSalesReportPdf(report, t);
    return report;
  },

  printReportData(report, t) {
    return printSalesReportPdf(report, t);
  },
};

export default ReportService;
