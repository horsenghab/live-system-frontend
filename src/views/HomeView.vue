<template>
  <div class="home-view">
    <!-- Hero -->
    <section class="hero">
      <div class="hero-glow" aria-hidden="true"></div>
      <div class="hero-content">
        <div class="status-pill">
          <span class="status-dot"></span>
          Phase 1 — Foundation Ready
        </div>

        <h1 class="hero-title">
          <span class="gradient-text">SH Live System</span>
        </h1>

        <p class="hero-subtitle">
          Multi-tenant SaaS for Facebook Live sellers.<br />
          Turn comments into orders, automatically.
        </p>

        <div class="stack-badges">
          <span class="badge">Vue 3</span>
          <span class="badge">Vite</span>
          <span class="badge">Pinia</span>
          <span class="badge">Axios</span>
          <span class="badge">Vue Router</span>
          <span class="badge separator">·</span>
          <span class="badge">Express</span>
          <span class="badge">MySQL</span>
          <span class="badge">Node.js</span>
        </div>

        <div class="cta-row">
          <a
            id="btn-health-check"
            :href="healthUrl"
            target="_blank"
            rel="noopener"
            class="btn btn-primary"
          >
            ⚡ Health Check
          </a>
        </div>
      </div>
    </section>

    <!-- Roadmap -->
    <section class="roadmap">
      <h2 class="section-title">Development Roadmap</h2>
      <div class="roadmap-grid">
        <div
          v-for="phase in phases"
          :key="phase.id"
          class="phase-card"
          :class="{ 'phase-card--done': phase.done, 'phase-card--active': phase.active }"
        >
          <div class="phase-header">
            <span class="phase-number">{{ phase.id }}</span>
            <span class="phase-status">{{ phase.done ? '✓' : phase.active ? '→' : '·' }}</span>
          </div>
          <h3 class="phase-name">{{ phase.name }}</h3>
          <ul class="phase-items">
            <li v-for="item in phase.items" :key="item">{{ item }}</li>
          </ul>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
const healthUrl = `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api/v1'}/health`;

const phases = [
  {
    id: 1,
    name: 'Foundation',
    done: true,
    active: false,
    items: ['Project structure', 'Express + MySQL', 'Vue 3 + Vite', 'Pinia + Router', 'Error handling', 'Logging'],
  },
  {
    id: 2,
    name: 'Authentication',
    done: false,
    active: false,
    items: ['Register / Login', 'JWT + HTTP-only cookies', 'Refresh token', 'Auth middleware'],
  },
  {
    id: 3,
    name: 'Products',
    done: false,
    active: false,
    items: ['Product CRUD', 'Product codes', 'Stock management', 'Stock movements'],
  },
  {
    id: 4,
    name: 'Orders',
    done: false,
    active: false,
    items: ['Order creation', 'Stock reservation', 'Confirm / Cancel', 'Order items snapshot'],
  },
  {
    id: 5,
    name: 'Mock Facebook',
    done: false,
    active: false,
    items: ['Mock live session', 'Mock comments', 'Comment pipeline', 'Rule engine'],
  },
  {
    id: 6,
    name: 'Real-time Dashboard',
    done: false,
    active: false,
    items: ['Socket.IO', 'Live order feed', 'Stock updates', 'Comment stream'],
  },
];
</script>

<style scoped>
.home-view {
  display: flex;
  flex-direction: column;
  gap: 5rem;
}

/* ── Hero ─────────────────────────────────────── */
.hero {
  position: relative;
  display: flex;
  justify-content: center;
  padding: 5rem 0 3rem;
  overflow: hidden;
}

.hero-glow {
  position: absolute;
  top: -80px;
  left: 50%;
  transform: translateX(-50%);
  width: 600px;
  height: 300px;
  background: radial-gradient(ellipse, rgba(139, 92, 246, 0.25) 0%, transparent 70%);
  pointer-events: none;
}

.hero-content {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 1.5rem;
  max-width: 700px;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  padding: 0.3rem 0.8rem;
  border-radius: 9999px;
  background: rgba(52, 211, 153, 0.1);
  color: #34d399;
  border: 1px solid rgba(52, 211, 153, 0.25);
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #34d399;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

.hero-title {
  font-size: clamp(2.5rem, 6vw, 4rem);
  font-weight: 800;
  line-height: 1.1;
  margin: 0;
}

.gradient-text {
  background: linear-gradient(135deg, #a78bfa 0%, #60a5fa 50%, #34d399 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.hero-subtitle {
  font-size: 1.1rem;
  line-height: 1.7;
  color: var(--color-text-muted);
  margin: 0;
}

.stack-badges {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.4rem;
}

.badge {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.3rem 0.65rem;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: var(--color-text-muted);
}

.badge.separator {
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.2);
}

.cta-row {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  justify-content: center;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.65rem 1.4rem;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 600;
  text-decoration: none;
  transition: all 0.2s ease;
  cursor: pointer;
  border: none;
}

.btn-primary {
  background: linear-gradient(135deg, #7c3aed, #2563eb);
  color: white;
  box-shadow: 0 4px 15px rgba(124, 58, 237, 0.4);
}

.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(124, 58, 237, 0.5);
}

/* ── Roadmap ─────────────────────────────────── */
.roadmap {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.section-title {
  font-size: 1.3rem;
  font-weight: 700;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin: 0;
}

.roadmap-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 1rem;
}

.phase-card {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 12px;
  padding: 1.25rem;
  transition: border-color 0.2s;
}

.phase-card:hover {
  border-color: rgba(255, 255, 255, 0.15);
}

.phase-card--done {
  border-color: rgba(52, 211, 153, 0.3);
  background: rgba(52, 211, 153, 0.05);
}

.phase-card--active {
  border-color: rgba(167, 139, 250, 0.4);
  background: rgba(167, 139, 250, 0.06);
}

.phase-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.5rem;
}

.phase-number {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--color-text-muted);
  letter-spacing: 0.05em;
}

.phase-status {
  font-size: 0.85rem;
  color: #34d399;
}

.phase-name {
  font-size: 0.95rem;
  font-weight: 700;
  margin: 0 0 0.75rem;
}

.phase-items {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.phase-items li {
  font-size: 0.78rem;
  color: var(--color-text-muted);
  padding-left: 1rem;
  position: relative;
}

.phase-items li::before {
  content: '·';
  position: absolute;
  left: 0;
}
</style>
