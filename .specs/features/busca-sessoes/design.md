# Busca e listagem de sessões: design

**Spec:** `.specs/features/busca-sessoes/spec.md`
**Context:** `.specs/features/busca-sessoes/context.md`
**Status:** Approved baseline

---

## Architecture

A feature replica a arquitetura aprovada de `busca-estoques` para o recurso sessões, sem
novos componentes de infraestrutura: consulta EF Core no serviço existente, endpoint GET na
coleção do grupo de rotas atual, cliente tipado no frontend e substituição da view de
consulta. Nenhuma migration é necessária — a entidade `Sessao` já persiste todos os campos
filtrados (`Data` como `date` no PostgreSQL).

```text
Frontend                              Backend
SessaoLookupView ──> listSessoes ──> GET /api/v1/sessoes
 (filtros + paginação)  (query string)      │
                                          SessaoEndpoints.ListAsync  (validação, parsing de data)
                                            │
                                          SessaoService.ListAsync   (filtros ILike/datas, ordem, página)
                                            │
                                          AppDbContext.Sessoes
```

---

## Backend Components

### `SessaoService.ListAsync` (`Features/Sessoes/SessaoService.cs`)

- Assinatura: `ListAsync(string? sessao, string? tipoSessao, string? dirigente, string? mestreAssistente, DateOnly? data, DateOnly? dataInicial, DateOnly? dataFinal, int page, int pageSize, CancellationToken)`.
- Reuso do `PagedResult<T>` de `Features/Estoque` (mesmo padrão de metadados).
- Filtros textuais: `EF.Functions.ILike` com padrão `%…%` e escape de `%`, `_`, `\`
  (helper `ContainsPattern` replicado do serviço de estoque).
- Filtros de data: igualdade exata em `Data`, `>= dataInicial`, `<= dataFinal`, todos
  combinados com `AND`.
- Ordenação: `Data DESC`, `CriadoEm DESC`, `Id DESC`.
- `AsNoTracking`, `CountAsync`, `Skip/Take` com guarda de `offset > int.MaxValue`.

### `SessaoEndpoints` (`Features/Sessoes/SessaoEndpoints.cs`)

- Novo `group.MapGet("/", ListAsync)` com `WithName("ListSessoes")`,
  `Produces<PagedSessaoResponse>()`, `ProducesValidationProblem()` e
  `RequireAuthorization()`, declarado antes do `MapGet("/{id}")`.
- Datas chegam como `string?` e são convertidas com
  `DateOnly.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture,
  DateTimeStyles.None, out …)`; falha gera `400` com Validation Problem Details apontando o
  parâmetro — conversão automática de `DateOnly` não garante corpo `application/problem+json`
  associado ao campo.
- Validações: `sessao`/`tipoSessao` ≤ 100; `dirigente`/`mestreAssistente` ≤ 200;
  `dataInicial <= dataFinal`; `page ≥ 1`; `pageSize` 1..100; padrões 1 e 20.
- Response de item (`SessaoResumoResponse`): `Id`, `Sessao`, `Data`, `TipoSessao`,
  `Dirigente`, `MestreAssistente`, `QuantidadeFiltradaLitros`, `QuantidadeConsumidaLitros`,
  `SaldoLitros`, `Copos`, `CriadoEm` — sem `vegetal`/textos longos por decisão da spec.
- Envelope `PagedSessaoResponse` com `items`, `page`, `pageSize`, `totalCount`,
  `totalPages`, idêntico ao de estoques.
- `GET /{id}` intocado: contrato individual com `vegetal` permanece.

### `.http`

- Novo exemplo `### List and filter sessions` com os nove parâmetros de query
  percent-encoded e bearer token, posicionado após o exemplo de criação.

## Frontend Components

### Serviço (`src/services/api/`)

- `SessaoResumo` e `SessaoSearchQuery` em `types.ts` (`data?`, `dataInicial?`,
  `dataFinal?`, `sessao?`, `tipoSessao?`, `dirigente?`, `mestreAssistente?`, `page`,
  `pageSize`).
- `listSessoes(query)` em `index.ts`: sempre serializa `page`/`pageSize`, apara e omite
  filtros vazios, usa o wrapper `request` autenticado; `getSessao` permanece.

### View (`src/views/sessoes/SessaoLookupView.vue`)

- Substitui o formulário de UUID pela listagem; estados `draftFilters` × `appliedFilters`,
  `loadPage`, `submit`, `clearFilters` no padrão de `EstoqueLookupView`.
- Formulário com sete campos: Data, Data inicial, Data final (`va-input type="date"`),
  Sessão, Tipo de sessão, Dirigente (label "Mestre dirigente"), Mestre assistente; botões
  Buscar sessões e Limpar filtros.
- Desktop ≥768 px: tabela com Identificador, Data, Sessão, Tipo, Dirigente, Mestre
  assistente, Filtrada, Consumida, Saldo, Copos, Criado em (`formatDate`, `formatLiters`,
  `formatDateTime`).
- Mobile <768 px: cards `dl` com os mesmos campos, badge de data no cabeçalho do card.
- Estados: loading `Consultando sessões…` com ações desabilitadas, vazio `Nenhuma sessão
  encontrada`, erro acionável limpando resultados obsoletos, paginação Anterior/Próxima com
  limites e contagem `Página X de Y`.
- Exclusões: `isUuid` deixa de ser usado pela view (permanece em `forms.ts` para o
  cadastro); componente `SessaoResult` permanece usado por `SessaoCreateView`.

## Decisions

| # | Decisão | Alternativa | Motivo |
| - | ------- | ----------- | ------ |
| D1 | Datas de query como `string` + parse explícito | Binding nativo de `DateOnly` | Falha de binding nativo não produz Validation Problem Details apontando o parâmetro (BSES-15). |
| D2 | Item da listagem como resumo sem `vegetal` | Ecoar o contrato completo | Até 50 débitos por sessão inflariam a resposta; detalhe permanece no GET por id (BSES-02, BSES-21). |
| D3 | Reuso de `PagedResult<T>` e replicação do padrão ILike | Abstração genérica compartilhada | Sem dependência nova; extrair helper compartilhado não pay-back para duas features. |
| D4 | Endpoint de coleção antes de `/{id}` no mesmo grupo | Grupo novo | Mesmo recurso, mesmas tags; precedência de rota é resolvida pela especificidade do template. |
| D5 | Label "Mestre dirigente" para o filtro `dirigente` | "Dirigente" | Vocabulário usado pelo usuário na solicitação; API mantém `dirigente`. |

## Risks

- Ordenação por `Data DESC` com muitas sessões no mesmo dia depende do desempate
  `CriadoEm`/`Id` para determinismo — coberto por teste com mesma data.
- `va-input type="date"` já validado em `SessaoCreateView`; nenhum componente novo.
