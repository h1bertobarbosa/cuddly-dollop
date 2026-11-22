<script setup lang="ts">
import { computed } from 'vue'
import { Bar } from 'vue-chartjs'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip } from 'chart.js'
import type { EstoqueResumo } from '@/services/api'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip)

const props = defineProps<{ resumo: EstoqueResumo }>()

function formatLitros(value: number) {
  return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 }).format(value)} L`
}

const volumes = computed(() => [
  props.resumo.preparacoesLitros,
  props.resumo.saldoLitros,
  props.resumo.totalLitros,
])

const dados = computed(() => ({
  labels: ['Novo', 'Saldos', 'Total'],
  datasets: [
    {
      label: 'Volume em litros',
      data: volumes.value,
      backgroundColor: ['oklch(43% 0.12 145)', 'oklch(66% 0.12 55)', 'oklch(31% 0.09 145)'],
      borderRadius: 6,
    },
  ],
}))

const vazio = computed(() => props.resumo.totalRegistros === 0)
const ariaResumo = computed(
  () =>
    `Gráfico de estoque em litros: novo ${formatLitros(props.resumo.preparacoesLitros)}, ` +
    `saldos ${formatLitros(props.resumo.saldoLitros)}, total ${formatLitros(props.resumo.totalLitros)}.`,
)
</script>

<template>
  <div class="chart-block">
    <div role="img" :aria-label="ariaResumo" data-testid="estoque-chart">
      <Bar :data="dados" :options="{ responsive: true, maintainAspectRatio: false }" />
    </div>
    <ul class="chart-values" v-if="!vazio">
      <li>
        <span>Novo</span>
        <strong data-testid="prep-value">{{ formatLitros(resumo.preparacoesLitros) }}</strong>
        <small data-testid="prep-count"
          >{{ resumo.preparacoesRegistros }} registro{{
            resumo.preparacoesRegistros === 1 ? '' : 's'
          }}</small
        >
      </li>
      <li>
        <span>Saldos</span>
        <strong data-testid="saldo-value">{{ formatLitros(resumo.saldoLitros) }}</strong>
        <small data-testid="saldo-count"
          >{{ resumo.saldoRegistros }} registro{{ resumo.saldoRegistros === 1 ? '' : 's' }}</small
        >
      </li>
      <li>
        <span>Total</span>
        <strong data-testid="total-value">{{ formatLitros(resumo.totalLitros) }}</strong>
        <small data-testid="total-count"
          >{{ resumo.totalRegistros }} registro{{ resumo.totalRegistros === 1 ? '' : 's' }}</small
        >
      </li>
    </ul>
    <p v-if="vazio" role="status" data-testid="empty-stock">Nenhum estoque registrado ainda.</p>
  </div>
</template>

<style scoped>
.chart-block {
  display: grid;
  gap: 1rem;
}
.chart-block > div {
  position: relative;
  min-height: 16rem;
}
.chart-values {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.chart-values li {
  display: grid;
  gap: 0.2rem;
  padding: 0.8rem 1rem;
  border: 1px solid var(--ev-border);
  border-radius: 0.6rem;
}
.chart-values span {
  color: var(--ev-muted);
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
.chart-values strong {
  color: var(--ev-ink);
  font-size: clamp(1.2rem, 3vw, 1.6rem);
}
.chart-values small {
  color: var(--ev-muted);
}
[data-testid='empty-stock'] {
  margin: 0;
  color: var(--ev-muted);
}
</style>
