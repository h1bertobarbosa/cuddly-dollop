# Validation: cadastro-publico (frontend)

**Date**: 2026-11-20 (round 2)
**Spec**: `.specs/features/cadastro-publico/spec.md`
**Diff range**: no VCS — declared file list: `src/services/api/index.ts`, `src/services/api/types.ts`, `src/services/api/__tests__/signup.spec.ts`, `src/views/SignUpView.vue`, `src/views/__tests__/SignUpView.spec.ts`, `src/router/index.ts`, `src/router/__tests__/router.spec.ts`, `src/views/LoginView.vue`, `src/views/__tests__/LoginView.spec.ts`
**Verifier**: independent sub-agent (author ≠ verifier)

**Result**: PASS ✅ — round-1 gaps 1 and 3 closed; trim mutations now killed (re-confirmed independently); 212/212 tests, lint + build green.

**Round-1 recap**: ❌ verdict on 2026-11-20 — 2 gaps: (1) trim behavior asserted vacuously (mutants F1 email-trim and F4 orgName-trim survived: jsdom sanitizes `input[type=email]` values and fixtures had edge spaces only on email); (3) UICAD-03's email>320 and password>128 conditions untested. Fix tasks F1/F2 executed; this round re-verified independently, including re-applying the surviving mutations.

---

## Task Completion

| Task | Status | Notes |
| ---- | ------ | ----- |
| T1: `createAccount` service | ✅ Done | 3/3 tests |
| T2: `SignUpView` | ✅ Done | 17/17 tests (2 new limit rows) |
| T3: route + login handoff | ✅ Done | router + LoginView tests green |
| F1: behavioral VaInput stub + edge-spaced fixtures (round-1 gap 1) | ✅ Done | `SignUpView.spec.ts:32-40,57-62` |
| F2: email>320 / password>128 rows (round-1 gap 3) | ✅ Done | `SignUpView.spec.ts:105-109,115-119` |

---

## Spec-Anchored Acceptance Criteria

| Criterion (WHEN X THEN Y) | Spec-defined outcome | `file:line` + assertion | Result |
| ------------------------- | -------------------- | ----------------------- | ------ |
| UICAD-01: visitor opens `/cadastro` → 5-field form, submit, `/login` link, no auth | fields + link + public route | `src/views/__tests__/SignUpView.spec.ts:82-87` (aria-labels per field, link href `/login`); `src/router/__tests__/router.spec.ts:41-44` (anonymous `/cadastro` → undefined); submit button `SignUpView.spec.ts:201` | ✅ PASS |
| UICAD-02: accessible labels, errors `role="alert"`, submitting state `role="status"` in DOM | labels + roles | `src/views/__tests__/SignUpView.spec.ts:83` (aria-label, real vuestic mount); `:126` (`[role="alert"]`); `:202` (`signup-progress` role `status`) | ✅ PASS |
| UICAD-03: client-invalid field → per-field message, no API call (org/name empty or >200 trim; email invalid or >320; password outside 12–128; confirm ≠ password) | message per field + `createAccount` not called | `src/views/__tests__/SignUpView.spec.ts:91-128` — **9/9 enumerated conditions**: org blank/201 (`:94,99`), name blank/201 (`:102-103`), email invalid/321+ (`:104,105-109`), password short/129 (`:110-119`), confirm mismatch (`:120`); `:125` `expect(createAccountMock).not.toHaveBeenCalled()`; `:126` role=alert message. Trim edge case: `:130-148` (see UICAD-04 row + sensor) | ✅ PASS |
| UICAD-04: 201 → redirect to `/login` preserving typed email + "Conta criada. Entre para continuar." | replace `{email, accountCreated:'1'}`; LoginView message + prefill | `src/views/__tests__/SignUpView.spec.ts:137-146` - `expect(createAccountMock).toHaveBeenCalledWith({ organizationName: 'Núcleo Verde', name: 'Maria Silva', email: 'maria@example.com', password: ... })` from edge-spaced input `:25-27` (trim now discriminated — sensor F1/F4a/F4b killed); `expect(replace).toHaveBeenCalledWith({ name: 'login', query: { email: 'maria@example.com', accountCreated: '1' } })`; `src/views/__tests__/LoginView.spec.ts:52-58` (role status, exact text, prefill) | ✅ PASS |
| UICAD-05: 400 → backend per-field messages, data kept | mapped error + raw value survives | `src/views/__tests__/SignUpView.spec.ts:161-166` - role=alert contains backend message; organization input still equals raw `'  Núcleo Verde  '` (`toBe(valid.organizationName)`); lowercase mapping `src/services/api/__tests__/signup.spec.ts:52-57` | ✅ PASS |
| UICAD-06: 409 → "Não foi possível utilizar este e-mail.", form kept | exact message + no redirect | `src/views/__tests__/SignUpView.spec.ts:171` + `:182-185` (`replace` not called); retention same catch path `:164-166` | ✅ PASS |
| UICAD-07: 403/429/network → detail / detail+Retry-After / generic, form kept | three outcomes, no redirect | `src/views/__tests__/SignUpView.spec.ts:170-187` - it.each `[403]`, `[429 '42 segundos']`, `[0 generic]`; no-field-errors → general message (`ApiError(message, status, {}, retryAfter)` at `:176`) | ✅ PASS |
| UICAD-08: while submitting → button disabled, extra submits ignored | one call + disabled + status | `src/views/__tests__/SignUpView.spec.ts:200-202` - `toHaveBeenCalledOnce()`, `disabled` defined, role `status` | ✅ PASS |
| UICAD-09: `accountCreated === '1'` → message role=status + email prefill when valid | exact text, role, prefill, invalid ignored | `src/views/__tests__/LoginView.spec.ts:52-58`; invalid ignored `:60-65` | ✅ PASS |
| UICAD-10: LoginView shows link to `/cadastro` | link with "Criar conta" | `src/views/__tests__/LoginView.spec.ts:66-70`; target `src/views/LoginView.vue:106-108` | ✅ PASS |
| UICAD-11: authenticated user on `/cadastro` → redirect to dashboard | guard returns dashboard | `src/router/__tests__/router.spec.ts:32-39` - `toEqual({ name: 'dashboard' })`; `src/router/index.ts:24` `meta.publicOnly` | ✅ PASS |

**Status**: ✅ All ACs covered with evidence

---

## Discrimination Sensor

Round 1 (4 mutations, file-copy fallback): F2 (confirm check → `true`) killed; F3 (send stored token) killed; **F1 (email trim removed) and F4 (orgName trim removed) survived** — root-caused to jsdom `input[type=email]` value sanitization + space-free org/name fixtures.

Round 2 (re-verified kill of the survivors + discrimination of the new rows; backup → mutate → verify diff applied → run → restore → diff; `sha256sum -c` OK; full suite 212/212 after restore):

| Mutation | File:line | Description | Killed? |
| -------- | --------- | ----------- | ------- |
| F1-r2 | `src/views/SignUpView.vue:40` | `const email = form.email.trim()` → raw | ✅ Killed — `creates the account with trimmed values and hands off to login` failed |
| F4a-r2 | `src/views/SignUpView.vue:42` | `organizationName: form.organizationName.trim(),` → raw | ✅ Killed — same test failed |
| F4b-r2 | `src/views/SignUpView.vue:43` | `name: form.name.trim(),` → raw | ✅ Killed — same test failed |
| F5 | `src/views/SignUpView.vue:22` | email boundary `<= 320` → `<= 9999` | ✅ Killed — `blocks submit on invalid email` failed |
| F6 | `src/views/SignUpView.vue:26` | password boundary `<= 128` → `<= 9999` | ✅ Killed — `blocks submit on invalid password` failed |

**Sensor depth**: lightweight (round-1: 4; round-2: 5, all in scratch with byte-identical restore)
**Result**: round-2 5/5 killed ✅ (round-1 survivors F1/F4 now reliably killed; no survivors remain)

**Why the fix works** (independently confirmed): `setupBehavioral()` (`SignUpView.spec.ts:57-62`) mounts with a `VaInput` stub rendering `<input type="text">` and capturing `type`/`maxlength` as props (`:35-40`), so jsdom's email-value sanitization and any maxlength truncation cannot mask the component's trim; fixtures edge-space all three trimmed fields (`:25-27`); the a11y/render test keeps the real vuestic mount (`:80-89,42-55`).

---

## Interactive UAT Results (if performed)

Not performed — manual browser UAT remains a user-owned Success Criterion per spec/`AGENTS.md` (no E2E in the automated gate).

---

## Code Quality

| Principle | Status |
| --------- | ------ |
| Minimum code / no features beyond asked | ✅ fix touched the spec file only; component functionally unchanged (prettier reformat) |
| Surgical changes | ✅ |
| No scope creep | ✅ behavioral stub confined to tests; real-mount kept for a11y |
| No abstractions for single-use code | ✅ `plainInput` stub is test-local |
| Matches patterns | ✅ |
| Senior engineer would approve | ✅ the stub documents WHY it exists (comment at `:32-34`) |
| Tests map to ACs, non-shallow | ✅ payload/redirect args asserted; boundaries asserted |
| Spec-anchored outcome check | ✅ 11/11 ACs assert spec-defined outcomes; 9/9 UICAD-03 conditions |
| Per-layer coverage | ✅ service + view (render/9 validations/success/4 error statuses/double-submit/a11y) + router |
| Every test maps to a spec requirement (17 SignUpView + 3 signup + 2 router + 3 LoginView new; none unclaimed) | ✅ |
| Guidelines followed: `AGENTS.md` (Vitest + Vue Test Utils, no E2E, deterministic mocks, a11y in DOM) | ✅ |

---

## Edge Cases

- [x] Email edge spaces sent trimmed (UICAD-03): `SignUpView.spec.ts:27,137-146` — now **discriminating**: mutants F1-r2/F4a-r2/F4b-r2 each kill the suite
- [x] Error without `errors` → `detail`/`title` general message: `SignUpView.spec.ts:176,182-185`; source `src/services/api/http.ts:55-58`
- [x] Authenticated user on `/cadastro` → redirect, form not rendered: `src/router/__tests__/router.spec.ts:32-39`
- [x] Password/confirm not left in URL/history: `SignUpView.spec.ts:143-146` (query only `email` + `accountCreated`); "not in memory" not directly assertable (component unmounts) — noted, not counted

---

## Gate Check

- **Gate commands**: `npm run lint` ✅ · `npm run build` ✅ (built in 372ms) · `npx vitest run` ✅
- **Result**: 212 passed, 0 failed, 0 skipped (23 test files)
- **Test count before feature**: 187 · **after feature (round 1)**: 210 · **after fixes (round 2)**: 212
- **Delta**: +25 total (+23 feature, +2 fix F2 rows); no removed or weakened assertions (round-1 tests all retained; error-path tests moved to behavioral mount keep the same role=alert/message/retention assertions)
- **Skipped tests**: none
- **Failures**: none

---

## Fix Verification (round 1 → round 2)

| Round-1 gap | Fix | Evidence | Closed? |
| ----------- | --- | -------- | ------- |
| 1 — trim asserted vacuously (F1/F4 survived) | behavioral VaInput stub + edge-spaced fixtures on all 3 fields | `SignUpView.spec.ts:25-27,32-40,57-62,137-146,164-166`; F1-r2/F4a-r2/F4b-r2 killed | ✅ |
| 3 — email>320 / password>128 untested | two new `it.each` rows | `SignUpView.spec.ts:105-109,115-119`; F5/F6 killed | ✅ |

---

## Requirement Traceability Update

| Requirement | Previous Status | New Status |
| ----------- | --------------- | ---------- |
| UICAD-01, 02, 04..11 | Verified | ✅ Verified |
| UICAD-03 | Needs Fix (round 1) | ✅ Verified |

---

## Summary

**Overall**: ✅ Ready (automated gates; manual browser UAT still recommended for the user-facing flow before release)

**Spec-anchored check**: 11/11 ACs matched spec outcome
**Sensor**: round-2 5/5 mutations killed (incl. re-confirmed kill of both round-1 survivors)
**Gate**: 212 passed, 0 failed, 0 skipped; lint + build green

**What works**: everything verified in round 1 plus discriminating trim coverage and complete 9/9 client-validation boundary matrix.

**Issues found**: none open.

**Next steps**: feature complete; no lessons recorded this round (clean pass — round-1 lessons L-017–L-019 stand).
