import { ApiError, type ProblemDetails } from './types'

type HttpConfig = {
  baseUrl?: string
  getToken?: () => string | null
  onUnauthorized?: (() => void) | undefined
}
let config: HttpConfig = { baseUrl: import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? '' }

export function configureHttp(next: HttpConfig) {
  config = {
    ...config,
    ...next,
    ...(next.baseUrl !== undefined ? { baseUrl: next.baseUrl.replace(/\/$/, '') } : {}),
  }
}

export async function request<T>(
  path: string,
  init: RequestInit = {},
  authenticated = true,
): Promise<T> {
  const headers: Record<string, string> = init.body ? { 'Content-Type': 'application/json' } : {}
  if (authenticated) {
    const token = config.getToken?.()
    if (token) headers.Authorization = `Bearer ${token}`
  }
  let response: Response
  try {
    response = await fetch(`${config.baseUrl ?? ''}${path}`, {
      ...init,
      headers: { ...headers, ...init.headers },
    })
  } catch {
    throw new ApiError(
      'Não foi possível acessar o serviço. Verifique sua conexão e tente novamente.',
      0,
    )
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    if (response.ok) throw new ApiError('A resposta do servidor não pôde ser processada.', 0)
    throw new ApiError('O serviço está indisponível. Tente novamente.', response.status)
  }
  if (response.ok) return body as T

  const problem = body as ProblemDetails
  const fieldErrors = Object.fromEntries(
    Object.entries(problem.errors ?? {}).map(([key, value]) => [key.toLowerCase(), value]),
  )
  if (response.status === 401 && authenticated) config.onUnauthorized?.()
  throw new ApiError(
    problem.detail ?? problem.title ?? 'Não foi possível concluir a operação.',
    response.status,
    fieldErrors,
    response.headers.get('Retry-After') ?? undefined,
    problem,
  )
}
