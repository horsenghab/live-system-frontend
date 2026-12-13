<template>
  <div class="export-btn-group" :class="{ 'export-btn-group--compact': compact }">
    <button
      type="button"
      class="export-btn export-btn--excel"
      :disabled="disabled || exportingFormat !== null"
      @click="handleExport('xlsx')"
    >
      <FileSpreadsheet :size="compact ? 13 : 15" />
      <span>{{ exportingFormat === 'xlsx' ? t('reports.exporting') : t('reports.exportExcel') }}</span>
    </button>

    <button
      type="button"
      class="export-btn"
      :disabled="disabled || exportingFormat !== null"
      @click="handleExport('csv')"
    >
      <Download :size="compact ? 13 : 15" />
      <span>{{ exportingFormat === 'csv' ? t('reports.exporting') : t('reports.exportCsv') }}</span>
    </button>

    <button
      type="button"
      class="export-btn export-btn--pdf"
      :disabled="disabled || exportingFormat !== null"
      @click="handleExport('pdf')"
    >
      <Printer :size="compact ? 13 : 15" />
      <span>{{ exportingFormat === 'pdf' ? t('reports.exporting') : t('reports.exportPdf') }}</span>
    </button>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { FileSpreadsheet, Download, Printer } from 'lucide-vue-next';
import ReportService from '../../services/report.service';
import { buildDateQueryParams } from '../../utils/dateRange';
import { useI18n } from '../../composables/useI18n';
import { useToast } from '../../composables/useToast';

const props = defineProps({
  dateFilter: {
    type: Object,
    default: () => ({ preset: 'today', startDate: '', endDate: '' }),
  },
  status: {
    type: String,
    default: 'ALL',
  },
  search: {
    type: String,
    default: '',
  },
  liveSessionId: {
    type: [Number, String],
    default: '',
  },
  liveSessionTitle: {
    type: String,
    default: '',
  },
  liveOnly: {
    type: Boolean,
    default: false,
  },
  reportData: {
    type: Object,
    default: null,
  },
  compact: {
    type: Boolean,
    default: false,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
});

const { t } = useI18n();
const toast = useToast();
const exportingFormat = ref(null);

async function handleExport(format) {
  exportingFormat.value = format;
  try {
    const params = {
      status: props.status || 'ALL',
    };

    if (props.liveSessionId) {
      params.live_session_id = Number(props.liveSessionId);
      if (props.dateFilter?.preset === 'custom' && props.dateFilter?.startDate && props.dateFilter?.endDate) {
        Object.assign(params, buildDateQueryParams(props.dateFilter));
      }
    } else {
      Object.assign(params, buildDateQueryParams(props.dateFilter));
      if (props.liveOnly) {
        params.live_only = 'true';
      }
    }

    if (props.search && props.search.trim()) {
      params.search = props.search.trim();
    }

    if (format === 'pdf') {
      if (props.reportData) {
        await ReportService.printReportData(props.reportData, t);
      } else {
        await ReportService.printPdf(params, t);
      }
      return;
    }

    await ReportService.downloadSalesExport(params, format, {
      liveSessionTitle: props.liveSessionTitle,
    });
    toast.success(
      t('reports.exportSuccess', { format: format.toUpperCase() }),
      t('reports.exportSuccessTitle')
    );
  } catch (err) {
    toast.error(err.message || t('reports.exportFailed'), t('reports.exportFailedTitle'));
  } finally {
    exportingFormat.value = null;
  }
}
</script>

<style scoped>
.export-btn-group {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  flex-wrap: wrap;
}

.export-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.38rem;
  padding: 0.48rem 0.85rem;
  border-radius: var(--radius-md);
  border: var(--border-subtle);
  background: var(--color-bg-surface);
  color: var(--color-text);
  font-size: 0.8rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.export-btn:hover:not(:disabled) {
  background: var(--color-bg-elevated);
  border-color: #d6cec2;
}

.export-btn--excel {
  background: var(--color-success-tint);
  border-color: var(--color-success-border);
  color: var(--color-success);
}

.export-btn--excel:hover:not(:disabled) {
  background: #d1fae5;
}

.export-btn--pdf {
  background: var(--color-primary-tint);
  border-color: var(--color-primary-border);
  color: var(--color-primary);
}

.export-btn--pdf:hover:not(:disabled) {
  background: #ffe4e6;
}

.export-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.export-btn-group--compact {
  gap: 0.3rem;
}

.export-btn-group--compact .export-btn {
  padding: 0.3rem 0.58rem;
  font-size: 0.72rem;
  border-radius: var(--radius-sm);
}
</style>
