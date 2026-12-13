<template>
  <div class="settings-card settings-card--full">
    <div class="card-header card-header--split">
      <div class="card-title-row">
        <div class="card-icon-box text-sky">
          <Send :size="20" />
        </div>
        <div>
          <h2 class="card-title">{{ t('settings.telegramTitle') }}</h2>
          <p class="card-subtitle">{{ t('settings.telegramSub') }}</p>
        </div>
      </div>

      <span v-if="loading" class="status-pill">{{ t('common.loading') }}</span>
      <span
        v-else
        class="status-pill"
        :class="{ 'status-pill--active': form.is_enabled }"
      >
        {{ form.is_enabled ? t('settings.telegramEnabledBadge') : t('settings.telegramDisabledBadge') }}
      </span>
    </div>

    <div class="card-body">
      <div v-if="loadError" class="error-banner-inline">{{ loadError }}</div>

      <!-- Master Toggle -->
      <label class="toggle-banner">
        <div class="toggle-banner__text">
          <strong>{{ t('settings.telegramEnableLabel') }}</strong>
          <span>{{ t('settings.telegramEnableHint') }}</span>
        </div>
        <input v-model="form.is_enabled" type="checkbox" class="toggle-checkbox" />
      </label>

      <!-- Credentials -->
      <div class="tg-form-grid">
        <div class="tg-field">
          <div class="tg-label-row">
            <label for="tg-bot-token" class="tg-label">{{ t('settings.telegramBotTokenLabel') }}</label>
            <button
              v-if="meta.has_custom_bot_token"
              type="button"
              class="btn-link-clear"
              @click="clearSavedToken"
            >
              {{ t('settings.telegramClearToken') }}
            </button>
          </div>
          <input
            id="tg-bot-token"
            v-model="form.bot_token"
            type="password"
            class="tg-input"
            autocomplete="off"
            :placeholder="tokenPlaceholder"
          />
          <p v-if="meta.has_custom_bot_token && !form.clear_bot_token" class="tg-hint text-green">
            {{ t('settings.telegramBotTokenSaved', { masked: meta.bot_token_masked || '••••' }) }}
          </p>
          <p v-else-if="meta.has_system_fallback_token" class="tg-hint">
            {{ t('settings.telegramSystemFallbackHint') }}
          </p>
        </div>

        <div class="tg-field">
          <label for="tg-chat-id" class="tg-label">{{ t('settings.telegramChatIdLabel') }}</label>
          <input
            id="tg-chat-id"
            v-model="form.chat_id"
            type="text"
            class="tg-input"
            :placeholder="t('settings.telegramChatIdPlaceholder')"
          />
        </div>
      </div>

      <p class="tg-setup-note">{{ t('settings.telegramSetupHint') }}</p>

      <!-- Notification Events -->
      <div class="events-box">
        <div class="events-title">{{ t('settings.telegramEventsTitle') }}</div>
        <div class="events-grid">
          <label class="event-check">
            <input v-model="form.notify_on_order_created" type="checkbox" />
            <span>{{ t('settings.telegramEventCreated') }}</span>
          </label>
          <label class="event-check">
            <input v-model="form.notify_on_customer_details" type="checkbox" />
            <span>{{ t('settings.telegramEventCustomerDetails') }}</span>
          </label>
          <label class="event-check">
            <input v-model="form.notify_on_order_confirmed" type="checkbox" />
            <span>{{ t('settings.telegramEventConfirmed') }}</span>
          </label>
          <label class="event-check">
            <input v-model="form.notify_on_order_cancelled" type="checkbox" />
            <span>{{ t('settings.telegramEventCancelled') }}</span>
          </label>
        </div>
      </div>

      <!-- Diagnostics -->
      <div v-if="meta.last_error" class="error-banner-inline">
        {{ t('settings.telegramLastError', { error: meta.last_error }) }}
      </div>
      <div v-else-if="meta.last_tested_at" class="tg-hint">
        {{ t('settings.telegramLastTested', { time: formatTime(meta.last_tested_at) }) }}
      </div>

      <!-- Actions -->
      <div class="tg-actions">
        <button
          type="button"
          class="btn-outline"
          :disabled="loading || testing || saving"
          @click="sendTest"
        >
          <Send :size="15" />
          <span>{{ testing ? t('settings.telegramTesting') : t('settings.telegramTestBtn') }}</span>
        </button>

        <button
          type="button"
          class="save-button"
          :disabled="loading || saving || testing"
          @click="saveSettings"
        >
          <Save :size="15" />
          <span>{{ saving ? t('common.saving') : t('settings.telegramSaveBtn') }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { Save, Send } from 'lucide-vue-next';
import SettingsService from '../../services/settings.service';
import { useI18n } from '../../composables/useI18n';
import { useToast } from '../../composables/useToast';

const { t } = useI18n();
const toast = useToast();

const loading = ref(false);
const saving = ref(false);
const testing = ref(false);
const loadError = ref('');

const meta = reactive({
  has_custom_bot_token: false,
  bot_token_masked: null,
  has_system_fallback_token: false,
  last_tested_at: null,
  last_error: null,
});

const form = reactive({
  is_enabled: false,
  bot_token: '',
  clear_bot_token: false,
  chat_id: '',
  notify_on_order_created: true,
  notify_on_order_confirmed: false,
  notify_on_order_cancelled: false,
  notify_on_customer_details: true,
});

const tokenPlaceholder = computed(() => (
  meta.has_custom_bot_token && !form.clear_bot_token
    ? (meta.bot_token_masked || '••••••••')
    : t('settings.telegramBotTokenPlaceholder')
));

function applyServerState(data) {
  meta.has_custom_bot_token = Boolean(data.has_custom_bot_token);
  meta.bot_token_masked = data.bot_token_masked || null;
  meta.has_system_fallback_token = Boolean(data.has_system_fallback_token);
  meta.last_tested_at = data.last_tested_at || null;
  meta.last_error = data.last_error || null;

  form.is_enabled = Boolean(data.is_enabled);
  form.chat_id = data.chat_id || '';
  form.bot_token = '';
  form.clear_bot_token = false;
  form.notify_on_order_created = data.notify_on_order_created !== undefined ? Boolean(data.notify_on_order_created) : true;
  form.notify_on_order_confirmed = Boolean(data.notify_on_order_confirmed);
  form.notify_on_order_cancelled = Boolean(data.notify_on_order_cancelled);
  form.notify_on_customer_details = data.notify_on_customer_details !== undefined ? Boolean(data.notify_on_customer_details) : true;
}

async function loadSettings() {
  loading.value = true;
  loadError.value = '';
  try {
    const data = await SettingsService.getTelegramSettings();
    applyServerState(data);
  } catch (err) {
    loadError.value = err.message || 'Failed to load Telegram settings.';
  } finally {
    loading.value = false;
  }
}

function clearSavedToken() {
  form.bot_token = '';
  form.clear_bot_token = true;
  meta.has_custom_bot_token = false;
  meta.bot_token_masked = null;
}

async function saveSettings() {
  saving.value = true;
  try {
    const payload = {
      is_enabled: form.is_enabled,
      chat_id: form.chat_id.trim(),
      clear_bot_token: form.clear_bot_token,
      notify_on_order_created: form.notify_on_order_created,
      notify_on_order_confirmed: form.notify_on_order_confirmed,
      notify_on_order_cancelled: form.notify_on_order_cancelled,
      notify_on_customer_details: form.notify_on_customer_details,
    };
    if (form.bot_token.trim()) {
      payload.bot_token = form.bot_token.trim();
      payload.clear_bot_token = false;
    }

    const data = await SettingsService.updateTelegramSettings(payload);
    applyServerState(data);
    toast.success(t('settings.telegramToastSaved'));
  } catch (err) {
    toast.error(err.message || t('settings.telegramToastSaveErr'));
  } finally {
    saving.value = false;
  }
}

async function sendTest() {
  testing.value = true;
  try {
    const payload = {
      chat_id: form.chat_id.trim(),
      clear_bot_token: form.clear_bot_token,
    };
    if (form.bot_token.trim()) {
      payload.bot_token = form.bot_token.trim();
    }

    await SettingsService.testTelegramSettings(payload);
    meta.last_error = null;
    meta.last_tested_at = new Date().toISOString();
    toast.success(t('settings.telegramToastTestSent'));
  } catch (err) {
    meta.last_error = err.message || t('settings.telegramToastTestErr');
    toast.error(err.message || t('settings.telegramToastTestErr'));
  } finally {
    testing.value = false;
  }
}

function formatTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleString();
}

onMounted(loadSettings);
</script>

<style scoped>
.settings-card {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-lg);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: var(--shadow-sm);
}

.settings-card--full { grid-column: 1 / -1; }

.card-header {
  padding: 1.25rem 1.5rem;
  border-bottom: var(--border-subtle);
  background: var(--color-bg);
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.card-header--split {
  justify-content: space-between;
  flex-wrap: wrap;
}

.card-title-row { display: flex; align-items: center; gap: 0.75rem; }

.card-icon-box {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: var(--radius-md);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: #e0f2fe;
  color: #0284c7;
  flex: 0 0 auto;
}

.card-title { font-size: 1.05rem; font-weight: 700; color: var(--color-text); margin: 0 0 0.15rem; }
.card-subtitle { font-size: 0.8rem; color: var(--color-text-muted); margin: 0; }

.card-body {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.status-pill {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 0.22rem 0.65rem;
  border-radius: var(--radius-full);
  background: var(--color-bg-elevated);
  color: var(--color-text-muted);
  border: var(--border-subtle);
}

.status-pill--active {
  background: var(--color-success-tint);
  color: var(--color-success);
  border-color: var(--color-success-border);
}

.toggle-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.9rem 1rem;
  border-radius: var(--radius-md);
  border: var(--border-subtle);
  background: var(--color-bg);
  cursor: pointer;
}

.toggle-banner__text {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.toggle-banner__text strong {
  font-size: 0.9rem;
  color: var(--color-text);
}

.toggle-banner__text span {
  font-size: 0.78rem;
  color: var(--color-text-muted);
}

.toggle-checkbox {
  width: 18px;
  height: 18px;
  accent-color: var(--color-primary);
  cursor: pointer;
}

.tg-form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1rem;
}

.tg-field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.tg-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.tg-label {
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--color-text);
}

.tg-input {
  width: 100%;
  padding: 0.62rem 0.85rem;
  border-radius: var(--radius-md);
  border: var(--border-muted);
  background: var(--color-bg-surface);
  color: var(--color-text);
  font-size: 0.9rem;
  font-family: inherit;
  outline: none;
}

.tg-input:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(225, 29, 72, 0.1);
}

.btn-link-clear {
  background: transparent;
  border: none;
  color: var(--color-danger);
  font-size: 0.76rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  padding: 0;
}

.btn-link-clear:hover { text-decoration: underline; }

.tg-hint {
  font-size: 0.76rem;
  color: var(--color-text-muted);
  margin: 0;
}

.tg-setup-note {
  margin: 0;
  font-size: 0.8rem;
  color: var(--color-text-muted);
  background: var(--color-bg-elevated);
  padding: 0.75rem 0.95rem;
  border-radius: var(--radius-md);
  line-height: 1.5;
}

.events-box {
  border: var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 0.95rem 1rem;
  background: var(--color-bg);
}

.events-title {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--color-text);
  margin-bottom: 0.65rem;
}

.events-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 0.65rem;
}

.event-check {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.83rem;
  color: var(--color-text);
  cursor: pointer;
}

.event-check input {
  width: 15px;
  height: 15px;
  accent-color: var(--color-primary);
}

.error-banner-inline {
  padding: 0.75rem 0.95rem;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-danger-border);
  background: var(--color-danger-tint);
  color: var(--color-danger);
  font-size: 0.82rem;
  font-weight: 600;
}

.tg-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.btn-outline,
.save-button {
  height: 2.35rem;
  padding: 0 1rem;
  border-radius: var(--radius-md);
  font-size: 0.85rem;
  font-weight: 700;
  font-family: inherit;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.btn-outline {
  border: var(--border-subtle);
  background: var(--color-bg-surface);
  color: var(--color-text);
}

.btn-outline:hover:not(:disabled) {
  background: var(--color-bg-elevated);
}

.save-button {
  border: 1px solid var(--color-primary);
  background: var(--color-primary);
  color: #ffffff;
}

.save-button:hover:not(:disabled) {
  background: var(--color-primary-hover);
  border-color: var(--color-primary-hover);
}

.btn-outline:disabled,
.save-button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.text-green { color: var(--color-success); }
</style>
