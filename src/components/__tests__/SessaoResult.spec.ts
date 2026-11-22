import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createVuestic } from 'vuestic-ui'

import SessaoResult from '@/components/SessaoResult.vue'
import { ApiError, listEstoques } from '@/services/api'
import { formatDateTime } from '@/utils/forms'

vi.mock('@/services/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/api')>()),
  listEstoques: vi.fn<typeof listEstoques>(),
}))

const session = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  sessao: 'Sessão da Lua',
  data: '2026-10-11',
  tipoSessao: 'Concentração',
  dirigente: 'Ana',
  mestreAssistente: 'Bia',
  auxiliar: 'Caio',
  explanacao: 'Tema de abertura',
  leituraDocumento: 'Documento 7',
  quantidadeFiltradaLitros: 3.75,
  saldoLitros: 0.5,
  quantidadeConsumidaLitros: 3.25,
  copos: 42,
  vegetal: [
    { estoqueId: '11111111-1111-4111-8111-111111111111', volumeLitros: 1.25 },
    { estoqueId: '22222222-2222-4222-8222-222222222222', volumeLitros: 2.5 },
  ],
  estoqueSaldoId: '33333333-3333-4333-8333-333333333333',
  criadoEm: '2026-10-11T15:00:00Z',
}

const estoques = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    tipoRecipiente: 'pet' as const,
    quantidadeRecipientes: 4,
    volumeLitros: 6,
    mestrePreparo: 'Maria Silva',
    localPreparo: 'Galpão 2',
    observacoes: 'Lote especial',
    criadoEm: '2026-10-10T12:00:00Z',
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    tipoRecipiente: 'vidro' as const,
    quantidadeRecipientes: 2,
    volumeLitros: 4,
    mestrePreparo: 'João Pereira',
    localPreparo: 'Sala 2',
    observacoes: null,
    criadoEm: '2026-10-09T12:00:00Z',
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    tipoRecipiente: 'pet' as const,
    quantidadeRecipientes: 1,
    volumeLitros: 0.5,
    mestrePreparo: 'Marina Souza',
    localPreparo: 'Cozinha',
    observacoes: '   ',
    criadoEm: '2026-10-11T12:00:00Z',
  },
]
const estoquePage = {
  items: estoques,
  page: 1,
  pageSize: 100,
  totalCount: estoques.length,
  totalPages: 1,
}

async function render(estoqueSaldoId: string | null = session.estoqueSaldoId) {
  const wrapper = mount(SessaoResult, {
    props: { sessao: { ...session, estoqueSaldoId } },
    global: { plugins: [createVuestic()] },
  })
  await flushPromises()
  return wrapper
}

describe('SessaoResult', () => {
  beforeEach(() => {
    vi.mocked(listEstoques).mockReset()
    vi.mocked(listEstoques).mockResolvedValue(estoquePage)
  })

  it('renders session identity, team, texts, cups, dates and all totals', async () => {
    const wrapper = await render()

    expect(wrapper.get('[data-testid="sessao-id"]').text()).toBe(session.id)
    expect(wrapper.get('[data-testid="sessao-name"]').text()).toBe('Sessão da Lua')
    expect(wrapper.get('[data-testid="sessao-type"]').text()).toBe('Concentração')
    expect(wrapper.get('[data-testid="sessao-date"]').text()).toBe('11/10/2026')
    expect(wrapper.get('[data-testid="sessao-team"]').text()).toContain('Ana')
    expect(wrapper.get('[data-testid="sessao-team"]').text()).toContain('Bia')
    expect(wrapper.get('[data-testid="sessao-team"]').text()).toContain('Caio')
    expect(wrapper.get('[data-testid="sessao-explanation"]').text()).toBe('Tema de abertura')
    expect(wrapper.get('[data-testid="sessao-reading"]').text()).toBe('Documento 7')
    expect(wrapper.get('[data-testid="sessao-cups"]').text()).toBe('42')
    expect(wrapper.get('[data-testid="sessao-filtered"]').text()).toBe('3,75 L')
    expect(wrapper.get('[data-testid="sessao-consumed"]').text()).toBe('3,25 L')
    expect(wrapper.get('[data-testid="sessao-balance"]').text()).toBe('0,5 L')
    expect(wrapper.get('[data-testid="sessao-created"]').text()).toBe(
      formatDateTime(session.criadoEm),
    )
  })

  it('renders vegetable items with the stock description and the used volume per item', async () => {
    const wrapper = await render()

    expect(wrapper.findAll('[data-testid="vegetal-item"]').map((item) => item.text())).toEqual([
      'Maria Silva - Galpão 2 - Lote especial1,25 L',
      'João Pereira - Sala 2 - Sem observações2,5 L',
    ])
    for (const item of wrapper.findAll('[data-testid="vegetal-item"]')) {
      expect(item.attributes('title')).toMatch(/^[0-9a-f-]{36}$/)
    }
    expect(wrapper.get('[data-testid="saldo-stock"]').text()).toBe(
      'Marina Souza - Cozinha - Sem observações',
    )
    const withoutSaldo = await render(null)
    expect(withoutSaldo.get('[data-testid="saldo-stock"]').text()).toBe('Sem estoque de saldo')
  })

  it('falls back to the raw stock identifiers when labels cannot be resolved', async () => {
    vi.mocked(listEstoques).mockRejectedValueOnce(new ApiError('Serviço indisponível.', 503))
    const failed = await render()

    expect(failed.findAll('[data-testid="vegetal-item"]').map((item) => item.text())).toEqual([
      '11111111-1111-4111-8111-1111111111111,25 L',
      '22222222-2222-4222-8222-2222222222222,5 L',
    ])
    expect(failed.get('[data-testid="saldo-stock"]').text()).toBe(session.estoqueSaldoId)

    vi.mocked(listEstoques).mockResolvedValueOnce({
      items: [],
      page: 1,
      pageSize: 100,
      totalCount: 0,
      totalPages: 0,
    })
    const unknown = await render()

    expect(unknown.get('[data-testid="vegetal-item"]').text()).toContain(
      '11111111-1111-4111-8111-111111111111',
    )
    expect(unknown.get('[data-testid="saldo-stock"]').text()).toBe(session.estoqueSaldoId)
  })

  it('renders the eyebrow label from props keeping a default for registration', () => {
    const options = { global: { plugins: [createVuestic()] } }
    expect(
      mount(SessaoResult, { props: { sessao: session }, ...options })
        .get('.eyebrow')
        .text(),
    ).toBe('Sessão registrada')
    expect(
      mount(SessaoResult, { props: { sessao: session, eyebrow: 'Detalhes da sessão' }, ...options })
        .get('.eyebrow')
        .text(),
    ).toBe('Detalhes da sessão')
  })
})
