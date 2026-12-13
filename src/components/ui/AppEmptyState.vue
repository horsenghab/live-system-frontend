<template>
  <div class="empty-state">
    <div class="empty-state__icon">
      <slot name="icon">
        <component :is="icon" v-if="isComponent(icon)" :size="40" class="text-muted" />
        <Inbox v-else-if="!icon || icon === '📦'" :size="40" class="text-muted" />
        <span v-else>{{ icon }}</span>
      </slot>
    </div>
    <h3 class="empty-state__title">{{ title }}</h3>
    <p v-if="description" class="empty-state__description">{{ description }}</p>
    <div v-if="$slots.action || actionText" class="empty-state__action">
      <slot name="action">
        <button v-if="actionText" class="empty-state__btn" @click="$emit('action')">
          {{ actionText }}
        </button>
      </slot>
    </div>
  </div>
</template>

<script setup>
import { Inbox } from 'lucide-vue-next';

defineProps({
  icon: { type: [Object, Function, String], default: null },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  actionText: { type: String, default: '' },
});

defineEmits(['action']);

function isComponent(val) {
  return typeof val === 'object' || typeof val === 'function';
}
</script>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 3.5rem 1.5rem;
  border-radius: var(--radius-lg);
  background: var(--color-bg-surface);
  border: 1px dashed #d6cec2;
}

.empty-state__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--color-bg-elevated);
  color: var(--color-primary);
  margin-bottom: 1rem;
}

.empty-state__title {
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--color-text);
  margin: 0 0 0.5rem;
}

.empty-state__description {
  font-size: 0.875rem;
  color: var(--color-text-muted);
  max-width: 420px;
  margin: 0 0 1.5rem;
  line-height: 1.55;
}

.empty-state__action {
  display: flex;
  justify-content: center;
}

.empty-state__btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.6rem 1.25rem;
  border-radius: var(--radius-md);
  background: linear-gradient(135deg, var(--color-primary), var(--color-primary-hover));
  color: white;
  font-family: inherit;
  font-weight: 600;
  font-size: 0.875rem;
  border: none;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(225, 29, 72, 0.22);
  transition: all var(--transition-fast);
}

.empty-state__btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(225, 29, 72, 0.3);
}
</style>
