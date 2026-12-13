import { ref, computed } from 'vue';
import en from '../i18n/en.js';
import km from '../i18n/km.js';

const STORAGE_KEY = 'sh_live_locale';
const MESSAGES = { en, km };

function readInitialLocale() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'km') return saved;
    }
  } catch {
    // Ignore storage access failures in restricted environments
  }
  return 'en';
}

const locale = ref(readInitialLocale());

function syncDocumentLocale(next) {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = next;
    document.documentElement.dataset.locale = next;
  }
}

syncDocumentLocale(locale.value);

function resolveKey(obj, path) {
  if (!obj || !path) return undefined;
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

function interpolate(str, params) {
  if (typeof str !== 'string' || !params) return str;
  return str.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));
}

export function translate(key, params = null, lang = locale.value) {
  const dict = MESSAGES[lang] || MESSAGES.en;
  let value = resolveKey(dict, key);
  if (value === undefined && lang !== 'en') {
    value = resolveKey(MESSAGES.en, key);
  }
  if (value === undefined) return key;
  return interpolate(value, params);
}

export function setLocale(next) {
  if (next !== 'en' && next !== 'km') return;
  locale.value = next;
  syncDocumentLocale(next);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, next);
    }
  } catch {
    // Ignore storage errors
  }
}

export function toggleLocale() {
  setLocale(locale.value === 'en' ? 'km' : 'en');
}

export function useI18n() {
  const isKhmer = computed(() => locale.value === 'km');
  const isEnglish = computed(() => locale.value === 'en');

  function t(key, params) {
    return translate(key, params, locale.value);
  }

  return {
    locale,
    isKhmer,
    isEnglish,
    t,
    setLocale,
    toggleLocale,
  };
}
