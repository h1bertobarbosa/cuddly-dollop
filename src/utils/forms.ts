import type { CreateEstoqueLiquidoInput, CreateSessaoInput } from '@/services/api'

export type FieldErrors = Record<string, string[]>
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
export const isUuid = (value: string) => uuidPattern.test(value)
const hasThreeDecimals = (value: number) =>
  Number.isFinite(value) && Math.round(value * 1000) === value * 1000
const validPositiveVolume = (value: number) =>
  value > 0 && value <= 100000 && hasThreeDecimals(value)
const add = (errors: FieldErrors, field: string, message: string) => {
  errors[field.toLowerCase()] = [message]
}

export function validateEstoque(input: CreateEstoqueLiquidoInput): FieldErrors {
  const errors: FieldErrors = {}
  if (!['pet', 'vidro'].includes(input.tipoRecipiente))
    add(errors, 'tipoRecipiente', 'Escolha PET ou vidro.')
  if (
    !Number.isInteger(input.quantidadeRecipientes) ||
    input.quantidadeRecipientes < 1 ||
    input.quantidadeRecipientes > 10000
  )
    add(errors, 'quantidadeRecipientes', 'Informe entre 1 e 10.000 recipientes.')
  if (!validPositiveVolume(input.volumeLitros))
    add(errors, 'volumeLitros', 'Informe até 100.000 L, com no máximo 3 casas decimais.')
  if (!input.mestrePreparo.trim() || input.mestrePreparo.trim().length > 200)
    add(errors, 'mestrePreparo', 'Informe o mestre com até 200 caracteres.')
  if (!input.localPreparo.trim() || input.localPreparo.trim().length > 200)
    add(errors, 'localPreparo', 'Informe o local com até 200 caracteres.')
  if ((input.observacoes?.trim().length ?? 0) > 1000)
    add(errors, 'observacoes', 'Use até 1.000 caracteres.')
  return errors
}

export function validateSessao(input: CreateSessaoInput): FieldErrors {
  const errors: FieldErrors = {}
  const required = [
    ['sessao', input.sessao, 100],
    ['tipoSessao', input.tipoSessao, 100],
    ['dirigente', input.dirigente, 200],
    ['mestreAssistente', input.mestreAssistente, 200],
    ['auxiliar', input.auxiliar, 200],
  ] as const
  for (const [field, value, max] of required)
    if (!value.trim() || value.trim().length > max)
      add(errors, field, `Informe o campo com até ${max} caracteres.`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.data)) add(errors, 'data', 'Informe uma data válida.')
  if ((input.explanacao?.trim().length ?? 0) > 1000)
    add(errors, 'explanacao', 'Use até 1.000 caracteres.')
  if ((input.leituraDocumento?.trim().length ?? 0) > 1000)
    add(errors, 'leituraDocumento', 'Use até 1.000 caracteres.')
  if (!Number.isInteger(input.copos) || input.copos < 0 || input.copos > 100000)
    add(errors, 'copos', 'Informe entre 0 e 100.000 copos.')
  if (input.vegetal.length < 1 || input.vegetal.length > 50)
    add(errors, 'vegetal', 'Adicione de 1 a 50 itens vegetais.')
  else {
    const ids = input.vegetal.map((item) => item.estoqueId.toLowerCase())
    if (
      input.vegetal.some((item) => !isUuid(item.estoqueId)) ||
      new Set(ids).size !== ids.length ||
      input.vegetal.some((item) => !validPositiveVolume(item.volumeLitros))
    )
      add(
        errors,
        'vegetal',
        'Use estoques válidos, sem repetição, e volumes com até 3 casas decimais.',
      )
    const sum =
      Math.round(input.vegetal.reduce((total, item) => total + item.volumeLitros, 0) * 1000) / 1000
    if (!validPositiveVolume(input.quantidadeUsadaLitros) || input.quantidadeUsadaLitros !== sum)
      add(errors, 'quantidadeUsadaLitros', 'O total deve ser igual à soma dos itens.')
  }
  if (
    input.saldoLitros < 0 ||
    input.saldoLitros > 100000 ||
    !hasThreeDecimals(input.saldoLitros) ||
    input.saldoLitros > input.quantidadeUsadaLitros
  )
    add(
      errors,
      'saldoLitros',
      'O saldo deve ficar entre zero e o total usado, com até 3 casas decimais.',
    )
  return errors
}

export const formatLiters = (value: number) =>
  `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 }).format(value)} L`
export function formatDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split('-')
  return `${day}/${month}/${year}`
}
export const formatDateTime = (value: string, timeZone?: string) =>
  new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone }).format(
    new Date(value),
  )
