<template>
  <Teleport to="body">
    <div v-if="modelValue" class="modal-backdrop" @click.self="close">
      <div class="modal-dialog order-details-modal" role="dialog" aria-modal="true">
        <!-- Modal Header -->
        <div class="modal-header">
          <div class="header-left">
            <div class="order-id-badge">
              <span>{{ t('orderDetails.orderTitle', { id: activeOrder?.id }) }}</span>
              <button class="btn-copy" :title="t('orderDetails.copyOrderId')" @click="copyText(String(activeOrder?.id), t('orders.colOrder'))">
                <Copy :size="13" />
              </button>
            </div>
            <span class="status-pill" :class="`status-pill--${(activeOrder?.status || 'new').toLowerCase()}`">
              {{ statusLabel(activeOrder?.status) }}
            </span>
          </div>

          <button class="modal-close-btn" :title="t('common.close')" @click="close">
            <X :size="18" />
          </button>
        </div>

        <!-- Modal Body -->
        <div class="modal-body custom-scrollbar" v-if="activeOrder">
          <!-- Reservation Alert Banner (if NEW) -->
          <div v-if="activeOrder.status === 'NEW' && activeOrder.reserved_until" class="reservation-banner">
            <div class="banner-icon">
              <Clock :size="18" class="text-amber" />
            </div>
            <div class="banner-content">
              <strong>{{ t('orderDetails.stockHoldActive') }}</strong>
              <span>{{ t('orderDetails.reservedUntil', { time: formatTime(activeOrder.reserved_until), remaining: formatRemainingTime(activeOrder.reserved_until) }) }}</span>
            </div>
          </div>

          <!-- Customer Profile & Social Identity Card -->
          <div class="section-card customer-profile-card">
            <div class="section-header">
              <div class="section-title">
                <User :size="16" class="text-primary" />
                <span>{{ t('orderDetails.customerProfile') }}</span>
              </div>
              <!-- Customer Lifetime Stats -->
              <div v-if="activeOrder.customer_stats" class="customer-stats-ribbon">
                <span class="stat-pill">
                  <ShoppingBag :size="12" />
                  <span>{{ t('orderDetails.ordersCount', { count: activeOrder.customer_stats.total_confirmed_orders }) }}</span>
                </span>
                <span class="stat-pill stat-pill--green">
                  <span>{{ t('orderDetails.spentAmount', { amount: Number(activeOrder.customer_stats.total_spent || 0).toFixed(2) }) }}</span>
                </span>
              </div>
            </div>

            <div class="customer-info-grid">
              <!-- Avatar & Name -->
              <div class="cust-avatar-col">
                <div class="cust-avatar">
                  {{ getInitials(activeOrder.customer_name) }}
                </div>
                <div class="cust-details">
                  <h3 class="cust-fullname">{{ activeOrder.customer_name || t('orderDetails.fbViewer') }}</h3>
                  <div v-if="activeOrder.facebook_user_id" class="fb-id-tag">
                    <span class="text-muted">{{ t('orderDetails.fbUserId') }}</span>
                    <code>{{ activeOrder.facebook_user_id }}</code>
                    <button class="btn-icon-sm" :title="t('orderDetails.copyFbId')" @click="copyText(activeOrder.facebook_user_id, 'Facebook User ID')">
                      <Copy :size="11" />
                    </button>
                  </div>
                </div>
              </div>

              <!-- Social Action Links -->
              <div class="cust-social-actions">
                <a
                  v-if="commentOnFacebookLink"
                  :href="commentOnFacebookLink"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn-social btn-facebook"
                >
                  <Globe :size="14" />
                  <span>{{ activeOrder.is_simulated ? t('orderDetails.openLiveFb') : t('orderDetails.viewCommentFb') }}</span>
                  <ExternalLink :size="12" />
                </a>

                <a
                  v-if="metaInboxLink"
                  :href="metaInboxLink"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn-social btn-messenger"
                >
                  <MessageSquare :size="14" />
                  <span>{{ t('orderDetails.openPageInbox') }}</span>
                  <ExternalLink :size="12" />
                </a>

                <a
                  v-else-if="activeOrder.facebook_user_id"
                  :href="messengerLink"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn-social btn-messenger"
                >
                  <MessageSquare :size="14" />
                  <span>{{ t('orderDetails.chatMessenger') }}</span>
                  <ExternalLink :size="12" />
                </a>
              </div>
            </div>

            <!-- Contact & Delivery Info -->
            <div class="contact-details-grid">
              <div class="contact-card">
                <div class="contact-card-label">
                  <Phone :size="13" class="text-muted" />
                  <span>{{ t('orderDetails.phoneNumber') }}</span>
                </div>
                <div v-if="activeOrder.customer_phone" class="contact-card-value">
                  <a :href="`tel:${activeOrder.customer_phone}`" class="phone-link">
                    {{ activeOrder.customer_phone }}
                  </a>
                  <button class="btn-copy-sm" @click="copyText(activeOrder.customer_phone, t('orderDetails.phoneNumber'))">
                    <Copy :size="12" />
                  </button>
                </div>
                <div v-else class="contact-card-empty">
                  <span class="pill-pending">{{ t('orderDetails.waitingPhone') }}</span>
                </div>
              </div>

              <div class="contact-card">
                <div class="contact-card-label">
                  <MapPin :size="13" class="text-muted" />
                  <span>{{ t('orderDetails.deliveryAddress') }}</span>
                </div>
                <div v-if="activeOrder.customer_address" class="contact-card-value">
                  <span class="address-text">{{ activeOrder.customer_address }}</span>
                  <button class="btn-copy-sm" @click="copyText(activeOrder.customer_address, t('orderDetails.deliveryAddress'))">
                    <Copy :size="12" />
                  </button>
                </div>
                <div v-else class="contact-card-empty">
                  <span class="pill-pending">{{ t('orderDetails.waitingAddress') }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Source Facebook Live Comment -->
          <div v-if="activeOrder.source_comment" class="section-card comment-provenance-card">
            <div class="section-header">
              <div class="section-title">
                <Radio :size="15" class="text-red pulse-icon" />
                <span>{{ t('orderDetails.sourceComment') }}</span>
              </div>
              <div class="provenance-tags">
                <span v-if="activeOrder.is_simulated" class="tag-badge tag-sim">
                  {{ t('orderDetails.simulatorTest') }}
                </span>
                <span v-else class="tag-badge tag-real">
                  {{ t('orderDetails.realWebhook') }}
                </span>
                <span v-if="activeOrder.live_session_title" class="live-session-tag">
                  {{ activeOrder.live_session_title }}
                </span>
              </div>
            </div>

            <div class="comment-bubble">
              <div class="comment-quote">
                <MessageSquareQuote :size="20" class="quote-icon" />
                <span class="comment-text">"{{ activeOrder.source_comment.comment_text }}"</span>
              </div>
              <div class="comment-meta">
                <span class="rule-badge">
                  <Sparkles :size="12" />
                  <span>{{ t('orderDetails.parsedCode') }} <strong>{{ activeOrder.source_comment.product_code }}</strong> {{ t('orderDetails.qtyLabel', { qty: activeOrder.source_comment.quantity }) }}</span>
                </span>
                <span class="confidence-badge">
                  {{ t('orderDetails.confidenceMatch') }}
                </span>
                <span class="comment-time">
                  {{ formatFullDate(activeOrder.source_comment.created_at) }}
                </span>
              </div>
            </div>
          </div>

          <!-- Order Items Table -->
          <div class="section-card items-card">
            <div class="section-header">
              <div class="section-title">
                <Package :size="16" class="text-primary" />
                <span>{{ t('orderDetails.orderedItems', { count: activeOrder.items?.length || 0 }) }}</span>
              </div>
            </div>

            <div class="items-table-wrap">
              <table class="items-table">
                <thead>
                  <tr>
                    <th>{{ t('orderDetails.colProduct') }}</th>
                    <th>{{ t('orderDetails.colCode') }}</th>
                    <th>{{ t('orderDetails.colUnitPrice') }}</th>
                    <th>{{ t('orderDetails.colQty') }}</th>
                    <th class="text-right">{{ t('orderDetails.colSubtotal') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in activeOrder.items" :key="item.id">
                    <td class="product-name-cell">
                      <strong>{{ item.product_name || '—' }}</strong>
                    </td>
                    <td>
                      <span class="code-pill">{{ item.product_code }}</span>
                    </td>
                    <td>${{ Number(item.unit_price || 0).toFixed(2) }}</td>
                    <td>
                      <span class="qty-pill">x{{ item.quantity }}</span>
                    </td>
                    <td class="text-right font-bold">
                      ${{ Number(item.subtotal || 0).toFixed(2) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Financial Summary -->
            <div class="financial-summary">
              <div class="summary-row">
                <span>{{ t('orderDetails.subtotal') }}</span>
                <span>${{ Number(activeOrder.subtotal || activeOrder.total || 0).toFixed(2) }}</span>
              </div>
              <div class="summary-row summary-row--total">
                <span>{{ t('orderDetails.grandTotal') }}</span>
                <span class="total-amount">${{ Number(activeOrder.total || 0).toFixed(2) }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Modal Actions Footer -->
        <div class="modal-footer">
          <div class="footer-left">
            <span class="created-time-text" v-if="activeOrder">
              {{ t('orderDetails.createdAt', { date: formatFullDate(activeOrder.created_at) }) }}
            </span>
          </div>

          <div class="footer-actions">
            <button
              v-if="allowManage && activeOrder"
              class="btn btn-outline-danger"
              :disabled="actionLoading"
              @click="handleDelete"
            >
              <Trash2 :size="14" />
              <span>{{ t('common.delete') }}</span>
            </button>

            <button
              v-if="allowManage && activeOrder"
              class="btn btn-outline"
              :disabled="actionLoading"
              @click="handleEdit"
            >
              <Edit2 :size="14" />
              <span>{{ t('common.edit') }}</span>
            </button>

            <button
              v-if="activeOrder?.status === 'NEW'"
              class="btn btn-danger"
              :disabled="actionLoading"
              @click="handleCancel"
            >
              <X :size="14" />
              <span>{{ t('orderDetails.cancelOrder') }}</span>
            </button>

            <button
              v-if="activeOrder?.status === 'NEW'"
              class="btn btn-primary"
              :disabled="actionLoading"
              @click="handleConfirm"
            >
              <span v-if="actionLoading" class="spinner-sm"></span>
              <Check v-else :size="14" />
              <span>{{ t('orderDetails.confirmAndCommit') }}</span>
            </button>

            <button class="btn btn-outline" @click="close">
              {{ t('common.close') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useToast } from '../../composables/useToast';
import { useI18n } from '../../composables/useI18n';
import {
  X,
  User,
  Phone,
  MapPin,
  Globe,
  ExternalLink,
  MessageSquare,
  MessageSquareQuote,
  Copy,
  ShoppingBag,
  Clock,
  Check,
  Package,
  Radio,
  Sparkles,
  Edit2,
  Trash2,
} from 'lucide-vue-next';

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  order: { type: Object, default: null },
  allowManage: { type: Boolean, default: true },
});

const emit = defineEmits(['update:modelValue', 'confirm', 'cancel', 'edit', 'delete']);

const toast = useToast();
const { t } = useI18n();
const actionLoading = ref(false);

const activeOrder = computed(() => {
  if (!props.order) return null;
  return props.order.order || props.order;
});

function statusLabel(status) {
  const s = (status || '').toLowerCase();
  if (s === 'new') return t('orders.statusNew');
  if (s === 'confirmed') return t('orders.statusConfirmed');
  if (s === 'cancelled') return t('orders.statusCancelled');
  return status;
}

const commentOnFacebookLink = computed(() => {
  const o = activeOrder.value;
  if (!o) return null;
  if (o.comment_facebook_url) return o.comment_facebook_url;
  if (o.source_comment?.facebook_comment_id) {
    return `https://www.facebook.com/${o.source_comment.facebook_comment_id}`;
  }
  return null;
});

const metaInboxLink = computed(() => activeOrder.value?.meta_inbox_url || null);

const messengerLink = computed(() => {
  const o = activeOrder.value;
  if (!o) return 'https://m.me';
  const pageId = o.page_info?.facebook_page_id || '';
  return pageId ? `https://m.me/${pageId}` : 'https://m.me';
});

function close() {
  emit('update:modelValue', false);
}

function handleConfirm() {
  if (activeOrder.value) emit('confirm', activeOrder.value);
}

function handleCancel() {
  if (activeOrder.value) emit('cancel', activeOrder.value);
}

function handleEdit() {
  if (activeOrder.value) emit('edit', activeOrder.value);
}

function handleDelete() {
  if (activeOrder.value) emit('delete', activeOrder.value);
}

function copyText(text, label = 'Text') {
  if (!text) return;
  navigator.clipboard.writeText(text).then(() => {
    toast.success(t('common.copied', { label }));
  }).catch(() => {
    toast.error(t('common.copyFailed'));
  });
}

function getInitials(name) {
  if (!name) return 'FB';
  const parts = name.trim().split(' ');
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.substring(0, 2).toUpperCase();
}

function formatTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatFullDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatRemainingTime(reservedUntil) {
  if (!reservedUntil) return '';
  const diff = new Date(reservedUntil).getTime() - Date.now();
  if (diff <= 0) return t('orders.expired');
  const mins = Math.floor(diff / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  return `${mins}m ${secs}s`;
}
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(41, 37, 36, 0.5);
  backdrop-filter: blur(5px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 16px;
}

.order-details-modal {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-lg);
  width: 100%;
  max-width: 680px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  box-shadow: var(--shadow-lg);
  overflow: hidden;
  animation: modalEnter 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes modalEnter {
  from { opacity: 0; transform: scale(0.96) translateY(8px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}

.modal-header {
  padding: 16px 20px;
  border-bottom: var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.header-left { display: flex; align-items: center; gap: 12px; }

.order-id-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 16px;
  font-weight: 700;
  color: var(--color-text);
}

.btn-copy, .modal-close-btn, .btn-icon-sm, .btn-copy-sm {
  background: transparent;
  border: none;
  cursor: pointer;
  color: var(--color-text-muted);
  padding: 4px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
}

.btn-copy:hover, .modal-close-btn:hover, .btn-icon-sm:hover, .btn-copy-sm:hover {
  background: var(--color-bg-elevated);
  color: var(--color-text);
}

.modal-body {
  padding: 20px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.reservation-banner {
  background: var(--color-warning-tint);
  border: 1px solid var(--color-warning-border);
  border-radius: var(--radius-md);
  padding: 12px 16px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.banner-content {
  display: flex;
  flex-direction: column;
  font-size: 13px;
  color: var(--color-warning);
}

.section-card {
  background: var(--color-bg);
  border: var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 16px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  gap: 8px;
  flex-wrap: wrap;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--color-text-muted);
}

.customer-stats-ribbon { display: flex; align-items: center; gap: 6px; }

.stat-pill {
  font-size: 11px;
  font-weight: 600;
  padding: 3px 10px;
  background: var(--color-primary-tint);
  color: var(--color-primary);
  border: 1px solid var(--color-primary-border);
  border-radius: var(--radius-full);
  display: flex;
  align-items: center;
  gap: 4px;
}

.stat-pill--green {
  background: var(--color-success-tint);
  color: var(--color-success);
  border-color: var(--color-success-border);
}

.customer-info-grid {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  padding-bottom: 14px;
  border-bottom: var(--border-subtle);
  margin-bottom: 14px;
}

.cust-avatar-col { display: flex; align-items: center; gap: 12px; }

.cust-avatar {
  width: 46px;
  height: 46px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--color-primary), #fb7185);
  color: #ffffff;
  font-weight: 700;
  font-size: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 10px rgba(225, 29, 72, 0.2);
}

.cust-details { display: flex; flex-direction: column; gap: 2px; }
.cust-fullname { font-size: 16px; font-weight: 700; color: var(--color-text); margin: 0; }
.fb-id-tag { font-size: 12px; color: var(--color-text-muted); display: flex; align-items: center; gap: 4px; }
.fb-id-tag code { background: var(--color-bg-elevated); padding: 1px 5px; border-radius: 4px; font-size: 11px; color: var(--color-text); }

.cust-social-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

.btn-social {
  padding: 7px 12px;
  border-radius: var(--radius-sm);
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: all 0.15s ease;
}

.btn-facebook { background: #1877f2; color: #ffffff; }
.btn-facebook:hover { background: #166fe5; color: #ffffff; }
.btn-messenger { background: #0084ff; color: #ffffff; }
.btn-messenger:hover { background: #0078e7; color: #ffffff; }

.contact-details-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }

.contact-card {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.contact-card-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--color-text-muted);
  display: flex;
  align-items: center;
  gap: 5px;
  text-transform: uppercase;
}

.contact-card-value { display: flex; align-items: center; justify-content: space-between; font-size: 13px; font-weight: 600; color: var(--color-text); }
.phone-link { color: var(--color-primary); text-decoration: none; }
.phone-link:hover { text-decoration: underline; }
.contact-card-empty { font-size: 12px; }
.pill-pending { color: var(--color-warning); font-style: italic; }

/* Comment Provenance */
.comment-provenance-card {
  background: var(--color-primary-tint);
  border-color: var(--color-primary-border);
}

.provenance-tags { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.tag-badge { font-size: 11px; padding: 2px 8px; border-radius: 6px; font-weight: 600; }
.tag-sim { background: var(--color-warning-tint); color: var(--color-warning); }
.tag-real { background: var(--color-success-tint); color: var(--color-success); }
.live-session-tag { font-size: 11px; background: var(--color-bg-surface); color: var(--color-primary); border: 1px solid var(--color-primary-border); padding: 2px 8px; border-radius: 6px; font-weight: 600; }

.comment-bubble {
  background: var(--color-bg-surface);
  border: 1px solid var(--color-primary-border);
  border-radius: var(--radius-md);
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.comment-quote { display: flex; align-items: flex-start; gap: 8px; }
.quote-icon { color: var(--color-primary); flex-shrink: 0; margin-top: 2px; }
.comment-text { font-size: 15px; font-weight: 700; color: var(--color-text); }

.comment-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 11px; }
.rule-badge { background: var(--color-bg-elevated); color: var(--color-text); padding: 3px 8px; border-radius: 6px; display: flex; align-items: center; gap: 4px; }
.confidence-badge { background: var(--color-success-tint); color: var(--color-success); padding: 3px 8px; border-radius: 6px; font-weight: 600; }
.comment-time { color: var(--color-text-muted); margin-left: auto; }

/* Items Table */
.items-card { background: var(--color-bg-surface); }
.items-table-wrap { border: var(--border-subtle); border-radius: var(--radius-sm); overflow: hidden; }
.items-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.items-table th { background: var(--color-bg); padding: 8px 12px; text-align: left; font-weight: 600; color: var(--color-text-muted); font-size: 12px; border-bottom: var(--border-subtle); }
.items-table td { padding: 10px 12px; border-bottom: var(--border-subtle); color: var(--color-text); }

.code-pill { background: var(--color-primary-tint); color: var(--color-primary); border: 1px solid var(--color-primary-border); font-weight: 700; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-family: monospace; }
.qty-pill { background: var(--color-bg-elevated); font-weight: 600; padding: 2px 6px; border-radius: 4px; }
.text-right { text-align: right; }

.financial-summary { display: flex; flex-direction: column; gap: 6px; padding-top: 12px; margin-top: 10px; }
.summary-row { display: flex; justify-content: space-between; font-size: 13px; color: var(--color-text-muted); }
.summary-row--total { font-size: 16px; font-weight: 800; color: var(--color-text); border-top: var(--border-subtle); padding-top: 8px; }
.total-amount { color: var(--color-primary); }

/* Modal Footer */
.modal-footer {
  padding: 14px 20px;
  background: var(--color-bg);
  border-top: var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.created-time-text { font-size: 12px; color: var(--color-text-muted); }
.footer-actions { display: flex; align-items: center; gap: 10px; margin-left: auto; flex-wrap: wrap; }

.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: var(--radius-sm);
  font-size: 13px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  border: 1px solid transparent;
  transition: all var(--transition-fast);
}

.btn-primary { background: linear-gradient(135deg, var(--color-success), var(--color-success-hover)); color: #fff; }
.btn-danger { background: var(--color-danger-tint); color: var(--color-danger); border-color: var(--color-danger-border); }
.btn-outline-danger { background: var(--color-bg-surface); color: var(--color-danger); border-color: var(--color-danger-border); }
.btn-outline-danger:hover { background: var(--color-danger-tint); }
.btn-outline { background: var(--color-bg-surface); color: var(--color-text-muted); border-color: #d6cec2; }
.btn-outline:hover { background: var(--color-bg-elevated); color: var(--color-text); }

.status-pill { padding: 3px 10px; border-radius: var(--radius-full); font-size: 11px; font-weight: 700; text-transform: uppercase; }
.status-pill--new { background: var(--color-primary-tint); color: var(--color-primary); border: 1px solid var(--color-primary-border); }
.status-pill--confirmed { background: var(--color-success-tint); color: var(--color-success); border: 1px solid var(--color-success-border); }
.status-pill--cancelled { background: var(--color-danger-tint); color: var(--color-danger); border: 1px solid var(--color-danger-border); }

.text-primary { color: var(--color-primary); }
.text-amber { color: var(--color-warning); }
.text-red { color: var(--color-danger); }
.text-muted { color: var(--color-text-muted); }

.pulse-icon { animation: pulse 1.5s infinite; }
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
</style>
