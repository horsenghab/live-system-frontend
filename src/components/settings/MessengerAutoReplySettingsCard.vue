<template>
  <div class="settings-card settings-card--full">
    <div class="card-header card-header--split">
      <div class="card-title-row">
        <div class="card-icon-box">
          <MessageCircleCode :size="20" />
        </div>
        <div>
          <h2 class="card-title">{{ t('settings.messengerAutoReplyTitle') }}</h2>
          <p class="card-subtitle">{{ t('settings.messengerAutoReplySub') }}</p>
        </div>
      </div>

      <div class="header-right">
        <span v-if="loading" class="status-pill">{{ t('common.loading') }}</span>
        <span
          v-else
          class="status-pill"
          :class="{ 'status-pill--active': form.chat_auto_reply_enabled }"
        >
          {{ form.chat_auto_reply_enabled ? t('settings.messengerEnabledBadge') : t('settings.messengerDisabledBadge') }}
        </span>

        <button
          type="button"
          class="save-button"
          :disabled="loading || saving"
          @click="saveSettings"
        >
          <Save :size="16" />
          <span>{{ saving ? t('common.saving') : t('settings.messengerSaveBtn') }}</span>
        </button>
      </div>
    </div>

    <div class="card-body">
      <div v-if="loadError" class="error-banner-inline">{{ loadError }}</div>

      <!-- Master Toggle -->
      <label class="toggle-banner">
        <div class="toggle-banner__text">
          <strong>{{ t('settings.messengerEnableLabel') }}</strong>
          <span>{{ t('settings.messengerEnableHint') }}</span>
        </div>
        <input v-model="form.chat_auto_reply_enabled" type="checkbox" class="toggle-checkbox" />
      </label>

      <!-- Active Order Window + Max Reminders -->
      <div class="ms-form-grid">
        <div class="ms-field">
          <label for="ms-order-window" class="ms-label">{{ t('settings.messengerWindowLabel') }}</label>
          <p class="ms-desc">{{ t('settings.messengerWindowDesc') }}</p>
          <div class="preset-row">
            <button
              v-for="hrs in windowPresets"
              :key="`win-${hrs}`"
              type="button"
              class="preset-chip"
              :class="{ 'preset-chip--active': Number(form.active_order_window_hours) === hrs }"
              @click="form.active_order_window_hours = hrs"
            >
              {{ t('settings.messengerHoursUnit', { count: hrs }) }}
            </button>
          </div>
          <div class="input-with-unit">
            <input
              id="ms-order-window"
              v-model.number="form.active_order_window_hours"
              type="number"
              min="1"
              max="168"
              step="1"
              class="ms-input"
            />
            <span class="input-unit">{{ t('settings.messengerHoursSuffix') }}</span>
          </div>
        </div>

        <div class="ms-field">
          <label for="ms-max-reminders" class="ms-label">{{ t('settings.messengerMaxRemindersLabel') }}</label>
          <p class="ms-desc">{{ t('settings.messengerMaxRemindersDesc') }}</p>
          <div class="preset-row">
            <button
              v-for="opt in reminderPresets"
              :key="`rem-${opt.value}`"
              type="button"
              class="preset-chip"
              :class="{ 'preset-chip--active': Number(form.max_reminders_per_order) === opt.value }"
              @click="form.max_reminders_per_order = opt.value"
            >
              {{ t(opt.labelKey) }}
            </button>
          </div>
          <div class="input-with-unit">
            <input
              id="ms-max-reminders"
              v-model.number="form.max_reminders_per_order"
              type="number"
              min="0"
              max="5"
              step="1"
              class="ms-input"
            />
            <span class="input-unit">{{ t('settings.messengerRemindersSuffix') }}</span>
          </div>
        </div>
      </div>

      <!-- Human Takeover Section -->
      <div class="takeover-box">
        <label class="takeover-header-row">
          <input v-model="form.human_takeover_enabled" type="checkbox" class="takeover-checkbox" />
          <div class="takeover-text">
            <strong>{{ t('settings.messengerTakeoverLabel') }}</strong>
            <span>{{ t('settings.messengerTakeoverDesc') }}</span>
          </div>
        </label>

        <div v-if="form.human_takeover_enabled" class="takeover-details">
          <div class="ms-field">
            <label for="ms-takeover-hours" class="ms-label">{{ t('settings.messengerTakeoverHoursLabel') }}</label>
            <div class="preset-row">
              <button
                v-for="hrs in takeoverPresets"
                :key="`to-${hrs}`"
                type="button"
                class="preset-chip"
                :class="{ 'preset-chip--active': Number(form.human_takeover_pause_hours) === hrs }"
                @click="form.human_takeover_pause_hours = hrs"
              >
                {{ t('settings.messengerHoursUnit', { count: hrs }) }}
              </button>
              <div class="input-with-unit input-with-unit--compact">
                <input
                  id="ms-takeover-hours"
                  v-model.number="form.human_takeover_pause_hours"
                  type="number"
                  min="1"
                  max="168"
                  step="1"
                  class="ms-input"
                />
                <span class="input-unit">{{ t('settings.messengerHoursSuffix') }}</span>
              </div>
            </div>
          </div>

          <label class="silent-capture-row">
            <input v-model="form.silent_capture_on_takeover" type="checkbox" class="takeover-checkbox" />
            <div class="takeover-text">
              <strong>{{ t('settings.messengerSilentCaptureLabel') }}</strong>
              <span>{{ t('settings.messengerSilentCaptureDesc') }}</span>
            </div>
          </label>

          <p class="webhook-tip">
            <ShieldCheck :size="15" class="webhook-tip__icon" />
            <span>{{ t('settings.messengerEchoWebhookHint') }}</span>
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { MessageCircleCode, Save, ShieldCheck } from 'lucide-vue-next';
import SettingsService from '../../services/settings.service';
import { useToast } from '../../composables/useToast';
import { useI18n } from '../../composables/useI18n';

const toast = useToast();
const { t } = useI18n();

const loading = ref(false);
const saving = ref(false);
const loadError = ref('');

const windowPresets = [6, 12, 24, 48];
const takeoverPresets = [6, 12, 24, 48];
const reminderPresets = [
  { value: 0, labelKey: 'settings.messengerReminderOpt0' },
  { value: 1, labelKey: 'settings.messengerReminderOpt1' },
  { value: 2, labelKey: 'settings.messengerReminderOpt2' },
  { value: 3, labelKey: 'settings.messengerReminderOpt3' },
];

const form = reactive({
  chat_auto_reply_enabled: true,
  active_order_window_hours: 24,
  max_reminders_per_order: 1,
  human_takeover_enabled: true,
  human_takeover_pause_hours: 24,
  silent_capture_on_takeover: true,
});

function applyServerState(data) {
  const s = data?.settings || data;
  if (!s) return;
  form.chat_auto_reply_enabled = s.chat_auto_reply_enabled !== false;
  form.active_order_window_hours = Number(s.active_order_window_hours ?? 24);
  form.max_reminders_per_order = Number(s.max_reminders_per_order ?? 1);
  form.human_takeover_enabled = s.human_takeover_enabled !== false;
  form.human_takeover_pause_hours = Number(s.human_takeover_pause_hours ?? 24);
  form.silent_capture_on_takeover = s.silent_capture_on_takeover !== false;
}

async function loadSettings() {
  loading.value = true;
  loadError.value = '';
  try {
    const data = await SettingsService.getMessengerAutoReplySettings();
    applyServerState(data);
  } catch (err) {
    loadError.value = err.message || t('settings.messengerLoadErr');
  } finally {
    loading.value = false;
  }
}

async function saveSettings() {
  saving.value = true;
  try {
    const payload = {
      chat_auto_reply_enabled: Boolean(form.chat_auto_reply_enabled),
      active_order_window_hours: Math.trunc(Number(form.active_order_window_hours)),
      max_reminders_per_order: Math.trunc(Number(form.max_reminders_per_order)),
      human_takeover_enabled: Boolean(form.human_takeover_enabled),
      human_takeover_pause_hours: Math.trunc(Number(form.human_takeover_pause_hours)),
      silent_capture_on_takeover: Boolean(form.silent_capture_on_takeover),
    };
    const data = await SettingsService.updateMessengerAutoReplySettings(payload);
    applyServerState(data);
    toast.success(t('settings.messengerToastSaved'));
  } catch (err) {
    toast.error(err.message || t('settings.messengerToastSaveErr'));
  } finally {
    saving.value = false;
  }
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

.header-right {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  flex-wrap: wrap;
}

.card-icon-box {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: var(--radius-md);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--color-success-tint);
  color: var(--color-success);
  flex: 0 0 auto;
}

.card-title { font-size: 1.05rem; font-weight: 700; color: var(--color-text); margin: 0 0 0.15rem; }
.card-subtitle { font-size: 0.8rem; color: var(--color-text-muted); margin: 0; }

.card-body {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
  background: var(--color-bg-surface);
}

.status-pill {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 0.25rem 0.65rem;
  border-radius: var(--radius-full);
  background: var(--color-bg-elevated);
  color: var(--color-text-muted);
  border: var(--border-subtle);
}

.status-pill--active {
  background: var(--color-success-tint);
  color: var(--color-success);
  border: 1px solid var(--color-success-border);
}

.save-button {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  border: none;
  border-radius: var(--radius-md);
  background: var(--color-primary);
  color: #ffffff;
  font-size: 0.85rem;
  font-weight: 700;
  font-family: inherit;
  padding: 0.55rem 0.95rem;
  cursor: pointer;
  transition: opacity var(--transition-fast);
}

.save-button:hover:not(:disabled) { opacity: 0.92; }
.save-button:disabled { opacity: 0.55; cursor: not-allowed; }

.error-banner-inline {
  padding: 0.75rem 1rem;
  border-radius: var(--radius-md);
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #b91c1c;
  font-size: 0.84rem;
  font-weight: 600;
}

.toggle-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.95rem 1.1rem;
  border-radius: var(--radius-md);
  border: var(--border-subtle);
  background: var(--color-bg-elevated);
  cursor: pointer;
}

.toggle-banner__text {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.toggle-banner__text strong {
  font-size: 0.92rem;
  color: var(--color-text);
}

.toggle-banner__text span {
  font-size: 0.8rem;
  color: var(--color-text-muted);
}

.toggle-checkbox,
.takeover-checkbox {
  width: 1.15rem;
  height: 1.15rem;
  accent-color: var(--color-primary);
  cursor: pointer;
  flex: 0 0 auto;
}

.ms-form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.15rem;
}

.ms-field {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  padding: 1rem;
  border-radius: var(--radius-md);
  border: var(--border-subtle);
  background: var(--color-bg);
}

.ms-label {
  font-size: 0.86rem;
  font-weight: 700;
  color: var(--color-text);
}

.ms-desc {
  margin: 0;
  font-size: 0.78rem;
  color: var(--color-text-muted);
  line-height: 1.45;
}

.preset-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin-top: 0.2rem;
}

.preset-chip {
  border: var(--border-subtle);
  background: var(--color-bg-surface);
  color: var(--color-text);
  font-size: 0.78rem;
  font-weight: 700;
  font-family: inherit;
  padding: 0.35rem 0.65rem;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.preset-chip:hover {
  border-color: var(--color-primary-border);
  background: var(--color-primary-tint);
  color: var(--color-primary);
}

.preset-chip--active {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: #ffffff;
}

.preset-chip--active:hover {
  background: var(--color-primary);
  color: #ffffff;
}

.input-with-unit {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.2rem;
}

.input-with-unit--compact {
  margin-top: 0;
}

.ms-input {
  width: 5.5rem;
  padding: 0.45rem 0.65rem;
  border-radius: var(--radius-sm);
  border: var(--border-subtle);
  background: var(--color-bg-surface);
  color: var(--color-text);
  font-size: 0.86rem;
  font-weight: 700;
  font-family: inherit;
}

.ms-input:focus {
  outline: none;
  border-color: var(--color-primary);
}

.input-unit {
  font-size: 0.8rem;
  color: var(--color-text-muted);
}

.takeover-box {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  padding: 1rem 1.1rem;
  border-radius: var(--radius-md);
  border: var(--border-subtle);
  background: var(--color-bg);
}

.takeover-header-row,
.silent-capture-row {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  cursor: pointer;
}

.takeover-text {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.takeover-text strong {
  font-size: 0.88rem;
  color: var(--color-text);
}

.takeover-text span {
  font-size: 0.79rem;
  color: var(--color-text-muted);
  line-height: 1.45;
}

.takeover-details {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  padding-top: 0.75rem;
  border-top: var(--border-subtle);
}

.takeover-details .ms-field {
  padding: 0;
  border: none;
  background: transparent;
}

.webhook-tip {
  margin: 0;
  display: flex;
  align-items: flex-start;
  gap: 0.45rem;
  padding: 0.65rem 0.85rem;
  border-radius: var(--radius-sm);
  background: var(--color-bg-elevated);
  border: var(--border-subtle);
  font-size: 0.78rem;
  color: var(--color-text-muted);
  line-height: 1.45;
}

.webhook-tip__icon {
  flex: 0 0 auto;
  margin-top: 0.1rem;
  color: var(--color-success);
}
</style>
