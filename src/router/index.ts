import { createRouter, createWebHistory, type RouteLocationNormalized } from 'vue-router'
import { setAuthRedirect, useAuthStore } from '@/stores/auth'

const AppShell = () => import('@/layouts/AppShell.vue')
const LoginView = () => import('@/views/LoginView.vue')
const SignUpView = () => import('@/views/SignUpView.vue')
const DashboardView = () => import('@/views/DashboardView.vue')
const EstoqueCreateView = () => import('@/views/estoques/EstoqueCreateView.vue')
const EstoqueLookupView = () => import('@/views/estoques/EstoqueLookupView.vue')
const SessaoCreateView = () => import('@/views/sessoes/SessaoCreateView.vue')
const SessaoLookupView = () => import('@/views/sessoes/SessaoLookupView.vue')

export async function accessGuard(to: RouteLocationNormalized) {
  const auth = useAuthStore()
  await auth.ensureRestored()
  if (to.meta.requiresAuth && !auth.isAuthenticated)
    return { name: 'login', query: { returnTo: to.fullPath } }
  if (to.meta.requiresAdmin && !auth.user?.isAdmin) return { name: 'dashboard' }
  if (to.meta.publicOnly && auth.isAuthenticated) return { name: 'dashboard' }
}

export const routes = [
  { path: '/login', name: 'login', component: LoginView, meta: { publicOnly: true } },
  { path: '/cadastro', name: 'signup', component: SignUpView, meta: { publicOnly: true } },
  {
    path: '/',
    component: AppShell,
    meta: { requiresAuth: true },
    children: [
      { path: '', name: 'dashboard', component: DashboardView },
      { path: 'estoques/novo', name: 'estoque-create', component: EstoqueCreateView },
      { path: 'estoques/consultar', name: 'estoque-lookup', component: EstoqueLookupView },
      { path: 'sessoes/nova', name: 'sessao-create', component: SessaoCreateView },
      { path: 'sessoes/consultar', name: 'sessao-lookup', component: SessaoLookupView },
      {
        path: 'usuarios',
        name: 'users',
        component: () => import('@/views/usuarios/UsersView.vue'),
        meta: { requiresAdmin: true },
      },
      {
        path: 'minha-senha',
        name: 'own-password',
        component: () => import('@/views/usuarios/OwnPasswordView.vue'),
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})
router.beforeEach(accessGuard)
setAuthRedirect(async () => {
  await router.replace({ name: 'login' })
})

export default router
