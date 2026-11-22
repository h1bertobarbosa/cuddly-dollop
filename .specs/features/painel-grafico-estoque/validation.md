# Validation — painel-grafico-estoque (frontend): FAIL ❌

**Date**: 2026-11-20
**Spec**: `.specs/features/painel-grafico-estoque/spec.md` (URES-01..URES-07)
**Diff surface** (not a git repo — file-copy sensor fallback): `package.json` (+chart.js ^4.6.1, +vue-chartjs ^5.3.7), `src/services/api/index.ts:38-39`, `src/services/api/types.ts:160-167`, `src/services/api/__tests__/resume.spec.ts` (new), `src/views/EstoqueChart.vue` (new), `src/views/__tests__/EstoqueChart.spec.ts` (new), `src/views/DashboardView.vue`, `src/views/__tests__/DashboardView.spec.ts`
**Verifier**: independent sub-agent (author ≠ verifier); read-only over real tree, sensor via backup→mutate→run→restore with sha256 verification
**Overall**: ❌ Not Ready — spec edge case "missing fields" is unimplemented (renders `NaN L`) and untested; unmount/late-response guard implemented but untested

---

## Task Completion

| Task | Status | Notes |
| ---- | ------ | ----- |
| T1 (deps + service) | ✅ Done | chart.js/vue-chartjs in `package.json:19,22`; `getEstoqueResumo` + `EstoqueResumo` type + 2 contract tests |
| T2 (EstoqueChart) | ✅ Done | labels/data/formatting/a11y/zero all asserted |
| T3 (DashboardView) | ✅ Done | mount fetch, loading, error+retry, zero, quick actions preserved |

---

## Spec-Anchored Acceptance Criteria

| Criterion (WHEN X THEN Y) | Spec-defined outcome | `file:line` + assertion expression | Result |
| ------------------------- | -------------------- | ---------------------------------- | ------ |
| URES-01: dashboard opened by authenticated user | fetch `GET /api/v1/estoques-liquidos/resumo`; "Visão de estoque" section with bar chart in liters (Preparações/Saldos/Total); existing quick actions kept | `src/views/__tests__/DashboardView.spec.ts:72-80` - `expect(resumoMock).toHaveBeenCalledOnce()`, `props('resumo')).toEqual(resumo)`, `expect(wrapper.find('h2#stock-title').text()).toBe('Visão de estoque')`; actions preserved at `DashboardView.spec.ts:53-58` (`data-route` array of 4); section markup `src/views/DashboardView.vue:78-90`; fetch wiring `src/views/DashboardView.vue:15-25` | ✅ |
| URES-02: resumo returns prep 10 / saldo 5 / total 15 | chart receives exactly those 3 categories+values; visible text `10 L`, `5 L`, `15 L` (≤3 decimals, pt-BR comma) + record counts | `src/views/__tests__/EstoqueChart.spec.ts:33-42` - `labels: ['Preparações', 'Saldos', 'Total']`, `datasets: […{ data: [10, 5, 15] }]`; formatting `EstoqueChart.spec.ts:44-51` (`'15 L'`, `'1,5 L'`, `'1,234 L'`); values+counts `EstoqueChart.spec.ts:60-64`; implementation `src/views/EstoqueChart.vue:11-19,21-31,46-70` | ✅ |
| URES-03: chart container exposes role="img" + aria-label summarizing the three values, verifiable in DOM | `role="img"`, aria-label contains the three formatted values | `EstoqueChart.spec.ts:55-59` - `attributes('role')).toBe('img')`, aria contains `10 L`/`5 L`/`15 L`; markup `src/views/EstoqueChart.vue:43` | ✅ |
| URES-04: while fetch is in progress | loading indicator with `role="status"`; no partial bars | `DashboardView.spec.ts:82-100` - pending promise: `attributes('role')).toBe('status')` and `stock-chart` absent; resolved: chart present; markup `src/views/DashboardView.vue:80-82` | ✅ |
| URES-05: fetch fails | error message + retry action; quick actions NOT removed | `DashboardView.spec.ts:102-111` - error text `'Não foi possível carregar o resumo de estoque.'`, `role="alert"`, `findAll('[data-route]')).toHaveLength(4)`; markup `src/views/DashboardView.vue:83-88` | ✅ (but see Edge Case 3 — missing-fields behavior unimplemented) |
| URES-06: resumo all zero | chart with zero bars + exact text "Nenhum estoque registrado ainda." | `EstoqueChart.spec.ts:67-86` - `empty-stock` text asserted verbatim, `data: [0, 0, 0]`, `role="status"`; implementation `src/views/EstoqueChart.vue:33,71` | ✅ |
| URES-07: retry triggered | re-fetch, replace previous result, no concurrent duplicate requests | `DashboardView.spec.ts:113-127` - retry clicked **twice while pending**, `expect(resumoMock).toHaveBeenCalledTimes(2)`; result replaced (`props('resumo')).toEqual(resumo)`, error gone); guard `src/views/DashboardView.vue:20` (`if (loading.value) return`) — mutation M2 below proves the assertion is discriminating | ✅ |

**Status**: ✅ 7/7 ACs covered with spec-matched assertions (0 spec-precision gaps)

---

## Edge Cases

- [ ] Logout/unmount while fetch is in flight → response ignored without render error (requestId guard, URES-07) — **implemented** (`src/views/DashboardView.vue:11-14` `onUnmounted(() => { requestId++ })`, `:21,26,28,30` `id === requestId` checks) but **NO test resolves a response after unmount/supersession**; `DashboardView.spec.ts:99` unmounts only after the promise resolves. Evidence-or-zero → not covered. ❌ → Fix 2
- [x] Fractional values use pt-BR comma without trailing zeros (`1.234 L` → `1,234 L`) — `EstoqueChart.spec.ts:44-51` (`[15,'15 L'],[1.5,'1,5 L'],[1.234,'1,234 L']`); discriminating (sensor M3 killed). ✅
- [ ] Response with missing fields → treat as display error instead of rendering `undefined` (URES-05) — **NOT implemented and NOT tested**: `src/services/api/http.ts:48` returns `body as T` with no shape validation; `src/views/EstoqueChart.vue:12` would format `undefined` → empirically verified `"NaN L"` (`Intl.NumberFormat('pt-BR').format(undefined)` → `NaN`, and `undefined === 0` → false so the values list renders instead of the empty state). ❌ → Fix 1

---

## Discrimination Sensor

Fallback (no git repo): `cp` originals to `/tmp/opencode/fe-sensor-backup/`, mutate real file, run scoped `npx vitest run`, restore from backup, `sha256sum -c` (both files verified RESTORED_OK after each mutation; full suite re-run green after final restore).

| Mutation | File:line | Description | Killed? |
| -------- | --------- | ----------- | ------- |
| M1 | `src/views/EstoqueChart.vue:15-19` | Swapped chart data order to `[total, saldo, preparacoes]` | ✅ Killed — `EstoqueChart.spec.ts` "passes the three categories and volumes to the chart" failed (`data: [15,5,10]` ≠ `[10,5,15]`) |
| M2 | `src/views/DashboardView.vue:20` | Removed `if (loading.value) return` guard (concurrent retry) | ✅ Killed — `EstoqueChart… DashboardView.spec.ts:122` `toHaveBeenCalledTimes(2)` failed: "expected vi.fn() to be called 2 times, but got 3 times" |
| M3 | `src/views/EstoqueChart.vue:12` | Broke pt-BR precision: `maximumFractionDigits: 3` → `0` | ✅ Killed — 2 formatting tests failed (`1,5 L`→`2 L`, `1,234 L`→`1 L`) |

**Sensor depth**: lightweight (3 mutations, highest-risk new code)
**Result**: 3 of 3 killed — verdict OK for the behaviors covered

---

## Gate Check

- **Gate command**: `npm run lint && npm run build && npx vitest run`
- **Result**: 224 passed (25 files), 0 failed, 0 skipped; lint clean (eslint, 0 problems); `npm run build` OK (DashboardView chunk 156.82 kB includes chart.js)
- **Test count before feature**: 212
- **Test count after feature**: 224
- **Delta**: +12, matching exactly the new cases: `resume.spec.ts` (2) + `EstoqueChart.spec.ts` (6) + 4 new DashboardView cases (mount fetch, loading, error+retry, zero). The 3 pre-existing DashboardView tests (`DashboardView.spec.ts:44-70`) are intact with their original specific assertions; no deletions possible to hide (no VCS — verified by inspection).
- **Skipped tests**: none
- **Failures**: none

---

## Code Quality

| Principle | Status |
| --------- | ------ |
| Minimum code (no features beyond spec) | ✅ no drill-down, no extra chart types, no new screens |
| Surgical changes (only files required) | ✅ 8 files, all listed in the diff surface |
| No scope creep / no abstractions for single-use | ✅ one child component + one service fn; no premature chart abstraction |
| No "improvements" to unrelated code | ✅ |
| Matches existing patterns/style | ✅ `--ev-*` vars, `requestId` pattern like `UsersView`, pt-BR messages like `LoginView` |
| Spec-anchored outcome check | ✅ 7/7 ACs assert exact spec values/texts |
| Per-layer coverage (service unit + component + view integration) | ✅ per Test Coverage Matrix in tasks.md |
| Every test maps to a spec requirement | ✅ all new tests map to URES IDs / edge cases; 3 pre-existing tests map to the pre-existing panel contract (URES-01 "mantendo as ações rápidas") |
| Documented guidelines followed: `AGENTS.md` (Vitest+VTU only, no E2E, deterministic fetch mocks, a11y asserted in DOM) | ✅ |

**Verdict note**: implementation quality is good; the FAIL is a spec-mandated edge case that is not implemented (missing fields → `NaN L`) plus one untested guard.

---

## Fix Plans

### Fix 1: Missing-fields response must render an error state, not `undefined`/`NaN` (Edge Case → URES-05)

- **Root cause**: `src/services/api/http.ts:48` returns `body as T` unvalidated; `EstoqueChart.vue` then formats `undefined` as `NaN L` and counts render `undefined registros` (the zero-state check `totalRegistros === 0` is false for `undefined`).
- **Fix task**: validate the six required numeric fields at the boundary (e.g. in `getEstoqueResumo` throw `ApiError('…', 0)` when any is not a finite number) or guard in `DashboardView` to route a malformed body into `loadError`; add a test in `resume.spec.ts` or `DashboardView.spec.ts` mocking a partial body and asserting the error state (no `NaN`, no `undefined` in rendered text).
- **Verify**: new test red before fix, green after; `npx vitest run` still 225+/225+.
- **Priority**: Major

### Fix 2: Test the unmount/late-response requestId guard (Edge Case → URES-07)

- **Root cause**: guard exists (`DashboardView.vue:11-14,21,26-30`) but no test resolves a promise after unmount or retry-supersession, so a regression that removes it would pass the suite.
- **Fix task**: add a `DashboardView.spec.ts` test: start pending fetch → `wrapper.unmount()` (or trigger retry then let first promise resolve late) → release stale resolution → assert no error / no render attempt (e.g. no unhandled rejection, chart absent).
- **Verify**: mutate away the guard (as in sensor M2 variant) — the new test must fail.
- **Priority**: Minor

---

## Requirement Traceability Update

| Requirement | Previous Status | New Status |
| ----------- | --------------- | ---------- |
| URES-01..URES-04, URES-06 | Verified | Verified (re-derived with evidence above) |
| URES-05 | Verified | **Needs Fix** — edge case "campos ausentes" unimplemented/untested (Fix 1) |
| URES-07 | Verified | Verified at AC level; **edge-case test gap** (unmount guard, Fix 2) |

(spec.md statuses left untouched by the Verifier; apply updates on the fix→re-verify cycle.)

---

## Summary

**Overall**: ❌ Not Ready

**Spec-anchored check**: 7/7 ACs matched spec outcome; 0 spec-precision gaps
**Sensor**: 3/3 mutations killed
**Gate**: lint + build + vitest 224/224 (+12 additive)

**What works**: service contract, chart data/formatting/a11y, loading, error+retry without duplicate concurrent calls, zero state, quick actions preserved, pt-BR formatting discriminated by tests.

**Issues found**: (1) missing-fields response renders `NaN L`/`undefined registros` instead of an error — spec SHALL violated; (2) unmount/late-response guard has no test. Fix 1 (Major), Fix 2 (Minor).

**Next steps**: route Fix 1 and Fix 2 to an implementer, then re-verify (max 3 fix→re-verify iterations).
