# LESSONS - auto-maintained by scripts/lessons.py

> Machine-owned. Do NOT hand-edit. Changes are overwritten on the next `lessons.py` write.
> Canonical state lives in `.specs/lessons.json`. Edit lessons only via the script.
> promote_threshold=2 distinct features · window_days=45 · quarantine_threshold=2

## Confirmed (load these at Specify/Design)

Corroborated across multiple features. Safe to apply as guidance.

_none_

## Candidates (under observation - do NOT load as guidance yet)

Seen once or not yet corroborated. Tracked, not trusted.

### L-001 - Initialize authentication restoration before evaluating protected-route guards.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `auth` · harmful: 0
- features: integracao-backend-vuestic
- evidence: validation.md:AUTH-3 (auth) (+1 more)
- last seen: 2026-10-12T13:15:08Z

### L-002 - Protected-request 401 handling must clear credentials and assert navigation to login.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `auth` · harmful: 0
- features: integracao-backend-vuestic
- evidence: validation.md:AUTH-4 (auth) (+1 more)
- last seen: 2026-10-12T13:15:08Z

### L-003 - Pending-state tests must assert both action disabling and visible loading feedback.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `views` · harmful: 0
- features: integracao-backend-vuestic
- evidence: validation.md:UI-1 (views)
- last seen: 2026-10-11T22:30:01Z

### L-004 - Responsive criteria require viewport-specific assertions for navigation, form columns, and horizontal overflow.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `ui` · harmful: 0
- features: integracao-backend-vuestic
- evidence: validation.md:UI-3 (ui) (+1 more)
- last seen: 2026-10-12T13:15:08Z

### L-005 - UI-library adoption criteria require assertions for every specified control category.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `ui` · harmful: 0
- features: integracao-backend-vuestic
- evidence: validation.md:UI-4 (ui)
- last seen: 2026-10-11T22:30:01Z

### L-006 - Accessibility criteria require assertions for labels, keyboard focus, and contrast states.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `ui` · harmful: 0
- features: integracao-backend-vuestic
- evidence: validation.md:UI-5 (ui) (+1 more)
- last seen: 2026-10-12T13:15:08Z

### L-007 - Validation tests must assert inclusive valid boundaries as well as rejected out-of-range values.
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `validation` · harmful: 0
- features: integracao-backend-vuestic
- evidence: validation.md:M2 (validation)
- last seen: 2026-10-11T22:30:01Z

### L-008 - Configuration tests must assert exact requested asset families and versions.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `config` · harmful: 0
- features: integracao-backend-vuestic
- evidence: validation.md:font-family (config)
- last seen: 2026-10-11T22:30:01Z

### L-009 - Initialize authentication restoration before evaluating protected-route guards.
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `auth` · harmful: 0
- features: integracao-backend-vuestic
- evidence: M1 (auth)
- last seen: 2026-10-12T13:15:08Z

### L-010 - Protected-request 401 handling must clear credentials and assert navigation to login.
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `auth` · harmful: 0
- features: integracao-backend-vuestic
- evidence: M2 (auth)
- last seen: 2026-10-12T13:15:08Z

### L-011 - Assert every required field independently in each responsive presentation.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `frontend` · harmful: 0
- features: busca-estoques
- evidence: validation.md BEST-05 (frontend)
- last seen: 2026-10-15T12:29:25Z

### L-012 - Reset tests must seed and assert every controlled field before accepting an unfiltered request as proof.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `frontend` · harmful: 0
- features: busca-estoques
- evidence: validation.md BEST-10 (frontend)
- last seen: 2026-10-15T12:29:25Z

### L-013 - Bidirectional navigation tests must invoke each direction and assert the destination and preserved state.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `frontend` · harmful: 0
- features: busca-estoques
- evidence: validation.md BEST-13 (frontend)
- last seen: 2026-10-15T12:29:25Z

### L-014 - Teste cada alternativa explícita de entrada de um requisito composto, inclusive valores nulos, vazios e em branco.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `frontend-components` · harmful: 0
- features: selecao-estoque-sessao
- evidence: SSOPT-03 (frontend-components)
- last seen: 2026-10-15T18:32:13Z

### L-015 - Afirme a contagem de chamadas ao testar guards que suprimem operações concorrentes.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `frontend-components` · harmful: 0
- features: selecao-estoque-sessao
- evidence: validation.md:64 (frontend-components) (+1 more)
- last seen: 2026-10-15T18:32:29Z

### L-016 - Critérios de conjunção E exigem contrexemplos em cada direção: semeie um registro que satisfaça cada filtro individual e viole o outro, e afirme o desfecho vazio, senão mutantes que descartam um dos filtros sobrevivem.
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `validation` · harmful: 0
- features: busca-sessoes
- evidence: validation.md M3 (BSES-25) (validation)
- last seen: 2026-10-15T19:49:27Z

### L-017 - jsdom strips edge whitespace from input[type=email] values, so trim logic is invisible through v-model; stub the field as a plain text input to test trimming.
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `component-tests` · harmful: 0
- features: cadastro-publico
- evidence: F1 / src/views/SignUpView.vue:40 (component-tests)
- last seen: 2026-11-20T19:32:45Z

### L-018 - Give every fixture edge whitespace when asserting payload trimming, so removing a trim actually changes the observed payload.
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `component-tests` · harmful: 0
- features: cadastro-publico
- evidence: F4 / src/views/SignUpView.vue:42 (component-tests)
- last seen: 2026-11-20T19:32:45Z

### L-019 - Client-side validation specs need one case per enumerated limit (email over 320, password over 128), not one case per field.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `component-tests` · harmful: 0
- features: cadastro-publico
- evidence: UICAD-03 / src/views/__tests__/SignUpView.spec.ts:74 (component-tests)
- last seen: 2026-11-20T19:32:45Z

### L-020 - Never render an HTTP body cast with  without validating required fields at the service boundary; test the partial-body path asserts an error state, not NaN or undefined.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `services/api` · harmful: 0
- features: painel-grafico-estoque
- evidence: URES-05 (services/api)
- last seen: 2026-11-21T00:06:23Z

### L-021 - Late-response guards (requestId or unmount) are only proven when a test resolves the mocked promise after unmount or supersession and asserts the stale result was discarded.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `views` · harmful: 0
- features: painel-grafico-estoque
- evidence: URES-07 (views)
- last seen: 2026-11-21T00:06:23Z

## Quarantined (failed when applied - ignore)

A confirmed lesson that recurred alongside failure. Kept for the maintainer to review.

_none_
