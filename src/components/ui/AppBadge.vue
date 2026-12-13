<template>
  <span class="app-badge" :class="[`app-badge--${variant}`, `app-badge--${size}`]">
    <span v-if="dot" class="badge-dot" :class="`badge-dot--${variant}`"></span>
    <slot />
  </span>
</template>

<script setup>
defineProps({
  variant: { type: String, default: 'default' },
  size: { type: String, default: 'md' },
  dot: { type: Boolean, default: false },
});
</script>

<style scoped>
.app-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-weight: 600;
  border-radius: var(--radius-full);
  letter-spacing: 0.01em;
  line-height: 1;
  white-space: nowrap;
}

.app-badge--sm {
  font-size: 0.7rem;
  padding: 0.2rem 0.55rem;
}

.app-badge--md {
  font-size: 0.75rem;
  padding: 0.28rem 0.65rem;
}

.badge-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.app-badge--primary {
  background: var(--color-primary-tint);
  color: var(--color-primary);
  border: 1px solid var(--color-primary-border);
}
.badge-dot--primary { background: var(--color-primary); }

.app-badge--success {
  background: var(--color-success-tint);
  color: var(--color-success);
  border: 1px solid var(--color-success-border);
}
.badge-dot--success { background: var(--color-success); }

.app-badge--warning {
  background: var(--color-warning-tint);
  color: var(--color-warning);
  border: 1px solid var(--color-warning-border);
}
.badge-dot--warning { background: var(--color-warning); }

.app-badge--danger {
  background: var(--color-danger-tint);
  color: var(--color-danger);
  border: 1px solid var(--color-danger-border);
}
.badge-dot--danger { background: var(--color-danger); }

.app-badge--info {
  background: var(--color-info-tint);
  color: var(--color-info);
  border: 1px solid var(--color-info-border);
}
.badge-dot--info { background: var(--color-info); }

.app-badge--default {
  background: var(--color-bg-elevated);
  color: var(--color-text-muted);
  border: var(--border-subtle);
}
.badge-dot--default { background: var(--color-text-faint); }
</style>
