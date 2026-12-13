<template>
  <div class="app-shell">
    <header class="app-header">
      <nav class="app-nav">
        <RouterLink to="/" class="app-logo">
          <span class="logo-icon">⚡</span>
          <span class="logo-text">{{ appName }}</span>
        </RouterLink>

        <nav class="app-nav-links">
          <RouterLink :to="{ name: 'products' }" class="nav-link" active-class="nav-link--active">
            Products
          </RouterLink>
          <RouterLink :to="{ name: 'orders' }" class="nav-link" active-class="nav-link--active">
            Orders
          </RouterLink>
        </nav>

        <div class="nav-links">
          <span v-if="auth.currentBusiness" class="nav-business">
            {{ auth.currentBusiness.name }}
          </span>
          <span v-if="auth.currentUser" class="nav-user">{{ auth.currentUser.name }}</span>
          <button
            v-if="auth.isAuthenticated"
            id="btn-logout"
            class="nav-logout"
            @click="handleLogout"
          >
            Sign out
          </button>
          <span v-else class="nav-badge">Phase 2 — Auth</span>
        </div>
      </nav>
    </header>

    <main class="app-main">
      <RouterView />
    </main>

    <footer class="app-footer">
      <p>{{ appName }} &copy; {{ year }}</p>
    </footer>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useAuthStore } from '../stores/auth.store';

const appName = import.meta.env.VITE_APP_NAME || 'SH Live System';
const year = computed(() => new Date().getFullYear());

const auth = useAuthStore();

function handleLogout() {
  auth.logout();
}
</script>

<style scoped>
.app-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.app-header {
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(15, 15, 25, 0.85);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.app-nav {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1.5rem;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.app-logo {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  text-decoration: none;
  font-weight: 700;
  font-size: 1.1rem;
  color: var(--color-text);
  transition: opacity 0.2s;
}

.app-logo:hover {
  opacity: 0.8;
}

.logo-icon {
  font-size: 1.3rem;
}

.logo-text {
  background: linear-gradient(135deg, #a78bfa, #60a5fa);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.app-nav-links {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  flex: 1;
  margin-left: 1.5rem;
}

.nav-link {
  padding: 0.35rem 0.75rem;
  border-radius: var(--radius-sm);
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--color-text-muted);
  text-decoration: none;
  transition: all var(--transition-fast);
}

.nav-link:hover { color: var(--color-text); background: rgba(255,255,255,0.05); }

.nav-link--active {
  color: var(--color-text);
  background: rgba(167, 139, 250, 0.12);
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.nav-badge {
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  padding: 0.25rem 0.6rem;
  border-radius: 9999px;
  background: rgba(167, 139, 250, 0.15);
  color: #a78bfa;
  border: 1px solid rgba(167, 139, 250, 0.3);
}

.nav-business {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--color-text-muted);
  padding: 0.2rem 0.6rem;
  border-radius: var(--radius-sm);
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.nav-user {
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

.nav-logout {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: var(--color-text-muted);
  border-radius: var(--radius-sm);
  padding: 0.3rem 0.75rem;
  font-size: 0.8rem;
  font-family: inherit;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.nav-logout:hover {
  border-color: rgba(248, 113, 113, 0.4);
  color: #fca5a5;
  background: rgba(248, 113, 113, 0.06);
}

.app-main {
  flex: 1;
  max-width: 1200px;
  width: 100%;
  margin: 0 auto;
  padding: 2rem 1.5rem;
}

.app-footer {
  padding: 1.5rem;
  text-align: center;
  font-size: 0.8rem;
  color: var(--color-text-muted);
  border-top: 1px solid rgba(255, 255, 255, 0.04);
}
</style>
