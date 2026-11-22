import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createVuestic } from 'vuestic-ui'

import AppShell from '@/layouts/AppShell.vue'
import { useAuthStore } from '@/stores/auth'
import EstoqueCreateView from '@/views/estoques/EstoqueCreateView.vue'
import EstoqueLookupView from '@/views/estoques/EstoqueLookupView.vue'
import SessaoCreateView from '@/views/sessoes/SessaoCreateView.vue'
import SessaoLookupView from '@/views/sessoes/SessaoLookupView.vue'

vi.mock('vue-router', async (original) => ({
  ...(await original()),
  useRouter: () => ({ replace: vi.fn<(target: unknown) => Promise<void>>() }),
}))

function setViewport(width: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width })
  vi.stubGlobal(
    'matchMedia',
    vi.fn<
      (
        query: string,
      ) => Pick<MediaQueryList, 'matches' | 'media' | 'addEventListener' | 'removeEventListener'>
    >((query) => ({
      matches: query === '(max-width: 767px)' ? width <= 767 : false,
      media: query,
      addEventListener: vi.fn<MediaQueryList['addEventListener']>(),
      removeEventListener: vi.fn<MediaQueryList['removeEventListener']>(),
    })),
  )
}

const shellStubs = {
  RouterLink: { props: ['to'], template: '<a :data-route="to.name"><slot /></a>' },
  RouterView: { template: '<div />' },
  VaButton: { template: '<button><slot /></button>' },
  VaSidebar: { template: '<aside><slot /></aside>' },
  VaNavbar: { template: '<header><slot /></header>' },
}

function renderShell() {
  const pinia = createPinia()
  setActivePinia(pinia)
  useAuthStore().$patch({ user: { id: '1', email: 'ana@example.com' } })
  return mount(AppShell, { global: { plugins: [pinia], stubs: shellStubs } })
}

describe('375px responsive component state', () => {
  beforeAll(() =>
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    ),
  )
  afterAll(() => vi.unstubAllGlobals())

  it('renders compact navigation instead of desktop navigation at 375px', () => {
    setViewport(375)
    const wrapper = renderShell()

    expect(wrapper.get('[data-testid="mobile-navigation"]').isVisible()).toBe(true)
    expect(wrapper.find('[data-testid="desktop-navigation"]').exists()).toBe(false)
    expect(wrapper.findAll('[data-route]')).toHaveLength(6)
  })

  it('renders desktop navigation instead of compact navigation above the breakpoint', () => {
    setViewport(1024)
    const wrapper = renderShell()

    expect(wrapper.get('[data-testid="desktop-navigation"]').isVisible()).toBe(true)
    expect(wrapper.find('[data-testid="mobile-navigation"]').exists()).toBe(false)
    expect(wrapper.findAll('[data-route]')).toHaveLength(6)
  })

  it('exposes one-column state on every create and lookup form at 375px', () => {
    setViewport(375)
    const options = { global: { plugins: [createVuestic()] } }
    const wrappers = [
      mount(EstoqueCreateView, options),
      mount(EstoqueLookupView, options),
      mount(SessaoCreateView, options),
      mount(SessaoLookupView, options),
    ]

    expect(wrappers.map((wrapper) => wrapper.get('form').attributes('data-layout'))).toEqual([
      'single-column',
      'single-column',
      'single-column',
      'single-column',
    ])
  })
})
