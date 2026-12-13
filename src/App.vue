<template>
  <RouterView />
</template>

<script setup>
import { watch } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from './composables/useI18n';

const route = useRoute();
const { locale, t } = useI18n();

watch(
  [() => route.fullPath, locale],
  () => {
    const appName = import.meta.env.VITE_APP_NAME || t('brand.systemName');
    const title = route.meta?.titleKey ? t(route.meta.titleKey) : route.meta?.title;
    document.title = title ? `${title} — ${appName}` : appName;
  },
  { immediate: true }
);
</script>
