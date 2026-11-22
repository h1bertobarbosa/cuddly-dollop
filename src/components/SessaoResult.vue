<script setup lang="ts">
import { onMounted, ref } from 'vue'

import type { Sessao } from '@/services/api'
import { estoqueDescription, loadAllEstoques } from '@/utils/estoques'
import { formatDate, formatDateTime, formatLiters } from '@/utils/forms'

withDefaults(defineProps<{ sessao: Sessao; eyebrow?: string }>(), { eyebrow: 'Sessão registrada' })

const estoqueLabels = ref<Record<string, string>>({})

const estoqueLabelFor = (id: string) => estoqueLabels.value[id] ?? id

onMounted(async () => {
  try {
    estoqueLabels.value = Object.fromEntries(
      (await loadAllEstoques()).map((stock) => [stock.id, estoqueDescription(stock)]),
    )
  } catch {
    // Sem os estoques, os identificadores continuam visíveis como alternativa.
  }
})
</script>

<template>
  <va-card class="result" outlined>
    <va-card-title>
      <span class="eyebrow">{{ eyebrow }}</span>
      <h2 data-testid="sessao-name">{{ sessao.sessao }}</h2>
    </va-card-title>
    <va-card-content>
      <dl class="summary">
        <div class="wide">
          <dt>Identificador</dt>
          <dd data-testid="sessao-id">{{ sessao.id }}</dd>
        </div>
        <div>
          <dt>Tipo</dt>
          <dd data-testid="sessao-type">{{ sessao.tipoSessao }}</dd>
        </div>
        <div>
          <dt>Data</dt>
          <dd data-testid="sessao-date">{{ formatDate(sessao.data) }}</dd>
        </div>
        <div>
          <dt>Copos</dt>
          <dd data-testid="sessao-cups">{{ sessao.copos }}</dd>
        </div>
        <div>
          <dt>Criada em</dt>
          <dd data-testid="sessao-created">{{ formatDateTime(sessao.criadoEm) }}</dd>
        </div>
      </dl>

      <section class="totals" aria-label="Totais da sessão">
        <div>
          <span>Filtrada</span
          ><strong data-testid="sessao-filtered">{{
            formatLiters(sessao.quantidadeFiltradaLitros)
          }}</strong>
        </div>
        <div>
          <span>Consumida</span
          ><strong data-testid="sessao-consumed">{{
            formatLiters(sessao.quantidadeConsumidaLitros)
          }}</strong>
        </div>
        <div>
          <span>Saldo</span
          ><strong data-testid="sessao-balance">{{ formatLiters(sessao.saldoLitros) }}</strong>
        </div>
      </section>

      <section class="details">
        <div>
          <h3>Equipe</h3>
          <dl data-testid="sessao-team">
            <div>
              <dt>Dirigente</dt>
              <dd>{{ sessao.dirigente }}</dd>
            </div>
            <div>
              <dt>Mestre assistente</dt>
              <dd>{{ sessao.mestreAssistente }}</dd>
            </div>
            <div>
              <dt>Auxiliar</dt>
              <dd>{{ sessao.auxiliar }}</dd>
            </div>
          </dl>
        </div>
        <div>
          <h3>Registros</h3>
          <dl>
            <div>
              <dt>Explanação</dt>
              <dd data-testid="sessao-explanation" :class="{ 'empty-value': !sessao.explanacao }">
                {{ sessao.explanacao || 'Não informada' }}
              </dd>
            </div>
            <div>
              <dt>Leitura</dt>
              <dd data-testid="sessao-reading" :class="{ 'empty-value': !sessao.leituraDocumento }">
                {{ sessao.leituraDocumento || 'Não informada' }}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section class="vegetal">
        <h3>Vegetal utilizado</h3>
        <ol>
          <li
            v-for="item in sessao.vegetal"
            :key="item.estoqueId"
            data-testid="vegetal-item"
            :title="item.estoqueId"
          >
            <span>{{ estoqueLabelFor(item.estoqueId) }}</span
            ><strong>{{ formatLiters(item.volumeLitros) }}</strong>
          </li>
        </ol>
        <div class="saldo-stock">
          <span>Estoque gerado pelo saldo</span>
          <strong
            data-testid="saldo-stock"
            :class="{ 'empty-value': !sessao.estoqueSaldoId }"
            :title="sessao.estoqueSaldoId ?? undefined"
            >{{
              sessao.estoqueSaldoId
                ? estoqueLabelFor(sessao.estoqueSaldoId)
                : 'Sem estoque de saldo'
            }}</strong
          >
        </div>
      </section>
    </va-card-content>
  </va-card>
</template>

<style scoped>
.result {
  container-type: inline-size;
  overflow: hidden;
  border-color: var(--ev-border);
  background: var(--ev-surface);
}
.result :deep(.va-card__title) {
  display: block;
  padding: 1.5rem 1.5rem 0.5rem;
}
.result :deep(.va-card__content) {
  padding: 1rem 1.5rem 1.5rem;
}
.eyebrow {
  color: var(--ev-leaf);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
h2 {
  margin: 0.25rem 0 0;
  color: var(--ev-ink);
  font-size: clamp(1.75rem, 5vw, 2.5rem);
  line-height: 1;
  letter-spacing: -0.035em;
}
h3 {
  margin: 0 0 0.75rem;
  font-size: 1rem;
}
.summary,
.details dl {
  display: grid;
  margin: 0;
}
.summary {
  grid-template-columns: minmax(0, 1fr);
}
.summary > div,
.details dl > div {
  min-width: 0;
  padding: 0.85rem 0;
  border-top: 1px solid var(--ev-border);
}
dt,
.totals span,
.saldo-stock > span {
  color: var(--ev-muted);
  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
dd {
  margin: 0.25rem 0 0;
  overflow-wrap: anywhere;
}
.totals {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
  margin: 1.5rem 0;
  padding: 1rem;
  background: oklch(94% 0.035 120);
}
.totals div {
  min-width: 0;
  display: grid;
  gap: 0.2rem;
}
.totals strong {
  font-size: clamp(1rem, 4vw, 1.35rem);
  overflow-wrap: anywhere;
}
.details {
  display: grid;
  gap: 1.5rem;
}
.vegetal {
  margin-top: 1.5rem;
}
.vegetal ol {
  display: grid;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.vegetal li,
.saldo-stock {
  display: grid;
  gap: 0.35rem;
  padding: 0.85rem 0;
  border-top: 1px solid var(--ev-border);
  overflow-wrap: anywhere;
}
.vegetal li strong {
  color: var(--ev-leaf-dark);
}
.saldo-stock {
  margin-top: 0.5rem;
}
.empty-value {
  color: var(--ev-muted);
  font-style: italic;
}
@container (min-width: 34rem) {
  .summary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 2rem;
  }
  .summary .wide {
    grid-column: 1 / -1;
  }
  .details {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .vegetal li {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
  }
}
</style>
