<template>
  <div class="customers-view">
    <!-- Header -->
    <div class="page-header">
      <div>
        <h1 class="page-title font-editorial">{{ t('customers.title') }}</h1>
        <p class="page-subtitle">{{ t('customers.subtitle') }}</p>
      </div>

      <button class="btn btn-secondary" @click="fetchCustomers">
        <RefreshCw :size="15" />
        <span>{{ t('common.refresh') }}</span>
      </button>
    </div>

    <!-- Toolbar: Search -->
    <div class="toolbar">
      <div class="search-wrap">
        <Search :size="16" class="search-icon text-muted" />
        <input
          v-model="searchQuery"
          type="text"
          class="search-input"
          :placeholder="t('customers.searchPlaceholder')"
          @input="handleSearch"
        />
      </div>

      <div class="total-counter">
        {{ t('customers.totalCustomers') }} <strong>{{ customerStore.total }}</strong>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="customerStore.loading" class="state-box">
      <AppSkeleton height="55px" v-for="i in 5" :key="i" style="margin-bottom: 0.75rem;" />
    </div>

    <!-- Error State -->
    <div v-else-if="customerStore.error" class="state-box state-box--error">
      <p>{{ customerStore.error }}</p>
      <button class="btn btn-outline" @click="fetchCustomers">{{ t('common.retry') }}</button>
    </div>

    <!-- Empty State -->
    <div v-else-if="customerStore.customers.length === 0" class="state-box">
      <AppEmptyState
        :title="t('customers.emptyTitle')"
        :description="t('customers.emptyDesc')"
      />
    </div>

    <!-- Customer Table -->
    <div v-else class="table-wrap">
      <table class="app-table">
        <thead>
          <tr>
            <th>{{ t('customers.colCustomer') }}</th>
            <th>{{ t('customers.colPhone') }}</th>
            <th>{{ t('customers.colAddress') }}</th>
            <th>{{ t('customers.colFbUser') }}</th>
            <th>{{ t('customers.colOrders') }}</th>
            <th>{{ t('customers.colSpent') }}</th>
            <th>{{ t('customers.colActions') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="cust in customerStore.customers" :key="cust.id" class="table-row">
            <td>
              <div class="cust-info">
                <div class="cust-avatar">{{ (cust.name || 'C').charAt(0).toUpperCase() }}</div>
                <div>
                  <strong class="cust-name-text">{{ cust.name || t('customers.fbViewer') }}</strong>
                  <div class="cust-since">{{ t('customers.joined', { date: formatDate(cust.created_at) }) }}</div>
                </div>
              </div>
            </td>

            <td>
              <span v-if="cust.phone" class="phone-text">
                <Phone :size="12" class="inline-icon" />
                <span>{{ cust.phone }}</span>
              </span>
              <span v-else class="text-pending">{{ t('customers.pendingMessenger') }}</span>
            </td>

            <td class="addr-cell">
              <span v-if="cust.address" class="address-text">{{ cust.address }}</span>
              <span v-else class="text-pending">{{ t('customers.pendingAddress') }}</span>
            </td>

            <td>
              <code class="fb-tag">{{ (cust.facebook_user_id || '').slice(0, 16) }}…</code>
            </td>

            <td class="num-cell">
              <span class="orders-count-badge">{{ t('customers.ordersCount', { count: cust.total_orders || 0 }) }}</span>
            </td>

            <td class="num-cell font-bold text-green">
              ${{ Number(cust.total_spent || 0).toFixed(2) }}
            </td>

            <td class="actions-cell">
              <button class="btn-table btn-table--primary" @click="openDetailModal(cust)">
                <Eye :size="12" />
                <span>{{ t('customers.ordersBtn') }}</span>
              </button>
              <button class="btn-table btn-table--secondary" @click="openEditModal(cust)">
                <Edit2 :size="12" />
                <span>{{ t('common.edit') }}</span>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Customer Detail & Orders Modal -->
    <AppModal
      v-model="showDetailModal"
      :title="t('customers.detailTitle', { name: selectedCust?.name || t('common.details') })"
      size="lg"
    >
      <div class="detail-modal-body">
        <div class="cust-summary-grid">
          <div class="summary-box">
            <span class="s-label">{{ t('customers.phoneNumber') }}</span>
            <strong class="s-val">{{ selectedCust?.phone || t('customers.notProvidedYet') }}</strong>
          </div>
          <div class="summary-box">
            <span class="s-label">{{ t('customers.deliveryAddress') }}</span>
            <strong class="s-val">{{ selectedCust?.address || t('customers.notProvidedYet') }}</strong>
          </div>
          <div class="summary-box">
            <span class="s-label">{{ t('customers.fbUserId') }}</span>
            <code class="s-val">{{ selectedCust?.facebook_user_id }}</code>
          </div>
        </div>

        <div class="cust-orders-section">
          <h3 class="section-heading">{{ t('customers.orderHistory', { count: customerOrders.length }) }}</h3>

          <div v-if="loadingOrders" class="orders-loading">
            <AppSkeleton height="40px" v-for="i in 3" :key="i" style="margin-bottom: 0.5rem;" />
          </div>

          <div v-else-if="customerOrders.length === 0" class="no-orders-msg">
            <p>{{ t('customers.noPastOrders') }}</p>
          </div>

          <div v-else class="orders-table-wrap">
            <table class="app-table inner-table">
              <thead>
                <tr>
                  <th>{{ t('customers.colOrderNum') }}</th>
                  <th>{{ t('customers.colDate') }}</th>
                  <th>{{ t('customers.colStatus') }}</th>
                  <th>{{ t('customers.colItems') }}</th>
                  <th>{{ t('customers.colTotal') }}</th>
                  <th>{{ t('common.actions') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="ord in customerOrders" :key="ord.id">
                  <td><strong>#{{ ord.id }}</strong></td>
                  <td>{{ formatDate(ord.created_at) }}</td>
                  <td>
                    <OrderStatusBadge :status="ord.status" />
                  </td>
                  <td>
                    <span v-for="item in ord.items" :key="item.id" class="item-tag">
                      {{ item.product_code }} x{{ item.quantity }}
                    </span>
                  </td>
                  <td class="font-bold">${{ Number(ord.total).toFixed(2) }}</td>
                  <td>
                    <div class="order-row-actions">
                      <button
                        type="button"
                        class="btn-table btn-table--secondary"
                        :title="t('orders.viewDetailsTitle')"
                        @click="openOrderDetails(ord)"
                      >
                        <Eye :size="12" />
                      </button>
                      <button
                        type="button"
                        class="btn-table btn-table--secondary"
                        :title="t('orders.editOrderTitle')"
                        @click="openEditOrderModal(ord)"
                      >
                        <Edit2 :size="12" />
                      </button>
                      <button
                        type="button"
                        class="btn-table btn-table--danger"
                        :title="t('orders.deleteOrderTitle')"
                        @click="openDeleteOrderDialog(ord)"
                      >
                        <Trash2 :size="12" />
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <template #footer>
        <AppButton variant="secondary" @click="showDetailModal = false">{{ t('common.close') }}</AppButton>
      </template>
    </AppModal>

    <!-- Edit Customer Modal -->
    <AppModal
      v-model="showEditModal"
      :title="t('customers.editTitle', { name: selectedCust?.name || '' })"
      size="sm"
    >
      <form id="edit-cust-form" @submit.prevent="handleEditSubmit">
        <div class="form-group">
          <label class="form-label">{{ t('customers.customerName') }}</label>
          <input
            v-model="editForm.name"
            type="text"
            class="form-input"
            required
            :placeholder="t('customers.fullNamePlaceholder')"
          />
        </div>

        <div class="form-group">
          <label class="form-label">{{ t('customers.phoneNumber') }}</label>
          <input
            v-model="editForm.phone"
            type="text"
            class="form-input"
            :placeholder="t('orders.phonePlaceholder')"
          />
        </div>

        <div class="form-group">
          <label class="form-label">{{ t('customers.deliveryAddress') }}</label>
          <textarea
            v-model="editForm.address"
            class="form-textarea"
            rows="3"
            :placeholder="t('customers.addressTextareaPlaceholder')"
          ></textarea>
        </div>

        <div class="modal-actions">
          <AppButton variant="secondary" @click="showEditModal = false">{{ t('common.cancel') }}</AppButton>
          <AppButton variant="primary" :loading="saving" type="submit">{{ t('common.saveChanges') }}</AppButton>
        </div>
      </form>
    </AppModal>

    <!-- Order Details Modal -->
    <OrderDetailsModal
      v-model="orderDetailsModal.open"
      :order="orderDetailsModal.order"
      @confirm="handleOrderConfirm"
      @cancel="handleOrderCancel"
      @edit="openEditOrderModal"
      @delete="openDeleteOrderDialog"
    />

    <!-- Edit Order Modal -->
    <OrderEditModal
      v-model="orderEditModal.open"
      :order="orderEditModal.order"
      :saving="orderEditModal.saving"
      :error="orderEditModal.error"
      @save="handleSaveCustomerOrder"
    />

    <!-- Delete Order Confirm Dialog -->
    <AppConfirmDialog
      v-model="orderDeleteDialog.open"
      :title="t('orders.deleteConfirmTitle', { id: orderDeleteDialog.order?.id })"
      :message="deleteOrderConfirmMessage"
      :confirm-text="t('orders.deleteConfirmBtn')"
      variant="danger"
      :loading="orderDeleteDialog.deleting"
      @confirm="handleConfirmDeleteCustomerOrder"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { useCustomerStore } from '../../stores/customer.store';
import { useOrderStore } from '../../stores/order.store';
import { useToast } from '../../composables/useToast';
import { useI18n } from '../../composables/useI18n';
import OrderStatusBadge from '../../components/orders/OrderStatusBadge.vue';
import OrderDetailsModal from '../../components/orders/OrderDetailsModal.vue';
import OrderEditModal from '../../components/orders/OrderEditModal.vue';
import AppModal from '../../components/ui/AppModal.vue';
import AppButton from '../../components/ui/AppButton.vue';
import AppConfirmDialog from '../../components/ui/AppConfirmDialog.vue';
import AppEmptyState from '../../components/ui/AppEmptyState.vue';
import AppSkeleton from '../../components/ui/AppSkeleton.vue';
import {
  RefreshCw,
  Search,
  Phone,
  Eye,
  Edit2,
  Trash2,
} from 'lucide-vue-next';

const customerStore = useCustomerStore();
const orderStore = useOrderStore();
const toast = useToast();
const { t } = useI18n();

const searchQuery = ref('');
let searchTimer = null;

const selectedCust = ref(null);
const showDetailModal = ref(false);
const showEditModal = ref(false);

const customerOrders = ref([]);
const loadingOrders = ref(false);

const editForm = ref({ name: '', phone: '', address: '' });
const saving = ref(false);

onMounted(() => {
  fetchCustomers();
});

async function fetchCustomers() {
  await customerStore.fetchCustomers({ search: searchQuery.value });
}

function handleSearch() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    fetchCustomers();
  }, 350);
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

async function openDetailModal(cust) {
  selectedCust.value = cust;
  showDetailModal.value = true;
  loadingOrders.value = true;
  try {
    customerOrders.value = await customerStore.fetchCustomerOrders(cust.id);
  } catch {
    toast.error(t('customers.toastOrdersFailed'));
  } finally {
    loadingOrders.value = false;
  }
}

function openEditModal(cust) {
  selectedCust.value = cust;
  editForm.value = {
    name: cust.name || '',
    phone: cust.phone || '',
    address: cust.address || '',
  };
  showEditModal.value = true;
}

async function handleEditSubmit() {
  if (!selectedCust.value) return;
  saving.value = true;
  try {
    await customerStore.updateCustomer(selectedCust.value.id, editForm.value);
    showEditModal.value = false;
    toast.success(t('customers.toastUpdated'));
  } catch (err) {
    toast.error(err.message || t('customers.toastUpdateFailed'));
  } finally {
    saving.value = false;
  }
}

const orderDetailsModal = reactive({
  open: false,
  order: null,
});

const orderEditModal = reactive({
  open: false,
  order: null,
  saving: false,
  error: '',
});

const orderDeleteDialog = reactive({
  open: false,
  order: null,
  deleting: false,
});

const deleteOrderConfirmMessage = computed(() => {
  const ord = orderDeleteDialog.order;
  if (!ord) return '';
  if (ord.status === 'CONFIRMED') return t('orders.deleteConfirmConfirmed', { id: ord.id });
  if (ord.status === 'NEW') return t('orders.deleteConfirmNew', { id: ord.id });
  return t('orders.deleteConfirmCancelled', { id: ord.id });
});

async function refreshSelectedCustomerOrders() {
  if (!selectedCust.value) return;
  try {
    customerOrders.value = await customerStore.fetchCustomerOrders(selectedCust.value.id);
    await fetchCustomers();
    const updatedCust = customerStore.customers.find((c) => c.id === selectedCust.value.id);
    if (updatedCust) selectedCust.value = updatedCust;
  } catch {
    // Non-blocking
  }
}

async function openOrderDetails(ord) {
  try {
    orderDetailsModal.order = await orderStore.getOrderDetails(ord.id);
    orderDetailsModal.open = true;
  } catch (err) {
    toast.error(err.message || 'Failed to load order details.');
  }
}

async function handleOrderConfirm(ord) {
  try {
    orderDetailsModal.order = await orderStore.confirmOrder(ord.id);
    await refreshSelectedCustomerOrders();
  } catch (err) {
    toast.error(err.message || 'Failed to confirm order.');
  }
}

async function handleOrderCancel(ord) {
  if (!confirm(t('orders.confirmCancelPrompt', { id: ord.id }))) return;
  try {
    orderDetailsModal.order = await orderStore.cancelOrder(ord.id);
    await refreshSelectedCustomerOrders();
  } catch (err) {
    toast.error(err.message || 'Failed to cancel order.');
  }
}

async function openEditOrderModal(ord) {
  orderEditModal.error = '';
  try {
    orderEditModal.order = await orderStore.getOrderDetails(ord.id);
  } catch {
    orderEditModal.order = ord;
  }
  orderEditModal.open = true;
}

async function handleSaveCustomerOrder({ orderId, payload }) {
  orderEditModal.error = '';
  orderEditModal.saving = true;
  try {
    const updated = await orderStore.updateOrder(orderId, payload);
    orderEditModal.open = false;
    if (orderDetailsModal.open && orderDetailsModal.order?.id === orderId) {
      orderDetailsModal.order = updated;
    }
    await refreshSelectedCustomerOrders();
    toast.success(t('orders.toastUpdated', { id: orderId }));
  } catch (err) {
    orderEditModal.error = err.message || t('orders.toastUpdateFailed');
  } finally {
    orderEditModal.saving = false;
  }
}

function openDeleteOrderDialog(ord) {
  orderDeleteDialog.order = ord;
  orderDeleteDialog.open = true;
}

async function handleConfirmDeleteCustomerOrder() {
  const ord = orderDeleteDialog.order;
  if (!ord) return;
  orderDeleteDialog.deleting = true;
  try {
    await orderStore.deleteOrder(ord.id);
    orderDeleteDialog.open = false;
    if (orderDetailsModal.open && orderDetailsModal.order?.id === ord.id) {
      orderDetailsModal.open = false;
      orderDetailsModal.order = null;
    }
    await refreshSelectedCustomerOrders();
    toast.success(t('orders.toastDeleted', { id: ord.id }));
  } catch (err) {
    toast.error(err.message || t('orders.toastDeleteFailed'));
  } finally {
    orderDeleteDialog.deleting = false;
  }
}
</script>

<style scoped>
.customers-view {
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

.total-counter {
  font-size: 0.85rem;
  color: var(--color-text-muted);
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

.cust-info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.cust-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--color-primary-tint);
  color: var(--color-primary);
  border: 1px solid var(--color-primary-border);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 0.85rem;
  flex-shrink: 0;
}

.cust-name-text { color: var(--color-text); }
.cust-since { font-size: 0.75rem; color: var(--color-text-faint); }
.phone-text { color: var(--color-primary); font-weight: 600; display: inline-flex; align-items: center; gap: 4px; }
.text-pending { font-size: 0.75rem; color: var(--color-warning); font-style: italic; }

.addr-cell { max-width: 220px; }
.address-text {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: 0.825rem;
  color: var(--color-text-muted);
}

.fb-tag {
  font-size: 0.75rem;
  padding: 0.2rem 0.45rem;
  background: var(--color-bg-elevated);
  border-radius: 4px;
  color: var(--color-text-muted);
}

.orders-count-badge {
  font-size: 0.75rem;
  font-weight: 700;
  padding: 0.2rem 0.55rem;
  border-radius: var(--radius-full);
  background: var(--color-primary-tint);
  color: var(--color-primary);
  border: 1px solid var(--color-primary-border);
}

.actions-cell { display: flex; gap: 0.4rem; }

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

.btn-table--danger {
  background: var(--color-bg-surface);
  border-color: var(--color-danger-border);
  color: var(--color-danger);
}
.btn-table--danger:hover { background: var(--color-danger-tint); }

.order-row-actions {
  display: flex;
  align-items: center;
  gap: 0.35rem;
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

.detail-modal-body { display: flex; flex-direction: column; gap: 1.5rem; }

.cust-summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 0.75rem;
}

.summary-box {
  background: var(--color-bg);
  border: var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 0.75rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.s-label { font-size: 0.7rem; text-transform: uppercase; color: var(--color-text-muted); font-weight: 700; }
.s-val { font-size: 0.85rem; color: var(--color-text); }
.section-heading { font-size: 1rem; font-weight: 700; color: var(--color-text); margin: 0 0 0.75rem; }

.orders-table-wrap {
  border: var(--border-subtle);
  border-radius: var(--radius-md);
  overflow: hidden;
  background: var(--color-bg-surface);
}

.inner-table th { background: var(--color-bg); }
.item-tag { display: inline-block; margin-right: 0.35rem; font-size: 0.78rem; padding: 0.12rem 0.4rem; background: var(--color-bg-elevated); border-radius: 4px; }

.form-group { margin-bottom: 1.25rem; }
.form-label { display: block; font-size: 0.85rem; font-weight: 600; color: var(--color-text); margin-bottom: 0.4rem; }
.form-input, .form-textarea {
  width: 100%;
  padding: 0.65rem 0.9rem;
  border-radius: var(--radius-md);
  background: var(--color-bg-surface);
  border: var(--border-muted);
  color: var(--color-text);
  font-family: inherit;
  font-size: 0.9rem;
}
.form-input:focus, .form-textarea:focus { outline: none; border-color: var(--color-primary); }

.modal-actions { display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 1.25rem; }

.text-green { color: var(--color-success); }
.font-bold { font-weight: 700; }
</style>
