import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { configureHttp, getEstoqueResumo } from '@/services/api'

const fetchMock = vi.fn<typeof fetch>()
function json(body: unknown, status = 200) {
  return Promise.resolve(new Response(JSON.stringify(body), { status }))
}

const resumo = {
  totalLitros: 15,
  preparacoesLitros: 10,
  saldoLitros: 5,
  totalRegistros: 2,
  preparacoesRegistros: 1,
  saldoRegistros: 1,
}

describe('stock summary API contract', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    configureHttp({ baseUrl: '', getToken: () => 'token', onUnauthorized: undefined })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('requests the authenticated tenant summary', async () => {
    fetchMock.mockReturnValueOnce(json(resumo))

    await expect(getEstoqueResumo()).resolves.toEqual(resumo)

    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe('/api/v1/estoques-liquidos/resumo')
    expect(init?.method).toBe('GET')
    expect(init?.headers).toEqual({ Authorization: 'Bearer token' })
  })

  it('propagates api failures as ApiError', async () => {
    fetchMock.mockReturnValueOnce(json({ detail: 'Não autenticado.', status: 401 }, 401))

    await expect(getEstoqueResumo()).rejects.toMatchObject({
      status: 401,
      message: 'Não autenticado.',
    })
  })

  it.each([
    [{ totalLitros: 15 }, 'sem demais campos'],
    [{ totalLitros: 15, preparacoesLitros: 10, saldoLitros: 5 }, 'sem contagens'],
    [{ totalRegistros: '2' }, 'contagem como texto'],
  ])('rejects an incomplete or malformed summary instead of rendering it', async (body, _descricao) => {
    fetchMock.mockReturnValueOnce(json(body))

    await expect(getEstoqueResumo()).rejects.toMatchObject({
      status: 0,
      message: 'A resposta do servidor não pôde ser processada.',
    })
  })
})
