<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'

import SessaoResult from '@/components/SessaoResult.vue'
import {
  ApiError,
  createSessao,
  type CreateSessaoInput,
  type Sessao,
  type SessaoVegetalItem,
} from '@/services/api'
import { formatLiters, validateSessao, type FieldErrors } from '@/utils/forms'
import { estoqueLabel, loadAllEstoques } from '@/utils/estoques'
import { useCompactViewport } from '@/utils/useCompactViewport'

const form = reactive({
  sessao: '',
  data: '',
  tipoSessao: '',
  dirigente: '',
  mestreAssistente: '',
  auxiliar: '',
  explanacao: '',
  leituraDocumento: '',
  copos: 0,
  saldoLitros: 0,
})
const vegetal = ref<SessaoVegetalItem[]>([{ estoqueId: '', volumeLitros: 0 }])
const errors = ref<FieldErrors>({})
const generalError = ref('')
const rejectedStock = ref('')
const submitting = ref(false)
const result = ref<Sessao | null>(null)
const isCompact = useCompactViewport()
const stockOptions = ref<{ text: string; value: string }[]>([])
const loadingStocks = ref(false)
const stockLoadError = ref('')

const usedTotal = computed(
  () =>
    Math.round(
      vegetal.value.reduce((sum, item) => sum + (Number(item.volumeLitros) || 0), 0) * 1000,
    ) / 1000,
)
const firstError = (field: string) => errors.value[field.toLowerCase()]?.[0] ?? ''
const stockPlaceholder = computed(() => {
  if (loadingStocks.value) return 'Carregando estoques…'
  if (stockOptions.value.length === 0) return 'Nenhum estoque disponível'
  return 'Selecione um estoque'
})

async function loadStocks() {
  if (loadingStocks.value) return
  loadingStocks.value = true
  stockLoadError.value = ''
  stockOptions.value = []
  try {
    const stocks = await loadAllEstoques()
    stockOptions.value = stocks
      .filter((stock) => stock.volumeLitros > 0)
      .map((stock) => ({ text: estoqueLabel(stock), value: stock.id }))
  } catch {
    stockLoadError.value = 'Não foi possível carregar os estoques.'
  } finally {
    loadingStocks.value = false
  }
}

function addItem() {
  if (vegetal.value.length < 50) vegetal.value.push({ estoqueId: '', volumeLitros: 0 })
}

function removeItem(index: number) {
  if (vegetal.value.length > 1) vegetal.value.splice(index, 1)
}

function requestBody(): CreateSessaoInput {
  return {
    sessao: form.sessao,
    data: form.data,
    tipoSessao: form.tipoSessao,
    dirigente: form.dirigente,
    mestreAssistente: form.mestreAssistente,
    auxiliar: form.auxiliar,
    explanacao: form.explanacao.trim() || null,
    leituraDocumento: form.leituraDocumento.trim() || null,
    copos: Number(form.copos),
    vegetal: vegetal.value.map((item) => ({
      estoqueId: item.estoqueId.trim(),
      volumeLitros: Number(item.volumeLitros),
    })),
    quantidadeUsadaLitros: usedTotal.value,
    saldoLitros: Number(form.saldoLitros),
  }
}

async function submit() {
  if (submitting.value) return
  const body = requestBody()
  errors.value = validateSessao(body)
  generalError.value = ''
  rejectedStock.value = ''
  if (Object.keys(errors.value).length) return

  submitting.value = true
  try {
    result.value = await createSessao(body)
  } catch (error) {
    if (error instanceof ApiError) {
      errors.value = { ...errors.value, ...error.fieldErrors }
      generalError.value = error.message
      const estoqueId = error.details?.estoqueId
      rejectedStock.value = typeof estoqueId === 'string' ? estoqueId : ''
    } else {
      generalError.value =
        'Não foi possível cadastrar a sessão. Verifique sua conexão e tente novamente.'
    }
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  void loadStocks()
})
</script>

<template>
  <div class="page operation-page">
    <header class="page-heading">
      <span class="eyebrow">Consumo vegetal</span>
      <h1>Nova sessão</h1>
      <p>
        Registre a equipe, os estoques usados e o saldo. O total é calculado pelas linhas de
        vegetal.
      </p>
    </header>

    <form
      novalidate
      data-mobile-layout="single-column"
      :data-layout="isCompact ? 'single-column' : 'responsive'"
      @submit.prevent="submit"
    >
      <va-alert v-if="generalError" color="danger" data-testid="session-error">
        {{ generalError }}<span v-if="rejectedStock"> Estoque rejeitado: {{ rejectedStock }}.</span>
      </va-alert>

      <fieldset class="form-section">
        <legend>Identificação</legend>
        <div class="field-grid">
          <label class="field"
            ><va-input
              v-model="form.sessao"
              label="Nome da sessão"
              input-aria-label="Nome da sessão"
              maxlength="100"
              data-testid="session-name"
            /><span v-if="firstError('sessao')" class="field-error" role="alert">{{
              firstError('sessao')
            }}</span></label
          >
          <label class="field"
            ><va-input
              v-model="form.data"
              type="date"
              label="Data"
              input-aria-label="Data da sessão"
              data-testid="session-date"
            /><span v-if="firstError('data')" class="field-error" role="alert">{{
              firstError('data')
            }}</span></label
          >
          <label class="field"
            ><va-input
              v-model="form.tipoSessao"
              label="Tipo de sessão"
              input-aria-label="Tipo de sessão"
              maxlength="100"
              data-testid="session-type"
            /><span v-if="firstError('tipoSessao')" class="field-error" role="alert">{{
              firstError('tipoSessao')
            }}</span></label
          >
          <label class="field"
            ><va-input
              v-model.number="form.copos"
              type="number"
              min="0"
              max="100000"
              label="Copos"
              input-aria-label="Quantidade de copos"
              data-testid="cups"
            /><span v-if="firstError('copos')" class="field-error" role="alert">{{
              firstError('copos')
            }}</span></label
          >
        </div>
      </fieldset>

      <fieldset class="form-section">
        <legend>Equipe</legend>
        <div class="field-grid team-grid">
          <label class="field"
            ><va-input
              v-model="form.dirigente"
              label="Dirigente"
              input-aria-label="Dirigente"
              maxlength="200"
              data-testid="leader"
            /><span v-if="firstError('dirigente')" class="field-error" role="alert">{{
              firstError('dirigente')
            }}</span></label
          >
          <label class="field"
            ><va-input
              v-model="form.mestreAssistente"
              label="Mestre assistente"
              input-aria-label="Mestre assistente"
              maxlength="200"
              data-testid="assistant"
            /><span v-if="firstError('mestreAssistente')" class="field-error" role="alert">{{
              firstError('mestreAssistente')
            }}</span></label
          >
          <label class="field"
            ><va-input
              v-model="form.auxiliar"
              label="Auxiliar"
              input-aria-label="Auxiliar"
              maxlength="200"
              data-testid="helper"
            /><span v-if="firstError('auxiliar')" class="field-error" role="alert">{{
              firstError('auxiliar')
            }}</span></label
          >
        </div>
      </fieldset>

      <fieldset class="form-section">
        <div class="section-heading">
          <legend>Vegetal utilizado</legend>
          <va-button
            type="button"
            preset="secondary"
            :disabled="vegetal.length >= 50"
            data-testid="add-item"
            @click="addItem"
            >Adicionar estoque</va-button
          >
        </div>
        <div class="vegetal-list">
          <div
            v-for="(item, index) in vegetal"
            :key="index"
            class="vegetal-row"
            data-testid="vegetal-row"
          >
            <span class="item-number">{{ String(index + 1).padStart(2, '0') }}</span>
            <va-select
              v-model="item.estoqueId"
              label="Estoque vegetal"
              input-aria-label="Estoque vegetal"
              :options="stockOptions"
              text-by="text"
              value-by="value"
              searchable
              :loading="loadingStocks"
              :disabled="loadingStocks || Boolean(stockLoadError) || stockOptions.length === 0"
              :placeholder="stockPlaceholder"
              :data-testid="`item-id-${index}`"
            />
            <va-input
              v-model.number="item.volumeLitros"
              type="number"
              min="0.001"
              max="100000"
              step="0.001"
              label="Volume (litros)"
              input-aria-label="Volume vegetal em litros"
              :data-testid="`item-volume-${index}`"
            />
            <va-button
              type="button"
              preset="plain"
              :disabled="vegetal.length === 1"
              aria-label="Remover item vegetal"
              data-testid="remove-item"
              @click="removeItem(index)"
              ><span class="material-icons" aria-hidden="true">delete</span></va-button
            >
          </div>
        </div>
        <div v-if="loadingStocks" class="stock-status" role="status" data-testid="stock-loading">
          <va-progress-circle indeterminate size="small" />
          <span>Carregando estoques…</span>
        </div>
        <div
          v-if="stockLoadError"
          class="stock-load-error"
          role="alert"
          data-testid="stock-load-error"
        >
          <span>{{ stockLoadError }}</span>
          <va-button type="button" preset="secondary" data-testid="retry-stocks" @click="loadStocks"
            >Tentar novamente</va-button
          >
        </div>
        <p v-if="firstError('vegetal')" class="field-error" role="alert">
          {{ firstError('vegetal') }}
        </p>
        <div class="balance-row">
          <div class="used-total" data-testid="used-total">
            <span>Total usado</span><strong>{{ formatLiters(usedTotal) }}</strong
            ><small>Calculado pelos itens</small>
          </div>
          <label class="field"
            ><va-input
              v-model.number="form.saldoLitros"
              type="number"
              min="0"
              max="100000"
              step="0.001"
              label="Saldo (litros)"
              input-aria-label="Saldo em litros"
              data-testid="balance"
            /><span v-if="firstError('saldoLitros')" class="field-error" role="alert">{{
              firstError('saldoLitros')
            }}</span></label
          >
        </div>
      </fieldset>

      <fieldset class="form-section">
        <legend>Registros opcionais</legend>
        <div class="field-grid">
          <label class="field"
            ><va-textarea
              v-model="form.explanacao"
              label="Explanação"
              input-aria-label="Explanação"
              :max-length="1000"
              autosize
              data-testid="explanation"
            /><span v-if="firstError('explanacao')" class="field-error" role="alert">{{
              firstError('explanacao')
            }}</span></label
          >
          <label class="field"
            ><va-textarea
              v-model="form.leituraDocumento"
              label="Leitura de documento"
              input-aria-label="Leitura de documento"
              :max-length="1000"
              autosize
              data-testid="reading"
            /><span v-if="firstError('leituraDocumento')" class="field-error" role="alert">{{
              firstError('leituraDocumento')
            }}</span></label
          >
        </div>
      </fieldset>

      <va-button
        type="submit"
        :loading="submitting"
        :disabled="submitting"
        data-testid="create-session"
        >Cadastrar sessão</va-button
      >
      <div
        v-if="submitting"
        class="operation-progress"
        role="status"
        data-testid="session-create-progress"
      >
        <va-progress-circle indeterminate size="small" /> <span>Cadastrando sessão…</span>
      </div>
    </form>

    <section v-if="result" class="result-area" aria-live="polite">
      <SessaoResult :sessao="result" />
    </section>
  </div>
</template>

<style scoped>
.operation-page {
  padding-top: clamp(2rem, 7vw, 5rem);
}
.page-heading {
  max-width: 48rem;
  margin-bottom: clamp(2rem, 6vw, 4rem);
}
.eyebrow {
  color: var(--ev-leaf);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
h1 {
  margin: 0.4rem 0 0.75rem;
  font-size: clamp(2.75rem, 8vw, 5.5rem);
  line-height: 0.9;
  letter-spacing: -0.055em;
}
.page-heading p {
  max-width: 43rem;
  margin: 0;
  color: var(--ev-muted);
  font-size: 1.05rem;
}
form {
  display: grid;
  gap: 2rem;
}
.form-section {
  min-width: 0;
  display: grid;
  gap: 1.25rem;
  margin: 0;
  padding: 1.5rem 0 0;
  border: 0;
  border-top: 1px solid var(--ev-border);
}
legend {
  padding: 0 0.75rem 0 0;
  color: var(--ev-ink);
  font-size: 1.2rem;
  font-weight: 700;
}
.field-grid {
  display: grid;
  gap: 1rem;
}
.field {
  min-width: 0;
  display: grid;
  gap: 0.3rem;
}
.field-error {
  margin: 0;
  color: var(--va-danger);
  font-size: 0.88rem;
}
.section-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.vegetal-list {
  display: grid;
}
.vegetal-row {
  display: grid;
  grid-template-columns: 2rem minmax(0, 1fr) auto;
  gap: 0.75rem;
  align-items: center;
  padding: 1rem 0;
  border-top: 1px solid var(--ev-border);
}
.vegetal-row > :nth-child(3) {
  grid-column: 2;
}
.vegetal-row > :last-child {
  grid-column: 3;
  grid-row: 1 / span 2;
}
.item-number {
  color: var(--ev-clay);
  font-weight: 800;
}
.stock-status,
.stock-load-error {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  color: var(--ev-muted);
}
.stock-load-error {
  justify-content: space-between;
  color: var(--va-danger);
}
.balance-row {
  display: grid;
  gap: 1rem;
  padding: 1.25rem;
  background: oklch(94% 0.035 120);
}
.used-total {
  display: grid;
}
.used-total span,
.used-total small {
  color: var(--ev-muted);
}
.used-total strong {
  font-size: clamp(1.6rem, 6vw, 2.5rem);
  line-height: 1;
}
.result-area {
  max-width: 58rem;
  margin-top: clamp(3rem, 8vw, 6rem);
}
@media (min-width: 44rem) {
  .field-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .team-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .vegetal-row {
    grid-template-columns: 2rem minmax(0, 1fr) minmax(10rem, 0.35fr) auto;
  }
  .vegetal-row > :nth-child(3),
  .vegetal-row > :last-child {
    grid-column: auto;
    grid-row: auto;
  }
  .balance-row {
    grid-template-columns: minmax(0, 1fr) minmax(12rem, 0.4fr);
    align-items: end;
  }
}
</style>
