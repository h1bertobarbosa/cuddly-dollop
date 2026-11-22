import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { configureHttp, createAccount } from '@/services/api'

const fetchMock = vi.fn<typeof fetch>()
function json(body: unknown, status = 200) {
  return Promise.resolve(new Response(JSON.stringify(body), { status }))
}

describe('signup API contract', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    configureHttp({ baseUrl: '', getToken: () => 'stored-token', onUnauthorized: undefined })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('creates an account without sending the stored token', async () => {
    const conta = { tenantId: 't1', userId: 'u1' }
    fetchMock.mockReturnValueOnce(json(conta, 201))
    const input = {
      organizationName: 'Núcleo Verde',
      name: 'Maria Silva',
      email: 'maria@example.com',
      password: 'a-long-password',
    }

    await expect(createAccount(input)).resolves.toEqual(conta)

    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe('/api/v1/contas')
    expect(init).toEqual(expect.objectContaining({ method: 'POST', body: JSON.stringify(input) }))
    expect(init?.headers).toEqual({ 'Content-Type': 'application/json' })
  })

  it('exposes backend field errors lowercased for form mapping', async () => {
    fetchMock.mockReturnValueOnce(
      json(
        {
          detail: 'Informe um e-mail válido com até 320 caracteres.',
          errors: { Email: ['Informe um e-mail válido com até 320 caracteres.'] },
        },
        400,
      ),
    )
    await expect(
      createAccount({
        organizationName: 'Núcleo',
        name: 'Maria',
        email: 'maria-at-example',
        password: 'a-long-password',
      }),
    ).rejects.toEqual(
      expect.objectContaining({
        status: 400,
        fieldErrors: { email: ['Informe um e-mail válido com até 320 caracteres.'] },
      }),
    )
  })

  it('surfaces duplicate email conflicts with the problem detail', async () => {
    fetchMock.mockReturnValueOnce(
      json({ detail: 'Não foi possível utilizar este e-mail.', status: 409 }, 409),
    )
    await expect(
      createAccount({
        organizationName: 'Núcleo',
        name: 'Maria',
        email: 'maria@example.com',
        password: 'a-long-password',
      }),
    ).rejects.toMatchObject({ status: 409, message: 'Não foi possível utilizar este e-mail.' })
  })
})
