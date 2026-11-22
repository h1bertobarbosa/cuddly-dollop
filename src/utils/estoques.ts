import { listEstoques, type EstoqueLiquido } from '@/services/api'
import { formatLiters } from '@/utils/forms'

export function estoqueDescription(stock: EstoqueLiquido): string {
  const notes = stock.observacoes?.trim() || 'Sem observações'
  return `${stock.mestrePreparo} - ${stock.localPreparo} - ${notes}`
}

export function estoqueLabel(stock: EstoqueLiquido): string {
  return `${formatLiters(stock.volumeLitros)} - ${estoqueDescription(stock)}`
}

export async function loadAllEstoques(): Promise<EstoqueLiquido[]> {
  const stocks: EstoqueLiquido[] = []
  let requestedPage = 1
  while (true) {
    const page = await listEstoques({ page: requestedPage, pageSize: 100 })
    if (page.page !== requestedPage) break
    stocks.push(...page.items)
    if (page.items.length === 0 || page.page >= page.totalPages) break
    requestedPage = page.page + 1
  }
  return stocks
}
