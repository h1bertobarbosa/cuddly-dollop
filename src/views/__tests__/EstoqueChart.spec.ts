import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import EstoqueChart from '@/views/EstoqueChart.vue'
import type { EstoqueResumo } from '@/services/api'

vi.mock('vue-chartjs', () => ({
  Bar: { name: 'Bar', props: ['data', 'options'], template: '<div data-testid="chart-canvas" />' },
}))
vi.mock('chart.js', () => ({
  Chart: { register: vi.fn<() => void>() },
  CategoryScale: {},
  LinearScale: {},
  BarElement: {},
  Tooltip: {},
}))

const base: EstoqueResumo = {
  totalLitros: 15,
  preparacoesLitros: 10,
  saldoLitros: 5,
  totalRegistros: 2,
  preparacoesRegistros: 1,
  saldoRegistros: 1,
}

function setup(resumo: EstoqueResumo = base) {
  return mount(EstoqueChart, { props: { resumo } })
}

describe('EstoqueChart', () => {
  beforeEach(() => vi.clearAllMocks())

  it('passes the three categories and volumes to the chart', () => {
    const wrapper = setup()
    const chart = wrapper.getComponent({ name: 'Bar' })
    expect(chart.props('data')).toEqual(
      expect.objectContaining({
        labels: ['Novo', 'Saldos', 'Total'],
        datasets: [expect.objectContaining({ data: [10, 5, 15] })],
      }),
    )
  })

  it.each([
    [15, '15 L'],
    [1.5, '1,5 L'],
    [1.234, '1,234 L'],
  ])('formats %s liters in pt-BR without trailing zeros', (litros, esperado) => {
    const wrapper = setup({ ...base, totalLitros: litros })
    expect(wrapper.get('[data-testid="total-value"]').text()).toBe(esperado)
  })

  it('exposes visible values, record counts and an image role with the summary', () => {
    const wrapper = setup()
    expect(wrapper.get('[data-testid="estoque-chart"]').attributes('role')).toBe('img')
    const aria = wrapper.get('[data-testid="estoque-chart"]').attributes('aria-label')
    expect(aria).toContain('10 L')
    expect(aria).toContain('5 L')
    expect(aria).toContain('15 L')
    expect(wrapper.get('[data-testid="prep-value"]').text()).toBe('10 L')
    expect(wrapper.get('[data-testid="saldo-value"]').text()).toBe('5 L')
    expect(wrapper.get('[data-testid="total-value"]').text()).toBe('15 L')
    expect(wrapper.get('[data-testid="prep-count"]').text()).toContain('1 registro')
    expect(wrapper.get('[data-testid="saldo-count"]').text()).toContain('1 registro')
  })

  it('shows the empty message for a zeroed summary', () => {
    const wrapper = setup({
      totalLitros: 0,
      preparacoesLitros: 0,
      saldoLitros: 0,
      totalRegistros: 0,
      preparacoesRegistros: 0,
      saldoRegistros: 0,
    })

    expect(wrapper.get('[data-testid="empty-stock"]').text()).toBe(
      'Nenhum estoque registrado ainda.',
    )
    expect(wrapper.getComponent({ name: 'Bar' }).props('data')).toEqual(
      expect.objectContaining({
        datasets: [expect.objectContaining({ data: [0, 0, 0] })],
      }),
    )
    expect(wrapper.find('[data-testid="empty-stock"]').attributes('role')).toBe('status')
  })
})
