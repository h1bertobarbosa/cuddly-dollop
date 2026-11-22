import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { createVuestic } from 'vuestic-ui'
import LoginView from '@/views/LoginView.vue'
import { useAuthStore } from '@/stores/auth'
import { ApiError } from '@/services/api'

const replace = vi.fn<(target: string | { name: string }) => void>()
const query: Record<string, string> = {}
vi.mock('vue-router', () => ({ useRouter: () => ({ replace }), useRoute: () => ({ query }) }))

function setup() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const store = useAuthStore()
  store.login = vi.fn<typeof store.login>().mockResolvedValue(undefined)
  const wrapper = mount(LoginView, {
    global: {
      plugins: [pinia, createVuestic()],
      stubs: {
        RouterLink: {
          props: ['to'],
          template: '<a :href="to" data-testid="signup-link"><slot /></a>',
        },
      },
    },
  })
  return { wrapper, store }
}
async function fill(wrapper: ReturnType<typeof mount>) {
  await wrapper.find('input[type="email"]').setValue('ana@example.com')
  await wrapper.find('input[type="password"]').setValue('senha')
}

describe('LoginView', () => {
  beforeEach(() => {
    replace.mockReset()
    for (const key of Object.keys(query)) delete query[key]
  })
  it('shows success after changing the password', () => {
    query.passwordChanged = '1'
    const { wrapper } = setup()
    expect(wrapper.get('[data-testid="password-changed"]').text()).toBe(
      'Senha alterada. Entre novamente com a nova senha.',
    )
  })
  it('prefills the email and confirms after account creation', () => {
    query.accountCreated = '1'
    query.email = 'maria@example.com'
    const { wrapper } = setup()
    expect(wrapper.get('[data-testid="account-created"]').attributes('role')).toBe('status')
    expect(wrapper.get('[data-testid="account-created"]').text()).toBe(
      'Conta criada. Entre para continuar.',
    )
    expect((wrapper.find('input[type="email"]').element as HTMLInputElement).value).toBe(
      'maria@example.com',
    )
  })
  it('ignores an invalid prefilled email', () => {
    query.accountCreated = '1'
    query.email = 'not-an-email'
    const { wrapper } = setup()
    expect((wrapper.find('input[type="email"]').element as HTMLInputElement).value).toBe('')
  })
  it('links to the public signup', () => {
    const { wrapper } = setup()
    const link = wrapper.get('a[data-testid="signup-link"]')
    expect(link.text()).toContain('Criar conta')
  })
  it('logs in once and honors a safe return target', async () => {
    query.returnTo = '/estoques/novo'
    const { wrapper, store } = setup()
    await fill(wrapper)
    await wrapper.get('form').trigger('submit')
    expect(store.login).toHaveBeenCalledOnce()
    expect(replace).toHaveBeenCalledWith('/estoques/novo')
  })
  it('rejects an external return target', async () => {
    query.returnTo = '//malicioso.test'
    const { wrapper } = setup()
    await fill(wrapper)
    await wrapper.get('form').trigger('submit')
    expect(replace).toHaveBeenCalledWith('/')
  })
  it('blocks invalid email and empty password with field feedback', async () => {
    const { wrapper, store } = setup()
    await wrapper.find('input[type="email"]').setValue('invalido')
    await wrapper.get('form').trigger('submit')
    expect(store.login).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Informe um email válido.')
    expect(wrapper.text()).toContain('Informe sua senha.')
  })
  it.each([
    [401, 'Credenciais inválidas'],
    [413, 'Corpo muito grande'],
  ])('keeps the form on HTTP %s errors', async (status, message) => {
    const { wrapper, store } = setup()
    vi.mocked(store.login).mockRejectedValue(new ApiError(message, status))
    await fill(wrapper)
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('[data-testid="general-error"]').text()).toContain(message)
    expect(replace).not.toHaveBeenCalled()
  })
  it('shows retry timing for 429', async () => {
    const { wrapper, store } = setup()
    vi.mocked(store.login).mockRejectedValue(new ApiError('Muitas tentativas.', 429, {}, '30'))
    await fill(wrapper)
    await wrapper.get('form').trigger('submit')
    expect(wrapper.text()).toContain('30 segundos')
  })
  it('disables pending submission, shows progress and sends only once', async () => {
    let resolve!: () => void
    const pending = new Promise<void>((done) => {
      resolve = done
    })
    const { wrapper, store } = setup()
    vi.mocked(store.login).mockReturnValue(pending)
    await fill(wrapper)
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')
    expect(store.login).toHaveBeenCalledOnce()
    expect(wrapper.get('[data-testid="login-button"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="login-progress"]').attributes('role')).toBe('status')
    expect(wrapper.get('[data-testid="login-progress"]').text()).toContain('Entrando')
    resolve()
    await pending
  })
})
