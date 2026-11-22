export interface LoginInput {
  email: string
  password: string
}
export interface TokenResult {
  accessToken: string
  tokenType: string
  expiresIn: number
}
export interface CurrentUser {
  name?: string | null
  id: string
  email: string
  isAdmin?: boolean
}
export interface CreateEstoqueLiquidoInput {
  tipoRecipiente: 'pet' | 'vidro'
  quantidadeRecipientes: number
  volumeLitros: number
  mestrePreparo: string
  localPreparo: string
  observacoes: string | null
}
export interface EstoqueLiquido extends CreateEstoqueLiquidoInput {
  id: string
  criadoEm: string
}
export interface EstoqueSearchQuery {
  mestrePreparo?: string
  localPreparo?: string
  observacoes?: string
  page: number
  pageSize: number
}
export interface PagedResult<T> {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
}
export interface SessaoVegetalItem {
  estoqueId: string
  volumeLitros: number
}
export interface CreateSessaoInput {
  sessao: string
  data: string
  tipoSessao: string
  dirigente: string
  mestreAssistente: string
  auxiliar: string
  explanacao: string | null
  leituraDocumento: string | null
  copos: number
  vegetal: SessaoVegetalItem[]
  quantidadeUsadaLitros: number
  saldoLitros: number
}
export interface Sessao {
  id: string
  sessao: string
  data: string
  tipoSessao: string
  dirigente: string
  mestreAssistente: string
  auxiliar: string
  explanacao: string | null
  leituraDocumento: string | null
  quantidadeFiltradaLitros: number
  saldoLitros: number
  quantidadeConsumidaLitros: number
  copos: number
  vegetal: SessaoVegetalItem[]
  estoqueSaldoId: string | null
  criadoEm: string
}
export interface SessaoResumo {
  id: string
  sessao: string
  data: string
  tipoSessao: string
  dirigente: string
  mestreAssistente: string
  quantidadeFiltradaLitros: number
  quantidadeConsumidaLitros: number
  saldoLitros: number
  copos: number
  criadoEm: string
}
export interface SessaoSearchQuery {
  sessao?: string
  tipoSessao?: string
  dirigente?: string
  mestreAssistente?: string
  data?: string
  dataInicial?: string
  dataFinal?: string
  page: number
  pageSize: number
}
export interface ProblemDetails {
  title?: string
  detail?: string
  status?: number
  errors?: Record<string, string[]>
  [key: string]: unknown
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly fieldErrors: Record<string, string[]> = {},
    public readonly retryAfter?: string,
    public readonly details?: ProblemDetails,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export interface ManagedUser {
  name?: string | null
  id: string
  email: string
  isAdmin: boolean
  isActive: boolean
  createdAt: string
  version: number
}
export interface UserSearchQuery {
  email?: string
  isActive?: boolean
  page: number
  pageSize: number
}
export interface CreateUserInput {
  name: string
  email: string
  password: string
  isAdmin: boolean
}
export interface UpdateUserInput {
  name?: string | null
  email: string
  isAdmin: boolean
  isActive: boolean
}
export interface CreateAccountInput {
  organizationName: string
  name: string
  email: string
  password: string
}
export interface AccountCreated {
  tenantId: string
  userId: string
}
export interface EstoqueResumo {
  totalLitros: number
  preparacoesLitros: number
  saldoLitros: number
  totalRegistros: number
  preparacoesRegistros: number
  saldoRegistros: number
}
