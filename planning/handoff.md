# Task handoff: Phase 1 — Quick wins & stability

This is the single active Task record for the handoff workflow. On a fresh session, read the control block, the active stage section, and the named inputs in the control block's reading order; the handoff and referenced files are the sole authority, never prior chat. Verify the worktree baseline and report missing inputs or drift before acting. Review reads the full file. Keep each stage's **Handoff to next stage** self-contained and concise: exact paths, criterion references, commands with short results, and known limits. Never cite prior conversation or "as discussed".

## Control

- **Classification:** bug
- **Phase:** Bug & polish backlog — Phase 1: Quick wins & stability
- **Status:** Dev implementation complete; awaiting Testing approval
- **Current stage:** Dev
- **Approval state:** Original Plan, implementation, and Testing completed historically; Review round 1 found a formatting blocker. In this session the user approved the reworked Slice 1 Plan and gave fresh approval to implement it; implementation, tests, static analysis, and handoff updates are complete.
- **Approval pending:** Approval to start Testing (`/testing`).
- **Next permitted action:** Await approval to load `/testing`; no further writes unless requested.
- **Reading order:** Control block → Dev (Approved Plan, Slices, Handoff to Testing) → named inputs: `TESTING.md`, `apps/web/src/components/Dashboard.tsx`, `apps/web/src/components/Dashboard.test.tsx`, `apps/web/src/lib/dashboard-scroll.ts`, `apps/web/src/lib/dashboard-scroll.test.ts`, `apps/web/src/components/DashboardsProvider.tsx`, `apps/web/src/components/widgets/SpotifyWidget.tsx`, `apps/web/src/components/widgets/spotify-poll.ts`, `apps/web/src/components/widgets/spotify-poll.test.ts`, `apps/web/src/components/widgets/SpotifyWidget.test.tsx`, `packages/api/src/routers/spotify.ts`, `packages/api/src/spotify-context.ts`, `packages/api/src/spotify-context.test.ts`, `packages/api/src/cache.ts`, `packages/api/src/cache.test.ts`, `apps/web/src/app/layout.tsx`, `apps/web/src/app/layout.test.tsx`, `apps/web/src/lib/analytics.ts`, `apps/web/src/lib/analytics.test.ts`, `apps/web/package.json`, `turbo.json`.
- **Worktree baseline:**
  - Branch: main
  - Task base commit: 46eea52
  - Handoff HEAD: 46eea52
  - Expected worktree: tracked modified `AGENTS.md`, `README.md`, `apps/web/package.json`, `apps/web/src/app/layout.tsx`, `apps/web/src/components/Dashboard.test.tsx`, `apps/web/src/components/Dashboard.tsx`, `apps/web/src/components/DashboardsProvider.tsx`, `apps/web/src/components/widgets/SpotifyWidget.tsx`, `docs/known-issues.md`, `docs/smoke-checklist.md`, `packages/api/src/routers/spotify.ts`, `planning/backlog.md` (pre-existing discovery entry preserved plus new Playwright E2E harness item), `planning/in-progress.md`, `pnpm-lock.yaml`, `turbo.json`; tracked deleted `docs/testing.md`; untracked `TESTING.md`, `apps/web/src/app/layout.test.tsx`, `apps/web/src/components/widgets/SpotifyWidget.test.tsx`, `apps/web/src/components/widgets/spotify-poll.test.ts`, `apps/web/src/components/widgets/spotify-poll.ts`, `apps/web/src/lib/analytics.test.ts`, `apps/web/src/lib/analytics.ts`, `apps/web/src/lib/dashboard-scroll.test.ts`, `apps/web/src/lib/dashboard-scroll.ts`, `packages/api/src/spotify-context.test.ts`, `packages/api/src/spotify-context.ts`, `planning/handoff.md`.
- **Latest checkpoint:**
  - Done: Implemented reworked Slice 1 in Dev: new `dashboard-scroll.ts` localStorage read/write/remove helper with validation and storage-failure guards; `Dashboard.tsx` persists rAF-throttled offsets per active dashboard, flushes on visibility hidden/pagehide/cleanup, restores each dashboard offset via isomorphic layout effect on switch/refresh, starts unvisited dashboards at top, and keeps the temporary loading height guard; `DashboardsProvider.tsx` clears stored keys on dashboard delete including active-dashboard cleanup. Added/updated tests, ran static analysis, updated handoff/checklist, and reformatted handoff/AGENTS.
  - Current state: Dev implementation complete; awaiting Testing approval.
  - In-flight work: none
  - Last verified: `pnpm test` passed — 54 files / 368 tests (validators 9/78, core 19/147, api 7/48, web 19/95); targeted Dashboard + helper tests 15/15 passed after final formatting; `pnpm typecheck`, `pnpm lint`, and `pnpm build` passed; targeted Prettier check on all changed/untracked files passed.
  - Checks/tests run: `pnpm test`; `pnpm typecheck`; `pnpm lint`; `pnpm build`; `pnpm --filter @dashvu/web exec vitest run src/components/Dashboard.test.tsx src/lib/dashboard-scroll.test.ts`; targeted `pnpm exec prettier --check --end-of-line auto <changed/untracked files>`.
  - Next action: after approval, load `/testing` to update the Slice 1 coverage map, rerun the full suite, verify the updated manual smoke checklist, and hand off to Review.
  - Open decisions: none

## Decisions

_None yet. Add one line only when a choice is made or reversed; keep settled entries to one line. Fresh sessions and `/audit-decisions` read this record._

- Format: [decision] — **Why:** [reason]; **Alternative:** [key alternative]; **Stage/round:** [stage or review round]; **Status:** [settled | revisit]
- Dashboard scroll behavior: preserve the current window scroll offset when switching dashboards, with the loading placeholder reserving the previous rendered content height — **Why:** prevents the loading skeleton from collapsing page height and clamping scroll position; **Alternative:** scroll to top on switch or restore per-dashboard scroll offsets; **Stage/round:** Plan; **Status:** revisit (superseded by scroll-offset rework)
- Dashboard scroll behavior (rework): store per-dashboard scroll offsets in browser `localStorage` keyed by dashboard ID, restore each dashboard's offset on tab switch and on refresh after content renders, keep the temporary loading height guard, use instant restore, start new/unvisited dashboards at top, clamp shorter dashboards naturally, and remove the stored key when a dashboard is deleted — **Why:** remembers each dashboard position across switches/refreshes without a DB migration and stays viewport/device-local; **Alternative:** server DB per dashboard, in-memory session only, or keeping only height reservation; **Stage/round:** Plan (rework); **Status:** settled
- Spotify playback polling: poll only while playback is playing, an active device is present, and the tab is visible; stop when paused, no active device, or hidden, and refetch on focus/visibility return/controls — **Why:** removes unnecessary polling while paused/inactive/hidden; **Alternative:** slower polling while paused or keep polling while unfocused; **Stage/round:** Plan; **Status:** settled
- Spotify context names: cache server-side via `fetchCached` with a 1-hour TTL keyed by context URI, leaving failed lookups uncached — **Why:** avoids an extra Spotify metadata request on every poll; **Alternative:** resolve only when the context URI changes or leave as-is; **Stage/round:** Plan; **Status:** settled
- Vercel Analytics wiring: add `@vercel/analytics` and render `<Analytics />` from `@vercel/analytics/next` in the root layout only when `process.env.VERCEL === "1"` — **Why:** only emits requests where the Vercel endpoint exists, avoiding local/non-Vercel noise; **Alternative:** always render or gate on production builds only; **Stage/round:** Plan; **Status:** settled
- Task scope: one Task with three slices, Vercel Web Analytics only (no Speed Insights), no DB/schema changes, and `planning/backlog.md` left untouched — **Why:** matches the Phase 1 grouping and preserves the user's pre-existing backlog edit; **Alternative:** split into separate Tasks or fold other phases in; **Stage/round:** Plan; **Status:** settled
- Turbo strict env: declare `VERCEL` on `build` and `dev` tasks only — **Why:** the root layout reads it while the build/dev server runs; lint/typecheck do not consume it; **Alternative:** declare on every task or use loose env mode; **Stage/round:** Dev; **Status:** settled
- Testing coverage approach: add no new tests; map the existing Dev unit/component tests to all acceptance criteria, record a documented browser-E2E exemption (no Playwright harness, tracked in `planning/backlog.md`), and keep real scroll/layout, live Spotify network/device, and Vercel deployment analytics as manual checklist items — **Why:** existing tests already exercise each observable behavior at the component/helper seam; adding duplicate tests would not increase confidence; **Alternative:** add optional tests for the context cache 1-hour TTL expiry and widget-level device-list interval wiring; **Stage/round:** Testing; **Status:** settled
- Testing documentation consolidation: created root `TESTING.md` merging template rules with project testing guidelines/commands, moved the Playwright E2E plan into `planning/backlog.md`, deleted `docs/testing.md`, and updated references in `AGENTS.md`, `README.md`, `docs/known-issues.md`, and `docs/smoke-checklist.md` — **Why:** gives the project a single authoritative testing guide and preserves the E2E plan as backlog work; **Alternative:** leave `TESTING.md` missing and keep guidance in `docs/testing.md`; **Stage/round:** Testing; **Status:** settled

## Manual smoke checklist

_Dev authors the initial task-specific items; Testing verifies and updates them; Review finalizes the final list, stores it when recording the round, and prints it in chat after review. Use concrete actions or commands and expected results; do not merely point to project-wide `TESTING.md` rows. If there is no manual surface, name the deterministic check instead._

- [ ] `pnpm dev`, open two dashboards tall enough to scroll. Scroll partway on dashboard A, switch to dashboard B → B starts at top (if unvisited); scroll B to a different position, switch back to A → A restores its saved offset, then switch back to B → B restores its saved offset. The loading skeleton does not collapse the page or jump while loading. Refresh on A or B → the active dashboard restores its saved offset after content renders. Switch to a much shorter dashboard → the offset clamps naturally without breaking later restores. (Manual browser check; Dev maps unit/component coverage in `dashboard-scroll.test.ts` and `Dashboard.test.tsx`.)
- [ ] With Spotify playback paused or no active device on the dashboard, watch the network tab for a few poll cycles → no recurring `spotify.getPlaybackState` requests occur; press Play on the widget → polling resumes once playback starts. (Manual network check; Testing maps policy coverage in `spotify-poll.test.ts`.)
- [ ] With Spotify playing in a visible tab, observe `spotify.getPlaybackState` requests → they recur about every 10s (about every 5s while the device menu is open); pause via the widget → requests stop after the pause; switch away/hide the tab → no playback or device-list requests while hidden; return to the tab → state refetches once. (Manual network check; Testing maps interval/hidden-tab coverage in `spotify-poll.test.ts` and `SpotifyWidget.test.tsx`.)
- [ ] Open the device menu, then hide the tab → device-list polling stops while hidden and resumes when visible; context label (playlist/album/show) remains correct and updating the context updates the label without extra metadata calls on repeated polls. (Manual check; Testing maps `getDevicesPollInterval` and `spotify-context.test.ts` coverage.)
- [ ] Run `pnpm dev` locally with DevTools Network open and load the app → no request is made to `/_vercel/insights/script.js` or `va.vercel-scripts.com`; run `pnpm --filter @dashvu/web exec vitest run src/app/layout.test.tsx` → both gating cases pass. (Testing confirmed the layout test 2/2; local Network check remains manual.)
- [ ] On a Vercel preview/production deployment, open the app with DevTools Network and the Vercel Web Analytics dashboard → `/_vercel/insights/script.js` loads successfully and a page view is recorded (requires a Vercel project; local behavior is covered by the layout test). (Manual deployment check; no Vercel deployment used in Testing.)
- [ ] Run `pnpm test`, `pnpm typecheck`, `pnpm lint`, and `pnpm build` → all pass. Run `pnpm exec prettier --check --end-of-line auto` on all changed/untracked source and docs files, including `planning/handoff.md` → all pass (normalize `AGENTS.md` around the Turbo-managed block if needed on Windows; full `pnpm format:check` has the documented CRLF caveat in `TESTING.md`).

## Discover

### Direction

- Phase 1 (Quick wins & stability) from the bug & polish backlog discovery (2027-01-01): dashboard scroll jump fix, Spotify pause/inactive polling fix, and Vercel Analytics. Constraints: preserve existing widget/dashboard behavior, no DB changes, keep logs/secrets clean.

### Handoff to Dev

- Concrete Task started from the user-selected Phase 1 backlog items; approved scope and decisions are recorded above and in `planning/backlog.md`.

## Dev

### Approved Plan

- **Scope:** One Task with four slices: (1) reworked dashboard scroll — store per-dashboard scroll offsets in browser `localStorage`, restore each dashboard's offset on tab switch and refresh after content renders, keep temporary loading height guard, clamp shorter dashboards naturally, remove key on dashboard delete; (2a) restrict Spotify playback polling to playing + active device + visible tab, stop device-list polling when hidden, refetch on focus/visibility/controls, and cache context-name resolution server-side; (2b) context-name cache; (3) add Vercel Web Analytics gated to `process.env.VERCEL === "1"`. Out of scope: server-side scroll persistence, backlog Phases 2–5, Speed Insights, DB/schema migrations, unrelated cleanup.
- **Acceptance criteria:**
  - **Slice 1 (rework) — Per-dashboard scroll offsets:** each dashboard's window scroll offset is stored in browser `localStorage` keyed by dashboard ID and restored after its content renders when switching back to it; the active dashboard's offset is restored after a refresh; the temporary loading height guard remains so the skeleton does not collapse the page; new/unvisited dashboards start at top; a shorter target dashboard clamps naturally; offset writes are flushed on switch/pagehide/visibility change; deleting a dashboard removes its stored key; malformed/unavailable `localStorage` leaves the app functional; existing empty/edit/widget behavior is unchanged.
  - **Slice 2a — Spotify polling:** playback polls (10s normally, 5s while device menu open) only when `is_playing` is true, an active device is present, and the tab is visible; polling stops when paused, when there is no active device, or when the tab is hidden; the device-list poll also stops when hidden; focus/visibility return and control actions still refetch/retry as before.
  - **Slice 2b — Spotify context cache:** `resolveContextName` uses `fetchCached` keyed by context URI with a 1-hour TTL; repeated polls for the same URI do not repeat the Spotify metadata request; failed lookups are not cached and retry next time; the playback request itself is unchanged.
  - **Slice 3 — Vercel Analytics:** `@vercel/analytics` is added to `apps/web`; `<Analytics />` from `@vercel/analytics/next` renders in the root layout only when `process.env.VERCEL === "1"`; local/non-Vercel hosts render nothing and emit no `/_vercel/insights` requests; Turbo env declarations are updated if required.
- **Test approach:** red-green unit/component tests per slice: new `dashboard-scroll.test.ts` for storage read/write/remove/validation/failure handling and `Dashboard.test.tsx` for per-dashboard restore on switch/refresh, new dashboard top, height guard, scroll persistence/flush, and shorter-dashboard clamping behavior; existing Spotify polling policy and context-cache tests; analytics gating test/check for `VERCEL === "1"`. Static analysis after implementation: targeted `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`, and targeted Prettier check (`--end-of-line auto`) on touched files. Manual smoke checklist updated in Dev.
- **Likely files/seams:** `apps/web/src/lib/dashboard-scroll.ts` + `dashboard-scroll.test.ts`, `apps/web/src/components/Dashboard.tsx`, `apps/web/src/components/Dashboard.test.tsx`, `apps/web/src/components/DashboardsProvider.tsx` (remove key on dashboard delete), plus existing Slice 2a/2b/3 paths (`SpotifyWidget.tsx`, `spotify-poll.ts`/test, `packages/api/src/routers/spotify.ts`, `spotify-context.ts`/test, `apps/web/src/app/layout.tsx`, `layout.test.tsx`, `analytics.ts`/test, `apps/web/package.json`, `pnpm-lock.yaml`, `turbo.json`).
- **Risks:** jsdom has no real layout/scroll clamping (assert `scrollTo` calls and min-height via spies; manual smoke for real clamping); save-write throttling and refresh/unload flush must use the correct dashboard ID and not record outgoing offset under the incoming dashboard; `localStorage` can be unavailable/disabled (guard with try/catch and SSR checks); SSR/client restore needs an isomorphic layout effect to avoid `useLayoutEffect` warnings and pre-paint flicker; stopped polling means external playback changes while paused are noticed only on refocus/control (accepted tradeoff); `fetchCached` per-instance in-memory/1h TTL; `VERCEL` strict-env and package compatibility already verified previously.

### Slices

- [x] Slice 1 — Dashboard scroll preservation (original height-reservation implementation)
  - **Done when:** Dashboard test proved scroll offset is preserved and the loading placeholder reserved the previous rendered content height; targeted web test passed.
  - **Depends on:** nothing
  - **Status:** superseded by Slice 1 rework
- [x] Slice 1 rework — Per-dashboard scroll offsets
  - **Done when:** storage helper tests and `Dashboard.test.tsx` prove per-dashboard offsets persist in `localStorage`, restore on tab switch and refresh, new dashboards start at top, height guard stays, outgoing offset flushes to the right key, and dashboard delete clears its key; targeted web tests pass.
  - **Depends on:** nothing
  - **Status:** done
- [x] Slice 2a — Spotify polling policy
  - **Done when:** tests cover playing, paused, no-active-device, hidden, and focus/visibility-resume cases; device-list poll also stops when hidden.
  - **Depends on:** nothing
  - **Status:** done
- [x] Slice 2b — Spotify context-name cache
  - **Done when:** repeated lookups for the same URI call the Spotify metadata API once within 1h; failed lookups retry; different URIs resolve independently.
  - **Depends on:** nothing
  - **Status:** done
- [x] Slice 3 — Vercel Analytics
  - **Done when:** local/non-Vercel render omits analytics and `VERCEL=1` render includes it; dependency and any required Turbo env declaration are in place.
  - **Depends on:** nothing
  - **Status:** done

### Changes

- Dashboard content wrapper retains its `ResizeObserver` + `offsetHeight` min-height guard while loading; added `dashboard-scroll.ts` localStorage helpers keyed by dashboard ID and Dashboard persistence/restore logic (rAF-throttled scroll saves, visibility/pagehide/cleanup flush, isomorphic layout-effect restore on switch/refresh, unvisited dashboards top) and Provider key cleanup on dashboard delete including active-dashboard cleanup after effect flush → **Acceptance criterion Slice 1 (rework)** (`apps/web/src/lib/dashboard-scroll.ts`, `apps/web/src/lib/dashboard-scroll.test.ts`, `apps/web/src/components/Dashboard.tsx`, `apps/web/src/components/Dashboard.test.tsx`, `apps/web/src/components/DashboardsProvider.tsx`).
- Spotify playback polling now uses the pure `getPlaybackPollInterval` / `getDevicesPollInterval` policy gated on playing + active device + visible tab; widget tracks `visibilitychange`, refetches on window focus, and applies the hidden stop to devices polling → **Acceptance criterion Slice 2a** (`apps/web/src/components/widgets/SpotifyWidget.tsx`, `apps/web/src/components/widgets/spotify-poll.ts`, `apps/web/src/components/widgets/spotify-poll.test.ts`, `apps/web/src/components/widgets/SpotifyWidget.test.tsx`).
- Context-name resolution moved to `server-only` `spotify-context.ts`, wrapped in `fetchCached` with a 1-hour URI-keyed TTL and uncached failures; router imports it → **Acceptance criterion Slice 2b** (`packages/api/src/spotify-context.ts`, `packages/api/src/spotify-context.test.ts`, `packages/api/src/routers/spotify.ts`).
- Root layout conditionally renders `<Analytics />` from `@vercel/analytics/next` only when `shouldEnableAnalytics()` sees `VERCEL=1`; `@vercel/analytics@^2.0.1` added to `apps/web`; `VERCEL` declared on Turbo `build`/`dev` env → **Acceptance criterion Slice 3** (`apps/web/src/app/layout.tsx`, `apps/web/src/lib/analytics.ts`, `apps/web/src/lib/analytics.test.ts`, `apps/web/src/app/layout.test.tsx`, `apps/web/package.json`, `pnpm-lock.yaml`, `turbo.json`).

### Verification

- **Unit TDD:** Rework: `dashboard-scroll.test.ts` failed red on missing module then passed 5/5; `Dashboard.test.tsx` scroll suite failed red (6 failures) then passed, including active-dashboard delete cleanup, ending at 10/10 tests in the file. Original slices previously red/green: `Dashboard.test.tsx`, `spotify-poll.test.ts` 7/7, `spotify-context.test.ts` 4/4, `analytics.test.ts` 1/1, `SpotifyWidget.test.tsx` 1/1, `layout.test.tsx` 2/2.
- **Static analysis:** `pnpm test` passed — 54 files / 368 tests (validators 9/78, core 19/147, api 7/48, web 19/95); `pnpm typecheck` passed (6 tasks); `pnpm lint` passed (1 task); `pnpm build` passed (Next.js 15.5.27 compiled and generated pages); targeted `pnpm exec prettier --check --end-of-line auto` on all changed/untracked files passed after formatting `Dashboard.tsx`, `Dashboard.test.tsx`, `planning/handoff.md`, and normalizing the Turbo-rewritten `AGENTS.md` managed block. **Environment caveat:** full `pnpm format:check` fails in this Windows checkout on 170 untouched files because `core.autocrlf=true` leaves CRLF working files while Prettier expects LF; check changed/untracked files with `--end-of-line auto` and do not normalize unrelated files.

### Handoff to Testing

- **Plan and criteria:** see Approved Plan above; observable changes are reworked Slice 1 (per-dashboard localStorage scroll offsets), Slice 2a Spotify polling, Slice 2b context cache, and Slice 3 Vercel Analytics with their acceptance criteria, plus the task-specific Manual smoke checklist above (item 1 updated for per-dashboard restore/refresh; item 7 updated for the targeted Prettier command).
- **Changed/untracked paths:** new `apps/web/src/lib/dashboard-scroll.ts`, `apps/web/src/lib/dashboard-scroll.test.ts`; updated `apps/web/src/components/Dashboard.tsx`, `apps/web/src/components/Dashboard.test.tsx`, `apps/web/src/components/DashboardsProvider.tsx`; prior Slice 2a/2b/3 paths `apps/web/src/components/widgets/SpotifyWidget.tsx`, `apps/web/src/components/widgets/SpotifyWidget.test.tsx`, `apps/web/src/components/widgets/spotify-poll.ts`, `apps/web/src/components/widgets/spotify-poll.test.ts`, `packages/api/src/routers/spotify.ts`, `packages/api/src/spotify-context.ts`, `packages/api/src/spotify-context.test.ts`, `apps/web/src/app/layout.tsx`, `apps/web/src/app/layout.test.tsx`, `apps/web/src/lib/analytics.ts`, `apps/web/src/lib/analytics.test.ts`, `apps/web/package.json`, `pnpm-lock.yaml`, `turbo.json`; docs/planning `TESTING.md`, `AGENTS.md`, `README.md`, `docs/known-issues.md`, `docs/smoke-checklist.md`, deleted `docs/testing.md`, `planning/backlog.md`, `planning/in-progress.md`, `planning/handoff.md`.
- **Commands/results already run:** `pnpm test` → 54 files / 368 tests passed; targeted web Dashboard + helper tests → 15/15 passed; `pnpm typecheck` → 6 tasks passed; `pnpm lint` → 1 task passed; `pnpm build` → passed; targeted `pnpm exec prettier --check --end-of-line auto <changed/untracked files>` → passed.
- **Known limits:** no Playwright/E2E harness (per `TESTING.md` / Playwright item in `planning/backlog.md`); real browser layout/clamping/scroll restoration for Slice 1 stays manual (checklist item 1); real Spotify playback/device/network behavior and Vercel deployment analytics remain manual (items 2–6); layout gating is covered by unit test with a mocked analytics component; full `pnpm format:check` has the pre-existing Windows CRLF caveat above and Turbo may rewrite the `AGENTS.md` managed block with LF on Windows.

## Testing

> Historical evidence below covers the original implementation (Slices 2a, 2b, 3 remain valid; Slice 1 is superseded by the approved per-dashboard scroll rework). After Dev implements the rework, Testing must update the Slice 1 coverage map, rerun the full suite, and verify the updated manual smoke checklist.

### Coverage map

| Observable change                                                                                                                                                                              | Acceptance criterion                            | Integration/E2E test or exemption                                                                                                                                                                                                                                                 | Result                       |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Dashboard per-dashboard scroll offsets in `localStorage`, restore on tab switch and refresh, loading height guard retained, key cleared on dashboard delete, unvisited dashboards start at top | Slice 1 (rework) — Per-dashboard scroll offsets | Pending Dev unit/component tests (`dashboard-scroll.test.ts`, `Dashboard.test.tsx`); browser layout/clamping exempt to manual checklist item 1.                                                                                                                                   | Not yet run (rework pending) |
| Spotify playback polling only while playing + active device + visible; stops paused/no-device/hidden; device poll stops hidden; focus/control refetch preserved                                | Slice 2a — Spotify polling                      | Unit policy tests `apps/web/src/components/widgets/spotify-poll.test.ts` (7) plus widget wiring/visibility test `apps/web/src/components/widgets/SpotifyWidget.test.tsx` (1). No live-network E2E; real network/device transitions exempt to manual checklist items 2–4.          | Passed (7/7, 1/1)            |
| Context name resolution cached per context URI for 1h; failures retry; repeated polls skip metadata request                                                                                    | Slice 2b — Spotify context cache                | Unit/cache test `packages/api/src/spotify-context.test.ts` (4) exercising `resolveContextName` over `fetchCached`/`cache.ts` (generic TTL expiry/uncached-failure behavior covered by `packages/api/src/cache.test.ts`, 8 tests); router imports helper directly. No E2E harness. | Passed (4/4; cache 8/8)      |
| Analytics renders only when `VERCEL=1`; local emits no analytics; Turbo env declarations updated                                                                                               | Slice 3 — Vercel Analytics                      | Component/SSR test `apps/web/src/app/layout.test.tsx` (2, analytics module mocked) + helper test `apps/web/src/lib/analytics.test.ts` (1). Real Vercel deployment/network exempt to manual checklist item 6.                                                                      | Passed (2/2, 1/1)            |

**Exemptions / non-blocking coverage notes:**

- No automated browser E2E harness exists (Playwright plan is now tracked in `planning/backlog.md`); real scroll layout/clamping, live Spotify network/device behavior, and Vercel deployment analytics are covered by manual checklist items 1–6.
- Device-list polling is verified through the pure `getDevicesPollInterval` tests rather than a separate widget-level wiring test.
- Context cache 1-hour TTL is passed via exported `CONTEXT_NAME_CACHE_TTL_MS`; generic TTL expiry and uncached-failure behavior are covered in `cache.test.ts` / `spotify-context.test.ts`, not by a separate 1-hour expiry clock test.

### Suite results

- `pnpm test` — passed (Turbo replay: 4/4 tasks cached; core 19 files/147 tests, validators 9/78, api 7/48, web 18/84 = 53 files/357 tests).
- `pnpm exec turbo run test --force` — passed fresh, uncached (4/4 tasks, 0 cached, 4.801s; same 53 files/357 tests).
- `pnpm exec prettier --check --end-of-line auto TESTING.md planning/backlog.md AGENTS.md README.md docs/known-issues.md docs/smoke-checklist.md` — passed.
- Not run in Testing: `pnpm typecheck`, `pnpm lint`, `pnpm build` (Dev/Review static-analysis responsibility); no security/dependency scanners configured (documented in `TESTING.md`).

### Handoff to Review

- **Scope/criteria:** Phase 1 — Quick wins & stability, four observable slices mapped above (Dashboard scroll, Spotify polling, Spotify context cache, Vercel Analytics). Dev Approved Plan and acceptance criteria are in the Dev section.
- **Changed/untracked evidence paths:** Dev paths listed in the Control worktree baseline, including tests `apps/web/src/components/Dashboard.test.tsx`, `apps/web/src/components/widgets/spotify-poll.test.ts`, `apps/web/src/components/widgets/SpotifyWidget.test.tsx`, `packages/api/src/spotify-context.test.ts`, `apps/web/src/app/layout.test.tsx`, `apps/web/src/lib/analytics.test.ts`; test docs `TESTING.md`, `planning/backlog.md` (Playwright backlog item), `docs/known-issues.md`, `docs/smoke-checklist.md`, `AGENTS.md`, `README.md`, deleted `docs/testing.md`.
- **Commands/results:** fresh `pnpm exec turbo run test --force` → 53 files/357 tests passed; `pnpm test` → passed (cached replay); targeted Prettier check on touched docs → passed. Dev verification: `pnpm typecheck` 6 tasks passed, `pnpm lint` 1 task passed, `pnpm build` passed (Review reruns static analysis authoritatively).
- **Manual smoke checklist:** updated in place above; deterministic layout test confirmed, manual items 1–6 remain for user/browser/Vercel verification, and item 7 notes Testing suite rerun plus Review static-analysis ownership.
- **Known limits:** no Playwright/E2E harness; real browser layout/clamping, live Spotify playback/device/network, and real Vercel deployment analytics stay manual; layout test mocks `@vercel/analytics/next`; full `pnpm format:check` has the Windows CRLF caveat; optional 1-hour expiry/widget device-wiring tests intentionally not added per Testing decision.

## Review

### Round 1

- Reviewed 2027-01-01 against Task base `46eea52`: Slice 1–3 criteria/testing evidence passed and static checks passed except formatting. Blocker: `planning/handoff.md` coverage table failed the targeted Prettier check (`pnpm exec prettier --check --end-of-line auto ...`). Non-blocking note: running Turbo in Review rewrote the `AGENTS.md` managed block with LF on Windows (tracked content diff unchanged). Returned for static-analysis failure; then the user approved the reworked Slice 1 scroll Plan in Plan mode, superseding the original Slice 1 behavior and requiring Dev/Testing/re-review after implementation.

### Re-review rounds

- Not yet in Review.

### PR review

- Not yet in Review.

### Completion

- Not yet complete.
