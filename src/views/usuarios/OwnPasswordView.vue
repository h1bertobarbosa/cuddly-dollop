<script setup lang="ts">
import { onUnmounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ApiError, changeOwnPassword } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
const auth = useAuthStore()
const router = useRouter()
const form = reactive({ current: '', password: '', confirm: '' })
const error = ref('')
const saving = ref(false)
function clear() {
  form.current = ''
  form.password = ''
  form.confirm = ''
}
onUnmounted(clear)
async function submit() {
  if (saving.value) return
  const errors: string[] = []
  if (!form.current) errors.push('Informe sua senha atual.')
  if (!form.password.trim() || form.password.length < 6 || form.password.length > 20)
    errors.push('A senha deve ter entre 6 e 20 caracteres.')
  if (form.password !== form.confirm) errors.push('As senhas não coincidem.')
  error.value = errors.join(' ')
  if (errors.length) return
  saving.value = true
  try {
    await changeOwnPassword(form.current, form.password)
    clear()
    auth.logout()
    await router.replace({ name: 'login', query: { passwordChanged: '1' } })
  } catch (cause) {
    error.value =
      cause instanceof ApiError
        ? [cause.message, ...Object.values(cause.fieldErrors).flat()].join(' ')
        : 'Não foi possível alterar a senha. Verifique sua conexão e tente novamente.'
    clear()
  } finally {
    saving.value = false
  }
}
</script>
<template>
  <div class="page password-page">
    <header>
      <span class="eyebrow">Minha conta</span>
      <h1>Minha senha</h1>
      <p>Altere sua senha de acesso. Você precisará entrar novamente após salvar.</p>
    </header>
    <form novalidate @submit.prevent="submit">
      <p v-if="error" role="alert" class="error">{{ error }}</p>
      <va-input
        v-model="form.current"
        label="Senha atual"
        input-aria-label="Senha atual"
        type="password"
        autocomplete="current-password"
        maxlength="128"
        :disabled="saving"
        data-testid="current-password"
      />
      <va-input
        v-model="form.password"
        label="Nova senha"
        input-aria-label="Nova senha"
        type="password"
        autocomplete="new-password"
        maxlength="128"
        :disabled="saving"
        data-testid="new-password"
      />
      <va-input
        v-model="form.confirm"
        label="Confirmar nova senha"
        input-aria-label="Confirmar nova senha"
        type="password"
        autocomplete="new-password"
        maxlength="128"
        :disabled="saving"
        data-testid="confirm-password"
      />
      <p>Use entre 6 e 20 caracteres.</p>
      <va-button type="submit" :loading="saving" :disabled="saving" data-testid="save-password"
        >Alterar senha</va-button
      >
      <p v-if="saving" role="status">Alterando senha…</p>
    </form>
  </div>
</template>
<style scoped>
.password-page {
  padding-top: clamp(2rem, 5vw, 4rem);
}
header {
  margin-bottom: 2rem;
  max-width: 38rem;
}
.eyebrow {
  color: var(--ev-leaf);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
h1 {
  font-size: clamp(2.75rem, 8vw, 5rem);
  margin: 0.4rem 0 0.75rem;
  line-height: 1;
  letter-spacing: -0.055em;
}
p {
  color: var(--ev-muted);
}
form {
  display: grid;
  gap: 1rem;
  max-width: 32rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--ev-border);
}
.error {
  color: var(--va-danger);
}
</style>
