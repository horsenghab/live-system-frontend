<template>
  <div class="products-view">
    <!-- Page header -->
    <div class="page-header">
      <div class="page-header__left">
        <h1 class="page-title font-editorial">{{ t('products.title') }}</h1>
        <p class="page-subtitle">{{ t('products.subtitle') }}</p>
      </div>
      <button id="btn-new-product" class="btn btn-primary" @click="openCreateModal">
        <Plus :size="16" />
        <span>{{ t('products.newProduct') }}</span>
      </button>
    </div>

    <!-- Search + Filter bar -->
    <div class="toolbar">
      <div class="search-wrap">
        <Search :size="16" class="search-icon text-muted" />
        <input
          id="product-search"
          v-model="search"
          type="text"
          class="search-input"
          :placeholder="t('products.searchPlaceholder')"
          @input="debouncedFetch"
        />
      </div>
      <div class="filter-tabs">
        <button
          v-for="tab in tabs"
          :key="tab.value"
          class="tab"
          :class="{ 'tab--active': activeTab === tab.value }"
          @click="setTab(tab.value)"
        >
          {{ t(tab.labelKey) }}
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="store.loading" class="state-box">
      <div class="spinner-lg"></div>
      <p>{{ t('products.loading') }}</p>
    </div>

    <!-- Error -->
    <div v-else-if="store.error" class="state-box state-box--error">
      <p>{{ store.error }}</p>
      <button class="btn btn-outline" @click="fetchProducts">{{ t('common.retry') }}</button>
    </div>

    <!-- Empty state -->
    <div v-else-if="store.products.length === 0" class="state-box">
      <Package :size="36" class="text-muted mb-2" />
      <h2 class="empty-title">{{ t('products.emptyTitle') }}</h2>
      <p class="empty-sub">{{ t('products.emptySub') }}</p>
      <button class="btn btn-primary" @click="openCreateModal">
        <Plus :size="16" />
        <span>{{ t('products.newProduct') }}</span>
      </button>
    </div>

    <!-- Product table -->
    <div v-else class="table-wrap">
      <table class="product-table">
        <thead>
          <tr>
            <th>{{ t('products.colCode') }}</th>
            <th>{{ t('products.colName') }}</th>
            <th>{{ t('products.colPrice') }}</th>
            <th>{{ t('products.colTotalStock') }}</th>
            <th>{{ t('products.colReserved') }}</th>
            <th>{{ t('products.colAvailable') }}</th>
            <th>{{ t('products.colStatus') }}</th>
            <th>{{ t('products.colActions') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="product in store.products" :key="product.id" class="product-row">
            <td><span class="code-badge">{{ product.code }}</span></td>
            <td class="name-cell">
              <span class="product-name-text" :class="{ 'text-muted': !product.name }">{{ product.name || '—' }}</span>
              <div v-if="product.keywords && product.keywords.length > 0" class="product-keywords-row">
                <span v-for="kw in product.keywords" :key="kw.id || kw.keyword" class="product-kw-pill">
                  {{ kw.keyword || kw }}
                </span>
              </div>
            </td>
            <td class="number-cell">${{ Number(product.price).toFixed(2) }}</td>
            <td class="number-cell font-bold">{{ product.stock_quantity }}</td>
            <td class="number-cell reserved">
              <span v-if="product.reserved_quantity > 0" class="reserved-tag">
                <Clock :size="12" class="inline-icon" />
                <span>{{ product.reserved_quantity }}</span>
              </span>
              <span v-else>0</span>
            </td>
            <td class="number-cell">
              <span
                class="avail-badge"
                :class="{
                  'avail-badge--low': product.available_quantity > 0 && product.available_quantity <= 10,
                  'avail-badge--zero': Number(product.available_quantity) <= 0,
                }"
              >
                {{ product.available_quantity ?? (product.stock_quantity - product.reserved_quantity) }}
              </span>
            </td>
            <td>
              <span class="status-pill" :class="`status-pill--${product.status.toLowerCase()}`">
                {{ product.status === 'ACTIVE' ? t('products.tabActive') : t('products.tabArchived') }}
              </span>
            </td>
            <td class="actions-cell">
              <button
                class="action-btn action-btn--stock"
                :title="t('products.restock')"
                @click="openRestockModal(product)"
              >
                <ArrowDownToLine :size="13" />
                <span>{{ t('products.restock') }}</span>
              </button>
              <button
                class="action-btn"
                :title="t('products.history')"
                @click="openMovementsModal(product)"
              >
                <History :size="13" />
                <span>{{ t('products.history') }}</span>
              </button>
              <button
                class="action-btn"
                :title="t('common.edit')"
                @click="openEditModal(product)"
              >
                <Edit2 :size="13" />
              </button>
              <button
                v-if="product.status === 'ACTIVE'"
                class="action-btn action-btn--danger"
                :title="t('products.archiveTitle')"
                @click="confirmArchive(product)"
              >
                <Trash2 :size="13" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Create / Edit Modal -->
    <Teleport to="body">
      <div v-if="modal.open" class="modal-overlay" @click.self="closeModal">
        <div class="modal" role="dialog">
          <div class="modal-header">
            <h2 class="modal-title">{{ modal.mode === 'create' ? t('products.createModalTitle') : t('products.editModalTitle') }}</h2>
            <button class="modal-close" @click="closeModal">✕</button>
          </div>

          <div v-if="modal.error" class="form-error-banner">{{ modal.error }}</div>

          <form class="modal-form" @submit.prevent="handleSubmit">
            <div v-if="modal.mode === 'create'" class="field-group">
              <label for="f-code" class="field-label">{{ t('products.productCode') }} <span class="required">*</span></label>
              <input
                id="f-code"
                v-model="form.code"
                type="text"
                class="field-input"
                :class="{ 'field-input--error': formErrors.code }"
                :placeholder="t('products.productCodePlaceholder')"
                autocomplete="off"
              />
              <span v-if="formErrors.code" class="field-error">{{ formErrors.code }}</span>
            </div>
            <div v-else class="field-group">
              <label class="field-label">{{ t('products.productCode') }}</label>
              <div class="field-static">{{ modal.product?.code }}</div>
            </div>

            <div class="field-group">
              <label for="f-name" class="field-label">
                {{ t('products.productName') }} <span class="text-muted">({{ t('common.optional') }})</span>
              </label>
              <input
                id="f-name"
                v-model="form.name"
                type="text"
                class="field-input"
                :class="{ 'field-input--error': formErrors.name }"
                :placeholder="t('products.productNamePlaceholder')"
              />
              <span v-if="formErrors.name" class="field-error">{{ formErrors.name }}</span>
            </div>

            <div class="field-row">
              <div class="field-group">
                <label for="f-price" class="field-label">{{ t('products.priceLabel') }} <span class="required">*</span></label>
                <input
                  id="f-price"
                  v-model.number="form.price"
                  type="number"
                  step="0.01"
                  min="0"
                  class="field-input"
                  :class="{ 'field-input--error': formErrors.price }"
                  placeholder="0.00"
                />
                <span v-if="formErrors.price" class="field-error">{{ formErrors.price }}</span>
              </div>

              <div v-if="modal.mode === 'create'" class="field-group">
                <label for="f-stock" class="field-label">{{ t('products.initialStock') }}</label>
                <input
                  id="f-stock"
                  v-model.number="form.stock_quantity"
                  type="number"
                  min="0"
                  class="field-input"
                  placeholder="0"
                />
              </div>
            </div>

            <div class="field-group">
              <label for="f-desc" class="field-label">{{ t('products.description') }}</label>
              <textarea
                id="f-desc"
                v-model="form.description"
                class="field-input field-textarea"
                rows="3"
                :placeholder="t('products.descriptionPlaceholder')"
              ></textarea>
            </div>

            <div class="field-group">
              <label for="f-keyword-draft" class="field-label">
                {{ t('products.commentKeywordsLabel') }} <span class="text-muted">({{ t('common.optional') }})</span>
              </label>
              <div class="kw-tag-input-row">
                <input
                  id="f-keyword-draft"
                  v-model="keywordDraft"
                  type="text"
                  class="field-input"
                  maxlength="100"
                  :placeholder="t('products.commentKeywordsPlaceholder')"
                  @keydown.enter.prevent="addKeywordTag"
                  @keydown.,.prevent="addKeywordTag"
                />
                <button type="button" class="btn btn-outline btn-add-tag" @click="addKeywordTag">
                  <Plus :size="14" />
                  <span>{{ t('products.addKeywordTag') }}</span>
                </button>
              </div>
              <div v-if="form.keywords.length > 0" class="kw-chips-list">
                <span v-for="(tag, idx) in form.keywords" :key="tag" class="kw-chip">
                  <span>{{ tag }}</span>
                  <button
                    type="button"
                    class="kw-chip-remove"
                    :aria-label="t('common.delete')"
                    @click="removeKeywordTag(idx)"
                  >
                    <X :size="12" />
                  </button>
                </span>
              </div>
              <span class="field-hint">{{ t('products.commentKeywordsHint') }}</span>
            </div>

            <div class="modal-actions">
              <button type="button" class="btn btn-outline" @click="closeModal">{{ t('common.cancel') }}</button>
              <button type="submit" class="btn btn-primary" :disabled="modal.saving">
                <span v-if="modal.saving" class="spinner-sm"></span>
                {{ modal.saving ? t('common.saving') : modal.mode === 'create' ? t('products.createProductBtn') : t('common.saveChanges') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Restock / Adjust Stock Modal -->
    <Teleport to="body">
      <div v-if="stockModal.open" class="modal-overlay" @click.self="stockModal.open = false">
        <div class="modal modal--sm" role="dialog">
          <div class="modal-header">
            <h2 class="modal-title">{{ t('products.inventoryTitle') }}</h2>
            <button class="modal-close" @click="stockModal.open = false">✕</button>
          </div>

          <div class="product-summary-card">
            <span class="code-badge">{{ stockModal.product?.code }}</span>
            <span v-if="stockModal.product?.name" class="product-summary-name">{{ stockModal.product.name }}</span>
            <div class="stock-counters-row">
              <div>{{ t('products.totalLabel') }} <strong>{{ stockModal.product?.stock_quantity }}</strong></div>
              <div>{{ t('products.reservedLabel') }} <strong>{{ stockModal.product?.reserved_quantity }}</strong></div>
              <div>{{ t('products.availableLabel') }} <strong>{{ stockModal.product?.available_quantity }}</strong></div>
            </div>
          </div>

          <div class="stock-mode-selector">
            <button
              class="stock-mode-btn"
              :class="{ 'stock-mode-btn--active': stockModal.mode === 'restock' }"
              @click="stockModal.mode = 'restock'"
            >
              <ArrowDownToLine :size="14" />
              <span>{{ t('products.addStockMode') }}</span>
            </button>
            <button
              class="stock-mode-btn"
              :class="{ 'stock-mode-btn--active': stockModal.mode === 'adjust' }"
              @click="stockModal.mode = 'adjust'"
            >
              <SlidersHorizontal :size="14" />
              <span>{{ t('products.adjustMode') }}</span>
            </button>
          </div>

          <div v-if="stockModal.error" class="form-error-banner">{{ stockModal.error }}</div>

          <form class="modal-form" @submit.prevent="handleStockSubmit">
            <div class="field-group">
              <label class="field-label">
                {{ stockModal.mode === 'restock' ? t('products.unitsToAdd') : t('products.quantityChange') }}
                <span class="required">*</span>
              </label>
              <input
                v-model.number="stockForm.quantity"
                type="number"
                class="field-input"
                :min="stockModal.mode === 'restock' ? 1 : undefined"
                :placeholder="stockModal.mode === 'restock' ? 'e.g. 50' : 'e.g. -5 / +10'"
                required
              />
              <span class="field-hint" v-if="stockModal.mode === 'adjust'">
                {{ t('products.adjustHint') }}
              </span>
            </div>

            <div class="field-group">
              <label class="field-label">
                {{ t('products.noteReason') }}
                <span class="required" v-if="stockModal.mode === 'adjust'">*</span>
              </label>
              <input
                v-model="stockForm.note"
                type="text"
                class="field-input"
                :placeholder="stockModal.mode === 'restock' ? t('products.restockNotePlaceholder') : t('products.adjustNotePlaceholder')"
                :required="stockModal.mode === 'adjust'"
              />
            </div>

            <div class="modal-actions">
              <button type="button" class="btn btn-outline" @click="stockModal.open = false">{{ t('common.cancel') }}</button>
              <button type="submit" class="btn btn-primary" :disabled="stockModal.saving">
                <span v-if="stockModal.saving" class="spinner-sm"></span>
                {{ stockModal.saving ? t('products.updating') : stockModal.mode === 'restock' ? t('products.confirmRestock') : t('products.applyAdjustment') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Stock Movements History Modal -->
    <Teleport to="body">
      <div v-if="historyModal.open" class="modal-overlay" @click.self="historyModal.open = false">
        <div class="modal modal--lg" role="dialog">
          <div class="modal-header">
            <div>
              <h2 class="modal-title">{{ t('products.stockHistoryTitle') }}</h2>
              <p class="modal-sub">
                <span class="code-badge">{{ historyModal.product?.code }}</span><template v-if="historyModal.product?.name"> {{ historyModal.product.name }}</template>
              </p>
            </div>
            <button class="modal-close" @click="historyModal.open = false">✕</button>
          </div>

          <div v-if="historyModal.loading" class="state-box">
            <div class="spinner-lg"></div>
            <p>{{ t('products.loadingMovements') }}</p>
          </div>

          <div v-else-if="historyModal.movements.length === 0" class="state-box">
            <p>{{ t('products.noMovements') }}</p>
          </div>

          <div v-else class="movements-table-wrap">
            <table class="product-table movements-table">
              <thead>
                <tr>
                  <th>{{ t('products.colDateTime') }}</th>
                  <th>{{ t('products.colType') }}</th>
                  <th>{{ t('products.colQuantity') }}</th>
                  <th>{{ t('products.colNoteContext') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="m in historyModal.movements" :key="m.id">
                  <td class="date-cell">{{ formatDate(m.created_at) }}</td>
                  <td>
                    <span class="mov-type-badge" :class="`mov-type--${m.type.toLowerCase()}`">
                      {{ m.type }}
                    </span>
                  </td>
                  <td class="number-cell font-bold">
                    <span :class="m.quantity > 0 ? 'text-green' : 'text-red'">
                      {{ m.quantity > 0 ? `+${m.quantity}` : m.quantity }}
                    </span>
                  </td>
                  <td class="note-cell">{{ m.note || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="modal-actions">
            <button class="btn btn-outline" @click="historyModal.open = false">{{ t('common.close') }}</button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Archive Confirm Dialog -->
    <Teleport to="body">
      <div v-if="archiveConfirm.open" class="modal-overlay" @click.self="archiveConfirm.open = false">
        <div class="modal modal--sm" role="dialog">
          <div class="modal-header">
            <h2 class="modal-title">{{ t('products.archiveTitle') }}</h2>
            <button class="modal-close" @click="archiveConfirm.open = false">✕</button>
          </div>
          <p class="confirm-text">
            <strong>{{ archiveConfirm.product?.code }}<template v-if="archiveConfirm.product?.name"> — {{ archiveConfirm.product.name }}</template></strong>
            {{ t('products.archiveMessage') }}
          </p>
          <div class="modal-actions">
            <button class="btn btn-outline" @click="archiveConfirm.open = false">{{ t('common.cancel') }}</button>
            <button
              class="btn btn-danger"
              :disabled="archiveConfirm.loading"
              @click="doArchive"
            >
              {{ archiveConfirm.loading ? t('products.archiving') : t('products.yesArchive') }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { useProductStore } from '../../stores/product.store';
import { useI18n } from '../../composables/useI18n';
import {
  Plus,
  Search,
  Package,
  Clock,
  ArrowDownToLine,
  SlidersHorizontal,
  History,
  Edit2,
  Trash2,
  X,
} from 'lucide-vue-next';

const store = useProductStore();
const { t } = useI18n();

const tabs = [
  { labelKey: 'products.tabActive', value: 'ACTIVE' },
  { labelKey: 'products.tabArchived', value: 'ARCHIVED' },
];
const activeTab = ref('ACTIVE');
const search = ref('');

let debounceTimer = null;
function debouncedFetch() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(fetchProducts, 350);
}

function setTab(value) {
  activeTab.value = value;
  fetchProducts();
}

async function fetchProducts() {
  const params = { status: activeTab.value };
  if (search.value.trim()) params.search = search.value.trim();
  await store.fetchProducts(params);
}

onMounted(fetchProducts);

const modal = reactive({
  open: false,
  mode: 'create',
  product: null,
  saving: false,
  error: '',
});

const form = reactive({
  code: '', name: '', price: '', description: '', stock_quantity: 0, keywords: [],
});
const keywordDraft = ref('');
const formErrors = reactive({ code: '', name: '', price: '' });

function resetForm() {
  form.code = ''; form.name = ''; form.price = '';
  form.description = ''; form.stock_quantity = 0;
  form.keywords = [];
  keywordDraft.value = '';
  formErrors.code = ''; formErrors.name = ''; formErrors.price = '';
  modal.error = '';
}

function addKeywordTag() {
  const parts = keywordDraft.value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const part of parts) {
    const exists = form.keywords.some((k) => k.toLowerCase() === part.toLowerCase());
    if (!exists && form.keywords.length < 50) {
      form.keywords.push(part);
    }
  }
  keywordDraft.value = '';
}

function removeKeywordTag(index) {
  form.keywords.splice(index, 1);
}

function openCreateModal() {
  resetForm();
  modal.mode = 'create';
  modal.product = null;
  modal.open = true;
}

function openEditModal(product) {
  resetForm();
  modal.mode = 'edit';
  modal.product = product;
  form.name = product.name ?? '';
  form.price = product.price;
  form.description = product.description ?? '';
  form.keywords = Array.isArray(product.keywords)
    ? product.keywords.map((k) => (typeof k === 'string' ? k : k.keyword)).filter(Boolean)
    : [];
  modal.open = true;
}

function closeModal() {
  modal.open = false;
}

function validateForm() {
  let valid = true;
  if (modal.mode === 'create') {
    if (!form.code.trim()) { formErrors.code = t('products.errCodeRequired'); valid = false; }
  }
  if (form.price === '' || form.price < 0) { formErrors.price = t('products.errPriceMin'); valid = false; }
  return valid;
}

async function handleSubmit() {
  Object.assign(formErrors, { code: '', name: '', price: '' });
  modal.error = '';
  if (keywordDraft.value.trim()) {
    addKeywordTag();
  }
  if (!validateForm()) return;

  modal.saving = true;
  try {
    if (modal.mode === 'create') {
      await store.createProduct({
        code: form.code,
        name: form.name.trim() || null,
        price: parseFloat(form.price),
        description: form.description || null,
        stock_quantity: form.stock_quantity,
        keywords: [...form.keywords],
      });
    } else {
      await store.updateProduct(modal.product.id, {
        name: form.name.trim() || null,
        price: parseFloat(form.price),
        description: form.description || null,
        keywords: [...form.keywords],
      });
    }
    closeModal();
  } catch (err) {
    modal.error = err.message || 'Failed to save product.';
  } finally {
    modal.saving = false;
  }
}

const stockModal = reactive({
  open: false,
  mode: 'restock',
  product: null,
  saving: false,
  error: '',
});

const stockForm = reactive({ quantity: null, note: '' });

function openRestockModal(product) {
  stockModal.product = product;
  stockModal.mode = 'restock';
  stockModal.error = '';
  stockForm.quantity = null;
  stockForm.note = '';
  stockModal.open = true;
}

async function handleStockSubmit() {
  stockModal.error = '';
  stockModal.saving = true;
  try {
    if (stockModal.mode === 'restock') {
      const updated = await store.restockProduct(stockModal.product.id, {
        quantity: Number(stockForm.quantity),
        note: stockForm.note || null,
      });
      stockModal.product = updated;
    } else {
      const updated = await store.adjustProduct(stockModal.product.id, {
        quantity: Number(stockForm.quantity),
        note: stockForm.note,
      });
      stockModal.product = updated;
    }
    stockModal.open = false;
  } catch (err) {
    stockModal.error = err.message || 'Stock update failed.';
  } finally {
    stockModal.saving = false;
  }
}

const historyModal = reactive({
  open: false,
  product: null,
  movements: [],
  loading: false,
});

async function openMovementsModal(product) {
  historyModal.product = product;
  historyModal.loading = true;
  historyModal.movements = [];
  historyModal.open = true;

  try {
    const res = await store.getMovements(product.id);
    historyModal.movements = res.movements || [];
  } catch (err) {
    alert(err.message || 'Failed to load movements.');
  } finally {
    historyModal.loading = false;
  }
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const archiveConfirm = reactive({ open: false, product: null, loading: false });

function confirmArchive(product) {
  archiveConfirm.product = product;
  archiveConfirm.open = true;
}

async function doArchive() {
  archiveConfirm.loading = true;
  try {
    await store.archiveProduct(archiveConfirm.product.id);
    archiveConfirm.open = false;
  } catch (err) {
    alert(err.message || 'Failed to archive product.');
  } finally {
    archiveConfirm.loading = false;
  }
}
</script>

<style scoped>
.products-view {
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
}

.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.page-title {
  font-size: 1.85rem;
  font-weight: 700;
  margin: 0;
  color: var(--color-text);
}

.page-subtitle {
  font-size: 0.9rem;
  color: var(--color-text-muted);
  margin: 0.25rem 0 0;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.6rem 1.2rem;
  border-radius: var(--radius-md);
  font-size: 0.875rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: all var(--transition-base);
  border: none;
  text-decoration: none;
}

.btn-primary {
  background: linear-gradient(135deg, var(--color-primary), var(--color-primary-hover));
  color: white;
  box-shadow: 0 4px 14px rgba(225, 29, 72, 0.22);
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(225, 29, 72, 0.3);
}

.btn-outline {
  background: var(--color-bg-surface);
  color: var(--color-text);
  border: var(--border-subtle);
}

.btn-outline:hover {
  background: var(--color-bg-elevated);
  border-color: #d6cec2;
}

.btn-danger {
  background: var(--color-danger-tint);
  color: var(--color-danger);
  border: 1px solid var(--color-danger-border);
}

.btn-danger:hover:not(:disabled) {
  background: #fee2e2;
}

.btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none !important; }

/* ── Toolbar ─────────────────────────────────────────────────────────────── */
.toolbar {
  display: flex;
  gap: 1rem;
  align-items: center;
  flex-wrap: wrap;
}

.search-wrap {
  position: relative;
  flex: 1;
  min-width: 240px;
}

.search-icon {
  position: absolute;
  left: 0.8rem;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
  color: var(--color-text-muted);
}

.search-input {
  width: 100%;
  padding: 0.6rem 0.9rem 0.6rem 2.3rem;
  border-radius: var(--radius-md);
  border: var(--border-muted);
  background: var(--color-bg-surface);
  color: var(--color-text);
  font-size: 0.9rem;
  font-family: inherit;
  outline: none;
}

.search-input:focus { border-color: var(--color-primary); }

.filter-tabs { display: flex; gap: 0.35rem; }

.tab {
  padding: 0.45rem 0.9rem;
  border-radius: var(--radius-full);
  font-size: 0.82rem;
  font-weight: 600;
  font-family: inherit;
  border: var(--border-subtle);
  background: var(--color-bg-surface);
  color: var(--color-text-muted);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.tab--active {
  background: var(--color-primary-tint);
  border-color: var(--color-primary-border);
  color: var(--color-primary);
}

/* ── Table ───────────────────────────────────────────────────────────────── */
.table-wrap {
  border-radius: var(--radius-lg);
  border: var(--border-subtle);
  background: var(--color-bg-surface);
  box-shadow: var(--shadow-sm);
  overflow-x: auto;
}

.product-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}

.product-table th {
  padding: 0.85rem 1rem;
  text-align: left;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--color-text-muted);
  background: var(--color-bg);
  border-bottom: var(--border-subtle);
}

.product-row {
  border-bottom: var(--border-subtle);
  transition: background var(--transition-fast);
}

.product-row:hover { background: var(--color-bg); }
.product-table td { padding: 0.85rem 1rem; vertical-align: middle; }

.code-badge {
  display: inline-block;
  padding: 0.2rem 0.55rem;
  border-radius: 6px;
  font-size: 0.78rem;
  font-weight: 700;
  font-family: monospace;
  background: var(--color-primary-tint);
  color: var(--color-primary);
  border: 1px solid var(--color-primary-border);
}

.font-bold { font-weight: 700; color: var(--color-text); }
.number-cell { text-align: right; font-variant-numeric: tabular-nums; }
.reserved { color: var(--color-text-muted); }
.reserved-tag {
  color: var(--color-warning);
  font-weight: 600;
  font-size: 0.82rem;
  background: var(--color-warning-tint);
  padding: 0.15rem 0.45rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-warning-border);
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.avail-badge {
  display: inline-block;
  padding: 0.2rem 0.55rem;
  border-radius: var(--radius-sm);
  font-weight: 700;
  font-size: 0.85rem;
  background: var(--color-success-tint);
  color: var(--color-success);
}

.avail-badge--low  { background: var(--color-warning-tint); color: var(--color-warning); }
.avail-badge--zero { background: var(--color-danger-tint); color: var(--color-danger); }

.status-pill {
  display: inline-block;
  padding: 0.2rem 0.65rem;
  border-radius: 9999px;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
}

.status-pill--active   { background: var(--color-success-tint); color: var(--color-success); border: 1px solid var(--color-success-border); }
.status-pill--archived { background: var(--color-bg-elevated); color: var(--color-text-faint); border: var(--border-subtle); }

.actions-cell { display: flex; gap: 0.4rem; align-items: center; }

.action-btn {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-sm);
  padding: 0.35rem 0.65rem;
  font-size: 0.8rem;
  font-weight: 600;
  font-family: inherit;
  color: var(--color-text-muted);
  cursor: pointer;
  transition: all var(--transition-fast);
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
}

.action-btn:hover { background: var(--color-bg-elevated); color: var(--color-text); }
.action-btn--stock { border-color: var(--color-success-border); color: var(--color-success); background: var(--color-success-tint); }
.action-btn--stock:hover { background: #d1fae5; }
.action-btn--danger { border-color: var(--color-danger-border); color: var(--color-danger); background: var(--color-danger-tint); }
.action-btn--danger:hover { background: #fee2e2; }

/* ── Modals ──────────────────────────────────────────────────────────────── */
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
  padding: 2rem;
  width: 100%;
  max-width: 480px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: var(--shadow-lg);
}

.modal--sm { max-width: 420px; }
.modal--lg { max-width: 680px; }

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.25rem;
}

.modal-title { font-size: 1.2rem; font-weight: 700; color: var(--color-text); margin: 0; }
.modal-sub { font-size: 0.85rem; color: var(--color-text-muted); margin: 0.25rem 0 0; }
.modal-close { background: transparent; border: none; color: var(--color-text-muted); font-size: 1.1rem; cursor: pointer; padding: 0.25rem; }

.product-summary-card {
  background: var(--color-bg);
  border: var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 0.85rem 1rem;
  margin-bottom: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.product-summary-name { font-weight: 600; font-size: 0.95rem; color: var(--color-text); }
.stock-counters-row { display: flex; gap: 1.5rem; font-size: 0.85rem; color: var(--color-text-muted); }
.stock-counters-row strong { color: var(--color-text); }

.stock-mode-selector { display: flex; gap: 0.5rem; margin-bottom: 1.25rem; }

.stock-mode-btn {
  flex: 1;
  padding: 0.55rem;
  border-radius: var(--radius-md);
  border: var(--border-subtle);
  background: var(--color-bg-surface);
  color: var(--color-text-muted);
  font-weight: 600;
  font-size: 0.82rem;
  font-family: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: all var(--transition-fast);
}

.stock-mode-btn--active {
  background: var(--color-primary-tint);
  border-color: var(--color-primary-border);
  color: var(--color-primary);
}

.form-error-banner {
  background: var(--color-danger-tint);
  border: 1px solid var(--color-danger-border);
  color: var(--color-danger);
  border-radius: var(--radius-md);
  padding: 0.7rem 1rem;
  font-size: 0.85rem;
  margin-bottom: 1.25rem;
}

.modal-form { display: flex; flex-direction: column; gap: 1rem; }
.field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
.field-group { display: flex; flex-direction: column; gap: 0.3rem; }
.field-label { font-size: 0.82rem; font-weight: 600; color: var(--color-text); }
.required { color: var(--color-danger); }

.field-input {
  width: 100%;
  padding: 0.65rem 0.9rem;
  border-radius: var(--radius-md);
  border: var(--border-muted);
  background: var(--color-bg-surface);
  color: var(--color-text);
  font-size: 0.9rem;
  font-family: inherit;
  outline: none;
}

.field-input:focus { border-color: var(--color-primary); }
.field-static {
  padding: 0.55rem 0.9rem;
  border-radius: var(--radius-md);
  background: var(--color-bg-elevated);
  font-weight: 700;
  color: var(--color-primary);
  font-family: monospace;
}

.field-hint { font-size: 0.75rem; color: var(--color-text-faint); }
.field-error { font-size: 0.78rem; color: var(--color-danger); }

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 0.75rem;
}

.movements-table-wrap {
  max-height: 380px;
  overflow-y: auto;
  border-radius: var(--radius-md);
  border: var(--border-subtle);
  background: var(--color-bg-surface);
  margin-bottom: 1.25rem;
}

.movements-table th { position: sticky; top: 0; background: var(--color-bg); z-index: 1; border-bottom: var(--border-subtle); }
.mov-type-badge { font-size: 0.72rem; font-weight: 700; padding: 0.2rem 0.5rem; border-radius: var(--radius-sm); }

.mov-type--initial    { background: var(--color-primary-tint); color: var(--color-primary); }
.mov-type--restock    { background: var(--color-success-tint); color: var(--color-success); }
.mov-type--adjustment { background: var(--color-warning-tint); color: var(--color-warning); }
.mov-type--sale       { background: var(--color-bg-elevated); color: var(--color-text-muted); }
.mov-type--return     { background: var(--color-danger-tint); color: var(--color-danger); }

.text-green { color: var(--color-success); font-weight: 700; }
.text-red   { color: var(--color-danger); font-weight: 700; }
.date-cell  { font-size: 0.8rem; color: var(--color-text-muted); }
.note-cell  { font-size: 0.82rem; color: var(--color-text-muted); }
.confirm-text { font-size: 0.92rem; color: var(--color-text-muted); line-height: 1.55; }

.state-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  padding: 3.5rem 2rem;
  text-align: center;
  color: var(--color-text-muted);
  border: 1px dashed #d6cec2;
  border-radius: var(--radius-lg);
  background: var(--color-bg-surface);
}

.empty-title { font-size: 1.2rem; font-weight: 700; margin: 0; color: var(--color-text); }
.empty-sub { color: var(--color-text-muted); margin: 0; }

.spinner-lg {
  width: 32px; height: 32px;
  border: 3px solid var(--color-bg-elevated);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.spinner-sm {
  width: 14px; height: 14px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  display: inline-block;
}

@keyframes spin { to { transform: rotate(360deg); } }

.product-keywords-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: 0.35rem;
}

.product-kw-pill {
  display: inline-block;
  padding: 0.12rem 0.48rem;
  border-radius: 9999px;
  font-size: 0.72rem;
  font-weight: 600;
  background: var(--color-primary-tint);
  color: var(--color-primary);
  border: 1px solid var(--color-primary-border);
}

.kw-tag-input-row {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.btn-add-tag {
  flex-shrink: 0;
  padding: 0.58rem 0.85rem;
}

.kw-chips-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-top: 0.35rem;
}

.kw-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.25rem 0.55rem;
  border-radius: 9999px;
  font-size: 0.78rem;
  font-weight: 600;
  background: var(--color-primary-tint);
  color: var(--color-primary);
  border: 1px solid var(--color-primary-border);
}

.kw-chip-remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: none;
  padding: 0;
  color: inherit;
  cursor: pointer;
  opacity: 0.75;
}
.kw-chip-remove:hover { opacity: 1; }
</style>
