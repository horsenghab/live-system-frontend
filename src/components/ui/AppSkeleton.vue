<template>
  <div
    class="app-skeleton"
    :class="[`app-skeleton--${type}`]"
    :style="{ width, height, borderRadius: radius }"
  ></div>
</template>

<script setup>
defineProps({
  type: { type: String, default: 'rect' },
  width: { type: String, default: '100%' },
  height: { type: String, default: '1rem' },
  radius: { type: String, default: '' },
});
</script>

<style scoped>
.app-skeleton {
  background: linear-gradient(
    90deg,
    var(--color-bg-elevated) 25%,
    #ebe3d6 50%,
    var(--color-bg-elevated) 75%
  );
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: var(--radius-sm);
  display: block;
}

.app-skeleton--text {
  height: 0.85rem;
  border-radius: 4px;
}

.app-skeleton--circle {
  border-radius: 50% !important;
}

@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
</style>
