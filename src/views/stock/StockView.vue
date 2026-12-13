<template>
  <div class="stock-view">
    <!-- Header -->
    <div class="page-header">
      <div>
        <h1 class="page-title font-editorial">{{ t('stock.title') }}</h1>
        <p class="page-subtitle">{{ t('stock.subtitle') }}</p>
      </div>

      <button class="btn btn-secondary" @click="fetchStock">
        <RefreshCw :size="15" />
        <span>{{ t('common.refresh') }}</span>
      </button>
    </div>

    <!-- Toolbar (Search + Filter Tabs) -->
    <div class="toolbar">
      <div class="search-wrap">
        <Search :size="16" class="search-icon text-muted" />
        <input
          v-model="searchQuery"
          type="text"
          class="search-input"
          :placeholder="t('stock.searchPlaceholder')"
        />
      </div>

      <div class="filter-tabs">
        <button
          class="tab"
          :class="{ 'tab--active': activeFilter === 'ALL' }"
          @click="activeFilter = 'ALL'"
        >
          {{ t('stock.filterAll', { count: stockStore.stockItems.length }) }}
        </button>
        <button
          class="tab"
          :class="{ 'tab--active': activeFilter === 'LOW' }"
          @click="activeFilter = 'LOW'"
        >
          <AlertTriangle :size="13" class="inline-icon text-amber" />
          <span>{{ t('stock.filterLow', { count: stockStore.lowStockItems.length }) }}</span>
        </button>
        <button
          class="tab"
          :class="{ 'tab--active': activeFilter === 'OUT' }"
          @click="activeFilter = 'OUT'"
        >
          {{ t('stock.filterOut', { count: stockStore.outOfStockItems.length }) }}
        </button>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="stockStore.loading" class="state-box">
      <AppSkeleton height="50px" v-for="i in 5" :key="i" style="margin-bottom: 0.75rem;" />
    </div>

    <!-- Error State -->
    <div v-else-if="stockStore.error" class="state-box state-box--error">
      <p>{{ stockStore.error }}</p>
      <button class="btn btn-outline" @click="fetchStock">{{ t('common.retry') }}</button>
    </div>

    <!-- Empty State -->
    <div v-else-if="filteredItems.length === 0" class="state-box">
      <AppEmptyState
        :title="t('stock.emptyTitle')"
        :description="t('stock.emptyDesc')"
        :action-text="t('stock.manageProducts')"
        @action="$router.push('/products')"
      />
    </div>

    <!-- Stock Table -->
    <div v-else class="table-wrap">
      <table class="app-table">
        <thead>
          <tr>
            <th>{{ t('stock.colCode') }}</th>
            <th>{{ t('stock.colName') }}</th>
            <th>{{ t('stock.colTotal') }}</th>
            <th>{{ t('stock.colReserved') }}</th>
            <th>{{ t('stock.colAvailable') }}</th>
            <th>{{ t('stock.colStatus') }}</th>
            <th>{{ t('stock.colActions') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in filteredItems" :key="item.id" class="table-row">
            <td>
              <span class="code-pill">{{ item.code }}</span>
            </td>
            <td>
              <strong class="item-name">{{ item.name || '—' }}</strong>
            </td>
            <td class="num-cell">{{ item.stock_quantity }}</td>
            <td class="num-cell text-warn">{{ item.reserved_quantity }}</td>
            <td class="num-cell font-bold">
              <StockIndicator :available="item.available_quantity" />
            </td>
            <td>
              <span class="status-pill" :class="item.available_quantity > 0 ? 'status-pill--active' : 'status-pill--danger'">
                {{ item.available_quantity > 0 ? t('stock.inStock') : t('stock.outOfStock') }}
              </span>
            </td>
            <td class="actions-cell">
              <button class="btn-table btn-table--primary" @click="openRestockModal(item)">
                <Plus :size="12" />
                <span>{{ t('stock.restock') }}</span>
              </button>
              <button class="btn-table btn-table--secondary" @click="openAdjustModal(item)">
                <SlidersHorizontal :size="12" />
                <span>{{ t('stock.adjust') }}</span>
              </button>
              <button class="btn-table btn-table--ghost" @click="openMovementsModal(item)">
                <History :size="12" />
                <span>{{ t('stock.audit') }}</span>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Restock Modal -->
    <AppModal
      v-model="showRestockModal"
      :title="selectedProduct?.name ? t('stock.restockModalTitle', { code: selectedProduct?.code, name: selectedProduct?.name }) : t('stock.restockModalTitleCodeOnly', { code: selectedProduct?.code })"
      size="sm"
    >
      <form id="restock-form" @submit.prevent="handleRestockSubmit">
        <div class="form-group">
          <label class="form-label">{{ t('stock.quantityToAdd') }}</label>
          <input
            v-model.number="restockForm.quantity"
            type="number"
            min="1"
            max="10000"
            class="form-input"
            required
            placeholder="e.g. 50"
          />
        </div>

        <div class="form-group">
          <label class="form-label">{{ t('stock.noteBatch') }}</label>
          <input
            v-model="restockForm.note"
            type="text"
            class="form-input"
            :placeholder="t('stock.noteBatchPlaceholder')"
          />
        </div>

        <div class="modal-actions">
          <AppButton variant="secondary" @click="showRestockModal = false">{{ t('common.cancel') }}</AppButton>
          <AppButton variant="primary" :loading="submitting" type="submit">{{ t('stock.confirmRestock') }}</AppButton>
        </div>
      </form>
    </AppModal>

    <!-- Adjust Modal -->
    <AppModal
      v-model="showAdjustModal"
      :title="t('stock.adjustModalTitle', { code: selectedProduct?.code })"
      size="sm"
    >
      <form id="adjust-form" @submit.prevent="handleAdjustSubmit">
        <div class="form-group">
          <label class="form-label">{{ t('stock.adjustQuantity') }}</label>
          <input
            v-model.number="adjustForm.quantity"
            type="number"
            class="form-input"
            required
            :placeholder="t('stock.adjustPlaceholder')"
          />
          <small class="form-help">{{ t('stock.adjustHelp') }}</small>
        </div>

        <div class="form-group">
          <label class="form-label">{{ t('stock.adjustReason') }}</label>
          <input
            v-model="adjustForm.note"
            type="text"
            class="form-input"
            required
            :placeholder="t('stock.adjustReasonPlaceholder')"
          />
        </div>

        <div class="modal-actions">
          <AppButton variant="secondary" @click="showAdjustModal = false">{{ t('common.cancel') }}</AppButton>
          <AppButton variant="primary" :loading="submitting" type="submit">{{ t('stock.applyAdjustment') }}</AppButton>
        </div>
      </form>
    </AppModal>

    <!-- Stock Movements Modal -->
    <AppModal
      v-model="showMovementsModal"
      :title="t('stock.historyModalTitle', { code: selectedProduct?.code })"
      size="lg"
    >
      <div v-if="loadingMovements" class="loading-wrap">
        <AppSkeleton height="40px" v-for="i in 4" :key="i" style="margin-bottom: 0.5rem;" />
      </div>

      <div v-else-if="productMovements.length === 0" class="empty-movements">
        <p>{{ t('stock.noHistory') }}</p>
      </div>

      <div v-else class="movements-table-wrap">
        <table class="app-table">
          <thead>
            <tr>
              <th>{{ t('stock.colDate') }}</th>
              <th>{{ t('stock.colType') }}</th>
              <th>{{ t('stock.colChange') }}</th>
              <th>{{ t('stock.colStockAfter') }}</th>
              <th>{{ t('stock.colNote') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="m in productMovements" :key="m.id" class="table-row">
              <td class="date-cell">{{ formatDate(m.created_at) }}</td>
              <td>
                <span class="m-type-pill" :class="`m-type--${(m.type || '').toLowerCase()}`">
                  {{ m.type }}
                </span>
              </td>
              <td class="num-cell" :class="m.quantity >= 0 ? 'text-green' : 'text-red'">
                {{ m.quantity > 0 ? `+${m.quantity}` : m.quantity }}
              </td>
              <td class="num-cell font-bold">{{ m.stock_after }}</td>
              <td class="note-cell">{{ m.note || (m.order_id ? `Order #${m.order_id}` : '—') }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <template #footer>
        <AppButton variant="secondary" @click="showMovementsModal = false">{{ t('common.close') }}</AppButton>
      </template>
    </AppModal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { useStockStore } from '../../stores/stock.store';
import { useToast } from '../../composables/useToast';
import { useI18n } from '../../composables/useI18n';
import StockIndicator from '../../components/stock/StockIndicator.vue';
import AppModal from '../../components/ui/AppModal.vue';
import AppButton from '../../components/ui/AppButton.vue';
import AppEmptyState from '../../components/ui/AppEmptyState.vue';
import AppSkeleton from '../../components/ui/AppSkeleton.vue';
import {
  RefreshCw,
  Search,
  AlertTriangle,
  Plus,
  SlidersHorizontal,
  History,
} from 'lucide-vue-next';

const route = useRoute();
const stockStore = useStockStore();
const toast = useToast();
const { t } = useI18n();

const searchQuery = ref(route.query.search || '');
const activeFilter = ref('ALL');

const selectedProduct = ref(null);
const showRestockModal = ref(false);
const showAdjustModal = ref(false);
const showMovementsModal = ref(false);
const submitting = ref(false);

const restockForm = ref({ quantity: 10, note: '' });
const adjustForm = ref({ quantity: 0, note: '' });

const productMovements = ref([]);
const loadingMovements = ref(false);

const filteredItems = computed(() => {
  let list = stockStore.stockItems;

  if (activeFilter.value === 'LOW') {
    list = list.filter((i) => i.available_quantity <= 5 && i.available_quantity > 0);
  } else if (activeFilter.value === 'OUT') {
    list = list.filter((i) => i.available_quantity <= 0);
  }

  if (searchQuery.value.trim()) {
    const q = searchQuery.value.trim().toLowerCase();
    list = list.filter(
      (i) => (i.code || '').toLowerCase().includes(q) || (i.name || '').toLowerCase().includes(q)
    );
  }

  return list;
});

onMounted(() => {
  fetchStock();
});

async function fetchStock() {
  await stockStore.fetchStock();
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString();
}

function openRestockModal(item) {
  selectedProduct.value = item;
  restockForm.value = { quantity: 10, note: '' };
  showRestockModal.value = true;
}

function openAdjustModal(item) {
  selectedProduct.value = item;
  adjustForm.value = { quantity: 0, note: '' };
  showAdjustModal.value = true;
}

async function openMovementsModal(item) {
  selectedProduct.value = item;
  showMovementsModal.value = true;
  loadingMovements.value = true;
  try {
    productMovements.value = await stockStore.fetchProductMovements(item.id);
  } catch {
    toast.error(t('stock.toastHistoryFailed'));
  } finally {
    loadingMovements.value = false;
  }
}

async function handleRestockSubmit() {
  if (!selectedProduct.value) return;
  submitting.value = true;
  try {
    await stockStore.restock(selectedProduct.value.id, restockForm.value);
    showRestockModal.value = false;
    toast.success(t('stock.toastRestocked', { qty: restockForm.value.quantity, code: selectedProduct.value.code }));
  } catch (err) {
    toast.error(err.message || t('stock.toastRestockFailed'));
  } finally {
    submitting.value = false;
  }
}

async function handleAdjustSubmit() {
  if (!selectedProduct.value) return;
  submitting.value = true;
  try {
    await stockStore.adjust(selectedProduct.value.id, adjustForm.value);
    showAdjustModal.value = false;
    toast.success(t('stock.toastAdjusted', { code: selectedProduct.value.code }));
  } catch (err) {
    toast.error(err.message || t('stock.toastAdjustFailed'));
  } finally {
    submitting.value = false;
  }
}
</script>

<style scoped>
.stock-view {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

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

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.search-wrap {
  position: relative;
  max-width: 380px;
  width: 100%;
}

.search-icon {
  position: absolute;
  left: 0.85rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--color-text-muted);
}

.search-input {
  width: 100%;
  padding: 0.55rem 1rem 0.55rem 2.4rem;
  border-radius: var(--radius-md);
  background: var(--color-bg-surface);
  border: var(--border-muted);
  color: var(--color-text);
  font-size: 0.875rem;
  font-family: inherit;
}
.search-input:focus {
  outline: none;
  border-color: var(--color-primary);
}

.filter-tabs {
  display: flex;
  gap: 0.4rem;
  flex-wrap: wrap;
}

.tab {
  padding: 0.45rem 0.9rem;
  border-radius: var(--radius-full);
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  color: var(--color-text-muted);
  font-size: 0.8rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  transition: all var(--transition-fast);
}
.tab:hover {
  background: var(--color-bg-elevated);
  color: var(--color-text);
}
.tab--active {
  background: var(--color-primary-tint);
  border-color: var(--color-primary-border);
  color: var(--color-primary);
}

.table-wrap {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-lg);
  overflow-x: auto;
  box-shadow: var(--shadow-sm);
}

.app-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 0.875rem;
}

.app-table th {
  padding: 0.85rem 1.25rem;
  background: var(--color-bg);
  color: var(--color-text-muted);
  font-weight: 700;
  text-transform: uppercase;
  font-size: 0.75rem;
  letter-spacing: 0.04em;
  border-bottom: var(--border-subtle);
}

.app-table td {
  padding: 1rem 1.25rem;
  border-bottom: var(--border-subtle);
  color: var(--color-text);
}

.table-row:hover td {
  background: var(--color-bg);
}

.code-pill {
  font-weight: 800;
  font-family: monospace;
  padding: 0.25rem 0.6rem;
  border-radius: 6px;
  background: var(--color-primary-tint);
  color: var(--color-primary);
  border: 1px solid var(--color-primary-border);
}

.num-cell { font-variant-numeric: tabular-nums; }
.text-warn { color: var(--color-warning); }
.text-amber { color: var(--color-warning); }
.text-green { color: var(--color-success); }
.text-red { color: var(--color-danger); }
.font-bold { font-weight: 700; }

.status-pill {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 0.22rem 0.6rem;
  border-radius: var(--radius-full);
}
.status-pill--active {
  background: var(--color-success-tint);
  color: var(--color-success);
  border: 1px solid var(--color-success-border);
}
.status-pill--danger {
  background: var(--color-danger-tint);
  color: var(--color-danger);
  border: 1px solid var(--color-danger-border);
}

.actions-cell { display: flex; align-items: center; gap: 0.4rem; }

.btn-table {
  padding: 0.35rem 0.65rem;
  border-radius: var(--radius-sm);
  font-size: 0.75rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  border: 1px solid transparent;
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  transition: all var(--transition-fast);
}

.btn-table--primary {
  background: var(--color-primary-tint);
  border-color: var(--color-primary-border);
  color: var(--color-primary);
}
.btn-table--primary:hover { background: #ffe4e6; }

.btn-table--secondary {
  background: var(--color-bg-surface);
  border-color: #d6cec2;
  color: var(--color-text);
}
.btn-table--secondary:hover { background: var(--color-bg); }

.btn-table--ghost {
  background: transparent;
  color: var(--color-text-muted);
}
.btn-table--ghost:hover {
  color: var(--color-text);
  background: var(--color-bg-elevated);
}

.btn {
  padding: 0.55rem 1.15rem;
  border-radius: var(--radius-md);
  font-size: 0.875rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  border: 1px solid transparent;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}
.btn-secondary {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  color: var(--color-text);
}

.form-group { margin-bottom: 1.25rem; }
.form-label {
  display: block;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-text);
  margin-bottom: 0.4rem;
}
.form-input {
  width: 100%;
  padding: 0.65rem 0.9rem;
  border-radius: var(--radius-md);
  background: var(--color-bg-surface);
  border: var(--border-muted);
  color: var(--color-text);
  font-family: inherit;
  font-size: 0.9rem;
}
.form-input:focus { outline: none; border-color: var(--color-primary); }
.form-help { display: block; margin-top: 0.35rem; font-size: 0.75rem; color: var(--color-text-muted); }

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 1.25rem;
}

.m-type-pill { font-size: 0.72rem; font-weight: 700; padding: 0.15rem 0.5rem; border-radius: 4px; }
.m-type--restock { background: var(--color-success-tint); color: var(--color-success); }
.m-type--order_commit { background: var(--color-primary-tint); color: var(--color-primary); }
.m-type--manual_adjustment { background: var(--color-warning-tint); color: var(--color-warning); }

.empty-movements { padding: 2rem; text-align: center; color: var(--color-text-muted); }
</style>
