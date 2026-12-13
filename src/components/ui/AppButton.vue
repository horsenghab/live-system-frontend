<template>
  <button
    :type="type"
    class="app-btn"
    :class="[
      `app-btn--${variant}`,
      `app-btn--${size}`,
      { 'app-btn--loading': loading, 'app-btn--block': block }
    ]"
    :disabled="disabled || loading"
  >
    <span v-if="loading" class="btn-spinner"></span>
    <span class="btn-content" :class="{ 'btn-content--hidden': loading }">
      <slot />
    </span>
  </button>
</template>

<script setup>
defineProps({
  variant: {
    type: String,
    default: 'primary',
  },
  size: {
    type: String,
    default: 'md',
  },
  type: {
    type: String,
    default: 'button',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  loading: {
    type: Boolean,
    default: false,
  },
  block: {
    type: Boolean,
    default: false,
  },
});
</script>

<style scoped>
.app-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: inherit;
  font-weight: 600;
  border-radius: var(--radius-md);
  border: 1px solid transparent;
  cursor: pointer;
  transition: all var(--transition-fast);
  position: relative;
  text-decoration: none;
  white-space: nowrap;
  letter-spacing: -0.01em;
}

.app-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none !important;
}

.app-btn--sm {
  padding: 0.35rem 0.75rem;
  font-size: 0.8rem;
  gap: 0.35rem;
}

.app-btn--md {
  padding: 0.55rem 1.15rem;
  font-size: 0.875rem;
  gap: 0.5rem;
}

.app-btn--lg {
  padding: 0.75rem 1.5rem;
  font-size: 1rem;
  gap: 0.6rem;
}

.app-btn--block {
  width: 100%;
}

.btn-content {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
}

/* Variants (Velvet Boutique) */
.app-btn--primary {
  background: linear-gradient(135deg, var(--color-primary), var(--color-primary-hover));
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(225, 29, 72, 0.22);
}
.app-btn--primary:hover:not(:disabled) {
  background: linear-gradient(135deg, var(--color-primary-hover), #9f1239);
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(225, 29, 72, 0.3);
}
.app-btn--primary:active:not(:disabled) {
  transform: translateY(0);
}

.app-btn--secondary {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  color: var(--color-text);
  box-shadow: var(--shadow-xs);
}
.app-btn--secondary:hover:not(:disabled) {
  background: var(--color-bg-elevated);
  border-color: #d6cec2;
}

.app-btn--outline {
  background: transparent;
  border: var(--border-subtle);
  color: var(--color-text-muted);
}
.app-btn--outline:hover:not(:disabled) {
  color: var(--color-primary);
  border-color: var(--color-primary-border);
  background: var(--color-primary-tint);
}

.app-btn--danger {
  background: var(--color-danger-tint);
  border: 1px solid var(--color-danger-border);
  color: var(--color-danger);
}
.app-btn--danger:hover:not(:disabled) {
  background: #fee2e2;
  border-color: #fca5a5;
  color: var(--color-danger-hover);
}

.app-btn--success {
  background: var(--color-success-tint);
  border: 1px solid var(--color-success-border);
  color: var(--color-success);
}
.app-btn--success:hover:not(:disabled) {
  background: #d1fae5;
  border-color: #6ee7b7;
  color: var(--color-success-hover);
}

.app-btn--ghost {
  background: transparent;
  color: var(--color-text-muted);
}
.app-btn--ghost:hover:not(:disabled) {
  background: var(--color-bg-elevated);
  color: var(--color-text);
}

.btn-spinner {
  width: 1rem;
  height: 1rem;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
  position: absolute;
}

.btn-content--hidden {
  opacity: 0;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
