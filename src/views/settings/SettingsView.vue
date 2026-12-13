<template>
  <div class="settings-view">
    <div class="page-header">
      <div>
        <h1 class="page-title font-editorial">{{ t('settings.title') }}</h1>
        <p class="page-subtitle">{{ t('settings.subtitle') }}</p>
      </div>
    </div>

    <div class="settings-grid">
      <!-- Business Profile -->
      <div class="settings-card">
        <div class="card-header">
          <div class="card-icon-box text-primary">
            <Store :size="20" />
          </div>
          <div>
            <h2 class="card-title">{{ t('settings.businessProfile') }}</h2>
            <p class="card-subtitle">{{ t('settings.businessProfileSub') }}</p>
          </div>
        </div>

        <div class="card-body">
          <div class="field-row">
            <span class="field-label">{{ t('settings.businessName') }}</span>
            <strong class="field-value">{{ auth.currentBusiness?.name || t('nav.myShop') }}</strong>
          </div>
          <div class="field-row">
            <span class="field-label">{{ t('settings.businessId') }}</span>
            <code class="field-value">#{{ auth.currentBusiness?.id || '1' }}</code>
          </div>
          <div class="field-row">
            <span class="field-label">{{ t('settings.accountStatus') }}</span>
            <span class="status-pill status-pill--active">ACTIVE</span>
          </div>
        </div>
      </div>

      <!-- Owner Account -->
      <div class="settings-card">
        <div class="card-header">
          <div class="card-icon-box text-gold">
            <User :size="20" />
          </div>
          <div>
            <h2 class="card-title">{{ t('settings.ownerAccount') }}</h2>
            <p class="card-subtitle">{{ t('settings.ownerAccountSub') }}</p>
          </div>
        </div>

        <div class="card-body">
          <div class="field-row">
            <span class="field-label">{{ t('settings.fullName') }}</span>
            <strong class="field-value">{{ auth.currentUser?.name || t('nav.owner') }}</strong>
          </div>
          <div class="field-row">
            <span class="field-label">{{ t('settings.emailAddress') }}</span>
            <span class="field-value">{{ auth.currentUser?.email || 'owner@example.com' }}</span>
          </div>
          <div class="field-row">
            <span class="field-label">{{ t('settings.systemRole') }}</span>
            <span class="role-badge">OWNER</span>
          </div>
        </div>
      </div>

      <!-- Order Automation & Live Cart Merging Card -->
      <div class="settings-card settings-card--full">
        <div class="card-header card-header--split">
          <div class="card-title-row">
            <div class="card-icon-box text-primary">
              <AutomationZapIcon :size="20" />
            </div>
            <div>
              <h2 class="card-title">{{ t('settings.orderAutomationTitle') }}</h2>
              <p class="card-subtitle">{{ t('settings.orderAutomationSub') }}</p>
            </div>
          </div>

          <button
            type="button"
            class="save-button"
            :disabled="automationLoading || automationSaving"
            @click="saveAutomationSettings"
          >
            <span>{{ automationSaving ? '…' : t('settings.orderAutomationSaveBtn') }}</span>
          </button>
        </div>

        <div class="card-body">
          <label class="automation-section-label">{{ t('settings.autoConfirmModeLabel') }}</label>
          <div class="automation-mode-grid">
            <label
              v-for="opt in autoConfirmOptions"
              :key="opt.value"
              class="automation-mode-card"
              :class="{ 'automation-mode-card--active': automationForm.auto_confirm_mode === opt.value }"
            >
              <input
                v-model="automationForm.auto_confirm_mode"
                type="radio"
                name="auto_confirm_mode"
                :value="opt.value"
                class="sr-only"
              />
              <span class="automation-mode-title">{{ t(opt.titleKey) }}</span>
              <span class="automation-mode-desc">{{ t(opt.descKey) }}</span>
            </label>
          </div>

          <div class="automation-checkbox-list">
            <label class="automation-checkbox-row">
              <input v-model="automationForm.merge_live_session_orders" type="checkbox" />
              <div>
                <div class="automation-checkbox-title">{{ t('settings.mergeLiveOrdersLabel') }}</div>
                <div class="automation-checkbox-desc">{{ t('settings.mergeLiveOrdersDesc') }}</div>
              </div>
            </label>

            <label
              v-if="automationForm.merge_live_session_orders"
              class="automation-checkbox-row"
            >
              <input v-model="automationForm.merge_confirmed_live_orders" type="checkbox" />
              <div>
                <div class="automation-checkbox-title">{{ t('settings.mergeConfirmedOrdersLabel') }}</div>
                <div class="automation-checkbox-desc">{{ t('settings.mergeConfirmedOrdersDesc') }}</div>
              </div>
            </label>
          </div>
        </div>
      </div>

      <!-- Interface Language Preference Card -->
      <div class="settings-card settings-card--full">
        <div class="card-header card-header--split">
          <div class="card-title-row">
            <div class="card-icon-box text-primary">
              <Globe :size="20" />
            </div>
            <div>
              <h2 class="card-title">{{ t('settings.languageCardTitle') }}</h2>
              <p class="card-subtitle">{{ t('settings.languageCardSub') }}</p>
            </div>
          </div>
          <LanguageSwitcher />
        </div>

        <div class="card-body">
          <div class="field-row">
            <span class="field-label">{{ t('settings.currentLanguage') }}</span>
            <strong class="field-value">{{ locale === 'en' ? t('settings.langEn') : t('settings.langKm') }}</strong>
          </div>
        </div>
      </div>

      <!-- Telegram Bot Order Alerts -->
      <TelegramSettingsCard />

      <!-- Smart Messenger Chat Auto-Reply Controls -->
      <MessengerAutoReplySettingsCard />

      <!-- Comment Detection Keywords Shortcut -->
      <div class="settings-card settings-card--full">
        <div class="card-header card-header--split">
          <div class="card-title-row">
            <div class="card-icon-box text-primary">
              <Hash :size="20" />
            </div>
            <div>
              <h2 class="card-title">{{ t('settings.commentKeywordsTitle') }}</h2>
              <p class="card-subtitle">{{ t('settings.commentKeywordsSub') }}</p>
            </div>
          </div>
          <RouterLink to="/keywords" class="save-button keywords-link-btn">
            {{ t('settings.manageKeywordsBtn') }}
          </RouterLink>
        </div>
      </div>

      <!-- Automated Order Messages -->
      <div class="settings-card settings-card--full">
        <div class="card-header card-header--split">
          <div class="card-title-row">
            <div class="card-icon-box text-green">
              <MessageSquareText :size="20" />
            </div>
            <div>
              <h2 class="card-title">{{ t('settings.autoMessagesTitle') }}</h2>
              <p class="card-subtitle">{{ t('settings.autoMessagesSub') }}</p>
            </div>
          </div>
          <span v-if="templatesLoading" class="status-pill">{{ t('common.loading') }}</span>
        </div>

        <div class="card-body card-body--flush">
          <div v-if="templatesError" class="error-banner">
            {{ templatesError }}
          </div>

          <div v-if="!templatesLoading" class="placeholder-strip">
            <span class="placeholder-label">{{ t('settings.variables') }}</span>
            <button
              v-for="placeholder in placeholders"
              :key="placeholder"
              type="button"
              class="placeholder-chip"
              :class="{ 'placeholder-chip--highlight': placeholder === '{comment}' }"
              :title="placeholderDescription(placeholder)"
              @click="copyPlaceholder(placeholder)"
            >
              {{ placeholder }}
            </button>
          </div>
          <p v-if="!templatesLoading" class="placeholder-guide">
            {{ t('settings.variablesGuide') }}
          </p>

          <div class="template-list">
            <template v-for="group in templateGroups" :key="group.id">
              <div v-if="group.items.length > 0" class="template-group-header">
                <h3 class="template-group-title">{{ t(group.titleKey) }}</h3>
                <p class="template-group-sub">{{ t(group.subKey) }}</p>
              </div>
              <div v-for="template in group.items" :key="template.key" class="template-editor">
                <div class="template-editor__top">
                  <div>
                    <h3 class="template-title">{{ templateDisplayLabel(template) }}</h3>
                    <span class="template-status" :class="{ 'template-status--custom': template.is_custom }">
                      {{ template.is_custom ? t('settings.custom') : t('settings.defaultLabel') }}
                    </span>
                  </div>
                  <div class="template-actions">
                    <button
                      type="button"
                      class="icon-button"
                      :disabled="resettingKey === template.key || !template.is_custom"
                      :title="`Reset ${templateDisplayLabel(template)}`"
                      @click="resetTemplate(template.key)"
                    >
                      <RotateCcw :size="16" />
                    </button>
                    <button
                      type="button"
                      class="save-button"
                      :disabled="savingKey === template.key || !hasChanges(template)"
                      @click="saveTemplate(template.key)"
                    >
                      <Save :size="16" />
                      <span>{{ savingKey === template.key ? t('common.saving') : t('common.save') }}</span>
                    </button>
                  </div>
                </div>

                <div class="insert-row">
                  <button
                    v-for="placeholder in placeholders"
                    :key="`${template.key}-${placeholder}`"
                    type="button"
                    class="insert-button"
                    :class="{ 'placeholder-chip--highlight': placeholder === '{comment}' }"
                    :title="placeholderDescription(placeholder)"
                    @click="insertPlaceholder(template.key, placeholder)"
                  >
                    {{ placeholder }}
                  </button>
                </div>

                <textarea
                  :ref="(el) => setTextareaRef(template.key, el)"
                  v-model="forms[template.key]"
                  class="template-textarea"
                  rows="8"
                  spellcheck="false"
                ></textarea>

                <div class="template-preview">
                  <span class="template-preview__label">{{ t('settings.livePreviewLabel') }}</span>
                  <pre class="template-preview__body">{{ previewTemplate(template.key) }}</pre>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>

      <!-- Platform & Architecture Information -->
      <div class="settings-card settings-card--full">
        <div class="card-header">
          <div class="card-icon-box text-primary">
            <Sparkles :size="20" />
          </div>
          <div>
            <h2 class="card-title">{{ t('settings.platformTitle') }}</h2>
            <p class="card-subtitle">{{ t('settings.platformSub') }}</p>
          </div>
        </div>

        <div class="card-body">
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">{{ t('settings.apiGateway') }}</span>
              <code class="info-val">{{ apiBaseUrl }}</code>
            </div>
            <div class="info-item">
              <span class="info-label">{{ t('settings.currentVersion') }}</span>
              <span class="info-val">v1.13.0 (Velvet Boutique Bilingual)</span>
            </div>
            <div class="info-item">
              <span class="info-label">{{ t('settings.commentProcessor') }}</span>
              <span class="info-val text-green">{{ t('settings.commentProcessorVal') }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">{{ t('settings.stockTimeout') }}</span>
              <span class="info-val">{{ t('settings.stockTimeoutVal') }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue';
import { Zap as AutomationZapIcon } from 'lucide-vue-next';
import { useAuthStore } from '../../stores/auth.store';
import SettingsService from '../../services/settings.service';
import { useToast } from '../../composables/useToast';
import { useI18n } from '../../composables/useI18n';
import LanguageSwitcher from '../../components/ui/LanguageSwitcher.vue';
import TelegramSettingsCard from '../../components/settings/TelegramSettingsCard.vue';
import MessengerAutoReplySettingsCard from '../../components/settings/MessengerAutoReplySettingsCard.vue';
import {
  Globe,
  Hash,
  MessageSquareText,
  RotateCcw,
  Save,
  Store,
  User,
  Sparkles,
} from 'lucide-vue-next';

const auth = useAuthStore();
const toast = useToast();
const { locale, t } = useI18n();
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api/v1';

const templates = ref([]);
const placeholders = ref([]);
const forms = reactive({});
const textareaRefs = ref({});
const templatesLoading = ref(false);
const templatesError = ref('');
const savingKey = ref('');
const resettingKey = ref('');

function setTextareaRef(key, el) {
  if (el) textareaRefs.value[key] = el;
}

function syncTemplates(nextTemplates) {
  templates.value = nextTemplates;
  nextTemplates.forEach((template) => {
    forms[template.key] = template.body;
  });
}

async function loadTemplates() {
  templatesLoading.value = true;
  templatesError.value = '';
  try {
    const data = await SettingsService.getMessageTemplates();
    placeholders.value = data.placeholders || [];
    syncTemplates(data.templates || []);
  } catch (err) {
    templatesError.value = err.message || 'Failed to load message templates.';
  } finally {
    templatesLoading.value = false;
  }
}

function replaceTemplate(nextTemplate) {
  templates.value = templates.value.map((template) => (
    template.key === nextTemplate.key ? nextTemplate : template
  ));
  forms[nextTemplate.key] = nextTemplate.body;
}

function hasChanges(template) {
  return (forms[template.key] || '') !== template.body;
}

async function saveTemplate(key) {
  savingKey.value = key;
  try {
    const data = await SettingsService.updateMessageTemplate(key, forms[key]);
    replaceTemplate(data.template);
    toast.success(t('settings.toastTemplateSaved'));
  } catch (err) {
    toast.error(err.message || t('settings.toastTemplateSaveErr'));
  } finally {
    savingKey.value = '';
  }
}

async function resetTemplate(key) {
  resettingKey.value = key;
  try {
    const data = await SettingsService.resetMessageTemplate(key);
    replaceTemplate(data.template);
    toast.success(t('settings.toastTemplateReset'));
  } catch (err) {
    toast.error(err.message || t('settings.toastTemplateResetErr'));
  } finally {
    resettingKey.value = '';
  }
}

async function insertPlaceholder(key, placeholder) {
  const textarea = textareaRefs.value[key];
  const current = forms[key] || '';
  if (!textarea) {
    forms[key] = `${current}${placeholder}`;
    return;
  }

  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  forms[key] = `${current.slice(0, start)}${placeholder}${current.slice(end)}`;

  await nextTick();
  textarea.focus();
  textarea.selectionStart = start + placeholder.length;
  textarea.selectionEnd = start + placeholder.length;
}

function templateDisplayLabel(template) {
  const i18nKey = `settings.tplLabel_${template.key}`;
  const translated = t(i18nKey);
  return translated === i18nKey ? template.label : translated;
}

const templateGroups = computed(() => [
  {
    id: 'live',
    titleKey: 'settings.tplGroupLiveTitle',
    subKey: 'settings.tplGroupLiveSub',
    items: templates.value.filter((tpl) => tpl.key.startsWith('order_created_')),
  },
  {
    id: 'chat',
    titleKey: 'settings.tplGroupChatTitle',
    subKey: 'settings.tplGroupChatSub',
    items: templates.value.filter((tpl) => !tpl.key.startsWith('order_created_')),
  },
]);

function placeholderDescription(placeholder) {
  const key = placeholder.replace(/[{}]/g, '');
  const map = {
    business_name: t('settings.varBusinessName'),
    customer_name: t('settings.varCustomerName'),
    order_id: t('settings.varOrderId'),
    product_code: t('settings.varProductCode'),
    product_name: t('settings.varProductName'),
    quantity: t('settings.varQuantity'),
    unit_price: t('settings.varUnitPrice'),
    item_total: t('settings.varItemTotal'),
    price: t('settings.varPrice'),
    items_detail: t('settings.varItemsDetail'),
    items: t('settings.varItems'),
    total: t('settings.varTotal'),
    comment: t('settings.varComment'),
    phone: t('settings.varPhone'),
    address: t('settings.varAddress'),
    reservation_minutes: t('settings.varReservationMinutes'),
  };
  return map[key] || placeholder;
}

function previewTemplate(key) {
  const body = forms[key] || '';
  const sampleValues = {
    business_name: auth.currentBusiness?.name || 'Khaima Store',
    customer_name: 'Sokha',
    order_id: '108',
    product_code: 'A01',
    product_name: 'Silk Floral Dress',
    quantity: '2',
    unit_price: '$15.00',
    item_total: '$30.00',
    price: '$30.00',
    items_detail: '🛍️ កូដ : A01 (ចំនួន 2)\n💵 តម្លៃរាយ : $15.00',
    items: '• Silk Floral Dress (A01) — $15.00 × 2 = $30.00',
    total: '$30.00',
    comment: 'យក A01 x2 ផ្ញើមកបង',
    comment_text: 'យក A01 x2 ផ្ញើមកបង',
    phone: '012345678',
    address: 'BKK1, Phnom Penh',
    reservation_minutes: '10',
  };

  return body.replace(/\{([a-z_]+)(?:\s*([+-])\s*(\d+(?:\.\d{1,2})?))?\}/g, (_m, token, op, operand) => {
    const val = sampleValues[token];
    if (val === undefined) return '';
    if (op && operand !== undefined) {
      const base = parseFloat(String(val).replace(/[^0-9.-]/g, ''));
      const delta = parseFloat(operand);
      if (Number.isFinite(base) && Number.isFinite(delta)) {
        const computed = op === '+' ? base + delta : base - delta;
        return `$${Math.max(0, computed).toFixed(2)}`;
      }
    }
    return String(val);
  }).replace(/\n{4,}/g, '\n\n\n').trim();
}

async function copyPlaceholder(placeholder) {
  try {
    await navigator.clipboard.writeText(placeholder);
    toast.info(t('settings.toastPlaceholderCopied', { placeholder }));
  } catch {
    toast.info(placeholder);
  }
}

const automationLoading = ref(false);
const automationSaving = ref(false);
const automationForm = reactive({
  auto_confirm_mode: 'OFF',
  merge_live_session_orders: true,
  merge_confirmed_live_orders: true,
});

const autoConfirmOptions = [
  {
    value: 'OFF',
    titleKey: 'settings.autoConfirmModeOff',
    descKey: 'settings.autoConfirmModeOffDesc',
  },
  {
    value: 'IMMEDIATE',
    titleKey: 'settings.autoConfirmModeImmediate',
    descKey: 'settings.autoConfirmModeImmediateDesc',
  },
  {
    value: 'WHEN_DETAILS_READY',
    titleKey: 'settings.autoConfirmModeReady',
    descKey: 'settings.autoConfirmModeReadyDesc',
  },
];

async function loadAutomationSettings() {
  automationLoading.value = true;
  try {
    const data = await SettingsService.getOrderAutomationSettings();
    const s = data?.settings || data;
    if (s) {
      automationForm.auto_confirm_mode = s.auto_confirm_mode || 'OFF';
      automationForm.merge_live_session_orders = s.merge_live_session_orders !== false;
      automationForm.merge_confirmed_live_orders = s.merge_confirmed_live_orders !== false;
    }
  } catch {
    // Keep safe defaults
  } finally {
    automationLoading.value = false;
  }
}

async function saveAutomationSettings() {
  automationSaving.value = true;
  try {
    const data = await SettingsService.updateOrderAutomationSettings({ ...automationForm });
    const s = data?.settings || data;
    if (s) {
      automationForm.auto_confirm_mode = s.auto_confirm_mode || automationForm.auto_confirm_mode;
      automationForm.merge_live_session_orders = Boolean(s.merge_live_session_orders);
      automationForm.merge_confirmed_live_orders = Boolean(s.merge_confirmed_live_orders);
    }
    toast.success(t('settings.orderAutomationSaved'));
  } catch (err) {
    toast.error(err.message || t('settings.orderAutomationSaveErr'));
  } finally {
    automationSaving.value = false;
  }
}

onMounted(() => {
  loadTemplates();
  loadAutomationSettings();
});
</script>

<style scoped>
.settings-view {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.page-header { margin-bottom: 0.5rem; }

.page-title {
  font-size: 1.8rem;
  font-weight: 700;
  color: var(--color-text);
  margin: 0 0 0.35rem;
}

.page-subtitle {
  font-size: 0.9rem;
  color: var(--color-text-muted);
  margin: 0;
}

.settings-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
  gap: 1.5rem;
}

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
  align-items: center;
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
  background: var(--color-primary-tint);
  flex: 0 0 auto;
}

.card-title { font-size: 1.05rem; font-weight: 700; color: var(--color-text); margin: 0 0 0.15rem; }
.card-subtitle { font-size: 0.8rem; color: var(--color-text-muted); margin: 0; }

.card-body {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  background: var(--color-bg-surface);
}

.card-body--flush { padding: 0; }

.field-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.65rem 0;
  border-bottom: var(--border-subtle);
  font-size: 0.875rem;
  gap: 1rem;
}

.field-label { color: var(--color-text-muted); }
.field-value { color: var(--color-text); overflow-wrap: anywhere; text-align: right; }

.status-pill {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 0.2rem 0.6rem;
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

.role-badge {
  font-size: 0.75rem;
  font-weight: 800;
  padding: 0.25rem 0.6rem;
  border-radius: var(--radius-sm);
  background: var(--color-primary-tint);
  color: var(--color-primary);
  border: 1px solid var(--color-primary-border);
}

.placeholder-strip {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 1rem 1.5rem;
  border-bottom: var(--border-subtle);
  background: var(--color-bg-surface);
}

.placeholder-label {
  font-size: 0.75rem;
  font-weight: 800;
  color: var(--color-text-muted);
  text-transform: uppercase;
  margin-right: 0.25rem;
}

.placeholder-chip,
.insert-button {
  border: 1px solid var(--color-primary-border);
  color: var(--color-primary);
  background: var(--color-primary-tint);
  font-size: 0.78rem;
  font-weight: 700;
  font-family: inherit;
  border-radius: var(--radius-sm);
  padding: 0.35rem 0.55rem;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.placeholder-chip:hover,
.insert-button:hover {
  background: #ffe4e6;
}

.placeholder-chip--highlight {
  background: var(--color-success-tint);
  border-color: var(--color-success-border);
  color: var(--color-success);
}

.placeholder-chip--highlight:hover {
  background: #d1fae5;
}

.placeholder-guide {
  margin: 0;
  padding: 0.65rem 1.5rem;
  font-size: 0.8rem;
  color: var(--color-text-muted);
  background: var(--color-bg);
  border-bottom: var(--border-subtle);
  line-height: 1.5;
}

.template-preview {
  margin-top: 0.75rem;
  padding: 0.85rem 1rem;
  border-radius: var(--radius-md);
  border: var(--border-subtle);
  background: var(--color-bg-elevated);
}

.template-preview__label {
  display: block;
  font-size: 0.72rem;
  font-weight: 800;
  text-transform: uppercase;
  color: var(--color-text-muted);
  margin-bottom: 0.4rem;
}

.template-preview__body {
  margin: 0;
  white-space: pre-wrap;
  font-family: inherit;
  font-size: 0.86rem;
  line-height: 1.5;
  color: var(--color-text);
}

.template-list { display: flex; flex-direction: column; }
.template-group-header {
  padding: 0.9rem 1.5rem;
  background: var(--color-bg-elevated);
  border-top: var(--border-subtle);
  border-bottom: var(--border-subtle);
}
.template-group-title {
  margin: 0 0 0.2rem;
  font-size: 0.88rem;
  font-weight: 800;
  color: var(--color-text);
  letter-spacing: 0.01em;
}
.template-group-sub {
  margin: 0;
  font-size: 0.78rem;
  color: var(--color-text-muted);
}
.template-editor { padding: 1.25rem 1.5rem 1.5rem; border-bottom: var(--border-subtle); }
.template-editor:last-child { border-bottom: 0; }

.template-editor__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.85rem;
}

.template-title { margin: 0 0 0.35rem; color: var(--color-text); font-size: 0.98rem; font-weight: 800; }

.template-status {
  display: inline-flex;
  align-items: center;
  font-size: 0.72rem;
  font-weight: 800;
  color: var(--color-text-muted);
  background: var(--color-bg-elevated);
  border: var(--border-subtle);
  border-radius: var(--radius-full);
  padding: 0.18rem 0.55rem;
}

.template-status--custom {
  color: var(--color-success);
  background: var(--color-success-tint);
  border-color: var(--color-success-border);
}

.template-actions { display: flex; align-items: center; gap: 0.5rem; }

.icon-button,
.save-button {
  height: 2.25rem;
  border-radius: var(--radius-md);
  border: var(--border-subtle);
  background: var(--color-bg-surface);
  color: var(--color-text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: inherit;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.icon-button { width: 2.25rem; }

.save-button {
  gap: 0.45rem;
  padding: 0 0.85rem;
  background: var(--color-primary);
  color: #ffffff;
  border-color: var(--color-primary);
  font-weight: 700;
}

.icon-button:disabled, .save-button:disabled { opacity: 0.45; cursor: not-allowed; }
.icon-button:not(:disabled):hover { background: var(--color-bg-elevated); }
.save-button:not(:disabled):hover { background: var(--color-primary-hover); border-color: var(--color-primary-hover); }
.keywords-link-btn { text-decoration: none; }

.insert-row { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 0.75rem; }

.template-textarea {
  width: 100%;
  min-height: 11rem;
  resize: vertical;
  border: var(--border-muted);
  border-radius: var(--radius-md);
  padding: 0.9rem;
  color: var(--color-text);
  background: var(--color-bg-surface);
  font: inherit;
  font-size: 0.9rem;
  line-height: 1.55;
  outline: none;
}

.template-textarea:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(225, 29, 72, 0.12);
}

.error-banner {
  margin: 1rem 1.5rem 0;
  padding: 0.8rem 1rem;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-danger-border);
  color: var(--color-danger);
  background: var(--color-danger-tint);
  font-size: 0.875rem;
  font-weight: 600;
}

.info-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1.25rem; }
.info-item { display: flex; flex-direction: column; gap: 0.25rem; }
.info-label { font-size: 0.75rem; text-transform: uppercase; color: var(--color-text-muted); font-weight: 700; }
.info-val { font-size: 0.875rem; color: var(--color-text); }

.text-green { color: var(--color-success); }
.text-primary { color: var(--color-primary); }
.text-gold { color: var(--color-gold); }

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
}

.automation-section-label {
  display: block;
  font-size: 0.8rem;
  font-weight: 800;
  color: var(--color-text);
  margin-bottom: 0.65rem;
}

.automation-mode-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.automation-mode-card {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.85rem 0.95rem;
  border-radius: var(--radius-md);
  border: var(--border-muted);
  background: var(--color-bg);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.automation-mode-card--active {
  border-color: var(--color-primary);
  background: var(--color-primary-tint);
  box-shadow: 0 0 0 2px rgba(225, 29, 72, 0.12);
}

.automation-mode-title {
  font-size: 0.85rem;
  font-weight: 800;
  color: var(--color-text);
}

.automation-mode-desc {
  font-size: 0.76rem;
  line-height: 1.45;
  color: var(--color-text-muted);
}

.automation-checkbox-list {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.automation-checkbox-row {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  padding: 0.75rem 0.9rem;
  border-radius: var(--radius-md);
  border: var(--border-subtle);
  background: var(--color-bg);
  cursor: pointer;
}

.automation-checkbox-row input {
  margin-top: 0.2rem;
  accent-color: var(--color-primary);
}

.automation-checkbox-title {
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--color-text);
}

.automation-checkbox-desc {
  font-size: 0.75rem;
  color: var(--color-text-muted);
  margin-top: 0.15rem;
}

@media (max-width: 768px) {
  .automation-mode-grid { grid-template-columns: 1fr; }
  .settings-grid { grid-template-columns: 1fr; }
  .card-header--split, .template-editor__top, .field-row { align-items: flex-start; flex-direction: column; }
  .field-value { text-align: left; }
  .template-actions { width: 100%; }
  .save-button { flex: 1; }
}
</style>
