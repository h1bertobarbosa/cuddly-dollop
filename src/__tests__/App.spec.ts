import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

import App from '@/App.vue'
import { useAuthStore } from '@/stores/auth'

const RouterView = { template: '<main data-testid="route-view">Conteúdo da rota</main>' }

function setup() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const auth = useAuthStore()
  return {
    auth,
    mountApp: () => mount(App, { global: { plugins: [pinia], stubs: { RouterView } } }),
  }
}

describe('App startup', () => {
  beforeEach(() => localStorage.clear())

  it('restores a public startup exactly once and renders the route outlet', async () => {
    const { auth, mountApp } = setup()
    auth.restore = vi.fn<() => Promise<boolean>>().mockResolvedValue(false)
    const wrapper = mountApp()
    await flushPromises()

    expect(auth.restore).toHaveBeenCalledOnce()
    expect(wrapper.get('[data-testid="route-view"]').text()).toBe('Conteúdo da rota')
  })

  it('restores an authenticated startup exactly once before keeping the route outlet', async () => {
    const { auth, mountApp } = setup()
    auth.restore = vi.fn<() => Promise<boolean>>(async () => {
      auth.$patch({ user: { id: '1', email: 'ana@example.com' } })
      return true
    })
    const wrapper = mountApp()
    await flushPromises()

    expect(auth.restore).toHaveBeenCalledOnce()
    expect(auth.user?.email).toBe('ana@example.com')
    expect(wrapper.find('[data-testid="route-view"]').exists()).toBe(true)
  })
})
