import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createVuestic } from 'vuestic-ui'
import UsersView from '@/views/usuarios/UsersView.vue'
import { ApiError, listUsers, createUser, updateUser, resetUserPassword } from '@/services/api'
import { useAuthStore } from '@/stores/auth'

vi.mock('@/services/api', async (original) => ({
  ...(await original<typeof import('@/services/api')>()),
  listUsers: vi.fn<typeof listUsers>(),
  createUser: vi.fn<typeof createUser>(),
  updateUser: vi.fn<typeof updateUser>(),
  resetUserPassword: vi.fn<typeof resetUserPassword>(),
}))
const member = {
  id: 'u2',
  name: 'Ana Silva',
  email: 'ana@example.com',
  isActive: true,
  isAdmin: false,
  version: 0,
  createdAt: '2026-11-18T12:00:00Z',
}
const page = { items: [member], page: 1, pageSize: 20, totalCount: 1, totalPages: 1 }
async function render() {
  const wrapper = mount(UsersView, { global: { plugins: [createVuestic()] } })
  await flushPromises()
  return wrapper
}
async function field(w: Awaited<ReturnType<typeof render>>, id: string, value: string) {
  await w.get(`[data-testid="${id}"] input`).setValue(value)
}
async function fill(w: Awaited<ReturnType<typeof render>>) {
  await field(w, 'user-name', '  Nova Pessoa  ')
  await field(w, 'user-email', 'new@example.com')
  await field(w, 'user-password', 'new-long-password')
  await field(w, 'user-confirm', 'new-long-password')
}

describe('UsersView', () => {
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
    setActivePinia(createPinia())
    useAuthStore().$patch({ user: { id: 'admin', email: 'admin@example.com', isAdmin: true } })
    vi.mocked(listUsers).mockReset().mockResolvedValue(page)
    vi.mocked(createUser)
      .mockReset()
      .mockResolvedValue({ ...member, email: 'new@example.com' })
    vi.mocked(updateUser)
      .mockReset()
      .mockResolvedValue({ ...member, isActive: false, version: 1 })
    vi.mocked(resetUserPassword)
      .mockReset()
      .mockResolvedValue({ ...member, version: 1 })
  })
  it('lists email, state and profile and applies filters from page one', async () => {
    const w = await render()
    expect(w.get('table').text()).toContain('Ana Silva')
    expect(w.get('table').text()).toContain('ana@example.com')
    expect(w.get('table').text()).toContain('Ativo')
    expect(w.get('table').text()).toContain('Usuário')
    await field(w, 'filter-email', ' ana@ ')
    await w.get('[data-testid="filter-state"]').setValue('false')
    await w.get('[data-testid="filters"]').trigger('submit')
    await flushPromises()
    expect(listUsers).toHaveBeenLastCalledWith({
      email: 'ana@',
      isActive: false,
      page: 1,
      pageSize: 20,
    })
  })
  it.each(['', '   ', 'x'.repeat(201)])('requires a name of 1 to 200 characters', async (name) => {
    const w = await render()
    await w.get('[data-testid="new-user"]').trigger('click')
    await fill(w)
    await field(w, 'user-name', name)
    await w.get('[data-testid="user-form"]').trigger('submit')
    expect(createUser).not.toHaveBeenCalled()
    expect(w.get('[role="alert"]').text()).toContain('Informe o nome com até 200 caracteres.')
  })
  it('shows a clear placeholder for legacy accounts without a name', async () => {
    vi.mocked(listUsers).mockResolvedValue({ ...page, items: [{ ...member, name: null }] })
    const w = await render()
    expect(w.get('table').text()).toContain('Nome não informado')
    expect(w.get('table').text()).toContain(member.email)
  })
  it('paginates with the same query', async () => {
    vi.mocked(listUsers).mockResolvedValue({ ...page, totalCount: 21, totalPages: 2 })
    const w = await render()
    await w.get('[data-testid="next-page"]').trigger('click')
    await flushPromises()
    expect(listUsers).toHaveBeenLastCalledWith({
      page: 2,
      pageSize: 20,
      email: '',
      isActive: undefined,
    })
  })
  it('shows loading, empty state, errors and allows retry', async () => {
    vi.mocked(listUsers).mockRejectedValueOnce(new Error('offline'))
    const w = await render()
    expect(w.get('[role="alert"]').text()).toContain('Não foi possível carregar os usuários.')
    vi.mocked(listUsers).mockResolvedValueOnce({ ...page, items: [], totalCount: 0, totalPages: 0 })
    await w.get('[data-testid="retry-users"]').trigger('click')
    await flushPromises()
    expect(w.text()).toContain('Nenhum usuário encontrado.')
    let resolve!: (value: typeof page) => void
    vi.mocked(listUsers).mockReturnValueOnce(
      new Promise((done) => {
        resolve = done
      }),
    )
    await w.get('[data-testid="filters"]').trigger('submit')
    expect(w.get('[data-testid="users-loading"]').attributes('role')).toBe('status')
    resolve(page)
    await flushPromises()
    expect(w.get('table').text()).toContain(member.email)
  })
  it('creates a user and renders success while clearing secrets', async () => {
    const w = await render()
    await w.get('[data-testid="new-user"]').trigger('click')
    await fill(w)
    await w.get('[data-testid="user-form"]').trigger('submit')
    await flushPromises()
    expect(createUser).toHaveBeenCalledExactlyOnceWith({
      name: 'Nova Pessoa',
      email: 'new@example.com',
      password: 'new-long-password',
      isAdmin: false,
    })
    expect(w.get('[data-testid="users-success"]').text()).toContain('Usuário cadastrado.')
    expect(w.find('[data-testid="user-password"]').exists()).toBe(false)
  })
  it('validates email, password length and matching confirmation before network calls', async () => {
    const w = await render()
    await w.get('[data-testid="new-user"]').trigger('click')
    await field(w, 'user-email', 'invalid')
    await field(w, 'user-password', 'short')
    await field(w, 'user-confirm', 'different')
    await w.get('[data-testid="user-form"]').trigger('submit')
    expect(createUser).not.toHaveBeenCalled()
    expect(w.text()).toContain('Informe um e-mail válido')
    expect(w.text()).toContain('entre 6 e 20')
    expect(w.text()).toContain('As senhas não coincidem.')
  })
  it.each([5, 21])('rejects password length %s before creating an account', async (length) => {
    const w = await render()
    await w.get('[data-testid="new-user"]').trigger('click')
    await fill(w)
    await field(w, 'user-password', 'x'.repeat(length))
    await field(w, 'user-confirm', 'x'.repeat(length))
    await w.get('[data-testid="user-form"]').trigger('submit')
    expect(createUser).not.toHaveBeenCalled()
    expect(w.text()).toContain('A senha deve ter entre 6 e 20 caracteres.')
  })
  it('edits email and administrative profile using the loaded version', async () => {
    const w = await render()
    await w.get('[data-testid="edit-user"]').trigger('click')
    await field(w, 'user-name', '  Ana Souza  ')
    await field(w, 'user-email', 'edited@example.com')
    await w.get('[data-testid="user-admin"]').setValue(true)
    await w.get('[data-testid="user-form"]').trigger('submit')
    await flushPromises()
    expect(updateUser).toHaveBeenCalledWith('u2', 0, {
      name: 'Ana Souza',
      email: 'edited@example.com',
      isAdmin: true,
      isActive: true,
    })
    expect(w.text()).toContain('Usuário atualizado.')
  })
  it('refreshes the authenticated name after editing the own account', async () => {
    vi.mocked(listUsers).mockResolvedValue({
      ...page,
      items: [{ ...member, id: 'admin', isAdmin: true }],
    })
    vi.mocked(updateUser).mockResolvedValue({
      ...member,
      id: 'admin',
      name: 'Ana Souza',
      isAdmin: true,
      version: 1,
    })
    const w = await render()
    await w.get('[data-testid="edit-user"]').trigger('click')
    await field(w, 'user-name', '  Ana Souza  ')
    await w.get('[data-testid="user-form"]').trigger('submit')
    await flushPromises()
    expect(useAuthStore().user?.name).toBe('Ana Souza')
    expect(useAuthStore().user?.email).toBe(member.email)
  })
  it('requires confirmation before deactivation and supports cancellation', async () => {
    const w = await render()
    await w.get('[data-testid="toggle-user"]').trigger('click')
    expect(updateUser).not.toHaveBeenCalled()
    expect(w.get('[data-testid="status-confirmation"]').text()).toContain(
      'Desativar ana@example.com?',
    )
    await w.get('[data-testid="cancel-status"]').trigger('click')
    expect(updateUser).not.toHaveBeenCalled()
    await w.get('[data-testid="toggle-user"]').trigger('click')
    await w.get('[data-testid="confirm-status"]').trigger('click')
    await flushPromises()
    expect(updateUser).toHaveBeenCalledWith('u2', 0, {
      name: member.name,
      email: member.email,
      isAdmin: false,
      isActive: false,
    })
    expect(w.text()).toContain('Usuário desativado.')
  })
  it('reactivates inactive accounts', async () => {
    vi.mocked(listUsers).mockResolvedValue({ ...page, items: [{ ...member, isActive: false }] })
    const w = await render()
    await w.get('[data-testid="toggle-user"]').trigger('click')
    await w.get('[data-testid="confirm-status"]').trigger('click')
    await flushPromises()
    expect(updateUser).toHaveBeenCalledWith('u2', 0, {
      name: member.name,
      email: member.email,
      isAdmin: false,
      isActive: true,
    })
    expect(w.text()).toContain('Usuário ativado.')
  })
  it('resets a password after explicit confirmation', async () => {
    const w = await render()
    await w.get('[data-testid="reset-user"]').trigger('click')
    await field(w, 'user-password', 'new-long-password')
    await field(w, 'user-confirm', 'new-long-password')
    await w.get('[data-testid="user-form"]').trigger('submit')
    expect(resetUserPassword).not.toHaveBeenCalled()
    await w.get('[data-testid="confirm-reset"]').trigger('click')
    await flushPromises()
    expect(resetUserPassword).toHaveBeenCalledWith('u2', 0, 'new-long-password')
    expect(w.text()).toContain('Senha redefinida.')
  })
  it('prevents duplicate submissions and preserves email after conflict', async () => {
    let reject!: (reason: unknown) => void
    vi.mocked(createUser).mockReturnValueOnce(
      new Promise((_, fail) => {
        reject = fail
      }),
    )
    const w = await render()
    await w.get('[data-testid="new-user"]').trigger('click')
    await fill(w)
    await w.get('[data-testid="user-form"]').trigger('submit')
    await w.get('[data-testid="user-form"]').trigger('submit')
    expect(createUser).toHaveBeenCalledOnce()
    expect(w.get('[data-testid="save-user"]').attributes('disabled')).toBeDefined()
    reject(new ApiError('E-mail indisponível.', 409))
    await flushPromises()
    expect(w.text()).toContain('E-mail indisponível.')
    expect((w.get('[data-testid="user-email"] input').element as HTMLInputElement).value).toBe(
      'new@example.com',
    )
    expect((w.get('[data-testid="user-password"] input').element as HTMLInputElement).value).toBe(
      '',
    )
  })
  it('blocks self-deactivation and removing own admin profile', async () => {
    vi.mocked(listUsers).mockResolvedValue({
      ...page,
      items: [{ ...member, id: 'admin', isAdmin: true }],
    })
    const w = await render()
    expect(w.get('[data-testid="toggle-user"]').attributes('disabled')).toBeDefined()
    await w.get('[data-testid="edit-user"]').trigger('click')
    expect(w.get('[data-testid="user-admin"]').attributes('disabled')).toBeDefined()
  })
  it('shows stale-version errors and offers refresh without retrying writes', async () => {
    vi.mocked(updateUser).mockRejectedValueOnce(
      new ApiError('O usuário foi alterado. Atualize a listagem e tente novamente.', 412),
    )
    const w = await render()
    await w.get('[data-testid="edit-user"]').trigger('click')
    await w.get('[data-testid="user-form"]').trigger('submit')
    await flushPromises()
    expect(w.text()).toContain('Atualize a listagem')
    expect(updateUser).toHaveBeenCalledOnce()
    await w.get('[data-testid="refresh-users"]').trigger('click')
    await flushPromises()
    expect(w.find('[data-testid="user-form"]').exists()).toBe(false)
  })
})
