<template>
  <div class="toast-container" aria-live="polite">
    <transition-group name="toast">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="toast-card"
        :class="`toast-card--${toast.type}`"
      >
        <div class="toast-icon">
          <span v-if="toast.type === 'success'">✓</span>
          <span v-else-if="toast.type === 'error'">✕</span>
          <span v-else>ℹ</span>
        </div>
        <div class="toast-content">
          <strong class="toast-title">{{ toast.title }}</strong>
          <p class="toast-message">{{ toast.message }}</p>
        </div>
        <button class="toast-close" @click="dismiss(toast.id)" aria-label="Dismiss">×</button>
      </div>
    </transition-group>
  </div>
</template>

<script setup>
import { useToast } from '../../composables/useToast';

const { toasts, dismiss } = useToast();
</script>

<style scoped>
.toast-container {
  position: fixed;
  bottom: 1.5rem;
  right: 1.5rem;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  max-width: 380px;
  width: 100%;
  pointer-events: none;
}

.toast-card {
  pointer-events: auto;
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 0.85rem 1.15rem;
  border-radius: var(--radius-md);
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  box-shadow: var(--shadow-lg);
  color: var(--color-text);
  font-size: 0.875rem;
}

.toast-card--success {
  border-color: var(--color-success-border);
}
.toast-card--success .toast-icon {
  color: var(--color-success);
  background: var(--color-success-tint);
}

.toast-card--error {
  border-color: var(--color-danger-border);
}
.toast-card--error .toast-icon {
  color: var(--color-danger);
  background: var(--color-danger-tint);
}

.toast-card--info {
  border-color: var(--color-primary-border);
}
.toast-card--info .toast-icon {
  color: var(--color-primary);
  background: var(--color-primary-tint);
}

.toast-icon {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.8rem;
  font-weight: 700;
  flex-shrink: 0;
  margin-top: 1px;
}

.toast-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.toast-title {
  font-weight: 700;
  color: var(--color-text);
}

.toast-message {
  color: var(--color-text-muted);
  font-size: 0.8rem;
  margin: 0;
  line-height: 1.4;
}

.toast-close {
  background: transparent;
  border: none;
  color: var(--color-text-faint);
  font-size: 1.25rem;
  cursor: pointer;
  padding: 0 0.25rem;
  line-height: 1;
  transition: color var(--transition-fast);
}

.toast-close:hover {
  color: var(--color-text);
}

.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}
.toast-enter-from {
  opacity: 0;
  transform: translateY(20px) scale(0.95);
}
.toast-leave-to {
  opacity: 0;
  transform: translateX(100px);
}
</style>
