<template>
  <div class="facebook-pages-view">
    <!-- Header -->
    <div class="page-header">
      <div>
        <h1 class="page-title font-editorial">{{ t('facebook.title') }}</h1>
        <p class="page-subtitle">{{ t('facebook.subtitle') }}</p>
      </div>

      <div class="header-actions">
        <button
          id="btn-fb-oauth-connect"
          class="btn-fb-login"
          :disabled="oauthConnecting"
          @click="loginWithFacebook"
        >
          <svg class="fb-icon" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
          </svg>
          <span v-if="oauthConnecting">{{ t('facebook.connectingMeta') }}</span>
          <span v-else>{{ t('facebook.connectFbLogin') }}</span>
        </button>

        <button
          v-if="facebookStore.hasOAuthConnection"
          id="btn-fb-select-pages"
          class="btn btn-outline"
          :disabled="facebookStore.candidatesLoading"
          @click="openPagePicker"
        >
          <Layers :size="15" />
          <span>{{ t('facebook.choosePages') }}</span>
        </button>

        <button id="btn-connect-page" class="btn btn-outline" @click="showConnectModal = true">
          <Plus :size="15" />
          <span>{{ t('facebook.manualEntry') }}</span>
        </button>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="facebookStore.loading" class="state-box">
      <AppSkeleton height="60px" v-for="i in 3" :key="i" style="margin-bottom: 0.75rem;" />
    </div>

    <!-- Error State -->
    <div v-else-if="facebookStore.error" class="state-box state-box--error">
      <p>{{ facebookStore.error }}</p>
      <button class="btn btn-outline" @click="facebookStore.fetchPages">{{ t('common.retry') }}</button>
    </div>

    <!-- Empty State -->
    <div v-else-if="facebookStore.pages.length === 0" class="state-box">
      <div class="empty-oauth-card">
        <div class="empty-oauth-icon">
          <Globe :size="36" class="text-primary" />
        </div>
        <h3 class="empty-oauth-title">{{ t('facebook.noPagesTitle') }}</h3>
        <p class="empty-oauth-desc">{{ t('facebook.noPagesDesc') }}</p>

        <div class="empty-oauth-actions">
          <button
            class="btn-fb-login btn-fb-login--lg"
            :disabled="oauthConnecting"
            @click="loginWithFacebook"
          >
            <svg class="fb-icon" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
            </svg>
            <span v-if="oauthConnecting">{{ t('facebook.connectingMeta') }}</span>
            <span v-else>{{ t('facebook.connectFbLogin') }}</span>
          </button>

          <button class="btn-link" @click="showConnectModal = true">
            {{ t('facebook.orManual') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Pages List Grid -->
    <div v-else class="pages-grid">
      <div
        v-for="page in facebookStore.pages"
        :key="page.id"
        class="page-card"
        :class="{ 'page-card--disconnected': page.status === 'DISCONNECTED' }"
      >
        <div class="page-card__header">
          <img
            v-if="pageAvatarUrl(page)"
            :src="pageAvatarUrl(page)"
            :alt="page.page_name"
            referrerpolicy="no-referrer"
            class="page-avatar-img"
            @error="handlePageImageError(page)"
          />
          <div v-else class="page-avatar">
            {{ (page.page_name || 'F').charAt(0).toUpperCase() }}
          </div>
          <div class="page-info">
            <h3 class="page-name">{{ page.page_name }}</h3>
            <span class="page-meta">ID: {{ page.facebook_page_id }}</span>
          </div>
          <span
            class="status-pill"
            :class="page.status === 'ACTIVE' ? 'status-pill--active' : 'status-pill--disco'"
          >
            {{ page.status }}
          </span>
        </div>

        <div class="page-card__body">
          <p v-if="['INVALID', 'EXPIRED', 'REVOKED'].includes(page.token_status)" class="connection-error" role="status">
            {{ t('facebook.renewAccessError') }}
          </p>
          <p v-else-if="page.subscription_status === 'FAILED'" class="connection-error" role="status">
            {{ t('facebook.webhookFailedError', { err: page.subscription_error ? `: ${page.subscription_error}` : '.' }) }}
          </p>
          <div class="detail-row">
            <span class="detail-label">{{ t('facebook.usernameLabel') }}</span>
            <span class="detail-val">@{{ page.page_username || 'n/a' }}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">{{ t('facebook.pageTokenLabel') }}</span>
            <span class="detail-val" :class="tokenHealthClass(page.token_status)">
              {{ tokenHealthLabel(page.token_status) }}
            </span>
          </div>
          <div class="detail-row">
            <span class="detail-label">{{ t('facebook.webhooksLabel') }}</span>
            <span class="detail-val" :class="webhookHealthClass(page.subscription_status)">
              {{ webhookHealthLabel(page.subscription_status) }}
            </span>
          </div>
          <div class="detail-row">
            <span class="detail-label">{{ t('facebook.connectedOnLabel') }}</span>
            <span class="detail-val">{{ formatDate(page.created_at) }}</span>
          </div>
        </div>

        <div class="page-card__footer">
          <RouterLink
            v-if="page.status === 'ACTIVE'"
            to="/live"
            class="btn-card btn-card--live"
          >
            <Radio :size="13" />
            <span>{{ t('facebook.startLiveOnPage') }}</span>
          </RouterLink>

          <div v-if="page.status === 'ACTIVE'" class="footer-actions">
            <button
              v-if="page.subscription_status !== 'SUBSCRIBED' && !['INVALID', 'EXPIRED', 'REVOKED'].includes(page.token_status)"
              class="btn-card btn-card--retry"
              :disabled="resubscribingId === page.id"
              @click="handleResubscribe(page)"
            >
              <RefreshCw :size="13" />
              <span>{{ resubscribingId === page.id ? t('facebook.retrying') : t('facebook.retryWebhook') }}</span>
            </button>

            <button
              class="btn-card btn-card--danger"
              @click="confirmDisconnect(page)"
            >
              {{ t('facebook.disconnect') }}
            </button>
          </div>

          <span v-else class="text-disco-note">
            {{ t('facebook.disconnectedNote') }}
          </span>
        </div>
      </div>
    </div>

    <!-- Select Facebook Pages Modal -->
    <AppModal
      v-model="showPagePickerModal"
      :title="t('facebook.selectPagesTitle')"
      size="md"
    >
      <div class="picker-modal">
        <p class="modal-instruction">{{ t('facebook.selectPagesDesc') }}</p>

        <div v-if="facebookStore.candidatesLoading" class="picker-loading">
          <AppSkeleton height="56px" v-for="i in 3" :key="i" style="margin-bottom: 0.6rem;" />
        </div>

        <div v-else-if="facebookStore.candidates.length === 0" class="picker-empty">
          <p>{{ t('facebook.noManagedPages') }}</p>
          <AppButton variant="primary" @click="loginWithFacebook">{{ t('facebook.authorizeAgain') }}</AppButton>
        </div>

        <template v-else>
          <div class="picker-toolbar">
            <span class="picker-count">
              {{ t('facebook.selectedCount', { selected: selectedCandidateIds.length, total: selectableCandidateCount }) }}
            </span>
            <div class="picker-toolbar-actions">
              <button type="button" class="btn-link" @click="selectAllCandidates">{{ t('facebook.selectAll') }}</button>
              <button type="button" class="btn-link" @click="selectedCandidateIds = []">{{ t('facebook.clear') }}</button>
            </div>
          </div>

          <div class="candidate-list">
            <label
              v-for="candidate in facebookStore.candidates"
              :key="candidate.facebook_page_id"
              class="candidate-item"
              :class="{
                'candidate-item--selected': selectedCandidateIds.includes(candidate.facebook_page_id),
                'candidate-item--disabled': !candidate.has_page_token,
              }"
            >
              <input
                v-model="selectedCandidateIds"
                type="checkbox"
                class="candidate-checkbox"
                :value="candidate.facebook_page_id"
                :disabled="!candidate.has_page_token"
              />

              <img
                v-if="candidate.picture_url && !brokenCandidateIds.has(candidate.facebook_page_id)"
                :src="candidate.picture_url"
                :alt="candidate.page_name"
                referrerpolicy="no-referrer"
                class="candidate-avatar-img"
                @error="markCandidateImageBroken(candidate.facebook_page_id)"
              />
              <div v-else class="candidate-avatar">
                {{ (candidate.page_name || 'F').charAt(0).toUpperCase() }}
              </div>

              <div class="candidate-info">
                <div class="candidate-title-row">
                  <span class="candidate-name">{{ candidate.page_name }}</span>
                  <span v-if="candidate.already_connected" class="candidate-badge candidate-badge--connected">
                    {{ t('facebook.connectedBadge') }}
                  </span>
                </div>
                <div class="candidate-meta">
                  <span>ID: {{ candidate.facebook_page_id }}</span>
                  <span v-if="candidate.page_username">· @{{ candidate.page_username }}</span>
                  <span v-if="candidate.category">· {{ candidate.category }}</span>
                </div>
                <div class="candidate-perms">
                  <span v-if="!candidate.has_page_token" class="perm-warn">
                    {{ t('facebook.missingTokenWarn') }}
                  </span>
                  <span v-else-if="!candidate.can_message" class="perm-warn">
                    {{ t('facebook.missingMsgWarn') }}
                  </span>
                </div>
              </div>
            </label>
          </div>
        </template>

        <div class="modal-actions">
          <AppButton variant="secondary" @click="showPagePickerModal = false">{{ t('common.cancel') }}</AppButton>
          <AppButton
            variant="primary"
            :loading="facebookStore.connectingSelected"
            :disabled="selectedCandidateIds.length === 0 || facebookStore.candidatesLoading"
            @click="handleConnectSelectedPages"
          >
            {{ t('facebook.connectSelected', { count: selectedCandidateIds.length }) }}
          </AppButton>
        </div>
      </div>
    </AppModal>

    <!-- Manual Connect Modal -->
    <AppModal
      v-model="showConnectModal"
      :title="t('facebook.manualModalTitle')"
      size="md"
    >
      <form id="connect-page-form" @submit.prevent="handleConnectSubmit">
        <p class="modal-instruction">{{ t('facebook.manualModalDesc') }}</p>

        <div class="form-group">
          <label class="form-label">{{ t('facebook.pageNameLabel') }}</label>
          <input
            v-model="connectForm.page_name"
            type="text"
            class="form-input"
            :placeholder="t('facebook.pageNamePlaceholder')"
            required
          />
        </div>

        <div class="form-group">
          <label class="form-label">{{ t('facebook.pageIdLabel') }}</label>
          <input
            v-model="connectForm.facebook_page_id"
            type="text"
            class="form-input"
            :placeholder="t('facebook.pageIdPlaceholder')"
            required
          />
        </div>

        <div class="form-group">
          <label class="form-label">{{ t('facebook.pageHandleLabel') }}</label>
          <input
            v-model="connectForm.page_username"
            type="text"
            class="form-input"
            :placeholder="t('facebook.pageHandlePlaceholder')"
          />
        </div>

        <div class="modal-actions">
          <AppButton variant="secondary" @click="showConnectModal = false">{{ t('common.cancel') }}</AppButton>
          <AppButton variant="primary" :loading="connecting" type="submit">{{ t('facebook.connectPageBtn') }}</AppButton>
        </div>
      </form>
    </AppModal>

    <!-- Disconnect Confirm Dialog -->
    <AppConfirmDialog
      v-model="showDisconnectConfirm"
      :title="t('facebook.disconnectTitle')"
      :message="t('facebook.disconnectMessage', { name: selectedPage?.page_name })"
      :confirm-text="t('facebook.disconnectConfirm')"
      variant="danger"
      :loading="disconnecting"
      @confirm="handleDisconnect"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useFacebookStore } from '../../stores/facebook.store';
import { useToast } from '../../composables/useToast';
import { useI18n } from '../../composables/useI18n';
import AppModal from '../../components/ui/AppModal.vue';
import AppButton from '../../components/ui/AppButton.vue';
import AppSkeleton from '../../components/ui/AppSkeleton.vue';
import AppConfirmDialog from '../../components/ui/AppConfirmDialog.vue';
import {
  Globe,
  Layers,
  Plus,
  Radio,
  RefreshCw,
} from 'lucide-vue-next';

const route = useRoute();
const router = useRouter();
const facebookStore = useFacebookStore();
const toast = useToast();
const { t } = useI18n();

const showConnectModal = ref(false);
const showPagePickerModal = ref(false);
const showDisconnectConfirm = ref(false);
const selectedPage = ref(null);
const selectedCandidateIds = ref([]);

const connecting = ref(false);
const oauthConnecting = ref(false);
const disconnecting = ref(false);
const resubscribingId = ref(null);
const brokenPageImageIds = ref(new Set());
const retriedPageImageIds = ref(new Set());
const brokenCandidateIds = ref(new Set());

function pageAvatarUrl(page) {
  if (!page || brokenPageImageIds.value.has(page.id)) return null;
  return page.page_picture_url || page.picture_url || null;
}

function markPageImageBroken(pageId) {
  const next = new Set(brokenPageImageIds.value);
  next.add(pageId);
  brokenPageImageIds.value = next;
}

function markCandidateImageBroken(fbPageId) {
  const next = new Set(brokenCandidateIds.value);
  next.add(fbPageId);
  brokenCandidateIds.value = next;
}

async function handlePageImageError(page) {
  if (!page) return;
  const failedUrl = page.page_picture_url || page.picture_url || '';

  if (page.status === 'ACTIVE' && !retriedPageImageIds.value.has(page.id)) {
    const retried = new Set(retriedPageImageIds.value);
    retried.add(page.id);
    retriedPageImageIds.value = retried;

    try {
      const updated = await facebookStore.refreshPagePicture(page.id);
      const nextUrl = updated?.page_picture_url || updated?.picture_url || '';
      if (nextUrl && nextUrl !== failedUrl) {
        return;
      }
    } catch {
      // Fall back cleanly to initial letter avatar
    }
  }

  markPageImageBroken(page.id);
}

const selectableCandidateCount = computed(
  () => facebookStore.candidates.filter((c) => c.has_page_token).length
);

const connectForm = ref({
  page_name: '',
  facebook_page_id: '',
  page_username: '',
});

onMounted(() => {
  facebookStore.fetchPages();
  handleOAuthReturn();
});

function handleOAuthReturn() {
  if (route.query.oauth === 'select') {
    router.replace({ query: {} });
    openPagePicker();
  } else if (route.query.oauth === 'success') {
    const count = route.query.count || '1';
    toast.success(`Successfully connected ${count} Facebook Page(s)!`);
    router.replace({ query: {} });
    facebookStore.fetchPages();
  } else if (route.query.error) {
    toast.error(`Facebook login error: ${route.query.error}`);
    router.replace({ query: {} });
  }
}

async function openPagePicker() {
  showPagePickerModal.value = true;
  selectedCandidateIds.value = [];

  try {
    const candidates = await facebookStore.fetchOAuthCandidates();
    const unlinkedSelectable = candidates
      .filter((c) => c.has_page_token && !c.already_connected)
      .map((c) => c.facebook_page_id);

    if (unlinkedSelectable.length > 0) {
      selectedCandidateIds.value = unlinkedSelectable;
    } else {
      selectedCandidateIds.value = candidates
        .filter((c) => c.has_page_token)
        .map((c) => c.facebook_page_id);
    }
  } catch (err) {
    showPagePickerModal.value = false;
    if (err.code === 'FACEBOOK_USER_AUTH_REQUIRED') {
      toast.info('Please authorize with Facebook Login to refresh your Pages.');
      loginWithFacebook();
    } else {
      toast.error(err.message || 'Could not load your Facebook Pages.');
    }
  }
}

function selectAllCandidates() {
  selectedCandidateIds.value = facebookStore.candidates
    .filter((c) => c.has_page_token)
    .map((c) => c.facebook_page_id);
}

async function handleConnectSelectedPages() {
  if (selectedCandidateIds.value.length === 0) return;
  try {
    const pages = await facebookStore.connectSelectedPages(selectedCandidateIds.value);
    showPagePickerModal.value = false;
    const failedCount = pages.filter((p) => p.subscription_status === 'FAILED').length;
    if (failedCount > 0) {
      toast.info(`Connected ${pages.length} Page(s), but ${failedCount} failed webhook subscription. Check Page details.`);
    } else {
      toast.success(`Connected ${pages.length} Facebook Page(s) with webhooks enabled!`);
    }
    facebookStore.fetchPages();
  } catch (err) {
    toast.error(err.message || 'Failed to connect selected Pages.');
  }
}

async function handleResubscribe(page) {
  resubscribingId.value = page.id;
  try {
    const updated = await facebookStore.resubscribePage(page.id);
    if (updated?.subscription_status === 'SUBSCRIBED') {
      toast.success(`Webhooks subscribed for '${updated.page_name}'.`);
    } else {
      toast.error(updated?.subscription_error || 'Webhook subscription still failed.');
    }
  } catch (err) {
    toast.error(err.message || 'Failed to retry webhook subscription.');
  } finally {
    resubscribingId.value = null;
  }
}

async function loginWithFacebook() {
  oauthConnecting.value = true;
  const width = 600, height = 720;
  const left = window.screen.width / 2 - width / 2;
  const top = window.screen.height / 2 - height / 2;
  const popup = window.open('', 'MetaOAuthPopup', `width=${width},height=${height},top=${top},left=${left}`);
  let closeWatcher = null;

  try {
    const { authUrl } = await facebookStore.getOAuthStartUrl({ mode: 'select' });

    function cleanupPopupListeners() {
      window.removeEventListener('message', onOAuthMessage);
      if (closeWatcher) clearInterval(closeWatcher);
      oauthConnecting.value = false;
    }

    function onOAuthMessage(event) {
      if (event.data?.type === 'FB_OAUTH_PAGES_READY') {
        cleanupPopupListeners();
        openPagePicker();
      } else if (event.data?.type === 'FB_OAUTH_SUCCESS') {
        cleanupPopupListeners();
        toast.success(`Successfully connected ${event.data.count || 1} Facebook Page(s)!`);
        facebookStore.fetchPages();
      } else if (event.data?.type === 'FB_OAUTH_ERROR') {
        cleanupPopupListeners();
        toast.error(event.data.message || 'Facebook connection failed');
      }
    }

    window.addEventListener('message', onOAuthMessage);

    if (popup) {
      popup.location.href = authUrl;
      closeWatcher = setInterval(() => {
        if (popup.closed) {
          cleanupPopupListeners();
        }
      }, 600);
      return;
    }

    window.location.href = authUrl;
  } catch (err) {
    if (popup && !popup.closed) popup.close();
    if (closeWatcher) clearInterval(closeWatcher);
    oauthConnecting.value = false;
    toast.error('Could not initiate Facebook login: ' + err.message);
  }
}

function tokenHealthLabel(status) {
  if (status === 'VALID') return 'Valid';
  if (['INVALID', 'EXPIRED', 'REVOKED'].includes(status)) return 'Needs Renewal';
  return 'Not Connected';
}

function tokenHealthClass(status) {
  if (status === 'VALID') return 'detail-val--ok';
  if (['INVALID', 'EXPIRED', 'REVOKED'].includes(status)) return 'detail-val--bad';
  return 'detail-val--muted';
}

function webhookHealthLabel(status) {
  if (status === 'SUBSCRIBED') return 'Subscribed';
  if (status === 'FAILED') return 'Failed';
  return 'Not Subscribed';
}

function webhookHealthClass(status) {
  if (status === 'SUBSCRIBED') return 'detail-val--ok';
  if (status === 'FAILED') return 'detail-val--bad';
  return 'detail-val--muted';
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

async function handleConnectSubmit() {
  connecting.value = true;
  try {
    await facebookStore.connectPage(connectForm.value);
    showConnectModal.value = false;
    connectForm.value = { page_name: '', facebook_page_id: '', page_username: '' };
    toast.success('Facebook Page connected successfully!');
  } catch (err) {
    toast.error(err.message || 'Connection failed');
  } finally {
    connecting.value = false;
  }
}

function confirmDisconnect(page) {
  selectedPage.value = page;
  showDisconnectConfirm.value = true;
}

async function handleDisconnect() {
  if (!selectedPage.value) return;
  disconnecting.value = true;
  try {
    await facebookStore.disconnectPage(selectedPage.value.id);
    showDisconnectConfirm.value = false;
    toast.info(`Disconnected '${selectedPage.value.page_name}'.`);
  } catch (err) {
    toast.error(err.message || 'Disconnection failed');
  } finally {
    disconnecting.value = false;
  }
}
</script>

<style scoped>
.facebook-pages-view {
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
  max-width: 600px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.58rem 1.05rem;
  border-radius: var(--radius-md);
  font-size: 0.875rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  border: var(--border-subtle);
  background: var(--color-bg-surface);
  color: var(--color-text);
}

.btn-outline:hover {
  background: var(--color-bg-elevated);
}

.btn-fb-login {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.6rem 1.15rem;
  border-radius: var(--radius-md);
  background: #1877f2;
  color: #ffffff;
  font-weight: 600;
  font-size: 0.875rem;
  font-family: inherit;
  border: none;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(24, 119, 242, 0.25);
  transition: all var(--transition-fast);
}

.btn-fb-login:hover:not(:disabled) {
  background: #166fe5;
  transform: translateY(-1px);
}

.btn-fb-login:disabled { opacity: 0.65; cursor: not-allowed; }
.btn-fb-login--lg { padding: 0.75rem 1.5rem; font-size: 0.95rem; border-radius: var(--radius-lg); }
.fb-icon { flex-shrink: 0; }

.empty-oauth-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 3.5rem 1.5rem;
  border-radius: var(--radius-lg);
  background: var(--color-bg-surface);
  border: 1px dashed #d6cec2;
}

.empty-oauth-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 68px;
  height: 68px;
  border-radius: 50%;
  background: var(--color-primary-tint);
  color: var(--color-primary);
  margin-bottom: 1.25rem;
}

.empty-oauth-title { font-size: 1.25rem; font-weight: 700; color: var(--color-text); margin: 0 0 0.5rem; }
.empty-oauth-desc { font-size: 0.875rem; color: var(--color-text-muted); max-width: 460px; margin: 0 0 1.75rem; line-height: 1.55; }
.empty-oauth-actions { display: flex; flex-direction: column; align-items: center; gap: 0.75rem; }

.btn-link {
  background: transparent;
  border: none;
  color: var(--color-text-muted);
  font-size: 0.82rem;
  font-family: inherit;
  cursor: pointer;
  text-decoration: underline;
}
.btn-link:hover { color: var(--color-primary); }

.pages-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 1.5rem;
}

.page-card {
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-lg);
  display: flex;
  flex-direction: column;
  box-shadow: var(--shadow-sm);
  transition: all var(--transition-fast);
  overflow: hidden;
}

.page-card:hover {
  box-shadow: var(--shadow-md);
  border-color: #d6cec2;
}

.page-card--disconnected { opacity: 0.7; }

.page-card__header {
  padding: 1.25rem;
  display: flex;
  align-items: center;
  gap: 0.875rem;
  border-bottom: var(--border-subtle);
}

.page-avatar-img {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid rgba(15, 23, 42, 0.08);
  background: var(--color-bg-elevated);
}

.page-avatar {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: linear-gradient(135deg, #1877f2, #0d5cb6);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 1.15rem;
  flex-shrink: 0;
}

.page-info { flex: 1; min-width: 0; }
.page-name { font-size: 1rem; font-weight: 700; color: var(--color-text); margin: 0 0 0.2rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.page-meta { font-size: 0.75rem; color: var(--color-text-muted); }

.page-card__body { padding: 1.25rem; display: flex; flex-direction: column; gap: 0.5rem; flex: 1; }
.connection-error { margin: 0 0 8px; font-size: .8rem; line-height: 1.6; color: var(--color-warning); background: var(--color-warning-tint); padding: 10px; border-radius: 8px; }
.detail-row { display: flex; justify-content: space-between; font-size: 0.82rem; }
.detail-label { color: var(--color-text-muted); }
.detail-val { color: var(--color-text); font-weight: 600; }
.detail-val--ok { color: var(--color-success); }
.detail-val--bad { color: var(--color-danger); }
.detail-val--muted { color: var(--color-text-muted); }

.page-card__footer {
  padding: 1rem 1.25rem;
  background: var(--color-bg);
  border-top: var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.footer-actions { display: flex; align-items: center; gap: 0.45rem; }

.btn-card {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.45rem 0.85rem;
  border-radius: var(--radius-sm);
  font-size: 0.8rem;
  font-weight: 600;
  font-family: inherit;
  border: 1px solid transparent;
  cursor: pointer;
  text-decoration: none;
  transition: all var(--transition-fast);
}

.btn-card--live { background: var(--color-primary-tint); color: var(--color-primary); border-color: var(--color-primary-border); }
.btn-card--live:hover { background: #ffe4e6; }

.btn-card--retry { background: var(--color-warning-tint); color: var(--color-warning); border-color: var(--color-warning-border); }
.btn-card--retry:disabled { opacity: 0.6; cursor: not-allowed; }

.btn-card--danger { background: var(--color-bg-surface); color: var(--color-danger); border-color: var(--color-danger-border); }
.btn-card--danger:hover { background: var(--color-danger-tint); }

.text-disco-note { font-size: 0.75rem; color: var(--color-text-muted); }

.status-pill { font-size: 0.72rem; font-weight: 700; padding: 0.2rem 0.55rem; border-radius: var(--radius-full); }
.status-pill--active { background: var(--color-success-tint); color: var(--color-success); border: 1px solid var(--color-success-border); }
.status-pill--disco { background: var(--color-bg-elevated); color: var(--color-text-muted); border: var(--border-subtle); }

.modal-instruction { font-size: 0.875rem; color: var(--color-text-muted); margin-bottom: 1.25rem; }
.form-group { margin-bottom: 1.1rem; }
.form-label { display: block; font-size: 0.82rem; font-weight: 600; color: var(--color-text); margin-bottom: 0.35rem; }
.form-input {
  width: 100%;
  padding: 0.6rem 0.85rem;
  border: var(--border-muted);
  border-radius: var(--radius-md);
  font-size: 0.875rem;
  font-family: inherit;
  background: var(--color-bg-surface);
  color: var(--color-text);
}
.form-input:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 3px rgba(225, 29, 72, 0.12); }

.modal-actions { display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 1.5rem; }

.picker-modal { display: flex; flex-direction: column; gap: 0.75rem; }
.picker-empty { text-align: center; padding: 1.5rem 0; color: var(--color-text-muted); display: flex; flex-direction: column; align-items: center; gap: 0.75rem; }
.picker-toolbar { display: flex; align-items: center; justify-content: space-between; font-size: 0.8rem; color: var(--color-text-muted); }
.picker-toolbar-actions { display: flex; gap: 0.75rem; }
.candidate-list { display: flex; flex-direction: column; gap: 0.6rem; max-height: 340px; overflow-y: auto; padding-right: 0.25rem; }

.candidate-item {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 0.8rem 0.9rem;
  border: var(--border-subtle);
  border-radius: var(--radius-md);
  cursor: pointer;
  background: var(--color-bg-surface);
  transition: border-color var(--transition-fast), background var(--transition-fast);
}

.candidate-item:hover:not(.candidate-item--disabled) { border-color: var(--color-primary-border); background: var(--color-bg); }
.candidate-item--selected { border-color: var(--color-primary); background: var(--color-primary-tint); }
.candidate-item--disabled { opacity: 0.65; cursor: not-allowed; }
.candidate-checkbox { margin-top: 0.35rem; width: 16px; height: 16px; accent-color: var(--color-primary); flex-shrink: 0; }

.candidate-avatar-img { width: 38px; height: 38px; border-radius: 50%; object-fit: cover; flex-shrink: 0; }
.candidate-avatar {
  width: 38px; height: 38px; border-radius: 50%;
  background: linear-gradient(135deg, #1877f2, #0d5cb6);
  color: #ffffff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.95rem; flex-shrink: 0;
}

.candidate-info { flex: 1; min-width: 0; }
.candidate-title-row { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
.candidate-name { font-weight: 700; font-size: 0.92rem; color: var(--color-text); }
.candidate-badge { font-size: 0.7rem; font-weight: 700; padding: 0.12rem 0.45rem; border-radius: var(--radius-full); }
.candidate-badge--connected { background: var(--color-success-tint); color: var(--color-success); border: 1px solid var(--color-success-border); }
.candidate-meta { font-size: 0.76rem; color: var(--color-text-muted); margin-top: 0.15rem; display: flex; flex-wrap: wrap; gap: 0.35rem; }
.candidate-perms { margin-top: 0.25rem; }
.perm-warn { font-size: 0.74rem; color: var(--color-warning); font-weight: 600; }
.text-primary { color: var(--color-primary); }
</style>
