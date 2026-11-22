<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { getEstoqueResumo, type EstoqueResumo } from '@/services/api'
import EstoqueChart from '@/views/EstoqueChart.vue'
import { useAuthStore } from '@/stores/auth'
const auth = useAuthStore()

const resumo = ref<EstoqueResumo | null>(null)
const loading = ref(false)
const loadError = ref('')
let requestId = 0
onUnmounted(() => {
  requestId++
})
onMounted(() => {
  void load()
})

async function load() {
  if (loading.value) return
  const id = ++requestId
  loading.value = true
  loadError.value = ''
  try {
    const result = await getEstoqueResumo()
    if (id === requestId) resumo.value = result
  } catch {
    if (id === requestId) loadError.value = 'Não foi possível carregar o resumo de estoque.'
  } finally {
    if (id === requestId) loading.value = false
  }
}

const actions = [
  {
    route: 'estoque-create',
    step: '01',
    title: 'Registrar estoque',
    text: 'Documente recipientes, volume e origem da preparação.',
    action: 'Criar estoque',
  },
  {
    route: 'estoque-lookup',
    step: '02',
    title: 'Encontrar estoque',
    text: 'Consulte a ficha completa usando o identificador do registro.',
    action: 'Consultar estoque',
  },
  {
    route: 'sessao-create',
    step: '03',
    title: 'Registrar sessão',
    text: 'Lance consumo, participantes e o saldo vegetal resultante.',
    action: 'Criar sessão',
  },
  {
    route: 'sessao-lookup',
    step: '04',
    title: 'Encontrar sessão',
    text: 'Recupere totais e itens vegetais de uma sessão registrada.',
    action: 'Consultar sessão',
  },
]
</script>

<template>
  <div class="page dashboard">
    <header class="intro">
      <div>
        <span class="eyebrow">Visão operacional</span>
        <h1>O que vamos<br />registrar hoje?</h1>
      </div>
      <p>
        Você está operando como <strong data-testid="current-user">{{ auth.user?.email }}</strong
        >. Escolha uma tarefa para começar.
      </p>
    </header>
    <section class="stock-overview" aria-labelledby="stock-title">
      <h2 id="stock-title">Visão de estoque</h2>
      <div v-if="loading" class="operation-progress" role="status" data-testid="stock-loading">
        <span>Carregando resumo de estoque…</span>
      </div>
      <div v-else-if="loadError" role="alert" data-testid="stock-error-block">
        <p data-testid="stock-error">{{ loadError }}</p>
        <va-button preset="secondary" data-testid="stock-retry" :disabled="loading" @click="load"
          >Tentar novamente</va-button
        >
      </div>
      <EstoqueChart v-else-if="resumo" :resumo="resumo" />
    </section>
    <section class="action-list" aria-labelledby="actions-title">
      <h2 id="actions-title">Ações rápidas</h2>
      <article v-for="item in actions" :key="item.route" class="action-row">
        <span class="step" aria-hidden="true">{{ item.step }}</span>
        <div>
          <h3>{{ item.title }}</h3>
          <p>{{ item.text }}</p>
        </div>
        <va-button :to="{ name: item.route }" preset="secondary" :aria-label="item.action"
          >{{ item.action }}
          <span class="material-icons" aria-hidden="true">arrow_forward</span></va-button
        >
      </article>
    </section>
  </div>
</template>

<style scoped>
.dashboard {
  padding-top: clamp(2rem, 7vw, 5rem);
}
.intro {
  display: grid;
  gap: 1.5rem;
  padding-bottom: clamp(2.5rem, 7vw, 5rem);
  border-bottom: 1px solid var(--ev-border);
}
.eyebrow {
  color: var(--ev-leaf);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
h1 {
  margin: 0.5rem 0 0;
  color: var(--ev-ink);
  font-size: clamp(2.75rem, 8vw, 6.2rem);
  line-height: 0.86;
  letter-spacing: -0.055em;
}
.intro > p {
  align-self: end;
  max-width: 31rem;
  margin: 0;
  color: var(--ev-muted);
  font-size: 1.05rem;
}
.intro strong {
  color: var(--ev-leaf-dark);
  overflow-wrap: anywhere;
}
.action-list {
  padding-top: 2rem;
}
.stock-overview {
  padding-top: 2rem;
}
.stock-overview > h2 {
  margin: 0 0 1rem;
  font-size: 1rem;
  color: var(--ev-muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
.stock-overview > div[role='alert'] {
  display: grid;
  gap: 0.75rem;
  justify-items: start;
}
.stock-overview p {
  margin: 0;
  color: var(--va-danger);
}
.action-list > h2 {
  margin: 0 0 1rem;
  font-size: 1rem;
  color: var(--ev-muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
.action-row {
  display: grid;
  grid-template-columns: 2.5rem minmax(0, 1fr);
  gap: 0.75rem 1rem;
  align-items: center;
  padding: 1.25rem 0;
  border-top: 1px solid var(--ev-border);
}
.step {
  align-self: start;
  color: var(--ev-clay);
  font-weight: 800;
}
h3 {
  margin: 0;
  font-size: clamp(1.3rem, 4vw, 1.8rem);
}
.action-row p {
  margin: 0.25rem 0 0;
  max-width: 38rem;
  color: var(--ev-muted);
}
.action-row .va-button {
  grid-column: 2;
  justify-self: start;
  min-height: 2.75rem;
}
.material-icons {
  font-size: 1rem;
  vertical-align: middle;
}
@media (min-width: 48rem) {
  .intro {
    grid-template-columns: minmax(0, 1.4fr) minmax(18rem, 0.6fr);
  }
  .action-row {
    grid-template-columns: 3rem minmax(0, 1fr) auto;
    padding-block: 1.6rem;
  }
  .action-row .va-button {
    grid-column: 3;
  }
}
</style>
