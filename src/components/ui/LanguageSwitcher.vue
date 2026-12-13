<template>
  <div class="lang-switcher" role="group" aria-label="Language switcher">
    <Globe :size="14" class="lang-icon" />
    <button
      type="button"
      class="lang-btn"
      :class="{ 'lang-btn--active': locale === 'en' }"
      @click="setLocale('en')"
    >
      EN
    </button>
    <button
      type="button"
      class="lang-btn"
      :class="{ 'lang-btn--active': locale === 'km' }"
      @click="setLocale('km')"
    >
      ខ្មែរ
    </button>
  </div>
</template>

<script setup>
import { Globe } from 'lucide-vue-next';
import { useI18n } from '../../composables/useI18n';

const { locale, setLocale } = useI18n();
</script>

<style scoped>
.lang-switcher {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.2rem 0.25rem 0.2rem 0.55rem;
  border-radius: var(--radius-full);
  background: var(--color-bg-elevated);
  border: var(--border-subtle);
}

.lang-icon {
  color: var(--color-text-muted);
  flex-shrink: 0;
  margin-right: 0.1rem;
}

.lang-btn {
  border: none;
  background: transparent;
  color: var(--color-text-muted);
  font-family: inherit;
  font-size: 0.74rem;
  font-weight: 700;
  padding: 0.24rem 0.58rem;
  border-radius: var(--radius-full);
  cursor: pointer;
  transition: all var(--transition-fast);
  line-height: 1.2;
}

.lang-btn:hover {
  color: var(--color-text);
}

.lang-btn--active {
  background: var(--color-primary);
  color: #ffffff;
  box-shadow: 0 2px 6px rgba(225, 29, 72, 0.22);
}
</style>
