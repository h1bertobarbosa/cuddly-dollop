import { describe, expect, it } from 'vitest'
import {
  formatDate,
  formatDateTime,
  formatLiters,
  isUuid,
  validateEstoque,
  validateSessao,
} from '@/utils/forms'
import type { CreateEstoqueLiquidoInput, CreateSessaoInput } from '@/services/api'

const estoque: CreateEstoqueLiquidoInput = {
  tipoRecipiente: 'pet',
  quantidadeRecipientes: 1,
  volumeLitros: 1.125,
  mestrePreparo: 'Ana',
  localPreparo: 'Casa',
  observacoes: null,
}
const sessao: CreateSessaoInput = {
  sessao: 'Sessão',
  data: '2026-10-11',
  tipoSessao: 'Cerimônia',
  dirigente: 'Ana',
  mestreAssistente: 'Bia',
  auxiliar: 'Caio',
  explanacao: null,
  leituraDocumento: null,
  copos: 0,
  vegetal: [{ estoqueId: '11111111-1111-4111-8111-111111111111', volumeLitros: 1.125 }],
  quantidadeUsadaLitros: 1.125,
  saldoLitros: 0,
}

describe('form utilities', () => {
  it('accepts a valid UUID and rejects invalid text', () => {
    expect(isUuid('11111111-1111-4111-8111-111111111111')).toBe(true)
    expect(isUuid('abc')).toBe(false)
  })
  it('accepts valid stock values', () => expect(validateEstoque(estoque)).toEqual({}))
  it('requires a known container', () =>
    expect(validateEstoque({ ...estoque, tipoRecipiente: 'lata' as 'pet' })).toHaveProperty(
      'tiporecipiente',
    ))
  it('bounds stock container quantity', () => {
    expect(validateEstoque({ ...estoque, quantidadeRecipientes: 0 })).toHaveProperty(
      'quantidaderecipientes',
    )
    expect(validateEstoque({ ...estoque, quantidadeRecipientes: 10001 })).toHaveProperty(
      'quantidaderecipientes',
    )
  })
  it('bounds stock volume and limits it to three decimals', () => {
    expect(validateEstoque({ ...estoque, volumeLitros: 0 })).toHaveProperty('volumelitros')
    expect(validateEstoque({ ...estoque, volumeLitros: 1.0001 })).toHaveProperty('volumelitros')
  })
  it('requires stock master and location within 200 characters', () => {
    expect(validateEstoque({ ...estoque, mestrePreparo: ' ' })).toHaveProperty('mestrepreparo')
    expect(validateEstoque({ ...estoque, localPreparo: 'x'.repeat(201) })).toHaveProperty(
      'localpreparo',
    )
  })
  it('limits stock notes to 1000 characters', () =>
    expect(validateEstoque({ ...estoque, observacoes: 'x'.repeat(1001) })).toHaveProperty(
      'observacoes',
    ))
  it('accepts a valid session', () => expect(validateSessao(sessao)).toEqual({}))
  it('requires and bounds session identity fields', () => {
    expect(validateSessao({ ...sessao, sessao: '' })).toHaveProperty('sessao')
    expect(validateSessao({ ...sessao, tipoSessao: 'x'.repeat(101) })).toHaveProperty('tiposessao')
  })
  it('requires date and participant fields', () => {
    expect(validateSessao({ ...sessao, data: '', dirigente: '' })).toMatchObject({
      data: expect.any(Array),
      dirigente: expect.any(Array),
    })
  })
  it('bounds optional texts and cups', () => {
    expect(
      validateSessao({ ...sessao, explanacao: 'x'.repeat(1001), copos: 100001 }),
    ).toMatchObject({ explanacao: expect.any(Array), copos: expect.any(Array) })
  })
  it('requires between one and fifty vegetable items', () => {
    expect(validateSessao({ ...sessao, vegetal: [] })).toHaveProperty('vegetal')
    expect(
      validateSessao({
        ...sessao,
        vegetal: Array.from({ length: 51 }, (_, i) => ({
          estoqueId: `11111111-1111-4111-8111-${String(i).padStart(12, '0')}`,
          volumeLitros: 1,
        })),
      }),
    ).toHaveProperty('vegetal')
  })
  it('rejects invalid, duplicate stock ids', () =>
    expect(
      validateSessao({
        ...sessao,
        vegetal: [
          { estoqueId: 'abc', volumeLitros: 1 },
          { estoqueId: 'abc', volumeLitros: 1 },
        ],
        quantidadeUsadaLitros: 2,
      }),
    ).toHaveProperty('vegetal'))
  it('rejects item volume outside precision bounds', () =>
    expect(
      validateSessao({
        ...sessao,
        vegetal: [{ ...sessao.vegetal[0]!, volumeLitros: 1.0001 }],
        quantidadeUsadaLitros: 1.0001,
      }),
    ).toHaveProperty('vegetal'))
  it('requires used total to equal the exact item sum', () =>
    expect(validateSessao({ ...sessao, quantidadeUsadaLitros: 1 })).toHaveProperty(
      'quantidadeusadalitros',
    ))
  it('requires balance not to exceed used total', () =>
    expect(validateSessao({ ...sessao, saldoLitros: 2 })).toHaveProperty('saldolitros'))
  it('accepts balance equal to the used total', () =>
    expect(validateSessao({ ...sessao, saldoLitros: 1.125 })).not.toHaveProperty('saldolitros'))
  it('formats liters in pt-BR with up to three decimals', () =>
    expect(formatLiters(1234.5)).toBe('1.234,5 L'))
  it('formats DateOnly without timezone conversion', () =>
    expect(formatDate('2026-10-11')).toBe('11/10/2026'))
  it('formats timestamps in pt-BR', () =>
    expect(formatDateTime('2026-10-11T15:30:00Z', 'UTC')).toContain('11/10/2026'))
})
