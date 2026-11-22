import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createVuestic } from 'vuestic-ui'

import EstoqueLookupView from '@/views/estoques/EstoqueLookupView.vue'
import {
  ApiError,
  getEstoque,
  listEstoques,
  type EstoqueLiquido,
  type PagedResult,
} from '@/services/api'
import { formatDateTime } from '@/utils/forms'

vi.mock('@/services/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/api')>()),
  listEstoques: vi.fn<typeof listEstoques>(),
  getEstoque: vi.fn<typeof getEstoque>(),
}))

enableAutoUnmount(afterEach)

const first: EstoqueLiquido = {
  id: '11111111-1111-4111-8111-111111111111',
  tipoRecipiente: 'vidro',
  quantidadeRecipientes: 3,
  volumeLitros: 8.75,
  mestrePreparo: 'Ana',
  localPreparo: 'Casa Verde',
  observacoes: 'Lote especial',
  criadoEm: '2026-10-11T10:00:00Z',
}
const second: EstoqueLiquido = {
  id: '22222222-2222-4222-8222-222222222222',
  tipoRecipiente: 'pet',
  quantidadeRecipientes: 5,
  volumeLitros: 12,
  mestrePreparo: 'Bia',
  localPreparo: 'Galpão 2',
  observacoes: null,
  criadoEm: '2026-10-10T09:00:00Z',
}

function page(
  items: EstoqueLiquido[] = [],
  current = 1,
  totalPages = items.length ? 1 : 0,
): PagedResult<EstoqueLiquido> {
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
  const wrapper = mount(EstoqueLookupView, {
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

const detailDialog = () => document.querySelector('[data-testid="stock-detail-modal"]')

describe('EstoqueLookupView', () => {
  beforeEach(() => {
    vi.mocked(listEstoques).mockReset()
    vi.mocked(listEstoques).mockResolvedValue(page())
    vi.mocked(getEstoque).mockReset()
    vi.mocked(getEstoque).mockResolvedValue(first)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('loads the first 20 stocks without filters on mount', async () => {
    const wrapper = await render()

    expect(listEstoques).toHaveBeenCalledExactlyOnceWith({ page: 1, pageSize: 20 })
    expect(wrapper.text()).toContain('Nenhum estoque encontrado')
  })

  it('renders every stock field in a semantic desktop table', async () => {
    vi.mocked(listEstoques).mockResolvedValue(page([first]))
    const wrapper = await render()

    expect(wrapper.get('[data-testid="stock-table"]').element.tagName).toBe('TABLE')
    const row = wrapper.get(`[data-stock-id="${first.id}"]`)
    expect(row.text()).toContain(first.id)
    expect(row.text()).toContain('Ana')
    expect(row.text()).toContain('Casa Verde')
    expect(row.text()).toContain('Lote especial')
    expect(row.text()).toContain('8,75 L')
    expect(row.text()).toContain('Vidro')
    expect(row.text()).toContain('3')
    expect(row.text()).toContain(formatDateTime(first.criadoEm))
  })

  it('renders the same stock information as cards on compact viewports', async () => {
    vi.mocked(listEstoques).mockResolvedValue(page([first]))
    const wrapper = await render(true)

    expect(wrapper.find('[data-testid="stock-table"]').exists()).toBe(false)
    const card = wrapper.get(`[data-stock-card="${first.id}"]`)
    for (const value of [
      first.id,
      'Ana',
      'Casa Verde',
      'Lote especial',
      '8,75 L',
      'Vidro',
      '3',
      formatDateTime(first.criadoEm),
    ]) {
      expect(card.text()).toContain(value)
    }
  })

  it('submits trimmed preparation filters on page one', async () => {
    const wrapper = await render()
    vi.mocked(listEstoques).mockClear()
    await wrapper.get('[data-testid="filter-master"] input').setValue('  Maria  ')
    await wrapper.get('[data-testid="filter-location"] input').setValue(' Galpão ')
    await wrapper.get('[data-testid="filter-notes"] input').setValue(' lote ')

    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(listEstoques).toHaveBeenCalledExactlyOnceWith({
      mestrePreparo: 'Maria',
      localPreparo: 'Galpão',
      observacoes: 'lote',
      page: 1,
      pageSize: 20,
    })
  })

  it('clears all filters and reloads the unfiltered first page', async () => {
    const wrapper = await render()
    await wrapper.get('[data-testid="filter-master"] input').setValue('Maria')
    await wrapper.get('[data-testid="filter-location"] input').setValue('Galpão')
    await wrapper.get('[data-testid="filter-notes"] input').setValue('lote')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    vi.mocked(listEstoques).mockClear()

    await wrapper.get('[data-testid="clear-filters"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="filter-master"] input').element).toHaveProperty('value', '')
    expect(wrapper.get('[data-testid="filter-location"] input').element).toHaveProperty('value', '')
    expect(wrapper.get('[data-testid="filter-notes"] input').element).toHaveProperty('value', '')
    expect(listEstoques).toHaveBeenCalledExactlyOnceWith({ page: 1, pageSize: 20 })
  })

  it('keeps applied filters while navigating even if the draft changes', async () => {
    vi.mocked(listEstoques).mockResolvedValue(page([first], 1, 2))
    const wrapper = await render()
    await wrapper.get('[data-testid="filter-master"] input').setValue('Maria')
    await wrapper.get('[data-testid="filter-location"] input').setValue('Galpão')
    await wrapper.get('[data-testid="filter-notes"] input').setValue('lote')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    await wrapper.get('[data-testid="filter-master"] input').setValue('Ainda não aplicada')
    vi.mocked(listEstoques).mockClear()
    vi.mocked(listEstoques).mockResolvedValue(page([second], 2, 2))

    await wrapper.get('[data-testid="next-page"]').trigger('click')
    await flushPromises()

    expect(listEstoques).toHaveBeenCalledExactlyOnceWith({
      mestrePreparo: 'Maria',
      localPreparo: 'Galpão',
      observacoes: 'lote',
      page: 2,
      pageSize: 20,
    })

    vi.mocked(listEstoques).mockClear()
    vi.mocked(listEstoques).mockResolvedValue(page([first], 1, 2))
    await wrapper.get('[data-testid="previous-page"]').trigger('click')
    await flushPromises()

    expect(listEstoques).toHaveBeenCalledExactlyOnceWith({
      mestrePreparo: 'Maria',
      localPreparo: 'Galpão',
      observacoes: 'lote',
      page: 1,
      pageSize: 20,
    })
  })

  it('disables previous and next at their respective boundaries', async () => {
    vi.mocked(listEstoques).mockResolvedValue(page([first], 1, 2))
    const wrapper = await render()

    expect(wrapper.get('[data-testid="previous-page"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="next-page"]').attributes('disabled')).toBeUndefined()

    vi.mocked(listEstoques).mockResolvedValue(page([second], 2, 2))
    await wrapper.get('[data-testid="next-page"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="previous-page"]').attributes('disabled')).toBeUndefined()
    expect(wrapper.get('[data-testid="next-page"]').attributes('disabled')).toBeDefined()
  })

  it('disables every action while loading and ignores a duplicate search', async () => {
    let resolve!: (value: PagedResult<EstoqueLiquido>) => void
    vi.mocked(listEstoques).mockReturnValue(
      new Promise((done) => {
        resolve = done
      }),
    )
    setViewport(false)
    const wrapper = mount(EstoqueLookupView, { global: { plugins: [createVuestic()] } })
    await Promise.resolve()

    expect(wrapper.get('[data-testid="stock-lookup-progress"]').text()).toContain(
      'Consultando estoques',
    )
    for (const testId of ['lookup-stock', 'clear-filters', 'previous-page', 'next-page']) {
      expect(wrapper.get(`[data-testid="${testId}"]`).attributes('disabled')).toBeDefined()
    }
    await wrapper.get('form').trigger('submit')
    expect(listEstoques).toHaveBeenCalledOnce()

    resolve(page([first]))
    await flushPromises()
  })

  it('clears stale results after failure and preserves the filter for retry', async () => {
    vi.mocked(listEstoques)
      .mockResolvedValueOnce(page([first]))
      .mockRejectedValueOnce(new ApiError('Serviço indisponível.', 503))
    const wrapper = await render()
    await wrapper.get('[data-testid="filter-master"] input').setValue('Maria')

    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find(`[data-stock-id="${first.id}"]`).exists()).toBe(false)
    expect(wrapper.text()).toContain('Serviço indisponível.')
    expect(wrapper.get('[data-testid="filter-master"] input').element).toHaveProperty(
      'value',
      'Maria',
    )
    expect(wrapper.get('[data-testid="lookup-stock"]').attributes('disabled')).toBeUndefined()
  })

  it('shows the empty state as a successful result rather than an error', async () => {
    const wrapper = await render()

    expect(wrapper.get('[data-testid="empty-stocks"]').text()).toContain(
      'Nenhum estoque encontrado',
    )
    expect(wrapper.find('[data-testid="lookup-error"]').exists()).toBe(false)
  })

  it('shows an explicit neutral value for missing observations', async () => {
    vi.mocked(listEstoques).mockResolvedValue(page([second]))
    const wrapper = await render()

    expect(wrapper.get(`[data-stock-id="${second.id}"]`).text()).toContain('Sem observações')
  })

  it('opens an accessible detail dialog with every stock field when a row is clicked', async () => {
    vi.mocked(listEstoques).mockResolvedValue(page([first]))
    const wrapper = await render()

    await wrapper.get(`[data-stock-id="${first.id}"]`).trigger('click')
    await flushPromises()

    expect(getEstoque).toHaveBeenCalledExactlyOnceWith(first.id)
    const dialog = detailDialog()
    expect(dialog).not.toBeNull()
    expect(dialog?.getAttribute('role')).toBe('dialog')
    expect(dialog?.getAttribute('aria-modal')).toBe('true')
    expect(dialog?.textContent).toContain('Detalhes do estoque')
    expect(dialog?.querySelector('[data-testid="estoque-id"]')?.textContent).toBe(first.id)
    expect(dialog?.querySelector('[data-testid="estoque-container"]')?.textContent).toBe('VIDRO')
    expect(dialog?.querySelector('[data-testid="estoque-quantity"]')?.textContent).toBe('3')
    expect(dialog?.querySelector('[data-testid="estoque-volume"]')?.textContent).toBe('8,75 L')
    expect(dialog?.querySelector('[data-testid="estoque-master"]')?.textContent).toBe('Ana')
    expect(dialog?.querySelector('[data-testid="estoque-location"]')?.textContent).toBe(
      'Casa Verde',
    )
    expect(dialog?.querySelector('[data-testid="estoque-notes"]')?.textContent).toBe(
      'Lote especial',
    )
    expect(dialog?.querySelector('[data-testid="estoque-created"]')?.textContent).toBe(
      formatDateTime(first.criadoEm),
    )
  })

  it('renders missing notes as Sem observações inside the detail dialog', async () => {
    vi.mocked(listEstoques).mockResolvedValue(page([second]))
    vi.mocked(getEstoque).mockResolvedValue(second)
    const wrapper = await render()

    await wrapper.get(`[data-stock-id="${second.id}"]`).trigger('click')
    await flushPromises()

    expect(detailDialog()?.querySelector('[data-testid="estoque-notes"]')?.textContent).toBe(
      'Sem observações',
    )
  })

  it('opens details from the row button with a descriptive label and no duplicate fetch', async () => {
    vi.mocked(listEstoques).mockResolvedValue(page([first]))
    const wrapper = await render()
    const button = wrapper.get(`[data-stock-id="${first.id}"] [data-testid="open-stock-detail"]`)

    expect(button.attributes('aria-label')).toBe('Ver detalhes do estoque de Ana')
    await button.trigger('click')
    await flushPromises()

    expect(getEstoque).toHaveBeenCalledExactlyOnceWith(first.id)
    expect(detailDialog()).not.toBeNull()
  })

  it('opens the same detail dialog when a compact card is clicked', async () => {
    vi.mocked(listEstoques).mockResolvedValue(page([first]))
    const wrapper = await render(true)

    await wrapper.get(`[data-stock-card="${first.id}"]`).trigger('click')
    await flushPromises()

    expect(getEstoque).toHaveBeenCalledExactlyOnceWith(first.id)
    expect(detailDialog()?.querySelector('[data-testid="estoque-id"]')?.textContent).toBe(first.id)
  })

  it('opens details from the card button with a descriptive label and no duplicate fetch', async () => {
    vi.mocked(listEstoques).mockResolvedValue(page([first]))
    const wrapper = await render(true)
    const button = wrapper.get(`[data-stock-card="${first.id}"] [data-testid="open-stock-detail"]`)

    expect(button.attributes('aria-label')).toBe('Ver detalhes do estoque de Ana')
    await button.trigger('click')
    await flushPromises()

    expect(getEstoque).toHaveBeenCalledExactlyOnceWith(first.id)
    expect(detailDialog()?.querySelector('[data-testid="estoque-id"]')?.textContent).toBe(first.id)
  })

  it('shows loading status inside the dialog while the detail is pending', async () => {
    vi.mocked(listEstoques).mockResolvedValue(page([first]))
    let resolve!: (value: EstoqueLiquido) => void
    vi.mocked(getEstoque).mockReturnValue(
      new Promise((done) => {
        resolve = done
      }),
    )
    const wrapper = await render()

    await wrapper.get(`[data-stock-id="${first.id}"]`).trigger('click')
    await flushPromises()

    const progress = detailDialog()?.querySelector('[data-testid="stock-detail-progress"]')
    expect(progress?.getAttribute('role')).toBe('status')
    expect(progress?.textContent).toContain('Carregando detalhes…')
    expect(detailDialog()?.querySelector('[data-testid="estoque-id"]')).toBeNull()

    resolve(first)
    await flushPromises()
  })

  it('reports a detail failure inside the dialog and recovers on retry', async () => {
    vi.mocked(listEstoques).mockResolvedValue(page([first]))
    vi.mocked(getEstoque).mockRejectedValueOnce(new ApiError('Estoque não encontrado.', 404))
    const wrapper = await render()

    await wrapper.get(`[data-stock-id="${first.id}"]`).trigger('click')
    await flushPromises()

    const failedDialog = detailDialog()
    expect(
      failedDialog?.querySelector('[data-testid="stock-detail-error"]')?.getAttribute('role'),
    ).toBe('alert')
    expect(failedDialog?.textContent).toContain('Estoque não encontrado.')
    expect(failedDialog?.querySelector('[data-testid="estoque-id"]')).toBeNull()

    failedDialog
      ?.querySelector('[data-testid="retry-stock-detail"]')
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await flushPromises()

    expect(getEstoque).toHaveBeenCalledTimes(2)
    expect(getEstoque).toHaveBeenLastCalledWith(first.id)
    expect(detailDialog()?.querySelector('[data-testid="estoque-id"]')?.textContent).toBe(first.id)
  })

  it('closes the detail dialog from the footer keeping the current results, filters and page', async () => {
    vi.mocked(listEstoques).mockResolvedValue(page([first], 1, 2))
    const wrapper = await render()
    await wrapper.get('[data-testid="filter-master"] input').setValue('Ana')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    vi.mocked(listEstoques).mockResolvedValue(page([second], 2, 2))
    await wrapper.get('[data-testid="next-page"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('2 / 2')

    await wrapper.get(`[data-stock-id="${second.id}"]`).trigger('click')
    await flushPromises()
    expect(detailDialog()).not.toBeNull()

    detailDialog()
      ?.querySelector('[data-testid="close-stock-detail"]')
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await vi.waitFor(() => {
      expect(detailDialog()).toBeNull()
    })

    expect(wrapper.find(`[data-stock-id="${second.id}"]`).exists()).toBe(true)
    expect(wrapper.get('[data-testid="filter-master"] input').element).toHaveProperty(
      'value',
      'Ana',
    )
    expect(wrapper.text()).toContain('2 / 2')
  })

  it('keeps only the latest detail response when rows are opened in sequence', async () => {
    vi.mocked(listEstoques).mockResolvedValue(page([first, second]))
    let resolveFirst!: (value: EstoqueLiquido) => void
    vi.mocked(getEstoque)
      .mockReturnValueOnce(
        new Promise((done) => {
          resolveFirst = done
        }),
      )
      .mockResolvedValue(second)
    const wrapper = await render()

    await wrapper.get(`[data-stock-id="${first.id}"]`).trigger('click')
    await wrapper.get(`[data-stock-id="${second.id}"]`).trigger('click')
    await flushPromises()
    resolveFirst(first)
    await flushPromises()

    expect(detailDialog()?.querySelector('[data-testid="estoque-id"]')?.textContent).toBe(second.id)
    expect(detailDialog()?.querySelector('[data-testid="estoque-master"]')?.textContent).toBe('Bia')
  })

  it('discards a late response after the dialog is closed', async () => {
    vi.mocked(listEstoques).mockResolvedValue(page([first]))
    let resolve!: (value: EstoqueLiquido) => void
    vi.mocked(getEstoque).mockReturnValue(
      new Promise((done) => {
        resolve = done
      }),
    )
    const wrapper = await render()

    await wrapper.get(`[data-stock-id="${first.id}"]`).trigger('click')
    detailDialog()
      ?.querySelector('[data-testid="close-stock-detail"]')
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    resolve(first)
    await flushPromises()
    await vi.waitFor(() => {
      expect(detailDialog()).toBeNull()
    })

    expect(wrapper.find(`[data-stock-id="${first.id}"]`).exists()).toBe(true)
  })
})
