# Busca e listagem de sessões: Validation

**Date**: 2026-10-15
**Spec**: `.specs/features/busca-sessoes/spec.md`
**Diff range**: backend `1744087^..e909163` (5 files, 916 insertions, 0 deletions); frontend (no git) `src/services/api/types.ts`, `src/services/api/index.ts`, `src/services/api/__tests__/api.spec.ts`, `src/views/sessoes/SessaoLookupView.vue`, `src/views/sessoes/__tests__/SessaoLookupView.spec.ts`
**Verifier**: independent sub-agent (author ≠ verifier), read-only over the real tree; mutations in scratch only

---

## Task Completion

| Task | Status | Notes |
| ---- | ------ | ----- |
| T1 | ✅ Done | Service query + 14 integration tests (verified independently below) |
| T2 | ✅ Done | Collection endpoint + 19 test cases (verified independently below) |
| T3 | ✅ Done | `.http` example with 9 params, bearer, after create example (`estoqueVegetal.http:73-75`) |
| T4 | ✅ Done | Typed client + 2 unit tests |
| T5 | ✅ Done | View rewrite: 5 UUID tests → 10 listing tests (approved task definition; no other tests removed) |
| T6 | ✅ Done | Fix 1: `List_combines_exact_date_with_range` estendida com semente 10/05 (casa `data`, viola intervalo) + asserção de vazio (commit `e909163`, 11 inserções); M3 re-morto |

---

## Spec-Anchored Acceptance Criteria

| Criterion (WHEN X THEN Y) | Spec-defined outcome | `file:line` + assertion | Result |
| ------------------------- | -------------------- | ----------------------- | ------ |
| BSES-01 WHEN abrir `/sessoes/consultar` THEN solicitar página 1, 20 itens, sem filtros | `listSessoes({page:1, pageSize:20})` sem filtros | `src/views/sessoes/__tests__/SessaoLookupView.spec.ts:57` - `expect(listSessoes).toHaveBeenCalledExactlyOnceWith({ page: 1, pageSize: 20 })`; rota em `src/router/index.ts:27`; blank filters omitidos em `src/services/api/__tests__/api.spec.ts:148-151` | ✅ |
| BSES-02 WHEN `GET /api/v1/sessoes` autenticado THEN `200` com `items`,`page`,`pageSize`,`totalCount`,`totalPages` e item com 11 campos | 200 + envelope completo + resumo de 11 campos | `tests/EstoqueVegetal.Api.Tests/Sessoes/ListSessaoEndpointTests.cs:29-47` - `Assert.Equal(HttpStatusCode.OK…)` + `payload.Page/PageSize/TotalCount/TotalPages` + asserção de `item.Id/Sessao/Data("2026-10-15")/TipoSessao/Dirigente/MestreAssistente/QuantidadeFiltradaLitros(10m)/QuantidadeConsumidaLitros(7.5m)/SaldoLitros(2.5m)/Copos(30)/CriadoEm` | ✅ |
| BSES-03 Ordem `data` DESC, `criadoEm` DESC, `id` DESC | Ordem determinística exata | `tests/EstoqueVegetal.Api.Tests/Sessoes/SessaoListServiceTests.cs:31-33` - `Assert.Equal([sameDayLater.Id, sameDayEarlier.Id], …)` (data+criadoEm) e `:56` - `Assert.Equal([higherId.Id, lowerId.Id], …)` (desempate por id) | ✅ |
| BSES-04 WHILE viewport ≥768px THEN tabela com 11 colunas | Tabela semântica com identificador…criado em | `src/views/sessoes/__tests__/SessaoLookupView.spec.ts:65-77` - `tagName).toBe('TABLE')` + asserções dos 11 valores na linha (`first.id`, `formatDate(data)`, nomes, `10 L`, `7,5 L`, `2,5 L`, `30`, `formatDateTime(criadoEm)`); cabeçalhos em `SessaoLookupView.vue:164-176` | ✅ |
| BSES-05 WHILE viewport <768px THEN cards de uma coluna sem rolagem horizontal | Cards com os mesmos dados, coluna única | `src/views/sessoes/__tests__/SessaoLookupView.spec.ts:84-88` - sem tabela + card com os 11 valores; `src/__tests__/responsive.spec.ts:72-74` - `data-layout` = `single-column` a 375px. Geometria real/overflow = UAT manual por regra do projeto (AD-001, `AGENTS.md` frontend) | ✅ |
| BSES-06 IF página sem itens THEN estado vazio `Nenhuma sessão encontrada` sem erro | Empty state sem alerta de erro | `src/views/sessoes/__tests__/SessaoLookupView.spec.ts:211-212` - `toContain('Nenhuma sessão encontrada')` + `lookup-error).exists()).toBe(false)` | ✅ |
| BSES-07 WHEN Buscar THEN enviar os 7 filtros não vazios aparados e voltar à página 1 | Query com valores trimados + page 1 | `src/views/sessoes/__tests__/SessaoLookupView.spec.ts:105-108` - `toHaveBeenCalledExactlyOnceWith({sessao:'Aurora',…,data:'2026-10-15',…,page:1,pageSize:20})`; serialização/percent-encoding em `api.spec.ts:127-130` | ✅ |
| BSES-08 WHEN filtro textual THEN contém, caixa indiferente | ILike contains com contrexemplo | `SessaoListServiceTests.cs:66-69` (`"ÃO AUR"` → só "Sessão Aurora", acento preservado) e `:79`, `:92`, `:105` para tipo/dirigente/assistente, cada um com contraexemplo | ✅ |
| BSES-09 WHEN ≥2 filtros THEN AND | Somente registros que atendem a todos | `SessaoListServiceTests.cs:125-131` (texto+data com 2 contraexemplos) e `ListSessaoEndpointTests.cs:66-74` (todos os filtros combinados) | ✅ |
| BSES-10 WHEN `data` THEN igualdade exata | Só a data informada | `SessaoListServiceTests.cs:145-148` - `Assert.Collection` com contraexemplos dia antes/dia depois | ✅ |
| BSES-11 WHEN limites de intervalo THEN inclusivos; IF inicial > final THEN `400 problem+json` apontando `dataInicial` | `>=` inicial, `<=` final; 400 em `dataInicial` | Inclusivo: `SessaoListServiceTests.cs:164-172` (bounds 10/10 e 10/20 incluídos; 10/9 e 10/21 excluídos) e `:183-187` (bounds isolados); invertido: `ListSessaoEndpointTests.cs:181-184` - `AssertValidationErrorAsync(response, "dataInicial")` (400 + `application/problem+json` + chave `dataInicial`, `:249-256`) | ✅ |
| BSES-12 WHEN Limpar filtros THEN esvaziar os 7 campos e página 1 sem filtros | Campos vazios + `{page:1,pageSize:20}` | `SessaoLookupView.spec.ts:127-130` - 7 inputs `value ''` + `toHaveBeenCalledExactlyOnceWith({ page: 1, pageSize: 20 })` | ✅ |
| BSES-13 IF limites de tamanho/página violados THEN `400 problem+json` com erro no parâmetro | 400 + campo associado | `ListSessaoEndpointTests.cs:131-144` (page 0/-1, pageSize 0/101) e `:146-159` (sessao 101, tipoSessao 101, dirigente 201, mestreAssistente 201), cada um `AssertValidationErrorAsync(response, parameter)` | ✅ |
| BSES-14 IF filtro só espaços THEN tratado como ausente | Sem aplicar o filtro | `SessaoListServiceTests.cs:219-227` (`"   "`, `"\t"` → TotalCount 2) e `ListSessaoEndpointTests.cs:88-94` (percent-encoded `%20`) | ✅ |
| BSES-15 IF data fora de `yyyy-MM-dd` THEN `400 problem+json` no parâmetro correspondente | 400 + campo associado | `ListSessaoEndpointTests.cs:161-173` - `[InlineData("data","15-10-2026")]`, `("dataInicial","2026/10/15")`, `("dataFinal","october")` → `AssertValidationErrorAsync(response, parameter)` | ✅ |
| BSES-16 WHEN páginas adjacentes THEN Anterior/Próxima preservando filtros aplicados | Navegação usa filtros aplicados, não o rascunho | `SessaoLookupView.spec.ts:144-158` - após alterar o rascunho não aplicado, `next-page` → `{dirigente:'João', data:'2026-10-15', page:2}` e `previous-page` → `page:1` (exatamente uma chamada cada) | ✅ |
| BSES-17 WHILE pendente THEN desabilitar 4 ações e exibir `Consultando sessões…` | 4 botões disabled + texto | `SessaoLookupView.spec.ts:183-186` - `toContain('Consultando sessões')` + `disabled` definido em `lookup-session`,`clear-filters`,`previous-page`,`next-page` | ✅ |
| BSES-18 IF falha THEN remover resultados obsoletos, mensagem acionável, manter filtros | Sem itens antigos + erro + filtro preservado + retry habilitado | `SessaoLookupView.spec.ts:202-205` - `[data-session-id]).exists()).toBe(false)`, `toContain('Serviço indisponível.')`, input ainda `João`, botão habilitado | ✅ |
| BSES-19 IF sem bearer válido THEN `401` e fluxo global de encerramento | 401 backend + onUnauthorized global | `ListSessaoEndpointTests.cs:193-195` - `Assert.Equal(HttpStatusCode.Unauthorized…)`; fluxo global do wrapper em `api.spec.ts:170-171` - `rejects.toBeInstanceOf(ApiError)` + `onUnauthorized` chamado (`listSessoes` usa o wrapper autenticado, `src/services/api/index.ts:27`) | ✅ |
| BSES-20 WHEN primeira/última página THEN desabilitar Anterior/Próxima | Limite correto por extremo | `SessaoLookupView.spec.ts:165-173` - página 1/2: `previous-page` disabled, `next-page` habilitado; página 2/2: inverso | ✅ |
| BSES-21 `GET /api/v1/sessoes/{id}` mantém contrato individual com `vegetal` | 200 + array `vegetal` preservado | `ListSessaoEndpointTests.cs:205-213` - 200 + `payload.Id` + `Assert.Single(payload.Vegetal)` com `estoqueId` e `VolumeLitros 10m` | ✅ |
| BSES-22 WHEN page > totalPages THEN `200` com `items` vazio e metadados calculados | 200, vazio, metadados da coleção | `ListSessaoEndpointTests.cs:120-128` - 200, `Empty(Items)`, `Page 2`, `TotalCount 1`, `TotalPages 1`; também `SessaoListServiceTests.cs:251-256` | ✅ |
| BSES-23 IF duas buscas enquanto pendente THEN somente a primeira requisição | Uma única chamada | `SessaoLookupView.spec.ts:187-188` - submit durante pendente → `expect(listSessoes).toHaveBeenCalledOnce()` (guarda `if (pending.value) return`, `SessaoLookupView.vue:32`) | ✅ |
| BSES-24 WHEN coleção vazia THEN `totalCount` 0 e `totalPages` 0 | Ambos zero | `ListSessaoEndpointTests.cs:103-110` - `Empty(Items)`, `TotalCount 0`, `TotalPages 0` | ✅ |
| BSES-25 WHEN `data` + limite do intervalo THEN as duas condições com `E` | Ambos os predicados aplicados simultaneamente | `SessaoListServiceTests.cs:202-218` - (a) data 10/15 + intervalo 10/10..10/20 exclui sessão de 10/16 (casaria o intervalo, não a data); (b) Fix 1/T6 (`e909163`): semente `outsideRange` 10/05 (`:195`) + segunda consulta `data=2026-10-05, dataInicial=2026-10-10, dataFinal=2026-10-20` (`:211-215`) → `Assert.Empty(exactOutsideRange.Items)` + `TotalCount 0` (`:217-218`) — sessão que casa `data` e viola o intervalo é excluída (desfecho E da spec); mutante M3 re-injetado morreu nessa asserção | ✅ |
| BSES-26 IF `%`, `_`, `\` THEN caracteres literais | Escape preservado na comparação | `SessaoListServiceTests.cs:234-242` - filtro `@"%_\"` casa apenas `"Mestre 100%_\final"`, exclui `"Mestre 100X qualquer final"` | ✅ |

**Status**: ✅ No gaps — 26/26 ACs cobertos com desfecho casado com a spec (BSES-25 fechado na iteração 2 via Fix 1/T6, commit `e909163`).

---

## Discrimination Sensor

| Mutation | File:line | Description | Killed? |
| -------- | --------- | ----------- | ------- |
| M1 | `Features/Sessoes/SessaoService.cs:225` (scratch) | `OrderByDescending(item => item.Data)` → `OrderBy` (ordem crescente) | ✅ Killed - `List_orders_by_data_desc_then_criadoem_desc_and_paginates` falhou (80/81) |
| M2 | `Features/Sessoes/SessaoEndpoints.cs:303` (scratch) | default `pageSize ?? 20` → `?? 10` | ✅ Killed - `List_returns_default_page_envelope_and_summary_items` falhou (Expected 20, Actual 10) |
| M3 | `Features/Sessoes/SessaoService.cs:209-217` (scratch) | `if (dataInicial is not null)` → `if (data is null && dataInicial is not null)` (idem `dataFinal`) — intervalo ignorado quando `data` presente | ✅ Killed (re-kill iteração 2) - iteração 1: sobreviveu 81/81 → fix task T6; iteração 2: re-injetado em worktree `/tmp/opencode/verify-sessoes-2` @ `e909163` → `List_combines_exact_date_with_range` FALHOU (`Assert.Empty() Failure: Collection was not empty`, item vazado `Data = 10/5/2026`, falha em `SessaoListServiceTests.cs:217`; 13/14 verdes) |
| M4 | `src/views/sessoes/SessaoLookupView.vue:31` (real, restaurado) | `filters = appliedFilters.value` → `filters: Filters = {}` (paginação perde filtros) | ✅ Killed - `keeps applied filters while navigating even if the draft changes` falhou (27/28) |

**Sensor depth**: lightweight (3 alvos sugeridos + 1 sonda dirigida a BSES-25)
**Result**: 4/4 killed - ✅ PASS (M3 sobreviveu na iteração 1; morto na iteração 2 após Fix 1/T6)

**Isolation**: backend via `git worktree add /tmp/opencode/verify-sessoes HEAD` → `git worktree remove --force`; `git status --porcelain` antes/depois idêntico (vazio). Frontend via cópia dos 2 arquivos para `/tmp/opencode`, mutação, execução, restauração por `cp` (diff byte-idêntico pós-restauração) e suíte completa re-executada (132/132). Árvore real inalterada ao final. Iteração 2: backend via `git worktree add /tmp/opencode/verify-sessoes-2 HEAD` (HEAD = `e909163`, inclui o teste corrigido commitado) → mesma mutação M3 → `dotnet test --filter "FullyQualifiedName~SessaoListServiceTests"` (1 falha esperada) → `git worktree remove --force`; `git status --porcelain` vazio antes/depois; nenhum arquivo frontend tocado.

---

## Interactive UAT Results (if performed)

Not performed — fluxo majoritariamente backend/contrato; geometria/overflow/contraste permanecem UAT manual por AD-001 (`AGENTS.md` frontend, `tasks.md:27`), fora deste gate.

---

## Code Quality

| Principle | Status |
| --------- | ------ |
| Minimum code (no features beyond what was asked) | ✅ consulta + endpoint + cliente + view; sem edição/exclusão/ordenável (out of scope respeitado) |
| No abstractions for single-use code | ✅ `PagedResult<T>` reutilizado; `ContainsPattern` replicado localmente (decisão D3 documentada) |
| No unnecessary "flexibility" | ✅ ordem fixa, sem sort param, sem projeção `fields` |
| Surgical changes / only touched files required | ✅ diff backend: 5 arquivos, 905 inserções, 0 exclusões; frontend: 5 arquivos listados |
| Didn't "improve" unrelated code | ✅ `GET /{id}`, `CreateAsync` e `getSessao` intocados; `isUuid` permanece em `forms.ts` para o cadastro |
| Matches existing patterns/style | ✅ espelha `EstoqueLiquido` (ILike+escape, envelope, ValidationProblem, `WithName`, `AsNoTracking`, Testcontainers); view segue `EstoqueLookupView` |
| Would senior engineer approve? | ✅ handlers finos, validação no limite HTTP, regra no serviço, `CancellationToken` propagado |
| Tests map to ACs and are non-shallow | ✅ spot-check BSES-11: bounds inclusivos + invertido 400 `dataInicial` com contraexemplos |
| Spec-anchored outcome check | ✅ 26/26 — BSES-25 com discriminação empírica (M3 morto na iteração 2) |
| Per-layer Coverage Expectation (domain 1:1; routes happy+edge+error) | ✅ serviço 1:1 com BSES-03/08/09/10/11/14/22/25/26; endpoint cobre happy, edge (vazio, além do fim, espaços, curingas) e erro (400 x7, 401, invertido) |
| Every test maps to a spec requirement - no unclaimed tests | ✅ 14 service + 19 endpoint + 2 api + 10 view + contratos pré-existentes (responsive/a11y) todos rastreáveis |
| Documented guidelines followed: `AGENTS.md` backend, `AGENTS.md` frontend, `.specs/STATE.md` (AD-001) | ✅ paginação obrigatória, Problem Details RFC 9457, testes de integração de contrato; Vitest+VTU sem E2E, a11y no DOM, geometria em UAT manual |

---

## Edge Cases

- [x] BSES-22 (página além do fim): Handled - `ListSessaoEndpointTests.cs:114-129`, `SessaoListServiceTests.cs:246-257`
- [x] BSES-23 (busca duplicada pendente): Handled - `SessaoLookupView.spec.ts:176-192`
- [x] BSES-24 (coleção vazia, zeros): Handled - `ListSessaoEndpointTests.cs:98-111`
- [x] BSES-25 (data + intervalo com E): Handled - `SessaoListServiceTests.cs:190-219` cobre ambas as direções da conjunção (10/16 dentro do intervalo mas ≠ `data`; 10/05 = `data` mas fora do intervalo → `Assert.Empty` + `TotalCount 0`); mutante M3 morto na re-injeção
- [x] BSES-26 (`%`, `_`, `\` literais): Handled - `SessaoListServiceTests.cs:231-243`

---

## Gate Check

- **Gate command**: backend `dotnet build estoqueVegetal.slnx --no-restore && dotnet test estoqueVegetal.slnx`; frontend `npm run type-check && npm run test:unit -- --run` (+ `npm run lint`, `npm run build`)
- **Result**: backend 177 passed, 0 failed, 0 skipped (build 0 warnings) — re-executado na iteração 2 pós-`e909163`; frontend 132 passed (18 arquivos), type-check ✅, lint ✅, build ✅ — evidência da iteração 1 mantida: nenhum arquivo frontend alterado desde então (fix commit `e909163` toca somente `SessaoListServiceTests.cs`)
- **Test count before feature**: backend 144; frontend 125 (registrado em `.specs/STATE.md:18`)
- **Test count after feature**: backend 177; frontend 132
- **Delta**: backend +33 (14 service + 19 endpoint; git diff confirma 0 exclusões); frontend +7 líquido (+2 api, −5 UUID +10 listagem, substituição aprovada na própria T5; nenhuma outra remoção — suítes pré-existentes intactas, 18 arquivos verdes)
- **Skipped tests**: none
- **Failures**: none

---

## Fix Plans (if issues found)

### Fix 1: Discriminar a combinação `data` ∧ intervalo (BSES-25) — ✅ Applied & Verified (iteração 2, T6, commit `e909163`)

- **Status final**: aplicado e verificado — teste estendido conforme o plano (semente `data: 2026-10-05` em `SessaoListServiceTests.cs:195`; segunda consulta `:211-215`; `Assert.Empty` + `TotalCount 0` em `:217-218`); quick gate verde; mutante M3 re-injetado em scratch e **morto** (`Assert.Empty() Failure` em `:217`); BSES-25 → `Verified`; gates completos verdes (backend 177 re-executado; frontend inalterado).

- **Root cause**: `List_combines_exact_date_with_range` (`SessaoListServiceTests.cs:191-208`) semeia apenas sessão que viola `data` dentro do intervalo; não existe semente que satisfaça `data` e viole `dataInicial`/`dataFinal`. Uma regressão que descarte o intervalo quando `data` está presente não é detectada — confirmado empiricamente (mutante M3: 81/81 verdes). A implementação atual está correta (`SessaoService.cs:204-217` aplica os três predicados com `E`); a lacuna é de força de teste.
- **Fix task**:
  - **What**: em `tests/EstoqueVegetal.Api.Tests/Sessoes/SessaoListServiceTests.cs`, estender `List_combines_exact_date_with_range` com uma sessão `data: new DateOnly(2026, 10, 5)` e uma segunda consulta `data: 2026-10-05, dataInicial: 2026-10-10, dataFinal: 2026-10-20` afirmando `Assert.Empty(result.Items)` e `Assert.Equal(0, result.TotalCount)` (desfecho espec da conjunção: vazio). Opcionalmente o mesmo cenário no endpoint (`ListSessaoEndpointTests.cs`) com `200` + `totalCount 0`.
  - **Where**: `tests/EstoqueVegetal.Api.Tests/Sessoes/SessaoListServiceTests.cs` (e opcionalmente `ListSessaoEndpointTests.cs`)
  - **Verify**: quick backend gate (`dotnet test estoqueVegetal.slnx --filter "FullyQualifiedName~Sessoes"`) verde; re-injetar o mutante M3 em scratch e confirmar que agora ele morre.
  - **Done when**: mutante M3 morto; BSES-25 re-verificado como `Verified`; gates completos verdes.
- **Priority**: Major (AC MVP sem garantia empírica de regressão; sem defeito visível ao usuário hoje)

---

## Requirement Traceability Update

| Requirement | Previous Status | New Status |
| ----------- | --------------- | ---------- |
| BSES-01 | Pending | ✅ Verified |
| BSES-02 | Implementing | ✅ Verified |
| BSES-03 | Implementing | ✅ Verified |
| BSES-04 | Implementing | ✅ Verified |
| BSES-05 | Implementing | ✅ Verified |
| BSES-06 | Implementing | ✅ Verified |
| BSES-07 | Implementing | ✅ Verified |
| BSES-08 | Implementing | ✅ Verified |
| BSES-09 | Implementing | ✅ Verified |
| BSES-10 | Implementing | ✅ Verified |
| BSES-11 | Implementing | ✅ Verified |
| BSES-12 | Implementing | ✅ Verified |
| BSES-13 | Implementing | ✅ Verified |
| BSES-14 | Implementing | ✅ Verified |
| BSES-15 | Implementing | ✅ Verified |
| BSES-16 | Implementing | ✅ Verified |
| BSES-17 | Implementing | ✅ Verified |
| BSES-18 | Implementing | ✅ Verified |
| BSES-19 | Implementing | ✅ Verified |
| BSES-20 | Implementing | ✅ Verified |
| BSES-21 | Implementing | ✅ Verified |
| BSES-22 | Implementing | ✅ Verified |
| BSES-23 | Implementing | ✅ Verified |
| BSES-24 | Implementing | ✅ Verified |
| BSES-25 | Implementing | ✅ Verified |
| BSES-26 | Implementing | ✅ Verified |

---

## Summary

**Overall**: ✅ Ready (iteração 2 — única lacuna da iteração 1 fechada por Fix 1/T6; implementação correta e agora empiricamente discriminada)

**Spec-anchored check**: 26/26 ACs matched spec outcome | 0 gaps (BSES-25 verificado com mutante morto)
**Sensor**: 4/4 mutations killed (M3 re-morto na iteração 2)
**Gate**: backend 177 passed (re-executado na iteração 2), frontend 132 passed (iteração 1; nenhum arquivo frontend alterado desde então)

**What works**: coleção paginada autenticada com envelope e resumo de 11 campos; ordenação determinística (data/criadoEm/id DESC); 4 filtros textuais ILike caixa-indiferente com escape de curingas; data exata e intervalo inclusivo com validação de formato e inversão; paginação 1..100 com defaults 1/20; compatibilidade do GET por UUID com `vegetal`; view com tabela desktop, cards compactos, 7 filtros aparados, navegação preservando filtros aplicados, estados loading/vazio/erro e bloqueio de duplicidade; contas de teste batem com as baselines sem remoções não justificadas.

**Issues found**: Fix 1 (BSES-25) — **resolvida na iteração 2** (T6, commit `e909163`): `List_combines_exact_date_with_range` agora semeia sessão 10/05 (casa `data`, viola o intervalo) e afirma conjunto vazio; mutante M3 morto na re-injeção. Sem defeito de implementação — o código aplica as três condições com `E` (`SessaoService.cs:204-217`).

**Next steps**: none — Fix 1 aplicada e verificada; BSES-25 → `Verified`; 26/26 ACs verificados; feature pronta para fechamento.
