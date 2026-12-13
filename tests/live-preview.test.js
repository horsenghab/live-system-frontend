import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { parse, compileScript } from '@vue/compiler-sfc';
import { createRenderer, h, reactive, nextTick } from 'vue';
import { facebookVideoUrl, facebookEmbedUrl } from '../src/utils/livePreview.js';

// Exercise Vue's real component lifecycle with an in-memory host; no browser or Facebook calls.
const require = createRequire(import.meta.url);
const fixtureUrl = `data:text/javascript,${encodeURIComponent('export const api = {}; export const store = {}; export const useLiveStore = () => store;')}`;
const { api, store } = await import(fixtureUrl);
const filename = new URL('../src/components/live/LiveVideoPreview.vue', import.meta.url);
const { descriptor } = parse(await readFile(filename, 'utf8'));
let componentCode = compileScript(descriptor, { id: 'preview-test', inlineTemplate: true }).content;
componentCode = componentCode
  .replace(/from ['"]vue['"]/g, `from '${pathToFileURL(require.resolve('vue/dist/vue.runtime.esm-bundler.js'))}'`)
  .replace(/from ['"]lucide-vue-next['"]/g, `from '${pathToFileURL(require.resolve('lucide-vue-next'))}'`)
  .replace(/import LiveService from [^;]+;/, `import { api as LiveService } from '${fixtureUrl}';`)
  .replace(/import \{ useLiveStore \} from [^;]+;/, `import { useLiveStore } from '${fixtureUrl}';`)
  .replace(/from ['"]\.\.\/\.\.\/utils\/livePreview['"]/, `from '${new URL('../src/utils/livePreview.js', import.meta.url)}'`);
const { default: Preview } = await import(`data:text/javascript;base64,${Buffer.from(componentCode).toString('base64')}`);

function node(type, text = '') {
  return {
    type, text, props: {}, children: [], parent: null,
    addEventListener() {}, removeEventListener() {}, getRootNode() { return {}; },
    get tagName() { return type.toUpperCase(); },
    get options() { return this.children; },
    get value() { return this.props.value ?? this.text; },
    set value(value) { this.props.value = value; },
  };
}
const renderer = createRenderer({
  createElement: node, createText: (text) => node('#text', text), createComment: (text) => node('#comment', text),
  setText: (el, text) => { el.text = text; },
  setElementText: (el, text) => { el.text = text; el.children = []; },
  parentNode: (el) => el.parent,
  nextSibling: (el) => el.parent?.children[el.parent.children.indexOf(el) + 1],
  patchProp: (el, key, _prev, value) => { el.props[key] = value; },
  insert(el, parent, anchor) {
    if (el.parent) el.parent.children.splice(el.parent.children.indexOf(el), 1);
    el.parent = parent;
    const index = anchor ? parent.children.indexOf(anchor) : -1;
    if (index < 0) parent.children.push(el); else parent.children.splice(index, 0, el);
  },
  remove(el) { if (el.parent) el.parent.children.splice(el.parent.children.indexOf(el), 1); el.parent = null; },
});
function all(root) { return [root, ...root.children.flatMap(all)]; }
function textOf(root) { return [root.text, ...root.children.map(textOf)].join(' '); }
function mount(t, facebookLiveId = null) {
  globalThis.document = { fullscreenEnabled: false };
  globalThis.Document = class {};
  globalThis.ShadowRoot = class {};
  const state = reactive({ session: { id: 7, status: 'LIVE', facebook_live_id: facebookLiveId, page_name: 'Shop' }, collapsed: false });
  const root = node('root');
  const app = renderer.createApp({ render: () => state.session ? h(Preview, {
    key: state.session.id, session: state.session, collapsed: state.collapsed,
    onToggle: () => { state.collapsed = !state.collapsed; },
  }) : null });
  t.after(() => { app.unmount(); delete globalThis.document; delete globalThis.Document; delete globalThis.ShadowRoot; });
  app.mount(root);
  return { state, root, find: (predicate) => all(root).find(predicate) };
}

test('player URLs allow only numeric video IDs and never contain tokens or arbitrary origins', () => {
  for (const id of [null, undefined, 'https://evil.test', '<script>', '12&access_token=secret']) {
    assert.equal(facebookVideoUrl(id), null);
    assert.equal(facebookEmbedUrl(id), null);
  }
  const url = new URL(facebookEmbedUrl('123456789'));
  assert.equal(url.origin, 'https://www.facebook.com');
  assert.equal(url.pathname, '/plugins/video.php');
  assert.equal(url.searchParams.get('href'), 'https://www.facebook.com/watch/?v=123456789');
  assert.equal(url.searchParams.get('autoplay'), 'false');
  assert.equal(new URL(facebookEmbedUrl('123456789', 'landscape')).searchParams.get('height'), '360');
});

test('unlinked sessions show setup and never create an iframe', (t) => {
  const { root, find } = mount(t);
  assert.match(textOf(root), /Watch your streamer here/);
  assert.ok(find((el) => el.type === 'input'));
  assert.equal(find((el) => el.type === 'iframe'), undefined);
});

test('polling updates preserve the iframe; reload replaces it; hide and end remove it', async (t) => {
  const { root, state, find } = mount(t, '123456789');
  const iframe = find((el) => el.type === 'iframe');
  assert.ok(iframe);
  iframe.props.onLoad();
  await nextTick();
  assert.doesNotMatch(textOf(root), /Opening Facebook player/);
  state.session = { ...state.session, order_count: 5 };
  await nextTick();
  assert.equal(find((el) => el.type === 'iframe'), iframe);
  find((el) => el.props['aria-label'] === 'Reload video player').props.onClick();
  await nextTick();
  assert.notEqual(find((el) => el.type === 'iframe'), iframe);
  find((el) => el.props['aria-label'] === 'Hide streamer preview').props.onClick();
  await nextTick();
  assert.equal(find((el) => el.type === 'iframe'), undefined);
  find((el) => el.props['aria-label'] === 'Show streamer preview').props.onClick();
  await nextTick();
  assert.ok(find((el) => el.type === 'iframe'));
  state.session = null;
  await nextTick();
  assert.equal(find((el) => el.type === 'iframe'), undefined);
});

test('orientation changes the source dimensions and playback failures retain a Facebook fallback', async (t) => {
  const { root, find } = mount(t, '123456789');
  const select = find((el) => el.type === 'select');
  select.props['onUpdate:modelValue']('landscape');
  await nextTick();
  const iframe = find((el) => el.type === 'iframe');
  assert.equal(new URL(iframe.props.src).searchParams.get('height'), '360');
  iframe.props.onError();
  await nextTick();
  assert.match(textOf(root), /blocked or unavailable/);
  assert.equal(find((el) => el.props['aria-label'] === 'Open video on Facebook').props.href, 'https://www.facebook.com/watch/?v=123456789');
});

test('saving errors stay visible and a successful link renders the saved video', async (t) => {
  const { root, state, find } = mount(t);
  const input = find((el) => el.type === 'input');
  input.props['onUpdate:modelValue']('123456789');
  store.updateVideoPreview = async () => { throw Error('Invalid video link'); };
  await find((el) => el.type === 'form').props.onSubmit({ preventDefault() {} });
  await nextTick();
  assert.match(textOf(root), /Invalid video link/);
  store.updateVideoPreview = async (id, url) => {
    assert.equal(id, 7); assert.equal(url, '123456789');
    state.session = { ...state.session, facebook_live_id: url };
  };
  await find((el) => el.type === 'form').props.onSubmit({ preventDefault() {} });
  await nextTick();
  assert.ok(find((el) => el.type === 'iframe'));
  assert.doesNotMatch(textOf(root), /Invalid video link/);
});

test('discovery supports an empty result and explicit selection without automatically changing the video', async (t) => {
  const { root, find } = mount(t);
  const discover = () => find((el) => el.type === 'button' && textOf(el).includes('Find live video')).props.onClick();
  api.discoverPreview = async () => ({ videos: [] });
  await discover(); await nextTick();
  assert.match(textOf(root), /No live videos found/);
  api.discoverPreview = async () => ({ videos: [{ id: '123456789', title: 'Morning sale' }] });
  await discover(); await nextTick();
  assert.match(textOf(root), /Morning sale/);
  assert.equal(find((el) => el.type === 'iframe'), undefined);
});

test('switching sessions resets video and discards pending discovery results', async (t) => {
  const { state, root, find } = mount(t);
  let finish;
  let signal;
  api.discoverPreview = (_id, options) => { signal = options.signal; return new Promise((resolve) => { finish = resolve; }); };
  const request = find((el) => el.type === 'button' && textOf(el).includes('Find live video')).props.onClick();
  state.session = { ...state.session, id: 8, facebook_live_id: '987654321' };
  await nextTick();
  assert.equal(signal.aborted, true);
  finish({ videos: [{ id: '123456789', title: 'Old stream' }] });
  await request; await nextTick();
  assert.doesNotMatch(textOf(root), /Old stream/);
  assert.ok(find((el) => el.type === 'iframe').props.src.includes('987654321'));
});
