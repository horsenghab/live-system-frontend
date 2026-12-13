<template>
  <span class="status-badge" :class="`status-badge--${normalizedStatus}`">
    <span class="status-dot"></span>
    {{ displayLabel }}
  </span>
</template>

<script setup>
import { computed } from 'vue';
import { useI18n } from '../../composables/useI18n';

const { t } = useI18n();

const props = defineProps({
  status: {
    type: String,
    required: true,
  },
});

const normalizedStatus = computed(() => {
  return (props.status || '').toLowerCase();
});

const displayLabel = computed(() => {
  const s = normalizedStatus.value;
  if (s === 'new') return t('orders.statusNew');
  if (s === 'confirmed') return t('orders.statusConfirmed');
  if (s === 'cancelled') return t('orders.statusCancelled');
  return props.status;
});
</script>

<style scoped>
.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.25rem 0.65rem;
  border-radius: var(--radius-full);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  line-height: 1;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

/* NEW status - Velvet Rose Tint */
.status-badge--new {
  background: var(--color-primary-tint);
  color: var(--color-primary);
  border: 1px solid var(--color-primary-border);
}
.status-badge--new .status-dot {
  background: var(--color-primary);
  animation: pulse-dot 2s infinite;
}

/* CONFIRMED status - Botanical Sage */
.status-badge--confirmed {
  background: var(--color-success-tint);
  color: var(--color-success);
  border: 1px solid var(--color-success-border);
}
.status-badge--confirmed .status-dot {
  background: var(--color-success);
}

/* CANCELLED status - Muted Stone / Crimson */
.status-badge--cancelled {
  background: var(--color-danger-tint);
  color: var(--color-danger);
  border: 1px solid var(--color-danger-border);
}
.status-badge--cancelled .status-dot {
  background: var(--color-danger);
}

@keyframes pulse-dot {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.8); }
}
</style>
