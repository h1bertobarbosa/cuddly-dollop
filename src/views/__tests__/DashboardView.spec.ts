import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount, flushPromises } from '@vue/test-utils'
import DashboardView from '@/views/DashboardView.vue'
import { getEstoqueResumo } from '@/services/api'
import type { EstoqueResumo } from '@/services/api'
import { useAuthStore } from '@/stores/auth'

vi.mock('@/services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/api')>()
  return { ...actual, getEstoqueResumo: vi.fn<() => Promise<EstoqueResumo>>() }
})
const resumoMock = vi.mocked(getEstoqueResumo)

const VaButton = {
  props: ['to', 'ariaLabel'],
  template: '<a :data-route="to?.name" :aria-label="ariaLabel"><slot /></a>',
}
const EstoqueChartStub = {
  name: 'EstoqueChart',
  props: ['resumo'],
  template: '<div data-testid="stock-chart" />',
}

const resumo: EstoqueResumo = {
  totalLitros: 15,
  preparacoesLitros: 10,
  saldoLitros: 5,
  totalRegistros: 2,
  preparacoesRegistros: 1,
  saldoRegistros: 1,
}

function setup() {
  return mount(DashboardView, { global: { stubs: { VaButton, EstoqueChart: EstoqueChartStub } } })
}

describe('DashboardView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    useAuthStore().$patch({ user: { id: '1', email: 'ana@example.com' } })
    resumoMock.mockReset()
  })
  it('identifies the current user without exposing credentials', () => {
    resumoMock.mockResolvedValue(resumo)
    const wrapper = setup()
    expect(wrapper.get('[data-testid="current-user"]').text()).toBe('ana@example.com')
    expect(wrapper.text()).not.toContain('secret')
  })
  it('offers the four task-oriented destinations', () => {
    resumoMock.mockResolvedValue(resumo)
    const wrapper = setup()
    expect(wrapper.findAll('[data-route]').map((link) => link.attributes('data-route'))).toEqual([
      'estoque-create',
      'estoque-lookup',
      'sessao-create',
      'sessao-lookup',
    ])
  })
  it('gives every shortcut a meaningful heading and accessible action', () => {
    resumoMock.mockResolvedValue(resumo)
    const wrapper = setup()
    expect(wrapper.findAll('h3').map((heading) => heading.text())).toEqual([
      'Registrar estoque',
      'Encontrar estoque',
      'Registrar sessão',
      'Encontrar sessão',
    ])
    expect(wrapper.findAll('[aria-label]')).toHaveLength(4)
  })

  it('fetches the summary on mount and hands it to the chart', async () => {
    resumoMock.mockResolvedValue(resumo)
    const wrapper = setup()
    await flushPromises()

    expect(resumoMock).toHaveBeenCalledOnce()
    expect(wrapper.getComponent({ name: 'EstoqueChart' }).props('resumo')).toEqual(resumo)
    expect(wrapper.find('h2#stock-title').text()).toBe('Visão de estoque')
  })

  it('shows a status loading indicator before the summary arrives', async () => {
    let release!: (value: EstoqueResumo) => void
    resumoMock.mockReturnValue(
      new Promise((resolve) => {
        release = resolve
      }),
    )
    const wrapper = setup()
    await flushPromises()

    expect(wrapper.get('[data-testid="stock-loading"]').attributes('role')).toBe('status')
    expect(wrapper.find('[data-testid="stock-chart"]').exists()).toBe(false)

    release(resumo)
    await flushPromises()
    expect(wrapper.find('[data-testid="stock-loading"]').exists()).toBe(false)
    expect(wrapper.getComponent({ name: 'EstoqueChart' }).props('resumo')).toEqual(resumo)
    wrapper.unmount()
  })

  it('keeps quick actions when the summary fails and retries without duplicating calls', async () => {
    resumoMock.mockRejectedValueOnce(new Error('offline'))
    const wrapper = setup()
    await flushPromises()

    expect(wrapper.get('[data-testid="stock-error"]').text()).toContain(
      'Não foi possível carregar o resumo de estoque.',
    )
    expect(wrapper.get('[data-testid="stock-error-block"]').attributes('role')).toBe('alert')
    expect(wrapper.findAll('[data-route]')).toHaveLength(4)

    let release!: (value: EstoqueResumo) => void
    resumoMock.mockReturnValue(
      new Promise((resolve) => {
        release = resolve
      }),
    )
    const retry = wrapper.get('[data-testid="stock-retry"]')
    await retry.trigger('click')
    await retry.trigger('click')
    expect(resumoMock).toHaveBeenCalledTimes(2)

    release(resumo)
    await flushPromises()
    expect(wrapper.getComponent({ name: 'EstoqueChart' }).props('resumo')).toEqual(resumo)
    expect(wrapper.find('[data-testid="stock-error"]').exists()).toBe(false)
  })

  it('renders the chart for a zeroed inventory', async () => {
    resumoMock.mockResolvedValue({
      totalLitros: 0,
      preparacoesLitros: 0,
      saldoLitros: 0,
      totalRegistros: 0,
      preparacoesRegistros: 0,
      saldoRegistros: 0,
    })
    const wrapper = setup()
    await flushPromises()

    expect(wrapper.getComponent({ name: 'EstoqueChart' }).props('resumo').totalRegistros).toBe(0)
  })

  it('ignores a summary that resolves after the view is unmounted', async () => {
    let release!: (value: EstoqueResumo) => void
    resumoMock.mockReturnValue(new Promise((resolve) => { release = resolve }))
    const wrapper = setup()
    await flushPromises()
    const state = wrapper.vm as unknown as { resumo: EstoqueResumo | null; loading: boolean }

    wrapper.unmount()
    release(resumo)
    await flushPromises()

    expect(state.resumo).toBeNull()
    expect(state.loading).toBe(true)
  })
})
