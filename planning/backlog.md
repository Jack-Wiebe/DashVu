# Backlog

All known unfinished work that is not active or completed belongs here: phases, tasks, slices, ideas, and follow-ups. This file stores long-term ideas and approved discovery directions as concise entries; it does not hold handoff files. Promote an idea only when work becomes active, and create `planning/handoff.md` then.

## Standalone tasks and ideas

- [ ] Implement Playwright E2E harness (planned) — browser-level automation for full-stack flows; unblocked whenever CI/E2E hardening is picked up.
  - **Goal & scope:** Automate the full-stack flows that unit tests cannot reach — real UI, real tRPC, real database: auth (sign-in page renders, session bootstraps the dashboard layout, signed-out redirect); dashboard CRUD (tab switch / add / rename / delete / drag-reorder; active tab persists across reload); widget lifecycle (add, remove, drag-reorder, resize, edit-mode toggle; optimistic save followed by reload verification); settings (drawer open/close with Esc and outside click, instance switch/create/rename, theme and reduce-motion persistence); Map (search + select, click-to-add, pin toggle, optimize, saved locations, all route-mocked); Gallery (upload flow with mocked storage, filter application, current-image persistence); Calendar (month/week/day render, event modal, `+N more` day agenda, task links). Once the harness exists, also cover cross-user ownership (e.g. `saveLayout` group kind-mismatch, gallery/map/fun-pack ownership checks) with two seeded users.
  - **Stays manual:** Real Google OAuth consent screens and scope re-consent (Calendar/Tasks), Spotify device transfer and playback on physical devices, browser-native geolocation permission prompts, visual polish judgments (animations, theme transitions); see `TESTING.md` and `docs/smoke-checklist.md`.
  - **Harness plan:**
    - Test database: Option A dedicated Neon branch per CI run (instant, disposable, matches production Postgres exactly); Option B containerized Postgres (e.g. `postgres:16`) for local runs (free, offline, minor dialect risk versus Neon). Decide at implementation time. Setup runs migrations (`pnpm --filter @dashvu/db db:migrate`) and seeds a known user before the suite.
    - Authentication: production uses Google OAuth + database sessions; E2E must not depend on Google. Planned test-only sign-in path active only when an `E2E` env flag is set — a credentials provider enabled in test mode (recommended for M1; covers the sign-in form) or direct session-row injection into the test DB before the run (faster, skips the sign-in UI).
    - Third-party APIs: intercept Spotify, Google Calendar/Tasks, weather, news, and map engines with Playwright route mocking (`page.route`) serving recorded fixtures; no live third-party calls in CI — deterministic, fast, and free.
    - Isolation: parallel runs must not share state; one seeded user (or schema) per worker so tests stay independent.
  - **Structure:** `playwright.config.ts` at the repo root with `webServer: pnpm dev` reusing `http://127.0.0.1:3000`; tests in `e2e/`, one file per flow (`dashboard.spec.ts`, `map.spec.ts`, …); page objects in `e2e/pages/` for repeated regions (NavBar, SettingsDrawer, widget chrome); route-mock payloads in `e2e/fixtures/`; `@playwright/test` as a root devDependency, browsers installed via `npx playwright install --with-deps chromium`; start with chromium only, add Firefox/WebKit once the suite is stable.
  - **CI:** separate workflow job (e.g. `.github/workflows/e2e.yml`) with independent browser cache and failure artifacts (trace + screenshot); depends on the main build job; runs on PRs once M1 is green (or nightly until flaky-free); never touches production services (test DB only, all third-party traffic mocked).
  - **Milestones:** M1 Auth + dashboard smoke — automates the baseline smoke checklist and ships the harness (config, test DB, sign-in path); M2 Widget lifecycle — add/remove/drag/resize, settings drawer, instances, theme; M3 Map + gallery — route-mocked search/pin/optimize/saved locations, upload + filters; M4 Calendar — views render, event modal, `+N more` agenda, task links. Each milestone lands in its own commit; M1 includes the harness.
- [ ] Discovery: platform & product opportunities (2026-12-31) — post-Batch-2 direction scan with ranked candidates; none promoted to active work yet.
  - **Approved direction:** Personal / private-group audience, free-tier & low-ops constraints, pause widget expansion for platform work; find new opportunities.
  - **Findings:** PWA target has no manifest/icons/service worker (`apps/web/public` only SVGs; `layout.tsx` metadata minimal); export/import layout still TODO (`docs/known-issues.md`); sharing/transfer is same-user only (`packages/core/src/transfer.ts`); in-memory cache/rate-limit and undecided deployment target (`docs/known-issues.md`); no E2E, CI lacks `format:check` + dependency/security scanners; README status and `docs/map.md` drift; only Dark/Light themes; widget search only in Add-widget menu.
  - **Candidates (hypotheses, not planned):**
    1. Backup & portability (recommended) — validated JSON export/import of layouts/instances/settings/content, dashboard duplicate, starter templates for Quick Start.
    2. Installable PWA shell — manifest/icons/metadata first; offline app-shell caching deferred until deployment target is set.
    3. CI & E2E hardening — `format:check`, dependency/security scanners, Playwright M1 harness.
    4. Global command palette — Cmd/Ctrl+K dashboard switch, add widget, settings.
    5. Private-group sharing — cross-user read-only dashboard link/member view; defer until account model/ownership is clarified.
    6. Personalization extras — more themes/accents/density.
  - **Risks/unknowns:** deployment target undecided; "private group" account model ambiguous; Neon-http has no transactions (imports must be idempotent/sequential); intermittent Next 15.5.27 `_not-found` build failure.
- [ ] Discovery: bug & polish backlog (2027-01-01) — user-reported dashboard bugs/ideas reviewed; 12 active items phased, 5 dropped/blocked; none promoted to active work yet.
  - **Phase 1 — Quick wins & stability:** Dashboard scroll fix; Spotify pause/inactive polling fix; Vercel Analytics.
  - **Phase 2 — Sharing & transfer:** Planner → Notes; Calendar event sharing (share-only) incl. source-aware synthetic events and Countdown receiver.
  - **Phase 3 — Widget polish:** Gallery image/filter cache then dissolve slideshow; Spotify volume; Dictionary fuzzy matches.
  - **Phase 4 — Game progress & stats:** Trivia/Nonogram progress persistence (Daily Word pattern); Trivia stats.
  - **Phase 5 — Keyboard & hotkeys:** Phase 1 core keyboard navigation/hotkeys.
  - **Settled decisions:**
    - Gallery dissolve: play/pause + manual steps, starts paused; shuffle bag over all 29 filters incl. Original; per-widget configurable hold/dissolve (suggested 4s/700ms), transient auto-play, manual filter persists; pause on hover/hidden tab; reduced motion instant and no auto-start.
    - Calendar sharing: no Google writes; Share in CalendarViews + CalendarAgenda; all events source-labelled; undated Tasks excluded from Countdown; full details incl. description; Notes one section, Planner one todo `Title — when`, Countdown one item (label ≤60, local start, max 8); Countdown new transfer receiver.
    - Trivia stats: daily completed only; completion-based streak; games played, best, average, current/best streak, perfect rounds, 0–10 distribution; in-widget panel; progress records ignored; 400-row history window assumed.
  - **Assumptions to revisit:** Gallery shuffle includes Original; Trivia stats limited to existing 400-row history unless server-side aggregation added; Calendar source labels generic; hidden/untimed events follow existing detail rendering.
  - **Dropped/blocked:** Skills SWOT + Spec and Discovery agent chatbot (other project); Daily Fun Pack share to Notes (already implemented per item); Countdown → Calendar (blocked by no Google writes).
  - **Findings:** Dashboard scroll jump caused by loading skeleton collapsing height and no scroll handling; Spotify poll runs unconditionally plus context-name lookup each poll; Gallery only receives `className`, resize refetches image, settings unused; Daily Word persists per guess while Trivia/Nonogram only save at completion; trivia question cache TTL 10 min; Calendar router omits `description`; transfer targets limited to same dashboard.
  - **Risks/unknowns:** no active work/Plan/handoff yet; uploaded Gallery image persistence still depends on deferred R2/S3 Phase 3; Vercel deployment required for analytics; larger/underspecified items remain (full keyboard audit later phase, Gallery configurable UI validation).

## Follow-ups

- [ ] Configure security/secrets and dependency/vulnerability scanners in CI — from completed 2026-12-30 task; unblocked whenever CI hardening is picked up.
