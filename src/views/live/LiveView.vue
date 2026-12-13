<template>
  <div class="live-control-view">
    <!-- Live Broadcast Header Status Bar (Velvet Boutique Editorial) -->
    <div class="live-status-bar" :class="{ 'live-status-bar--active': liveStore.isLive }">
      <div class="status-bar__left">
        <div class="live-status-pill" :class="liveStore.isLive ? 'pill-live' : 'pill-offline'">
          <span class="pulse-indicator"></span>
          <Radio :size="14" />
          <span>{{ liveStore.isLive ? t('live.liveNow') : t('live.offline') }}</span>
        </div>

        <div class="live-title-wrap">
          <h1 class="live-title font-editorial">
            {{ liveStore.activeSession?.title || t('live.titleDefault') }}
          </h1>
          <span class="live-page-sub">
            <img
              v-if="activePagePictureUrl"
              :src="activePagePictureUrl"
              :alt="liveStore.activeSession?.page_name || 'Facebook Page'"
              referrerpolicy="no-referrer"
              class="live-page-avatar"
              @error="livePageAvatarBroken = true"
            />
            <Tv v-else :size="14" class="inline-icon" />
            <span>{{ t('live.pageLabel') }} <strong>{{ liveStore.activeSession?.page_name || t('live.noPageConnected') }}</strong></span>
            <span v-if="liveStore.activeSession?.started_at" class="live-started-at">
              · {{ t('live.startedAt', { time: formatTime(liveStore.activeSession.started_at) }) }}
            </span>
          </span>
        </div>
      </div>

      <!-- Quick Metrics Ribbon -->
      <div v-if="liveStore.isLive" class="live-metrics-ribbon">
        <div class="ribbon-metric">
          <span class="ribbon-label">{{ t('live.totalOrders') }}</span>
          <span class="ribbon-val text-primary">{{ liveStore.stats.orderCount }}</span>
        </div>
        <div class="ribbon-divider"></div>
        <div class="ribbon-metric">
          <span class="ribbon-label">{{ t('live.confirmedRevenue') }}</span>
          <span class="ribbon-val text-green">${{ Number(liveStore.stats.confirmedRevenue || 0).toFixed(2) }}</span>
        </div>
        <div class="ribbon-divider"></div>
        <div class="ribbon-metric">
          <span class="ribbon-label">{{ t('live.comments') }}</span>
          <span class="ribbon-val text-gold">{{ Math.max(liveStore.stats.commentCount, liveStore.recentComments.length) }}</span>
        </div>
      </div>

      <!-- Live Controls (Start / End) -->
      <div class="status-bar__actions">
        <div v-if="liveStore.isLive" class="quick-automation-pill">
          <Zap :size="13" class="text-primary" />
          <label for="quick-auto-confirm" class="quick-automation-label">
            {{ t('live.autoConfirmQuickLabel') }}
          </label>
          <select
            id="quick-auto-confirm"
            v-model="autoConfirmMode"
            class="quick-automation-select"
            :disabled="autoConfirmSaving"
            @change="handleQuickAutoConfirmChange"
          >
            <option value="OFF">{{ t('live.autoConfirmOffShort') }}</option>
            <option value="IMMEDIATE">{{ t('live.autoConfirmImmediateShort') }}</option>
            <option value="WHEN_DETAILS_READY">{{ t('live.autoConfirmReadyShort') }}</option>
          </select>
        </div>

        <button
          v-if="!liveStore.isLive"
          id="btn-start-live"
          class="btn btn-start-live"
          @click="openStartLiveModal"
        >
          <Radio :size="16" />
          <span>{{ t('live.startBroadcast') }}</span>
        </button>
        <button
          v-else
          id="btn-end-live"
          class="btn btn-end-live"
          @click="showEndLiveConfirm = true"
        >
          <Square :size="14" />
          <span>{{ t('live.endBroadcast') }}</span>
        </button>
      </div>
    </div>

    <!-- Offline Empty Banner -->
    <div v-if="!liveStore.isLive" class="offline-hero">
      <div class="offline-icon-box">
        <Radio :size="44" class="text-primary" />
      </div>
      <h2 class="offline-title font-editorial">{{ t('live.offlineTitle') }}</h2>
      <p class="offline-desc">{{ t('live.offlineDesc') }}</p>
      <button class="btn btn-primary btn-lg" @click="openStartLiveModal">
        <Radio :size="18" />
        <span>{{ t('live.startNewSession') }}</span>
      </button>
    </div>

    <!-- Live Grid (Video Preview + Orders Feed + Stock & Comments) -->
    <div v-else class="live-grid" :class="{ 'live-grid--preview-hidden': previewHidden }">
      <LiveVideoPreview
        :key="liveStore.activeSession.id"
        :session="liveStore.activeSession"
        :collapsed="previewHidden"
        class="preview-column"
        @toggle="previewHidden = !previewHidden"
      />

      <!-- Column 1: Live Orders Queue -->
      <div class="live-column orders-column">
        <div class="column-header">
          <div class="header-title-wrap">
            <h2 class="column-title">
              <ShoppingBag :size="18" class="title-icon text-primary" />
              <span>{{ t('live.ordersFeedTitle') }}</span>
            </h2>
            <span class="badge-counter" :class="{ 'badge-counter--active': liveStore.newOrders.length > 0 }">
              {{ t('live.pendingBadge', { count: liveStore.newOrders.length }) }}
            </span>
          </div>

          <div class="orders-tab-filter">
            <button
              class="tab-btn"
              :class="{ 'tab-btn--active': orderFilter === 'ALL' }"
              @click="orderFilter = 'ALL'"
            >
              {{ t('live.filterAll', { count: liveStore.liveOrders.length }) }}
            </button>
            <button
              class="tab-btn"
              :class="{ 'tab-btn--active': orderFilter === 'NEW' }"
              @click="orderFilter = 'NEW'"
            >
              {{ t('live.filterNew', { count: liveStore.newOrders.length }) }}
            </button>
          </div>
        </div>

        <!-- Per-Session Export Strip -->
        <div v-if="liveStore.activeSession?.id" class="live-export-strip">
          <ReportExportButtons
            compact
            :live-session-id="liveStore.activeSession.id"
            :live-session-title="liveStore.activeSession.title || ''"
          />
          <RouterLink
            :to="{ path: '/reports', query: { live_session_id: String(liveStore.activeSession.id) } }"
            class="live-report-link"
          >
            {{ t('live.openSessionReport') }}
          </RouterLink>
        </div>

        <!-- Orders List -->
        <div class="live-orders-scroll">
          <div v-if="filteredOrders.length === 0" class="empty-orders-box">
            <Clock :size="32" class="text-muted" />
            <p>{{ t('live.waitingOrders') }}</p>
            <small>{{ t('live.waitingOrdersHint') }}</small>
          </div>

          <div
            v-for="order in filteredOrders"
            :key="order.id"
            class="live-order-card"
            :class="`live-order-card--${order.status.toLowerCase()}`"
          >
            <div class="order-card-top">
              <div class="order-id-group">
                <span class="order-number">#{{ order.id }}</span>
                <OrderStatusBadge :status="order.status" />
              </div>
              <div class="order-top-right">
                <span class="order-total">${{ Number(order.total).toFixed(2) }}</span>
                <button
                  class="btn-icon-view"
                  :title="t('orders.editOrderTitle')"
                  @click.stop="openEditOrder(order)"
                >
                  <Edit2 :size="14" />
                </button>
                <button
                  class="btn-icon-view btn-icon-view--danger"
                  :title="t('orders.deleteOrderTitle')"
                  @click.stop="openDeleteOrder(order)"
                >
                  <Trash2 :size="14" />
                </button>
                <button
                  class="btn-icon-view"
                  :title="t('orderDetails.customerProfile')"
                  @click.stop="openOrderDetails(order)"
                >
                  <Eye :size="14" />
                </button>
              </div>
            </div>

            <!-- Customer Details -->
            <div class="order-customer-row order-customer-row--clickable" @click="openOrderDetails(order)">
              <div class="customer-name">
                <User :size="14" class="inline-icon text-muted" />
                <strong>{{ order.customer_name }}</strong>
              </div>
              <div v-if="order.customer_phone" class="customer-phone">
                <Phone :size="13" class="inline-icon" />
                <span>{{ order.customer_phone }}</span>
              </div>
              <div v-else class="customer-pending-tag">
                <MessageSquare :size="13" class="inline-icon" />
                <span>{{ t('live.waitingPhoneMessenger') }}</span>
              </div>
            </div>

            <!-- Items -->
            <div class="order-items-row" @click="openOrderDetails(order)">
              <span
                v-for="item in order.items"
                :key="item.id"
                class="order-item-chip"
              >
                <span class="item-swatch"></span>
                <strong>{{ item.product_code }}</strong> × {{ item.quantity }}
              </span>
            </div>

            <!-- Action Buttons for NEW orders -->
            <div v-if="order.status === 'NEW'" class="order-actions-row">
              <button
                class="btn-action btn-action--confirm"
                :disabled="actionLoadingId === order.id"
                @click="handleConfirmOrder(order.id)"
              >
                <span v-if="actionLoadingId === order.id" class="btn-spinner-sm"></span>
                <span v-else class="btn-flex">
                  <Check :size="14" />
                  <span>{{ t('live.confirmOrder') }}</span>
                </span>
              </button>

              <button
                class="btn-action btn-action--cancel"
                :disabled="actionLoadingId === order.id"
                @click="handleCancelOrder(order.id)"
              >
                <X :size="14" />
                <span>{{ t('common.cancel') }}</span>
              </button>

              <button
                class="btn-action btn-action--details"
                :title="t('common.details')"
                @click="openOrderDetails(order)"
              >
                <Eye :size="14" />
                <span>{{ t('common.details') }}</span>
              </button>
            </div>

            <div v-else-if="order.status === 'CONFIRMED'" class="order-confirmed-note">
              <Check :size="13" class="inline-icon" />
              <span>{{ t('live.stockCommitted') }}</span>
            </div>
            <div v-else-if="order.status === 'CANCELLED'" class="order-cancelled-note">
              {{ t('live.stockReleased') }}
            </div>
          </div>
        </div>
      </div>

      <!-- Column 2: Live Stock + Comments Stream -->
      <div class="live-column side-column">
        <!-- Live Stock Availability -->
        <div class="stock-panel">
          <div class="column-header">
            <h2 class="column-title">
              <Package :size="18" class="title-icon text-primary" />
              <span>{{ t('live.realtimeInventory') }}</span>
            </h2>
            <RouterLink to="/stock" class="stock-link">{{ t('live.fullInventory') }}</RouterLink>
          </div>

          <div class="stock-list-scroll">
            <div
              v-for="prod in liveStore.lowStockProducts"
              :key="prod.id"
              class="stock-row"
            >
              <div class="stock-prod-info">
                <span class="stock-code">{{ prod.code }}</span>
                <span v-if="prod.name" class="stock-name">{{ prod.name }}</span>
              </div>
              <StockIndicator :available="prod.available_quantity" />
            </div>

            <div v-if="liveStore.lowStockProducts.length === 0" class="stock-empty">
              <p>{{ t('live.healthyStockHint') }}</p>
            </div>
          </div>
        </div>

        <!-- Live Comments Feed & Simulation Bar -->
        <div class="comments-panel">
          <div class="column-header">
            <h2 class="column-title">
              <MessageSquare :size="18" class="title-icon text-primary" />
              <span>{{ t('live.commentsStreamTitle') }}</span>
            </h2>
            <span class="comment-count-badge">{{ t('live.commentsCount', { count: liveStore.recentComments.length }) }}</span>
          </div>

          <div
            v-if="liveStore.commentsDelivery"
            class="comment-delivery"
            :class="{ 'comment-delivery--warning': liveStore.commentsDelivery.status !== 'CONNECTED' }"
            role="status"
          >
            <p>{{ liveStore.commentsDelivery.message }}</p>
            <div class="comment-delivery-actions">
              <RouterLink
                v-if="['RECONNECT_REQUIRED', 'PERMISSION_REQUIRED', 'SUBSCRIPTION_REQUIRED'].includes(liveStore.commentsDelivery.status)"
                to="/facebook"
              >
                {{ t('live.reconnectPage') }}
              </RouterLink>
              <button
                type="button"
                :disabled="liveStore.commentsLoading"
                @click="liveStore.fetchLiveComments(liveStore.activeSession.id)"
              >
                {{ liveStore.commentsLoading ? t('live.checking') : t('live.refreshComments') }}
              </button>
            </div>
          </div>

          <!-- Buying vs Question Filter Tabs -->
          <div class="comment-filter-tabs">
            <button
              type="button"
              class="comment-filter-tab"
              :class="{ 'comment-filter-tab--active': commentFilter === 'ALL' }"
              @click="commentFilter = 'ALL'"
            >
              {{ t('live.commentFilterAll', { count: commentBreakdown.total }) }}
            </button>
            <button
              type="button"
              class="comment-filter-tab comment-filter-tab--buy"
              :class="{ 'comment-filter-tab--active': commentFilter === 'BUY' }"
              @click="commentFilter = 'BUY'"
            >
              {{ t('live.commentFilterBuying', { count: commentBreakdown.buying }) }}
            </button>
            <button
              type="button"
              class="comment-filter-tab comment-filter-tab--question"
              :class="{ 'comment-filter-tab--active': commentFilter === 'QUESTION' }"
              @click="commentFilter = 'QUESTION'"
            >
              {{ t('live.commentFilterQuestions', { count: commentBreakdown.question }) }}
            </button>
            <button
              type="button"
              class="comment-filter-tab"
              :class="{ 'comment-filter-tab--active': commentFilter === 'OTHER' }"
              @click="commentFilter = 'OTHER'"
            >
              {{ t('live.commentFilterOther', { count: commentBreakdown.other }) }}
            </button>
          </div>

          <!-- Comments List -->
          <div class="comments-stream-scroll">
            <div v-if="liveStore.recentComments.length === 0" class="no-comments">
              <MessageSquare :size="28" class="text-muted" />
              <p>{{ liveStore.commentsLoading ? t('live.checkingComments') : t('live.noCommentsYet') }}</p>
            </div>

            <div
              v-if="liveStore.recentComments.length > 0 && filteredComments.length === 0"
              class="no-comments"
            >
              {{ t('live.noFilteredComments', { filter: commentFilter }) }}
            </div>

            <div
              v-for="comment in filteredComments"
              :key="comment.id"
              class="comment-bubble"
              :class="`comment-bubble--${(comment.intent || 'unknown').toLowerCase()}`"
            >
              <div class="comment-head">
                <span class="commenter-name">
                  {{ formatCommenterName(comment) }}
                </span>
                <div class="comment-badges">
                  <span v-if="comment.product_code" class="comment-product-tag">
                    {{ comment.product_code }}<template v-if="comment.quantity"> × {{ comment.quantity }}</template>
                  </span>
                  <span class="intent-pill" :class="`intent-pill--${(comment.intent || 'unknown').toLowerCase()}`">
                    {{ formatIntentLabel(comment.intent, comment.source) }}
                  </span>
                </div>
              </div>
              <p class="comment-text">"{{ comment.comment_text }}"</p>
            </div>
          </div>

          <!-- Simulation Bar -->
          <form class="simulation-form" @submit.prevent="handleSimulateComment">
            <div class="sim-label">
              <Zap :size="13" class="inline-icon" />
              <span>{{ t('live.simTitle') }}</span>
            </div>
            <div class="sim-input-row">
              <input
                v-model="simCommentText"
                type="text"
                class="sim-input"
                :placeholder="t('live.simPlaceholder')"
                required
              />
              <button type="submit" class="btn-sim" :disabled="simulating">
                <Send :size="14" v-if="!simulating" />
                <span>{{ simulating ? '…' : t('live.send') }}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Start Live Modal -->
    <AppModal
      v-model="showStartModal"
      :title="t('live.startModalTitle')"
      size="md"
    >
      <form id="start-live-form" @submit.prevent="handleStartLive">
        <div class="form-group">
          <label class="form-label">{{ t('live.broadcastTitle') }}</label>
          <input
            v-model="startForm.title"
            type="text"
            class="form-input"
            :placeholder="t('live.broadcastPlaceholder')"
            required
          />
        </div>

        <div class="form-group">
          <label class="form-label">{{ t('live.facebookPage') }}</label>
          <select v-model="startForm.facebookPageId" class="form-select" required>
            <option value="" disabled>{{ t('live.selectPage') }}</option>
            <option
              v-for="page in facebookStore.pages"
              :key="page.id"
              :value="page.id"
            >
              {{ page.page_name }} (ID: {{ page.facebook_page_id }})
            </option>
          </select>
          <small v-if="facebookStore.pages.length === 0" class="form-help">
            {{ t('live.noPagesAutoHint') }}
          </small>
        </div>
        <div class="form-group">
          <label for="start-video-url" class="form-label">
            {{ t('live.videoLinkLabel') }} <span class="text-muted">({{ t('common.optional') }})</span>
          </label>
          <input
            id="start-video-url"
            v-model="startForm.facebookVideoUrl"
            type="text"
            class="form-input"
            maxlength="2048"
            :placeholder="t('live.videoLinkPlaceholder')"
            aria-describedby="start-video-help"
          />
          <small id="start-video-help" class="form-help">{{ t('live.videoLinkHelp') }}</small>
        </div>
      </form>

      <template #footer>
        <AppButton variant="secondary" @click="showStartModal = false">
          {{ t('common.cancel') }}
        </AppButton>
        <AppButton
          variant="primary"
          :loading="liveStore.loading"
          form="start-live-form"
          type="submit"
        >
          <Radio :size="16" />
          <span>{{ t('live.goLiveNow') }}</span>
        </AppButton>
      </template>
    </AppModal>

    <!-- End Live Confirm Dialog -->
    <AppConfirmDialog
      v-model="showEndLiveConfirm"
      :title="t('live.endModalTitle')"
      :message="t('live.endModalMessage')"
      :confirm-text="t('live.endBroadcast')"
      variant="danger"
      :loading="liveStore.loading"
      @confirm="handleEndLive"
    />

    <!-- Order Details Modal -->
    <OrderDetailsModal
      v-model="showOrderDetails"
      :order="selectedOrderDetail"
      @confirm="handleModalConfirm"
      @cancel="handleModalCancel"
      @edit="openEditOrder"
      @delete="openDeleteOrder"
    />

    <!-- Edit Live Order Modal -->
    <OrderEditModal
      v-model="editOrderModal.open"
      :order="editOrderModal.order"
      :saving="editOrderModal.saving"
      :error="editOrderModal.error"
      @save="handleSaveEditLiveOrder"
    />

    <!-- Delete Live Order Confirm Dialog -->
    <AppConfirmDialog
      v-model="deleteOrderDialog.open"
      :title="t('orders.deleteConfirmTitle', { id: deleteOrderDialog.order?.id })"
      :message="deleteOrderConfirmMessage"
      :confirm-text="t('orders.deleteConfirmBtn')"
      variant="danger"
      :loading="deleteOrderDialog.deleting"
      @confirm="handleConfirmDeleteLiveOrder"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue';
import { useLiveStore } from '../../stores/live.store';
import { useFacebookStore } from '../../stores/facebook.store';
import { useToast } from '../../composables/useToast';
import { useI18n } from '../../composables/useI18n';
import OrderService from '../../services/order.service';
import SettingsService from '../../services/settings.service';
import OrderStatusBadge from '../../components/orders/OrderStatusBadge.vue';
import OrderDetailsModal from '../../components/orders/OrderDetailsModal.vue';
import OrderEditModal from '../../components/orders/OrderEditModal.vue';
import ReportExportButtons from '../../components/reports/ReportExportButtons.vue';
import LiveVideoPreview from '../../components/live/LiveVideoPreview.vue';
import StockIndicator from '../../components/stock/StockIndicator.vue';
import AppModal from '../../components/ui/AppModal.vue';
import AppButton from '../../components/ui/AppButton.vue';
import AppConfirmDialog from '../../components/ui/AppConfirmDialog.vue';
import {
  Radio,
  Square,
  Tv,
  ShoppingBag,
  Package,
  MessageSquare,
  Check,
  X,
  User,
  Phone,
  Clock,
  Zap,
  Send,
  Eye,
  Edit2,
  Trash2,
} from 'lucide-vue-next';

const liveStore = useLiveStore();
const facebookStore = useFacebookStore();
const toast = useToast();
const { t } = useI18n();

const orderFilter = ref('ALL');
const commentFilter = ref('ALL');
const autoConfirmMode = ref('OFF');
const autoConfirmSaving = ref(false);
const previewHidden = ref(false);
const actionLoadingId = ref(null);
const livePageAvatarBroken = ref(false);
const activePagePictureUrl = computed(() => {
  if (livePageAvatarBroken.value) return null;
  const sessionPic = liveStore.activeSession?.page_picture_url || liveStore.activeSession?.picture_url;
  if (sessionPic) return sessionPic;
  const pageId = liveStore.activeSession?.facebook_page_id;
  if (!pageId) return null;
  const matched = facebookStore.pages.find((p) => Number(p.id) === Number(pageId));
  return matched?.page_picture_url || matched?.picture_url || null;
});

watch(
  () => liveStore.activeSession?.page_picture_url,
  () => {
    livePageAvatarBroken.value = false;
  }
);

const showStartModal = ref(false);
const showEndLiveConfirm = ref(false);
const showOrderDetails = ref(false);
const selectedOrderDetail = ref(null);

const startForm = ref({
  title: '',
  facebookPageId: '',
  facebookVideoUrl: '',
});

const simCommentText = ref('');
const simulating = ref(false);

const filteredOrders = computed(() => {
  if (orderFilter.value === 'NEW') {
    return liveStore.newOrders;
  }
  return liveStore.liveOrders;
});

const commentBreakdown = computed(() => {
  const list = liveStore.recentComments || [];
  let buying = 0;
  let question = 0;
  let other = 0;
  for (const c of list) {
    const intent = String(c?.intent || 'UNKNOWN').toUpperCase();
    if (intent === 'BUY') buying += 1;
    else if (intent === 'QUESTION') question += 1;
    else other += 1;
  }
  return { total: list.length, buying, question, other };
});

const filteredComments = computed(() => {
  const list = liveStore.recentComments || [];
  if (commentFilter.value === 'ALL') return list;
  if (commentFilter.value === 'BUY') {
    return list.filter((c) => String(c?.intent || '').toUpperCase() === 'BUY');
  }
  if (commentFilter.value === 'QUESTION') {
    return list.filter((c) => String(c?.intent || '').toUpperCase() === 'QUESTION');
  }
  return list.filter((c) => {
    const intent = String(c?.intent || 'UNKNOWN').toUpperCase();
    return intent !== 'BUY' && intent !== 'QUESTION';
  });
});

function formatCommenterName(comment) {
  const rawName = typeof comment?.customer_name === 'string' ? comment.customer_name.trim() : '';
  const isGeneric = !rawName || ['facebook viewer', 'guest customer', 'unknown'].includes(rawName.toLowerCase());
  if (!isGeneric) return rawName;
  const userId = String(comment?.facebook_user_id || '').trim();
  if (userId) {
    return t('live.viewerFallback', { id: userId.slice(-6) });
  }
  return t('live.fbViewer');
}

function formatIntentLabel(intent, source) {
  const norm = String(intent || '').toUpperCase();
  if (norm === 'BUY') return t('live.intentBuyBadge');
  if (norm === 'QUESTION') return t('live.intentQuestionBadge');
  if (norm === 'GENERAL') return t('live.intentGeneralBadge');
  if (norm === 'UNKNOWN') return t('live.intentUnknownBadge');
  return source === 'FACEBOOK' ? t('live.intentUnknownBadge') : 'PROCESSING';
}

async function loadOrderAutomation() {
  try {
    const res = await SettingsService.getOrderAutomationSettings();
    const s = res?.settings || res;
    if (s?.auto_confirm_mode) {
      autoConfirmMode.value = s.auto_confirm_mode;
    }
  } catch {
    // Non-blocking
  }
}

async function handleQuickAutoConfirmChange() {
  autoConfirmSaving.value = true;
  try {
    const res = await SettingsService.updateOrderAutomationSettings({
      auto_confirm_mode: autoConfirmMode.value,
    });
    const mode = res?.settings?.auto_confirm_mode || autoConfirmMode.value;
    autoConfirmMode.value = mode;
    const modeLabel = mode === 'IMMEDIATE'
      ? t('live.autoConfirmImmediateShort')
      : mode === 'WHEN_DETAILS_READY'
        ? t('live.autoConfirmReadyShort')
        : t('live.autoConfirmOffShort');
    toast.success(t('live.autoConfirmUpdatedToast', { mode: modeLabel }));
  } catch (err) {
    toast.error(err.message || t('live.autoConfirmUpdateFailed'));
    await loadOrderAutomation();
  } finally {
    autoConfirmSaving.value = false;
  }
}

onMounted(async () => {
  await Promise.all([
    facebookStore.fetchPages(),
    liveStore.fetchActiveLive(),
    loadOrderAutomation(),
  ]);
  liveStore.startPolling();
});

onUnmounted(() => {
  liveStore.stopPolling();
});

function formatTime(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function openStartLiveModal() {
  startForm.value.facebookVideoUrl = '';
  startForm.value.title = t('live.saleDefaultTitle', { date: new Date().toLocaleDateString() });
  if (facebookStore.pages.length > 0) {
    startForm.value.facebookPageId = facebookStore.pages[0].id;
  }
  showStartModal.value = true;
}

async function handleStartLive() {
  try {
    let pageId = startForm.value.facebookPageId;
    if (!pageId) {
      const page = await facebookStore.connectPage({
        facebook_page_id: `page_${Date.now()}`,
        page_name: 'Main Boutique Live Page',
      });
      pageId = page.id;
    }

    await liveStore.startLiveSession({
      facebookPageId: pageId,
      title: startForm.value.title,
      facebookVideoUrl: startForm.value.facebookVideoUrl.trim(),
    });

    showStartModal.value = false;
    toast.success(t('live.toastStarted'), t('live.toastStartedTitle'));
  } catch (err) {
    toast.error(err.message || t('live.toastStartFailed'));
  }
}

async function handleEndLive() {
  try {
    await liveStore.endLiveSession();
    showEndLiveConfirm.value = false;
    toast.info(t('live.toastEnded'));
  } catch (err) {
    toast.error(err.message || t('live.toastEndFailed'));
  }
}

async function handleConfirmOrder(orderId) {
  actionLoadingId.value = orderId;
  try {
    await liveStore.confirmLiveOrder(orderId);
    toast.success(t('live.toastConfirmed', { id: orderId }), t('live.toastConfirmedTitle'));
  } catch (err) {
    toast.error(err.message || t('live.toastConfirmFailed'));
  } finally {
    actionLoadingId.value = null;
  }
}

async function handleCancelOrder(orderId) {
  actionLoadingId.value = orderId;
  try {
    await liveStore.cancelLiveOrder(orderId);
    toast.info(t('live.toastCancelled', { id: orderId }));
  } catch (err) {
    toast.error(err.message || t('live.toastCancelFailed'));
  } finally {
    actionLoadingId.value = null;
  }
}

async function openOrderDetails(order) {
  try {
    const fullOrderRes = await OrderService.getById(order.id);
    const fullOrder = fullOrderRes?.order || fullOrderRes?.data?.order || fullOrderRes;
    selectedOrderDetail.value = fullOrder;
    showOrderDetails.value = true;
  } catch {
    selectedOrderDetail.value = order;
    showOrderDetails.value = true;
  }
}

async function handleModalConfirm(order) {
  await handleConfirmOrder(order.id);
  if (selectedOrderDetail.value && selectedOrderDetail.value.id === order.id) {
    selectedOrderDetail.value.status = 'CONFIRMED';
  }
}

async function handleModalCancel(order) {
  await handleCancelOrder(order.id);
  if (selectedOrderDetail.value && selectedOrderDetail.value.id === order.id) {
    selectedOrderDetail.value.status = 'CANCELLED';
  }
}

const editOrderModal = reactive({
  open: false,
  order: null,
  saving: false,
  error: '',
});

async function openEditOrder(order) {
  editOrderModal.error = '';
  try {
    const fullOrderRes = await OrderService.getById(order.id);
    editOrderModal.order = fullOrderRes?.order || fullOrderRes?.data?.order || order;
  } catch {
    editOrderModal.order = order;
  }
  editOrderModal.open = true;
}

async function handleSaveEditLiveOrder({ orderId, payload }) {
  editOrderModal.error = '';
  editOrderModal.saving = true;
  try {
    const updated = await liveStore.updateLiveOrder(orderId, payload);
    editOrderModal.open = false;
    if (showOrderDetails.value && selectedOrderDetail.value?.id === orderId) {
      selectedOrderDetail.value = updated;
    }
    toast.success(t('orders.toastUpdated', { id: orderId }));
  } catch (err) {
    editOrderModal.error = err.message || t('orders.toastUpdateFailed');
  } finally {
    editOrderModal.saving = false;
  }
}

const deleteOrderDialog = reactive({
  open: false,
  order: null,
  deleting: false,
});

const deleteOrderConfirmMessage = computed(() => {
  const ord = deleteOrderDialog.order;
  if (!ord) return '';
  if (ord.status === 'CONFIRMED') {
    return t('orders.deleteConfirmConfirmed', { id: ord.id });
  }
  if (ord.status === 'NEW') {
    return t('orders.deleteConfirmNew', { id: ord.id });
  }
  return t('orders.deleteConfirmCancelled', { id: ord.id });
});

function openDeleteOrder(order) {
  deleteOrderDialog.order = order;
  deleteOrderDialog.open = true;
}

async function handleConfirmDeleteLiveOrder() {
  const ord = deleteOrderDialog.order;
  if (!ord) return;
  deleteOrderDialog.deleting = true;
  try {
    await liveStore.deleteLiveOrder(ord.id);
    deleteOrderDialog.open = false;
    if (showOrderDetails.value && selectedOrderDetail.value?.id === ord.id) {
      showOrderDetails.value = false;
      selectedOrderDetail.value = null;
    }
    toast.success(t('orders.toastDeleted', { id: ord.id }));
  } catch (err) {
    toast.error(err.message || t('orders.toastDeleteFailed'));
  } finally {
    deleteOrderDialog.deleting = false;
  }
}

async function handleSimulateComment() {
  if (!simCommentText.value.trim()) return;
  simulating.value = true;
  try {
    const text = simCommentText.value.trim();
    simCommentText.value = '';
    const res = await liveStore.simulateComment({
      text,
      customerName: 'Live Viewer',
    });

    if (res?.data?.processing_status === 'ORDER_CREATED') {
      toast.success(t('live.toastSimSent', { text }), t('live.toastConfirmedTitle'));
    } else {
      toast.info(t('live.toastSimSent', { text }));
    }
  } catch (err) {
    toast.error(err.message || t('live.toastSimFailed'));
  } finally {
    simulating.value = false;
  }
}
</script>

<style scoped>
.live-control-view {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

/* ─── Top Status Bar (Velvet Boutique Editorial) ─────────────────────────── */
.live-status-bar {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 1.25rem 1.75rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  flex-wrap: wrap;
}

.live-status-bar--active {
  border-color: var(--color-primary-border);
  background: linear-gradient(90deg, var(--color-primary-tint), #ffffff);
  box-shadow: 0 4px 18px rgba(225, 29, 72, 0.08);
}

.status-bar__left {
  display: flex;
  align-items: center;
  gap: 1.25rem;
}

.live-status-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.78rem;
  font-weight: 800;
  padding: 0.35rem 0.9rem;
  border-radius: var(--radius-full);
  letter-spacing: 0.06em;
}

.pill-live {
  background: var(--color-primary);
  color: #fff;
  box-shadow: 0 0 14px rgba(225, 29, 72, 0.35);
}

.pill-offline {
  background: var(--color-bg-elevated);
  color: var(--color-text-muted);
}

.pulse-indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
  animation: pulse-dot 1.5s infinite;
}

.live-title {
  font-size: 1.3rem;
  font-weight: 700;
  color: var(--color-text);
  margin: 0 0 0.2rem;
}

.live-page-sub {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  flex-wrap: wrap;
  font-size: 0.825rem;
  color: var(--color-text-muted);
}

.live-page-avatar {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid rgba(15, 23, 42, 0.12);
}

.live-metrics-ribbon {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  background: var(--color-bg);
  padding: 0.5rem 1.25rem;
  border-radius: var(--radius-md);
  border: var(--border-subtle);
}

.ribbon-metric {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.1rem;
}

.ribbon-label {
  font-size: 0.68rem;
  font-weight: 600;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.ribbon-val {
  font-size: 1.15rem;
  font-weight: 800;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.ribbon-divider {
  width: 1px;
  height: 24px;
  background: #e7e0d6;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.6rem 1.25rem;
  border-radius: var(--radius-md);
  font-size: 0.875rem;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
  border: none;
  transition: all var(--transition-fast);
}

.btn-primary {
  background: linear-gradient(135deg, var(--color-primary), var(--color-primary-hover));
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(225, 29, 72, 0.22);
}

.btn-lg {
  padding: 0.75rem 1.5rem;
  font-size: 0.95rem;
}

.btn-start-live {
  background: linear-gradient(135deg, var(--color-primary), var(--color-primary-hover));
  color: white;
  box-shadow: 0 4px 14px rgba(225, 29, 72, 0.25);
}
.btn-start-live:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(225, 29, 72, 0.34);
}

.btn-end-live {
  background: var(--color-danger-tint);
  color: var(--color-danger);
  border: 1px solid var(--color-danger-border);
}
.btn-end-live:hover {
  background: #fee2e2;
  color: var(--color-danger-hover);
}

/* ─── Offline Hero ───────────────────────────────────────────────────────── */
.offline-hero {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 4rem 2rem;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.offline-icon-box {
  width: 84px;
  height: 84px;
  border-radius: 50%;
  background: var(--color-primary-tint);
  border: 1px solid var(--color-primary-border);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 1.25rem;
}

.offline-title {
  font-size: 1.55rem;
  font-weight: 700;
  color: var(--color-text);
  margin: 0 0 0.5rem;
}

.offline-desc {
  color: var(--color-text-muted);
  max-width: 500px;
  margin: 0 0 2rem;
  line-height: 1.65;
}

/* ─── Live Grid (Video + Orders + Side Panels) ──────────────────────────── */
.live-grid {
  display: grid;
  grid-template-columns: minmax(280px, .85fr) minmax(340px, 1.35fr) minmax(280px, .85fr);
  gap: 1.25rem;
  align-items: start;
}

.live-grid--preview-hidden { grid-template-columns: minmax(0, 1fr) minmax(280px, 380px); }
.live-grid--preview-hidden .preview-column { grid-column: 1 / -1; }
.orders-column { min-height: 580px; }
.live-column {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.column-header {
  padding: 1rem 1.25rem;
  border-bottom: var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--color-bg-surface);
  gap: 10px;
  flex-wrap: wrap;
}

.header-title-wrap {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.column-title {
  font-size: 1rem;
  font-weight: 700;
  color: var(--color-text);
  margin: 0;
  display: flex;
  align-items: center;
  gap: 6px;
}

.badge-counter {
  font-size: 0.75rem;
  font-weight: 700;
  padding: 0.2rem 0.6rem;
  border-radius: var(--radius-full);
  background: var(--color-bg-elevated);
  color: var(--color-text-muted);
}
.badge-counter--active {
  background: var(--color-primary-tint);
  color: var(--color-primary);
  border: 1px solid var(--color-primary-border);
}

.orders-tab-filter {
  display: flex;
  gap: 0.35rem;
}

.tab-btn {
  background: transparent;
  border: none;
  font-family: inherit;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--color-text-muted);
  padding: 0.25rem 0.65rem;
  border-radius: var(--radius-full);
  cursor: pointer;
}
.tab-btn--active {
  background: var(--color-bg-elevated);
  color: var(--color-text);
  font-weight: 700;
}

.live-export-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
  padding: 0.55rem 1.25rem;
  background: var(--color-bg-surface);
  border-bottom: var(--border-subtle);
}

.live-report-link {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--color-primary);
  text-decoration: none;
  white-space: nowrap;
}

.live-report-link:hover {
  text-decoration: underline;
}

/* ─── Live Orders Scroll ─────────────────────────────────────────────────── */
.live-orders-scroll {
  padding: 1.25rem;
  overflow-y: auto;
  max-height: 650px;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  background: var(--color-bg);
}

.empty-orders-box {
  padding: 3rem 1.5rem;
  text-align: center;
  color: var(--color-text-muted);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.live-order-card {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 1rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  box-shadow: var(--shadow-xs);
  transition: all var(--transition-fast);
}

.live-order-card--new {
  border-color: var(--color-primary-border);
  border-left: 4px solid var(--color-primary);
  box-shadow: 0 4px 14px rgba(225, 29, 72, 0.07);
}

.order-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.order-id-group {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.order-number {
  font-weight: 800;
  font-size: 0.95rem;
  color: var(--color-text);
  font-family: monospace;
}

.order-top-right {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.order-total {
  font-weight: 800;
  font-size: 1.05rem;
  color: var(--color-success);
  font-variant-numeric: tabular-nums;
}

.btn-icon-view {
  background: var(--color-bg-elevated);
  border: var(--border-subtle);
  border-radius: 6px;
  padding: 4px;
  color: var(--color-text-muted);
  cursor: pointer;
  display: flex;
  align-items: center;
  transition: all 0.15s ease;
}

.btn-icon-view:hover {
  background: var(--color-primary-tint);
  color: var(--color-primary);
}

.btn-icon-view--danger:hover {
  background: var(--color-danger-tint);
  color: var(--color-danger);
  border-color: var(--color-danger-border);
}

.order-customer-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.85rem;
  flex-wrap: wrap;
  gap: 6px;
}

.order-customer-row--clickable {
  cursor: pointer;
  padding: 4px 6px;
  margin: -4px -6px;
  border-radius: 6px;
  transition: background 0.15s ease;
}

.order-customer-row--clickable:hover {
  background: var(--color-bg);
}

.customer-name {
  color: var(--color-text);
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.customer-phone {
  color: var(--color-primary);
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.customer-pending-tag {
  font-size: 0.75rem;
  color: var(--color-warning);
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.order-items-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  cursor: pointer;
}

.order-item-chip {
  font-size: 0.78rem;
  padding: 0.22rem 0.6rem;
  border-radius: var(--radius-full);
  background: var(--color-bg);
  border: var(--border-subtle);
  color: var(--color-text);
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.item-swatch {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--color-primary);
}

.order-actions-row {
  display: flex;
  gap: 0.6rem;
  margin-top: 0.4rem;
  flex-wrap: wrap;
}

.btn-flex {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.btn-action {
  flex: 1;
  padding: 0.48rem 0.8rem;
  border-radius: var(--radius-sm);
  font-size: 0.82rem;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  transition: all var(--transition-fast);
}

.btn-action--confirm {
  background: linear-gradient(135deg, var(--color-success), var(--color-success-hover));
  color: white;
  box-shadow: 0 2px 8px rgba(21, 128, 61, 0.22);
}
.btn-action--confirm:hover:not(:disabled) {
  transform: translateY(-1px);
}

.btn-action--cancel {
  background: var(--color-danger-tint);
  color: var(--color-danger);
  border: 1px solid var(--color-danger-border);
}
.btn-action--cancel:hover:not(:disabled) {
  background: #fee2e2;
}

.btn-action--details {
  background: var(--color-bg-elevated);
  border: var(--border-subtle);
  color: var(--color-text);
}

.btn-action--details:hover {
  background: #ebe3d6;
}

.order-confirmed-note {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--color-success);
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.order-cancelled-note {
  font-size: 0.78rem;
  color: var(--color-text-faint);
}

/* ─── Side Column (Stock + Comments) ─────────────────────────────────────── */
.side-column {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  background: transparent;
  border: none;
  box-shadow: none;
}

.stock-panel, .comments-panel {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.stock-list-scroll {
  padding: 0.75rem 1rem;
  max-height: 200px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.stock-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.55rem 0.75rem;
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  border: var(--border-subtle);
}

.stock-prod-info {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

.stock-code {
  font-weight: 800;
  font-size: 0.75rem;
  color: var(--color-primary);
  background: var(--color-primary-tint);
  padding: 0.15rem 0.45rem;
  border-radius: 4px;
  font-family: monospace;
}
.stock-name {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.stock-link {
  font-size: 0.75rem;
  color: var(--color-primary);
  text-decoration: none;
  font-weight: 600;
}
.stock-empty {
  padding: 1rem;
  text-align: center;
  font-size: 0.8rem;
  color: var(--color-text-muted);
}

/* ─── Comments Stream ────────────────────────────────────────────────────── */
.comments-stream-scroll {
  padding: 1rem;
  max-height: 260px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  background: var(--color-bg);
}

.comment-count-badge {
  font-size: 0.75rem;
  color: var(--color-text-muted);
}

.comment-bubble {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 0.6rem 0.85rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  box-shadow: var(--shadow-xs);
}

.comment-bubble--buy {
  border-color: var(--color-success-border);
  background: var(--color-success-tint);
}

.comment-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.commenter-name {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--color-text-muted);
}

.intent-pill {
  font-size: 0.65rem;
  font-weight: 800;
  padding: 0.12rem 0.45rem;
  border-radius: var(--radius-full);
  text-transform: uppercase;
}
.intent-pill--buy { background: var(--color-success-tint); color: var(--color-success); border: 1px solid var(--color-success-border); }
.intent-pill--question { background: var(--color-primary-tint); color: var(--color-primary); border: 1px solid var(--color-primary-border); }
.intent-pill--general { background: var(--color-warning-tint); color: var(--color-warning); }
.intent-pill--unknown { background: var(--color-bg-elevated); color: var(--color-text-faint); }

.comment-text {
  font-size: 0.825rem;
  color: var(--color-text);
  margin: 0;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.quick-automation-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.32rem 0.65rem;
  border-radius: var(--radius-md);
  border: var(--border-subtle);
  background: var(--color-bg);
}

.quick-automation-label {
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.quick-automation-select {
  border: 0;
  background: transparent;
  color: var(--color-text);
  font-size: 0.78rem;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
  outline: none;
}

.comment-filter-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  padding: 0.55rem 0.85rem;
  border-bottom: var(--border-subtle);
  background: var(--color-bg-surface);
}

.comment-filter-tab {
  border: var(--border-subtle);
  background: var(--color-bg);
  color: var(--color-text-muted);
  font-size: 0.72rem;
  font-weight: 700;
  font-family: inherit;
  border-radius: var(--radius-full);
  padding: 0.24rem 0.62rem;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.comment-filter-tab--active {
  background: var(--color-text);
  color: #ffffff;
  border-color: var(--color-text);
}

.comment-filter-tab--buy.comment-filter-tab--active {
  background: var(--color-success);
  border-color: var(--color-success);
}

.comment-filter-tab--question.comment-filter-tab--active {
  background: var(--color-primary);
  border-color: var(--color-primary);
}

.comment-badges {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.comment-product-tag {
  font-family: monospace;
  font-size: 0.68rem;
  font-weight: 800;
  color: var(--color-success);
  background: rgba(16, 185, 129, 0.14);
  padding: 0.1rem 0.4rem;
  border-radius: 4px;
}

.comment-bubble--question {
  border-color: var(--color-primary-border);
  background: var(--color-primary-tint);
}

.no-comments {
  padding: 2rem 1rem;
  text-align: center;
  color: var(--color-text-muted);
  font-size: 0.8rem;
}

/* ─── Simulation Bar ─────────────────────────────────────────────────────── */
.comment-delivery { padding: 12px 16px; background: var(--color-primary-tint); color: var(--color-primary-hover); font-size: .75rem; line-height: 1.6; border-bottom: 1px solid var(--color-primary-border); }
.comment-delivery--warning { background: var(--color-warning-tint); color: var(--color-warning); border-color: var(--color-warning-border); }
.comment-delivery p { margin: 0; }
.comment-delivery-actions { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 6px; }
.comment-delivery-actions a, .comment-delivery-actions button { font: inherit; font-weight: 600; color: inherit; text-decoration: underline; }
.comment-delivery-actions button { padding: 0; border: 0; background: none; cursor: pointer; }
.comment-delivery-actions button:disabled { opacity: .6; cursor: wait; }

.simulation-form {
  padding: 0.85rem 1rem;
  border-top: var(--border-subtle);
  background: var(--color-bg-surface);
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.sim-label {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--color-primary);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  display: flex;
  align-items: center;
  gap: 4px;
}

.sim-input-row {
  display: flex;
  gap: 0.4rem;
}

.sim-input {
  flex: 1;
  min-width: 0;
  background: var(--color-bg);
  border: var(--border-muted);
  border-radius: var(--radius-sm);
  padding: 0.45rem 0.75rem;
  color: var(--color-text);
  font-size: 0.825rem;
  font-family: inherit;
}
.sim-input:focus {
  outline: none;
  border-color: var(--color-primary);
  background: var(--color-bg-surface);
}

.btn-sim {
  padding: 0.45rem 0.9rem;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: var(--radius-sm);
  font-weight: 700;
  font-size: 0.8rem;
  font-family: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

/* ─── Form Inputs ────────────────────────────────────────────────────────── */
.form-group { margin-bottom: 1.25rem; }
.form-label {
  display: block;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--color-text);
  margin-bottom: 0.4rem;
}
.form-input, .form-select {
  width: 100%;
  padding: 0.65rem 0.9rem;
  border-radius: var(--radius-md);
  background: var(--color-bg-surface);
  border: var(--border-muted);
  color: var(--color-text);
  font-family: inherit;
  font-size: 0.9rem;
}
.form-input:focus, .form-select:focus {
  outline: none;
  border-color: var(--color-primary);
}
.form-help {
  display: block;
  margin-top: 0.4rem;
  font-size: 0.75rem;
  color: var(--color-text-muted);
}

.btn-spinner-sm {
  width: 14px;
  height: 14px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

.text-primary { color: var(--color-primary); }
.text-green { color: var(--color-success); }
.text-gold { color: var(--color-gold); }
.text-muted { color: var(--color-text-muted); }

@keyframes pulse-dot { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 1450px) and (min-width: 1001px) {
  .live-grid { grid-template-columns: minmax(280px, .8fr) minmax(0, 1.2fr); }
  .side-column { grid-column: 2; }
  .preview-column { grid-row: 1 / span 2; }
  .live-grid--preview-hidden .preview-column { grid-row: auto; }
  .live-grid--preview-hidden .side-column { grid-column: 2; }
  .live-grid--preview-hidden .orders-column { grid-row: 2; }
}
@media (max-width: 700px) {
  .live-status-bar, .status-bar__left { flex-wrap: wrap; }
  .live-metrics-ribbon { width: 100%; justify-content: space-between; padding: .75rem; gap: .5rem; }
  .ribbon-label { font-size: .6rem; }
}
@media (max-width: 1000px) {
  .live-grid, .live-grid--preview-hidden { grid-template-columns: minmax(0, 1fr); }
  .preview-column { width: 100%; max-width: 440px; justify-self: center; }
  .live-grid--preview-hidden .preview-column { max-width: none; }
}
</style>
