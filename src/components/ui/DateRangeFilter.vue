<template>
  <div class="date-filter-bar">
    <div class="date-pills" role="group" :aria-label="t('dateRange.ariaLabel')">
      <button
        v-for="item in presetItems"
        :key="item.value"
        type="button"
        class="date-pill"
        :class="{ 'date-pill--active': activePreset === item.value }"
        @click="selectPreset(item.value)"
      >
        <Calendar v-if="item.value === 'custom'" :size="13" />
        <span>{{ t(item.labelKey) }}</span>
      </button>
    </div>

    <div v-if="activePreset === 'custom'" class="custom-range-row">
      <label class="custom-date-field">
        <span>{{ t('dateRange.from') }}</span>
        <input v-model="localStart" type="date" class="date-input" />
      </label>
      <label class="custom-date-field">
        <span>{{ t('dateRange.to') }}</span>
        <input v-model="localEnd" type="date" class="date-input" />
      </label>
      <button
        type="button"
        class="btn-apply-range"
        :disabled="!canApplyCustom"
        @click="applyCustomRange"
      >
        {{ t('dateRange.apply') }}
      </button>
      <span v-if="rangeError" class="range-error">{{ rangeError }}</span>
    </div>

    <div v-if="activeSpanText" class="active-span-badge">
      <Calendar :size="13" />
      <span>{{ activeSpanText }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { Calendar } from 'lucide-vue-next';
import { useI18n } from '../../composables/useI18n';
import { formatLocalDate, resolveClientDateSpan } from '../../utils/dateRange';

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({ preset: 'today', startDate: '', endDate: '' }),
  },
  allowAll: {
    type: Boolean,
    default: false,
  },
  resolvedRange: {
    type: Object,
    default: null,
  },
});

const emit = defineEmits(['update:modelValue', 'change']);
const { t } = useI18n();

const activePreset = ref(props.modelValue?.preset || (props.allowAll ? 'all' : 'today'));
const localStart = ref(props.modelValue?.startDate || formatLocalDate());
const localEnd = ref(props.modelValue?.endDate || formatLocalDate());

watch(
  () => props.modelValue,
  (val) => {
    if (!val) return;
    activePreset.value = val.preset || (props.allowAll ? 'all' : 'today');
    if (val.startDate) localStart.value = val.startDate;
    if (val.endDate) localEnd.value = val.endDate;
  },
  { deep: true }
);

const presetItems = computed(() => {
  const base = [
    { value: 'today', labelKey: 'dateRange.today' },
    { value: 'yesterday', labelKey: 'dateRange.yesterday' },
    { value: 'tomorrow', labelKey: 'dateRange.tomorrow' },
    { value: 'last_7_days', labelKey: 'dateRange.last_7_days' },
    { value: 'last_30_days', labelKey: 'dateRange.last_30_days' },
    { value: 'custom', labelKey: 'dateRange.custom' },
  ];
  if (props.allowAll) {
    return [{ value: 'all', labelKey: 'dateRange.all' }, ...base];
  }
  return base;
});

const rangeError = computed(() => {
  if (activePreset.value !== 'custom') return '';
  if (!localStart.value || !localEnd.value) return t('dateRange.bothRequired');
  if (localStart.value > localEnd.value) return t('dateRange.invalidOrder');
  return '';
});

const canApplyCustom = computed(() => Boolean(localStart.value && localEnd.value && !rangeError.value));

const activeSpanText = computed(() => {
  if (activePreset.value === 'all') return t('dateRange.all');
  if (props.resolvedRange?.start_date && props.resolvedRange?.end_date) {
    return props.resolvedRange.start_date === props.resolvedRange.end_date
      ? props.resolvedRange.start_date
      : `${props.resolvedRange.start_date} → ${props.resolvedRange.end_date}`;
  }
  const span = resolveClientDateSpan({
    preset: activePreset.value,
    startDate: localStart.value,
    endDate: localEnd.value,
  });
  if (!span) return '';
  return span.startDate === span.endDate ? span.startDate : `${span.startDate} → ${span.endDate}`;
});

function emitValue(next) {
  emit('update:modelValue', next);
  emit('change', next);
}

function selectPreset(preset) {
  activePreset.value = preset;
  if (preset === 'custom') {
    if (!localStart.value) localStart.value = formatLocalDate();
    if (!localEnd.value) localEnd.value = formatLocalDate();
    if (canApplyCustom.value) {
      emitValue({
        preset: 'custom',
        startDate: localStart.value,
        endDate: localEnd.value,
      });
    }
    return;
  }

  emitValue({
    preset,
    startDate: '',
    endDate: '',
  });
}

function applyCustomRange() {
  if (!canApplyCustom.value) return;
  emitValue({
    preset: 'custom',
    startDate: localStart.value,
    endDate: localEnd.value,
  });
}
</script>

<style scoped>
.date-filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-lg);
  padding: 0.7rem 0.95rem;
  box-shadow: var(--shadow-xs);
}

.date-pills {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  flex-wrap: wrap;
}

.date-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.42rem 0.85rem;
  border-radius: var(--radius-full);
  border: var(--border-subtle);
  background: var(--color-bg);
  color: var(--color-text-muted);
  font-size: 0.8rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.date-pill:hover {
  border-color: #d6cec2;
  color: var(--color-text);
}

.date-pill--active {
  background: var(--color-primary-tint);
  border-color: var(--color-primary-border);
  color: var(--color-primary);
}

.custom-range-row {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.custom-date-field {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--color-text-muted);
}

.date-input {
  padding: 0.36rem 0.6rem;
  border-radius: var(--radius-sm);
  border: var(--border-muted);
  background: var(--color-bg-surface);
  color: var(--color-text);
  font-size: 0.82rem;
  font-family: inherit;
}

.date-input:focus {
  outline: none;
  border-color: var(--color-primary);
}

.btn-apply-range {
  padding: 0.4rem 0.85rem;
  border-radius: var(--radius-sm);
  border: none;
  background: var(--color-primary);
  color: #ffffff;
  font-size: 0.8rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}

.btn-apply-range:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.range-error {
  font-size: 0.76rem;
  color: var(--color-danger);
  font-weight: 600;
}

.active-span-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.32rem 0.7rem;
  border-radius: var(--radius-full);
  background: var(--color-bg-elevated);
  color: var(--color-text);
  font-size: 0.78rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
</style>
