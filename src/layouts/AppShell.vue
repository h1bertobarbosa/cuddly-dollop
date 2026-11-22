<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useCompactViewport } from '@/utils/useCompactViewport'

const auth = useAuthStore()
const router = useRouter()
const isCompact = useCompactViewport()
const links = computed(() => [
  { to: { name: 'dashboard' }, icon: 'space_dashboard', label: 'Painel' },
  { to: { name: 'estoque-create' }, icon: 'water_drop', label: 'Novo estoque' },
  { to: { name: 'estoque-lookup' }, icon: 'search', label: 'Consultar estoque' },
  { to: { name: 'sessao-create' }, icon: 'eco', label: 'Nova sessão' },
  { to: { name: 'sessao-lookup' }, icon: 'manage_search', label: 'Consultar sessão' },
  ...(auth.user?.isAdmin ? [{ to: { name: 'users' }, icon: 'group', label: 'Usuários' }] : []),
  { to: { name: 'own-password' }, icon: 'lock', label: 'Minha senha' },
])
async function logout() {
  auth.logout()
  await router.replace({ name: 'login' })
}
</script>

<template>
  <div class="shell">
    <a class="skip-link" href="#main-content">Ir para o conteúdo</a>
    <va-sidebar
      v-if="!isCompact"
      class="sidebar"
      aria-label="Navegação principal"
      data-testid="desktop-navigation"
    >
      <div class="brand">
        <span class="brand-mark">EV</span><strong>Estoque<br />Vegetal</strong>
      </div>
      <nav class="nav-list">
        <router-link v-for="link in links" :key="link.label" :to="link.to" class="nav-link">
          <span class="material-icons" aria-hidden="true">{{ link.icon }}</span
          ><span>{{ link.label }}</span>
        </router-link>
      </nav>
      <div class="identity">
        <span>{{ auth.user?.isAdmin ? 'Administrador' : 'Operador' }}</span
        ><strong v-if="auth.user?.name" data-testid="user-name">{{ auth.user.name }}</strong
        ><strong data-testid="user-email">{{ auth.user?.email }}</strong
        ><va-button preset="secondary" size="small" data-testid="logout" @click="logout"
          >Sair da conta</va-button
        >
      </div>
    </va-sidebar>

    <va-navbar v-if="isCompact" class="mobile-header">
      <span class="brand-mark">EV</span><strong>Estoque Vegetal</strong>
      <va-button
        preset="plain"
        aria-label="Sair da conta"
        data-testid="mobile-logout"
        @click="logout"
        ><span class="material-icons">logout</span></va-button
      >
    </va-navbar>
    <nav
      v-if="isCompact"
      class="mobile-nav"
      aria-label="Navegação principal"
      data-testid="mobile-navigation"
      data-compact="true"
    >
      <router-link
        v-for="link in links"
        :key="link.label"
        :to="link.to"
        class="mobile-link"
        :aria-label="link.label"
      >
        <span class="material-icons" aria-hidden="true">{{ link.icon }}</span
        ><span>{{ link.label }}</span>
      </router-link>
    </nav>

    <main id="main-content" class="main"><router-view /></main>
  </div>
</template>

<style scoped>
.shell {
  min-height: 100vh;
  min-width: 0;
}
.skip-link {
  position: fixed;
  z-index: 20;
  top: 0.5rem;
  left: 0.5rem;
  padding: 0.75rem 1rem;
  background: var(--ev-ink);
  color: var(--ev-surface);
  transform: translateY(-150%);
}
.skip-link:focus {
  transform: translateY(0);
}
.sidebar {
  display: none;
}
.mobile-header {
  min-height: 4rem;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: max(0.75rem, env(safe-area-inset-top)) 1rem 0.75rem;
  background: var(--ev-leaf-dark);
  color: oklch(96% 0.02 110);
}
.mobile-header .va-button {
  margin-left: auto;
}
.brand-mark {
  display: grid;
  place-items: center;
  width: 2.25rem;
  aspect-ratio: 1;
  border-radius: 50% 50% 42% 58%;
  background: var(--ev-clay);
  color: var(--ev-ink);
  font-weight: 800;
  transform: rotate(-8deg);
}
.mobile-nav {
  position: sticky;
  z-index: 10;
  top: 0;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(4.5rem, 1fr);
  overflow-x: auto;
  background: var(--ev-surface);
  border-bottom: 1px solid var(--ev-border);
}
.mobile-link {
  min-height: 4rem;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 0.1rem;
  padding: 0.35rem 0.2rem;
  color: var(--ev-muted);
  text-decoration: none;
  font-size: 0.7rem;
  text-align: center;
}
.mobile-link .material-icons {
  font-size: 1.25rem;
}
.router-link-active {
  color: var(--ev-leaf-dark);
  font-weight: 700;
}
.main {
  min-width: 0;
}
@media (min-width: 48rem) {
  .shell {
    display: grid;
    grid-template-columns: 17rem minmax(0, 1fr);
  }
  .mobile-header,
  .mobile-nav {
    display: none;
  }
  .sidebar {
    position: sticky;
    top: 0;
    height: 100vh;
    display: flex;
    flex-direction: column;
    padding: 2rem 1.25rem;
    background: var(--ev-leaf-dark);
    color: oklch(96% 0.02 110);
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    font-size: 1.2rem;
    line-height: 1.05;
    margin-bottom: 3rem;
  }
  .nav-list {
    display: grid;
    gap: 0.35rem;
  }
  .nav-link {
    min-height: 2.9rem;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.65rem 0.8rem;
    border-radius: 0.4rem;
    color: oklch(89% 0.03 120);
    text-decoration: none;
  }
  .nav-link.router-link-active {
    background: oklch(38% 0.1 145);
    color: oklch(98% 0.015 110);
  }
  .identity {
    display: grid;
    gap: 0.4rem;
    margin-top: auto;
    padding-top: 1rem;
    border-top: 1px solid oklch(48% 0.07 145);
    overflow-wrap: anywhere;
  }
  .identity span {
    color: oklch(80% 0.04 125);
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
}
</style>
