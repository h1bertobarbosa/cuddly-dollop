<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'

import EstoqueResult from '@/components/EstoqueResult.vue'
import {
  ApiError,
  getEstoque,
  listEstoques,
  type EstoqueLiquido,
  type PagedResult,
} from '@/services/api'
import { formatDateTime, formatLiters } from '@/utils/forms'
import { useCompactViewport } from '@/utils/useCompactViewport'

const PAGE_SIZE = 20
type Filters = { mestrePreparo?: string; localPreparo?: string; observacoes?: string }

const draftFilters = reactive({ mestrePreparo: '', localPreparo: '', observacoes: '' })
const appliedFilters = ref<Filters>({})
const generalError = ref('')
const pending = ref(false)
const result = ref<PagedResult<EstoqueLiquido> | null>(null)
const isCompact = useCompactViewport()

const detailOpen = ref(false)
const detailPending = ref(false)
const detailError = ref('')
const detail = ref<EstoqueLiquido | null>(null)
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
    const estoque = await getEstoque(id)
    if (request !== detailRequest) return
    detail.value = estoque
  } catch (error) {
    if (request !== detailRequest) return
    detailError.value =
      error instanceof ApiError
        ? error.message
        : 'Não foi possível carregar os detalhes do estoque. Verifique sua conexão e tente novamente.'
  } finally {
    if (request === detailRequest) detailPending.value = false
  }
}

function closeDetails() {
  detailOpen.value = false
}

function normalizedFilters(): Filters {
  const filters: Filters = {}
  for (const key of ['mestrePreparo', 'localPreparo', 'observacoes'] as const) {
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
    result.value = await listEstoques({ ...filters, page, pageSize: PAGE_SIZE })
  } catch (error) {
    generalError.value =
      error instanceof ApiError
        ? error.message
        : 'Não foi possível consultar os estoques. Verifique sua conexão e tente novamente.'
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
  draftFilters.mestrePreparo = ''
  draftFilters.localPreparo = ''
  draftFilters.observacoes = ''
  appliedFilters.value = {}
  await loadPage(1, {})
}

const formatContainer = (value: EstoqueLiquido['tipoRecipiente']) =>
  value === 'pet' ? 'PET' : 'Vidro'

onMounted(() => {
  void loadPage(1, {})
})
</script>

<template>
  <div class="page lookup-page">
    <header class="page-heading">
      <span class="eyebrow">Inventário líquido</span>
      <h1>Consultar estoque</h1>
      <p>Encontre um preparo pelo mestre, pelo local ou por uma anotação do lote.</p>
    </header>

    <form
      class="filter-strip"
      novalidate
      data-mobile-layout="single-column"
      :data-layout="isCompact ? 'single-column' : 'responsive'"
      aria-label="Filtros de estoque"
      @submit.prevent="submit"
    >
      <va-input
        v-model="draftFilters.mestrePreparo"
        label="Mestre do preparo"
        input-aria-label="Mestre do preparo"
        placeholder="Ex.: Maria Silva"
        maxlength="200"
        data-testid="filter-master"
      />
      <va-input
        v-model="draftFilters.localPreparo"
        label="Local do preparo"
        input-aria-label="Local do preparo"
        placeholder="Ex.: Galpão 2"
        maxlength="200"
        data-testid="filter-location"
      />
      <va-input
        v-model="draftFilters.observacoes"
        label="Observações"
        input-aria-label="Observações"
        placeholder="Ex.: lote especial"
        maxlength="1000"
        data-testid="filter-notes"
      />
      <div class="filter-actions">
        <va-button type="submit" :loading="pending" :disabled="pending" data-testid="lookup-stock">
          Buscar estoques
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
        data-testid="stock-lookup-progress"
      >
        <va-progress-circle indeterminate size="small" />
        <span>Consultando estoques…</span>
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
            >{{ result.totalCount }} {{ result.totalCount === 1 ? 'estoque' : 'estoques' }}</strong
          >
        </div>
        <span v-if="result.totalPages">Página {{ result.page }} de {{ result.totalPages }}</span>
      </div>

      <va-card v-if="result?.items.length && !isCompact" class="table-card">
        <va-card-content class="table-scroll">
          <table data-testid="stock-table">
            <thead>
              <tr>
                <th scope="col">Identificador</th>
                <th scope="col">Mestre</th>
                <th scope="col">Local</th>
                <th scope="col">Observações</th>
                <th scope="col">Volume</th>
                <th scope="col">Recipiente</th>
                <th scope="col">Qtd.</th>
                <th scope="col">Criado em</th>
                <th scope="col"><span class="sr-only">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="stock in result.items"
                :key="stock.id"
                :data-stock-id="stock.id"
                class="selectable"
                @click="openDetails(stock.id)"
              >
                <td class="stock-id">{{ stock.id }}</td>
                <td class="emphasis">{{ stock.mestrePreparo }}</td>
                <td>{{ stock.localPreparo }}</td>
                <td>{{ stock.observacoes || 'Sem observações' }}</td>
                <td class="numeric">{{ formatLiters(stock.volumeLitros) }}</td>
                <td>{{ formatContainer(stock.tipoRecipiente) }}</td>
                <td class="numeric">{{ stock.quantidadeRecipientes }}</td>
                <td>{{ formatDateTime(stock.criadoEm) }}</td>
                <td class="row-action">
                  <va-button
                    preset="secondary"
                    size="small"
                    :aria-label="`Ver detalhes do estoque de ${stock.mestrePreparo}`"
                    data-testid="open-stock-detail"
                    @click.stop="openDetails(stock.id)"
                  >
                    Detalhes
                  </va-button>
                </td>
              </tr>
            </tbody>
          </table>
        </va-card-content>
      </va-card>

      <div v-else-if="result?.items.length" class="stock-cards" data-testid="stock-cards">
        <va-card
          v-for="stock in result.items"
          :key="stock.id"
          class="stock-card"
          :data-stock-card="stock.id"
          @click="openDetails(stock.id)"
        >
          <va-card-content>
            <div class="card-lead">
              <div>
                <span>Mestre do preparo</span>
                <strong>{{ stock.mestrePreparo }}</strong>
              </div>
              <span class="volume-badge">{{ formatLiters(stock.volumeLitros) }}</span>
            </div>
            <dl>
              <div>
                <dt>Local</dt>
                <dd>{{ stock.localPreparo }}</dd>
              </div>
              <div>
                <dt>Recipiente</dt>
                <dd>{{ formatContainer(stock.tipoRecipiente) }}</dd>
              </div>
              <div>
                <dt>Quantidade</dt>
                <dd>{{ stock.quantidadeRecipientes }}</dd>
              </div>
              <div>
                <dt>Criado em</dt>
                <dd>{{ formatDateTime(stock.criadoEm) }}</dd>
              </div>
              <div class="wide">
                <dt>Observações</dt>
                <dd>{{ stock.observacoes || 'Sem observações' }}</dd>
              </div>
              <div class="wide">
                <dt>Identificador</dt>
                <dd class="stock-id">{{ stock.id }}</dd>
              </div>
            </dl>
            <va-button
              preset="secondary"
              size="small"
              class="card-detail-action"
              :aria-label="`Ver detalhes do estoque de ${stock.mestrePreparo}`"
              data-testid="open-stock-detail"
              @click.stop="openDetails(stock.id)"
            >
              Ver detalhes
            </va-button>
          </va-card-content>
        </va-card>
      </div>

      <div v-else-if="result && !generalError" class="empty-state" data-testid="empty-stocks">
        <span class="material-icons" aria-hidden="true">inventory_2</span>
        <strong>Nenhum estoque encontrado</strong>
        <p>Revise os filtros ou limpe a busca para ver todo o inventário.</p>
      </div>

      <nav class="pagination" aria-label="Paginação dos estoques">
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
      :title="detail ? detail.mestrePreparo : 'Detalhes do estoque'"
      data-testid="stock-detail-modal"
      @close="closeDetails"
    >
      <div
        v-if="detailPending"
        class="detail-progress"
        role="status"
        data-testid="stock-detail-progress"
      >
        <va-progress-circle indeterminate size="small" />
        <span>Carregando detalhes…</span>
      </div>
      <div
        v-else-if="detailError"
        class="detail-feedback"
        role="alert"
        data-testid="stock-detail-error"
      >
        <va-alert color="danger" class="detail-feedback-alert">{{ detailError }}</va-alert>
        <va-button
          preset="secondary"
          data-testid="retry-stock-detail"
          :aria-label="`Tentar carregar novamente os detalhes do estoque de ${detailId}`"
          @click="openDetails(detailId)"
        >
          Tentar novamente
        </va-button>
      </div>
      <EstoqueResult v-else-if="detail" :estoque="detail" eyebrow="Detalhes do estoque" />
      <template #footer>
        <va-button preset="secondary" data-testid="close-stock-detail" @click="closeDetails"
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
  min-width: 64rem;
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
.stock-id {
  overflow-wrap: anywhere;
  color: var(--ev-muted);
  font-size: 0.8rem;
}
.stock-cards {
  display: grid;
  gap: 1rem;
}
.stock-card {
  border: 1px solid var(--ev-border);
  box-shadow: none;
  cursor: pointer;
}
.stock-card :deep(.va-card__content) {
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
.volume-badge {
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
