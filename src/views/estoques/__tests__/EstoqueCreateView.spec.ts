import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createVuestic } from 'vuestic-ui'

import EstoqueCreateView from '@/views/estoques/EstoqueCreateView.vue'
import { ApiError, createEstoque } from '@/services/api'

vi.mock('@/services/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/api')>()),
  createEstoque: vi.fn<typeof createEstoque>(),
}))

const created = {
  id: '11111111-1111-4111-8111-111111111111',
  tipoRecipiente: 'pet' as const,
  quantidadeRecipientes: 2,
  volumeLitros: 4.5,
  mestrePreparo: 'Ana',
  localPreparo: 'Casa Verde',
  observacoes: 'Lote A',
  criadoEm: '2026-10-11T10:00:00Z',
}

function render() {
  return mount(EstoqueCreateView, { global: { plugins: [createVuestic()] } })
}

async function setField(wrapper: ReturnType<typeof render>, testId: string, value: string) {
  await wrapper
    .get(`[data-testid="${testId}"] input, [data-testid="${testId}"] textarea`)
    .setValue(value)
}

async function fillValid(wrapper: ReturnType<typeof render>) {
  await setField(wrapper, 'quantity', '2')
  await setField(wrapper, 'volume', '4.5')
  await setField(wrapper, 'master', 'Ana')
  await setField(wrapper, 'location', 'Casa Verde')
  await setField(wrapper, 'notes', 'Lote A')
}

describe('EstoqueCreateView', () => {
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
  beforeEach(() => vi.mocked(createEstoque).mockReset())

  it('creates stock once with the complete payload and renders the 201 representation', async () => {
    vi.mocked(createEstoque).mockResolvedValue(created)
    const wrapper = render()
    await fillValid(wrapper)
    await wrapper.get('form').trigger('submit')

    expect(createEstoque).toHaveBeenCalledExactlyOnceWith({
      tipoRecipiente: 'pet',
      quantidadeRecipientes: 2,
      volumeLitros: 4.5,
      mestrePreparo: 'Ana',
      localPreparo: 'Casa Verde',
      observacoes: 'Lote A',
    })
    expect(wrapper.get('[data-testid="estoque-id"]').text()).toBe(created.id)
  })

  it('blocks quantity outside the published 1 to 10,000 range', async () => {
    const wrapper = render()
    await fillValid(wrapper)
    await setField(wrapper, 'quantity', '10001')
    await wrapper.get('form').trigger('submit')

    expect(createEstoque).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Informe entre 1 e 10.000 recipientes.')
  })

  it('blocks non-positive volume and volume with more than three decimals', async () => {
    const wrapper = render()
    await fillValid(wrapper)
    await setField(wrapper, 'volume', '1.2345')
    await wrapper.get('form').trigger('submit')

    expect(createEstoque).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Informe até 100.000 L, com no máximo 3 casas decimais.')
  })

  it('blocks required preparation fields and notes over 1,000 characters', async () => {
    const wrapper = render()
    await fillValid(wrapper)
    await setField(wrapper, 'master', '')
    await setField(wrapper, 'location', '')
    await setField(wrapper, 'notes', 'x'.repeat(1001))
    await wrapper.get('form').trigger('submit')

    expect(createEstoque).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Informe o mestre com até 200 caracteres.')
    expect(wrapper.text()).toContain('Informe o local com até 200 caracteres.')
    expect(wrapper.text()).toContain('Use até 1.000 caracteres.')
  })

  it('enforces the remaining lower, upper and container bounds', async () => {
    const wrapper = render()
    await fillValid(wrapper)
    await setField(wrapper, 'quantity', '0')
    await setField(wrapper, 'volume', '100000.001')
    await setField(wrapper, 'master', 'm'.repeat(201))
    await setField(wrapper, 'location', 'l'.repeat(201))
    await wrapper.get('form').trigger('submit')

    expect(createEstoque).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Informe entre 1 e 10.000 recipientes.')
    expect(wrapper.text()).toContain('Informe até 100.000 L, com no máximo 3 casas decimais.')
    expect(wrapper.text()).toContain('Informe o mestre com até 200 caracteres.')
    expect(wrapper.text()).toContain('Informe o local com até 200 caracteres.')
    expect(wrapper.getComponent({ name: 'VaSelect' }).props('options')).toEqual([
      { text: 'PET', value: 'pet' },
      { text: 'Vidro', value: 'vidro' },
    ])
  })

  it('shows normalized server field errors and preserves entered values', async () => {
    vi.mocked(createEstoque).mockImplementationOnce(async () => {
      throw new ApiError('Dados inválidos.', 400, { mestrepreparo: ['Mestre recusado.'] })
    })
    const wrapper = render()
    await fillValid(wrapper)
    wrapper
      .get('form')
      .element.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flushPromises()

    expect(wrapper.text()).toContain('Mestre recusado.')
    expect(wrapper.text()).toContain('Dados inválidos.')
    expect((wrapper.get('[data-testid="master"] input').element as HTMLInputElement).value).toBe(
      'Ana',
    )
  })

  it('keeps the form available after a general transport failure', async () => {
    vi.mocked(createEstoque).mockImplementationOnce(async () => {
      throw new Error('offline')
    })
    const wrapper = render()
    await fillValid(wrapper)
    wrapper
      .get('form')
      .element.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flushPromises()

    expect(wrapper.text()).toContain(
      'Não foi possível cadastrar o estoque. Verifique sua conexão e tente novamente.',
    )
    expect(wrapper.find('form').exists()).toBe(true)
  })

  it('disables pending submission and prevents duplicate requests', async () => {
    let resolve!: (value: typeof created) => void
    vi.mocked(createEstoque).mockReturnValue(
      new Promise((done) => {
        resolve = done
      }),
    )
    const wrapper = render()
    await fillValid(wrapper)
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')

    expect(createEstoque).toHaveBeenCalledOnce()
    expect(wrapper.get('[data-testid="create-stock"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="stock-create-progress"]').text()).toContain(
      'Cadastrando estoque',
    )
    resolve(created)
    await vi.waitFor(() => expect(wrapper.find('[data-testid="estoque-id"]').exists()).toBe(true))
  })
})
