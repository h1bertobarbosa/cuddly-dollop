<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ApiError, createAccount } from '@/services/api'

const router = useRouter()
const form = reactive({ organizationName: '', name: '', email: '', password: '', confirm: '' })
const errors = reactive<Record<string, string>>({})
const generalError = ref('')
const submitting = ref(false)

function validate() {
  errors.organizationName =
    form.organizationName.trim() && form.organizationName.trim().length <= 200
      ? ''
      : 'Informe o nome da organização com até 200 caracteres.'
  errors.name =
    form.name.trim() && form.name.trim().length <= 200
      ? ''
      : 'Informe o nome com até 200 caracteres.'
  errors.email =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) && form.email.trim().length <= 320
      ? ''
      : 'Informe um e-mail válido com até 320 caracteres.'
  errors.password =
    form.password.length >= 6 && form.password.length <= 20
      ? ''
      : 'A senha deve ter entre 6 e 20 caracteres.'
  errors.confirm = form.confirm === form.password ? '' : 'As senhas não coincidem.'
  return (
    !errors.organizationName && !errors.name && !errors.email && !errors.password && !errors.confirm
  )
}

async function submit() {
  if (submitting.value || !validate()) return
  submitting.value = true
  generalError.value = ''
  try {
    const email = form.email.trim()
    await createAccount({
      organizationName: form.organizationName.trim(),
      name: form.name.trim(),
      email,
      password: form.password,
    })
    await router.replace({ name: 'login', query: { email, accountCreated: '1' } })
  } catch (error) {
    if (error instanceof ApiError) {
      errors.organizationName =
        error.fieldErrors.organizationname?.[0] ?? errors.organizationName ?? ''
      errors.name = error.fieldErrors.name?.[0] ?? errors.name ?? ''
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
  <main class="signup-page">
    <section class="story" aria-hidden="true">
      <span class="eyebrow">Nova organização</span>
      <h1>Crie sua conta<br />e comece a registrar.</h1>
      <p>Uma organização, um administrador. O resto da equipe vem depois.</p>
      <div class="leaf-shape" />
    </section>
    <section class="signup-panel">
      <div class="wordmark"><span>EV</span><strong>Estoque Vegetal</strong></div>
      <form novalidate data-mobile-layout="single-column" @submit.prevent="submit">
        <header>
          <span class="eyebrow">Cadastro público</span>
          <h2>Criar conta</h2>
        </header>
        <va-alert v-if="generalError" color="danger" data-testid="general-error">{{
          generalError
        }}</va-alert>
        <va-input
          v-model="form.organizationName"
          label="Nome da organização"
          input-aria-label="Nome da organização"
          autocomplete="organization"
          maxlength="200"
          data-testid="organization"
          :error="Boolean(errors.organizationName)"
          :error-messages="errors.organizationName ? [errors.organizationName] : []"
        />
        <p v-if="errors.organizationName" class="field-error" role="alert">
          {{ errors.organizationName }}
        </p>
        <va-input
          v-model="form.name"
          label="Seu nome"
          input-aria-label="Seu nome"
          autocomplete="name"
          maxlength="200"
          data-testid="name"
          :error="Boolean(errors.name)"
          :error-messages="errors.name ? [errors.name] : []"
        />
        <p v-if="errors.name" class="field-error" role="alert">{{ errors.name }}</p>
        <va-input
          v-model="form.email"
          type="email"
          label="Email"
          input-aria-label="Email"
          autocomplete="email"
          maxlength="320"
          data-testid="email"
          :error="Boolean(errors.email)"
          :error-messages="errors.email ? [errors.email] : []"
        />
        <p v-if="errors.email" class="field-error" role="alert">{{ errors.email }}</p>
        <va-input
          v-model="form.password"
          type="password"
          label="Senha"
          input-aria-label="Senha"
          autocomplete="new-password"
          data-testid="password"
          :error="Boolean(errors.password)"
          :error-messages="errors.password ? [errors.password] : []"
        />
        <p v-if="errors.password" class="field-error" role="alert">{{ errors.password }}</p>
        <p class="hint">Use entre 6 e 20 caracteres.</p>
        <va-input
          v-model="form.confirm"
          type="password"
          label="Confirmar senha"
          input-aria-label="Confirmar senha"
          autocomplete="new-password"
          data-testid="confirm"
          :error="Boolean(errors.confirm)"
          :error-messages="errors.confirm ? [errors.confirm] : []"
        />
        <p v-if="errors.confirm" class="field-error" role="alert">{{ errors.confirm }}</p>
        <va-button
          type="submit"
          :loading="submitting"
          :disabled="submitting"
          data-testid="signup-button"
          >Criar conta</va-button
        >
        <div
          v-if="submitting"
          class="operation-progress"
          role="status"
          data-testid="signup-progress"
        >
          <va-progress-circle indeterminate size="small" /> <span>Criando sua conta…</span>
        </div>
        <RouterLink data-testid="login-link" to="/login">Já tenho conta — Entrar</RouterLink>
      </form>
    </section>
  </main>
</template>

<style scoped>
.signup-page {
  min-height: 100vh;
  display: grid;
  background: var(--ev-surface);
}
.story {
  display: none;
}
.signup-panel {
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
.hint {
  margin: -0.9rem 0 0;
  font-size: 0.88rem;
  color: var(--ev-ink);
  opacity: 0.7;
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
a[data-testid='login-link'] {
  color: var(--ev-leaf-dark);
  font-size: 0.95rem;
}
@media (min-width: 48rem) {
  .signup-page {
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
  .signup-panel {
    align-content: center;
    padding-inline: clamp(3rem, 7vw, 7rem);
  }
  .wordmark {
    position: absolute;
    top: 2rem;
  }
}
</style>
