# Cadastro Público de Contas (Frontend) Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, adequacy review, Verifier, discrimination sensor).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: none (padrões existentes: `LoginView.vue`, `UsersView.vue`, `services/api`)
**Status**: Done

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: `AGENTS.md` (Vitest + Vue Test Utils apenas; sem E2E; semântica de acessibilidade no DOM), suítes existentes em `src/**/__tests__` e `src/views/__tests__`.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| API service (`createAccount`) | unit (mock de fetch determinístico) | Contrato da requisição (rota, método, corpo, sem token) + mapeamento de erros | `src/services/api/__tests__/` | `npx vitest run` |
| View (`SignUpView`) | unit (componente) | Render, validação por campo, sucesso/redirect, erros 400/403/409/429/rede, a11y no DOM | `src/views/__tests__/SignUpView.spec.ts` | `npx vitest run` |
| Rota + integração login | unit (componente/router) | `publicOnly` redirect, mensagem e pré-preenchimento, link mútuo | `src/router/__tests__/`, `src/views/__tests__/LoginView.spec.ts` | `npx vitest run` |

## Gate Check Commands

> Generated from codebase - confirm before Execute.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | Após tarefas com testes unitários | `npx vitest run` |
| Full | Após tarefas que tocam router/views existentes | `npx vitest run` |
| Build | Fechamento de fase/feature | `npm run build && npm run lint && npx vitest run` |

---

## Execution Plan

Phases are ordered and run sequentially - each phase completes before the next begins, and tasks within a phase execute in order.

### Phase 1: Serviço e tela de cadastro

```
T1 → T2 → T3
```

---

## Task Breakdown

### F1: Guardar o trim do payload com stub de VaInput (UICAD-03 edge)

**What**: Stub comportamental de `VaInput` (type=text, capturando `type`/`maxlength` como props) nos testes de comportamento, com fixtures de organização/nome/e-mail contendo espaços nas bordas; manter setup real (vuestic) para o teste de a11y.
**Where**: `src/views/__tests__/SignUpView.spec.ts`
**Depends on**: None (Verifier gap 1 — mutações F1/F4 sobreviveram)
**Requirement**: UICAD-03

**Done when**:

- [ ] Teste de sucesso usa fixtures com espaços nas bordas e exige payload trimado
- [ ] Mutações F1 (sem trim de e-mail) e F4 (sem trim de org/nome) mortas em scratch
- [ ] Gate quick verde

**Tests**: unit
**Gate**: quick

**Status**: ✅ Complete

### F2: Cobrir limites >320 e >128 na validação cliente (UICAD-03)

**What**: Duas linhas novas no `it.each` de validação (e-mail 321 chars, senha 129 chars).
**Where**: `src/views/__tests__/SignUpView.spec.ts`
**Depends on**: F1
**Requirement**: UICAD-03

**Tests**: unit
**Gate**: quick

**Status**: ✅ Complete

### T1: Serviço de API `createAccount`

**What**: Adicionar tipos (`CreateAccountInput`, `AccountCreated`) e a função `createAccount` que envia `POST /api/v1/contas` sem token de autenticação, com trim de e-mail/nome/organização no ponto de chamada documentado.
**Where**: `src/services/api/index.ts`
**Depends on**: None
**Reuses**: `src/services/api/http.ts` (`request` com `authenticated=false`), tipos existentes em `src/services/api/types.ts`
**Requirement**: UICAD-01

**Tools**:

- MCP: serena, context7
- Skill: NONE

**Done when**:

- [ ] `createAccount` faz POST para `/api/v1/contas` com corpo `{ organizationName, name, email, password }` sem cabeçalho Authorization
- [ ] Erros de API chegam como `ApiError` com `fieldErrors` lowercase (`organizationname`, `name`, `email`, `password`) — herdados do `http.ts`
- [ ] Testes unitários com fetch mockado: requisição correta (rota/método/corpo/sem token), retorno tipado, propagação de `ApiError`
- [ ] Gate: `npx vitest run` passa

**Tests**: unit
**Gate**: quick

**Commit**: `feat(signup): add account creation api service`

**Status**: ✅ Complete (3/3 testes; commit impossível — repositório frontend sem git)

---

### T2: Tela pública `SignUpView`

**What**: Criar `SignUpView.vue` com campos organização/nome/e-mail/senha/confirmação, validação cliente espelhando `UsersView`, estados de erro por campo + geral (400/403/409/429/rede), botão desabilitado durante envio e redirect pós-sucesso para `/login?email=...&accountCreated=1` sem vazar senha na URL.
**Where**: `src/views/SignUpView.vue`
**Depends on**: T1
**Reuses**: `src/views/LoginView.vue` (estrutura visual, wordmark, padrões de erro/progresso), `src/views/usuarios/UsersView.vue` (regras de validação e mensagens)
**Requirement**: UICAD-01, UICAD-02, UICAD-03, UICAD-04, UICAD-05, UICAD-06, UICAD-07, UICAD-08

**Tools**:

- MCP: serena, context7
- Skill: NONE

**Done when**:

- [ ] Formulário renderiza 5 campos com labels acessíveis, link para `/login` e botão de envio
- [ ] Validação cliente bloqueia envio e mostra mensagem por campo (organização/nome 1–200 trim, e-mail válido ≤320, senha 12–128, confirmação igual)
- [ ] Sucesso redireciona para `/login` com `email` trimado e `accountCreated=1`; senha não permanece no estado/URL
- [ ] 400 mapeia erros por campo; 409 mostra "Não foi possível utilizar este e-mail."; 403 mostra detail; 429 inclui `Retry-After`; rede mostra mensagem genérica — sem limpar o formulário
- [ ] Enquanto envia, botão desabilitado e envios adicionais ignorados
- [ ] Erros com `role="alert"`, progresso/sucesso com `role="status"` (verificável no DOM)
- [ ] Testes de componente cobrem: render, cada validação, sucesso/redirect, cada erro, duplo submit, a11y
- [ ] Gate: `npx vitest run` passa

**Tests**: unit
**Gate**: quick

**Commit**: `feat(signup): add public signup view`

**Status**: ✅ Complete (15/15 testes)

---

### T3: Rota `/cadastro` e integração com o login

**What**: Registrar rota pública `/cadastro` (name `signup`, `meta.publicOnly`, lazy import) e integrar `LoginView` com link "Criar conta", mensagem "Conta criada. Entre para continuar." via `query.accountCreated === '1'` e pré-preenchimento do e-mail via `query.email`.
**Where**: `src/router/index.ts`
**Depends on**: T2
**Reuses**: `accessGuard` existente (`publicOnly`), padrão `passwordChanged=1` do `LoginView.vue`
**Requirement**: UICAD-09, UICAD-10, UICAD-11

**Tools**:

- MCP: serena
- Skill: NONE

**Done when**:

- [ ] `/cadastro` renderiza `SignUpView` para visitante e redireciona autenticado ao painel
- [ ] LoginView exibe link para `/cadastro` com texto "Criar conta"
- [ ] LoginView com `accountCreated=1` mostra "Conta criada. Entre para continuar." (`role="status"`) e pré-preenche e-mail quando `query.email` é e-mail válido
- [ ] Testes: router `publicOnly` para `/cadastro`; LoginView mensagem/pré-preenchimento/link
- [ ] Gate build: `npm run build && npm run lint && npx vitest run` passam

**Tests**: unit
**Gate**: build

**Commit**: `feat(signup): route signup page and post-signup login handoff`

**Status**: ✅ Complete (router.spec atualizado com /cadastro aprovado; LoginView +3 testes; gate build/lint/test verdes)

---

## Phase Execution Map

```
Phase 1:  T1 ------→ T2 ------→ T3
```

Execution is strictly sequential - there is no intra-phase parallelism. A single agent works one task at a time, in order.

---

## Task Granularity Check

| Task | Scope | Status |
| ---- | ----- | ------ |
| T1: createAccount service | 1 função + tipos | ✅ Granular |
| T2: SignUpView | 1 componente | ✅ Granular |
| T3: Rota + integração login | 1 rota + 1 integração coesa | ✅ Granular |

---

## Diagram-Definition Cross-Check

| Task | Depends On (task body) | Diagram Shows | Status |
| ---- | ---------------------- | ------------- | ------ |
| T1 | None | T1 (início da fase) | ✅ Match |
| T2 | T1 | T1 → T2 | ✅ Match |
| T3 | T2 | T2 → T3 | ✅ Match |

---

## Test Co-location Validation

| Task | Code Layer Created/Modified | Matrix Requires | Task Says | Status |
| ---- | --------------------------- | --------------- | --------- | ------ |
| T1 | API service | unit | unit | ✅ OK |
| T2 | View | unit (componente) | unit | ✅ OK |
| T3 | Rota + LoginView | unit (componente/router) | unit | ✅ OK |
