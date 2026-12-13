<template>
  <Teleport to="body">
    <div v-if="modelValue" class="modal-overlay" @click.self="close">
      <div class="modal modal--edit-order" role="dialog" aria-modal="true">
        <!-- Header -->
        <div class="modal-header">
          <div class="modal-header-title">
            <h2 class="modal-title">
              {{ t('orders.editModalTitle', { id: order?.id }) }}
            </h2>
            <span
              v-if="order?.status"
              class="status-pill"
              :class="`status-pill--${order.status.toLowerCase()}`"
            >
              {{ statusLabel(order.status) }}
            </span>
          </div>
          <button type="button" class="modal-close" :title="t('common.close')" @click="close">
            <X :size="18" />
          </button>
        </div>

        <!-- Body -->
        <div class="modal-body custom-scrollbar">
          <!-- Source Comment Reference (helps fix comment-parsing mistakes) -->
          <div v-if="order?.source_comment?.comment_text" class="source-comment-strip">
            <div class="source-comment-label">
              <MessageSquareQuote :size="14" />
              <span>{{ t('orders.editSourceCommentLabel') }}</span>
            </div>
            <p class="source-comment-text">"{{ order.source_comment.comment_text }}"</p>
          </div>

          <!-- Error Banner -->
          <div v-if="localError || error" class="form-error-banner">
            <AlertCircle :size="15" />
            <span>{{ localError || error }}</span>
          </div>

          <form id="edit-order-form" class="modal-form" @submit.prevent="handleSubmit">
            <!-- Order Status -->
            <div class="form-section">
              <div class="form-section-title">{{ t('orders.editStatusSection') }}</div>
              <div class="status-selector">
                <button
                  v-for="opt in statusOptions"
                  :key="opt.value"
                  type="button"
                  class="status-opt-btn"
                  :class="[
                    `status-opt-btn--${opt.value.toLowerCase()}`,
                    { 'status-opt-btn--active': form.status === opt.value },
                  ]"
                  @click="form.status = opt.value"
                >
                  {{ t(opt.labelKey) }}
                </button>
              </div>
              <p class="stock-impact-hint">
                <Info :size="13" />
                <span>{{ stockImpactMessage }}</span>
              </p>
            </div>

            <!-- Customer Information -->
            <div class="form-section">
              <div class="form-section-title">{{ t('orders.customerInfoSection') }}</div>
              <div class="form-grid-2">
                <div class="field-group">
                  <label class="field-label">
                    {{ t('orders.customerName') }} <span class="required">*</span>
                  </label>
                  <input
                    v-model="form.customer.name"
                    type="text"
                    class="field-input"
                    :placeholder="t('orders.customerNamePlaceholder')"
                    required
                  />
                </div>
                <div class="field-group">
                  <label class="field-label">{{ t('orders.phoneNumber') }}</label>
                  <input
                    v-model="form.customer.phone"
                    type="tel"
                    class="field-input"
                    :placeholder="t('orders.phonePlaceholder')"
                  />
                </div>
              </div>
              <div class="field-group">
                <label class="field-label">{{ t('orders.deliveryAddress') }}</label>
                <input
                  v-model="form.customer.address"
                  type="text"
                  class="field-input"
                  :placeholder="t('orders.addressPlaceholder')"
                />
              </div>
            </div>

            <!-- Order Items -->
            <div class="form-section">
              <div class="form-section-title items-header-row">
                <span>{{ t('orders.orderItemsSection') }}</span>
                <button type="button" class="btn btn-xs btn-outline" @click="addItemRow">
                  <Plus :size="12" />
                  <span>{{ t('orders.addProduct') }}</span>
                </button>
              </div>

              <div class="items-col-labels">
                <span class="col-lbl-product">{{ t('orderDetails.colProduct') }}</span>
                <span class="col-lbl-price">{{ t('orders.editUnitPrice') }}</span>
                <span class="col-lbl-qty">{{ t('orders.qtyPlaceholder') }}</span>
                <span class="col-lbl-sub">{{ t('orderDetails.colSubtotal') }}</span>
                <span class="col-lbl-act"></span>
              </div>

              <div
                v-for="(item, idx) in form.items"
                :key="item._key"
                class="item-edit-row"
              >
                <div class="item-col-product">
                  <select
                    v-model.number="item.product_id"
                    class="field-input"
                    required
                    @change="onProductChange(item)"
                  >
                    <option disabled value="">{{ t('orders.selectProduct') }}</option>
                    <option
                      v-for="p in productOptions"
                      :key="p.id"
                      :value="p.id"
                    >
                      {{ p.code }}{{ p.name ? ` — ${p.name}` : '' }} (${{ Number(p.price).toFixed(2) }}) [{{ t('orders.availTag', { count: getEffectiveAvailable(p) }) }}]{{ p.status === 'ARCHIVED' ? ` (${t('products.tabArchived')})` : '' }}
                    </option>
                  </select>
                </div>

                <div class="item-col-price">
                  <input
                    v-model.number="item.unit_price"
                    type="number"
                    min="0"
                    step="0.01"
                    class="field-input field-input--num"
                    :aria-label="t('orders.editUnitPrice')"
                    required
                  />
                </div>

                <div class="item-col-qty">
                  <input
                    v-model.number="item.quantity"
                    type="number"
                    min="1"
                    step="1"
                    class="field-input field-input--num"
                    :placeholder="t('orders.qtyPlaceholder')"
                    required
                  />
                </div>

                <div class="item-col-sub">
                  ${{ lineSubtotal(item).toFixed(2) }}
                </div>

                <div class="item-col-act">
                  <button
                    v-if="form.items.length > 1"
                    type="button"
                    class="btn-remove-row"
                    :title="t('orders.removeItem')"
                    @click="removeItemRow(idx)"
                  >
                    <Trash2 :size="14" />
                  </button>
                </div>
              </div>
            </div>

            <!-- Financial Summary -->
            <div class="order-summary-box">
              <div class="summary-left">
                <span class="summary-label">{{ t('orders.editNewTotal') }}</span>
                <span v-if="totalDelta !== 0" class="summary-delta" :class="totalDelta > 0 ? 'delta-up' : 'delta-down'">
                  {{ totalDelta > 0 ? '+' : '-' }}${{ Math.abs(totalDelta).toFixed(2) }}
                </span>
              </div>
              <div class="summary-right">
                <span v-if="previousTotal !== calculatedTotal" class="prev-total">
                  ${{ previousTotal.toFixed(2) }}
                </span>
                <strong class="new-total">${{ calculatedTotal.toFixed(2) }}</strong>
              </div>
            </div>
          </form>
        </div>

        <!-- Footer -->
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" :disabled="saving" @click="close">
            {{ t('common.cancel') }}
          </button>
          <button type="submit" form="edit-order-form" class="btn btn-primary" :disabled="saving">
            <span v-if="saving" class="spinner-sm"></span>
            <Save v-else :size="15" />
            <span>{{ saving ? t('common.saving') : t('common.saveChanges') }}</span>
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue';
import { useProductStore } from '../../stores/product.store';
import { useI18n } from '../../composables/useI18n';
import {
  X,
  Plus,
  Trash2,
  Save,
  Info,
  AlertCircle,
  MessageSquareQuote,
} from 'lucide-vue-next';

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  order: { type: Object, default: null },
  saving: { type: Boolean, default: false },
  error: { type: String, default: '' },
});

const emit = defineEmits(['update:modelValue', 'save']);

const productStore = useProductStore();
const { t } = useI18n();

const localError = ref('');
let rowSeq = 0;

const statusOptions = [
  { value: 'NEW', labelKey: 'orders.statusNew' },
  { value: 'CONFIRMED', labelKey: 'orders.statusConfirmed' },
  { value: 'CANCELLED', labelKey: 'orders.statusCancelled' },
];

const form = reactive({
  status: 'NEW',
  customer: {
    name: '',
    phone: '',
    address: '',
  },
  items: [],
});

function populateFromOrder(ord) {
  localError.value = '';
  if (!ord) return;

  form.status = ord.status || 'NEW';
  form.customer.name = ord.customer_name || '';
  form.customer.phone = ord.customer_phone || '';
  form.customer.address = ord.customer_address || '';

  const rawItems = Array.isArray(ord.items) ? ord.items : [];
  if (rawItems.length > 0) {
    form.items = rawItems.map((it) => ({
      _key: ++rowSeq,
      product_id: Number(it.product_id),
      quantity: Number(it.quantity) || 1,
      unit_price: Number(it.unit_price ?? 0),
    }));
  } else {
    form.items = [{ _key: ++rowSeq, product_id: '', quantity: 1, unit_price: 0 }];
  }
}

watch(
  () => [props.modelValue, props.order],
  ([isOpen, ord]) => {
    if (isOpen && ord) {
      populateFromOrder(ord);
      productStore.fetchProducts({ status: 'ACTIVE' }).catch(() => {});
    }
  },
  { immediate: true }
);

// Include all ACTIVE products + any archived product that already belongs to this order
const productOptions = computed(() => {
  const map = new Map();
  for (const p of productStore.activeProducts) {
    map.set(Number(p.id), {
      ...p,
      id: Number(p.id),
      available_quantity:
        p.available_quantity !== undefined
          ? Number(p.available_quantity)
          : Number(p.stock_quantity || 0) - Number(p.reserved_quantity || 0),
    });
  }

  const orderItems = Array.isArray(props.order?.items) ? props.order.items : [];
  for (const oi of orderItems) {
    const pid = Number(oi.product_id);
    if (!map.has(pid)) {
      map.set(pid, {
        id: pid,
        code: oi.product_code,
        name: oi.product_name,
        price: Number(oi.unit_price || 0),
        available_quantity: 0,
        status: 'ARCHIVED',
      });
    }
  }

  return [...map.values()].sort((a, b) => String(a.code || '').localeCompare(String(b.code || '')));
});

// Track units currently held or committed by THIS order so displayed availability is accurate
const originalOrderQtyByProduct = computed(() => {
  const qtyMap = new Map();
  if (!props.order || props.order.status === 'CANCELLED') return qtyMap;
  for (const oi of props.order.items || []) {
    const pid = Number(oi.product_id);
    qtyMap.set(pid, (qtyMap.get(pid) || 0) + Number(oi.quantity || 0));
  }
  return qtyMap;
});

function getEffectiveAvailable(product) {
  const baseAvail = Number(product.available_quantity || 0);
  const heldByThisOrder = originalOrderQtyByProduct.value.get(Number(product.id)) || 0;
  return Math.max(0, baseAvail + heldByThisOrder);
}

function onProductChange(item) {
  const found = productOptions.value.find((p) => p.id === Number(item.product_id));
  if (found) {
    item.unit_price = Number(found.price || 0);
  }
}

function addItemRow() {
  form.items.push({ _key: ++rowSeq, product_id: '', quantity: 1, unit_price: 0 });
}

function removeItemRow(idx) {
  if (form.items.length <= 1) return;
  form.items.splice(idx, 1);
}

function lineSubtotal(item) {
  const price = Number(item.unit_price);
  const qty = Number(item.quantity);
  if (!Number.isFinite(price) || !Number.isFinite(qty) || price < 0 || qty <= 0) return 0;
  return Number((price * qty).toFixed(2));
}

const previousTotal = computed(() => Number(props.order?.total || 0));

const calculatedTotal = computed(() => {
  const total = form.items.reduce((sum, item) => sum + lineSubtotal(item), 0);
  return Number(total.toFixed(2));
});

const totalDelta = computed(() => Number((calculatedTotal.value - previousTotal.value).toFixed(2)));

const stockImpactMessage = computed(() => {
  const oldStatus = props.order?.status || 'NEW';
  const nextStatus = form.status;

  if (oldStatus === 'CONFIRMED' && nextStatus === 'CANCELLED') {
    return t('orders.stockHintConfirmedToCancelled');
  }
  if (oldStatus === 'CONFIRMED' && nextStatus === 'NEW') {
    return t('orders.stockHintConfirmedToNew');
  }
  if (oldStatus !== 'CONFIRMED' && nextStatus === 'CONFIRMED') {
    return t('orders.stockHintToConfirmed');
  }
  if (oldStatus === 'CANCELLED' && nextStatus === 'NEW') {
    return t('orders.stockHintCancelledToNew');
  }
  if (nextStatus === 'CONFIRMED') {
    return t('orders.stockHintEditConfirmed');
  }
  if (nextStatus === 'NEW') {
    return t('orders.stockHintEditNew');
  }
  return t('orders.stockHintEditCancelled');
});

function statusLabel(status) {
  const s = (status || '').toLowerCase();
  if (s === 'new') return t('orders.statusNew');
  if (s === 'confirmed') return t('orders.statusConfirmed');
  if (s === 'cancelled') return t('orders.statusCancelled');
  return status;
}

function close() {
  if (props.saving) return;
  emit('update:modelValue', false);
}

function handleSubmit() {
  localError.value = '';

  const trimmedName = (form.customer.name || '').trim();
  if (!trimmedName) {
    localError.value = t('orders.errCustomerNameRequired');
    return;
  }

  if (form.items.length === 0) {
    localError.value = t('orders.errItemsRequired');
    return;
  }

  const normalizedItems = [];
  for (const item of form.items) {
    const pid = Number(item.product_id);
    const qty = Number(item.quantity);
    const price = Number(item.unit_price);

    if (!pid || !Number.isInteger(pid)) {
      localError.value = t('orders.errSelectProduct');
      return;
    }
    if (!Number.isInteger(qty) || qty <= 0) {
      localError.value = t('orders.errInvalidQty');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      localError.value = t('orders.errInvalidPrice');
      return;
    }

    normalizedItems.push({
      product_id: pid,
      quantity: qty,
      unit_price: Number(price.toFixed(2)),
    });
  }

  emit('save', {
    orderId: props.order.id,
    payload: {
      status: form.status,
      customer: {
        name: trimmedName,
        phone: (form.customer.phone || '').trim(),
        address: (form.customer.address || '').trim(),
      },
      items: normalizedItems,
    },
  });
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(41, 37, 36, 0.5);
  backdrop-filter: blur(5px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1050;
  padding: 1rem;
}

.modal--edit-order {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-xl);
  width: 100%;
  max-width: 660px;
  max-height: 92vh;
  display: flex;
  flex-direction: column;
  box-shadow: var(--shadow-lg);
  overflow: hidden;
  animation: modalEnter 0.18s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes modalEnter {
  from { opacity: 0; transform: scale(0.96) translateY(8px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}

.modal-header {
  padding: 1.15rem 1.5rem;
  border-bottom: var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.modal-header-title {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  flex-wrap: wrap;
}

.modal-title {
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--color-text);
  margin: 0;
}

.modal-close {
  background: transparent;
  border: none;
  color: var(--color-text-muted);
  cursor: pointer;
  padding: 4px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
}

.modal-close:hover {
  background: var(--color-bg-elevated);
  color: var(--color-text);
}

.modal-body {
  padding: 1.25rem 1.5rem;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.source-comment-strip {
  background: var(--color-primary-tint);
  border: 1px solid var(--color-primary-border);
  border-radius: var(--radius-md);
  padding: 0.75rem 1rem;
}

.source-comment-label {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--color-primary);
  margin-bottom: 0.25rem;
}

.source-comment-text {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--color-text);
  word-break: break-word;
}

.form-error-banner {
  background: var(--color-danger-tint);
  border: 1px solid var(--color-danger-border);
  color: var(--color-danger);
  border-radius: var(--radius-md);
  padding: 0.7rem 0.95rem;
  font-size: 0.85rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.form-section {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.form-section-title {
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--color-text-muted);
  letter-spacing: 0.05em;
}

.items-header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

/* Status segmented selector */
.status-selector {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
}

.status-opt-btn {
  padding: 0.55rem 0.75rem;
  border-radius: var(--radius-md);
  border: var(--border-subtle);
  background: var(--color-bg);
  color: var(--color-text-muted);
  font-size: 0.8rem;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
  transition: all var(--transition-fast);
  text-transform: uppercase;
}

.status-opt-btn:hover {
  background: var(--color-bg-elevated);
  color: var(--color-text);
}

.status-opt-btn--new.status-opt-btn--active {
  background: var(--color-primary-tint);
  border-color: var(--color-primary-border);
  color: var(--color-primary);
}

.status-opt-btn--confirmed.status-opt-btn--active {
  background: var(--color-success-tint);
  border-color: var(--color-success-border);
  color: var(--color-success);
}

.status-opt-btn--cancelled.status-opt-btn--active {
  background: var(--color-danger-tint);
  border-color: var(--color-danger-border);
  color: var(--color-danger);
}

.stock-impact-hint {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.78rem;
  color: var(--color-text-muted);
}

.form-grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.field-label {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--color-text);
}

.required {
  color: var(--color-danger);
}

.field-input {
  width: 100%;
  padding: 0.55rem 0.75rem;
  border-radius: var(--radius-md);
  border: var(--border-muted);
  background: var(--color-bg-surface);
  color: var(--color-text);
  font-size: 0.875rem;
  font-family: inherit;
  outline: none;
}

.field-input:focus {
  border-color: var(--color-primary);
}

.field-input--num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

/* Items grid */
.items-col-labels,
.item-edit-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 92px 72px 76px 32px;
  gap: 0.45rem;
  align-items: center;
}

.items-col-labels {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--color-text-muted);
  text-transform: uppercase;
  padding: 0 0.15rem;
}

.col-lbl-price,
.col-lbl-qty,
.col-lbl-sub {
  text-align: right;
}

.item-col-sub {
  text-align: right;
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}

.item-col-act {
  display: flex;
  justify-content: center;
}

.btn-remove-row {
  width: 30px;
  height: 30px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-danger-border);
  background: var(--color-danger-tint);
  color: var(--color-danger);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.btn-remove-row:hover {
  background: #fee2e2;
}

/* Summary Box */
.order-summary-box {
  background: var(--color-bg);
  border: var(--border-subtle);
  padding: 0.85rem 1rem;
  border-radius: var(--radius-md);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
}

.summary-left,
.summary-right {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.summary-label {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-text);
}

.summary-delta {
  font-size: 0.75rem;
  font-weight: 700;
  padding: 0.12rem 0.45rem;
  border-radius: var(--radius-full);
}

.delta-up {
  background: var(--color-success-tint);
  color: var(--color-success);
}

.delta-down {
  background: var(--color-warning-tint);
  color: var(--color-warning);
}

.prev-total {
  font-size: 0.85rem;
  color: var(--color-text-muted);
  text-decoration: line-through;
  font-variant-numeric: tabular-nums;
}

.new-total {
  font-size: 1.1rem;
  font-weight: 800;
  color: var(--color-primary);
  font-variant-numeric: tabular-nums;
}

.modal-footer {
  padding: 0.95rem 1.5rem;
  background: var(--color-bg);
  border-top: var(--border-subtle);
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 0.75rem;
}

.status-pill {
  padding: 0.18rem 0.6rem;
  border-radius: var(--radius-full);
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
}

.status-pill--new { background: var(--color-primary-tint); color: var(--color-primary); border: 1px solid var(--color-primary-border); }
.status-pill--confirmed { background: var(--color-success-tint); color: var(--color-success); border: 1px solid var(--color-success-border); }
.status-pill--cancelled { background: var(--color-danger-tint); color: var(--color-danger); border: 1px solid var(--color-danger-border); }

.btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.55rem 1.1rem;
  border-radius: var(--radius-md);
  font-size: 0.85rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  border: 1px solid transparent;
  transition: all var(--transition-fast);
}

.btn-primary {
  background: linear-gradient(135deg, var(--color-primary), var(--color-primary-hover));
  color: #ffffff;
  box-shadow: 0 4px 12px rgba(225, 29, 72, 0.22);
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(225, 29, 72, 0.28);
}

.btn-outline {
  background: var(--color-bg-surface);
  color: var(--color-text);
  border: var(--border-subtle);
}

.btn-outline:hover:not(:disabled) {
  background: var(--color-bg-elevated);
}

.btn-xs {
  padding: 0.28rem 0.65rem;
  font-size: 0.75rem;
}

.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
  transform: none !important;
}

.spinner-sm {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #ffffff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 600px) {
  .form-grid-2 {
    grid-template-columns: 1fr;
  }

  .items-col-labels {
    display: none;
  }

  .item-edit-row {
    grid-template-columns: 1fr 1fr 32px;
  }

  .item-col-product {
    grid-column: 1 / -1;
  }

  .item-col-sub {
    grid-column: 1 / 3;
    text-align: left;
  }
}
</style>
