import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createVuestic } from 'vuestic-ui'

import EstoqueResult from '@/components/EstoqueResult.vue'
import { formatDateTime } from '@/utils/forms'

const estoque = {
  id: '11111111-1111-4111-8111-111111111111',
  tipoRecipiente: 'pet' as const,
  quantidadeRecipientes: 12,
  volumeLitros: 7.125,
  mestrePreparo: 'Ana Silva',
  localPreparo: 'Casa Verde',
  observacoes: 'Lote de primavera',
  criadoEm: '2026-10-11T13:30:00Z',
}

function render(observacoes: string | null = estoque.observacoes) {
  return mount(EstoqueResult, {
    props: { estoque: { ...estoque, observacoes } },
    global: { plugins: [createVuestic()] },
  })
}

describe('EstoqueResult', () => {
  it('renders every stock field with pt-BR volume and timestamp formatting', () => {
    const wrapper = render()

    expect(wrapper.get('[data-testid="estoque-id"]').text()).toBe(estoque.id)
    expect(wrapper.get('[data-testid="estoque-container"]').text()).toBe('PET')
    expect(wrapper.get('[data-testid="estoque-quantity"]').text()).toBe('12')
    expect(wrapper.get('[data-testid="estoque-volume"]').text()).toBe('7,125 L')
    expect(wrapper.get('[data-testid="estoque-master"]').text()).toBe('Ana Silva')
    expect(wrapper.get('[data-testid="estoque-location"]').text()).toBe('Casa Verde')
    expect(wrapper.get('[data-testid="estoque-notes"]').text()).toBe('Lote de primavera')
    expect(wrapper.get('[data-testid="estoque-created"]').text()).toBe(
      formatDateTime(estoque.criadoEm),
    )
  })

  it('presents missing notes explicitly and neutrally', () => {
    const notes = render(null).get('[data-testid="estoque-notes"]')

    expect(notes.text()).toBe('Sem observações')
    expect(notes.classes()).toContain('empty-value')
  })

  it('renders the eyebrow label from props keeping a default for registration', () => {
    const options = { global: { plugins: [createVuestic()] } }
    expect(
      mount(EstoqueResult, { props: { estoque }, ...options })
        .get('.eyebrow')
        .text(),
    ).toBe('Estoque registrado')
    expect(
      mount(EstoqueResult, { props: { estoque, eyebrow: 'Detalhes do estoque' }, ...options })
        .get('.eyebrow')
        .text(),
    ).toBe('Detalhes do estoque')
  })
})
