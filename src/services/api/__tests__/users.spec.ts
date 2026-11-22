import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  configureHttp,
  listUsers,
  createUser,
  updateUser,
  resetUserPassword,
  changeOwnPassword,
} from '@/services/api'

const fetchMock = vi.fn<typeof fetch>()
const user = {
  id: 'u1',
  name: 'Ana Silva',
  email: 'ana@example.com',
  isActive: true,
  isAdmin: false,
  version: 2,
  createdAt: '2026-11-18T12:00:00Z',
}
function json(body: unknown, status = 200) {
  return Promise.resolve(new Response(JSON.stringify(body), { status }))
}

describe('user API contracts', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    configureHttp({ baseUrl: '', getToken: () => 'token', onUnauthorized: undefined })
  })
  afterEach(() => vi.unstubAllGlobals())
  it('lists users with trimmed email, state and pagination and returns metadata', async () => {
    const result = { items: [user], page: 2, pageSize: 20, totalCount: 21, totalPages: 2 }
    fetchMock.mockReturnValueOnce(json(result))
    expect(await listUsers({ email: ' ana@ ', isActive: false, page: 2, pageSize: 20 })).toEqual(
      result,
    )
    const [url, init] = fetchMock.mock.calls[0]!
    const params = new URL(String(url), 'http://localhost').searchParams
    expect(String(url).split('?')[0]).toBe('/api/v1/usuarios')
    expect(Object.fromEntries(params)).toEqual({
      email: 'ana@',
      isActive: 'false',
      page: '2',
      pageSize: '20',
    })
    expect(init?.headers).toEqual({ Authorization: 'Bearer token' })
  })
  it('creates an account with the complete input and returns the saved representation', async () => {
    fetchMock.mockReturnValueOnce(json(user, 201))
    const input = {
      name: user.name,
      email: user.email,
      password: 'a-long-password',
      isAdmin: false,
    }
    expect(await createUser(input)).toEqual(user)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/usuarios',
      expect.objectContaining({ method: 'POST', body: JSON.stringify(input) }),
    )
  })
  it('updates profile and state with optimistic concurrency', async () => {
    fetchMock.mockReturnValueOnce(json({ ...user, isActive: false, version: 3 }))
    const input = { name: user.name, email: user.email, isAdmin: true, isActive: false }
    expect(await updateUser('a/b', 2, input)).toMatchObject({ isActive: false, version: 3 })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/usuarios/a%2Fb',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify(input),
        headers: {
          Authorization: 'Bearer token',
          'Content-Type': 'application/json',
          'If-Match': '"2"',
        },
      }),
    )
  })
  it('resets a password using a version and never stores it', async () => {
    fetchMock.mockReturnValueOnce(json(user))
    expect(await resetUserPassword('u1', 2, 'new-long-password')).toEqual(user)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/usuarios/u1/senha',
      expect.objectContaining({
        method: 'PUT',
        body: '{"password":"new-long-password"}',
        headers: expect.objectContaining({ 'If-Match': '"2"' }),
      }),
    )
    expect(localStorage.getItem('password')).toBeNull()
  })
  it('changes only the authenticated password with current and new credentials', async () => {
    fetchMock.mockReturnValueOnce(json({ message: 'Senha alterada.' }))
    expect(await changeOwnPassword('old-password', 'new-password')).toEqual({
      message: 'Senha alterada.',
    })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/auth/senha',
      expect.objectContaining({
        method: 'PUT',
        body: '{"currentPassword":"old-password","password":"new-password"}',
      }),
    )
  })
  it('preserves validation and concurrency failures', async () => {
    fetchMock.mockReturnValueOnce(json({ detail: 'Atualize a listagem.' }, 412))
    await expect(
      updateUser('u1', 0, { email: user.email, isAdmin: false, isActive: true }),
    ).rejects.toMatchObject({ status: 412, message: 'Atualize a listagem.' })
    fetchMock.mockReturnValueOnce(json({ errors: { Password: ['Use 12 caracteres.'] } }, 400))
    await expect(changeOwnPassword('old', 'short')).rejects.toEqual(
      expect.objectContaining({ fieldErrors: { password: ['Use 12 caracteres.'] }, status: 400 }),
    )
  })
})
