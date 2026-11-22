<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'

import SessaoResult from '@/components/SessaoResult.vue'
import {
  ApiError,
  getSessao,
  listSessoes,
  type PagedResult,
  type Sessao,
  type SessaoResumo,
} from '@/services/api'
import { formatDate, formatDateTime, formatLiters } from '@/utils/forms'
import { useCompactViewport } from '@/utils/useCompactViewport'

const PAGE_SIZE = 20
type FilterKey =
  'data' | 'dataInicial' | 'dataFinal' | 'sessao' | 'tipoSessao' | 'dirigente' | 'mestreAssistente'
type Filters = Partial<Record<FilterKey, string>>
const FILTER_KEYS: FilterKey[] = [
  'data',
  'dataInicial',
  'dataFinal',
  'sessao',
  'tipoSessao',
  'dirigente',
  'mestreAssistente',
]

const draftFilters = reactive<Record<FilterKey, string>>({
  data: '',
  dataInicial: '',
  dataFinal: '',
  sessao: '',
  tipoSessao: '',
  dirigente: '',
  mestreAssistente: '',
})
const appliedFilters = ref<Filters>({})
const generalError = ref('')
const pending = ref(false)
const result = ref<PagedResult<SessaoResumo> | null>(null)
const isCompact = useCompactViewport()

const detailOpen = ref(false)
const detailPending = ref(false)
const detailError = ref('')
const detail = ref<Sessao | null>(null)
const detailId = ref('')
let detailRequest = 0

async function openDetails(id: string) {
  const request = ++detailRequest
  detailId.value = id
  detailOpen.value = true
  detailPending.value = true
  detailError.value = ''
  detail.value = null
  try {
    const sessao = await getSessao(id)
    if (request !== detailRequest) return
    detail.value = sessao
  } catch (error) {
    if (request !== detailRequest) return
    detailError.value =
      error instanceof ApiError
        ? error.message
        : 'Não foi possível carregar os detalhes da sessão. Verifique sua conexão e tente novamente.'
  } finally {
    if (request === detailRequest) detailPending.value = false
  }
}

function closeDetails() {
  detailOpen.value = false
}

function normalizedFilters(): Filters {
  const filters: Filters = {}
  for (const key of FILTER_KEYS) {
    const value = draftFilters[key].trim()
    if (value) filters[key] = value
  }
  return filters
}

async function loadPage(page: number, filters = appliedFilters.value) {
  if (pending.value) return
  pending.value = true
  generalError.value = ''
  result.value = null
  try {
    result.value = await listSessoes({ ...filters, page, pageSize: PAGE_SIZE })
  } catch (error) {
    generalError.value =
      error instanceof ApiError
        ? error.message
        : 'Não foi possível consultar as sessões. Verifique sua conexão e tente novamente.'
  } finally {
    pending.value = false
  }
}

async function submit() {
  if (pending.value) return
  const filters = normalizedFilters()
  appliedFilters.value = filters
  await loadPage(1, filters)
}

async function clearFilters() {
  if (pending.value) return
  for (const key of FILTER_KEYS) draftFilters[key] = ''
  appliedFilters.value = {}
  await loadPage(1, {})
}

onMounted(() => {
  void loadPage(1, {})
})
</script>

<template>
  <div class="page lookup-page">
    <header class="page-heading">
      <span class="eyebrow">Registro de consumo</span>
      <h1>Consultar sessão</h1>
      <p>Encontre uma sessão pela data, pela equipe ou pelo nome do registro.</p>
    </header>

    <form
      class="filter-strip"
      novalidate
      data-mobile-layout="single-column"
      :data-layout="isCompact ? 'single-column' : 'responsive'"
      aria-label="Filtros de sessão"
      @submit.prevent="submit"
    >
      <va-input
        v-model="draftFilters.data"
        type="date"
        label="Data"
        input-aria-label="Data da sessão"
        data-testid="filter-date"
      />
      <va-input
        v-model="draftFilters.dataInicial"
        type="date"
        label="Data inicial"
        input-aria-label="Data inicial do período"
        data-testid="filter-start-date"
      />
      <va-input
        v-model="draftFilters.dataFinal"
        type="date"
        label="Data final"
        input-aria-label="Data final do período"
        data-testid="filter-end-date"
      />
      <va-input
        v-model="draftFilters.sessao"
        label="Nome da sessão"
        input-aria-label="Nome da sessão"
        placeholder="Ex.: Sessão Aurora"
        maxlength="100"
        data-testid="filter-session"
      />
      <va-input
        v-model="draftFilters.tipoSessao"
        label="Tipo de sessão"
        input-aria-label="Tipo de sessão"
        placeholder="Ex.: Concentração"
        maxlength="100"
        data-testid="filter-type"
      />
      <va-input
        v-model="draftFilters.dirigente"
        label="Mestre dirigente"
        input-aria-label="Mestre dirigente"
        placeholder="Ex.: João Pereira"
        maxlength="200"
        data-testid="filter-leader"
      />
      <va-input
        v-model="draftFilters.mestreAssistente"
        label="Mestre assistente"
        input-aria-label="Mestre assistente"
        placeholder="Ex.: Maria Silva"
        maxlength="200"
        data-testid="filter-assistant"
      />
      <div class="filter-actions">
        <va-button
          type="submit"
          :loading="pending"
          :disabled="pending"
          data-testid="lookup-session"
        >
          Buscar sessões
        </va-button>
        <va-button
          preset="secondary"
          type="button"
          :disabled="pending"
          data-testid="clear-filters"
          @click="clearFilters"
        >
          Limpar filtros
        </va-button>
      </div>
      <div
        v-if="pending"
        class="operation-progress"
        role="status"
        data-testid="session-lookup-progress"
      >
        <va-progress-circle indeterminate size="small" />
        <span>Consultando sessões…</span>
      </div>
    </form>

    <va-alert
      v-if="generalError"
      class="feedback"
      color="danger"
      role="alert"
      data-testid="lookup-error"
    >
      {{ generalError }}
    </va-alert>

    <section class="results" aria-live="polite" :aria-busy="pending">
      <div v-if="result" class="results-heading">
        <div>
          <span class="results-kicker">Resultado da consulta</span>
          <strong
            >{{ result.totalCount }} {{ result.totalCount === 1 ? 'sessão' : 'sessões' }}</strong
          >
        </div>
        <span v-if="result.totalPages">Página {{ result.page }} de {{ result.totalPages }}</span>
      </div>

      <va-card v-if="result?.items.length && !isCompact" class="table-card">
        <va-card-content class="table-scroll">
          <table data-testid="session-table">
            <thead>
              <tr>
                <th scope="col">Identificador</th>
                <th scope="col">Data</th>
                <th scope="col">Sessão</th>
                <th scope="col">Tipo</th>
                <th scope="col">Dirigente</th>
                <th scope="col">Mestre assistente</th>
                <th scope="col">Filtrada</th>
                <th scope="col">Consumida</th>
                <th scope="col">Saldo</th>
                <th scope="col">Copos</th>
                <th scope="col">Criado em</th>
                <th scope="col"><span class="sr-only">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="sessao in result.items"
                :key="sessao.id"
                :data-session-id="sessao.id"
                class="selectable"
                @click="openDetails(sessao.id)"
              >
                <td class="session-id">{{ sessao.id }}</td>
                <td class="numeric">{{ formatDate(sessao.data) }}</td>
                <td class="emphasis">{{ sessao.sessao }}</td>
                <td>{{ sessao.tipoSessao }}</td>
                <td>{{ sessao.dirigente }}</td>
                <td>{{ sessao.mestreAssistente }}</td>
                <td class="numeric">{{ formatLiters(sessao.quantidadeFiltradaLitros) }}</td>
                <td class="numeric">{{ formatLiters(sessao.quantidadeConsumidaLitros) }}</td>
                <td class="numeric">{{ formatLiters(sessao.saldoLitros) }}</td>
                <td class="numeric">{{ sessao.copos }}</td>
                <td>{{ formatDateTime(sessao.criadoEm) }}</td>
                <td class="row-action">
                  <va-button
                    preset="secondary"
                    size="small"
                    :aria-label="`Ver detalhes da sessão ${sessao.sessao}`"
                    data-testid="open-session-detail"
                    @click.stop="openDetails(sessao.id)"
                  >
                    Detalhes
                  </va-button>
                </td>
              </tr>
            </tbody>
          </table>
        </va-card-content>
      </va-card>

      <div v-else-if="result?.items.length" class="session-cards" data-testid="session-cards">
        <va-card
          v-for="sessao in result.items"
          :key="sessao.id"
          class="session-card"
          :data-session-card="sessao.id"
          @click="openDetails(sessao.id)"
        >
          <va-card-content>
            <div class="card-lead">
              <div>
                <span>Sessão</span>
                <strong>{{ sessao.sessao }}</strong>
              </div>
              <span class="date-badge">{{ formatDate(sessao.data) }}</span>
            </div>
            <dl>
              <div>
                <dt>Tipo</dt>
                <dd>{{ sessao.tipoSessao }}</dd>
              </div>
              <div>
                <dt>Dirigente</dt>
                <dd>{{ sessao.dirigente }}</dd>
              </div>
              <div>
                <dt>Mestre assistente</dt>
                <dd>{{ sessao.mestreAssistente }}</dd>
              </div>
              <div>
                <dt>Filtrada</dt>
                <dd>{{ formatLiters(sessao.quantidadeFiltradaLitros) }}</dd>
              </div>
              <div>
                <dt>Consumida</dt>
                <dd>{{ formatLiters(sessao.quantidadeConsumidaLitros) }}</dd>
              </div>
              <div>
                <dt>Saldo</dt>
                <dd>{{ formatLiters(sessao.saldoLitros) }}</dd>
              </div>
              <div>
                <dt>Copos</dt>
                <dd>{{ sessao.copos }}</dd>
              </div>
              <div>
                <dt>Criado em</dt>
                <dd>{{ formatDateTime(sessao.criadoEm) }}</dd>
              </div>
              <div class="wide">
                <dt>Identificador</dt>
                <dd class="session-id">{{ sessao.id }}</dd>
              </div>
            </dl>
            <va-button
              preset="secondary"
              size="small"
              class="card-detail-action"
              :aria-label="`Ver detalhes da sessão ${sessao.sessao}`"
              data-testid="open-session-detail"
              @click.stop="openDetails(sessao.id)"
            >
              Ver detalhes
            </va-button>
          </va-card-content>
        </va-card>
      </div>

      <div v-else-if="result && !generalError" class="empty-state" data-testid="empty-sessions">
        <span class="material-icons" aria-hidden="true">manage_search</span>
        <strong>Nenhuma sessão encontrada</strong>
        <p>Revise os filtros ou limpe a busca para ver todos os registros.</p>
      </div>

      <nav class="pagination" aria-label="Paginação das sessões">
        <va-button
          preset="secondary"
          :disabled="pending || !result || result.page <= 1"
          data-testid="previous-page"
          @click="result && loadPage(result.page - 1)"
        >
          Anterior
        </va-button>
        <span v-if="result?.totalPages" aria-live="polite"
          >{{ result.page }} / {{ result.totalPages }}</span
        >
        <span v-else aria-hidden="true">—</span>
        <va-button
          preset="secondary"
          :disabled="
            pending || !result || result.totalPages === 0 || result.page >= result.totalPages
          "
          data-testid="next-page"
          @click="result && loadPage(result.page + 1)"
        >
          Próxima
        </va-button>
      </nav>
    </section>

    <va-modal
      v-model="detailOpen"
      size="large"
      hide-default-actions
      close-button
      :title="detail ? detail.sessao : 'Detalhes da sessão'"
      data-testid="session-detail-modal"
      @close="closeDetails"
    >
      <div
        v-if="detailPending"
        class="detail-progress"
        role="status"
        data-testid="session-detail-progress"
      >
        <va-progress-circle indeterminate size="small" />
        <span>Carregando detalhes…</span>
      </div>
      <div
        v-else-if="detailError"
        class="detail-feedback"
        role="alert"
        data-testid="session-detail-error"
      >
        <va-alert color="danger" class="detail-feedback-alert">{{ detailError }}</va-alert>
        <va-button
          preset="secondary"
          data-testid="retry-session-detail"
          :aria-label="`Tentar carregar novamente os detalhes da sessão ${detailId}`"
          @click="openDetails(detailId)"
        >
          Tentar novamente
        </va-button>
      </div>
      <SessaoResult v-else-if="detail" :sessao="detail" eyebrow="Detalhes da sessão" />
      <template #footer>
        <va-button preset="secondary" data-testid="close-session-detail" @click="closeDetails"
          >Fechar</va-button
        >
      </template>
    </va-modal>
  </div>
</template>

<style scoped>
.lookup-page {
  padding-top: clamp(2rem, 7vw, 5rem);
}
.page-heading {
  max-width: 52rem;
  margin-bottom: clamp(2rem, 5vw, 3.5rem);
}
.eyebrow,
.results-kicker {
  color: var(--ev-leaf);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  border: 0;
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
  overflow: hidden;
  white-space: nowrap;
}
h1 {
  margin: 0.4rem 0 0.75rem;
  font-size: clamp(2.75rem, 8vw, 5.5rem);
  line-height: 0.9;
  letter-spacing: -0.055em;
}
.page-heading p {
  max-width: 42rem;
  margin: 0;
  color: var(--ev-muted);
  font-size: 1.05rem;
}
.filter-strip {
  display: grid;
  gap: 1rem;
  padding-block: 1.5rem;
  border-block: 1px solid var(--ev-border);
}
.filter-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.filter-actions .va-button,
.pagination .va-button {
  min-height: 2.75rem;
}
.operation-progress {
  grid-column: 1 / -1;
}
.feedback {
  margin-top: 1.5rem;
}
.results {
  margin-top: clamp(2.5rem, 6vw, 4.5rem);
}
.results-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
  color: var(--ev-muted);
}
.results-heading div {
  display: grid;
  gap: 0.25rem;
}
.results-heading strong {
  color: var(--ev-ink);
  font-size: 1.5rem;
  line-height: 1.1;
}
.table-card {
  overflow: hidden;
  border: 1px solid var(--ev-border);
  box-shadow: none;
}
.table-scroll {
  overflow-x: auto;
  padding: 0;
}
table {
  width: 100%;
  min-width: 72rem;
  border-collapse: collapse;
  font-size: 0.9rem;
  font-variant-numeric: tabular-nums;
}
th,
td {
  padding: 0.9rem 0.75rem;
  border-bottom: 1px solid var(--ev-border);
  text-align: left;
  vertical-align: top;
}
th {
  color: var(--ev-leaf-dark);
  background: oklch(95% 0.025 115);
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
tbody tr:last-child td {
  border-bottom: 0;
}
tbody tr:hover {
  background: oklch(97% 0.02 115);
}
tbody tr.selectable {
  cursor: pointer;
}
.row-action {
  text-align: right;
  vertical-align: middle;
  white-space: nowrap;
}
.emphasis {
  font-weight: 700;
}
.numeric {
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.session-id {
  overflow-wrap: anywhere;
  color: var(--ev-muted);
  font-size: 0.8rem;
}
.session-cards {
  display: grid;
  gap: 1rem;
}
.session-card {
  border: 1px solid var(--ev-border);
  box-shadow: none;
  cursor: pointer;
}
.session-card:focus-visible {
  outline: 2px solid var(--ev-leaf-dark);
  outline-offset: 2px;
}
.session-card :deep(.va-card__content) {
  display: grid;
  gap: 1.25rem;
  padding: 1.25rem;
}
.card-detail-action {
  justify-self: start;
}
.card-lead {
  display: flex;
  align-items: start;
  justify-content: space-between;
  gap: 1rem;
}
.card-lead > div {
  display: grid;
  gap: 0.2rem;
}
.card-lead span,
dt {
  color: var(--ev-muted);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.card-lead strong {
  font-size: 1.4rem;
}
.date-badge {
  flex: 0 0 auto;
  padding: 0.45rem 0.65rem;
  color: var(--ev-leaf-dark) !important;
  background: oklch(91% 0.055 120);
  border-radius: 0.25rem;
  font-variant-numeric: tabular-nums;
}
dl {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
  margin: 0;
}
dl div {
  display: grid;
  gap: 0.2rem;
}
dt,
dd {
  margin: 0;
}
dd {
  line-height: 1.35;
}
.wide {
  grid-column: 1 / -1;
}
.empty-state {
  min-height: 16rem;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 0.6rem;
  padding: 2rem;
  border: 1px dashed var(--ev-border);
  color: var(--ev-muted);
  text-align: center;
}
.empty-state .material-icons {
  color: var(--ev-leaf);
  font-size: 2rem;
}
.empty-state strong {
  color: var(--ev-ink);
  font-size: 1.2rem;
}
.empty-state p {
  max-width: 28rem;
  margin: 0;
}
.detail-progress {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  color: var(--ev-muted);
}
.detail-feedback {
  display: grid;
  gap: 1rem;
  justify-items: start;
}
.detail-feedback-alert {
  margin: 0;
}
.pagination {
  display: grid;
  grid-template-columns: minmax(7rem, auto) 3rem minmax(7rem, auto);
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  margin-top: 1.5rem;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
@media (min-width: 48rem) {
  .filter-strip {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    align-items: end;
  }
  .filter-actions {
    grid-column: 1 / -1;
  }
}
@media (pointer: coarse) {
  .filter-actions .va-button,
  .pagination .va-button {
    min-height: 3rem;
  }
}
</style>
