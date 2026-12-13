<template>
  <AppModal
    :model-value="modelValue"
    size="sm"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <template #header>
      <div class="confirm-header">
        <span class="confirm-icon" :class="`confirm-icon--${variant}`">
          <AlertTriangle :size="18" />
        </span>
        <h3 class="confirm-title">{{ title || t('common.confirm') }}</h3>
      </div>
    </template>

    <p class="confirm-message">{{ message }}</p>

    <template #footer>
      <AppButton variant="secondary" @click="handleCancel">
        {{ cancelText || t('common.cancel') }}
      </AppButton>
      <AppButton
        :variant="variant === 'danger' ? 'danger' : 'primary'"
        :loading="loading"
        @click="handleConfirm"
      >
        {{ confirmText || t('common.confirm') }}
      </AppButton>
    </template>
  </AppModal>
</template>

<script setup>
import { AlertTriangle } from 'lucide-vue-next';
import { useI18n } from '../../composables/useI18n';
import AppModal from './AppModal.vue';
import AppButton from './AppButton.vue';

const { t } = useI18n();

defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '' },
  message: { type: String, required: true },
  confirmText: { type: String, default: '' },
  cancelText: { type: String, default: '' },
  variant: { type: String, default: 'danger' },
  loading: { type: Boolean, default: false },
});

const emit = defineEmits(['update:modelValue', 'confirm', 'cancel']);

function handleConfirm() {
  emit('confirm');
}

function handleCancel() {
  emit('update:modelValue', false);
  emit('cancel');
}
</script>

<style scoped>
.confirm-header {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.confirm-icon {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.confirm-icon--danger {
  background: var(--color-danger-tint);
  color: var(--color-danger);
}

.confirm-icon--warning {
  background: var(--color-warning-tint);
  color: var(--color-warning);
}

.confirm-icon--primary {
  background: var(--color-primary-tint);
  color: var(--color-primary);
}

.confirm-title {
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--color-text);
  margin: 0;
}

.confirm-message {
  color: var(--color-text-muted);
  font-size: 0.9rem;
  line-height: 1.55;
  margin: 0;
}
</style>
