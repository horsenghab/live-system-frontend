<template>
  <div class="stock-indicator" :class="`stock-indicator--${stateClass}`">
    <span class="stock-dot"></span>
    <span class="stock-text">
      <strong class="stock-num">{{ available }}</strong>
      <span v-if="showLabel" class="stock-label">{{ label }}</span>
    </span>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useI18n } from '../../composables/useI18n';

const { t } = useI18n();

const props = defineProps({
  available: { type: Number, required: true },
  showLabel: { type: Boolean, default: true },
});

const stateClass = computed(() => {
  if (props.available <= 0) return 'sold-out';
  if (props.available <= 5) return 'low';
  return 'in-stock';
});

const label = computed(() => {
  if (props.available <= 0) return t('stock.soldOutLabel');
  if (props.available <= 5) return t('stock.lowStockLabel');
  return t('stock.availableLabel');
});
</script>

<style scoped>
.stock-indicator {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.825rem;
  font-weight: 600;
  line-height: 1;
}

.stock-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.stock-num {
  font-weight: 700;
  margin-right: 0.25rem;
  font-variant-numeric: tabular-nums;
}

.stock-label {
  font-size: 0.75rem;
  opacity: 0.9;
}

.stock-indicator--in-stock {
  color: var(--color-success);
}
.stock-indicator--in-stock .stock-dot {
  background: var(--color-success);
}

.stock-indicator--low {
  color: var(--color-warning);
}
.stock-indicator--low .stock-dot {
  background: #d97706;
  animation: pulse-warn 1.5s infinite;
}

.stock-indicator--sold-out {
  color: var(--color-danger);
}
.stock-indicator--sold-out .stock-dot {
  background: var(--color-danger);
}

@keyframes pulse-warn {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}
</style>
