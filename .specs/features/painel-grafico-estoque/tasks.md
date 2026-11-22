# Gráfico de Estoque no Painel (Frontend) Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, adequacy review, Verifier, discrimination sensor).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: none (componente filho `EstoqueChart.vue` + integração no `DashboardView`)
**Status**: ✅ Complete

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: `AGENTS.md` (Vitest + Vue Test Utils apenas; sem canvas em jsdom → stub do gráfico; a11y no DOM), suítes existentes em `src/**/__tests__`.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| API service (`getEstoqueResumo`) | unit (fetch mockado) | Contrato da requisição autenticada + retorno tipado + erro | `src/services/api/__tests__/resume.spec.ts` | `npx vitest run` |
| Componente de gráfico (`EstoqueChart.vue`) | unit (stub do `Bar`) | Labels/dados passados, formatação pt-BR, `role="img"`/`aria-label`, zeros | `src/views/__tests__/EstoqueChart.spec.ts` | `npx vitest run` |
| Integração do painel (`DashboardView`) | unit (componente) | Busca na montagem, loading, erro+retry, zero, ações rápidas preservadas, guarda de requestId | `src/views/__tests__/DashboardView.spec.ts` | `npx vitest run` |

## Gate Check Commands

> Generated from codebase - confirm before Execute.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | Tarefas com testes unitários | `npx vitest run` |
| Build | Fechamento | `npm run build && npm run lint && npx vitest run` |

---

## Execution Plan

### Phase 1: Serviço, gráfico e painel

```
T1 → T2 → T3
```

---

## Task Breakdown

### T1: Dependências e serviço `getEstoqueResumo`

**What**: Instalar `chart.js` + `vue-chartjs`; adicionar tipos `EstoqueResumo` e a função `getEstoqueResumo` que chama `GET /api/v1/estoques-liquidos/resumo` autenticado.
**Where**: `src/services/api/index.ts`
**Depends on**: None
**Reuses**: `src/services/api/http.ts` (`request` autenticado), padrão de `src/services/api/__tests__/users.spec.ts`
**Requirement**: URES-01

**Tools**:

- MCP: serena, context7 (API atual do vue-chartjs para Vue 3)
- Skill: NONE

**Done when**:

- [ ] `chart.js` e `vue-chartjs` no `package.json` com versões compatíveis com Vue 3.5
- [ ] `getEstoqueResumo()` faz GET autenticado e retorna tipo `EstoqueResumo` completo
- [ ] Testes com fetch mockado: rota/método/Authorization, retorno tipado, propagação de `ApiError`
- [ ] Gate quick passa

**Tests**: unit
**Gate**: quick

**Commit**: `feat(dashboard): add stock summary api service and chart deps`

**Status**: ✅ Complete

---

### T2: Componente `EstoqueChart`

**What**: Criar `EstoqueChart.vue` que recebe `EstoqueResumo`, renderiza `Bar` do vue-chartjs (labels Preparações/Saldos/Total, valores em litros) e bloco de texto visível com valores formatados pt-BR (`10 L`, `1,5 L`, `1,234 L` sem trailing zeros) e contagens de registros, com `role="img"` + `aria-label` resumido e estado zero ("Nenhum estoque registrado ainda.").
**Where**: `src/views/EstoqueChart.vue`
**Depends on**: T1
**Reuses**: variáveis de estilo do app (`--ev-*`), padrões de teste com stubs de `UsersView.spec.ts`
**Requirement**: URES-02, URES-03, URES-06

**Tools**:

- MCP: serena, context7
- Skill: NONE

**Done when**:

- [ ] `Bar` recebe labels exatas `['Preparações', 'Saldos', 'Total']` e dados `[preparacoesLitros, saldoLitros, totalLitros]` do resumo recebido
- [ ] Texto visível exibe os três valores formatados pt-BR até 3 casas + contagens de registros
- [ ] Container com `role="img"` e `aria-label` contendo os três valores (verificável no DOM)
- [ ] Resumo zerado → mensagem "Nenhum estoque registrado ainda." e barras zeradas
- [ ] Testes cobrem: dados/labels, formatação, a11y, zero (stub do `Bar`)
- [ ] Gate quick passa

**Tests**: unit
**Gate**: quick

**Commit**: `feat(dashboard): add stock volume chart component`

**Status**: ✅ Complete

---

### T3: Integração no painel com estados de carregamento e erro

**What**: Integrar `EstoqueChart` no `DashboardView` como seção "Visão de estoque": busca do resumo na montagem (guarda por requestId contra resposta tardia/unmount), loading com `role="status"`, erro com mensagem + botão de nova tentativa que refaz a busca sem duplicar chamadas concorrentes, preservando as ações rápidas.
**Where**: `src/views/DashboardView.vue`
**Depends on**: T2
**Reuses**: padrão `requestId` de `UsersView.vue`, mensagens de erro de `LoginView.vue`
**Requirement**: URES-01, URES-04, URES-05, URES-07

**Tools**:

- MCP: serena
- Skill: NONE

**Done when**:

- [ ] Painel autenticado busca o resumo na montagem e renderiza a seção com o gráfico
- [ ] Ações rápidas permanecem intactas (testes existentes do DashboardView continuam verdes)
- [ ] Loading com `role="status"`; erro com retry; zero renderiza gráfico zerado + mensagem
- [ ] Resposta tardia após unmount/retry é ignorada (requestId)
- [ ] Testes cobrem montagem, loading, erro, retry sem duplicação, zero, preservação das ações
- [ ] Gate build passa

**Tests**: unit
**Gate**: build

**Commit**: `feat(dashboard): show stock summary chart on home`

**Status**: ✅ Complete

---

## Phase Execution Map

```
Phase 1:  T1 ------→ T2 ------→ T3
```

## Task Granularity Check

| Task | Scope | Status |
| ---- | ----- | ------ |
| T1: deps + service | 2 deps + 1 função | ✅ Granular |
| T2: EstoqueChart | 1 componente | ✅ Granular |
| T3: integração painel | 1 view existente | ✅ Granular |

## Diagram-Definition Cross-Check

| Task | Depends On (task body) | Diagram Shows | Status |
| ---- | ---------------------- | ------------- | ------ |
| T1 | None | T1 (início) | ✅ Match |
| T2 | T1 | T1 → T2 | ✅ Match |
| T3 | T2 | T2 → T3 | ✅ Match |

## Test Co-location Validation

| Task | Code Layer Created/Modified | Matrix Requires | Task Says | Status |
| ---- | --------------------------- | --------------- | --------- | ------ |
| T1 | API service | unit | unit | ✅ OK |
| T2 | Componente | unit | unit | ✅ OK |
| T3 | View | unit | unit | ✅ OK |
