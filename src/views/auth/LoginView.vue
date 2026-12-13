<template>
  <div class="auth-page">
    <div class="auth-glow" aria-hidden="true"></div>

    <div class="auth-lang-bar">
      <LanguageSwitcher />
    </div>

    <div class="auth-card">
      <!-- Logo -->
      <div class="auth-logo">
        <img
          :src="brandLogo"
          :alt="t('brand.systemName')"
          class="auth-logo-img"
          width="40"
          height="40"
        />
        <span class="logo-text font-editorial">{{ t('brand.systemName') }}</span>
      </div>

      <h1 class="auth-title font-editorial">{{ t('auth.welcomeBack') }}</h1>
      <p class="auth-subtitle">{{ t('auth.signInSubtitle') }}</p>

      <!-- Error banner -->
      <div v-if="errorMessage" class="error-banner" role="alert">
        {{ errorMessage }}
      </div>

      <form id="login-form" class="auth-form" @submit.prevent="handleSubmit" novalidate>
        <!-- Email -->
        <div class="field-group">
          <label for="login-email" class="field-label">{{ t('auth.email') }}</label>
          <input
            id="login-email"
            v-model="form.email"
            type="email"
            class="field-input"
            :class="{ 'field-input--error': errors.email }"
            :placeholder="t('auth.emailPlaceholder')"
            autocomplete="email"
            required
          />
          <span v-if="errors.email" class="field-error">{{ errors.email }}</span>
        </div>

        <!-- Password -->
        <div class="field-group">
          <label for="login-password" class="field-label">{{ t('auth.password') }}</label>
          <input
            id="login-password"
            v-model="form.password"
            type="password"
            class="field-input"
            :class="{ 'field-input--error': errors.password }"
            :placeholder="t('auth.passwordPlaceholder')"
            autocomplete="current-password"
            required
          />
          <span v-if="errors.password" class="field-error">{{ errors.password }}</span>
        </div>

        <button
          id="btn-login-submit"
          type="submit"
          class="btn-auth"
          :disabled="auth.loading"
        >
          <span v-if="auth.loading" class="spinner"></span>
          <span>{{ auth.loading ? t('auth.signingIn') : t('auth.signIn') }}</span>
        </button>
      </form>

      <p class="auth-switch">
        {{ t('auth.noAccount') }}
        <RouterLink :to="{ name: 'register' }" class="auth-link">{{ t('auth.createOne') }}</RouterLink>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { useAuthStore } from '../../stores/auth.store';
import { useI18n } from '../../composables/useI18n';
import brandLogo from '../../assets/sh-live-logo.png';
import LanguageSwitcher from '../../components/ui/LanguageSwitcher.vue';

const auth = useAuthStore();
const { t } = useI18n();

const form = reactive({ email: '', password: '' });
const errors = reactive({ email: '', password: '' });
const errorMessage = ref('');

function validate() {
  errors.email = '';
  errors.password = '';
  let valid = true;

  if (!form.email) {
    errors.email = t('auth.errEmailRequired');
    valid = false;
  } else if (!/\S+@\S+\.\S+/.test(form.email)) {
    errors.email = t('auth.errEmailInvalid');
    valid = false;
  }

  if (!form.password) {
    errors.password = t('auth.errPasswordRequired');
    valid = false;
  }

  return valid;
}

async function handleSubmit() {
  errorMessage.value = '';
  if (!validate()) return;

  try {
    await auth.login(form.email, form.password);
  } catch (err) {
    errorMessage.value = err.message || t('auth.loginFailed');
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  position: relative;
  overflow: hidden;
  background-color: var(--color-bg);
}

.auth-lang-bar {
  position: fixed;
  top: 1.25rem;
  right: 1.5rem;
  z-index: 20;
}

.auth-glow {
  position: fixed;
  top: -140px;
  left: 50%;
  transform: translateX(-50%);
  width: 720px;
  height: 420px;
  background: radial-gradient(ellipse, rgba(225, 29, 72, 0.08) 0%, rgba(180, 83, 9, 0.04) 45%, transparent 72%);
  pointer-events: none;
}

.auth-card {
  width: 100%;
  max-width: 430px;
  background: var(--color-bg-surface);
  border: var(--border-subtle);
  border-radius: var(--radius-xl);
  padding: 2.5rem 2.25rem;
  box-shadow: var(--shadow-lg);
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  position: relative;
  z-index: 10;
}

.auth-logo {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  margin-bottom: 0.25rem;
}

.auth-logo-img {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
  display: block;
  flex-shrink: 0;
  background: #ffffff;
  box-shadow: 0 2px 10px rgba(41, 37, 36, 0.12);
}

.logo-text {
  font-weight: 700;
  font-size: 1.15rem;
  color: var(--color-text);
}

.auth-title {
  font-size: 1.7rem;
  font-weight: 700;
  color: var(--color-text);
  margin: 0;
}

.auth-subtitle {
  font-size: 0.9rem;
  color: var(--color-text-muted);
  margin: -0.5rem 0 0;
}

.error-banner {
  background: var(--color-danger-tint);
  border: 1px solid var(--color-danger-border);
  color: var(--color-danger);
  border-radius: var(--radius-md);
  padding: 0.75rem 1rem;
  font-size: 0.85rem;
  line-height: 1.5;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.field-label {
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--color-text);
  letter-spacing: 0.01em;
}

.field-input {
  width: 100%;
  padding: 0.68rem 0.9rem;
  border-radius: var(--radius-md);
  border: var(--border-muted);
  background: var(--color-bg-surface);
  color: var(--color-text);
  font-size: 0.95rem;
  font-family: inherit;
  outline: none;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}

.field-input::placeholder { color: var(--color-text-faint); }

.field-input:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(225, 29, 72, 0.12);
}

.field-input--error {
  border-color: #fca5a5;
}

.field-input--error:focus {
  border-color: var(--color-danger);
  box-shadow: 0 0 0 3px rgba(190, 18, 60, 0.15);
}

.field-error {
  font-size: 0.78rem;
  color: var(--color-danger);
}

.btn-auth {
  width: 100%;
  padding: 0.78rem;
  margin-top: 0.25rem;
  border-radius: var(--radius-md);
  border: none;
  background: linear-gradient(135deg, var(--color-primary), var(--color-primary-hover));
  color: white;
  font-size: 0.95rem;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  transition: all var(--transition-base);
  box-shadow: 0 4px 14px rgba(225, 29, 72, 0.25);
}

.btn-auth:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(225, 29, 72, 0.32);
}

.btn-auth:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.auth-switch {
  text-align: center;
  font-size: 0.85rem;
  color: var(--color-text-muted);
  margin: 0;
}

.auth-link {
  color: var(--color-primary);
  font-weight: 700;
  text-decoration: none;
}

.auth-link:hover { text-decoration: underline; }
</style>
