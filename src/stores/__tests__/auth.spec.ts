import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const api = vi.hoisted(() => ({
  login:
    vi.fn<
      (input: unknown) => Promise<{ accessToken: string; tokenType: string; expiresIn: number }>
    >(),
  getCurrentUser: vi.fn<() => Promise<{ id: string; email: string }>>(),
  configureHttp:
    vi.fn<(config: { getToken?: () => string | null; onUnauthorized?: () => void }) => void>(),
}))
vi.mock('@/services/api', () => api)

import router from '@/router'
import { useAuthStore } from '@/stores/auth'

describe('auth store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    api.login.mockReset()
    api.getCurrentUser.mockReset()
    api.configureHttp.mockClear()
  })

  it('persists a successful login and loads the user', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_000)
    api.login.mockResolvedValue({ accessToken: 'secret', tokenType: 'Bearer', expiresIn: 60 })
    api.getCurrentUser.mockResolvedValue({ id: '1', email: 'ana@example.com' })
    const store = useAuthStore()
    await store.login({ email: 'ana@example.com', password: 'senha' })
    expect(store.user).toEqual({ id: '1', email: 'ana@example.com' })
    expect(localStorage.getItem('ev.auth.expiresAt')).toBe('61000')
    expect(localStorage.getItem('ev.auth.token')).toBe('secret')
  })

  it('exposes authentication only with token, future expiry and user', async () => {
    api.login.mockResolvedValue({ accessToken: 'secret', tokenType: 'Bearer', expiresIn: 60 })
    api.getCurrentUser.mockResolvedValue({ id: '1', email: 'a@b.com' })
    const store = useAuthStore()
    await store.login({ email: 'a@b.com', password: 'x' })
    expect(store.isAuthenticated).toBe(true)
  })

  it('restores a valid stored session', async () => {
    localStorage.setItem('ev.auth.token', 'secret')
    localStorage.setItem('ev.auth.expiresAt', String(Date.now() + 60_000))
    api.getCurrentUser.mockResolvedValue({ id: '1', email: 'a@b.com' })
    const store = useAuthStore()
    await expect(store.restore()).resolves.toBe(true)
    expect(store.user?.email).toBe('a@b.com')
  })

  it('rejects and clears an expired stored session', async () => {
    localStorage.setItem('ev.auth.token', 'secret')
    localStorage.setItem('ev.auth.expiresAt', String(Date.now() - 1))
    const store = useAuthStore()
    await expect(store.restore()).resolves.toBe(false)
    expect(localStorage.getItem('ev.auth.token')).toBeNull()
    expect(api.getCurrentUser).not.toHaveBeenCalled()
  })

  it('clears a session when restoration is unauthorized', async () => {
    localStorage.setItem('ev.auth.token', 'secret')
    localStorage.setItem('ev.auth.expiresAt', String(Date.now() + 60_000))
    api.getCurrentUser.mockRejectedValue(new Error('401'))
    const store = useAuthStore()
    await expect(store.restore()).resolves.toBe(false)
    expect(store.user).toBeNull()
    expect(localStorage.getItem('ev.auth.token')).toBeNull()
  })

  it('logout removes all persisted credentials', () => {
    localStorage.setItem('ev.auth.token', 'secret')
    localStorage.setItem('ev.auth.expiresAt', '9999999999999')
    const store = useAuthStore()
    store.logout()
    expect(localStorage.length).toBe(0)
    expect(store.isAuthenticated).toBe(false)
  })

  it('registers a token provider and global unauthorized logout', () => {
    const store = useAuthStore()
    const configuration = api.configureHttp.mock.calls[api.configureHttp.mock.calls.length - 1]?.[0]
    expect(configuration).toBeDefined()
    if (!configuration) throw new Error('HTTP configuration was not registered.')
    localStorage.setItem('ev.auth.token', 'secret')
    expect(configuration.getToken?.()).toBe('secret')
    configuration.onUnauthorized?.()
    expect(localStorage.getItem('ev.auth.token')).toBeNull()
    expect(store.user).toBeNull()
  })

  it('always clears loading after a failed login', async () => {
    api.login.mockRejectedValue(new Error('invalid'))
    const store = useAuthStore()
    await expect(store.login({ email: 'a@b.com', password: 'x' })).rejects.toThrow('invalid')
    expect(store.loading).toBe(false)
    expect(localStorage.length).toBe(0)
  })

  it('never exposes token in store state', () => {
    const store = useAuthStore()
    expect(JSON.stringify(store.$state)).not.toContain('secret')
    expect(Object.keys(store.$state)).not.toContain('token')
  })

  it('shares one restoration request across concurrent startup guards', async () => {
    localStorage.setItem('ev.auth.token', 'secret')
    localStorage.setItem('ev.auth.expiresAt', String(Date.now() + 60_000))
    api.getCurrentUser.mockResolvedValue({ id: '1', email: 'a@b.com' })
    const store = useAuthStore()

    await Promise.all([store.ensureRestored(), store.ensureRestored(), store.ensureRestored()])

    expect(api.getCurrentUser).toHaveBeenCalledOnce()
    expect(store.user?.email).toBe('a@b.com')
  })

  it('clears credentials and replaces the route after a protected 401', async () => {
    const replace = vi.spyOn(router, 'replace').mockResolvedValue(undefined)
    localStorage.setItem('ev.auth.token', 'secret')
    localStorage.setItem('ev.auth.expiresAt', String(Date.now() + 60_000))
    const store = useAuthStore()
    const configuration = api.configureHttp.mock.calls[api.configureHttp.mock.calls.length - 1]?.[0]

    await configuration?.onUnauthorized?.()

    expect(localStorage.getItem('ev.auth.token')).toBeNull()
    expect(store.user).toBeNull()
    expect(replace).toHaveBeenCalledExactlyOnceWith({ name: 'login' })
  })
})
