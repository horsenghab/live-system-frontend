/**
 * useToast.js — Simple reactive toast notifications composable.
 */

import { reactive } from 'vue';

const state = reactive({
  toasts: [],
});

let idCounter = 0;

export function useToast() {
  function showToast({ title, message, type = 'info', duration = 4000 }) {
    const id = ++idCounter;
    const toast = { id, title, message, type };
    state.toasts.push(toast);

    if (duration > 0) {
      setTimeout(() => {
        dismiss(id);
      }, duration);
    }
  }

  function success(message, title = 'Success') {
    showToast({ title, message, type: 'success' });
  }

  function error(message, title = 'Error') {
    showToast({ title, message, type: 'error' });
  }

  function info(message, title = 'Notice') {
    showToast({ title, message, type: 'info' });
  }

  function dismiss(id) {
    const idx = state.toasts.findIndex((t) => t.id === id);
    if (idx !== -1) {
      state.toasts.splice(idx, 1);
    }
  }

  return {
    toasts: state.toasts,
    showToast,
    success,
    error,
    info,
    dismiss,
  };
}
