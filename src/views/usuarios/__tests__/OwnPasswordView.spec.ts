import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createVuestic } from 'vuestic-ui'
import OwnPasswordView from '@/views/usuarios/OwnPasswordView.vue'
import { changeOwnPassword, ApiError } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
const replace = vi.fn<(target: unknown) => Promise<void>>()
vi.mock('vue-router', () => ({ useRouter: () => ({ replace }) }))
vi.mock('@/services/api', async (original) => ({
  ...(await original<typeof import('@/services/api')>()),
  changeOwnPassword: vi.fn<typeof changeOwnPassword>(),
}))
function render() {
  return mount(OwnPasswordView, { global: { plugins: [createVuestic()] } })
}
async function fill(w: ReturnType<typeof render>) {
  await w.get('[data-testid="current-password"] input').setValue('old-password-123')
  await w.get('[data-testid="new-password"] input').setValue('new-password-456')
  await w.get('[data-testid="confirm-password"] input').setValue('new-password-456')
}
describe('OwnPasswordView', () => {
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
    localStorage.clear()
    vi.mocked(changeOwnPassword).mockReset().mockResolvedValue({ message: 'Senha alterada.' })
    replace.mockReset()
    useAuthStore().$patch({ user: { id: '1', email: 'a@example.com' } })
  })
  it('changes password, clears session and returns to login with success feedback', async () => {
    localStorage.setItem('ev.auth.token', 'token')
    const w = render()
    await fill(w)
    await w.get('form').trigger('submit')
    await flushPromises()
    expect(changeOwnPassword).toHaveBeenCalledExactlyOnceWith(
      'old-password-123',
      'new-password-456',
    )
    expect(localStorage.getItem('ev.auth.token')).toBeNull()
    expect(useAuthStore().user).toBeNull()
    expect(replace).toHaveBeenCalledWith({ name: 'login', query: { passwordChanged: '1' } })
    expect((w.get('[data-testid="new-password"] input').element as HTMLInputElement).value).toBe('')
  })
  it('blocks missing current password, out of bounds length and mismatching confirmation', async () => {
    const w = render()
    await w.get('[data-testid="new-password"] input').setValue('short')
    await w.get('form').trigger('submit')
    expect(changeOwnPassword).not.toHaveBeenCalled()
    expect(w.get('[role="alert"]').text()).toContain('Informe sua senha atual.')
    expect(w.text()).toContain('entre 6 e 20')
    expect(w.text()).toContain('As senhas não coincidem.')
  })
  it.each([5, 21])('rejects new password length %s', async (length) => {
    const w = render()
    await fill(w)
    await w.get('[data-testid="new-password"] input').setValue('x'.repeat(length))
    await w.get('[data-testid="confirm-password"] input').setValue('x'.repeat(length))
    await w.get('form').trigger('submit')
    expect(changeOwnPassword).not.toHaveBeenCalled()
    expect(w.text()).toContain('A senha deve ter entre 6 e 20 caracteres.')
  })
  it.each([false, true])(
    'never writes or logs current/new passwords (request fails: %s)',
    async (fails) => {
      sessionStorage.clear()
      if (fails)
        vi.mocked(changeOwnPassword).mockRejectedValueOnce(
          new ApiError('A senha atual está incorreta.', 400),
        )
      const writes = vi.spyOn(Storage.prototype, 'setItem')
      const logs = [
        vi.spyOn(console, 'log'),
        vi.spyOn(console, 'info'),
        vi.spyOn(console, 'warn'),
        vi.spyOn(console, 'error'),
        vi.spyOn(console, 'debug'),
      ]
      try {
        const w = render()
        await fill(w)
        await w.get('form').trigger('submit')
        await flushPromises()
        const browserEntries = [localStorage, sessionStorage].flatMap((storage) =>
          Array.from({ length: storage.length }, (_, index) => {
            const key = storage.key(index)!
            return [key, storage.getItem(key)]
          }),
        )
        const captured = JSON.stringify([
          writes.mock.calls,
          browserEntries,
          ...logs.map((spy) => spy.mock.calls),
        ])
        expect(captured).not.toContain('old-password-123')
        expect(captured).not.toContain('new-password-456')
        w.unmount()
      } finally {
        writes.mockRestore()
        for (const spy of logs) spy.mockRestore()
        sessionStorage.clear()
      }
    },
  )
  it('keeps session after invalid current password and clears entered secrets', async () => {
    vi.mocked(changeOwnPassword).mockRejectedValueOnce(
      new ApiError('A senha atual está incorreta.', 400),
    )
    const w = render()
    await fill(w)
    await w.get('form').trigger('submit')
    await flushPromises()
    expect(w.get('[role="alert"]').text()).toBe('A senha atual está incorreta.')
    expect(useAuthStore().user?.email).toBe('a@example.com')
    expect(replace).not.toHaveBeenCalled()
    expect(
      (w.get('[data-testid="current-password"] input').element as HTMLInputElement).value,
    ).toBe('')
  })
  it('prevents duplicate requests and allows retry after transport failure', async () => {
    let reject!: (cause: unknown) => void
    vi.mocked(changeOwnPassword).mockReturnValueOnce(
      new Promise((_, fail) => {
        reject = fail
      }),
    )
    const w = render()
    await fill(w)
    await w.get('form').trigger('submit')
    await w.get('form').trigger('submit')
    expect(changeOwnPassword).toHaveBeenCalledOnce()
    expect(w.get('[data-testid="save-password"]').attributes('disabled')).toBeDefined()
    reject(new Error('offline'))
    await flushPromises()
    expect(w.get('[role="alert"]').text()).toContain('Não foi possível alterar a senha.')
    expect(w.get('[data-testid="save-password"]').attributes('disabled')).toBeUndefined()
  })
})
