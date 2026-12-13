<template>
  <div class="not-found-view">
    <h1 class="code font-editorial">404</h1>
    <p class="message">{{ t('notFound.message') }}</p>
    <RouterLink to="/" class="back-link">{{ t('notFound.backHome') }}</RouterLink>
  </div>
</template>

<script setup>
import { useI18n } from '../composables/useI18n';

const { t } = useI18n();
</script>

<style scoped>
.not-found-view {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
  gap: 1rem;
  text-align: center;
}

.code {
  font-size: 6rem;
  font-weight: 700;
  margin: 0;
  background: linear-gradient(135deg, var(--color-primary), var(--color-gold));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.message {
  color: var(--color-text-muted);
  font-size: 1.1rem;
}

.back-link {
  color: var(--color-primary);
  text-decoration: none;
  font-weight: 600;
  transition: opacity 0.2s;
}

.back-link:hover {
  opacity: 0.75;
}
</style>
