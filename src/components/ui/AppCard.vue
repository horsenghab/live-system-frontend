<template>
  <div class="app-card" :class="{ 'app-card--elevated': elevated, 'app-card--interactive': interactive }">
    <div v-if="$slots.header || title" class="app-card__header">
      <slot name="header">
        <div>
          <h3 class="app-card__title">{{ title }}</h3>
          <span v-if="subtitle" class="app-card__subtitle">{{ subtitle }}</span>
        </div>
      </slot>
      <div v-if="$slots.actions" class="app-card__actions">
        <slot name="actions" />
      </div>
    </div>
    <div class="app-card__body">
      <slot />
    </div>
    <div v-if="$slots.footer" class="app-card__footer">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  elevated: { type: Boolean, default: false },
  interactive: { type: Boolean, default: false },
});
</script>

<style scoped>
.app-card {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: all var(--transition-fast);
}

.app-card--elevated {
  box-shadow: var(--shadow-md);
}

.app-card--interactive:hover {
  border-color: #d6cec2;
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

.app-card__header {
  padding: 1.25rem 1.5rem;
  border-bottom: var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.app-card__title {
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--color-text);
  margin: 0;
}

.app-card__subtitle {
  font-size: 0.825rem;
  color: var(--color-text-muted);
}

.app-card__actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.app-card__body {
  padding: 1.5rem;
  flex: 1;
}

.app-card__footer {
  padding: 1rem 1.5rem;
  border-top: var(--border-subtle);
  background: var(--color-bg);
}
</style>
