<template>
  <div class="keywords-page">
    <!-- Page Header -->
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ t('keywords.title') }}</h1>
        <p class="page-subtitle">{{ t('keywords.subtitle') }}</p>
      </div>
      <div class="header-actions">
        <button
          id="btn-apply-presets"
          type="button"
          class="btn btn-outline"
          :disabled="applyingPresets"
          @click="handleApplyPresets"
        >
          <Sparkles :size="15" />
          <span>{{ applyingPresets ? t('keywords.applyingPresets') : t('keywords.applyPresetsBtn') }}</span>
        </button>
        <button id="btn-add-keyword" type="button" class="btn btn-primary" @click="openCreateModal">
          <Plus :size="16" />
          <span>{{ t('keywords.addKeyword') }}</span>
        </button>
      </div>
    </div>

    <!-- Live Comment Parser Tester Card -->
    <div class="tester-card">
      <div class="tester-header">
        <div class="tester-title-row">
          <FlaskConical :size="18" class="text-primary" />
          <div>
            <h2 class="tester-title">{{ t('keywords.testerTitle') }}</h2>
            <p class="tester-sub">{{ t('keywords.testerSub') }}</p>
          </div>
        </div>
      </div>

      <form class="tester-form" @submit.prevent="runTestParse">
        <input
          id="input-test-comment"
          v-model="testInput"
          type="text"
          class="field-input tester-input"
          :placeholder="t('keywords.testerPlaceholder')"
        />
        <button id="btn-run-test" type="submit" class="btn btn-primary" :disabled="testingParse || !testInput.trim()">
          <Play :size="14" />
          <span>{{ testingParse ? t('keywords.testing') : t('keywords.testBtn') }}</span>
        </button>
      </form>

      <div v-if="testResult" class="tester-result">
        <div class="result-badges">
          <span class="intent-badge" :class="`intent-badge--${(testResult.intent || 'UNKNOWN').toLowerCase()}`">
            {{ testResult.intent }}
          </span>
          <span class="meta-pill">
            {{ t('keywords.matchTypeLabel') }}:
            <strong>{{ formatMatchType(testResult.match_type) }}</strong>
          </span>
          <span v-if="testResult.matched_keyword" class="meta-pill meta-pill--accent">
            {{ t('keywords.matchedKeywordLabel') }}:
            <strong>{{ testResult.matched_keyword }}</strong>
          </span>
          <span v-if="testResult.product_code" class="meta-pill meta-pill--product">
            {{ t('keywords.resolvedProductLabel') }}:
            <strong>{{ testResult.product_code }}</strong>
            <template v-if="testResult.resolved_product?.name"> — {{ testResult.resolved_product.name }}</template>
          </span>
          <span v-if="testResult.quantity" class="meta-pill">
            {{ t('keywords.quantityLabel') }}: <strong>{{ testResult.quantity }}</strong>
          </span>
        </div>
        <p class="result-hint">
          {{
            testResult.intent === 'UNKNOWN'
              ? t('keywords.resultUnknownHint')
              : testResult.intent === 'BUY'
                ? t('keywords.resultBuyHint')
                : testResult.intent === 'QUESTION'
                  ? t('keywords.resultQuestionHint')
                  : t('keywords.resultIgnoreHint')
          }}
        </p>
      </div>
    </div>

    <!-- Filter Tabs & Search -->
    <div class="toolbar">
      <div class="tabs">
        <button
          v-for="tab in typeTabs"
          :key="tab.value"
          type="button"
          class="tab-btn"
          :class="{ 'tab-btn--active': activeTab === tab.value }"
          @click="setTab(tab.value)"
        >
          <span>{{ t(tab.labelKey) }}</span>
          <span class="tab-count">{{ keywordStore.countsByType[tab.value] ?? 0 }}</span>
        </button>
      </div>

      <div class="search-wrap">
        <Search :size="15" class="search-icon" />
        <input
          v-model="searchQuery"
          type="text"
          class="search-input"
          :placeholder="t('keywords.searchPlaceholder')"
        />
      </div>
    </div>

    <div class="type-guide">
      <Info :size="15" class="guide-icon" />
      <span>{{ activeTypeGuide }}</span>
    </div>

    <!-- Loading / Error / Empty / Table -->
    <div v-if="keywordStore.loading" class="state-box">
      <div class="spinner-lg"></div>
      <p>{{ t('keywords.loading') }}</p>
    </div>

    <div v-else-if="keywordStore.error" class="state-box state-box--error">
      <p>{{ keywordStore.error }}</p>
      <button type="button" class="btn btn-outline" @click="loadData">{{ t('common.retry') }}</button>
    </div>

    <div v-else-if="filteredKeywords.length === 0" class="state-box">
      <Hash :size="34" class="text-muted" />
      <h2 class="empty-title">{{ t('keywords.emptyTitle') }}</h2>
      <p class="empty-sub">{{ t('keywords.emptySub') }}</p>
      <div class="empty-actions">
        <button type="button" class="btn btn-outline" @click="handleApplyPresets">
          <Sparkles :size="15" />
          <span>{{ t('keywords.applyPresetsBtn') }}</span>
        </button>
        <button type="button" class="btn btn-primary" @click="openCreateModal">
          <Plus :size="15" />
          <span>{{ t('keywords.addKeyword') }}</span>
        </button>
      </div>
    </div>

    <div v-else class="table-wrap">
      <table class="keyword-table">
        <thead>
          <tr>
            <th>{{ t('keywords.colKeyword') }}</th>
            <th>{{ t('keywords.colType') }}</th>
            <th>{{ t('keywords.colProduct') }}</th>
            <th>{{ t('keywords.colDefaultQty') }}</th>
            <th>{{ t('keywords.colStatus') }}</th>
            <th>{{ t('keywords.colActions') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="kw in filteredKeywords" :key="kw.id" class="keyword-row">
            <td>
              <span class="keyword-chip">{{ kw.keyword }}</span>
            </td>
            <td>
              <span class="type-badge" :class="`type-badge--${kw.keyword_type.toLowerCase()}`">
                {{ formatTypeLabel(kw.keyword_type) }}
              </span>
            </td>
            <td>
              <div v-if="kw.keyword_type === 'PRODUCT_ALIAS' && kw.product_code" class="linked-product">
                <span class="code-badge">{{ kw.product_code }}</span>
                <span v-if="kw.product_name" class="product-name">{{ kw.product_name }}</span>
              </div>
              <span v-else class="text-muted">—</span>
            </td>
            <td class="qty-cell">
              <span v-if="kw.keyword_type === 'PRODUCT_ALIAS'" class="qty-pill">×{{ kw.default_qty }}</span>
              <span v-else class="text-muted">—</span>
            </td>
            <td>
              <button
                type="button"
                class="status-toggle"
                :class="kw.is_active ? 'status-toggle--active' : 'status-toggle--inactive'"
                :disabled="togglingId === kw.id"
                @click="handleToggleActive(kw)"
              >
                <span class="status-dot"></span>
                <span>{{ kw.is_active ? t('keywords.statusActive') : t('keywords.statusDisabled') }}</span>
              </button>
            </td>
            <td class="actions-cell">
              <button type="button" class="action-btn" @click="openEditModal(kw)">
                <Edit2 :size="13" />
                <span>{{ t('common.edit') }}</span>
              </button>
              <button type="button" class="action-btn action-btn--danger" @click="confirmDelete(kw)">
                <Trash2 :size="13" />
                <span>{{ t('common.delete') }}</span>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Create / Edit Keyword Modal -->
    <div v-if="modal.open" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <div class="modal-header">
          <h2 class="modal-title">
            {{ modal.mode === 'create' ? t('keywords.createModalTitle') : t('keywords.editModalTitle') }}
          </h2>
          <button type="button" class="modal-close" @click="closeModal">✕</button>
        </div>

        <form class="modal-form" @submit.prevent="handleSubmit">
          <div v-if="modal.error" class="form-error-banner">{{ modal.error }}</div>

          <div class="field-group">
            <label for="kw-type" class="field-label">{{ t('keywords.fieldType') }} <span class="required">*</span></label>
            <select id="kw-type" v-model="form.keyword_type" class="field-input">
              <option value="PRODUCT_ALIAS">{{ t('keywords.typeProductAlias') }}</option>
              <option value="BUY_TRIGGER">{{ t('keywords.typeBuyTrigger') }}</option>
              <option value="QUESTION">{{ t('keywords.typeQuestion') }}</option>
              <option value="IGNORE">{{ t('keywords.typeIgnore') }}</option>
            </select>
            <span class="field-hint">{{ typeHint(form.keyword_type) }}</span>
          </div>

          <div class="field-group">
            <label for="kw-text" class="field-label">{{ t('keywords.fieldKeyword') }} <span class="required">*</span></label>
            <input
              id="kw-text"
              v-model="form.keyword"
              type="text"
              class="field-input"
              maxlength="100"
              :placeholder="keywordPlaceholder(form.keyword_type)"
            />
          </div>

          <div v-if="form.keyword_type === 'PRODUCT_ALIAS'" class="form-row">
            <div class="field-group">
              <label for="kw-product" class="field-label">{{ t('keywords.fieldLinkedProduct') }} <span class="required">*</span></label>
              <select id="kw-product" v-model="form.product_id" class="field-input">
                <option value="">{{ t('keywords.selectProductPlaceholder') }}</option>
                <option v-for="p in productStore.activeProducts" :key="p.id" :value="p.id">
                  {{ p.code }}{{ p.name ? ` — ${p.name}` : '' }}
                </option>
              </select>
            </div>

            <div class="field-group field-group--qty">
              <label for="kw-qty" class="field-label">{{ t('keywords.fieldDefaultQty') }}</label>
              <input
                id="kw-qty"
                v-model.number="form.default_qty"
                type="number"
                min="1"
                max="999"
                class="field-input"
              />
            </div>
          </div>

          <label class="checkbox-row">
            <input v-model="form.is_active" type="checkbox" />
            <span>{{ t('keywords.fieldIsActive') }}</span>
          </label>

          <div class="modal-actions">
            <button type="button" class="btn btn-outline" @click="closeModal">{{ t('common.cancel') }}</button>
            <button id="btn-save-keyword" type="submit" class="btn btn-primary" :disabled="modal.saving">
              <span v-if="modal.saving" class="spinner-sm"></span>
              <span>{{ modal.saving ? t('common.saving') : (modal.mode === 'create' ? t('keywords.createBtn') : t('common.saveChanges')) }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Delete Confirm Modal -->
    <div v-if="deleteModal.open" class="modal-overlay" @click.self="deleteModal.open = false">
      <div class="modal modal--sm">
        <h2 class="modal-title">{{ t('keywords.deleteTitle') }}</h2>
        <p class="confirm-text">
          <strong>"{{ deleteModal.keyword?.keyword }}"</strong> — {{ t('keywords.deleteConfirmText') }}
        </p>
        <div class="modal-actions">
          <button type="button" class="btn btn-outline" @click="deleteModal.open = false">{{ t('common.cancel') }}</button>
          <button type="button" class="btn btn-danger" :disabled="deleteModal.deleting" @click="handleDelete">
            {{ deleteModal.deleting ? t('keywords.deleting') : t('common.delete') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useKeywordStore } from '../../stores/keyword.store';
import { useProductStore } from '../../stores/product.store';
import { useToast } from '../../composables/useToast';
import { useI18n } from '../../composables/useI18n';
import {
  Plus,
  Search,
  Sparkles,
  FlaskConical,
  Play,
  Hash,
  Info,
  Edit2,
  Trash2,
} from 'lucide-vue-next';

const keywordStore = useKeywordStore();
const productStore = useProductStore();
const toast = useToast();
const { t } = useI18n();

const typeTabs = [
  { value: 'ALL', labelKey: 'keywords.tabAll' },
  { value: 'PRODUCT_ALIAS', labelKey: 'keywords.typeProductAlias' },
  { value: 'BUY_TRIGGER', labelKey: 'keywords.typeBuyTrigger' },
  { value: 'QUESTION', labelKey: 'keywords.typeQuestion' },
  { value: 'IGNORE', labelKey: 'keywords.typeIgnore' },
];

const activeTab = ref('ALL');
const searchQuery = ref('');
const togglingId = ref(null);
const applyingPresets = ref(false);

const testInput = ref('');
const testingParse = ref(false);
const testResult = ref(null);

const activeTypeGuide = computed(() => {
  if (activeTab.value === 'PRODUCT_ALIAS') return t('keywords.guideProductAlias');
  if (activeTab.value === 'BUY_TRIGGER') return t('keywords.guideBuyTrigger');
  if (activeTab.value === 'QUESTION') return t('keywords.guideQuestion');
  if (activeTab.value === 'IGNORE') return t('keywords.guideIgnore');
  return t('keywords.guideAll');
});

const filteredKeywords = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return keywordStore.keywords.filter((kw) => {
    if (activeTab.value !== 'ALL' && kw.keyword_type !== activeTab.value) return false;
    if (!q) return true;
    return (
      (kw.keyword || '').toLowerCase().includes(q)
      || (kw.product_code || '').toLowerCase().includes(q)
      || (kw.product_name || '').toLowerCase().includes(q)
    );
  });
});

async function loadData() {
  await Promise.all([
    keywordStore.fetchKeywords(),
    productStore.fetchProducts({ status: 'ACTIVE' }),
  ]);
}

onMounted(loadData);

function setTab(val) {
  activeTab.value = val;
}

function formatTypeLabel(type) {
  if (type === 'PRODUCT_ALIAS') return t('keywords.typeProductAlias');
  if (type === 'BUY_TRIGGER') return t('keywords.typeBuyTrigger');
  if (type === 'QUESTION') return t('keywords.typeQuestion');
  if (type === 'IGNORE') return t('keywords.typeIgnore');
  return type;
}

function formatMatchType(matchType) {
  if (matchType === 'CUSTOM_ALIAS') return t('keywords.matchCustomAlias');
  if (matchType === 'CUSTOM_BUY_TRIGGER') return t('keywords.matchCustomBuyTrigger');
  if (matchType === 'CUSTOM_QUESTION') return t('keywords.matchCustomQuestion');
  if (matchType === 'CUSTOM_IGNORE') return t('keywords.matchCustomIgnore');
  if (matchType === 'STANDARD_RULE') return t('keywords.matchStandardRule');
  return t('keywords.matchNone');
}

function typeHint(type) {
  if (type === 'PRODUCT_ALIAS') return t('keywords.guideProductAlias');
  if (type === 'BUY_TRIGGER') return t('keywords.guideBuyTrigger');
  if (type === 'QUESTION') return t('keywords.guideQuestion');
  return t('keywords.guideIgnore');
}

function keywordPlaceholder(type) {
  if (type === 'PRODUCT_ALIAS') return t('keywords.placeholderProductAlias');
  if (type === 'BUY_TRIGGER') return t('keywords.placeholderBuyTrigger');
  if (type === 'QUESTION') return t('keywords.placeholderQuestion');
  return t('keywords.placeholderIgnore');
}

async function runTestParse() {
  if (!testInput.value.trim()) return;
  testingParse.value = true;
  try {
    testResult.value = await keywordStore.testParse(testInput.value);
  } catch (err) {
    toast.error(err.message || t('keywords.testFailed'));
  } finally {
    testingParse.value = false;
  }
}

async function handleApplyPresets() {
  applyingPresets.value = true;
  try {
    const res = await keywordStore.applyStarterPresets();
    toast.success(
      t('keywords.presetsAppliedMsg', {
        created: res.createdCount ?? 0,
        skipped: res.skippedCount ?? 0,
      })
    );
  } catch (err) {
    toast.error(err.message || t('keywords.presetsFailed'));
  } finally {
    applyingPresets.value = false;
  }
}

async function handleToggleActive(kw) {
  togglingId.value = kw.id;
  try {
    await keywordStore.toggleActive(kw);
  } catch (err) {
    toast.error(err.message || t('keywords.saveFailed'));
  } finally {
    togglingId.value = null;
  }
}

const modal = reactive({
  open: false,
  mode: 'create',
  editingId: null,
  saving: false,
  error: '',
});

const form = reactive({
  keyword_type: 'PRODUCT_ALIAS',
  keyword: '',
  product_id: '',
  default_qty: 1,
  is_active: true,
});

function openCreateModal() {
  modal.mode = 'create';
  modal.editingId = null;
  modal.error = '';
  form.keyword_type = activeTab.value === 'ALL' ? 'PRODUCT_ALIAS' : activeTab.value;
  form.keyword = '';
  form.product_id = '';
  form.default_qty = 1;
  form.is_active = true;
  modal.open = true;
}

function openEditModal(kw) {
  modal.mode = 'edit';
  modal.editingId = kw.id;
  modal.error = '';
  form.keyword_type = kw.keyword_type;
  form.keyword = kw.keyword;
  form.product_id = kw.product_id || '';
  form.default_qty = kw.default_qty || 1;
  form.is_active = Boolean(kw.is_active);
  modal.open = true;
}

function closeModal() {
  modal.open = false;
}

async function handleSubmit() {
  modal.error = '';
  const trimmedKeyword = form.keyword.trim();
  if (!trimmedKeyword) {
    modal.error = t('keywords.errKeywordRequired');
    return;
  }
  if (form.keyword_type === 'PRODUCT_ALIAS' && !form.product_id) {
    modal.error = t('keywords.errProductRequired');
    return;
  }

  modal.saving = true;
  try {
    const payload = {
      keyword_type: form.keyword_type,
      keyword: trimmedKeyword,
      product_id: form.keyword_type === 'PRODUCT_ALIAS' ? Number(form.product_id) : null,
      default_qty: form.keyword_type === 'PRODUCT_ALIAS' ? Math.max(1, Number(form.default_qty) || 1) : 1,
      is_active: Boolean(form.is_active),
    };

    if (modal.mode === 'create') {
      await keywordStore.createKeyword(payload);
      toast.success(t('keywords.toastCreated'));
    } else {
      await keywordStore.updateKeyword(modal.editingId, payload);
      toast.success(t('keywords.toastUpdated'));
    }
    closeModal();
  } catch (err) {
    modal.error = err.message || t('keywords.saveFailed');
  } finally {
    modal.saving = false;
  }
}

const deleteModal = reactive({
  open: false,
  keyword: null,
  deleting: false,
});

function confirmDelete(kw) {
  deleteModal.keyword = kw;
  deleteModal.open = true;
}

async function handleDelete() {
  if (!deleteModal.keyword) return;
  deleteModal.deleting = true;
  try {
    await keywordStore.deleteKeyword(deleteModal.keyword.id);
    toast.success(t('keywords.toastDeleted'));
    deleteModal.open = false;
  } catch (err) {
    toast.error(err.message || t('keywords.deleteFailed'));
  } finally {
    deleteModal.deleting = false;
  }
}
</script>

<style scoped>
.keywords-page { display: flex; flex-direction: column; gap: 1.25rem; }

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  flex-wrap: wrap;
}
.page-title { font-size: 1.5rem; font-weight: 700; color: var(--color-text); margin: 0 0 0.25rem; letter-spacing: -0.02em; }
.page-subtitle { color: var(--color-text-muted); font-size: 0.9rem; margin: 0; }
.header-actions { display: flex; gap: 0.65rem; flex-wrap: wrap; }

.btn {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.6rem 1.1rem;
  border-radius: var(--radius-md);
  font-size: 0.88rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  border: none;
  transition: all var(--transition-fast);
}
.btn-primary { background: var(--color-primary); color: #fff; }
.btn-primary:hover:not(:disabled) { background: var(--color-primary-hover); transform: translateY(-1px); box-shadow: 0 4px 12px var(--color-primary-tint); }
.btn-outline { background: var(--color-bg-surface); border: var(--border-subtle); color: var(--color-text); }
.btn-outline:hover:not(:disabled) { background: var(--color-bg-elevated); }
.btn-danger { background: var(--color-danger); color: #fff; }
.btn-danger:hover:not(:disabled) { filter: brightness(0.95); }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }

.tester-card {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-lg);
  padding: 1.15rem 1.25rem;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}
.tester-title-row { display: flex; align-items: flex-start; gap: 0.65rem; }
.tester-title { font-size: 1rem; font-weight: 700; margin: 0; color: var(--color-text); }
.tester-sub { font-size: 0.82rem; color: var(--color-text-muted); margin: 0.15rem 0 0; }
.text-primary { color: var(--color-primary); flex-shrink: 0; margin-top: 2px; }

.tester-form { display: flex; gap: 0.65rem; flex-wrap: wrap; }
.tester-input { flex: 1; min-width: 240px; }

.tester-result {
  background: var(--color-bg-elevated);
  border: var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 0.85rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.result-badges { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; }
.result-hint { margin: 0; font-size: 0.82rem; color: var(--color-text-muted); }

.intent-badge {
  display: inline-block;
  padding: 0.25rem 0.65rem;
  border-radius: 9999px;
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.03em;
}
.intent-badge--buy { background: var(--color-success-tint); color: var(--color-success); border: 1px solid var(--color-success-border); }
.intent-badge--question { background: var(--color-warning-tint); color: var(--color-warning); border: 1px solid var(--color-warning-border); }
.intent-badge--general { background: var(--color-bg-surface); color: var(--color-text-muted); border: var(--border-subtle); }
.intent-badge--unknown { background: var(--color-danger-tint); color: var(--color-danger); border: 1px solid var(--color-danger-border); }

.meta-pill {
  font-size: 0.8rem;
  color: var(--color-text-muted);
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  padding: 0.22rem 0.6rem;
  border-radius: var(--radius-sm);
}
.meta-pill--accent { border-color: var(--color-primary-border); color: var(--color-primary); background: var(--color-primary-tint); }
.meta-pill--product { border-color: var(--color-success-border); color: var(--color-success); background: var(--color-success-tint); }

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}
.tabs { display: flex; gap: 0.35rem; flex-wrap: wrap; background: var(--color-bg-elevated); padding: 0.3rem; border-radius: var(--radius-md); border: var(--border-subtle); }
.tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.42rem 0.8rem;
  border-radius: var(--radius-sm);
  border: none;
  background: transparent;
  color: var(--color-text-muted);
  font-size: 0.82rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: all var(--transition-fast);
}
.tab-btn--active { background: var(--color-bg-surface); color: var(--color-primary); box-shadow: var(--shadow-sm); }
.tab-count { font-size: 0.72rem; background: var(--color-bg-elevated); padding: 0.08rem 0.4rem; border-radius: 9999px; color: var(--color-text-faint); }
.tab-btn--active .tab-count { background: var(--color-primary-tint); color: var(--color-primary); }

.search-wrap { position: relative; min-width: 240px; flex: 0 1 320px; }
.search-icon { position: absolute; left: 0.8rem; top: 50%; transform: translateY(-50%); color: var(--color-text-faint); }
.search-input {
  width: 100%;
  padding: 0.55rem 0.85rem 0.55rem 2.25rem;
  border-radius: var(--radius-md);
  border: var(--border-subtle);
  background: var(--color-bg-surface);
  color: var(--color-text);
  font-size: 0.88rem;
  font-family: inherit;
  outline: none;
}
.search-input:focus { border-color: var(--color-primary); }

.type-guide {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.82rem;
  color: var(--color-text-muted);
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 0.6rem 0.9rem;
}
.guide-icon { color: var(--color-primary); flex-shrink: 0; }

.table-wrap {
  overflow-x: auto;
  border-radius: var(--radius-lg);
  border: var(--border-subtle);
  background: var(--color-bg-surface);
  box-shadow: var(--shadow-sm);
}
.keyword-table { width: 100%; border-collapse: collapse; font-size: 0.88rem; }
.keyword-table th {
  text-align: left;
  padding: 0.8rem 1rem;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-text-faint);
  border-bottom: var(--border-subtle);
  background: var(--color-bg);
}
.keyword-row { border-bottom: var(--border-subtle); transition: background var(--transition-fast); }
.keyword-row:last-child { border-bottom: none; }
.keyword-row:hover { background: var(--color-bg-elevated); }
.keyword-table td { padding: 0.8rem 1rem; color: var(--color-text); vertical-align: middle; }

.keyword-chip {
  display: inline-block;
  padding: 0.25rem 0.65rem;
  border-radius: var(--radius-sm);
  background: var(--color-bg-elevated);
  border: var(--border-subtle);
  font-weight: 700;
  color: var(--color-text);
}

.type-badge {
  display: inline-block;
  padding: 0.2rem 0.55rem;
  border-radius: 9999px;
  font-size: 0.72rem;
  font-weight: 700;
}
.type-badge--product_alias { background: var(--color-primary-tint); color: var(--color-primary); border: 1px solid var(--color-primary-border); }
.type-badge--buy_trigger { background: var(--color-success-tint); color: var(--color-success); border: 1px solid var(--color-success-border); }
.type-badge--question { background: var(--color-warning-tint); color: var(--color-warning); border: 1px solid var(--color-warning-border); }
.type-badge--ignore { background: var(--color-bg-elevated); color: var(--color-text-muted); border: var(--border-subtle); }

.linked-product { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
.code-badge {
  display: inline-block;
  padding: 0.16rem 0.48rem;
  border-radius: 6px;
  font-size: 0.76rem;
  font-weight: 700;
  font-family: monospace;
  background: var(--color-primary-tint);
  color: var(--color-primary);
  border: 1px solid var(--color-primary-border);
}
.product-name { color: var(--color-text); font-weight: 500; }
.qty-pill {
  display: inline-block;
  padding: 0.15rem 0.45rem;
  border-radius: var(--radius-sm);
  background: var(--color-bg-elevated);
  font-weight: 700;
  font-size: 0.8rem;
}

.status-toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.24rem 0.65rem;
  border-radius: 9999px;
  font-size: 0.74rem;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
}
.status-toggle--active { background: var(--color-success-tint); color: var(--color-success); border: 1px solid var(--color-success-border); }
.status-toggle--inactive { background: var(--color-bg-elevated); color: var(--color-text-faint); border: var(--border-subtle); }
.status-dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }

.actions-cell { display: flex; gap: 0.4rem; align-items: center; }
.action-btn {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-sm);
  padding: 0.34rem 0.65rem;
  font-size: 0.78rem;
  font-weight: 600;
  font-family: inherit;
  color: var(--color-text-muted);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
}
.action-btn:hover { background: var(--color-bg-elevated); color: var(--color-text); }
.action-btn--danger { border-color: var(--color-danger-border); color: var(--color-danger); background: var(--color-danger-tint); }
.action-btn--danger:hover { background: #fee2e2; }

.state-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.85rem;
  padding: 3.25rem 1.5rem;
  text-align: center;
  color: var(--color-text-muted);
  border: 1px dashed #d6cec2;
  border-radius: var(--radius-lg);
  background: var(--color-bg-surface);
}
.empty-title { font-size: 1.15rem; font-weight: 700; margin: 0; color: var(--color-text); }
.empty-sub { color: var(--color-text-muted); margin: 0; max-width: 460px; font-size: 0.88rem; }
.empty-actions { display: flex; gap: 0.65rem; flex-wrap: wrap; justify-content: center; }

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(41, 37, 36, 0.48);
  backdrop-filter: blur(5px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}
.modal {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-xl);
  padding: 1.75rem;
  width: 100%;
  max-width: 520px;
  box-shadow: var(--shadow-lg);
}
.modal--sm { max-width: 420px; }
.modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; }
.modal-title { font-size: 1.15rem; font-weight: 700; margin: 0; color: var(--color-text); }
.modal-close { background: none; border: none; color: var(--color-text-muted); font-size: 1.1rem; cursor: pointer; }
.modal-form { display: flex; flex-direction: column; gap: 1rem; }
.form-row { display: grid; grid-template-columns: 1fr 120px; gap: 0.85rem; }
.form-error-banner {
  padding: 0.65rem 0.9rem;
  border-radius: var(--radius-md);
  background: var(--color-danger-tint);
  border: 1px solid var(--color-danger-border);
  color: var(--color-danger);
  font-size: 0.84rem;
}
.field-group { display: flex; flex-direction: column; gap: 0.3rem; }
.field-label { font-size: 0.82rem; font-weight: 600; color: var(--color-text); }
.required { color: var(--color-danger); }
.field-input {
  width: 100%;
  padding: 0.62rem 0.88rem;
  border-radius: var(--radius-md);
  border: var(--border-muted);
  background: var(--color-bg-surface);
  color: var(--color-text);
  font-size: 0.9rem;
  font-family: inherit;
  outline: none;
}
.field-input:focus { border-color: var(--color-primary); }
.field-hint { font-size: 0.76rem; color: var(--color-text-faint); }
.checkbox-row { display: flex; align-items: center; gap: 0.5rem; font-size: 0.86rem; color: var(--color-text); cursor: pointer; }
.modal-actions { display: flex; justify-content: flex-end; gap: 0.7rem; margin-top: 0.5rem; }
.confirm-text { font-size: 0.92rem; color: var(--color-text-muted); line-height: 1.5; margin: 0.85rem 0 1.25rem; }
.text-muted { color: var(--color-text-faint); }

.spinner-lg {
  width: 30px; height: 30px;
  border: 3px solid var(--color-bg-elevated);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
.spinner-sm {
  width: 14px; height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  display: inline-block;
}
@keyframes spin { to { transform: rotate(360deg); } }
</style>
