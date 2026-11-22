<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/services/api'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const form = reactive({ email: '', password: '' })
if (typeof route.query.email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(route.query.email))
  form.email = route.query.email
const errors = reactive<Record<string, string>>({})
const generalError = ref('')
const submitting = ref(false)

function validate() {
  errors.email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) ? '' : 'Informe um email válido.'
  errors.password = form.password ? '' : 'Informe sua senha.'
  return !errors.email && !errors.password
}

async function submit() {
  if (submitting.value || !validate()) return
  submitting.value = true
  generalError.value = ''
  try {
    await auth.login(form)
    const target =
      typeof route.query.returnTo === 'string' &&
      route.query.returnTo.startsWith('/') &&
      !route.query.returnTo.startsWith('//')
        ? route.query.returnTo
        : '/'
    await router.replace(target)
  } catch (error) {
    if (error instanceof ApiError) {
      errors.email = error.fieldErrors.email?.[0] ?? errors.email ?? ''
      errors.password = error.fieldErrors.password?.[0] ?? errors.password ?? ''
      generalError.value =
        error.status === 429 && error.retryAfter
          ? `${error.message} Tente novamente em ${error.retryAfter} segundos.`
          : error.message
    } else
      generalError.value =
        'Não foi possível acessar o serviço. Verifique sua conexão e tente novamente.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="login-page">
    <section class="story" aria-hidden="true">
      <span class="eyebrow">Controle de origem</span>
      <h1>Da preparação à sessão,<br />cada litro conta.</h1>
      <p>Registros claros para cuidar do estoque vegetal com precisão.</p>
      <div class="leaf-shape" />
    </section>
    <section class="login-panel">
      <div class="wordmark"><span>EV</span><strong>Estoque Vegetal</strong></div>
      <form novalidate data-mobile-layout="single-column" @submit.prevent="submit">
        <p v-if="route.query.passwordChanged === '1'" role="status" data-testid="password-changed">
          Senha alterada. Entre novamente com a nova senha.
        </p>
        <p v-if="route.query.accountCreated === '1'" role="status" data-testid="account-created">
          Conta criada. Entre para continuar.
        </p>
        <header>
          <span class="eyebrow">Acesso do operador</span>
          <h2>Entre para continuar</h2>
        </header>
        <va-alert v-if="generalError" color="danger" data-testid="general-error">{{
          generalError
        }}</va-alert>
        <va-input
          v-model="form.email"
          type="email"
          label="Email"
          input-aria-label="Email"
          autocomplete="email"
          :error="Boolean(errors.email)"
          :error-messages="errors.email ? [errors.email] : []"
          data-testid="email"
        />
        <p v-if="errors.email" class="field-error" role="alert">{{ errors.email }}</p>
        <va-input
          v-model="form.password"
          type="password"
          label="Senha"
          input-aria-label="Senha"
          autocomplete="current-password"
          :error="Boolean(errors.password)"
          :error-messages="errors.password ? [errors.password] : []"
          data-testid="password"
        />
        <p v-if="errors.password" class="field-error" role="alert">{{ errors.password }}</p>
        <va-button
          type="submit"
          :loading="submitting"
          :disabled="submitting"
          data-testid="login-button"
          >Entrar no sistema</va-button
        >
        <RouterLink data-testid="signup-link" to="/cadastro"
          >Não tenho conta — Criar conta</RouterLink
        >
        <div
          v-if="submitting"
          class="operation-progress"
          role="status"
          data-testid="login-progress"
        >
          <va-progress-circle indeterminate size="small" /> <span>Entrando no sistema…</span>
        </div>
      </form>
    </section>
  </main>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: grid;
  background: var(--ev-surface);
}
.story {
  display: none;
}
.login-panel {
  display: grid;
  align-content: start;
  gap: clamp(3rem, 12vh, 7rem);
  padding: 1.5rem clamp(1.25rem, 7vw, 4rem);
}
.wordmark {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  color: var(--ev-leaf-dark);
}
.wordmark span {
  display: grid;
  place-items: center;
  width: 2.2rem;
  aspect-ratio: 1;
  border-radius: 55% 45% 60% 40%;
  background: var(--ev-leaf);
  color: var(--ev-surface);
  font-weight: 800;
}
form {
  width: min(100%, 27rem);
  display: grid;
  gap: 1.25rem;
}
.field-error {
  margin: -0.9rem 0 0;
  color: var(--va-danger);
  font-size: 0.88rem;
}
h2 {
  margin: 0.25rem 0 0.75rem;
  color: var(--ev-ink);
  font-size: clamp(2rem, 6vw, 3.25rem);
  line-height: 0.95;
  letter-spacing: -0.04em;
}
.eyebrow {
  color: var(--ev-leaf);
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.12em;
}
@media (min-width: 48rem) {
  .login-page {
    grid-template-columns: minmax(0, 1.15fr) minmax(25rem, 0.85fr);
  }
  .story {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: center;
    overflow: hidden;
    padding: clamp(3rem, 8vw, 7rem);
    background: var(--ev-leaf-dark);
    color: oklch(93% 0.025 110);
  }
  .story h1 {
    position: relative;
    z-index: 1;
    margin: 0.75rem 0 1.5rem;
    max-width: 12ch;
    font-size: clamp(3.2rem, 6vw, 6.8rem);
    line-height: 0.86;
    letter-spacing: -0.055em;
  }
  .story p {
    position: relative;
    z-index: 1;
    max-width: 32rem;
    font-size: 1.15rem;
  }
  .leaf-shape {
    position: absolute;
    right: -12rem;
    bottom: -18rem;
    width: 38rem;
    aspect-ratio: 1;
    border-radius: 65% 35% 70% 30%;
    background: oklch(39% 0.11 145);
    transform: rotate(28deg);
  }
  .login-panel {
    align-content: center;
    padding-inline: clamp(3rem, 7vw, 7rem);
  }
  .wordmark {
    position: absolute;
    top: 2rem;
  }
}
</style>
