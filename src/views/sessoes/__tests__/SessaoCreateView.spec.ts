import { beforeAll, afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createVuestic } from 'vuestic-ui'
import { nextTick } from 'vue'

import SessaoCreateView from '@/views/sessoes/SessaoCreateView.vue'
import { ApiError, createSessao, listEstoques } from '@/services/api'

vi.mock('@/services/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/api')>()),
  createSessao: vi.fn<typeof createSessao>(),
  listEstoques: vi.fn<typeof listEstoques>(),
}))

const stockA = '11111111-1111-4111-8111-111111111111'
const stockB = '22222222-2222-4222-8222-222222222222'
const stockC = '33333333-3333-4333-8333-333333333333'
const stockD = '44444444-4444-4444-8444-444444444444'
const stockE = '55555555-5555-4555-8555-555555555555'
const stocks = [
  {
    id: stockA,
    tipoRecipiente: 'pet' as const,
    quantidadeRecipientes: 10,
    volumeLitros: 12.345,
    mestrePreparo: 'Maria',
    localPreparo: 'Galpão 1',
    observacoes: 'Lote especial',
    criadoEm: '2026-10-11T12:00:00Z',
  },
  {
    id: stockB,
    tipoRecipiente: 'vidro' as const,
    quantidadeRecipientes: 5,
    volumeLitros: 2.222,
    mestrePreparo: 'João',
    localPreparo: 'Sala 2',
    observacoes: null,
    criadoEm: '2026-10-10T12:00:00Z',
  },
]
const stockPage = { items: stocks, page: 1, pageSize: 100, totalCount: 2, totalPages: 1 }
const response = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  sessao: 'Sessão Aurora',
  data: '2026-10-11',
  tipoSessao: 'Concentração',
  dirigente: 'Ana',
  mestreAssistente: 'Bia',
  auxiliar: 'Caio',
  explanacao: 'Tema',
  leituraDocumento: 'Doc',
  quantidadeFiltradaLitros: 3.333,
  saldoLitros: 0.5,
  quantidadeConsumidaLitros: 2.833,
  copos: 20,
  vegetal: [
    { estoqueId: stockA, volumeLitros: 1.111 },
    { estoqueId: stockB, volumeLitros: 2.222 },
  ],
  estoqueSaldoId: '33333333-3333-4333-8333-333333333333',
  criadoEm: '2026-10-11T14:00:00Z',
}

function render() {
  return mount(SessaoCreateView, { global: { plugins: [createVuestic()] } })
}
async function setField(wrapper: ReturnType<typeof render>, testId: string, value: string) {
  await wrapper
    .get(`[data-testid="${testId}"] input, [data-testid="${testId}"] textarea`)
    .setValue(value)
}
async function setItem(
  wrapper: ReturnType<typeof render>,
  index: number,
  id: string,
  volume: string,
) {
  wrapper.findAllComponents({ name: 'VaSelect' })[index]!.vm.$emit('update:modelValue', id)
  await nextTick()
  await setField(wrapper, `item-volume-${index}`, volume)
}
async function fillBase(wrapper: ReturnType<typeof render>) {
  await setField(wrapper, 'session-name', 'Sessão Aurora')
  await setField(wrapper, 'session-date', '2026-10-11')
  await setField(wrapper, 'session-type', 'Concentração')
  await setField(wrapper, 'leader', 'Ana')
  await setField(wrapper, 'assistant', 'Bia')
  await setField(wrapper, 'helper', 'Caio')
  await setField(wrapper, 'cups', '20')
  await setField(wrapper, 'balance', '0.5')
  await setField(wrapper, 'explanation', 'Tema')
  await setField(wrapper, 'reading', 'Doc')
  await setItem(wrapper, 0, stockA, '1.111')
}
async function submit(wrapper: ReturnType<typeof render>) {
  wrapper
    .get('form')
    .element.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  await flushPromises()
}

describe('SessaoCreateView', () => {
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
  beforeEach(() => {
    vi.mocked(createSessao).mockReset()
    vi.mocked(listEstoques).mockReset()
    vi.mocked(listEstoques).mockResolvedValue(stockPage)
  })

  it('loads every stock page and exposes recognizable positive-balance options on every row', async () => {
    vi.mocked(listEstoques)
      .mockResolvedValueOnce({
        items: [stocks[0]!, { ...stocks[0]!, id: stockC, volumeLitros: 0 }],
        page: 1,
        pageSize: 100,
        totalCount: 5,
        totalPages: 2,
      })
      .mockResolvedValueOnce({
        items: [
          stocks[1]!,
          { ...stocks[1]!, id: stockD, observacoes: '' },
          { ...stocks[1]!, id: stockE, observacoes: '   ' },
        ],
        page: 2,
        pageSize: 100,
        totalCount: 5,
        totalPages: 2,
      })
    const wrapper = render()
    await flushPromises()

    expect(listEstoques).toHaveBeenNthCalledWith(1, { page: 1, pageSize: 100 })
    expect(listEstoques).toHaveBeenNthCalledWith(2, { page: 2, pageSize: 100 })
    expect(wrapper.findAllComponents({ name: 'VaSelect' })[0]!.props('options')).toEqual([
      { text: '12,345 L - Maria - Galpão 1 - Lote especial', value: stockA },
      { text: '2,222 L - João - Sala 2 - Sem observações', value: stockB },
      { text: '2,222 L - João - Sala 2 - Sem observações', value: stockD },
      { text: '2,222 L - João - Sala 2 - Sem observações', value: stockE },
    ])

    await wrapper.get('[data-testid="add-item"]').trigger('click')
    expect(wrapper.findAllComponents({ name: 'VaSelect' })[1]!.props('options')).toEqual(
      wrapper.findAllComponents({ name: 'VaSelect' })[0]!.props('options'),
    )
  })

  it('disables the stock option and indicates loading while the collection is pending', async () => {
    let resolve!: (value: typeof stockPage) => void
    vi.mocked(listEstoques).mockReturnValue(
      new Promise((done) => {
        resolve = done
      }),
    )
    const wrapper = render()
    await nextTick()

    const select = wrapper.findAllComponents({ name: 'VaSelect' })[0]!
    expect(select.props('loading')).toBe(true)
    expect(select.props('disabled')).toBe(true)
    expect(wrapper.get('[data-testid="stock-loading"]').text()).toBe('Carregando estoques…')

    resolve(stockPage)
    await flushPromises()
  })

  it('retries a failed stock load without clearing the session form', async () => {
    let resolve!: (value: typeof stockPage) => void
    vi.mocked(listEstoques)
      .mockRejectedValueOnce(new ApiError('Falha.', 500))
      .mockReturnValueOnce(
        new Promise((done) => {
          resolve = done
        }),
      )
    const wrapper = render()
    await setField(wrapper, 'session-name', 'Sessão preservada')
    await flushPromises()

    expect(wrapper.get('[data-testid="stock-load-error"]').text()).toContain(
      'Não foi possível carregar os estoques.',
    )
    expect(wrapper.findAllComponents({ name: 'VaSelect' })[0]!.props('disabled')).toBe(true)
    const retry = wrapper.get('[data-testid="retry-stocks"]')
    await retry.trigger('click')
    await retry.trigger('click')

    expect(listEstoques).toHaveBeenCalledTimes(2)
    expect(
      (wrapper.get('[data-testid="session-name"] input').element as HTMLInputElement).value,
    ).toBe('Sessão preservada')
    resolve(stockPage)
    await flushPromises()
    expect(wrapper.find('[data-testid="stock-load-error"]').exists()).toBe(false)
  })

  it('shows a disabled empty option when no usable stock exists', async () => {
    vi.mocked(listEstoques).mockResolvedValue({
      items: [{ ...stocks[0]!, volumeLitros: 0 }],
      page: 1,
      pageSize: 100,
      totalCount: 1,
      totalPages: 1,
    })
    const wrapper = render()
    await flushPromises()

    const select = wrapper.findAllComponents({ name: 'VaSelect' })[0]!
    expect(select.props('options')).toEqual([])
    expect(select.props('disabled')).toBe(true)
    expect(select.props('placeholder')).toBe('Nenhum estoque disponível')
  })

  it('stops loading when pagination metadata does not advance', async () => {
    vi.mocked(listEstoques)
      .mockResolvedValueOnce({
        items: [stocks[0]!],
        page: 1,
        pageSize: 100,
        totalCount: 3,
        totalPages: 3,
      })
      .mockResolvedValueOnce({
        items: [stocks[1]!],
        page: 1,
        pageSize: 100,
        totalCount: 3,
        totalPages: 3,
      })
    const wrapper = render()
    await flushPromises()

    expect(listEstoques).toHaveBeenCalledTimes(2)
    expect(wrapper.findAllComponents({ name: 'VaSelect' })[0]!.props('options')).toEqual([
      { text: '12,345 L - Maria - Galpão 1 - Lote especial', value: stockA },
    ])
  })

  it('submits the complete contract with a precise read-only item sum and renders the result', async () => {
    vi.mocked(createSessao).mockResolvedValue(response)
    const wrapper = render()
    await fillBase(wrapper)
    await wrapper.get('[data-testid="add-item"]').trigger('click')
    await setItem(wrapper, 1, stockB, '2.222')
    await submit(wrapper)

    expect(wrapper.get('[data-testid="used-total"]').text()).toContain('3,333 L')
    expect(createSessao).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        sessao: 'Sessão Aurora',
        data: '2026-10-11',
        tipoSessao: 'Concentração',
        dirigente: 'Ana',
        mestreAssistente: 'Bia',
        auxiliar: 'Caio',
        copos: 20,
        explanacao: 'Tema',
        leituraDocumento: 'Doc',
        saldoLitros: 0.5,
        quantidadeUsadaLitros: 3.333,
        vegetal: [
          { estoqueId: stockA, volumeLitros: 1.111 },
          { estoqueId: stockB, volumeLitros: 2.222 },
        ],
      }),
    )
    expect(wrapper.get('[data-testid="sessao-filtered"]').text()).toBe('3,333 L')
    expect(wrapper.findAll('[data-testid="vegetal-item"]')).toHaveLength(2)
    expect(wrapper.get('[data-testid="saldo-stock"]').text()).toBe(response.estoqueSaldoId)
  })

  it('keeps the dynamic item collection between 1 and 50 rows', async () => {
    const wrapper = render()
    for (let index = 0; index < 55; index += 1)
      await wrapper.get('[data-testid="add-item"]').trigger('click')
    expect(wrapper.findAll('[data-testid="vegetal-row"]')).toHaveLength(50)

    for (let index = 0; index < 55; index += 1)
      await wrapper.findAll('[data-testid="remove-item"]')[0]?.trigger('click')
    expect(wrapper.findAll('[data-testid="vegetal-row"]')).toHaveLength(1)
  })

  it('rejects duplicate stock UUIDs before submission', async () => {
    const wrapper = render()
    await fillBase(wrapper)
    await wrapper.get('[data-testid="add-item"]').trigger('click')
    await setItem(wrapper, 1, stockA.toUpperCase(), '1')
    await submit(wrapper)

    expect(createSessao).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain(
      'Use estoques válidos, sem repetição, e volumes com até 3 casas decimais.',
    )
  })

  it('rejects invalid stock UUIDs and item volumes over three decimals', async () => {
    const wrapper = render()
    await fillBase(wrapper)
    await setItem(wrapper, 0, 'id-invalido', '1.2345')
    await submit(wrapper)

    expect(createSessao).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain(
      'Use estoques válidos, sem repetição, e volumes com até 3 casas decimais.',
    )
  })

  it('blocks all required session fields and their published text limits', async () => {
    const wrapper = render()
    await fillBase(wrapper)
    await setField(wrapper, 'session-name', '')
    await setField(wrapper, 'session-date', '')
    await setField(wrapper, 'session-type', 't'.repeat(101))
    await setField(wrapper, 'leader', 'd'.repeat(201))
    await setField(wrapper, 'assistant', '')
    await setField(wrapper, 'helper', '')
    await submit(wrapper)

    expect(createSessao).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Informe uma data válida.')
    expect(wrapper.findAll('.field-error')).toHaveLength(6)
  })

  it('blocks the complementary required and maximum text boundaries', async () => {
    const wrapper = render()
    await fillBase(wrapper)
    await setField(wrapper, 'session-name', 's'.repeat(101))
    await setField(wrapper, 'session-type', '')
    await setField(wrapper, 'leader', '')
    await setField(wrapper, 'assistant', 'a'.repeat(201))
    await setField(wrapper, 'helper', 'h'.repeat(201))
    await submit(wrapper)

    expect(createSessao).not.toHaveBeenCalled()
    expect(wrapper.findAll('.field-error')).toHaveLength(5)
  })

  it('blocks optional texts over 1,000 characters and cups outside 0 to 100,000', async () => {
    const wrapper = render()
    await fillBase(wrapper)
    await setField(wrapper, 'explanation', 'e'.repeat(1001))
    await setField(wrapper, 'reading', 'r'.repeat(1001))
    await setField(wrapper, 'cups', '100001')
    await submit(wrapper)

    expect(createSessao).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Use até 1.000 caracteres.')
    expect(wrapper.text()).toContain('Informe entre 0 e 100.000 copos.')
  })

  it('blocks balance outside zero to the used total with three decimals', async () => {
    const wrapper = render()
    await fillBase(wrapper)
    await setField(wrapper, 'balance', '1.112')
    await submit(wrapper)

    expect(createSessao).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain(
      'O saldo deve ficar entre zero e o total usado, com até 3 casas decimais.',
    )
  })

  it('accepts and submits balance equal to the used total', async () => {
    vi.mocked(createSessao).mockResolvedValue(response)
    const wrapper = render()
    await fillBase(wrapper)
    await setField(wrapper, 'balance', '1.111')
    await submit(wrapper)

    expect(createSessao).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        quantidadeUsadaLitros: 1.111,
        saldoLitros: 1.111,
      }),
    )
    expect(wrapper.find('.field-error').exists()).toBe(false)
  })

  it('blocks negative cups, negative balance and item volumes above the API maximum', async () => {
    const wrapper = render()
    await fillBase(wrapper)
    await setField(wrapper, 'cups', '-1')
    await setField(wrapper, 'balance', '-0.001')
    await setItem(wrapper, 0, stockA, '100000.001')
    await submit(wrapper)

    expect(createSessao).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Informe entre 0 e 100.000 copos.')
    expect(wrapper.text()).toContain(
      'Use estoques válidos, sem repetição, e volumes com até 3 casas decimais.',
    )
    expect(wrapper.text()).toContain(
      'O saldo deve ficar entre zero e o total usado, com até 3 casas decimais.',
    )
  })

  it('shows a rejected stock on 422 while preserving form values', async () => {
    vi.mocked(createSessao).mockImplementationOnce(async () => {
      throw new ApiError('Estoque insuficiente.', 422, {}, undefined, { estoqueId: stockA })
    })
    const wrapper = render()
    await fillBase(wrapper)
    await submit(wrapper)

    expect(wrapper.text()).toContain('Estoque insuficiente.')
    expect(wrapper.text()).toContain(stockA)
    expect(
      (wrapper.get('[data-testid="session-name"] input').element as HTMLInputElement).value,
    ).toBe('Sessão Aurora')
  })

  it('preserves values and maps server field errors', async () => {
    vi.mocked(createSessao).mockImplementationOnce(async () => {
      throw new ApiError('Dados inválidos.', 400, { dirigente: ['Dirigente recusado.'] })
    })
    const wrapper = render()
    await fillBase(wrapper)
    await submit(wrapper)

    expect(wrapper.text()).toContain('Dirigente recusado.')
    expect((wrapper.get('[data-testid="leader"] input').element as HTMLInputElement).value).toBe(
      'Ana',
    )
  })

  it('disables a pending creation and sends only one request', async () => {
    let resolve!: (value: typeof response) => void
    vi.mocked(createSessao).mockReturnValue(
      new Promise((done) => {
        resolve = done
      }),
    )
    const wrapper = render()
    await fillBase(wrapper)
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')

    expect(createSessao).toHaveBeenCalledOnce()
    expect(wrapper.get('[data-testid="create-session"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="session-create-progress"]').text()).toContain(
      'Cadastrando sessão',
    )
    resolve(response)
    await vi.waitFor(() => expect(wrapper.find('[data-testid="sessao-id"]').exists()).toBe(true))
  })
})
