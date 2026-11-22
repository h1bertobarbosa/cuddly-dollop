import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  ApiError,
  configureHttp,
  createEstoque,
  createSessao,
  getCurrentUser,
  getEstoque,
  getSessao,
  listEstoques,
  listSessoes,
  login,
} from '@/services/api'
import type { CreateEstoqueLiquidoInput, CreateSessaoInput } from '@/services/api'

const fetchMock = vi.fn<typeof fetch>()
const token = 'jwt-secreto'

const estoqueInput: CreateEstoqueLiquidoInput = {
  tipoRecipiente: 'pet',
  quantidadeRecipientes: 2,
  volumeLitros: 4.5,
  mestrePreparo: 'Ana',
  localPreparo: 'Casa',
  observacoes: null,
}
const sessaoInput: CreateSessaoInput = {
  sessao: 'Sessão 1',
  data: '2026-10-11',
  tipoSessao: 'Cerimônia',
  dirigente: 'Ana',
  mestreAssistente: 'Bia',
  auxiliar: 'Caio',
  explanacao: null,
  leituraDocumento: null,
  copos: 10,
  vegetal: [{ estoqueId: '11111111-1111-4111-8111-111111111111', volumeLitros: 2 }],
  quantidadeUsadaLitros: 2,
  saldoLitros: 0.5,
}

function json(body: unknown, status = 200, headers?: HeadersInit) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json', ...headers },
    }),
  )
}

describe('API services', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
    configureHttp({ getToken: () => token, onUnauthorized: undefined })
  })

  afterEach(() => vi.unstubAllGlobals())

  it('posts login credentials without bearer token', async () => {
    fetchMock.mockReturnValueOnce(
      json({ accessToken: token, tokenType: 'Bearer', expiresIn: 3600 }),
    )
    await expect(login({ email: 'ana@example.com', password: 'senha' })).resolves.toMatchObject({
      expiresIn: 3600,
    })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/auth/login',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'ana@example.com', password: 'senha' }),
        headers: { 'Content-Type': 'application/json' },
      }),
    )
  })

  it('gets the current user with bearer authentication', async () => {
    fetchMock.mockReturnValueOnce(json({ id: '1', email: 'ana@example.com' }))
    await expect(getCurrentUser()).resolves.toEqual({ id: '1', email: 'ana@example.com' })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/auth/me',
      expect.objectContaining({ headers: { Authorization: `Bearer ${token}` } }),
    )
  })

  it('creates liquid stock at the exact endpoint', async () => {
    fetchMock.mockReturnValueOnce(
      json({ id: '1', ...estoqueInput, criadoEm: '2026-10-11T10:00:00Z' }, 201),
    )
    await createEstoque(estoqueInput)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/estoques-liquidos/',
      expect.objectContaining({ method: 'POST', body: JSON.stringify(estoqueInput) }),
    )
  })

  it('gets liquid stock by encoded id', async () => {
    fetchMock.mockReturnValueOnce(json({ id: 'a/b' }))
    await getEstoque('a/b')
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/estoques-liquidos/a%2Fb',
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('lists liquid stocks with encoded trimmed filters and pagination', async () => {
    const envelope = { items: [], page: 2, pageSize: 20, totalCount: 24, totalPages: 2 }
    fetchMock.mockReturnValueOnce(json(envelope))

    await expect(
      listEstoques({
        mestrePreparo: '  Maria Silva  ',
        localPreparo: ' Galpão 2 ',
        observacoes: ' lote especial ',
        page: 2,
        pageSize: 20,
      }),
    ).resolves.toEqual(envelope)

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/estoques-liquidos?page=2&pageSize=20&mestrePreparo=Maria+Silva&localPreparo=Galp%C3%A3o+2&observacoes=lote+especial',
      expect.objectContaining({ method: 'GET', headers: { Authorization: `Bearer ${token}` } }),
    )
  })

  it('omits blank stock filters from the collection query', async () => {
    fetchMock.mockReturnValueOnce(
      json({ items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 }),
    )

    await listEstoques({
      mestrePreparo: '  ',
      localPreparo: '',
      observacoes: '\t',
      page: 1,
      pageSize: 20,
    })

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/estoques-liquidos?page=1&pageSize=20',
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('creates a session with its complete body', async () => {
    fetchMock.mockReturnValueOnce(json({ id: '1' }, 201))
    await createSessao(sessaoInput)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/sessoes/',
      expect.objectContaining({ method: 'POST', body: JSON.stringify(sessaoInput) }),
    )
  })

  it('gets a session by encoded id', async () => {
    fetchMock.mockReturnValueOnce(json({ id: 'a/b' }))
    await getSessao('a/b')
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/sessoes/a%2Fb',
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('lists sessions with encoded trimmed filters and pagination', async () => {
    const envelope = { items: [], page: 2, pageSize: 20, totalCount: 24, totalPages: 2 }
    fetchMock.mockReturnValueOnce(json(envelope))

    await expect(
      listSessoes({
        sessao: ' Sessão 42 ',
        tipoSessao: 'Cerimônia',
        dirigente: ' João Pereira ',
        mestreAssistente: 'Maria Silva',
        data: ' 2026-09-26 ',
        dataInicial: '2026-09-01',
        dataFinal: '2026-09-30',
        page: 2,
        pageSize: 20,
      }),
    ).resolves.toEqual(envelope)

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/sessoes?page=2&pageSize=20&sessao=Sess%C3%A3o+42&tipoSessao=Cerim%C3%B4nia&dirigente=Jo%C3%A3o+Pereira&mestreAssistente=Maria+Silva&data=2026-09-26&dataInicial=2026-09-01&dataFinal=2026-09-30',
      expect.objectContaining({ method: 'GET', headers: { Authorization: `Bearer ${token}` } }),
    )
  })

  it('omits blank session filters from the collection query', async () => {
    fetchMock.mockReturnValueOnce(
      json({ items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0 }),
    )

    await listSessoes({
      sessao: '  ',
      tipoSessao: '',
      dirigente: '\t',
      mestreAssistente: ' ',
      data: '',
      dataInicial: '  ',
      dataFinal: '',
      page: 1,
      pageSize: 20,
    })

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/sessoes?page=1&pageSize=20',
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('uses a configured API base URL', async () => {
    configureHttp({ baseUrl: 'https://api.example.com/' })
    fetchMock.mockReturnValueOnce(json({ id: '1', email: 'a@b.com' }))
    await getCurrentUser()
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/api/v1/auth/me',
      expect.anything(),
    )
  })

  it('normalizes validation fields case-insensitively', async () => {
    fetchMock.mockReturnValueOnce(
      json({ title: 'Invalid', errors: { EMAIL: ['Obrigatório'], Password: ['Curta'] } }, 400),
    )
    await expect(login({ email: '', password: '' })).rejects.toMatchObject({
      status: 400,
      fieldErrors: { email: ['Obrigatório'], password: ['Curta'] },
    })
  })

  it('invokes the unauthorized handler on 401', async () => {
    const onUnauthorized = vi.fn<() => void>()
    configureHttp({ onUnauthorized })
    fetchMock.mockReturnValueOnce(json({ title: 'Unauthorized' }, 401))
    await expect(getCurrentUser()).rejects.toBeInstanceOf(ApiError)
    expect(onUnauthorized).toHaveBeenCalledOnce()
  })

  it('captures Retry-After on 429', async () => {
    fetchMock.mockReturnValueOnce(json({ detail: 'Tente depois' }, 429, { 'Retry-After': '30' }))
    await expect(login({ email: 'a@b.com', password: 'x' })).rejects.toMatchObject({
      status: 429,
      retryAfter: '30',
      message: 'Tente depois',
    })
  })

  it('returns a uniform error for invalid JSON success responses', async () => {
    fetchMock.mockResolvedValueOnce(new Response('not-json', { status: 200 }))
    await expect(getCurrentUser()).rejects.toMatchObject({
      status: 0,
      message: 'A resposta do servidor não pôde ser processada.',
    })
  })

  it('returns a uniform error for invalid JSON error responses', async () => {
    fetchMock.mockResolvedValueOnce(new Response('not-json', { status: 500 }))
    await expect(getCurrentUser()).rejects.toMatchObject({
      status: 500,
      message: 'O serviço está indisponível. Tente novamente.',
    })
  })

  it('returns a uniform error for network failures', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('offline'))
    await expect(getCurrentUser()).rejects.toMatchObject({
      status: 0,
      message: 'Não foi possível acessar o serviço. Verifique sua conexão e tente novamente.',
    })
  })

  it('does not invoke the unauthorized handler for public login failures', async () => {
    const onUnauthorized = vi.fn<() => void>()
    configureHttp({ onUnauthorized })
    fetchMock.mockReturnValueOnce(json({ detail: 'Credenciais inválidas' }, 401))
    await expect(login({ email: 'a@b.com', password: 'x' })).rejects.toMatchObject({ status: 401 })
    expect(onUnauthorized).not.toHaveBeenCalled()
  })
})
