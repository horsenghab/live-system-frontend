<template>
  <section class="video-preview" :class="{ 'video-preview--collapsed': collapsed }" aria-labelledby="preview-heading">
    <header class="preview-header">
      <div class="preview-heading">
        <Video :size="19" />
        <h2 id="preview-heading">{{ tr('videoPreview.heading', 'Streamer preview') }}</h2>
      </div>
      <button class="icon-button" :aria-label="collapsed ? tr('videoPreview.showPreview', 'Show streamer preview') : tr('videoPreview.hidePreview', 'Hide streamer preview')"
        :aria-expanded="!collapsed" aria-controls="preview-content" @click="$emit('toggle')">
        <Eye v-if="collapsed" :size="18" /><EyeOff v-else :size="18" />
      </button>
    </header>

    <div v-if="!collapsed" id="preview-content">
      <div class="preview-source">
        <span class="source-dot" :class="{ 'source-dot--linked': videoUrl }"></span>
        <span>{{ videoUrl ? tr('videoPreview.linked', 'Facebook video linked') : tr('videoPreview.notLinked', 'No video linked') }}</span>
        <button v-if="videoUrl" class="text-button" :aria-expanded="showSetup" @click="toggleSetup">{{ tr('videoPreview.change', 'Change') }}</button>
      </div>

      <div v-if="videoUrl" ref="playerContainer" class="player-container" :class="`player-container--${orientation}`">
        <iframe :key="playerKey" :src="embedUrl" title="Facebook streamer video preview" class="facebook-player"
          allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share; fullscreen"
          allowfullscreen referrerpolicy="strict-origin-when-cross-origin"
          @load="onPlayerLoad" @error="onPlayerError"></iframe>
        <div v-if="playerState === 'loading'" class="player-loading" role="status">
          <LoaderCircle :size="22" class="spin" /> {{ tr('videoPreview.openingPlayer', 'Opening Facebook player…') }}
        </div>
      </div>
      <div v-else class="preview-empty">
        <div class="preview-empty-icon"><Video :size="32" /></div>
        <h3>{{ tr('videoPreview.emptyTitle', 'Watch your streamer here') }}</h3>
        <p>{{ tr('videoPreview.emptyDesc', 'Link the Facebook live video to follow the broadcast alongside your orders and comments.') }}</p>
      </div>

      <template v-if="videoUrl">
        <div class="player-toolbar">
          <label class="orientation-control">
            <span class="sr-only">{{ tr('videoPreview.videoLayout', 'Video layout') }}</span>
            <select v-model="orientation" :aria-label="tr('videoPreview.videoLayout', 'Video layout')">
              <option value="portrait">{{ tr('videoPreview.portrait', 'Portrait · 9:16') }}</option>
              <option value="landscape">{{ tr('videoPreview.landscape', 'Landscape · 16:9') }}</option>
            </select>
          </label>
          <div class="toolbar-buttons">
            <button class="icon-button" :aria-label="tr('videoPreview.reloadPlayer', 'Reload video player')" :title="tr('videoPreview.reloadTitle', 'Reload player')" @click="reloadPlayer"><RefreshCw :size="16" /></button>
            <button v-if="fullscreenAvailable" class="icon-button" :aria-label="tr('videoPreview.fullscreenLabel', 'View video fullscreen')" :title="tr('videoPreview.fullscreenTitle', 'Fullscreen')" @click="openFullscreen"><Maximize :size="16" /></button>
            <a :href="videoUrl" target="_blank" rel="noopener noreferrer" class="icon-button" :aria-label="tr('videoPreview.openOnFacebook', 'Open video on Facebook')" :title="tr('videoPreview.openOnFacebookTitle', 'Open on Facebook')"><ExternalLink :size="16" /></a>
          </div>
        </div>
        <p v-if="playerState === 'slow' || playerState === 'error'" class="preview-notice" role="status">
          {{ tr('videoPreview.slowOrError', 'The player may be blocked or unavailable. Reload it or open the video on Facebook.') }}
        </p>
        <p class="playback-help">{{ tr('videoPreview.playbackHelp', 'Use the player controls for playback and sound. Video may be delayed.') }}</p>
        <details class="playback-troubleshooting">
          <summary>{{ tr('videoPreview.notPlayingSummary', 'Video not playing?') }}</summary>
          <p>{{ tr('videoPreview.notPlayingBody', 'The video must be public and allow embedding. Facebook login, privacy restrictions, or browser blockers may prevent playback. Open it on Facebook to check availability.') }}</p>
        </details>
      </template>

      <form v-if="!videoUrl || showSetup" class="preview-setup" @submit.prevent="saveVideo(videoInput)">
        <label :for="`video-url-${session.id}`">{{ tr('videoPreview.inputLabel', 'Facebook video link or ID') }}</label>
        <input :id="`video-url-${session.id}`" v-model="videoInput" type="text" maxlength="2048"
          :placeholder="tr('videoPreview.inputPlaceholder', 'https://www.facebook.com/watch/?v=…')" autocomplete="off" :disabled="saving"
          :aria-invalid="!!error" :aria-describedby="`video-help-${session.id}`" />
        <p :id="`video-help-${session.id}`" class="setup-help">{{ tr('videoPreview.inputHelp', `Use the video from ${session.page_name || 'this session’s Page'}. For a short share link, open it first and copy the full address bar URL.`, { page: session.page_name || tr('videoPreview.thisPage', "this session’s Page") }) }}</p>
        <div class="setup-actions">
          <button type="submit" class="primary-button" :disabled="saving || !videoInput.trim()">
            <Link :size="15" />{{ saving ? tr('common.saving', 'Saving…') : tr('videoPreview.linkVideo', 'Link video') }}
          </button>
          <button type="button" class="secondary-button" :disabled="discovering || saving" @click="discoverVideos">
            <Search :size="15" />{{ discovering ? tr('videoPreview.finding', 'Finding…') : tr('videoPreview.findLiveVideo', 'Find live video') }}
          </button>
        </div>
        <p v-if="error" class="preview-error" role="alert">{{ error }}</p>
        <p v-if="discoveryMessage" class="setup-help" role="status">{{ discoveryMessage }}</p>
        <div v-if="candidates.length" class="video-candidates" :aria-label="tr('videoPreview.candidatesLabel', 'Live videos on the connected Page')">
          <button v-for="video in candidates" :key="video.id" type="button" class="video-candidate" :disabled="saving" @click="saveVideo(video.id)">
            <Radio :size="15" /><span>{{ video.title }}<small>{{ tr('videoPreview.videoIdLabel', `Video ${video.id}`, { id: video.id }) }}</small></span><span>{{ tr('videoPreview.linkAction', 'Link') }}</span>
          </button>
        </div>
        <button v-if="videoUrl" type="button" class="disconnect-button" :disabled="saving" @click="saveVideo(null)">Unlink preview</button>
      </form>
      <p class="preview-footer"><ShieldCheck :size="14" />{{ tr('videoPreview.footerInfo', 'Comments and orders continue to sync automatically even if the video player is hidden.') }}</p>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, watch, inject, onMounted, onBeforeUnmount } from 'vue';
import { Video, Eye, EyeOff, RefreshCw, Maximize, ExternalLink, Link, Search, Radio, ShieldCheck, LoaderCircle } from 'lucide-vue-next';
import LiveService from '../../services/live.service';
import { useLiveStore } from '../../stores/live.store';
import { facebookVideoUrl, facebookEmbedUrl } from '../../utils/livePreview';

const props = defineProps({ session: { type: Object, required: true }, collapsed: Boolean });
defineEmits(['toggle']);
const i18n = inject('i18n', null);
function tr(key, fallback, params) {
  return i18n ? i18n.t(key, params) : fallback;
}
const liveStore = useLiveStore();
const showSetup = ref(false);
const videoInput = ref('');
const saving = ref(false);
const discovering = ref(false);
const error = ref('');
const discoveryMessage = ref('');
const candidates = ref([]);
const orientation = ref('portrait');
const playerContainer = ref(null);
const fullscreenAvailable = ref(false);
const playerKey = ref(0);
const playerSize = ref(null);
const playerState = ref('loading');
const videoUrl = computed(() => facebookVideoUrl(props.session.facebook_live_id));
const embedUrl = computed(() => facebookEmbedUrl(props.session.facebook_live_id, orientation.value, playerSize.value));
let loadingTimer;
let resizeTimer;
let resizeObserver;
let discoveryController;
let disposed = false;

function beginLoading() {
  clearTimeout(loadingTimer);
  if (!videoUrl.value || props.collapsed) return;
  playerState.value = 'loading';
  loadingTimer = setTimeout(() => { playerState.value = 'slow'; }, 12000);
}
function onPlayerLoad() {
  clearTimeout(loadingTimer);
  // An iframe load is not proof that Facebook is playing; keep availability guidance visible.
  playerState.value = 'loaded';
}
function onPlayerError() {
  clearTimeout(loadingTimer);
  playerState.value = 'error';
}
function reloadPlayer() { playerKey.value += 1; beginLoading(); }
function toggleSetup() {
  showSetup.value = !showSetup.value;
  videoInput.value = videoUrl.value || '';
  error.value = '';
}
async function openFullscreen() {
  try { await playerContainer.value?.requestFullscreen(); }
  catch { playerState.value = 'error'; }
}
async function saveVideo(input) {
  if (saving.value) return;
  saving.value = true;
  error.value = '';
  discoveryController?.abort();
  discovering.value = false;
  try {
    await liveStore.updateVideoPreview(props.session.id, input);
    if (disposed) return;
    showSetup.value = false;
    videoInput.value = '';
    candidates.value = [];
    discoveryMessage.value = '';
  } catch (err) {
    if (!disposed) error.value = err.message || 'Could not save the video link. Try again.';
  } finally { if (!disposed) saving.value = false; }
}
async function discoverVideos() {
  discoveryController?.abort();
  const controller = new AbortController();
  discoveryController = controller;
  discovering.value = true;
  error.value = '';
  candidates.value = [];
  discoveryMessage.value = '';
  try {
    const result = await LiveService.discoverPreview(props.session.id, { signal: controller.signal });
    if (disposed || controller.signal.aborted) return;
    candidates.value = result.videos || [];
    discoveryMessage.value = candidates.value.length
      ? `Choose the live video from ${props.session.page_name || 'your connected Page'}.`
      : 'No live videos found on this Page. Start the stream on Facebook and try again, or paste its video link.';
  } catch (err) {
    if (!disposed && !controller.signal.aborted) error.value = err.message || 'Could not find live videos.';
  } finally {
    if (!disposed && !controller.signal.aborted) discovering.value = false;
  }
}
watch(playerContainer, (element) => {
  resizeObserver?.disconnect();
  clearTimeout(resizeTimer);
  if (!element || typeof ResizeObserver === 'undefined') return;
  // Update embed dimensions only when the panel resizes, never when sales data polls.
  resizeObserver = new ResizeObserver(([entry]) => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const width = Math.round(entry.contentRect.width);
      const height = Math.round(entry.contentRect.height);
      if (width > 0 && height > 0 && (width !== playerSize.value?.width || height !== playerSize.value?.height)) {
        playerSize.value = { width, height };
      }
    }, 200);
  });
  resizeObserver.observe(element);
});
watch([embedUrl, () => props.collapsed], beginLoading, { immediate: true });
onMounted(() => { fullscreenAvailable.value = !!document.fullscreenEnabled; });
onBeforeUnmount(() => {
  disposed = true;
  clearTimeout(loadingTimer);
  clearTimeout(resizeTimer);
  resizeObserver?.disconnect();
  discoveryController?.abort();
});
</script>

<style scoped>
.video-preview { min-width: 0; align-self: start; background: var(--color-bg-surface); border: var(--border-subtle); border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-sm); }
.preview-header, .preview-heading, .preview-source, .player-toolbar, .toolbar-buttons, .setup-actions { display: flex; align-items: center; }
.preview-header { justify-content: space-between; gap: 8px; padding: 14px 16px; border-bottom: var(--border-subtle); }
.preview-heading { gap: 8px; color: var(--color-primary); }
.preview-heading h2 { margin: 0; color: var(--color-text); font-size: 1rem; font-weight: 700; }
.preview-source { gap: 7px; padding: 12px 16px; color: var(--color-text-muted); font-size: .75rem; }
.source-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--color-text-faint); }
.source-dot--linked { background: var(--color-primary); }
.text-button { margin-left: auto; border: 0; background: none; color: var(--color-primary); cursor: pointer; font-weight: 600; font-family: inherit; }
.player-container { position: relative; width: 100%; background: #1c1917; }
.player-container--portrait { aspect-ratio: 9 / 16; max-height: 620px; }
.player-container--landscape { aspect-ratio: 16 / 9; }
.player-container:fullscreen { max-height: none; display: grid; place-items: center; }
.facebook-player { display: block; position: absolute; inset: 0; width: 100%; height: 100%; border: 0; margin: auto; }
.player-loading { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; background: rgba(41, 37, 36, 0.86); color: #faf7f2; font-size: .8rem; pointer-events: none; }
.preview-empty { padding: 28px 20px; text-align: center; background: linear-gradient(145deg, #292524, #44403c); color: #faf7f2; }
.preview-empty-icon { display: grid; place-items: center; margin: 0 auto 16px; width: 64px; height: 64px; border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 20px; color: #fda4af; background: rgba(255, 255, 255, 0.06); }
.preview-empty h3 { margin: 0 0 8px; font-size: 1rem; color: #ffffff; }
.preview-empty p { margin: 0; font-size: .8rem; color: #e7e0d6; line-height: 1.65; }
.player-toolbar { justify-content: space-between; gap: 8px; padding: 10px 12px; }
.orientation-control select { max-width: 150px; border: var(--border-subtle); border-radius: 6px; background: var(--color-bg); color: var(--color-text-muted); padding: 7px 4px; font: inherit; font-size: .72rem; }
.toolbar-buttons { gap: 2px; }
.icon-button { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border: 0; border-radius: 7px; background: transparent; color: var(--color-text-muted); cursor: pointer; }
.icon-button:hover { background: var(--color-primary-tint); color: var(--color-primary); }
.playback-help, .playback-troubleshooting { margin: 0; padding: 0 16px 12px; color: var(--color-text-muted); font-size: .72rem; line-height: 1.6; }
.playback-troubleshooting summary { cursor: pointer; color: var(--color-primary); }
.playback-troubleshooting p { margin: 8px 0 0; }
.preview-setup { padding: 16px; border-top: var(--border-subtle); }
.preview-setup label { display: block; margin-bottom: 8px; font-size: .8rem; font-weight: 600; color: var(--color-text); }
.preview-setup input { width: 100%; min-width: 0; border: var(--border-muted); border-radius: 8px; padding: 10px; font: inherit; font-size: .75rem; color: var(--color-text); background: var(--color-bg-surface); }
.setup-help { font-size: .72rem; line-height: 1.6; color: var(--color-text-muted); margin: 8px 0 12px; }
.setup-actions { gap: 8px; flex-wrap: wrap; }
.primary-button, .secondary-button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 9px 10px; border-radius: 7px; font: inherit; font-size: .74rem; font-weight: 600; cursor: pointer; }
.primary-button { border: 1px solid var(--color-primary); background: var(--color-primary); color: #fff; }
.secondary-button { border: var(--border-subtle); background: var(--color-bg); color: var(--color-text); }
button:disabled { opacity: .55; cursor: not-allowed; }
button:focus-visible, a:focus-visible, select:focus-visible, input:focus-visible, summary:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 3px; }
.preview-error, .preview-notice { padding: 10px; background: var(--color-warning-tint); border-radius: 6px; color: var(--color-warning); font-size: .75rem; line-height: 1.6; overflow-wrap: anywhere; }
.preview-notice { margin: 0 12px 10px; }
.video-candidates { display: grid; gap: 8px; margin-top: 10px; }
.video-candidate { display: flex; align-items: center; gap: 8px; text-align: left; border: 1px solid var(--color-primary-border); padding: 10px; background: var(--color-primary-tint); border-radius: 8px; color: var(--color-primary-hover); cursor: pointer; font: inherit; font-size: .75rem; }
.video-candidate > span:first-of-type { flex: 1; overflow-wrap: anywhere; }
.video-candidate small { display: block; margin-top: 4px; color: var(--color-text-muted); }
.disconnect-button { margin-top: 16px; padding: 0; border: 0; background: none; font: inherit; font-size: .75rem; color: var(--color-danger); cursor: pointer; }
.preview-footer { display: flex; align-items: center; justify-content: center; gap: 6px; margin: 0; padding: 12px; border-top: var(--border-subtle); color: var(--color-text-muted); font-size: .68rem; }
.video-preview--collapsed .preview-header { border-bottom: 0; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }
.spin { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .spin { animation: none; } }
</style>
