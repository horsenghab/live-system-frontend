<template>
  <div class="orders-view">
    <!-- Page Header -->
    <div class="page-header">
      <div class="page-header__left">
        <h1 class="page-title font-editorial">{{ t('orders.title') }}</h1>
        <p class="page-subtitle">{{ t('orders.subtitle') }}</p>
      </div>
      <div class="header-actions">
        <ReportExportButtons
          :date-filter="dateFilter"
          :status="activeTab || 'ALL'"
          :search="search"
          :live-session-id="selectedLiveSessionId"
          :live-session-title="selectedLiveSession?.title || ''"
          :live-only="liveOnlyFilter"
        />
        <button class="btn btn-primary" @click="openCreateModal">
          <Plus :size="16" />
          <span>{{ t('orders.createOrder') }}</span>
        </button>
      </div>
    </div>

    <!-- Date Range Filter -->
    <DateRangeFilter
      v-model="dateFilter"
      :allow-all="true"
      @change="handleDateFilterChange"
    />

    <!-- Toolbar: Search + Live Session Filter + Status Tabs -->
    <div class="toolbar">
      <div class="search-wrap">
        <Search :size="16" class="search-icon text-muted" />
        <input
          v-model="search"
          type="text"
          class="search-input"
          :placeholder="t('orders.searchPlaceholder')"
          @input="debouncedFetch"
        />
      </div>

      <div class="live-select-wrap">
        <Radio :size="14" class="live-select-icon text-rose" />
        <select
          v-model="liveFilterValue"
          class="live-filter-select"
          :aria-label="t('reports.liveSessionFilterLabel')"
          @change="fetchOrders"
        >
          <option value="">{{ t('reports.allSourcesOption') }}</option>
          <option value="LIVE_ONLY">{{ t('reports.liveSessionsOnlyOption') }}</option>
          <optgroup
            v-if="liveSessions.length > 0"
            :label="t('reports.liveSessionsGroupLabel', { count: liveSessions.length })"
          >
            <option
              v-for="sess in liveSessions"
              :key="sess.id"
              :value="String(sess.id)"
            >
              {{ formatLiveOption(sess) }}
            </option>
          </optgroup>
        </select>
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
          <span v-if="tab.value === 'NEW' && newOrdersCount > 0" class="badge-count">
            {{ newOrdersCount }}
          </span>
        </button>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="orderStore.loading" class="state-box">
      <div class="spinner-lg"></div>
      <p>{{ t('orders.loading') }}</p>
    </div>

    <!-- Error State -->
    <div v-else-if="orderStore.error" class="state-box state-box--error">
      <p>{{ orderStore.error }}</p>
      <button class="btn btn-outline" @click="fetchOrders">{{ t('common.retry') }}</button>
    </div>

    <!-- Empty State -->
    <div v-else-if="orderStore.orders.length === 0" class="state-box">
      <ShoppingBag :size="36" class="text-muted mb-2" />
      <h2 class="empty-title">{{ t('orders.emptyTitle') }}</h2>
      <p class="empty-sub">{{ t('orders.emptySub') }}</p>
      <button class="btn btn-primary" @click="openCreateModal">
        <Plus :size="16" />
        <span>{{ t('orders.createOrder') }}</span>
      </button>
    </div>

    <!-- Orders Table -->
    <div v-else class="table-wrap">
      <table class="product-table orders-table">
        <thead>
          <tr>
            <th>{{ t('orders.colOrder') }}</th>
            <th>{{ t('orders.colCustomer') }}</th>
            <th>{{ t('orders.colItems') }}</th>
            <th>{{ t('orders.colTotal') }}</th>
            <th>{{ t('orders.colStatus') }}</th>
            <th>{{ t('orders.colReservedTime') }}</th>
            <th>{{ t('orders.colActions') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="order in orderStore.orders" :key="order.id" class="product-row">
            <td class="font-bold">
              <span class="order-id-tag">#{{ order.id }}</span>
              <div v-if="order.live_session_title" class="order-live-tag">
                <Radio :size="10" />
                <span>{{ order.live_session_title }}</span>
              </div>
            </td>
            <td class="customer-cell">
              <div class="cust-name">{{ order.customer_name }}</div>
              <div class="cust-phone" v-if="order.customer_phone">
                <Phone :size="12" class="inline-icon" />
                <span>{{ order.customer_phone }}</span>
              </div>
            </td>
            <td class="items-cell">
              <div class="item-pill-group">
                <span v-for="item in order.items" :key="item.id" class="item-pill">
                  <strong class="text-rose">{{ item.product_code }}</strong> x{{ item.quantity }}
                </span>
              </div>
            </td>
            <td class="number-cell font-bold text-total">
              ${{ Number(order.total).toFixed(2) }}
            </td>
            <td>
              <span class="status-pill" :class="`status-pill--${order.status.toLowerCase()}`">
                {{ statusLabel(order.status) }}
              </span>
            </td>
            <td class="time-cell">
              <span v-if="order.status === 'NEW' && order.reserved_until" class="countdown-tag">
                <Clock :size="12" class="inline-icon" />
                <span>{{ formatRemainingTime(order.reserved_until) }}</span>
              </span>
              <span v-else-if="order.status === 'CONFIRMED'" class="text-muted text-xs">
                {{ t('orders.confirmedLabel') }}
              </span>
              <span v-else class="text-muted text-xs">
                {{ t('common.none') }}
              </span>
            </td>
            <td class="actions-cell">
              <button
                v-if="order.status === 'NEW'"
                class="action-btn action-btn--confirm"
                :title="t('orders.confirmTitle')"
                @click="confirmOrder(order)"
              >
                <Check :size="13" />
                <span>{{ t('common.confirm') }}</span>
              </button>
              <button
                v-if="order.status === 'NEW'"
                class="action-btn action-btn--cancel"
                :title="t('orders.cancelTitle')"
                @click="cancelOrder(order)"
              >
                <X :size="13" />
                <span>{{ t('common.cancel') }}</span>
              </button>
              <button
                class="action-btn"
                :title="t('orders.viewDetailsTitle')"
                @click="viewOrderDetails(order)"
              >
                <Eye :size="13" />
                <span>{{ t('common.details') }}</span>
              </button>
              <button
                class="action-btn"
                :title="t('orders.editOrderTitle')"
                @click="openEditModal(order)"
              >
                <Edit2 :size="13" />
              </button>
              <button
                class="action-btn action-btn--danger"
                :title="t('orders.deleteOrderTitle')"
                @click="openDeleteDialog(order)"
              >
                <Trash2 :size="13" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Create Order Modal -->
    <Teleport to="body">
      <div v-if="createModal.open" class="modal-overlay" @click.self="createModal.open = false">
        <div class="modal modal--md" role="dialog">
          <div class="modal-header">
            <h2 class="modal-title">{{ t('orders.createModalTitle') }}</h2>
            <button class="modal-close" @click="createModal.open = false">✕</button>
          </div>

          <div v-if="createModal.error" class="form-error-banner">{{ createModal.error }}</div>

          <form class="modal-form" @submit.prevent="submitCreateOrder">
            <div class="form-section-title">{{ t('orders.customerInfoSection') }}</div>
            <div class="form-grid-2">
              <div class="field-group">
                <label class="field-label">{{ t('orders.customerName') }} <span class="required">*</span></label>
                <input v-model="createForm.customer.name" type="text" class="field-input" :placeholder="t('orders.customerNamePlaceholder')" required />
              </div>
              <div class="field-group">
                <label class="field-label">{{ t('orders.phoneNumber') }}</label>
                <input v-model="createForm.customer.phone" type="tel" class="field-input" :placeholder="t('orders.phonePlaceholder')" />
              </div>
            </div>
            <div class="field-group">
              <label class="field-label">{{ t('orders.deliveryAddress') }}</label>
              <input v-model="createForm.customer.address" type="text" class="field-input" :placeholder="t('orders.addressPlaceholder')" />
            </div>

            <div class="form-section-title items-header-row">
              <span>{{ t('orders.orderItemsSection') }}</span>
              <button type="button" class="btn btn-xs btn-outline" @click="addItemRow">
                <Plus :size="12" />
                <span>{{ t('orders.addProduct') }}</span>
              </button>
            </div>

            <div v-for="(item, idx) in createForm.items" :key="idx" class="item-input-row">
              <div class="item-field-product">
                <select v-model="item.product_id" class="field-input" required>
                  <option disabled value="">{{ t('orders.selectProduct') }}</option>
                  <option v-for="p in activeProducts" :key="p.id" :value="p.id">
                    {{ p.code }}{{ p.name ? ` — ${p.name}` : '' }} (${{ Number(p.price).toFixed(2) }}) [{{ t('orders.availTag', { count: p.available_quantity }) }}]
                  </option>
                </select>
              </div>
              <div class="item-field-qty">
                <input v-model.number="item.quantity" type="number" min="1" class="field-input" :placeholder="t('orders.qtyPlaceholder')" required />
              </div>
              <button
                v-if="createForm.items.length > 1"
                type="button"
                class="action-btn action-btn--cancel btn-remove-item"
                @click="removeItemRow(idx)"
              >
                ✕
              </button>
            </div>

            <div class="order-summary-box" v-if="calculatedTotal > 0">
              <span>{{ t('orders.estimatedTotal') }}</span>
              <strong class="text-rose text-lg">${{ calculatedTotal.toFixed(2) }}</strong>
            </div>

            <div class="modal-actions">
              <button type="button" class="btn btn-outline" @click="createModal.open = false">{{ t('common.cancel') }}</button>
              <button type="submit" class="btn btn-primary" :disabled="createModal.saving">
                <span v-if="createModal.saving" class="spinner-sm"></span>
                {{ createModal.saving ? t('orders.creating') : t('orders.createHoldStock') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Order Details Modal -->
    <OrderDetailsModal
      v-model="detailsModal.open"
      :order="detailsModal.order"
      @confirm="confirmOrder"
      @cancel="cancelOrder"
      @edit="openEditModal"
      @delete="openDeleteDialog"
    />

    <!-- Edit Order Modal -->
    <OrderEditModal
      v-model="editModal.open"
      :order="editModal.order"
      :saving="editModal.saving"
      :error="editModal.error"
      @save="handleSaveEditOrder"
    />

    <!-- Delete Order Confirm Dialog -->
    <AppConfirmDialog
      v-model="deleteDialog.open"
      :title="t('orders.deleteConfirmTitle', { id: deleteDialog.order?.id })"
      :message="deleteConfirmMessage"
      :confirm-text="t('orders.deleteConfirmBtn')"
      variant="danger"
      :loading="deleteDialog.deleting"
      @confirm="handleConfirmDeleteOrder"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { useOrderStore } from '../../stores/order.store';
import { useProductStore } from '../../stores/product.store';
import { useI18n } from '../../composables/useI18n';
import { useToast } from '../../composables/useToast';
import LiveService from '../../services/live.service';
import { buildDateQueryParams } from '../../utils/dateRange';
import DateRangeFilter from '../../components/ui/DateRangeFilter.vue';
import ReportExportButtons from '../../components/reports/ReportExportButtons.vue';
import OrderDetailsModal from '../../components/orders/OrderDetailsModal.vue';
import OrderEditModal from '../../components/orders/OrderEditModal.vue';
import AppConfirmDialog from '../../components/ui/AppConfirmDialog.vue';
import {
  Plus,
  Search,
  ShoppingBag,
  Phone,
  Clock,
  Check,
  X,
  Eye,
  Edit2,
  Trash2,
  Radio,
} from 'lucide-vue-next';

const orderStore = useOrderStore();
const productStore = useProductStore();
const { t } = useI18n();
const toast = useToast();

const tabs = [
  { labelKey: 'orders.tabAll', value: '' },
  { labelKey: 'orders.tabNew', value: 'NEW' },
  { labelKey: 'orders.tabConfirmed', value: 'CONFIRMED' },
  { labelKey: 'orders.tabCancelled', value: 'CANCELLED' },
];
const activeTab = ref('');
const search = ref('');
const dateFilter = ref({
  preset: 'all',
  startDate: '',
  endDate: '',
});
const liveSessions = ref([]);
const liveFilterValue = ref('');

const liveOnlyFilter = computed(() => liveFilterValue.value === 'LIVE_ONLY');
const selectedLiveSessionId = computed(() =>
  liveFilterValue.value && liveFilterValue.value !== 'LIVE_ONLY' ? Number(liveFilterValue.value) : ''
);
const selectedLiveSession = computed(() =>
  selectedLiveSessionId.value
    ? liveSessions.value.find((s) => Number(s.id) === selectedLiveSessionId.value) || null
    : null
);

function formatLiveOption(sess) {
  const prefix = sess.status === 'LIVE' ? '● ' : '';
  const title = sess.title || t('reports.liveSessionFallback', { id: sess.id });
  const timeStr = sess.started_at
    ? new Date(sess.started_at).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : `#${sess.id}`;
  return `${prefix}${title} (${timeStr} · ${sess.order_count ?? 0})`;
}

async function fetchLiveSessions() {
  try {
    const res = await LiveService.list({
      ...buildDateQueryParams(dateFilter.value),
      limit: 100,
    });
    liveSessions.value = res.sessions || [];
  } catch {
    liveSessions.value = [];
  }
}

async function handleDateFilterChange() {
  if (selectedLiveSessionId.value) {
    liveFilterValue.value = '';
  }
  await Promise.all([fetchLiveSessions(), fetchOrders()]);
}

const newOrdersCount = computed(() => orderStore.orders.filter((o) => o.status === 'NEW').length);
const activeProducts = computed(() => productStore.activeProducts);

function statusLabel(status) {
  const s = (status || '').toLowerCase();
  if (s === 'new') return t('orders.statusNew');
  if (s === 'confirmed') return t('orders.statusConfirmed');
  if (s === 'cancelled') return t('orders.statusCancelled');
  return status;
}

let debounceTimer = null;
function debouncedFetch() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(fetchOrders, 350);
}

function setTab(tabValue) {
  activeTab.value = tabValue;
  fetchOrders();
}

async function fetchOrders() {
  const params = {};
  if (selectedLiveSessionId.value) {
    params.live_session_id = selectedLiveSessionId.value;
    if (dateFilter.value.preset === 'custom' && dateFilter.value.startDate && dateFilter.value.endDate) {
      Object.assign(params, buildDateQueryParams(dateFilter.value));
    }
  } else {
    Object.assign(params, buildDateQueryParams(dateFilter.value));
    if (liveOnlyFilter.value) {
      params.live_only = 'true';
    }
  }
  if (activeTab.value) params.status = activeTab.value;
  if (search.value.trim()) params.search = search.value.trim();
  await orderStore.fetchOrders(params);
}

onMounted(async () => {
  fetchLiveSessions();
  fetchOrders();
  if (productStore.products.length === 0) {
    productStore.fetchProducts();
  }
});

async function confirmOrder(order) {
  try {
    const updated = await orderStore.confirmOrder(order.id);
    if (detailsModal.open && detailsModal.order?.id === order.id) {
      detailsModal.order = updated;
    }
  } catch (err) {
    alert(err.message || 'Failed to confirm order.');
  }
}

async function cancelOrder(order) {
  if (!confirm(t('orders.confirmCancelPrompt', { id: order.id }))) return;
  try {
    const updated = await orderStore.cancelOrder(order.id);
    if (detailsModal.open && detailsModal.order?.id === order.id) {
      detailsModal.order = updated;
    }
  } catch (err) {
    alert(err.message || 'Failed to cancel order.');
  }
}

const detailsModal = reactive({
  open: false,
  order: null,
});

async function viewOrderDetails(order) {
  try {
    const fullOrder = await orderStore.getOrderDetails(order.id);
    detailsModal.order = fullOrder;
    detailsModal.open = true;
  } catch (err) {
    toast.error(err.message || 'Failed to load order details.');
  }
}

const editModal = reactive({
  open: false,
  order: null,
  saving: false,
  error: '',
});

async function openEditModal(order) {
  editModal.error = '';
  try {
    const fullOrder = await orderStore.getOrderDetails(order.id);
    editModal.order = fullOrder;
  } catch {
    editModal.order = order;
  }
  editModal.open = true;
}

async function handleSaveEditOrder({ orderId, payload }) {
  editModal.error = '';
  editModal.saving = true;
  try {
    const updated = await orderStore.updateOrder(orderId, payload);
    editModal.open = false;
    if (detailsModal.open && detailsModal.order?.id === orderId) {
      detailsModal.order = updated;
    }
    if (activeTab.value && updated.status !== activeTab.value) {
      await fetchOrders();
    }
    productStore.fetchProducts({ status: 'ACTIVE' }).catch(() => {});
    toast.success(t('orders.toastUpdated', { id: orderId }));
  } catch (err) {
    editModal.error = err.message || t('orders.toastUpdateFailed');
  } finally {
    editModal.saving = false;
  }
}

const deleteDialog = reactive({
  open: false,
  order: null,
  deleting: false,
});

const deleteConfirmMessage = computed(() => {
  const ord = deleteDialog.order;
  if (!ord) return '';
  if (ord.status === 'CONFIRMED') {
    return t('orders.deleteConfirmConfirmed', { id: ord.id });
  }
  if (ord.status === 'NEW') {
    return t('orders.deleteConfirmNew', { id: ord.id });
  }
  return t('orders.deleteConfirmCancelled', { id: ord.id });
});

function openDeleteDialog(order) {
  deleteDialog.order = order;
  deleteDialog.open = true;
}

async function handleConfirmDeleteOrder() {
  const ord = deleteDialog.order;
  if (!ord) return;
  deleteDialog.deleting = true;
  try {
    await orderStore.deleteOrder(ord.id);
    deleteDialog.open = false;
    if (detailsModal.open && detailsModal.order?.id === ord.id) {
      detailsModal.open = false;
      detailsModal.order = null;
    }
    productStore.fetchProducts({ status: 'ACTIVE' }).catch(() => {});
    toast.success(t('orders.toastDeleted', { id: ord.id }));
  } catch (err) {
    toast.error(err.message || t('orders.toastDeleteFailed'));
  } finally {
    deleteDialog.deleting = false;
  }
}

const createModal = reactive({
  open: false,
  saving: false,
  error: '',
});

const createForm = reactive({
  customer: { name: '', phone: '', address: '' },
  items: [{ product_id: '', quantity: 1 }],
});

function openCreateModal() {
  createForm.customer.name = '';
  createForm.customer.phone = '';
  createForm.customer.address = '';
  createForm.items = [{ product_id: '', quantity: 1 }];
  createModal.error = '';
  createModal.open = true;
}

function addItemRow() {
  createForm.items.push({ product_id: '', quantity: 1 });
}

function removeItemRow(idx) {
  createForm.items.splice(idx, 1);
}

const calculatedTotal = computed(() => {
  let total = 0;
  for (const item of createForm.items) {
    if (item.product_id && item.quantity > 0) {
      const p = productStore.products.find((prod) => prod.id === item.product_id);
      if (p) total += Number(p.price) * item.quantity;
    }
  }
  return total;
});

async function submitCreateOrder() {
  createModal.error = '';
  createModal.saving = true;

  try {
    await orderStore.createOrder({
      customer: createForm.customer,
      items: createForm.items.map((i) => ({
        product_id: i.product_id,
        quantity: i.quantity,
      })),
      reservation_minutes: 10,
    });
    createModal.open = false;
  } catch (err) {
    createModal.error = err.message || 'Failed to create order.';
  } finally {
    createModal.saving = false;
  }
}

function formatRemainingTime(expiresAtStr) {
  if (!expiresAtStr) return '';
  const diffMs = new Date(expiresAtStr) - new Date();
  if (diffMs <= 0) return t('orders.expired');
  const mins = Math.floor(diffMs / 60000);
  const secs = Math.floor((diffMs % 60000) / 1000);
  return `${mins}m ${secs}s`;
}
</script>

<style scoped>
.orders-view {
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

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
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

.btn-xs { padding: 0.28rem 0.65rem; font-size: 0.75rem; }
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

.live-select-wrap {
  position: relative;
  min-width: 230px;
  max-width: 340px;
  flex: 0 1 280px;
}

.live-select-icon {
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
}

.live-filter-select {
  width: 100%;
  padding: 0.6rem 0.85rem 0.6rem 2.1rem;
  border-radius: var(--radius-md);
  border: var(--border-muted);
  background: var(--color-bg-surface);
  color: var(--color-text);
  font-size: 0.85rem;
  font-weight: 600;
  font-family: inherit;
  outline: none;
}

.live-filter-select:focus {
  border-color: var(--color-primary);
}

.order-live-tag {
  margin-top: 0.2rem;
  display: inline-flex;
  align-items: center;
  gap: 0.22rem;
  font-size: 0.68rem;
  font-weight: 600;
  color: var(--color-primary);
  background: var(--color-primary-tint);
  padding: 0.08rem 0.38rem;
  border-radius: var(--radius-sm);
  max-width: 145px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.filter-tabs { display: flex; gap: 0.35rem; flex-wrap: wrap; }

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

.badge-count {
  background: var(--color-primary);
  color: white;
  border-radius: 9999px;
  padding: 0.1rem 0.48rem;
  font-size: 0.7rem;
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

.order-id-tag {
  font-weight: 700;
  color: var(--color-primary);
  font-family: monospace;
}

.cust-name { font-weight: 600; color: var(--color-text); }
.cust-phone { font-size: 0.75rem; color: var(--color-text-muted); display: inline-flex; align-items: center; gap: 4px; }

.item-pill-group { display: flex; flex-wrap: wrap; gap: 0.3rem; }
.item-pill {
  background: var(--color-bg);
  border: var(--border-subtle);
  padding: 0.18rem 0.5rem;
  border-radius: var(--radius-full);
  font-size: 0.78rem;
  color: var(--color-text);
}

.text-rose { color: var(--color-primary); }
.text-total { color: var(--color-success); font-size: 0.95rem; font-weight: 800; font-variant-numeric: tabular-nums; }
.text-muted { color: var(--color-text-muted); }

.status-pill {
  display: inline-block;
  padding: 0.22rem 0.65rem;
  border-radius: 9999px;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
}

.status-pill--new       { background: var(--color-primary-tint); color: var(--color-primary); border: 1px solid var(--color-primary-border); }
.status-pill--confirmed { background: var(--color-success-tint); color: var(--color-success); border: 1px solid var(--color-success-border); }
.status-pill--cancelled { background: var(--color-danger-tint); color: var(--color-danger); border: 1px solid var(--color-danger-border); }

.countdown-tag {
  color: var(--color-warning);
  font-weight: 600;
  font-size: 0.78rem;
  background: var(--color-warning-tint);
  padding: 0.2rem 0.55rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-warning-border);
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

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
.action-btn--confirm { border-color: var(--color-success-border); color: var(--color-success); background: var(--color-success-tint); }
.action-btn--confirm:hover { background: #d1fae5; }
.action-btn--cancel { border-color: var(--color-danger-border); color: var(--color-danger); background: var(--color-danger-tint); }
.action-btn--cancel:hover { background: #fee2e2; }
.action-btn--danger { border-color: var(--color-danger-border); color: var(--color-danger); background: var(--color-bg-surface); }
.action-btn--danger:hover { background: var(--color-danger-tint); color: var(--color-danger); }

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
  max-width: 560px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: var(--shadow-lg);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.25rem;
}

.modal-title { font-size: 1.2rem; font-weight: 700; color: var(--color-text); margin: 0; }
.modal-close { background: transparent; border: none; color: var(--color-text-muted); font-size: 1.1rem; cursor: pointer; }

.modal-form { display: flex; flex-direction: column; gap: 0.9rem; }

.form-section-title {
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--color-text-muted);
  letter-spacing: 0.05em;
  margin-top: 0.4rem;
}

.items-header-row { display: flex; justify-content: space-between; align-items: center; }
.form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }

.item-input-row {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.item-field-product { flex: 1; }
.item-field-qty { width: 88px; }
.btn-remove-item { padding: 0.58rem 0.75rem; }

.order-summary-box {
  background: var(--color-bg);
  border: var(--border-subtle);
  padding: 0.85rem 1rem;
  border-radius: var(--radius-md);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.field-group { display: flex; flex-direction: column; gap: 0.3rem; }
.field-label { font-size: 0.82rem; font-weight: 600; color: var(--color-text); }
.required { color: var(--color-danger); }

.field-input {
  width: 100%;
  padding: 0.6rem 0.85rem;
  border-radius: var(--radius-md);
  border: var(--border-muted);
  background: var(--color-bg-surface);
  color: var(--color-text);
  font-size: 0.9rem;
  font-family: inherit;
  outline: none;
}

.field-input:focus { border-color: var(--color-primary); }

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 0.75rem;
}

.form-error-banner {
  background: var(--color-danger-tint);
  border: 1px solid var(--color-danger-border);
  color: var(--color-danger);
  border-radius: var(--radius-md);
  padding: 0.7rem 1rem;
  font-size: 0.85rem;
  margin-bottom: 1rem;
}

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
</style>
