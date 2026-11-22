import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const views = [
  '../views/LoginView.vue',
  '../views/estoques/EstoqueCreateView.vue',
  '../views/estoques/EstoqueLookupView.vue',
  '../views/sessoes/SessaoCreateView.vue',
  '../views/sessoes/SessaoLookupView.vue',
].map(read)

describe('responsive and accessible UI contract', () => {
  it('keeps 375px pages overflow-free with compact navigation and one-column forms', () => {
    const css = read('../assets/main.css')
    expect(css).toContain('min-width: 320px')
    expect(css).toContain('overflow-x: hidden')
    expect(read('../layouts/AppShell.vue')).toContain('data-compact="true"')
    expect(views.every((source) => source.includes('data-mobile-layout="single-column"'))).toBe(
      true,
    )
  })

  it('uses Vuestic navigation, forms, buttons, cards, alerts and progress', () => {
    const surface = [
      read('../layouts/AppShell.vue'),
      read('../components/EstoqueResult.vue'),
      ...views,
    ]
      .join('\n')
      .toLowerCase()
    for (const component of [
      'va-sidebar',
      'va-navbar',
      'va-input',
      'va-button',
      'va-card',
      'va-alert',
      'va-progress-circle',
    ]) {
      expect(surface).toContain(`<${component}`)
    }
  })

  it('provides visible focus and non-color error and disabled semantics', () => {
    expect(read('../assets/main.css')).toMatch(/:focus-visible\s*{[^}]*outline:/s)
    expect(
      views.every(
        (source) =>
          source.includes('label=') &&
          source.includes('role="alert"') &&
          source.includes(':disabled='),
      ),
    ).toBe(true)
  })
})
