import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { createPinia, setActivePinia } from 'pinia';

const require = createRequire(import.meta.url);
const fixtureUrl = `data:text/javascript,${encodeURIComponent('export default {}; // preview store fixtures')}`;
const { default: api } = await import(fixtureUrl);
let code = await readFile(new URL('../src/stores/live.store.js', import.meta.url), 'utf8');
code = code.replace("from 'pinia'", `from '${pathToFileURL(require.resolve('pinia'))}'`)
  .replace(/from '\.\.\/services\/[^']+'/g, `from '${fixtureUrl}'`);
const { useLiveStore } = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
const session = { id: 7, status: 'LIVE', facebook_live_id: '123456789' };
function setup() {
  setActivePinia(createPinia());
  const store = useLiveStore();
  store.activeSession = { ...session };
  return store;
}

test('a stale polling response cannot overwrite a newly linked preview', async () => {
  const store = setup();
  let finishPoll;
  api.getActiveSession = () => new Promise((resolve) => { finishPoll = resolve; });
  api.updatePreview = async () => ({ session: { ...session, facebook_live_id: '987654321' } });
  const poll = store.fetchActiveLive();
  await store.updateVideoPreview(7, '987654321');
  finishPoll({ session });
  await poll;
  assert.equal(store.activeSession.facebook_live_id, '987654321');
});

test('saving a preview does not reload order, inventory or comment data and suspends metadata polling', async () => {
  const store = setup();
  store.liveOrders = [{ id: 10 }];
  store.recentComments = [{ id: 20 }];
  let finishSave;
  api.updatePreview = () => new Promise((resolve) => { finishSave = resolve; });
  api.getActiveSession = () => assert.fail('Polling must pause during a preview write');
  const saving = store.updateVideoPreview(7, '987654321');
  await store.fetchActiveLive();
  finishSave({ session: { ...session, facebook_live_id: '987654321' } });
  await saving;
  assert.deepEqual(store.liveOrders, [{ id: 10 }]);
  assert.deepEqual(store.recentComments, [{ id: 20 }]);
  assert.equal(store.previewSaving, false);
});

test('a delayed save cannot replace a different session or resurrect an ended one', async () => {
  const store = setup();
  let finishSave;
  api.updatePreview = () => new Promise((resolve) => { finishSave = resolve; });
  const saving = store.updateVideoPreview(7, '987654321');
  store.handleLiveEnded({ sessionId: 7 });
  finishSave({ session: { ...session, facebook_live_id: '987654321' } });
  await saving;
  assert.equal(store.activeSession, null);
  store.activeSession = { ...session };
  const secondSave = store.updateVideoPreview(7, '987654321');
  store.handleLiveStarted({ sessionId: 8, facebookLiveId: '555555555' });
  finishSave({ session: { ...session, facebook_live_id: '987654321' } });
  await secondSave;
  assert.equal(store.activeSession.id, 8);
  assert.equal(store.activeSession.facebook_live_id, '555555555');
});

test('failed saves preserve the previous video and allow polling to resume', async () => {
  const store = setup();
  api.updatePreview = async () => { throw Error('Network unavailable'); };
  await assert.rejects(store.updateVideoPreview(7, null), /Network unavailable/);
  assert.equal(store.activeSession.facebook_live_id, '123456789');
  assert.equal(store.previewSaving, false);
});

test('comments request Facebook refresh and expose connection failures while retaining received comments', async () => {
  const store = setup();
  api.getComments = async (id, params) => {
    assert.equal(id, 7);
    assert.equal(params.include_facebook, true);
    return { comments: [{ id: 'fb1' }], delivery: { status: 'RECONNECT_REQUIRED', message: 'Reconnect the Page' } };
  };
  await store.fetchLiveComments(7);
  assert.equal(store.recentComments.length, 1);
  assert.equal(store.commentsDelivery.status, 'RECONNECT_REQUIRED');
  api.getComments = async () => { throw Error('Network unavailable'); };
  await store.fetchLiveComments(7);
  assert.equal(store.recentComments.length, 1);
  assert.equal(store.commentsDelivery.status, 'UNAVAILABLE');
  assert.equal(store.commentsLoading, false);
});

test('late comment responses cannot populate another session or a replaced video', async () => {
  const store = setup();
  let finish;
  api.getComments = () => new Promise(resolve => { finish = resolve; });
  const reading = store.fetchLiveComments(7);
  store.activeSession.facebook_live_id = '987654321';
  finish({ comments: [{ id: 'old-video-comment' }] });
  await reading;
  assert.equal(store.recentComments.length, 0);
  const second = store.fetchLiveComments(7);
  store.activeSession = { ...session, id: 8 };
  finish({ comments: [{ id: 'old-session-comment' }] });
  await second;
  assert.equal(store.recentComments.length, 0);
});
