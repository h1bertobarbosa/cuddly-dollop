import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createVuestic } from 'vuestic-ui'

import SessaoLookupView from '@/views/sessoes/SessaoLookupView.vue'
import {
  ApiError,
  getSessao,
  listEstoques,
  listSessoes,
  type PagedResult,
  type Sessao,
  type SessaoResumo,
} from '@/services/api'
import { formatDate, formatDateTime } from '@/utils/forms'

vi.mock('@/services/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/api')>()),
  listSessoes: vi.fn<typeof listSessoes>(),
  getSessao: vi.fn<typeof getSessao>(),
  listEstoques: vi.fn<typeof listEstoques>(),
}))

enableAutoUnmount(afterEach)

const first: SessaoResumo = {
  id: '11111111-1111-4111-8111-111111111111',
  sessao: 'Sessão Aurora',
  data: '2026-10-15',
  tipoSessao: 'Concentração',
  dirigente: 'João Pereira',
  mestreAssistente: 'Maria Silva',
  quantidadeFiltradaLitros: 10,
  quantidadeConsumidaLitros: 7.5,
  saldoLitros: 2.5,
  copos: 30,
  criadoEm: '2026-10-15T12:00:00Z',
}
const second: SessaoResumo = {
  id: '22222222-2222-4222-8222-222222222222',
  sessao: 'Sessão Brejo',
  data: '2026-10-14',
  tipoSessao: 'Cerimônia',
  dirigente: 'Jonas Alves',
  mestreAssistente: 'Marina Souza',
  quantidadeFiltradaLitros: 8,
  quantidadeConsumidaLitros: 8,
  saldoLitros: 0,
  copos: 12,
  criadoEm: '2026-10-14T09:00:00Z',
}
const fullSession: Sessao = {
  id: '11111111-1111-4111-8111-111111111111',
  sessao: 'Sessão Aurora',
  data: '2026-10-15',
  tipoSessao: 'Concentração',
  dirigente: 'João Pereira',
  mestreAssistente: 'Maria Silva',
  auxiliar: 'Pedro Alves',
  explanacao: 'Tema de abertura',
  leituraDocumento: 'Documento 7',
  quantidadeFiltradaLitros: 10,
  saldoLitros: 2.5,
  quantidadeConsumidaLitros: 7.5,
  copos: 30,
  vegetal: [
    { estoqueId: '11111111-1111-4111-8111-111111111111', volumeLitros: 6 },
    { estoqueId: '22222222-2222-4222-8222-222222222222', volumeLitros: 4 },
  ],
  estoqueSaldoId: '33333333-3333-4333-8333-333333333333',
  criadoEm: '2026-10-15T12:00:00Z',
}
const estoques = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    tipoRecipiente: 'pet' as const,
    quantidadeRecipientes: 4,
    volumeLitros: 9.5,
    mestrePreparo: 'Maria Silva',
    localPreparo: 'Galpão 2',
    observacoes: 'Lote especial',
    criadoEm: '2026-10-14T12:00:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    tipoRecipiente: 'vidro' as const,
    quantidadeRecipientes: 2,
    volumeLitros: 8,
    mestrePreparo: 'Jonas Alves',
    localPreparo: 'Sala 2',
    observacoes: null,
    criadoEm: '2026-10-13T12:00:00Z',
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    tipoRecipiente: 'pet' as const,
    quantidadeRecipientes: 1,
    volumeLitros: 2.5,
    mestrePreparo: 'Marina Souza',
    localPreparo: 'Cozinha',
    observacoes: 'Ajuste',
    criadoEm: '2026-10-15T12:00:00Z',
  },
]
const estoquePage = {
  items: estoques,
  page: 1,
  pageSize: 100,
  totalCount: estoques.length,
  totalPages: 1,
}

function page(
  items: SessaoResumo[] = [],
  current = 1,
  totalPages = items.length ? 1 : 0,
): PagedResult<SessaoResumo> {
  return {
    items,
    page: current,
    pageSize: 20,
    totalCount: totalPages > 1 ? 24 : items.length,
    totalPages,
  }
}

function setViewport(compact: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn<
      (
        query: string,
      ) => Pick<MediaQueryList, 'matches' | 'media' | 'addEventListener' | 'removeEventListener'>
    >((query) => ({
      matches: compact && query === '(max-width: 767px)',
      media: query,
      addEventListener: vi.fn<MediaQueryList['addEventListener']>(),
      removeEventListener: vi.fn<MediaQueryList['removeEventListener']>(),
    })),
  )
}

async function render(compact = false) {
  setViewport(compact)
  const wrapper = mount(SessaoLookupView, {
    global: {
      plugins: [createVuestic()],
      // Va-modal teleporta o diálogo para o body dentro de um Transition; usar a
      // transição real garante que os atributos caiam no elemento .va-modal.
      stubs: { transition: false, 'transition-group': false },
    },
  })
  await flushPromises()
  return wrapper
}

const detailDialog = () => document.querySelector('[data-testid="session-detail-modal"]')

describe('SessaoLookupView', () => {
  beforeEach(() => {
    vi.mocked(listSessoes).mockReset()
    vi.mocked(listSessoes).mockResolvedValue(page())
    vi.mocked(getSessao).mockReset()
    vi.mocked(getSessao).mockResolvedValue(fullSession)
    vi.mocked(listEstoques).mockReset()
    vi.mocked(listEstoques).mockResolvedValue(estoquePage)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('loads the first 20 sessions without filters on mount', async () => {
    const wrapper = await render()

    expect(listSessoes).toHaveBeenCalledExactlyOnceWith({ page: 1, pageSize: 20 })
    expect(wrapper.text()).toContain('Nenhuma sessão encontrada')
  })

  it('renders every session field in a semantic desktop table', async () => {
    vi.mocked(listSessoes).mockResolvedValue(page([first]))
    const wrapper = await render()

    expect(wrapper.get('[data-testid="session-table"]').element.tagName).toBe('TABLE')
    const row = wrapper.get(`[data-session-id="${first.id}"]`)
    expect(row.text()).toContain(first.id)
    expect(row.text()).toContain(formatDate(first.data))
    expect(row.text()).toContain('Sessão Aurora')
    expect(row.text()).toContain('Concentração')
    expect(row.text()).toContain('João Pereira')
    expect(row.text()).toContain('Maria Silva')
    expect(row.text()).toContain('10 L')
    expect(row.text()).toContain('7,5 L')
    expect(row.text()).toContain('2,5 L')
    expect(row.text()).toContain('30')
    expect(row.text()).toContain(formatDateTime(first.criadoEm))
  })

  it('renders the same session information as cards on compact viewports', async () => {
    vi.mocked(listSessoes).mockResolvedValue(page([first]))
    const wrapper = await render(true)

    expect(wrapper.find('[data-testid="session-table"]').exists()).toBe(false)
    const card = wrapper.get(`[data-session-card="${first.id}"]`)
    for (const value of [
      first.id,
      formatDate(first.data),
      'Sessão Aurora',
      'Concentração',
      'João Pereira',
      'Maria Silva',
      '10 L',
      '7,5 L',
      '2,5 L',
      '30',
      formatDateTime(first.criadoEm),
    ]) {
      expect(card.text()).toContain(value)
    }
  })

  it('submits trimmed session filters with dates on page one', async () => {
    const wrapper = await render()
    vi.mocked(listSessoes).mockClear()
    await wrapper.get('[data-testid="filter-session"] input').setValue(' Aurora ')
    await wrapper.get('[data-testid="filter-type"] input').setValue('Concentração')
    await wrapper.get('[data-testid="filter-leader"] input').setValue(' João ')
    await wrapper.get('[data-testid="filter-assistant"] input').setValue('Maria')
    await wrapper.get('[data-testid="filter-date"] input').setValue('2026-10-15')
    await wrapper.get('[data-testid="filter-start-date"] input').setValue('2026-10-01')
    await wrapper.get('[data-testid="filter-end-date"] input').setValue('2026-10-31')

    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(listSessoes).toHaveBeenCalledExactlyOnceWith({
      sessao: 'Aurora',
      tipoSessao: 'Concentração',
      dirigente: 'João',
      mestreAssistente: 'Maria',
      data: '2026-10-15',
      dataInicial: '2026-10-01',
      dataFinal: '2026-10-31',
      page: 1,
      pageSize: 20,
    })
  })

  it('clears all seven filters and reloads the unfiltered first page', async () => {
    const wrapper = await render()
    await wrapper.get('[data-testid="filter-session"] input').setValue('Aurora')
    await wrapper.get('[data-testid="filter-type"] input').setValue('Concentração')
    await wrapper.get('[data-testid="filter-leader"] input').setValue('João')
    await wrapper.get('[data-testid="filter-assistant"] input').setValue('Maria')
    await wrapper.get('[data-testid="filter-date"] input').setValue('2026-10-15')
    await wrapper.get('[data-testid="filter-start-date"] input').setValue('2026-10-01')
    await wrapper.get('[data-testid="filter-end-date"] input').setValue('2026-10-31')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    vi.mocked(listSessoes).mockClear()

    await wrapper.get('[data-testid="clear-filters"]').trigger('click')
    await flushPromises()

    for (const testId of [
      'filter-session',
      'filter-type',
      'filter-leader',
      'filter-assistant',
      'filter-date',
      'filter-start-date',
      'filter-end-date',
    ]) {
      expect(wrapper.get(`[data-testid="${testId}"] input`).element).toHaveProperty('value', '')
    }
    expect(listSessoes).toHaveBeenCalledExactlyOnceWith({ page: 1, pageSize: 20 })
  })

  it('keeps applied filters while navigating even if the draft changes', async () => {
    vi.mocked(listSessoes).mockResolvedValue(page([first], 1, 2))
    const wrapper = await render()
    await wrapper.get('[data-testid="filter-leader"] input').setValue('João')
    await wrapper.get('[data-testid="filter-date"] input').setValue('2026-10-15')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    await wrapper.get('[data-testid="filter-leader"] input').setValue('Ainda não aplicada')
    vi.mocked(listSessoes).mockClear()
    vi.mocked(listSessoes).mockResolvedValue(page([second], 2, 2))

    await wrapper.get('[data-testid="next-page"]').trigger('click')
    await flushPromises()

    expect(listSessoes).toHaveBeenCalledExactlyOnceWith({
      dirigente: 'João',
      data: '2026-10-15',
      page: 2,
      pageSize: 20,
    })

    vi.mocked(listSessoes).mockClear()
    vi.mocked(listSessoes).mockResolvedValue(page([first], 1, 2))
    await wrapper.get('[data-testid="previous-page"]').trigger('click')
    await flushPromises()

    expect(listSessoes).toHaveBeenCalledExactlyOnceWith({
      dirigente: 'João',
      data: '2026-10-15',
      page: 1,
      pageSize: 20,
    })
  })

  it('disables previous and next at their respective boundaries', async () => {
    vi.mocked(listSessoes).mockResolvedValue(page([first], 1, 2))
    const wrapper = await render()

    expect(wrapper.get('[data-testid="previous-page"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="next-page"]').attributes('disabled')).toBeUndefined()

    vi.mocked(listSessoes).mockResolvedValue(page([second], 2, 2))
    await wrapper.get('[data-testid="next-page"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="previous-page"]').attributes('disabled')).toBeUndefined()
    expect(wrapper.get('[data-testid="next-page"]').attributes('disabled')).toBeDefined()
  })

  it('disables every action while loading and ignores a duplicate search', async () => {
    let resolve!: (value: PagedResult<SessaoResumo>) => void
    vi.mocked(listSessoes).mockReturnValue(
      new Promise((done) => {
        resolve = done
      }),
    )
    setViewport(false)
    const wrapper = mount(SessaoLookupView, { global: { plugins: [createVuestic()] } })
    await Promise.resolve()

    expect(wrapper.get('[data-testid="session-lookup-progress"]').text()).toContain(
      'Consultando sessões',
    )
    for (const testId of ['lookup-session', 'clear-filters', 'previous-page', 'next-page']) {
      expect(wrapper.get(`[data-testid="${testId}"]`).attributes('disabled')).toBeDefined()
    }
    await wrapper.get('form').trigger('submit')
    expect(listSessoes).toHaveBeenCalledOnce()

    resolve(page([first]))
    await flushPromises()
  })

  it('clears stale results after failure and preserves the filter for retry', async () => {
    vi.mocked(listSessoes)
      .mockResolvedValueOnce(page([first]))
      .mockRejectedValueOnce(new ApiError('Serviço indisponível.', 503))
    const wrapper = await render()
    await wrapper.get('[data-testid="filter-leader"] input').setValue('João')

    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find(`[data-session-id="${first.id}"]`).exists()).toBe(false)
    expect(wrapper.text()).toContain('Serviço indisponível.')
    expect(wrapper.get('[data-testid="filter-leader"] input').element).toHaveProperty(
      'value',
      'João',
    )
    expect(wrapper.get('[data-testid="lookup-session"]').attributes('disabled')).toBeUndefined()
  })

  it('shows the empty state as a successful result rather than an error', async () => {
    const wrapper = await render()

    expect(wrapper.get('[data-testid="empty-sessions"]').text()).toContain(
      'Nenhuma sessão encontrada',
    )
    expect(wrapper.find('[data-testid="lookup-error"]').exists()).toBe(false)
  })

  it('opens an accessible detail dialog with full session data when a row is clicked', async () => {
    vi.mocked(listSessoes).mockResolvedValue(page([first]))
    const wrapper = await render()

    await wrapper.get(`[data-session-id="${first.id}"]`).trigger('click')
    await flushPromises()

    expect(getSessao).toHaveBeenCalledExactlyOnceWith(first.id)
    const dialog = detailDialog()
    expect(dialog).not.toBeNull()
    expect(dialog?.getAttribute('role')).toBe('dialog')
    expect(dialog?.getAttribute('aria-modal')).toBe('true')
    expect(dialog?.textContent).toContain('Detalhes da sessão')
    expect(dialog?.textContent).toContain('Pedro Alves')
    expect(dialog?.textContent).toContain('Tema de abertura')
    expect(dialog?.textContent).toContain('Documento 7')
    expect(dialog?.querySelector('[data-testid="sessao-id"]')?.textContent).toBe(fullSession.id)
    expect(dialog?.querySelectorAll('[data-testid="vegetal-item"]').length).toBe(2)
    expect(dialog?.textContent).toContain('Maria Silva - Galpão 2 - Lote especial')
    expect(dialog?.textContent).toContain('Jonas Alves - Sala 2 - Sem observações')
    expect(dialog?.querySelector('[data-testid="saldo-stock"]')?.textContent).toBe(
      'Marina Souza - Cozinha - Ajuste',
    )
  })

  it('opens details from the row button without a duplicate fetch', async () => {
    vi.mocked(listSessoes).mockResolvedValue(page([first]))
    const wrapper = await render()
    const button = wrapper.get(
      `[data-session-id="${first.id}"] [data-testid="open-session-detail"]`,
    )

    expect(button.attributes('aria-label')).toBe('Ver detalhes da sessão Sessão Aurora')
    await button.trigger('click')
    await flushPromises()

    expect(getSessao).toHaveBeenCalledExactlyOnceWith(first.id)
    expect(detailDialog()).not.toBeNull()
  })

  it('opens the same detail dialog when a compact card is clicked', async () => {
    vi.mocked(listSessoes).mockResolvedValue(page([first]))
    const wrapper = await render(true)

    await wrapper.get(`[data-session-card="${first.id}"]`).trigger('click')
    await flushPromises()

    expect(getSessao).toHaveBeenCalledExactlyOnceWith(first.id)
    expect(detailDialog()?.textContent).toContain('Detalhes da sessão')
  })

  it('reports a detail failure inside the dialog and recovers on retry', async () => {
    vi.mocked(listSessoes).mockResolvedValue(page([first]))
    vi.mocked(getSessao).mockRejectedValueOnce(new ApiError('Sessão não encontrada.', 404))
    const wrapper = await render()

    await wrapper.get(`[data-session-id="${first.id}"]`).trigger('click')
    await flushPromises()

    const failedDialog = detailDialog()
    expect(
      failedDialog?.querySelector('[data-testid="session-detail-error"]')?.getAttribute('role'),
    ).toBe('alert')
    expect(failedDialog?.textContent).toContain('Sessão não encontrada.')
    expect(failedDialog?.querySelector('[data-testid="sessao-id"]')).toBeNull()

    failedDialog
      ?.querySelector('[data-testid="retry-session-detail"]')
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await flushPromises()

    expect(getSessao).toHaveBeenCalledTimes(2)
    expect(detailDialog()?.querySelector('[data-testid="sessao-id"]')?.textContent).toBe(
      fullSession.id,
    )
  })

  it('closes the detail dialog from the footer button', async () => {
    vi.mocked(listSessoes).mockResolvedValue(page([first]))
    const wrapper = await render()

    await wrapper.get(`[data-session-id="${first.id}"]`).trigger('click')
    await flushPromises()
    expect(detailDialog()).not.toBeNull()

    detailDialog()
      ?.querySelector('[data-testid="close-session-detail"]')
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await vi.waitFor(() => {
      expect(detailDialog()).toBeNull()
    })
  })
})
