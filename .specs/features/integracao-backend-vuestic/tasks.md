# Integração do frontend com a API usando Vuestic UI: tarefas

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, adequacy review, Verifier, discrimination sensor).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

**Design:** `.specs/features/integracao-backend-vuestic/design.md`
**Spec:** `.specs/features/integracao-backend-vuestic/spec.md`
**Status:** Done (Verifier iteration 3 PASS)

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec. Guidelines found: `README.md`, `vitest.config.ts`, `eslint.config.ts`; no frontend-specific AGENTS.md, so strong defaults apply.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| HTTP services and error normalization | unit | All six endpoints, request composition, successful decoding, Problem Details, invalid response, network failure and 401 callback | `src/services/api/__tests__/*.spec.ts` | `npm run test:unit -- --run` |
| Auth store and validation utilities | unit | All branches; 1:1 with FEUI-01, FEUI-02, FEUI-07, FEUI-08 and listed input edge cases | `src/**/__tests__/*.spec.ts` | `npm run test:unit -- --run` |
| Router, layouts, views and result components | component integration | Every route and form: happy path, validation, pending, error and result states from the mapped acceptance criteria | `src/**/__tests__/*.spec.ts` | `npm run test:unit -- --run` |
| Vuestic, Vite, CSS and environment config | none | Build, type-check and lint gate | - | build gate only |

## Gate Check Commands

> Generated from the frontend package scripts and test configuration.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ------- |
| Quick | After a task with focused unit/component tests | `npm run test:unit -- --run` |
| Full | After a phase or route integration | `npm run type-check && npm run test:unit -- --run` |
| Build | After configuration and final integration | `npm run lint && npm run build && npm run test:unit -- --run` |

## Execution Plan

Phases run sequentially. Tasks inside each phase also run sequentially.

### Phase 1: Foundation

```text
T1 -> T2 -> T3 -> T4
```

### Phase 2: Navigation and access

```text
T5 -> T6 -> T7 -> T8
```

### Phase 3: Result presentation

```text
T9 -> T10
```

### Phase 4: Domain operations

```text
T11 -> T12 -> T13 -> T14
```

### Phase 5: Application integration

```text
T15
```

## Task Breakdown

### Phase 1: Foundation tasks

### T1: Install and configure Vuestic UI

**What:** Add Vuestic UI, fonts, global theme styles, environment types and the optional Vite API proxy.
**Where:** project configuration and `src/assets/`
**Depends on:** None
**Reuses:** current Vue/Vite bootstrap and official Vuestic manual installation.
**Requirement:** FEUI-09, FEUI-11

**Tools:**

- MCP: NONE
- Skill: `frontend-design`, `tlc-spec-driven`

**Done when:**

- [x] `vuestic-ui` is installed and registered with `createVuestic()`.
- [x] Vuestic CSS, Source Sans Pro and Material Icons are loaded.
- [x] Global responsive tokens and base styles exist without horizontal page overflow at 375 px.
- [x] `VITE_API_BASE_URL` and `VITE_API_PROXY_TARGET` are typed; `/api` proxy is optional.
- [x] Build gate passes with the existing test count unchanged.

**Tests:** none (matrix: config layer uses build gate)
**Gate:** build

### T2: Implement typed API services

**What:** Create API contracts, the shared fetch wrapper and six typed endpoint functions with normalized errors and 401 handling.
**Where:** `src/services/api/`
**Depends on:** T1
**Reuses:** C# endpoint records and RFC 9457 response shape.
**Requirement:** FEUI-01, FEUI-02, FEUI-03, FEUI-04, FEUI-05, FEUI-06, FEUI-07

**Tools:**

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when:**

- [x] All six endpoints use correct methods, paths, bodies and bearer headers.
- [x] Problem Details field errors are normalized case-insensitively.
- [x] 401 invokes the registered handler; 429 captures `Retry-After`.
- [x] Invalid JSON and network failure return uniform `ApiError` values.
- [x] At least 12 focused service tests pass without deleting the existing test.

**Tests:** unit
**Gate:** quick

### T3: Implement form validation and formatting utilities

**What:** Add pure validators for UUID, stock and session inputs plus pt-BR volume/date formatters.
**Where:** `src/utils/forms.ts`
**Depends on:** T2
**Reuses:** limits in the backend endpoint validators and native `Intl`.
**Requirement:** FEUI-03, FEUI-04, FEUI-05, FEUI-06, FEUI-10

**Tools:**

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when:**

- [x] Stock field bounds and 3-decimal volume rules are covered.
- [x] Session required fields, item count, duplicate UUID, summed total and saldo bounds are covered.
- [x] DateOnly is formatted without timezone conversion and liters preserve up to 3 decimals.
- [x] At least 14 focused utility tests pass.

**Tests:** unit
**Gate:** quick

### T4: Implement the authentication store

**What:** Replace the example store with authentication state, login, restoration, expiry and logout behavior.
**Where:** `src/stores/auth.ts`
**Depends on:** T3
**Reuses:** Pinia Composition Store pattern and API services.
**Requirement:** FEUI-01, FEUI-02, FEUI-08

**Tools:**

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when:**

- [x] Successful login persists token and absolute expiry and loads the current user.
- [x] Restore accepts a valid session and rejects expired or unauthorized sessions.
- [x] Logout and the global 401 handler remove all persisted credentials.
- [x] Token content never appears in logs or rendered state.
- [x] At least 8 focused store tests pass.

**Tests:** unit
**Gate:** full

### Phase 2: Navigation and access tasks

### T5: Configure protected application routes

**What:** Define public-only login, authenticated child routes, lazy-loaded views and redirect guards.
**Where:** `src/router/index.ts`
**Depends on:** T4
**Reuses:** current Vue Router instance and auth store.
**Requirement:** FEUI-02, FEUI-08

**Tools:**

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when:**

- [x] Anonymous navigation to protected routes redirects to `/login` with a return target.
- [x] Authenticated navigation to `/login` redirects to `/`.
- [x] App routes match the routing table in the design.
- [x] At least 4 focused router tests pass.

**Tests:** component integration
**Gate:** quick

### T6: Build the responsive application shell

**What:** Create authenticated desktop/mobile navigation, user identity and logout action using Vuestic.
**Where:** `src/layouts/AppShell.vue`
**Depends on:** T5
**Reuses:** Vuestic tokens, router links and auth store.
**Requirement:** FEUI-02, FEUI-09, FEUI-11

**Tools:**

- MCP: NONE
- Skill: `frontend-design`, `tlc-spec-driven`

**Done when:**

- [x] Desktop sidebar and mobile header expose all four domain actions plus dashboard.
- [x] User email and logout are visible and keyboard reachable.
- [x] The content slot remains usable at 375 px without horizontal page overflow.
- [x] At least 4 focused shell tests pass.

**Tests:** component integration
**Gate:** quick

### T7: Build the login view

**What:** Create the Vuestic login form with validation, pending state, redirects and API error feedback.
**Where:** `src/views/LoginView.vue`
**Depends on:** T6
**Reuses:** auth store and normalized `ApiError`.
**Requirement:** FEUI-01, FEUI-07, FEUI-08, FEUI-09, FEUI-11

**Tools:**

- MCP: NONE
- Skill: `frontend-design`, `tlc-spec-driven`

**Done when:**

- [x] Valid submission logs in once and honors the safe return target.
- [x] Invalid email or empty password blocks submission with field feedback.
- [x] 401, 413 and 429 remain on login; 429 includes retry timing when present.
- [x] Pending submission disables the action and prevents duplicate requests.
- [x] At least 6 focused login tests pass.

**Tests:** component integration
**Gate:** quick

### T8: Build the dashboard view

**What:** Create the authenticated landing page with user context and four task-oriented shortcuts.
**Where:** `src/views/DashboardView.vue`
**Depends on:** T7
**Reuses:** AppShell and named routes.
**Requirement:** FEUI-02, FEUI-09, FEUI-11

**Tools:**

- MCP: NONE
- Skill: `frontend-design`, `tlc-spec-driven`

**Done when:**

- [x] The current user is identified without exposing token data.
- [x] Four shortcuts navigate to create/lookup stock and create/lookup session.
- [x] Cards have meaningful headings and keyboard-accessible actions.
- [x] At least 3 focused dashboard tests pass.

**Tests:** component integration
**Gate:** full

### Phase 3: Result presentation tasks

### T9: Build the stock result component

**What:** Present every stock response field with pt-BR volume and timestamp formatting.
**Where:** `src/components/EstoqueResult.vue`
**Depends on:** T8
**Reuses:** API types and formatters.
**Requirement:** FEUI-03, FEUI-04, FEUI-10

**Tools:**

- MCP: NONE
- Skill: `frontend-design`, `tlc-spec-driven`

**Done when:**

- [x] ID, container, quantity, volume, master, location, notes and creation time are rendered.
- [x] Missing notes have an explicit neutral presentation.
- [x] At least 2 focused result tests pass.

**Tests:** component integration
**Gate:** quick

### T10: Build the session result component

**What:** Present every session response field, vegetable items, totals and optional balance stock.
**Where:** `src/components/SessaoResult.vue`
**Depends on:** T9
**Reuses:** API types and formatters.
**Requirement:** FEUI-05, FEUI-06, FEUI-10

**Tools:**

- MCP: NONE
- Skill: `frontend-design`, `tlc-spec-driven`

**Done when:**

- [x] Session identity, team, texts, cups, dates and all volume totals are rendered.
- [x] Every vegetable item and optional `estoqueSaldoId` are visible.
- [x] At least 2 focused result tests pass.

**Tests:** component integration
**Gate:** full

### Phase 4: Domain operation tasks

### T11: Build the stock creation view

**What:** Create, validate and submit the complete liquid-stock form and show the created resource.
**Where:** `src/views/estoques/EstoqueCreateView.vue`
**Depends on:** T10
**Reuses:** stock service, validators and `EstoqueResult`.
**Requirement:** FEUI-03, FEUI-07, FEUI-08, FEUI-09, FEUI-11

**Tools:**

- MCP: NONE
- Skill: `frontend-design`, `tlc-spec-driven`

**Done when:**

- [x] Valid values create stock once and render the 201 representation.
- [x] Every local bound blocks the request with field feedback.
- [x] Server field/general errors preserve input; pending state blocks duplicates.
- [x] At least 7 focused creation tests pass.

**Tests:** component integration
**Gate:** quick

### T12: Build the stock lookup view

**What:** Validate a stock UUID, fetch it and handle successful, invalid and not-found states.
**Where:** `src/views/estoques/EstoqueLookupView.vue`
**Depends on:** T11
**Reuses:** stock service, UUID validator and `EstoqueResult`.
**Requirement:** FEUI-04, FEUI-07, FEUI-08, FEUI-09, FEUI-11

**Tools:**

- MCP: NONE
- Skill: `frontend-design`, `tlc-spec-driven`

**Done when:**

- [x] Valid UUID calls the exact GET and displays all returned fields.
- [x] Invalid UUID blocks the request.
- [x] 404 and new failures clear a previous result and preserve retry ability.
- [x] At least 5 focused lookup tests pass.

**Tests:** component integration
**Gate:** quick

### T13: Build the session creation view

**What:** Create the full session form with dynamic vegetable items, computed total, validation and result.
**Where:** `src/views/sessoes/SessaoCreateView.vue`
**Depends on:** T12
**Reuses:** session service, validators and `SessaoResult`.
**Requirement:** FEUI-05, FEUI-07, FEUI-08, FEUI-09, FEUI-11

**Tools:**

- MCP: NONE
- Skill: `frontend-design`, `tlc-spec-driven`

**Done when:**

- [x] Between 1 and 50 item rows can be managed without duplicate stock IDs.
- [x] Used liters always equal the precise item sum and are sent read-only.
- [x] All backend-published limits and saldo rule block invalid submission.
- [x] 422 identifies the rejected stock while preserving form values.
- [x] Successful creation renders totals, items and optional balance stock.
- [x] At least 10 focused creation tests pass.

**Tests:** component integration
**Gate:** quick

### T14: Build the session lookup view

**What:** Validate a session UUID, fetch it and handle successful, invalid and not-found states.
**Where:** `src/views/sessoes/SessaoLookupView.vue`
**Depends on:** T13
**Reuses:** session service, UUID validator and `SessaoResult`.
**Requirement:** FEUI-06, FEUI-07, FEUI-08, FEUI-09, FEUI-11

**Tools:**

- MCP: NONE
- Skill: `frontend-design`, `tlc-spec-driven`

**Done when:**

- [x] Valid UUID calls the exact GET and displays the complete response.
- [x] Invalid UUID blocks the request.
- [x] 404 and new failures clear a previous result and preserve retry ability.
- [x] At least 5 focused lookup tests pass.

**Tests:** component integration
**Gate:** full

### Phase 5: Application integration task

### T15: Integrate and document the application

**What:** Replace the starter screen with the route root, finalize app-level tests and document environment/run commands.
**Where:** `src/App.vue`
**Depends on:** T14
**Reuses:** router, views, shell and existing README structure.
**Requirement:** FEUI-01, FEUI-02, FEUI-03, FEUI-04, FEUI-05, FEUI-06, FEUI-07, FEUI-08, FEUI-09, FEUI-10, FEUI-11

**Tools:**

- MCP: NONE
- Skill: `frontend-design`, `tlc-spec-driven`

**Done when:**

- [x] App root renders RouterView and restores auth exactly once.
- [x] README documents install, environment, development proxy, build and test commands.
- [x] `.env.example` contains no secrets and describes API variables.
- [x] App-level smoke tests cover public and restored authenticated startup.
- [x] Build gate passes with no removed tests.

**Tests:** component integration
**Gate:** build

## Phase Execution Map

```text
Phase 1: T1 -> T2 -> T3 -> T4
Phase 2: T5 -> T6 -> T7 -> T8
Phase 3: T9 -> T10
Phase 4: T11 -> T12 -> T13 -> T14
Phase 5: T15
```

Cross-phase dependencies are the final task of each phase into the first task of the next phase.
Total: 15 tasks, packed into two sequential batches of 8 and 7 tasks.

## Task Granularity Check

| Task | Scope | Status |
| ---- | ----- | ------ |
| T1 | One UI/toolchain integration | ✅ Granular |
| T2 | One API service layer | ✅ Cohesive |
| T3 | One validation/formatting module | ✅ Cohesive |
| T4 | One auth store | ✅ Granular |
| T5 | One router | ✅ Granular |
| T6 | One layout | ✅ Granular |
| T7 | One view | ✅ Granular |
| T8 | One view | ✅ Granular |
| T9 | One component | ✅ Granular |
| T10 | One component | ✅ Granular |
| T11 | One view | ✅ Granular |
| T12 | One view | ✅ Granular |
| T13 | One view | ✅ Granular |
| T14 | One view | ✅ Granular |
| T15 | One app integration | ✅ Cohesive |

## Diagram-Definition Cross-Check

| Task | Depends On | Diagram Shows | Status |
| ---- | ---------- | ------------- | ------ |
| T1 | None | No incoming edge | ✅ Match |
| T2 | T1 | T1 -> T2 | ✅ Match |
| T3 | T2 | T2 -> T3 | ✅ Match |
| T4 | T3 | T3 -> T4 | ✅ Match |
| T5 | T4 | Cross-phase predecessor | ✅ Match |
| T6 | T5 | T5 -> T6 | ✅ Match |
| T7 | T6 | T6 -> T7 | ✅ Match |
| T8 | T7 | T7 -> T8 | ✅ Match |
| T9 | T8 | Cross-phase predecessor | ✅ Match |
| T10 | T9 | T9 -> T10 | ✅ Match |
| T11 | T10 | Cross-phase predecessor | ✅ Match |
| T12 | T11 | T11 -> T12 | ✅ Match |
| T13 | T12 | T12 -> T13 | ✅ Match |
| T14 | T13 | T13 -> T14 | ✅ Match |
| T15 | T14 | Cross-phase predecessor | ✅ Match |

## Test Co-location Validation

| Tasks | Code Layer Created/Modified | Matrix Requires | Task Says | Status |
| ----- | --------------------------- | --------------- | --------- | ------ |
| T1 | UI/toolchain config | none | none | ✅ OK |
| T2 | HTTP services | unit | unit | ✅ OK |
| T3 | Validation utilities | unit | unit | ✅ OK |
| T4 | Auth store | unit | unit | ✅ OK |
| T5-T15 | Router/layout/view/component integration | component integration | component integration | ✅ OK |

## Execution Evidence

### Batch 1: T1-T8

| Task | Gate result | Adequacy evidence |
| ---- | ----------- | ----------------- |
| T1 | Build PASS; 1/1 test retained | Vuestic `src/main.ts:3-14`; responsive overflow/focus `src/assets/main.css:21-56`; proxy `vite.config.ts:18-27`. Config has no direct tests per matrix. |
| T2 | Quick PASS; 15/15 total, 14 focused | Endpoints `src/services/api/__tests__/api.spec.ts:44-78`; bearer `:50-54`; field normalization `:87-90`; 401/429 `:92-103`; invalid JSON/network `:105-118`. |
| T3 | Quick PASS; 34/34 total, 19 focused | Stock limits `src/utils/__tests__/forms.spec.ts:10-15`; session limits/sum/saldo `:16-24`; pt-BR outcomes `:25-27`. |
| T4 | Full PASS; type-check + 43/43 total, 9 focused | Persistence/expiry `src/stores/__tests__/auth.spec.ts:16-41`; unauthorized/logout `:44-63`; no token state `:71-74`. |
| T5 | Quick PASS; 47/47 total, 4 focused | Guards `src/router/__tests__/router.spec.ts:12-21`; route table `:23-25`. |
| T6 | Quick PASS; 51/51 total, 4 focused | Destinations `src/layouts/__tests__/AppShell.spec.ts:13`; identity/keyboard `:14-15`; logout `:16`. |
| T7 | Quick PASS; 58/58 total, 7 focused | Redirects/validation `src/views/__tests__/LoginView.spec.ts:22-24`; HTTP/retry `:25-26`; duplicate prevention `:27`. |
| T8 | Full PASS; type-check + 61/61 total, 3 focused | User `src/views/__tests__/DashboardView.spec.ts:10`; destinations `:11`; headings/actions `:12`. |

Adequacy verdict: PASS. Every T1-T8 criterion maps to configuration evidence or a spec-anchored assertion. No shallow, skipped, deleted, or out-of-scope tests were introduced. Guidelines followed: `README.md`, `vitest.config.ts`, `eslint.config.ts`.

### Batch 2: T9-T15

| Task | Gate result | Adequacy evidence |
| ---- | ----------- | ----------------- |
| T9 | Quick PASS; 63/63 total, 2 focused | All stock fields and formats `src/components/__tests__/EstoqueResult.spec.ts:30-37`; neutral missing notes `:43-44`. |
| T10 | Full PASS; type-check + 65/65 total, 2 focused | Identity/team/texts/totals `src/components/__tests__/SessaoResult.spec.ts:41-54`; items and optional balance stock `:60-65`. |
| T11 | Quick PASS; 73/73 total, 8 focused | Complete POST/result `src/views/estoques/__tests__/EstoqueCreateView.spec.ts:46-50`; all local bounds `:59-104`; server/general/pending states `:115-142`. |
| T12 | Quick PASS; 78/78 total, 5 focused | Exact lookup/result `src/views/estoques/__tests__/EstoqueLookupView.spec.ts:35-39`; invalid/404/retry/failure/pending `:46-85`. |
| T13 | Quick PASS; 90/90 total, 12 focused | Precise payload/result `src/views/sessoes/__tests__/SessaoCreateView.spec.ts:63-73`; 1-50/duplicates `:76-103`; published limits `:106-170`; 422/preservation/pending `:173-209`. |
| T14 | Full PASS; type-check + 95/95 total, 5 focused | Exact complete lookup `src/views/sessoes/__tests__/SessaoLookupView.spec.ts:38-43`; invalid/404/retry/failure/pending `:50-89`. |
| T15 | Build PASS; lint + build + 96/96 total, 2 focused | Public/auth restore once and route outlet `src/__tests__/App.spec.ts:20-41`; real routes `src/router/index.ts:18-27`; environment/run docs `README.md:10-46`, `.env.example:1-5`. |

Adequacy verdict: PASS. Every T9-T15 criterion has spec-anchored state or payload assertions with exact outcomes. No shallow, skipped, deleted, or out-of-scope tests were introduced. Guidelines followed: `README.md`, `vitest.config.ts`, `eslint.config.ts`.

## Fix Tasks (Verifier iteration 1)

### FIX-1: Serialize auth restoration with routing

**What:** Make the first protected navigation wait for one auth restoration and make every protected 401 clear the session and replace the current route with `/login`.
**Where:** `src/stores/auth.ts`, `src/router/index.ts`, `src/main.ts`, auth/router integration tests
**Requirement:** FEUI-02, FEUI-08
**Done when:**

- [x] Reloading a protected URL with a valid stored token calls `/auth/me` before the guard decides and preserves the protected destination.
- [x] A protected 401 clears credentials and replaces the current route with `/login`.
- [x] Concurrent startup guards share one restoration request.

**Tests:** component integration
**Gate:** full

### FIX-2: Prove and complete UI state, responsive and accessibility behavior

**What:** Add observable loading indicators, Vuestic navigation primitives and focused component tests for loading, mobile layout, labels, keyboard focus and non-color error semantics; adjust implementation where the tests expose gaps.
**Where:** `src/layouts/`, `src/views/`, `src/assets/`, component tests
**Requirement:** FEUI-09, FEUI-11
**Done when:**

- [x] Every pending action has a visible loading indicator and remains disabled.
- [x] At 375 px, navigation is compact, forms use one column and page overflow is absent.
- [x] Navigation, forms, buttons, cards, alerts and progress use Vuestic components.
- [x] Inputs have associated labels, keyboard focus is visible and error/disabled states do not depend on color alone.

**Tests:** component integration
**Gate:** full

### FIX-3: Cover the inclusive balance boundary

**What:** Add unit and form tests proving `saldoLitros === quantidadeUsadaLitros` is accepted while only a greater balance is rejected.
**Where:** `src/utils/__tests__/forms.spec.ts`, `src/views/sessoes/__tests__/SessaoCreateView.spec.ts`
**Requirement:** FEUI-05
**Done when:**

- [x] Equality produces no `saldoLitros` validation error and permits submission.
- [x] A greater balance remains rejected.
- [x] Repeating verifier mutation M2 fails the focused tests.

**Tests:** unit and component integration
**Gate:** full

### FIX-4: Align the configured font with the approved decision

**What:** Load and use Source Sans Pro exactly as specified and add a configuration assertion for the family name.
**Where:** frontend font configuration and its focused config test
**Requirement:** FEUI-09
**Done when:**

- [x] Google Fonts URL requests `Source Sans Pro`.
- [x] The root font stack starts with `Source Sans Pro`.
- [x] A focused test detects a future family substitution.

**Tests:** unit
**Gate:** build

## Fix Execution Evidence (Verifier iteration 1)

| Fix | Gate result | Coverage mapping and exact assertions |
| --- | --- | --- |
| FIX-1 | Full PASS; type-check + 99/99 tests | Protected reload: `src/router/__tests__/router.spec.ts:42-45` — `expect(currentRoute.fullPath).toBe('/estoques/novo')` and authenticated email. Shared `/me`: `src/stores/__tests__/auth.spec.ts:89-92` — `toHaveBeenCalledOnce()` plus exact email. Protected 401: `:103-107` — token `null`, user `null`, redirect once. |
| FIX-2 | Full PASS; type-check + 103/103 tests | Five pending actions assert disabled plus visible status text: `src/views/__tests__/LoginView.spec.ts:27`, `src/views/estoques/__tests__/EstoqueCreateView.spec.ts:139-141`, `EstoqueLookupView.spec.ts:81-83`, `src/views/sessoes/__tests__/SessaoCreateView.spec.ts:220-222`, `SessaoLookupView.spec.ts:85-87`. Mobile/overflow/Vuestic/a11y contract: `src/__tests__/ui-contract.spec.ts:14-31`. Vuestic navigation primitive result: `src/layouts/__tests__/AppShell.spec.ts:17`. |
| FIX-3 | Full PASS; type-check + 105/105 tests | Unit equality: `src/utils/__tests__/forms.spec.ts:25` — `not.toHaveProperty('saldolitros')`; greater rejection `:24`. Form equality payload: `src/views/sessoes/__tests__/SessaoCreateView.spec.ts:166-170` — exact used/saldo `1.111` and no field error; greater remains rejected `:149-156`. M2 (`>=`) produced 2 failures; restored focused gate passed 33/33. |
| FIX-4 | Build PASS; lint + build + 106/106 tests | `src/__tests__/font-config.spec.ts:10-11` requires exact Google family and root stack. Implementation evidence: `index.html:9`, `src/assets/main.css:15`. |

Adequacy verdict: PASS. Each fix criterion has a spec-defined state or exact configuration assertion. Tests are additive or strengthened, all 96 prior tests remain, no skips/deletions occurred, and no assertion was weakened. Guidelines followed: `README.md`, `vitest.config.ts`, `eslint.config.ts`.

## Fix Tasks (Verifier iteration 2)

### FIX-5: Make auth lifecycle tests discriminating

**What:** Replace synchronous auth mocks with a controlled pending restoration and assert the exact login destination of the real unauthorized handler.
**Where:** auth and router integration tests
**Requirement:** FEUI-02, FEUI-08
**Done when:**

- [x] Protected navigation remains pending until `/auth/me` resolves and then preserves the original route.
- [x] Removing the awaited restoration makes the focused router test fail.
- [x] A protected 401 clears credentials and asserts the exact `{ name: 'login' }` replacement.
- [x] Changing the unauthorized destination to dashboard makes the focused auth test fail.

**Tests:** component integration
**Gate:** full

### FIX-6: Add real-browser responsive assertions

**Decision:** Revised by user on 2026-10-12: no E2E or browser-test dependency.
**What:** Strengthen the component contract for 375 px state; keep real geometry and overflow as manual UAT.
**Where:** responsive component tests
**Requirement:** FEUI-09
**Done when:**

- [x] Component tests set a 375 px media-query state and render compact navigation instead of desktop navigation.
- [x] Create/lookup forms expose the one-column responsive state in rendered DOM.
- [x] Real geometry and overflow remain documented as manual UAT, not an automated gate.

**Tests:** component integration
**Gate:** full

### FIX-7: Add rendered accessibility assertions

**What:** Verify accessible names, label/control association, keyboard focus, error semantics and disabled semantics in rendered component DOM; reserve computed contrast for manual UAT.
**Where:** accessibility component tests and affected UI components/styles only if tests expose a gap
**Requirement:** FEUI-11
**Done when:**

- [x] Every form control has a rendered accessible name and associated label.
- [x] Keyboard Tab produces a visible focus indicator on interactive controls.
- [x] Errors use `role="alert"` or equivalent text semantics and disabled actions expose the disabled state.
- [x] Normal, error, disabled and focus states expose non-color semantics; computed contrast remains manual UAT by AD-001.

**Tests:** component integration
**Gate:** full

## Fix Execution Evidence (Verifier iteration 2)

| Fix | Gate result | Coverage mapping and exact assertions |
| --- | --- | --- |
| FIX-5 | Full PASS; type-check + 112/112 tests | Pending restoration is controlled and navigation remains unsettled before release at `src/router/__tests__/router.spec.ts:33-60`; exact unauthorized destination and cleared credentials at `src/stores/__tests__/auth.spec.ts:96-107`. Mutation proof: removing the guard's `await` failed on `navigationSettled === false`; changing the 401 destination to dashboard failed the exact `{ name: 'login' }` assertion. Both mutants were restored before the gate. |
| FIX-6 | Full PASS; type-check + 112/112 tests | The 375 px state renders compact-only navigation at `src/__tests__/responsive.spec.ts:44-50`, desktop-only behavior at `:53-59`, and one-column state for all four forms at `:62-74`. Conditional rendered navigation is implemented at `src/layouts/AppShell.vue:22-40`. Actual 375 px geometry/overflow is explicitly reserved for manual UAT at `.specs/features/integracao-backend-vuestic/uat.md:5-10`. |
| FIX-7 | Full PASS; type-check + 112/112 tests | Five rendered forms are checked for accessible names at `src/__tests__/accessibility.spec.ts:56-60`; keyboard focus and the rendered password name at `:62-76`; alert text, native disabled state and status text at `:79-98`. Explicit Vuestic input names begin at `src/views/LoginView.vue:46-48` and cover all affected forms. Focus/contrast browser inspection is reserved for manual UAT at `.specs/features/integracao-backend-vuestic/uat.md:12-19`. |

Adequacy verdict: PASS. The two prior auth mutants are discriminated, responsive and accessibility assertions operate on rendered component DOM, and all 106 pre-fix tests remain within the 112 passing suite. No test was weakened, deleted or skipped. Final project gate passed lint, build and 112/112 tests. Per AD-001, no browser/E2E dependency or gate was added.
