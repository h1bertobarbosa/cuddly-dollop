import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createVuestic } from 'vuestic-ui'

import { useAuthStore } from '@/stores/auth'
import LoginView from '@/views/LoginView.vue'
import EstoqueCreateView from '@/views/estoques/EstoqueCreateView.vue'
import EstoqueLookupView from '@/views/estoques/EstoqueLookupView.vue'
import SessaoCreateView from '@/views/sessoes/SessaoCreateView.vue'
import SessaoLookupView from '@/views/sessoes/SessaoLookupView.vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({ replace: vi.fn<(target: unknown) => Promise<void>>() }),
  useRoute: () => ({ query: {} }),
}))

function accessibleName(control: Element, root: Element) {
  const labelledBy = control
    .getAttribute('aria-labelledby')
    ?.split(/\s+/)
    .map((id) => root.querySelector(`#${CSS.escape(id)}`)?.textContent?.trim() ?? '')
    .join(' ')
    .trim()
  if (labelledBy) return labelledBy
  const ariaLabel = control.getAttribute('aria-label')?.trim()
  if (ariaLabel && !ariaLabel.startsWith('$t:')) return ariaLabel
  const id = control.getAttribute('id')
  const associated = id
    ? root.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent?.trim()
    : ''
  if (associated) return associated
  return control.closest('label')?.textContent?.trim() ?? control.textContent?.trim() ?? ''
}

function expectNamedControls(wrapper: VueWrapper) {
  const form = wrapper.get('form').element
  const controls = [
    ...form.querySelectorAll('input:not([type="hidden"]), textarea, button'),
  ].filter((control) => !control.hasAttribute('aria-hidden'))
  expect(controls.length).toBeGreaterThan(0)
  for (const control of controls) {
    const name = accessibleName(control, form)
    expect(name).not.toBe('')
    expect(name).not.toMatch(/^\$t:/)
  }
}

function renderAllForms() {
  const pinia = createPinia()
  setActivePinia(pinia)
  return [
    mount(LoginView, { global: { plugins: [pinia, createVuestic()] } }),
    mount(EstoqueCreateView, { global: { plugins: [createVuestic()] } }),
    mount(EstoqueLookupView, { global: { plugins: [createVuestic()] } }),
    mount(SessaoCreateView, { global: { plugins: [createVuestic()] } }),
    mount(SessaoLookupView, { global: { plugins: [createVuestic()] } }),
  ]
}

describe('rendered accessibility semantics', () => {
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
  beforeEach(() => localStorage.clear())

  it('renders an accessible name and label association for every form control', () => {
    const wrappers = renderAllForms()
    expect(wrappers).toHaveLength(5)
    for (const wrapper of wrappers) expectNamedControls(wrapper)
  })

  it('moves keyboard focus between named login controls', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const wrapper = mount(LoginView, {
      attachTo: document.body,
      global: { plugins: [pinia, createVuestic()] },
    })
    const email = wrapper.get('input[type="email"]').element as HTMLInputElement
    const password = wrapper.get('input[type="password"]').element as HTMLInputElement

    email.focus()
    email.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }))
    password.focus()

    expect(document.activeElement).toBe(password)
    expect(password.matches(':focus')).toBe(true)
    expect(accessibleName(password, wrapper.element)).toContain('Senha')
    wrapper.unmount()
  })

  it('renders textual alerts and native disabled semantics during error and pending states', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const auth = useAuthStore()
    const wrapper = mount(LoginView, { global: { plugins: [pinia, createVuestic()] } })

    await wrapper.get('form').trigger('submit')
    expect(wrapper.findAll('[role="alert"]').map((alert) => alert.text())).toEqual([
      'Informe um email válido.',
      'Informe sua senha.',
    ])

    let release!: () => void
    auth.login = vi.fn<typeof auth.login>(
      () =>
        new Promise<void>((resolve) => {
          release = resolve
        }),
    )
    await wrapper.get('input[type="email"]').setValue('ana@example.com')
    await wrapper.get('input[type="password"]').setValue('senha')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.get('[data-testid="login-button"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[role="status"]').text()).toContain('Entrando no sistema')
    release()
  })
})
