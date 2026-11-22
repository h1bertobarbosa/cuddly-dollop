import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter, type RouteLocationNormalized } from 'vue-router'
import { accessGuard, routes } from '@/router'
import { useAuthStore } from '@/stores/auth'

const location = (overrides: Partial<RouteLocationNormalized>) =>
  ({ fullPath: '/', meta: {}, ...overrides }) as RouteLocationNormalized

describe('application routing', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('redirects anonymous protected navigation with its return target', async () => {
    expect(
      await accessGuard(location({ fullPath: '/estoques/novo', meta: { requiresAuth: true } })),
    ).toEqual({ name: 'login', query: { returnTo: '/estoques/novo' } })
  })

  it('redirects authenticated users away from login', async () => {
    localStorage.setItem('ev.auth.token', 'secret')
    localStorage.setItem('ev.auth.expiresAt', String(Date.now() + 60_000))
    useAuthStore().$patch({ user: { id: '1', email: 'a@b.com' } })
    expect(await accessGuard(location({ fullPath: '/login', meta: { publicOnly: true } }))).toEqual(
      { name: 'dashboard' },
    )
  })

  it('redirects authenticated users away from the public signup', async () => {
    localStorage.setItem('ev.auth.token', 'secret')
    localStorage.setItem('ev.auth.expiresAt', String(Date.now() + 60_000))
    useAuthStore().$patch({ user: { id: '1', email: 'a@b.com' } })
    expect(
      await accessGuard(location({ fullPath: '/cadastro', meta: { publicOnly: true } })),
    ).toEqual({ name: 'dashboard' })
  })

  it('allows anonymous navigation to the public signup', async () =>
    expect(
      await accessGuard(location({ fullPath: '/cadastro', meta: { publicOnly: true } })),
    ).toBeUndefined())

  it('blocks non-admin navigation to user management', async () => {
    localStorage.setItem('ev.auth.token', 'secret')
    localStorage.setItem('ev.auth.expiresAt', String(Date.now() + 60_000))
    useAuthStore().$patch({ user: { id: '1', email: 'a@b.com', isAdmin: false } })
    expect(
      await accessGuard(
        location({ fullPath: '/usuarios', meta: { requiresAuth: true, requiresAdmin: true } }),
      ),
    ).toEqual({ name: 'dashboard' })
    useAuthStore().$patch({ user: { id: '1', email: 'a@b.com', isAdmin: true } })
    expect(
      await accessGuard(
        location({ fullPath: '/usuarios', meta: { requiresAuth: true, requiresAdmin: true } }),
      ),
    ).toBeUndefined()
  })

  it('allows anonymous navigation to login', async () =>
    expect(
      await accessGuard(location({ fullPath: '/login', meta: { publicOnly: true } })),
    ).toBeUndefined())

  it('defines every approved application route', () => {
    const root = routes.find((route) => route.path === '/')
    const publicPaths = routes.filter((route) => route.path !== '/').map((route) => route.path)
    expect([...publicPaths, ...(root?.children ?? []).map((route) => `/${route.path}`)]).toEqual([
      '/login',
      '/cadastro',
      '/',
      '/estoques/novo',
      '/estoques/consultar',
      '/sessoes/nova',
      '/sessoes/consultar',
      '/usuarios',
      '/minha-senha',
    ])
  })

  it('restores authentication before a real router keeps a protected reload destination', async () => {
    localStorage.setItem('ev.auth.token', 'secret')
    localStorage.setItem('ev.auth.expiresAt', String(Date.now() + 60_000))
    const auth = useAuthStore()
    let release!: () => void
    const pendingRestore = new Promise<void>((resolve) => {
      release = resolve
    })
    auth.ensureRestored = vi.fn<typeof auth.ensureRestored>(async () => {
      await pendingRestore
      auth.$patch({ user: { id: '1', email: 'a@b.com' } })
      return true
    })
    const testRouter = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: '/login',
          name: 'login',
          component: { template: '<div />' },
          meta: { publicOnly: true },
        },
        {
          path: '/estoques/novo',
          name: 'estoque-create',
          component: { template: '<div />' },
          meta: { requiresAuth: true },
        },
      ],
    })
    testRouter.beforeEach(accessGuard)

    let navigationSettled = false
    const navigation = testRouter.push('/estoques/novo').finally(() => {
      navigationSettled = true
    })
    await flushPromises()

    expect(navigationSettled).toBe(false)
    expect(auth.ensureRestored).toHaveBeenCalledOnce()

    release()
    await navigation

    expect(testRouter.currentRoute.value.fullPath).toBe('/estoques/novo')
    expect(auth.user?.email).toBe('a@b.com')
  })
})
