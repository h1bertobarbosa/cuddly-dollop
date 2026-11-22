# Busca e listagem de sessões: tarefas

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, adequacy review, Verifier, discrimination sensor).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

**Design:** `.specs/features/busca-sessoes/design.md`
**Spec:** `.specs/features/busca-sessoes/spec.md`
**Status:** Fix T6 complete (Verifier iteration 2 pending)

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec. Guidelines found: frontend `AGENTS.md`, backend `AGENTS.md`, `.specs/STATE.md` (ambos), `package.json`, `vitest.config.ts`, `estoqueVegetal.csproj` e `tests/EstoqueVegetal.Api.Tests/EstoqueVegetal.Api.Tests.csproj`. Samples: `EstoqueLiquidoListServiceTests.cs`, `ListEstoqueLiquidoEndpointTests.cs`, `SessaoTestHelpers.cs`, `api.spec.ts`, `SessaoLookupView.spec.ts`, `EstoqueLookupView.spec.ts`, `responsive.spec.ts`.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Backend query/service | integration | Ordem (data/criadoEm/id), paginação, cada filtro textual isolado, combinação `E`, datas exata e intervalo, espaços, caixa indiferente e curingas literais contra PostgreSQL real | `tests/EstoqueVegetal.Api.Tests/Sessoes/*.cs` | `dotnet test estoqueVegetal.slnx` |
| Backend Minimal API endpoint | integration | Rota autenticada, envelope e contrato do item resumo, padrões, limites e formatos inválidos, intervalo invertido, coleção vazia, página além do fim, 401 e compatibilidade do GET por UUID | `tests/EstoqueVegetal.Api.Tests/Sessoes/*.cs` | `dotnet test estoqueVegetal.slnx` |
| Backend HTTP examples | none | Build e verificação manual de coerência com o contrato | `estoqueVegetal.http` | build gate only |
| Frontend API service | unit | Serialização de página, tamanho e dos sete filtros; omissão de filtros vazios; bearer e decodificação do envelope pelo wrapper existente | `src/services/api/__tests__/*.spec.ts` | `npm run test:unit -- --run` |
| Frontend session lookup view | component integration | Carga inicial, busca, limpeza dos sete campos, paginação bidirecional com filtros, loading, vazio, erro, bloqueio de duplicidade e formatos pt-BR | `src/views/sessoes/__tests__/*.spec.ts` | `npm run test:unit -- --run` |
| Frontend responsive/accessibility contract | component integration | Tabela em viewport desktop, cards em 375 px, controles rotulados e ausência de requisito de UUID | `src/__tests__/*.spec.ts` | `npm run test:unit -- --run` |
| Types, CSS and documentation | none | Type-check, lint, build e validação estrutural da spec | - | build gate only |

Não serão adicionados Playwright, Cypress, Selenium ou testes E2E/browser. A geometria real, o overflow e o contraste calculado permanecem em UAT manual conforme AD-001 do frontend.

## Gate Check Commands

> Generated from the backend solution, frontend package scripts and TLC validation scripts.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick backend | Após alteração focada no backend | `dotnet test estoqueVegetal.slnx --filter "FullyQualifiedName~Sessoes"` em `../estoqueVegetal` |
| Full backend | Após endpoint ou documentação de contrato | `dotnet build estoqueVegetal.slnx --no-restore && dotnet test estoqueVegetal.slnx` em `../estoqueVegetal` |
| Quick frontend | Após cliente HTTP ou view | `npm run test:unit -- --run` |
| Full frontend | Após integração da tela | `npm run type-check && npm run test:unit -- --run` |
| Build | Ao concluir a feature | backend: `dotnet format estoqueVegetal.slnx --verify-no-changes && dotnet build estoqueVegetal.slnx --no-restore && dotnet test estoqueVegetal.slnx`; frontend: `npm run lint && npm run build && npm run test:unit -- --run`; spec: `validate_spec.py` e `validate_tasks.py` |

## Execution Plan

As fases e suas tarefas executam sequencialmente. Após a última tarefa, o Verifier roda automaticamente; tarefas de correção são acrescentadas em fase própria se ele apontar lacunas.

### Phase 1: Backend contract

```text
T1 -> T2 -> T3
```

### Phase 2: Frontend integration

```text
T4 -> T5
```

## Task Breakdown

### Phase 1: Backend contract tasks

### T1: Implementar a consulta paginada no serviço de sessões ✅

**What:** Adicionar `SessaoService.ListAsync` com filtros textuais e de data, combinação `E`, ordenação determinística e metadados.
**Where:** `../estoqueVegetal/Features/Sessoes/`
**Depends on:** None
**Reuses:** `PagedResult<T>` de `Features/Estoque`, `AsNoTracking`, `EF.Functions.ILike`, `PostgresFixture` e helpers de teste de sessões.
**Requirement:** BSES-03, BSES-08, BSES-09, BSES-10, BSES-11, BSES-14, BSES-25, BSES-26

**Tools:**

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when:**

- [x] `ListAsync` aplica os quatro filtros textuais opcionais com `ILike` e escapa `%`, `_` e `\`.
- [x] `data` filtra igualdade exata; `dataInicial` e `dataFinal` aplicam limites inclusivos; todos os filtros combinam com `E`.
- [x] Ordem é `Data DESC`, `CriadoEm DESC`, `Id DESC`; `CountAsync`, `Skip` e `Take` produzem metadados corretos, inclusive página além do final.
- [x] Novos testes de integração do serviço passam contra PostgreSQL com cenários de mesma data (desempate), cada filtro isolado com contrexemplo, combinação `E`, espaços e curingas literais; nenhum teste existente é removido ou enfraquecido.
- [x] Quick backend gate passa.

**Post-gate adequacy:** PASS. Ordem e desempates: `SessaoListServiceTests.cs:15-52`; cada filtro textual isolado com contrexemplo: `:55-100`; combinação `E` texto+data: `:103-125`; data exata: `:128-141`; intervalo inclusivo e bounds isolados: `:144-183`; data exata + intervalo: `:186-201`; espaços como ausentes: `:204-218`; curingas literais: `:221-232`; página além do fim: `:235-245`. Evidências mapeiam BSES-03, BSES-08, BSES-09, BSES-10, BSES-11, BSES-14, BSES-25 e BSES-26. Quick gate: 62 testes Sessoes verdes (48 anteriores + 14 novos), nenhum teste removido. Correção durante o gate: a asserção de bounds isolados contradizia a própria spec (intervalo inclusivo) e foi corrigida para o desfecho definido em BSES-11.

**Tests:** integration
**Gate:** quick backend
**Commit:** `feat(sessoes): add paginated session query`

### T2: Expor o endpoint autenticado da coleção de sessões ✅

**What:** Adicionar `GET /api/v1/sessoes` com parsing explícito de datas, validação, envelope JSON de resumo e OpenAPI.
**Where:** `../estoqueVegetal/Features/Sessoes/`
**Depends on:** T1
**Reuses:** grupo de sessões, `RequireAuthorization`, Validation Problem Details e padrão de envelope de `PagedEstoqueLiquidoResponse`.
**Requirement:** BSES-02, BSES-11, BSES-13, BSES-15, BSES-19, BSES-21, BSES-22, BSES-24

**Tools:**

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when:**

- [x] Ausência de `page` e `pageSize` usa 1 e 20; página aceita `>= 1` e tamanho `1..100`.
- [x] `sessao`/`tipoSessao` aceitam no máximo 100 e `dirigente`/`mestreAssistente` no máximo 200 caracteres após `Trim`; só espaços é tratado como ausente.
- [x] Datas aceitas somente em `yyyy-MM-dd`; formato inválido retorna `400 application/problem+json` apontando o campo; `dataInicial > dataFinal` retorna `400` apontando `dataInicial`.
- [x] Sucesso retorna `items` (resumo com 11 campos), `page`, `pageSize`, `totalCount` e `totalPages`; requisição sem token retorna `401`.
- [x] `GET /api/v1/sessoes/{id}` permanece compatível e toda a suíte existente continua verde.
- [x] Full backend gate passa com build sem avisos.

**Post-gate adequacy:** PASS. Envelope e os 11 campos do resumo: `ListSessaoEndpointTests.cs:20-49`; todos os filtros combinados: `:51-76`; espaços como ausentes: `:79-95`; coleção vazia: `:98-111`; página além do fim: `:114-133`; paginação inválida: `:136-149`; filtros acima do limite: `:151-163`; datas fora de `yyyy-MM-dd`: `:165-174`; intervalo invertido apontando `dataInicial`: `:176-186`; 401 sem token: `:188-196`; contrato por UUID com `vegetal` preservado: `:199-219`. Evidências mapeiam BSES-02, BSES-11, BSES-13, BSES-15, BSES-19, BSES-21, BSES-22 e BSES-24. Full backend gate: 177 testes verdes (144 base + 14 de T1 + 19 novos), build sem avisos, nenhum teste removido. Correções durante o gate foram autorais (using ausente e assinatura de helper de seed), sem alterar asserções.

**Tests:** integration
**Gate:** full backend
**Commit:** `feat(api): expose paginated session collection`

### T3: Documentar a consulta da coleção de sessões ✅

**What:** Acrescentar um exemplo autenticado com os nove parâmetros de query ao arquivo HTTP do backend.
**Where:** `../estoqueVegetal/estoqueVegetal.http`
**Depends on:** T2
**Reuses:** variáveis de host, token e exemplos de sessão existentes.
**Requirement:** BSES-02, BSES-07, BSES-13

**Tools:**

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when:**

- [x] O exemplo usa o caminho da coleção e os nomes exatos dos nove query parameters com valores percent-encoded válidos.
- [x] O exemplo inclui bearer token e posicionamento após o exemplo de criação de sessão.
- [x] Full backend gate permanece verde sem exclusão de testes.

**Post-gate adequacy:** PASS. A matriz classifica documentação como `Tests: none`; o exemplo `### List and filter sessions` em `estoqueVegetal.http:73-75` usa os nove parâmetros (`sessao`, `tipoSessao`, `dirigente`, `mestreAssistente`, `data`, `dataInicial`, `dataFinal`, `page`, `pageSize`) com valores percent-encoded e bearer token. Build verde.

**Tests:** none (matrix: documentação usa build gate)
**Gate:** full backend
**Commit:** `docs(api): add session collection example`

### Phase 2: Frontend integration tasks

### T4: Implementar o cliente tipado da coleção de sessões ✅

**What:** Adicionar `SessaoResumo`, `SessaoSearchQuery` e a função `listSessoes` com query string explícita e filtros opcionais.
**Where:** `src/services/api/`
**Depends on:** T3
**Reuses:** `request<T>`, `PagedResult<T>`, `URLSearchParams` e testes de `fetch` existentes.
**Requirement:** BSES-01, BSES-02, BSES-07, BSES-12, BSES-16, BSES-19

**Tools:**

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when:**

- [x] `SessaoSearchQuery` expõe os sete filtros opcionais e `SessaoResumo` reflete o contrato de resumo do backend.
- [x] `listSessoes` sempre serializa `page` e `pageSize`, apara filtros e omite filtros vazios, inclusive datas.
- [x] A função usa o wrapper autenticado existente e não altera `getSessao`.
- [x] Novos testes unitários cobrem query completa e filtros vazios; nenhum teste existente é removido.
- [x] Quick frontend gate e type-check passam.

**Post-gate adequacy:** PASS. Query completa com os nove parâmetros aparados, percent-encoded, `page`/`pageSize` sempre presentes e bearer header: `api.spec.ts:110-132`; omissão de todos os filtros em branco, inclusive as três datas: `:134-152`. Evidências mapeiam BSES-01, BSES-02, BSES-07, BSES-12, BSES-16 e BSES-19; `getSessao` permanece coberto pelo teste existente. Quick gate: 127 testes (125 + 2 novos), type-check limpo, nenhum teste removido.

**Tests:** unit
**Gate:** quick frontend
**Commit:** N/A; `estoque-veg-app` não possui repositório Git.

### T5: Substituir a busca por UUID pela listagem filtrável de sessões ✅

**What:** Transformar `SessaoLookupView` em uma listagem Vuestic responsiva com sete filtros, paginação e estados operacionais completos.
**Where:** `src/views/sessoes/SessaoLookupView.vue` e `src/views/sessoes/__tests__/`
**Depends on:** T4
**Reuses:** `useCompactViewport`, formatadores `pt-BR` (`formatDate`, `formatLiters`, `formatDateTime`), estilos globais, `ApiError` e componentes Vuestic já instalados.
**Requirement:** BSES-01, BSES-04, BSES-05, BSES-06, BSES-07, BSES-12, BSES-16, BSES-17, BSES-18, BSES-20, BSES-23

**Tools:**

- MCP: NONE
- Skill: `frontend-design`, `tlc-spec-driven`

**Done when:**

- [x] Montagem carrega página 1 com 20 itens sem exigir UUID.
- [x] Buscar apara e aplica os sete filtros voltando à página 1; Limpar zera os sete campos e recarrega a página 1.
- [x] Anterior/Próxima preservam filtros aplicados e respeitam limites e estado pendente; ações durante consulta pendente não disparam nova requisição.
- [x] Desktop renderiza tabela semântica com os 11 campos e modo compacto renderiza cards com os mesmos campos e formatos pt-BR.
- [x] Loading, vazio `Nenhuma sessão encontrada` e falha possuem feedback acessível; falha limpa itens antigos e preserva filtros.
- [x] Os testes antigos de busca por UUID são substituídos pela suíte da listagem; os testes do serviço continuam cobrindo `getSessao`.
- [x] Contratos responsivos e de acessibilidade passam sem teste E2E; nenhum teste existente fora da view é removido.
- [x] Lint, type-check, build e full frontend gate passam.

**Post-gate adequacy:** PASS. Carga inicial sem UUID: `SessaoLookupView.spec.ts:54-58`; tabela desktop com os 11 campos e formatos pt-BR: `:61-77`; cards compactos com os mesmos campos: `:80-88`; sete filtros aparados com datas na página 1: `:91-108`; limpeza dos sete campos com reload sem filtros: `:111-130`; navegação bidirecional preservando filtros aplicados: `:133-158`; limites de Anterior/Próxima: `:161-173`; loading com quatro ações desabilitadas e bloqueio de duplicidade com contagem de chamadas: `:176-191`; falha limpando resultados obsoletos e preservando o filtro: `:194-205`; estado vazio sem erro: `:208-212`. Evidências mapeiam BSES-01, BSES-04, BSES-05, BSES-06, BSES-07, BSES-12, BSES-16, BSES-17, BSES-18, BSES-20 e BSES-23. Os 5 testes de UUID foram substituídos pelos 10 da listagem conforme a definição da tarefa; contratos responsivos e de acessibilidade continuam verdes. Full frontend gate: 132 testes (127 − 5 + 10), type-check, lint e build verdes.

**Tests:** component integration
**Gate:** full frontend
**Commit:** N/A; `estoque-veg-app` não possui repositório Git.

### Phase 3: Verification fix tasks

### T6: Discriminar a combinação data exata com intervalo ✅

**What:** Estender `List_combines_exact_date_with_range` com uma sessão que satisfaz `data` e viola o intervalo, e uma segunda consulta afirmando o resultado vazio da conjunção.
**Where:** `../estoqueVegetal/tests/EstoqueVegetal.Api.Tests/Sessoes/`
**Depends on:** T5
**Reuses:** cenário e helpers atuais de `SessaoListServiceTests`.
**Requirement:** BSES-25

**Tools:**

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when:**

- [x] O teste semeia sessão com `data = 2026-10-05` e consulta `data = 2026-10-05` com intervalo `2026-10-10..2026-10-20` afirmando `items` vazio e `totalCount` 0.
- [x] O mutante M3 (ignorar `dataInicial`/`dataFinal` quando `data` presente em `SessaoService.ListAsync`) morre ao re-injeção em worktree scratch.
- [x] Quick backend gate e full backend gate passam sem exclusão de testes.

**Post-gate adequacy:** PASS. Conjunção com desfecho vazio: `SessaoListServiceTests.cs` (`List_combines_exact_date_with_range`, segunda consulta com `Assert.Empty` e `TotalCount == 0`); mutante M3 re-injetado em worktree mata a suíte (1 falha esperada) e é removido com a árvore real preservada. Gates: 81 testes Sessoes e 177 totais verdes.

**Tests:** integration
**Gate:** full backend
**Commit:** `test(sessoes): kill range-ignoring conjunction mutant`

## Phase Execution Map

```text
Phase 1 -> Phase 2

Phase 1: T1 -> T2 -> T3
Phase 2: T4 -> T5
Phase 3: T6 (fix do Verifier)
```

## Task Granularity Check

| Task | Scope | Status |
| ---- | ----- | ------ |
| T1 | Um método de consulta e seus testes co-localizados por tarefa | ✅ Granular |
| T2 | Um endpoint e seus testes de contrato co-localizados por tarefa | ✅ Granular |
| T3 | Um exemplo de contrato HTTP | ✅ Granular |
| T4 | Uma função de cliente e seus tipos/testes diretos | ✅ Granular |
| T5 | Um componente de rota e seus testes diretos | ✅ Granular |

## Diagram-Definition Cross-Check

| Task | Depends On (task body) | Diagram Shows | Status |
| ---- | ---------------------- | ------------- | ------ |
| T1 | None | Início | ✅ Match |
| T2 | T1 | T1 -> T2 | ✅ Match |
| T3 | T2 | T2 -> T3 | ✅ Match |
| T4 | T3 | T3 -> T4 pela transição de fase | ✅ Match |
| T5 | T4 | T4 -> T5 | ✅ Match |

## Test Co-location Validation

| Task | Code Layer Created/Modified | Matrix Requires | Task Says | Status |
| ---- | --------------------------- | --------------- | --------- | ------ |
| T1 | Backend query/service | integration | integration | ✅ OK |
| T2 | Backend Minimal API endpoint | integration | integration | ✅ OK |
| T3 | Backend HTTP examples | none | none | ✅ OK |
| T4 | Frontend API service | unit | unit | ✅ OK |
| T5 | Frontend session lookup view and responsive contract | component integration | component integration | ✅ OK |

## Commit Protocol Exception

O repositório Git existe somente em `../estoqueVegetal`. T1, T2 e T3 terão commits atômicos convencionais no backend. Os arquivos T4, T5 e estes artefatos TLC pertencem a `estoque-veg-app`, que não possui `.git`; inicializar ou ampliar um repositório sem solicitação mudaria a estrutura do projeto. Para essas tarefas, os gates e o relatório de validação substituem o hash de commit, seguindo a exceção registrada na feature `busca-estoques`.

## Requirement Coverage

| Requirement | Tasks |
| ----------- | ----- |
| BSES-01 | T4, T5 |
| BSES-02 | T2, T3, T4 |
| BSES-03 | T1 |
| BSES-04 | T5 |
| BSES-05 | T5 |
| BSES-06 | T5 |
| BSES-07 | T3, T4, T5 |
| BSES-08 | T1 |
| BSES-09 | T1 |
| BSES-10 | T1 |
| BSES-11 | T1, T2 |
| BSES-12 | T4, T5 |
| BSES-13 | T2, T3 |
| BSES-14 | T1, T2 |
| BSES-15 | T2 |
| BSES-16 | T4, T5 |
| BSES-17 | T5 |
| BSES-18 | T5 |
| BSES-19 | T2, T4 |
| BSES-20 | T5 |
| BSES-21 | T2 |
| BSES-22 | T1, T2 |
| BSES-23 | T5 |
| BSES-24 | T2 |
| BSES-25 | T1, T6 |
| BSES-26 | T1 |

**Coverage:** 26 total, 26 mapped, 0 unmapped.
