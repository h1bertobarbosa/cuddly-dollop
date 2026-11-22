<script setup lang="ts">
import type { EstoqueLiquido } from '@/services/api'
import { formatDateTime, formatLiters } from '@/utils/forms'

withDefaults(defineProps<{ estoque: EstoqueLiquido; eyebrow?: string }>(), {
  eyebrow: 'Estoque registrado',
})
</script>

<template>
  <va-card class="result" outlined>
    <va-card-title>
      <span class="eyebrow">{{ eyebrow }}</span>
      <h2>Ficha do lote</h2>
    </va-card-title>
    <va-card-content>
      <dl class="result-grid">
        <div class="result-id">
          <dt>Identificador</dt>
          <dd data-testid="estoque-id">{{ estoque.id }}</dd>
        </div>
        <div>
          <dt>Recipiente</dt>
          <dd data-testid="estoque-container">{{ estoque.tipoRecipiente.toUpperCase() }}</dd>
        </div>
        <div>
          <dt>Quantidade</dt>
          <dd data-testid="estoque-quantity">{{ estoque.quantidadeRecipientes }}</dd>
        </div>
        <div>
          <dt>Volume total</dt>
          <dd data-testid="estoque-volume">{{ formatLiters(estoque.volumeLitros) }}</dd>
        </div>
        <div>
          <dt>Mestre do preparo</dt>
          <dd data-testid="estoque-master">{{ estoque.mestrePreparo }}</dd>
        </div>
        <div>
          <dt>Local do preparo</dt>
          <dd data-testid="estoque-location">{{ estoque.localPreparo }}</dd>
        </div>
        <div class="result-wide">
          <dt>Observações</dt>
          <dd data-testid="estoque-notes" :class="{ 'empty-value': !estoque.observacoes }">
            {{ estoque.observacoes || 'Sem observações' }}
          </dd>
        </div>
        <div class="result-wide">
          <dt>Criado em</dt>
          <dd data-testid="estoque-created">{{ formatDateTime(estoque.criadoEm) }}</dd>
        </div>
      </dl>
    </va-card-content>
  </va-card>
</template>

<style scoped>
.result {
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
.result-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0;
  margin: 0;
}
.result-grid > div {
  min-width: 0;
  padding: 1rem 0;
  border-top: 1px solid var(--ev-border);
}
dt {
  color: var(--ev-muted);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
dd {
  margin: 0.35rem 0 0;
  color: var(--ev-ink);
  font-size: 1.05rem;
  overflow-wrap: anywhere;
}
.empty-value {
  color: var(--ev-muted);
  font-style: italic;
}
@container (min-width: 34rem) {
  .result-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 2rem;
  }
  .result-id,
  .result-wide {
    grid-column: 1 / -1;
  }
}
@media (min-width: 40rem) {
  .result {
    container-type: inline-size;
  }
}
</style>
