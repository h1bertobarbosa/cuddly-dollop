<script setup lang="ts">
import { reactive, ref } from 'vue'

import EstoqueResult from '@/components/EstoqueResult.vue'
import {
  ApiError,
  createEstoque,
  type CreateEstoqueLiquidoInput,
  type EstoqueLiquido,
} from '@/services/api'
import { validateEstoque, type FieldErrors } from '@/utils/forms'
import { useCompactViewport } from '@/utils/useCompactViewport'

const form = reactive<Omit<CreateEstoqueLiquidoInput, 'observacoes'> & { observacoes: string }>({
  tipoRecipiente: 'pet',
  quantidadeRecipientes: 1,
  volumeLitros: 0,
  mestrePreparo: '',
  localPreparo: '',
  observacoes: '',
})
const errors = ref<FieldErrors>({})
const generalError = ref('')
const submitting = ref(false)
const result = ref<EstoqueLiquido | null>(null)
const isCompact = useCompactViewport()

const firstError = (field: string) => errors.value[field.toLowerCase()]?.[0] ?? ''

async function submit() {
  if (submitting.value) return
  errors.value = validateEstoque(form)
  generalError.value = ''
  if (Object.keys(errors.value).length) return

  submitting.value = true
  try {
    result.value = await createEstoque({
      ...form,
      observacoes: form.observacoes?.trim() || null,
    })
  } catch (error) {
    if (error instanceof ApiError) {
      errors.value = { ...errors.value, ...error.fieldErrors }
      generalError.value = error.message
    } else {
      generalError.value =
        'Não foi possível cadastrar o estoque. Verifique sua conexão e tente novamente.'
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="page operation-page">
    <header class="page-heading">
      <span class="eyebrow">Entrada vegetal</span>
      <h1>Novo estoque</h1>
      <p>Registre o preparo como ele foi acondicionado. O volume corresponde ao total do lote.</p>
    </header>

    <div class="operation-layout">
      <form
        novalidate
        data-mobile-layout="single-column"
        :data-layout="isCompact ? 'single-column' : 'responsive'"
        @submit.prevent="submit"
      >
        <va-alert v-if="generalError" color="danger" data-testid="general-error">{{
          generalError
        }}</va-alert>

        <fieldset>
          <legend>Recipientes e volume</legend>
          <va-select
            v-model="form.tipoRecipiente"
            label="Tipo de recipiente"
            input-aria-label="Tipo de recipiente"
            :options="[
              { text: 'PET', value: 'pet' },
              { text: 'Vidro', value: 'vidro' },
            ]"
            text-by="text"
            value-by="value"
            data-testid="container-type"
          />
          <va-input
            v-model.number="form.quantidadeRecipientes"
            type="number"
            min="1"
            max="10000"
            label="Quantidade de recipientes"
            input-aria-label="Quantidade de recipientes"
            data-testid="quantity"
          />
          <p v-if="firstError('quantidadeRecipientes')" class="field-error" role="alert">
            {{ firstError('quantidadeRecipientes') }}
          </p>
          <va-input
            v-model.number="form.volumeLitros"
            type="number"
            min="0.001"
            max="100000"
            step="0.001"
            label="Volume total (litros)"
            input-aria-label="Volume total em litros"
            data-testid="volume"
          />
          <p v-if="firstError('volumeLitros')" class="field-error" role="alert">
            {{ firstError('volumeLitros') }}
          </p>
        </fieldset>

        <fieldset>
          <legend>Origem do preparo</legend>
          <va-input
            v-model="form.mestrePreparo"
            label="Mestre do preparo"
            input-aria-label="Mestre do preparo"
            maxlength="200"
            data-testid="master"
          />
          <p v-if="firstError('mestrePreparo')" class="field-error" role="alert">
            {{ firstError('mestrePreparo') }}
          </p>
          <va-input
            v-model="form.localPreparo"
            label="Local do preparo"
            input-aria-label="Local do preparo"
            maxlength="200"
            data-testid="location"
          />
          <p v-if="firstError('localPreparo')" class="field-error" role="alert">
            {{ firstError('localPreparo') }}
          </p>
          <va-textarea
            v-model="form.observacoes"
            label="Observações (opcional)"
            input-aria-label="Observações opcionais"
            :max-length="1000"
            autosize
            data-testid="notes"
          />
          <p v-if="firstError('observacoes')" class="field-error" role="alert">
            {{ firstError('observacoes') }}
          </p>
        </fieldset>

        <va-button
          type="submit"
          :loading="submitting"
          :disabled="submitting"
          data-testid="create-stock"
          >Cadastrar estoque</va-button
        >
        <div
          v-if="submitting"
          class="operation-progress"
          role="status"
          data-testid="stock-create-progress"
        >
          <va-progress-circle indeterminate size="small" /> <span>Cadastrando estoque…</span>
        </div>
      </form>

      <aside class="result-column" aria-live="polite">
        <EstoqueResult v-if="result" :estoque="result" />
        <div v-else class="result-placeholder">
          <span class="material-icons" aria-hidden="true">water_drop</span>
          <p>O resumo do estoque cadastrado aparecerá aqui.</p>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.operation-page {
  padding-top: clamp(2rem, 7vw, 5rem);
}
.page-heading {
  max-width: 43rem;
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
  max-width: 39rem;
  margin: 0;
  color: var(--ev-muted);
  font-size: 1.05rem;
}
.operation-layout {
  display: grid;
  gap: 2rem;
  align-items: start;
}
form {
  display: grid;
  gap: 1.5rem;
  min-width: 0;
}
fieldset {
  min-width: 0;
  display: grid;
  gap: 1rem;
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
.field-error {
  margin: -0.75rem 0 0;
  color: var(--va-danger);
  font-size: 0.88rem;
}
.result-column {
  min-width: 0;
}
.result-placeholder {
  min-height: 15rem;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 0.75rem;
  padding: 2rem;
  border: 1px dashed var(--ev-border);
  color: var(--ev-muted);
  text-align: center;
}
.result-placeholder .material-icons {
  color: var(--ev-leaf);
  font-size: 2rem;
}
.result-placeholder p {
  max-width: 24ch;
  margin: 0;
}
@media (min-width: 64rem) {
  .operation-layout {
    grid-template-columns: minmax(0, 0.9fr) minmax(22rem, 1.1fr);
    gap: clamp(3rem, 6vw, 6rem);
  }
  .result-column {
    position: sticky;
    top: 2rem;
  }
}
</style>
