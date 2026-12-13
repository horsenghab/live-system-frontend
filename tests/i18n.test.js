import { test } from 'node:test';
import assert from 'node:assert/strict';
import en from '../src/i18n/en.js';
import km from '../src/i18n/km.js';
import { useI18n, setLocale, toggleLocale, translate } from '../src/composables/useI18n.js';

function collectKeys(obj, prefix = '') {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v, full));
    } else {
      keys.push(full);
    }
  }
  return keys;
}

test('default primary locale is English and supports switching to Khmer', () => {
  const { locale, isEnglish, isKhmer, t } = useI18n();
  setLocale('en');
  assert.equal(locale.value, 'en');
  assert.equal(isEnglish.value, true);
  assert.equal(isKhmer.value, false);
  assert.equal(t('nav.dashboard'), 'Dashboard');

  toggleLocale();
  assert.equal(locale.value, 'km');
  assert.equal(isKhmer.value, true);
  assert.equal(t('nav.dashboard'), 'ផ្ទាំងគ្រប់គ្រង');

  setLocale('invalid-lang');
  assert.equal(locale.value, 'km');

  setLocale('en');
});

test('interpolation replaces named parameters cleanly', () => {
  assert.equal(translate('live.pendingBadge', { count: 4 }, 'en'), '4 Pending');
  assert.equal(translate('live.pendingBadge', { count: 4 }, 'km'), 'រង់ចាំ 4');
  assert.equal(translate('live.fbViewer', {}, 'en'), 'Facebook Viewer');
  assert.equal(translate('live.fbViewer', {}, 'km'), 'អ្នកទស្សនា Facebook');
});

test('every English key has a matching Khmer translation', () => {
  const enKeys = collectKeys(en);
  const kmKeys = new Set(collectKeys(km));
  const missing = enKeys.filter((k) => !kmKeys.has(k));
  assert.deepEqual(missing, []);
});
