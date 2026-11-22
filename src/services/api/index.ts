import { request } from './http'
import { ApiError } from './types'
import type {
  AccountCreated,
  CreateAccountInput,
  ManagedUser,
  UserSearchQuery,
  CreateUserInput,
  UpdateUserInput,
  CreateEstoqueLiquidoInput,
  CreateSessaoInput,
  CurrentUser,
  EstoqueLiquido,
  EstoqueResumo,
  EstoqueSearchQuery,
  LoginInput,
  PagedResult,
  Sessao,
  SessaoResumo,
  SessaoSearchQuery,
  TokenResult,
} from './types'

export * from './http'
export * from './types'

export const login = (input: LoginInput) =>
  request<TokenResult>('/api/v1/auth/login', { method: 'POST', body: JSON.stringify(input) }, false)
export const createAccount = (input: CreateAccountInput) =>
  request<AccountCreated>('/api/v1/contas', { method: 'POST', body: JSON.stringify(input) }, false)
export const getCurrentUser = () => request<CurrentUser>('/api/v1/auth/me', { method: 'GET' })
export const createEstoque = (input: CreateEstoqueLiquidoInput) =>
  request<EstoqueLiquido>('/api/v1/estoques-liquidos/', {
    method: 'POST',
    body: JSON.stringify(input),
  })
export const getEstoque = (id: string) =>
  request<EstoqueLiquido>(`/api/v1/estoques-liquidos/${encodeURIComponent(id)}`, { method: 'GET' })
export const getEstoqueResumo = async (): Promise<EstoqueResumo> => {
  const body = await request<unknown>('/api/v1/estoques-liquidos/resumo', { method: 'GET' })
  const resumo = body as Partial<EstoqueResumo>
  const numericFields: (keyof EstoqueResumo)[] = [
    'totalLitros',
    'preparacoesLitros',
    'saldoLitros',
    'totalRegistros',
    'preparacoesRegistros',
    'saldoRegistros',
  ]
  if (numericFields.some((field) => typeof resumo[field] !== 'number')) {
    throw new ApiError('A resposta do servidor não pôde ser processada.', 0)
  }
  return resumo as EstoqueResumo
}
export const listEstoques = (query: EstoqueSearchQuery) => {
  const params = new URLSearchParams({ page: String(query.page), pageSize: String(query.pageSize) })
  for (const key of ['mestrePreparo', 'localPreparo', 'observacoes'] as const) {
    const value = query[key]?.trim()
    if (value) params.set(key, value)
  }
  return request<PagedResult<EstoqueLiquido>>(`/api/v1/estoques-liquidos?${params}`, {
    method: 'GET',
  })
}
export const createSessao = (input: CreateSessaoInput) =>
  request<Sessao>('/api/v1/sessoes/', { method: 'POST', body: JSON.stringify(input) })
export const getSessao = (id: string) =>
  request<Sessao>(`/api/v1/sessoes/${encodeURIComponent(id)}`, { method: 'GET' })
export const listSessoes = (query: SessaoSearchQuery) => {
  const params = new URLSearchParams({ page: String(query.page), pageSize: String(query.pageSize) })
  for (const key of [
    'sessao',
    'tipoSessao',
    'dirigente',
    'mestreAssistente',
    'data',
    'dataInicial',
    'dataFinal',
  ] as const) {
    const value = query[key]?.trim()
    if (value) params.set(key, value)
  }
  return request<PagedResult<SessaoResumo>>(`/api/v1/sessoes?${params}`, { method: 'GET' })
}

export const listUsers = (query: UserSearchQuery) => {
  const params = new URLSearchParams({ page: String(query.page), pageSize: String(query.pageSize) })
  if (query.email?.trim()) params.set('email', query.email.trim())
  if (query.isActive !== undefined) params.set('isActive', String(query.isActive))
  return request<PagedResult<ManagedUser>>(`/api/v1/usuarios?${params}`, { method: 'GET' })
}
export const createUser = (input: CreateUserInput) =>
  request<ManagedUser>('/api/v1/usuarios', { method: 'POST', body: JSON.stringify(input) })
export const updateUser = (id: string, version: number, input: UpdateUserInput) =>
  request<ManagedUser>(`/api/v1/usuarios/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'If-Match': `"${version}"` },
    body: JSON.stringify(input),
  })
export const resetUserPassword = (id: string, version: number, password: string) =>
  request<ManagedUser>(`/api/v1/usuarios/${encodeURIComponent(id)}/senha`, {
    method: 'PUT',
    headers: { 'If-Match': `"${version}"` },
    body: JSON.stringify({ password }),
  })
export const changeOwnPassword = (currentPassword: string, password: string) =>
  request<{ message: string }>('/api/v1/auth/senha', {
    method: 'PUT',
    body: JSON.stringify({ currentPassword, password }),
  })
