<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import {
  ApiError,
  createUser,
  listUsers,
  resetUserPassword,
  updateUser,
  type ManagedUser,
  type PagedResult,
  type UserSearchQuery,
} from '@/services/api'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const filters = reactive({ email: '', state: '' })
const query = ref<UserSearchQuery>({ email: '', page: 1, pageSize: 20 })
const result = ref<PagedResult<ManagedUser> | null>(null)
const loading = ref(false)
const loadError = ref('')
const saving = ref(false)
const error = ref('')
const success = ref('')
const stale = ref(false)
const mode = ref<'create' | 'edit' | 'reset' | null>(null)
const selected = ref<ManagedUser | null>(null)
const confirmation = ref<ManagedUser | null>(null)
const confirmReset = ref(false)
const form = reactive({ name: '', email: '', password: '', confirm: '', isAdmin: false })
const editorHeading = ref<HTMLElement>()
let requestId = 0
onUnmounted(() => {
  requestId++
  clearSecrets()
})
onMounted(() => {
  void load()
})

function clearSecrets() {
  form.password = ''
  form.confirm = ''
  confirmReset.value = false
}
function message(cause: unknown, fallback: string) {
  if (!(cause instanceof ApiError)) return fallback
  return [cause.message, ...Object.values(cause.fieldErrors).flat()].join(' ')
}
async function load() {
  const id = ++requestId
  loading.value = true
  loadError.value = ''
  try {
    const response = await listUsers({ ...query.value })
    if (id === requestId) result.value = response
  } catch (cause) {
    if (id === requestId) loadError.value = message(cause, 'Não foi possível carregar os usuários.')
  } finally {
    if (id === requestId) loading.value = false
  }
}
function search() {
  query.value = {
    email: filters.email.trim(),
    isActive: filters.state === '' ? undefined : filters.state === 'true',
    page: 1,
    pageSize: 20,
  }
  void load()
}
function changePage(offset: number) {
  query.value.page += offset
  void load()
}
function closeEditor() {
  if (saving.value) return
  mode.value = null
  selected.value = null
  clearSecrets()
}
async function openEditor(kind: 'create' | 'edit' | 'reset', user: ManagedUser | null = null) {
  if (saving.value) return
  clearSecrets()
  mode.value = kind
  selected.value = user
  confirmation.value = null
  error.value = ''
  success.value = ''
  stale.value = false
  Object.assign(form, {
    name: user?.name ?? '',
    email: user?.email ?? '',
    isAdmin: user?.isAdmin ?? false,
  })
  await nextTick()
  editorHeading.value?.focus()
}
function validate() {
  const errors: string[] = []
  if (mode.value !== 'reset' && (!form.name.trim() || form.name.trim().length > 200))
    errors.push('Informe o nome com até 200 caracteres.')
  if (
    mode.value !== 'reset' &&
    (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) || form.email.trim().length > 320)
  )
    errors.push('Informe um e-mail válido com até 320 caracteres.')
  if (mode.value !== 'edit') {
    if (!form.password.trim() || form.password.length < 6 || form.password.length > 20)
      errors.push('A senha deve ter entre 6 e 20 caracteres.')
    if (form.password !== form.confirm) errors.push('As senhas não coincidem.')
  }
  error.value = errors.join(' ')
  return errors.length === 0
}
function failed(cause: unknown) {
  error.value = message(cause, 'Não foi possível salvar. Verifique sua conexão e tente novamente.')
  stale.value = cause instanceof ApiError && cause.status === 412
  clearSecrets()
}
async function save(confirmed = false) {
  if (saving.value || !validate()) return
  if (mode.value === 'reset' && !confirmed) {
    confirmReset.value = true
    return
  }
  const kind = mode.value
  const user = selected.value
  saving.value = true
  success.value = ''
  error.value = ''
  try {
    if (kind === 'create')
      await createUser({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        isAdmin: form.isAdmin,
      })
    else if (kind === 'edit' && user) {
      const saved = await updateUser(user.id, user.version, {
        name: form.name.trim(),
        email: form.email.trim(),
        isAdmin: form.isAdmin,
        isActive: user.isActive,
      })
      if (user.id === auth.user?.id)
        auth.user = { ...auth.user, name: saved.name, email: saved.email, isAdmin: saved.isAdmin }
    } else if (kind === 'reset' && user)
      await resetUserPassword(user.id, user.version, form.password)
    success.value =
      kind === 'create'
        ? 'Usuário cadastrado.'
        : kind === 'edit'
          ? 'Usuário atualizado.'
          : 'Senha redefinida.'
    mode.value = null
    selected.value = null
    clearSecrets()
    if (kind === 'create') query.value.page = 1
    await load()
  } catch (cause) {
    failed(cause)
  } finally {
    saving.value = false
  }
}
function askStatus(user: ManagedUser) {
  if (saving.value || user.id === auth.user?.id) return
  closeEditor()
  confirmation.value = user
  error.value = ''
  success.value = ''
  stale.value = false
}
async function confirmStatus() {
  const user = confirmation.value
  if (!user || saving.value) return
  saving.value = true
  error.value = ''
  try {
    await updateUser(user.id, user.version, {
      name: user.name ?? null,
      email: user.email,
      isAdmin: user.isAdmin,
      isActive: !user.isActive,
    })
    success.value = user.isActive ? 'Usuário desativado.' : 'Usuário ativado.'
    confirmation.value = null
    await load()
  } catch (cause) {
    failed(cause)
  } finally {
    saving.value = false
  }
}
function refresh() {
  closeEditor()
  confirmation.value = null
  stale.value = false
  error.value = ''
  void load()
}
</script>

<template>
  <div class="page users-page">
    <header class="page-heading">
      <span class="eyebrow">Administração</span>
      <h1>Usuários</h1>
      <p>Gerencie o acesso das pessoas da sua organização.</p>
      <va-button data-testid="new-user" :disabled="saving" @click="openEditor('create')"
        >Cadastrar usuário</va-button
      >
    </header>
    <p v-if="success" role="status" class="success" data-testid="users-success">{{ success }}</p>
    <div v-if="error" role="alert" class="feedback error">
      {{ error }}
      <va-button v-if="stale" preset="secondary" data-testid="refresh-users" @click="refresh"
        >Atualizar listagem</va-button
      >
    </div>

    <section v-if="mode" class="editor" aria-labelledby="editor-title">
      <h2 id="editor-title" ref="editorHeading" tabindex="-1">
        {{
          mode === 'create'
            ? 'Cadastrar usuário'
            : mode === 'edit'
              ? 'Editar usuário'
              : 'Redefinir senha'
        }}
      </h2>
      <p v-if="mode === 'reset'">
        Defina uma nova senha para {{ selected?.email }}. Os acessos anteriores serão encerrados.
      </p>
      <form novalidate data-testid="user-form" @submit.prevent="save(false)">
        <va-input
          v-if="mode !== 'reset'"
          v-model="form.name"
          label="Nome"
          input-aria-label="Nome do usuário"
          autocomplete="name"
          maxlength="200"
          data-testid="user-name"
          :disabled="saving"
        />
        <va-input
          v-if="mode !== 'reset'"
          v-model="form.email"
          label="E-mail"
          input-aria-label="E-mail do usuário"
          type="email"
          autocomplete="off"
          maxlength="320"
          data-testid="user-email"
          :disabled="saving"
        />
        <label v-if="mode !== 'reset'" class="checkbox"
          ><input
            v-model="form.isAdmin"
            type="checkbox"
            data-testid="user-admin"
            :disabled="saving || selected?.id === auth.user?.id"
          />
          Administrador</label
        >
        <template v-if="mode !== 'edit'">
          <va-input
            v-model="form.password"
            label="Nova senha"
            input-aria-label="Nova senha"
            type="password"
            autocomplete="new-password"
            maxlength="128"
            data-testid="user-password"
            :disabled="saving || confirmReset"
          />
          <va-input
            v-model="form.confirm"
            label="Confirmar nova senha"
            input-aria-label="Confirmar nova senha"
            type="password"
            autocomplete="new-password"
            maxlength="128"
            data-testid="user-confirm"
            :disabled="saving || confirmReset"
          />
          <p class="hint">Use entre 6 e 20 caracteres.</p>
        </template>
        <div
          v-if="confirmReset"
          class="confirmation"
          role="region"
          aria-label="Confirmar redefinição de senha"
        >
          <p>Confirmar a redefinição de senha de {{ selected?.email }}?</p>
          <va-button
            type="button"
            data-testid="confirm-reset"
            :disabled="saving"
            @click="save(true)"
            >Confirmar redefinição</va-button
          >
          <va-button
            type="button"
            preset="secondary"
            :disabled="saving"
            @click="confirmReset = false"
            >Voltar</va-button
          >
        </div>
        <div class="actions">
          <va-button
            v-if="!confirmReset"
            type="submit"
            data-testid="save-user"
            :loading="saving"
            :disabled="saving"
            >{{ mode === 'reset' ? 'Redefinir senha' : 'Salvar usuário' }}</va-button
          >
          <va-button type="button" preset="secondary" :disabled="saving" @click="closeEditor"
            >Cancelar</va-button
          >
        </div>
      </form>
    </section>
    <section
      v-if="confirmation"
      class="confirmation"
      data-testid="status-confirmation"
      aria-label="Confirmar alteração de acesso"
    >
      <h2>{{ confirmation.isActive ? 'Desativar' : 'Ativar' }} {{ confirmation.email }}?</h2>
      <p>
        {{
          confirmation.isActive
            ? 'O usuário perderá o acesso imediatamente. O histórico será preservado.'
            : 'O usuário poderá entrar novamente com sua senha.'
        }}
      </p>
      <div class="actions">
        <va-button
          data-testid="confirm-status"
          :disabled="saving"
          :loading="saving"
          @click="confirmStatus"
          >Confirmar</va-button
        ><va-button
          preset="secondary"
          data-testid="cancel-status"
          :disabled="saving"
          @click="confirmation = null"
          >Cancelar</va-button
        >
      </div>
    </section>

    <form class="filters" data-testid="filters" @submit.prevent="search">
      <va-input
        v-model="filters.email"
        label="Buscar por e-mail"
        input-aria-label="Buscar por e-mail"
        maxlength="320"
        data-testid="filter-email"
      />
      <label class="state-filter"
        >Estado<select v-model="filters.state" data-testid="filter-state">
          <option value="">Todos</option>
          <option value="true">Ativos</option>
          <option value="false">Inativos</option>
        </select></label
      >
      <va-button type="submit" :disabled="loading || saving">Buscar</va-button>
    </form>
    <p v-if="loading" role="status" data-testid="users-loading">Carregando usuários…</p>
    <div v-else-if="loadError" role="alert" class="error">
      {{ loadError }}
      <va-button preset="secondary" data-testid="retry-users" @click="load"
        >Tentar novamente</va-button
      >
    </div>
    <p v-else-if="!result?.items.length">Nenhum usuário encontrado.</p>
    <template v-else>
      <div class="table-container">
        <table>
          <caption class="sr-only">
            Usuários da organização
          </caption>
          <thead>
            <tr>
              <th scope="col">Nome</th>
              <th scope="col">E-mail</th>
              <th scope="col">Perfil</th>
              <th scope="col">Estado</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in result.items" :key="user.id">
              <th scope="row">
                {{ user.name || 'Nome não informado' }}
                <span v-if="user.id === auth.user?.id" class="hint">(você)</span>
              </th>
              <td>{{ user.email }}</td>
              <td>{{ user.isAdmin ? 'Administrador' : 'Usuário' }}</td>
              <td>
                <span :class="['badge', { inactive: !user.isActive }]">{{
                  user.isActive ? 'Ativo' : 'Inativo'
                }}</span>
              </td>
              <td class="row-actions">
                <va-button
                  preset="secondary"
                  size="small"
                  data-testid="edit-user"
                  :aria-label="`Editar ${user.email}`"
                  :disabled="saving"
                  @click="openEditor('edit', user)"
                  >Editar</va-button
                >
                <va-button
                  v-if="user.id !== auth.user?.id"
                  preset="secondary"
                  size="small"
                  data-testid="reset-user"
                  :aria-label="`Redefinir senha de ${user.email}`"
                  :disabled="saving"
                  @click="openEditor('reset', user)"
                  >Redefinir senha</va-button
                >
                <va-button
                  preset="secondary"
                  size="small"
                  data-testid="toggle-user"
                  :aria-label="`${user.isActive ? 'Desativar' : 'Ativar'} ${user.email}`"
                  :disabled="saving || user.id === auth.user?.id"
                  @click="askStatus(user)"
                  >{{ user.isActive ? 'Desativar' : 'Ativar' }}</va-button
                >
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <nav class="pagination" aria-label="Paginação dos usuários">
        <va-button
          preset="secondary"
          :disabled="query.page <= 1 || loading || saving"
          @click="changePage(-1)"
          >Anterior</va-button
        ><span
          >Página {{ query.page }} de {{ result.totalPages }} ·
          {{ result.totalCount }} usuários</span
        ><va-button
          preset="secondary"
          data-testid="next-page"
          :disabled="query.page >= result.totalPages || loading || saving"
          @click="changePage(1)"
          >Próxima</va-button
        >
      </nav>
    </template>
  </div>
</template>

<style scoped>
.users-page {
  padding-top: clamp(2rem, 5vw, 4rem);
}
.page-heading {
  margin-bottom: 2rem;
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
  font-size: clamp(2.75rem, 8vw, 5rem);
  line-height: 1;
  letter-spacing: -0.055em;
}
h2 {
  font-size: 1.35rem;
  margin-top: 0;
  overflow-wrap: anywhere;
}
.page-heading p,
.hint {
  color: var(--ev-muted);
}
.editor,
.confirmation {
  padding: 1.5rem;
  margin-bottom: 1.5rem;
  border: 1px solid var(--ev-border);
  background: var(--ev-surface);
  border-radius: 0.5rem;
}
.editor form {
  display: grid;
  gap: 1rem;
  max-width: 36rem;
}
.checkbox {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
}
.checkbox input {
  width: 1.2rem;
  height: 1.2rem;
  accent-color: var(--ev-leaf-dark);
}
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  align-items: end;
  margin: 2rem 0;
}
.filters > .va-input {
  flex: 1 1 16rem;
}
.state-filter {
  display: grid;
  gap: 0.3rem;
  font-weight: 700;
}
select {
  min-height: 2.5rem;
  padding: 0.4rem 0.75rem;
  background: var(--ev-surface);
  color: var(--ev-ink);
  border: 1px solid var(--ev-border);
  border-radius: 0.3rem;
  font: inherit;
}
.actions,
.pagination {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.pagination {
  justify-content: space-between;
  margin-top: 1.5rem;
}
.table-container {
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
}
th,
td {
  padding: 1rem 0.75rem;
  border-bottom: 1px solid var(--ev-border);
  overflow-wrap: anywhere;
}
thead {
  color: var(--ev-muted);
  font-size: 0.85rem;
}
.row-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.badge {
  display: inline-block;
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
  background: var(--ev-leaf-dark);
  color: white;
}
.badge.inactive {
  background: var(--ev-muted);
}
.error {
  color: var(--va-danger);
  margin-bottom: 1rem;
}
.success {
  color: var(--ev-leaf-dark);
  padding: 1rem;
  border: 1px solid var(--ev-border);
}
@media (max-width: 47.99rem) {
  th,
  td {
    padding: 0.7rem 0.35rem;
  }
  .row-actions {
    min-width: 7rem;
  }
  .editor,
  .confirmation {
    padding: 1rem;
  }
}
</style>
