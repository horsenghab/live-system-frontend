/**
 * report.store.js — Sales report & export state (Pinia).
 */

import { defineStore } from 'pinia';
import ReportService from '../services/report.service';
import LiveService from '../services/live.service';
import { buildDateQueryParams } from '../utils/dateRange';

export const useReportStore = defineStore('report', {
  state: () => ({
    dateFilter: {
      preset: 'today',
      startDate: '',
      endDate: '',
    },
    status: 'ALL',
    search: '',
    liveSessionId: '',
    liveOnly: false,
    sessions: [],
    sessionsLoading: false,
    report: null,
    loading: false,
    exportingFormat: null,
    error: null,
  }),

  getters: {
    selectedSession(state) {
      if (!state.liveSessionId) return null;
      const numericId = Number(state.liveSessionId);
      return (
        state.sessions.find((s) => Number(s.id) === numericId)
        || (state.report?.live_session && Number(state.report.live_session.id) === numericId
          ? state.report.live_session
          : null)
      );
    },
  },

  actions: {
    buildQueryParams() {
      const params = {
        status: this.status || 'ALL',
      };

      if (this.liveSessionId) {
        params.live_session_id = Number(this.liveSessionId);
        if (this.dateFilter.preset === 'custom' && this.dateFilter.startDate && this.dateFilter.endDate) {
          Object.assign(params, buildDateQueryParams(this.dateFilter));
        }
      } else {
        Object.assign(params, buildDateQueryParams(this.dateFilter));
        if (this.liveOnly) {
          params.live_only = 'true';
        }
      }

      if (this.search && this.search.trim()) {
        params.search = this.search.trim();
      }
      return params;
    },

    async fetchSessions() {
      this.sessionsLoading = true;
      try {
        const params = {
          ...buildDateQueryParams(this.dateFilter),
          limit: 100,
        };
        const res = await LiveService.list(params);
        this.sessions = res.sessions || [];
        return this.sessions;
      } catch {
        this.sessions = [];
        return [];
      } finally {
        this.sessionsLoading = false;
      }
    },

    setLiveFilter(modeOrSessionId) {
      if (!modeOrSessionId) {
        this.liveSessionId = '';
        this.liveOnly = false;
      } else if (modeOrSessionId === 'LIVE_ONLY') {
        this.liveSessionId = '';
        this.liveOnly = true;
      } else {
        this.liveSessionId = Number(modeOrSessionId);
        this.liveOnly = false;
      }
    },

    async fetchReport() {
      this.loading = true;
      this.error = null;
      try {
        const res = await ReportService.getSalesReport(this.buildQueryParams());
        this.report = res;
        return res;
      } catch (err) {
        this.error = err.message || 'Failed to load sales report.';
        throw err;
      } finally {
        this.loading = false;
      }
    },

    async exportReport(format, t) {
      this.exportingFormat = format;
      try {
        const params = this.buildQueryParams();
        if (format === 'pdf') {
          if (this.report && !this.loading) {
            await ReportService.printReportData(this.report, t);
          } else {
            await ReportService.printPdf(params, t);
          }
        } else {
          await ReportService.downloadSalesExport(params, format, {
            liveSessionTitle: this.selectedSession?.title || '',
          });
        }
      } finally {
        this.exportingFormat = null;
      }
    },
  },
});
