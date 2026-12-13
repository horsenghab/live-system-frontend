<template>
  <div class="metric-card" :class="`metric-card--${accent}`">
    <div class="metric-card__header">
      <span class="metric-card__label">{{ label }}</span>
      <div v-if="icon || $slots.icon" class="metric-card__icon" :class="`metric-icon--${accent}`">
        <slot name="icon">
          <component :is="icon" v-if="isComponent(icon)" :size="20" />
          <span v-else>{{ icon }}</span>
        </slot>
      </div>
    </div>

    <div class="metric-card__value-wrap">
      <h2 class="metric-card__value">{{ value }}</h2>
      <span v-if="unit" class="metric-card__unit">{{ unit }}</span>
    </div>

    <div v-if="subtext || trend" class="metric-card__footer">
      <span v-if="trend" class="metric-trend" :class="`metric-trend--${trendType}`">
        {{ trend }}
      </span>
      <span v-if="subtext" class="metric-subtext">{{ subtext }}</span>
    </div>
  </div>
</template>

<script setup>
defineProps({
  label: { type: String, required: true },
  value: { type: [String, Number], required: true },
  unit: { type: String, default: '' },
  icon: { type: [Object, Function, String], default: null },
  subtext: { type: String, default: '' },
  trend: { type: String, default: '' },
  trendType: { type: String, default: 'up' },
  accent: { type: String, default: 'primary' },
});

function isComponent(val) {
  return typeof val === 'object' || typeof val === 'function';
}
</script>

<style scoped>
.metric-card {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 1.35rem 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  transition: all var(--transition-fast);
  position: relative;
  overflow: hidden;
}

.metric-card:hover {
  border-color: #d6cec2;
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.metric-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.metric-card__label {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-text-muted);
}

.metric-card__icon {
  width: 38px;
  height: 38px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
}

.metric-icon--primary { background: var(--color-primary-tint); color: var(--color-primary); }
.metric-icon--success { background: var(--color-success-tint); color: var(--color-success); }
.metric-icon--warning { background: var(--color-warning-tint); color: var(--color-warning); }
.metric-icon--danger  { background: var(--color-danger-tint); color: var(--color-danger); }
.metric-icon--info    { background: var(--color-bg-elevated); color: var(--color-gold); }

.metric-card__value-wrap {
  display: flex;
  align-items: baseline;
  gap: 0.4rem;
}

.metric-card__value {
  font-size: 1.85rem;
  font-weight: 800;
  line-height: 1.1;
  color: var(--color-text);
  margin: 0;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.metric-card__unit {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--color-text-muted);
}

.metric-card__footer {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8rem;
  margin-top: 0.15rem;
}

.metric-trend {
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 0.2rem;
  padding: 0.15rem 0.5rem;
  border-radius: var(--radius-full);
  font-size: 0.72rem;
}

.metric-trend--up {
  background: var(--color-success-tint);
  color: var(--color-success);
}
.metric-trend--down {
  background: var(--color-danger-tint);
  color: var(--color-danger);
}
.metric-trend--neutral {
  background: var(--color-bg-elevated);
  color: var(--color-text-muted);
}

.metric-subtext {
  color: var(--color-text-muted);
}
</style>
