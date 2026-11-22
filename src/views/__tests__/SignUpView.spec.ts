import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createVuestic } from 'vuestic-ui'
import SignUpView from '@/views/SignUpView.vue'
import { ApiError, createAccount } from '@/services/api'

const replace = vi.fn<(target: string | { name: string; query?: Record<string, string> }) => void>()
vi.mock('vue-router', () => ({ useRouter: () => ({ replace }) }))
vi.mock('@/services/api', () => ({
  createAccount: vi.fn<typeof createAccount>(),
  ApiError: class extends Error {
    constructor(
      message: string,
      public readonly status: number,
      public readonly fieldErrors: Record<string, string[]> = {},
      public readonly retryAfter?: string,
    ) {
      super(message)
    }
  },
}))
const createAccountMock = vi.mocked(createAccount)

const valid = {
  organizationName: '  Núcleo Verde  ',
  name: '  Maria Silva  ',
  email: '  maria@example.com  ',
  password: 'uma-frase-longa',
  confirm: 'uma-frase-longa',
}

// jsdom sanitiza inputs type=email (remove espaços das bordas) e maxlength trunca
// valores programáticos, mascarando o trim do payload. O stub renderiza input
// type=text e captura type/maxlength como props para preservar os valores crus.
const plainInput = {
  props: ['modelValue', 'type', 'maxlength'],
  emits: ['update:modelValue'],
  template:
    '<input type="text" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
}

function setup() {
  return mount(SignUpView, {
    global: {
      plugins: [createVuestic()],
      stubs: {
        RouterLink: {
          props: ['to'],
          template: '<a :href="to" data-testid="login-link"><slot /></a>',
        },
      },
    },
    attachTo: document.body,
  })
}

function setupBehavioral() {
  return mount(SignUpView, {
    global: { plugins: [createVuestic()], stubs: { VaInput: plainInput } },
    attachTo: document.body,
  })
}

async function fill(wrapper: ReturnType<typeof mount>, values: Partial<typeof valid> = {}) {
  const data = { ...valid, ...values }
  await wrapper.find('input[data-testid="organization"]').setValue(data.organizationName)
  await wrapper.find('input[data-testid="name"]').setValue(data.name)
  await wrapper.find('input[data-testid="email"]').setValue(data.email)
  await wrapper.find('input[data-testid="password"]').setValue(data.password)
  await wrapper.find('input[data-testid="confirm"]').setValue(data.confirm)
}

describe('SignUpView', () => {
  beforeEach(() => {
    replace.mockReset()
    createAccountMock.mockReset()
    document.body.innerHTML = ''
  })

  it('renders the public form with accessible labels and a login link', () => {
    const wrapper = setup()
    for (const testid of ['organization', 'name', 'email', 'password', 'confirm']) {
      expect(wrapper.find(`[data-testid="${testid}"] input`).attributes('aria-label')).toBeTruthy()
    }
    const link = wrapper.find('a[data-testid="login-link"]')
    expect(link.attributes('href')).toBe('/login')
    expect(link.text()).toContain('Entrar')
    wrapper.unmount()
  })

  it.each([
    [
      'organization',
      { organizationName: '   ' },
      'Informe o nome da organização com até 200 caracteres.',
    ],
    [
      'organization',
      { organizationName: 'n'.repeat(201) },
      'Informe o nome da organização com até 200 caracteres.',
    ],
    ['name', { name: '  ' }, 'Informe o nome com até 200 caracteres.'],
    ['name', { name: 'n'.repeat(201) }, 'Informe o nome com até 200 caracteres.'],
    ['email', { email: 'maria-at-example' }, 'Informe um e-mail válido com até 320 caracteres.'],
    [
      'email',
      { email: 'e'.repeat(321) + '@example.com' },
      'Informe um e-mail válido com até 320 caracteres.',
    ],
    [
      'password',
      { password: 'curta', confirm: 'curta' },
      'A senha deve ter entre 6 e 20 caracteres.',
    ],
    [
      'password',
      { password: 's'.repeat(21), confirm: 's'.repeat(21) },
      'A senha deve ter entre 6 e 20 caracteres.',
    ],
    ['confirm', { confirm: 'diferente-da-senha' }, 'As senhas não coincidem.'],
  ])('blocks submit on invalid %s without calling the api', async (_field, values, message) => {
    const wrapper = setupBehavioral()
    await fill(wrapper, values)
    await wrapper.get('form').trigger('submit')
    expect(createAccountMock).not.toHaveBeenCalled()
    expect(wrapper.find('[role="alert"]').text()).toContain(message)
    wrapper.unmount()
  })

  it('creates the account with trimmed values and hands off to login', async () => {
    createAccountMock.mockResolvedValue({ tenantId: 't1', userId: 'u1' })
    const wrapper = setupBehavioral()
    await fill(wrapper)
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(createAccountMock).toHaveBeenCalledWith({
      organizationName: 'Núcleo Verde',
      name: 'Maria Silva',
      email: 'maria@example.com',
      password: 'uma-frase-longa',
    })
    expect(replace).toHaveBeenCalledWith({
      name: 'login',
      query: { email: 'maria@example.com', accountCreated: '1' },
    })
    wrapper.unmount()
  })

  it('maps backend field errors without clearing the form', async () => {
    createAccountMock.mockRejectedValue(
      new ApiError('Informe um e-mail válido com até 320 caracteres.', 400, {
        email: ['Informe um e-mail válido com até 320 caracteres.'],
      }),
    )
    const wrapper = setupBehavioral()
    await fill(wrapper)
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toContain(
      'Informe um e-mail válido com até 320 caracteres.',
    )
    expect(
      (wrapper.find('input[data-testid="organization"]').element as HTMLInputElement).value,
    ).toBe(valid.organizationName)
    wrapper.unmount()
  })

  it.each([
    [409, 'Não foi possível utilizar este e-mail.', undefined],
    [403, 'O cadastro de contas está desativado.', undefined],
    [429, 'Muitas tentativas.', '42'],
    [0, 'Não foi possível acessar o serviço. Verifique sua conexão e tente novamente.', undefined],
  ])('keeps the form on HTTP %s showing the right message', async (status, message, retryAfter) => {
    createAccountMock.mockRejectedValue(new ApiError(message, status, {}, retryAfter))
    const wrapper = setupBehavioral()
    await fill(wrapper)
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toContain(
      status === 429 ? '42 segundos' : message,
    )
    expect(replace).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('disables pending submission and sends only once', async () => {
    let release!: (value: { tenantId: string; userId: string }) => void
    const pending = new Promise<{ tenantId: string; userId: string }>((resolve) => {
      release = resolve
    })
    createAccountMock.mockReturnValue(pending)
    const wrapper = setupBehavioral()
    await fill(wrapper)
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')

    expect(createAccountMock).toHaveBeenCalledOnce()
    expect(wrapper.get('[data-testid="signup-button"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-testid="signup-progress"]').attributes('role')).toBe('status')
    release({ tenantId: 't1', userId: 'u1' })
    await flushPromises()
    wrapper.unmount()
  })
})
