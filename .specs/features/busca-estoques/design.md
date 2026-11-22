# Busca e listagem de estoques Design

**Spec:** `.specs/features/busca-estoques/spec.md`
**Status:** Approved

---

## Architecture Overview

A tela passa a consumir uma coleção autenticada e paginada. O backend valida os query parameters no limite HTTP, aplica os filtros em uma única consulta EF Core e devolve um envelope estável. O frontend separa filtros em edição dos filtros efetivamente aplicados para que a paginação não mude enquanto o operador ainda digita.

```mermaid
flowchart LR
    U[Operador] --> V[EstoqueLookupView]
    V --> A[listEstoques]
    A -->|GET + bearer JWT| E[EstoqueLiquidoEndpoints]
    E --> S[EstoqueLiquidoService]
    S -->|Count + página ordenada| P[(PostgreSQL)]
    P --> S
    S --> E
    E -->|PagedEstoqueLiquidoResponse| A
    A --> V
    V --> D[Tabela desktop ou cards mobile]
```

Não haverá nova tabela ou mudança no modelo persistido. A implementação usa PostgreSQL e EF Core conforme AD-001 do backend, JWT conforme AD-002 do backend e somente Vitest/Vue Test Utils conforme AD-001 do frontend.

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --------- | -------- | ---------- |
| Grupo de endpoints de estoque | `estoqueVegetal/Features/Estoque/EstoqueLiquidoEndpoints.cs` | Adicionar o GET da coleção ao mesmo grupo autenticado e reutilizar `ToResponse`. |
| Serviço de estoque | `estoqueVegetal/Features/Estoque/EstoqueLiquidoService.cs` | Adicionar a consulta paginada com `AsNoTracking`. |
| Entidade e mapeamento | `estoqueVegetal/Features/Estoque/EstoqueLiquido.cs`, `Data/AppDbContext.cs` | Consultar os campos existentes sem migration. |
| Cliente HTTP | `src/services/api/http.ts` | Reutilizar bearer token, Problem Details e encerramento global em 401. |
| Tipos e fachada da API | `src/services/api/types.ts`, `src/services/api/index.ts` | Acrescentar query e envelope paginado sem alterar `getEstoque`. |
| Breakpoint reativo | `src/utils/useCompactViewport.ts` | Alternar tabela e cards no breakpoint existente de 768 px. |
| Formatadores | `src/utils/format.ts` | Formatar litros e data em `pt-BR`. |
| Design tokens | `src/assets/main.css` | Reutilizar cores, espaçamento, foco e largura de página. |

### Integration Points

| System | Integration Method |
| ------ | ------------------ |
| API ASP.NET Core | `GET /api/v1/estoques-liquidos` com query string opcional e bearer JWT. |
| PostgreSQL | Consulta EF Core `AsNoTracking`, `ILike`, `CountAsync`, ordenação, `Skip` e `Take`. |
| Vue | `onMounted` carrega a primeira página; ações explícitas substituem o estado aplicado. |
| Vuestic UI | `va-input`, `va-button`, `va-alert`, `va-progress-circle` e `va-card` compõem controles e estados. |

---

## Components

### Endpoint de coleção

- **Purpose:** Validar os parâmetros, delegar a consulta e serializar a página.
- **Location:** `estoqueVegetal/Features/Estoque/EstoqueLiquidoEndpoints.cs`
- **Interfaces:**
  - `GET /api/v1/estoques-liquidos?mestrePreparo=&localPreparo=&observacoes=&page=1&pageSize=20`
  - `ListEstoqueLiquidoQuery` contém os três filtros opcionais, `page` e `pageSize`.
  - `PagedEstoqueLiquidoResponse` contém `items`, `page`, `pageSize`, `totalCount` e `totalPages`.
- **Dependencies:** `EstoqueLiquidoService`, autorização já configurada e `CancellationToken`.
- **Reuses:** grupo, tag, Problem Details e `ToResponse` existentes.

O endpoint remove espaços das extremidades antes da consulta. Filtros compostos somente de espaços viram `null`. Os limites são validados antes de acessar o serviço. `totalPages` usa teto da divisão quando `totalCount > 0` e retorna zero para coleção vazia.

### Consulta paginada de estoque

- **Purpose:** Construir uma consulta única com filtros combinados e materializar somente a página solicitada.
- **Location:** `estoqueVegetal/Features/Estoque/EstoqueLiquidoService.cs`
- **Interfaces:**
  - `ListAsync(string? mestrePreparo, string? localPreparo, string? observacoes, int page, int pageSize, CancellationToken): Task<PagedResult<EstoqueLiquido>>`
- **Dependencies:** `AppDbContext`, EF Core e funções Npgsql.
- **Reuses:** `DbSet<EstoqueLiquido>` e padrão `AsNoTracking` de `GetByIdAsync`.

Cada filtro usa `EF.Functions.ILike(campo, pattern, "\\")`. `%`, `_` e `\` fornecidos pelo operador serão escapados antes de envolver o texto em `%...%`; portanto, a busca é por trecho literal, não por padrões SQL fornecidos pelo cliente. Os predicados são adicionados sequencialmente e resultam em semântica `E`. A consulta executa `CountAsync`, depois `OrderByDescending(CriadoEm).ThenByDescending(Id).Skip(...).Take(...)`.

### Tipos e cliente da coleção

- **Purpose:** Representar o contrato e gerar uma query string segura.
- **Location:** `src/services/api/types.ts`, `src/services/api/index.ts`
- **Interfaces:**
  - `EstoqueSearchQuery` com filtros opcionais, `page` e `pageSize`.
  - `PagedResult<T>` com os cinco campos do envelope.
  - `listEstoques(query): Promise<PagedResult<EstoqueLiquido>>`.
- **Dependencies:** `request<T>` e `URLSearchParams`.
- **Reuses:** tipo `EstoqueLiquido` e tratamento HTTP atual.

`listEstoques` inclui sempre `page` e `pageSize`; inclui cada filtro somente quando o valor aparado não estiver vazio. O endpoint individual `getEstoque` permanece exportado.

### Tela de consulta

- **Purpose:** Editar filtros, aplicar uma busca, navegar na página retornada e representar estados operacionais.
- **Location:** `src/views/estoques/EstoqueLookupView.vue`
- **Interfaces:**
  - `submit()` copia e apara os filtros do formulário, depois carrega a página 1.
  - `clearFilters()` limpa filtros editados e aplicados, depois carrega a página 1.
  - `loadPage(page)` usa apenas os filtros aplicados.
- **Dependencies:** `listEstoques`, `ApiError`, `useCompactViewport`, formatadores e Vuestic UI.
- **Reuses:** cabeçalho visual, alertas, loading e tokens da tela atual.

O estado contém `draftFilters`, `appliedFilters`, `result`, `pending` e `generalError`. `result` inicia nulo; `onMounted` carrega `{ page: 1, pageSize: 20 }`. Em sucesso, a tela mostra a página e o resumo `Página X de Y · N estoques`; para coleção vazia, mostra `Nenhum estoque encontrado`. Em falha, define `result` como nulo, preserva os dois conjuntos de filtros e mantém os controles disponíveis para repetição.

No desktop, uma tabela semântica fica dentro de um `va-card`; no modo compacto, os mesmos campos são apresentados em `va-card` individuais. Essa duplicação de marcação é local e intencional: preserva semântica de tabela no desktop e evita uma abstração genérica usada apenas uma vez.

### Testes do backend

- **Purpose:** Provar o contrato HTTP e a semântica real do PostgreSQL.
- **Location:** `tests/EstoqueVegetal.Api.Tests/Estoque/ListEstoqueLiquidoEndpointTests.cs`
- **Interfaces:** testes xUnit de integração com `PostgresFixture` e `ApiFactory`.
- **Dependencies:** banco PostgreSQL efêmero e autenticação de teste existentes.
- **Reuses:** helpers de login, criação de usuário e seed do módulo de estoque.

Os testes cobrem autenticação, envelope, ordem, paginação, página além do final, coleção vazia, cada filtro, combinação `E`, espaços, caracteres `%/_/\` literais e todos os limites inválidos. A consulta por UUID existente continua coberta pela suíte atual.

### Testes do frontend

- **Purpose:** Provar serialização da query e todos os estados renderizados sem navegador E2E.
- **Location:** `src/services/api/__tests__/api.spec.ts`, `src/views/estoques/__tests__/EstoqueLookupView.spec.ts`
- **Interfaces:** Vitest e Vue Test Utils.
- **Dependencies:** mocks determinísticos de `fetch`, `listEstoques` e `matchMedia`.
- **Reuses:** montagem Vuestic e padrões de falha já usados na tela atual.

---

## Data Models

### Backend

```csharp
public sealed record ListEstoqueLiquidoQuery(
    string? MestrePreparo,
    string? LocalPreparo,
    string? Observacoes,
    int Page = 1,
    int PageSize = 20);

public sealed record PagedResult<T>(
    IReadOnlyList<T> Items,
    int Page,
    int PageSize,
    int TotalCount,
    int TotalPages);

public sealed record PagedEstoqueLiquidoResponse(
    IReadOnlyList<EstoqueLiquidoResponse> Items,
    int Page,
    int PageSize,
    int TotalCount,
    int TotalPages);
```

`PagedResult<T>` pode permanecer no módulo de estoque enquanto houver somente um consumidor. Não será criada uma camada genérica compartilhada prematuramente.

### Frontend

```typescript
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
```

Nenhum campo persistido muda.

---

## HTTP Contract

### Request

```http
GET /api/v1/estoques-liquidos?mestrePreparo=Maria&localPreparo=Galp%C3%A3o&observacoes=lote&page=1&pageSize=20
Authorization: Bearer <token>
```

### Success response

```json
{
  "items": [
    {
      "id": "11111111-1111-4111-8111-111111111111",
      "tipoRecipiente": "vidro",
      "quantidadeRecipientes": 3,
      "volumeLitros": 8.75,
      "mestrePreparo": "Maria Silva",
      "localPreparo": "Galpão 2",
      "observacoes": "Primeiro lote",
      "criadoEm": "2026-10-15T12:00:00Z"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "totalCount": 1,
  "totalPages": 1
}
```

### Validation response

O endpoint retorna `400 application/problem+json`. As chaves possíveis em `errors` são `mestrePreparo`, `localPreparo`, `observacoes`, `page` e `pageSize`. Valores ausentes usam os padrões 1 e 20.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| -------------- | -------- | ----------- |
| Query inválida | Endpoint encerra antes de consultar o banco e retorna Validation Problem Details. | O alerta exibe a mensagem recebida; os filtros permanecem. |
| Token ausente ou inválido | Política JWT retorna 401; `request` aciona `onUnauthorized`. | Sessão local é removida e o operador volta ao login. |
| Falha de transporte ou resposta inválida | `request` converte para `ApiError`; a view limpa a página antiga. | Mensagem de indisponibilidade e nova tentativa possível. |
| Nenhum resultado | Resposta 200 com envelope vazio. | Estado vazio, sem alerta de erro. |
| Página além do fim | Resposta 200 com itens vazios e metadados reais. | Estado vazio; Anterior continua disponível quando `page > 1`. |
| Duplo acionamento | Handlers retornam imediatamente quando `pending` for verdadeiro. | Uma única consulta é enviada. |

---

## Risks & Concerns

| Concern | Location | Impact | Mitigation |
| ------- | -------- | ------ | ---------- |
| Filtros `contains` com `ILIKE '%texto%'` não usam índice B-tree comum. | `Data/AppDbContext.cs:50` | A consulta pode ficar lenta com grande volume. | Paginar e limitar a 100 itens; medir antes de introduzir `pg_trgm`, que fica fora deste escopo. |
| A tela atual acopla consulta a UUID e renderiza um único `EstoqueResult`. | `src/views/estoques/EstoqueLookupView.vue:9` | Reaproveitar o estado atual deixaria paginação e filtros frágeis. | Substituir o estado da view por `draftFilters`, `appliedFilters` e envelope paginado; não adaptar `EstoqueResult` para coleção. |
| EF Core InMemory não representa corretamente `ILIKE`. | `tests/EstoqueVegetal.Api.Tests/Estoque/EstoqueLiquidoServiceTests.cs:151` | Um teste unitário poderia passar sem provar a semântica do PostgreSQL ou falhar por provider. | Validar filtros nos testes de integração com `PostgresFixture`; manter testes unitários existentes para criação e busca por ID. |
| Inputs do usuário podem conter curingas SQL. | Novo método em `EstoqueLiquidoService.cs` | `%` e `_` ampliariam a busca de modo inesperado. | Escapar `%`, `_` e `\` e usar a sobrecarga de `ILike` com caractere de escape. |
| O frontend não é um repositório Git. | raiz de `estoque-veg-app` | A regra de commit atômico não pode ser aplicada aos arquivos do cliente. | Criar commits atômicos somente no repositório backend e registrar a exceção nas tarefas e validação. |

---

## Tech Decisions

| Decision | Choice | Rationale |
| -------- | ------ | --------- |
| Paginação | Offset com `page` e `pageSize` | O operador navega em uma listagem administrativa pequena; o contrato é simples e atende à ordem fixa. |
| Busca textual | `EF.Functions.ILike` com curingas escapados | O provider Npgsql traduz a operação para comparação case-insensitive no PostgreSQL. |
| Metadados | Envelope JSON no corpo | O cliente recebe itens e navegação em uma única representação tipada. |
| Estado dos filtros | Separar rascunho e filtros aplicados | Digitar após uma busca não altera silenciosamente os parâmetros usados por Anterior/Próxima. |
| Resultados responsivos | Tabela semântica e cards Vuestic alternados pelo breakpoint existente | Preserva densidade, acessibilidade e legibilidade sem adicionar biblioteca. |
| Índices trigram | Não adicionar nesta feature | Não há medição que justifique extensão e migration; a paginação limita a resposta, e o risco fica explícito. |

Nenhuma decisão desta feature altera os padrões ativos de projeto; não é necessário criar um novo ADR.

---

## Requirement Coverage

| Design element | Requirements |
| -------------- | ------------ |
| Endpoint e envelope paginado | BEST-02, BEST-11, BEST-12, BEST-16, BEST-18, BEST-19, BEST-22 |
| Consulta EF Core | BEST-03, BEST-08, BEST-09, BEST-12, BEST-19, BEST-22 |
| Cliente HTTP tipado | BEST-01, BEST-02, BEST-07, BEST-10, BEST-13, BEST-16 |
| Estado da view | BEST-01, BEST-06, BEST-07, BEST-10, BEST-13, BEST-14, BEST-15, BEST-17, BEST-20 |
| Tabela e cards | BEST-04, BEST-05, BEST-06, BEST-21 |
| Suítes automatizadas | BEST-01 a BEST-22 |

**Coverage:** 22 de 22 requisitos cobertos pelo design.
