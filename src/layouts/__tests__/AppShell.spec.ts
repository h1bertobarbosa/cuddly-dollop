import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import AppShell from '@/layouts/AppShell.vue'
import { useAuthStore } from '@/stores/auth'

const replace = vi.fn<(target: { name: string }) => void>()
vi.mock('vue-router', async (original) => ({
  ...(await original()),
  useRouter: () => ({ replace }),
}))
const global = {
  stubs: {
    RouterLink: { props: ['to'], template: '<a :data-route="to.name"><slot /></a>' },
    RouterView: { template: '<div data-testid="content" />' },
    VaButton: { template: '<button @click="$emit(\'click\')"><slot /></button>' },
    VaSidebar: { template: '<aside data-vuestic-navigation="sidebar"><slot /></aside>' },
    VaNavbar: { template: '<header data-vuestic-navigation="navbar"><slot /></header>' },
  },
}

describe('AppShell', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    replace.mockReset()
    useAuthStore().$patch({ user: { id: '1', email: 'ana@example.com' } })
  })
  it('exposes all six operator destinations in the active navigation', () => {
    const wrapper = mount(AppShell, { global })
    expect(wrapper.findAll('[data-route="dashboard"]')).toHaveLength(1)
    expect(wrapper.findAll('[data-route]')).toHaveLength(6)
  })
  it('limits user management to administrators and offers own password to everyone', () => {
    let wrapper = mount(AppShell, { global })
    expect(wrapper.find('[data-route="users"]').exists()).toBe(false)
    expect(wrapper.find('[data-route="own-password"]').exists()).toBe(true)
    wrapper.unmount()
    useAuthStore().$patch({ user: { id: '1', email: 'admin@example.com', isAdmin: true } })
    wrapper = mount(AppShell, { global })
    expect(wrapper.find('[data-route="users"]').exists()).toBe(true)
    expect(wrapper.findAll('[data-route]')).toHaveLength(7)
  })
  it('shows the current name together with email', () => {
    useAuthStore().$patch({ user: { id: '1', name: 'Ana Silva', email: 'ana@example.com' } })
    const wrapper = mount(AppShell, { global })
    expect(wrapper.get('[data-testid="user-name"]').text()).toBe('Ana Silva')
    expect(wrapper.get('[data-testid="user-email"]').text()).toBe('ana@example.com')
  })
  it('shows the current user email without token data', () => {
    const wrapper = mount(AppShell, { global })
    expect(wrapper.get('[data-testid="user-email"]').text()).toBe('ana@example.com')
    expect(wrapper.text()).not.toContain('secret')
  })
  it('provides a keyboard-reachable skip link and logout controls', () => {
    const wrapper = mount(AppShell, { global })
    expect(wrapper.get('.skip-link').attributes('href')).toBe('#main-content')
    expect(wrapper.get('[data-testid="logout"]').element.tagName).toBe('BUTTON')
  })
  it('logs out and replaces the route with login', async () => {
    localStorage.setItem('ev.auth.token', 'secret')
    const wrapper = mount(AppShell, { global })
    await wrapper.get('[data-testid="logout"]').trigger('click')
    expect(localStorage.getItem('ev.auth.token')).toBeNull()
    expect(replace).toHaveBeenCalledWith({ name: 'login' })
  })
  it('uses the Vuestic sidebar primitive for desktop navigation', () => {
    const wrapper = mount(AppShell, { global })
    expect(wrapper.get('[data-vuestic-navigation="sidebar"]').element.tagName).toBe('ASIDE')
    expect(
      wrapper.get('[data-testid="desktop-navigation"]').attributes('data-vuestic-navigation'),
    ).toBe('sidebar')
  })
})
