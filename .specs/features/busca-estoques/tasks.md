# Busca e listagem de estoques: tarefas

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, adequacy review, Verifier, discrimination sensor).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

**Design:** `.specs/features/busca-estoques/design.md`
**Spec:** `.specs/features/busca-estoques/spec.md`
**Status:** Done (Verifier iteration 2 PASS)

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec. Guidelines found: frontend `AGENTS.md`, backend `AGENTS.md`, frontend `.specs/STATE.md`, `package.json`, `vite.config.ts`, `estoqueVegetal.csproj` and `tests/EstoqueVegetal.Api.Tests/EstoqueVegetal.Api.Tests.csproj`. Samples: `EstoqueLiquidoServiceTests.cs`, `GetEstoqueLiquidoEndpointTests.cs`, `CreateSessaoEndpointTests.cs`, `api.spec.ts`, `EstoqueLookupView.spec.ts`, `responsive.spec.ts` and `ui-contract.spec.ts`.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Backend query/service | integration | Ordem, paginação, cada filtro isolado, combinação `E`, espaços, caixa indiferente e curingas literais contra PostgreSQL real | `tests/EstoqueVegetal.Api.Tests/Estoque/*.cs` | `dotnet test estoqueVegetal.slnx` |
| Backend Minimal API endpoint | integration | Rota autenticada, envelope, padrões, limites inválidos, coleção vazia, página além do fim, 401 e compatibilidade do GET por UUID | `tests/EstoqueVegetal.Api.Tests/Estoque/*.cs` | `dotnet test estoqueVegetal.slnx` |
| Backend HTTP examples | none | Build e verificação manual de coerência com o contrato | `estoqueVegetal.http` | build gate only |
| Frontend API service | unit | Serialização de página, tamanho e filtros; omissão de filtros vazios; bearer e decodificação do envelope pelo wrapper existente | `src/services/api/__tests__/*.spec.ts` | `npm run test:unit -- --run` |
| Frontend stock lookup view | component integration | Carga inicial, busca, limpeza, paginação, loading, vazio, erro, bloqueio de duplicidade e observação nula | `src/views/estoques/__tests__/*.spec.ts` | `npm run test:unit -- --run` |
| Frontend responsive/accessibility contract | component integration | Tabela em viewport desktop, cards em 375 px, controles rotulados e ausência de requisito de UUID | `src/__tests__/*.spec.ts` | `npm run test:unit -- --run` |
| Types, CSS and documentation | none | Type-check, lint, build e validação estrutural da spec | - | build gate only |

Não serão adicionados Playwright, Cypress, Selenium ou testes E2E/browser. A geometria real, o overflow e o contraste calculado permanecem em UAT manual conforme AD-001 do frontend.

## Gate Check Commands

> Generated from the backend solution, frontend package scripts and TLC validation scripts.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick backend | Após alteração focada no backend | `dotnet test estoqueVegetal.slnx --filter "FullyQualifiedName~Estoque"` em `../estoqueVegetal` |
| Full backend | Após endpoint ou documentação de contrato | `dotnet build estoqueVegetal.slnx --no-restore && dotnet test estoqueVegetal.slnx` em `../estoqueVegetal` |
| Quick frontend | Após cliente HTTP ou view | `npm run test:unit -- --run` |
| Full frontend | Após integração da tela | `npm run type-check && npm run test:unit -- --run` |
| Build | Ao concluir a feature | backend: `dotnet format estoqueVegetal.slnx --verify-no-changes && dotnet build estoqueVegetal.slnx --no-restore && dotnet test estoqueVegetal.slnx`; frontend: `npm run lint && npm run build && npm run test:unit -- --run`; spec: `validate_spec.py` e `validate_tasks.py` |

## Execution Plan

As fases e suas tarefas executam sequencialmente.

### Phase 1: Backend contract

```text
T1 -> T2 -> T3
```

### Phase 2: Frontend integration

```text
T4 -> T5
```

### Phase 3: Verification fixes

```text
T6 -> T7
```

## Task Breakdown

### Phase 1: Backend contract tasks

### T1: Implementar a consulta paginada no serviço ✅

**What:** Adicionar uma consulta EF Core paginada com filtros literais, combinação `E`, ordenação determinística e metadados.
**Where:** `../estoqueVegetal/Features/Estoque/`
**Depends on:** None
**Reuses:** `EstoqueLiquidoService`, `AppDbContext.EstoquesLiquidos`, `AsNoTracking` e funções Npgsql.
**Requirement:** BEST-03, BEST-08, BEST-09, BEST-12, BEST-19, BEST-22

**Tools:**

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when:**

- [x] `ListAsync` aplica os três filtros opcionais com `ILike` e escapa `%`, `_` e `\`.
- [x] Filtros presentes são combinados com `E`.
- [x] Ordem é `CriadoEm DESC, Id DESC`; `CountAsync`, `Skip` e `Take` produzem metadados corretos.
- [x] Página além do final e coleção vazia retornam listas vazias sem exceção.
- [x] 7 novos testes de integração do serviço passam contra PostgreSQL; total focado do backend é 128 sem excluir testes existentes.
- [x] Quick backend gate passa.

**Post-gate adequacy:** PASS. Ordem/paginação: `EstoqueLiquidoListServiceTests.cs:24-28`; mestre case-insensitive: `:40-41`; combinação `E`: `:57`; espaços: `:71-72`; curingas literais: `:87`; página excedente: `:98-101`; coleção vazia: `:111-113`. Todos mapeiam a BEST-03, BEST-08, BEST-09, BEST-12, BEST-19 ou BEST-22; nenhum teste excede o escopo. Diretrizes seguidas: backend `AGENTS.md`.

**Tests:** integration
**Gate:** quick backend
**Commit:** `feat(estoque): add paginated stock query`

### T2: Expor o endpoint autenticado da coleção ✅

**What:** Adicionar `GET /api/v1/estoques-liquidos` com validação, padrões de paginação, envelope JSON e OpenAPI.
**Where:** `../estoqueVegetal/Features/Estoque/`
**Depends on:** T1
**Reuses:** grupo de estoque, `RequireAuthorization`, `ToResponse` e Validation Problem Details existentes.
**Requirement:** BEST-02, BEST-11, BEST-12, BEST-16, BEST-18, BEST-19, BEST-22

**Tools:**

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when:**

- [x] Ausência de `page` e `pageSize` usa 1 e 20; limite aceito de página é `>= 1` e de tamanho é `1..100`.
- [x] Mestre/local aceitam no máximo 200 caracteres e observações no máximo 1000 após `Trim`.
- [x] Sucesso retorna `items`, `page`, `pageSize`, `totalCount` e `totalPages` com os contratos de estoque atuais.
- [x] Falhas de validação retornam `400 application/problem+json` com a chave do parâmetro; requisição sem token retorna 401.
- [x] `GET /api/v1/estoques-liquidos/{id}` permanece compatível e toda a suíte existente continua verde.
- [x] 14 novos casos do endpoint passam; total do backend é 142 sem excluir testes existentes.
- [x] Full backend gate passa com build sem avisos.

**Post-gate adequacy:** PASS. Envelope e todos os campos: `ListEstoqueLiquidoEndpointTests.cs:31-46`; query completa: `:63-67`; espaços: `:80-83`; vazio: `:94-99`; página excedente: `:111-117`; limites e Problem Details: `:120-146,230-234`; 401: `:157`; compatibilidade por UUID: `:170-173`. Evidências mapeiam BEST-02, BEST-11, BEST-12, BEST-16, BEST-18, BEST-19 e BEST-22; nenhum teste excede o escopo. Diretrizes seguidas: backend `AGENTS.md`.

**Tests:** integration
**Gate:** full backend
**Commit:** `feat(api): expose paginated stock collection`

### T3: Documentar a consulta da coleção ✅

**What:** Acrescentar um exemplo autenticado com filtros e paginação ao arquivo HTTP do backend.
**Where:** `../estoqueVegetal/estoqueVegetal.http`
**Depends on:** T2
**Reuses:** variáveis de host, token e exemplos de estoque existentes.
**Requirement:** BEST-02, BEST-07, BEST-11

**Tools:**

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when:**

- [x] O exemplo usa o caminho da coleção e os nomes exatos dos cinco query parameters.
- [x] O exemplo inclui bearer token e valores codificados de modo válido.
- [x] Full backend gate permanece verde com 142 testes e build sem avisos.

**Post-gate adequacy:** PASS. A matriz classifica documentação como `Tests: none`; inspeção do exemplo confirma os cinco parâmetros, valores percent-encoded e bearer token. O build e os 142 testes do contrato permanecem verdes.

**Tests:** none (matrix: documentação usa build gate)
**Gate:** full backend
**Commit:** `docs(api): add stock collection example`

### Phase 2: Frontend integration tasks

### T4: Implementar o cliente tipado da coleção ✅

**What:** Adicionar tipos paginados e a função `listEstoques` com query string explícita e filtros opcionais.
**Where:** `src/services/api/`
**Depends on:** T3
**Reuses:** `request<T>`, `EstoqueLiquido`, `URLSearchParams` e testes de `fetch` existentes.
**Requirement:** BEST-01, BEST-02, BEST-07, BEST-10, BEST-13, BEST-16

**Tools:**

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when:**

- [x] `EstoqueSearchQuery` e `PagedResult<T>` representam o contrato aprovado.
- [x] `listEstoques` sempre serializa `page` e `pageSize`, apara filtros e omite filtros vazios.
- [x] A função usa o wrapper autenticado existente e não altera `getEstoque`.
- [x] 2 novos testes unitários cobrem query completa e filtros vazios; total do frontend é 114.
- [x] Quick frontend gate e type-check passam sem excluir testes existentes.

**Post-gate adequacy:** PASS. Envelope e valores dos cinco parâmetros, incluindo encoding e bearer: `api.spec.ts:69-84`; omissão de filtros vazios: `:87-95`; compatibilidade de `getEstoque`: `:63-66`. Evidências mapeiam BEST-01, BEST-02, BEST-07, BEST-10, BEST-13 e BEST-16. Diretrizes seguidas: frontend `AGENTS.md` e AD-001.

**Tests:** unit
**Gate:** quick frontend
**Commit:** N/A; `estoque-veg-app` não possui repositório Git.

### T5: Substituir a busca por UUID pela listagem filtrável ✅

**What:** Transformar `EstoqueLookupView` em uma listagem Vuestic responsiva com filtros, paginação e estados operacionais completos.
**Where:** `src/views/estoques/`
**Depends on:** T4
**Reuses:** `useCompactViewport`, formatadores `pt-BR`, estilos globais, `ApiError` e componentes Vuestic já instalados.
**Requirement:** BEST-01, BEST-04, BEST-05, BEST-06, BEST-07, BEST-10, BEST-13, BEST-14, BEST-15, BEST-17, BEST-20, BEST-21

**Tools:**

- MCP: NONE
- Skill: `frontend-design`, `tlc-spec-driven`

**Done when:**

- [x] Montagem carrega página 1 com 20 itens sem exigir UUID.
- [x] Buscar apara e aplica os três filtros; Limpar zera os filtros e recarrega a página 1.
- [x] Anterior/Próxima preservam filtros aplicados e respeitam limites e estado pendente.
- [x] Desktop renderiza tabela semântica e modo compacto renderiza cards com os mesmos oito campos.
- [x] Loading, vazio, observação nula e falha possuem feedback acessível; falha limpa itens antigos e preserva filtros.
- [x] Ações duplicadas enquanto `pending` não enviam outra requisição.
- [x] Os 5 testes antigos de busca por UUID foram substituídos por 11 testes da nova listagem; os testes do serviço continuam cobrindo `getEstoque`.
- [x] Contratos responsivos e de acessibilidade passam sem teste E2E; total do frontend é 120.
- [x] Lint, type-check, build e full frontend gate passam.

**Post-gate adequacy:** PASS. Carga inicial: `EstoqueLookupView.spec.ts:52-56`; oito campos na tabela: `:59-72`; cards compactos: `:75-83`; filtros e limpeza: `:86-112`; paginação preservada e limites: `:115-143`; loading e duplicidade: `:146-161`; falha e repetição: `:164-175`; vazio: `:178-182`; observação nula: `:185-189`. Cada asserção mapeia BEST-01, BEST-04, BEST-05, BEST-06, BEST-07, BEST-10, BEST-13, BEST-14, BEST-15, BEST-17, BEST-20 ou BEST-21. Nenhum teste excede o escopo. Diretrizes seguidas: frontend `AGENTS.md`, AD-001 e `frontend-design`.

**Tests:** component integration
**Gate:** full frontend
**Commit:** N/A; `estoque-veg-app` não possui repositório Git.

### Phase 3: Verification fix tasks

### T6: Cobrir cada filtro backend isoladamente ✅

**What:** Adicionar casos PostgreSQL independentes para busca por local e por observações, conforme a matriz de testes aprovada.
**Where:** `../estoqueVegetal/tests/EstoqueVegetal.Api.Tests/Estoque/`
**Depends on:** T5
**Reuses:** fixture, seed e helper de listagem de `EstoqueLiquidoListServiceTests`.
**Requirement:** BEST-08

**Tools:**

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when:**

- [x] Um teste localiza por trecho de `localPreparo` com caixa diferente e rejeita um contrexemplo.
- [x] Um teste localiza por trecho de `observacoes` com caixa diferente e rejeita um contrexemplo.
- [x] Quick backend gate passa com 144 testes, sem excluir ou enfraquecer testes.

**Post-gate adequacy:** PASS. Local isolado: `EstoqueLiquidoListServiceTests.cs:45-57`; observações isoladas: `:61-73`. Cada cenário semeia um contrexemplo e afirma o único UUID e `TotalCount = 1`, cobrindo BEST-08 e a matriz aprovada.

**Tests:** integration
**Gate:** quick backend
**Commit:** `test(estoque): cover isolated stock filters`

### T7: Completar as evidências da interface ✅

**What:** Fortalecer os testes da view para provar data no card, limpeza dos três filtros e paginação para Anterior com filtros aplicados.
**Where:** `src/views/estoques/__tests__/`
**Depends on:** T6
**Reuses:** cenários e helpers atuais de `EstoqueLookupView.spec.ts`.
**Requirement:** BEST-05, BEST-10, BEST-13

**Tools:**

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when:**

- [x] O card compacto afirma os oito campos, incluindo `formatDateTime(criadoEm)`.
- [x] O teste de Limpar preenche e afirma vazios mestre, local e observações antes de validar a requisição sem filtros.
- [x] O teste navega para a página 2, altera o rascunho, aciona Anterior e afirma página 1 com os três filtros aplicados originais.
- [x] Full frontend gate passa com 120 testes, sem E2E e sem excluir testes.

**Post-gate adequacy:** PASS. O card compacto afirma os oito campos em `EstoqueLookupView.spec.ts:75-83`; Limpar semeia os três controles e afirma cada valor vazio em `:101-116`; Próxima e Anterior afirmam páginas 2 e 1 com mestre, local e observações preservados em `:119-145`. Evidências cobrem BEST-05, BEST-10 e BEST-13 sem adicionar comportamento fora do escopo.

**Tests:** component integration
**Gate:** full frontend
**Commit:** N/A; `estoque-veg-app` não possui repositório Git.

## Phase Execution Map

```text
Phase 1 -> Phase 2 -> Phase 3

Phase 1: T1 -> T2 -> T3
Phase 2: T4 -> T5
Phase 3: T6 -> T7
```

## Task Granularity Check

| Task | Scope | Status |
| ---- | ----- | ------ |
| T1 | Um método de consulta e seus testes co-localizados por tarefa | ✅ Granular |
| T2 | Um endpoint e seus testes de contrato co-localizados por tarefa | ✅ Granular |
| T3 | Um exemplo de contrato HTTP | ✅ Granular |
| T4 | Uma função de cliente e seus tipos/testes diretos | ✅ Granular |
| T5 | Um componente de rota e seus testes diretos | ✅ Granular |
| T6 | Dois casos independentes na mesma suíte de consulta | ✅ Granular |
| T7 | Fortalecimento da suíte de um único componente | ✅ Granular |

## Diagram-Definition Cross-Check

| Task | Depends On (task body) | Diagram Shows | Status |
| ---- | ---------------------- | ------------- | ------ |
| T1 | None | Início | ✅ Match |
| T2 | T1 | T1 -> T2 | ✅ Match |
| T3 | T2 | T2 -> T3 | ✅ Match |
| T4 | T3 | T3 -> T4 pela transição de fase | ✅ Match |
| T5 | T4 | T4 -> T5 | ✅ Match |
| T6 | T5 | T5 -> T6 pela transição de fase | ✅ Match |
| T7 | T6 | T6 -> T7 | ✅ Match |

## Test Co-location Validation

| Task | Code Layer Created/Modified | Matrix Requires | Task Says | Status |
| ---- | --------------------------- | --------------- | --------- | ------ |
| T1 | Backend query/service | integration | integration | ✅ OK |
| T2 | Backend Minimal API endpoint | integration | integration | ✅ OK |
| T3 | Backend HTTP examples | none | none | ✅ OK |
| T4 | Frontend API service | unit | unit | ✅ OK |
| T5 | Frontend view and responsive contract | component integration | component integration | ✅ OK |
| T6 | Backend query/service | integration | integration | ✅ OK |
| T7 | Frontend stock lookup view | component integration | component integration | ✅ OK |

## Commit Protocol Exception

O repositório Git existe somente em `../estoqueVegetal`. T1, T2 e T3 terão commits atômicos convencionais no backend. Os arquivos T4, T5 e estes artefatos TLC pertencem a `estoque-veg-app`, que não possui `.git`; inicializar ou ampliar um repositório sem solicitação mudaria a estrutura do projeto. Para essas tarefas, os gates e o relatório de validação substituem o hash de commit, seguindo a exceção já registrada na feature anterior.

## Requirement Coverage

| Requirement | Tasks |
| ----------- | ----- |
| BEST-01 | T4, T5 |
| BEST-02 | T2, T3, T4 |
| BEST-03 | T1 |
| BEST-04 | T5 |
| BEST-05 | T5 |
| BEST-06 | T5 |
| BEST-07 | T3, T4, T5 |
| BEST-08 | T1 |
| BEST-09 | T1 |
| BEST-10 | T4, T5 |
| BEST-11 | T2, T3 |
| BEST-12 | T1, T2 |
| BEST-13 | T4, T5 |
| BEST-14 | T5 |
| BEST-15 | T5 |
| BEST-16 | T2, T4 |
| BEST-17 | T5 |
| BEST-18 | T2 |
| BEST-19 | T1, T2 |
| BEST-20 | T5 |
| BEST-21 | T5 |
| BEST-22 | T1, T2 |

**Coverage:** 22 total, 22 mapped, 0 unmapped.
