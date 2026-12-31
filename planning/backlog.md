# Backlog

All known unfinished work that is not active or completed belongs here: phases, tasks, slices, ideas, and follow-ups. This file stores long-term ideas and approved discovery directions as concise entries; it does not hold handoff files. Promote an idea only when work becomes active, and create `planning/handoff.md` then.

## Standalone tasks and ideas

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

## Follow-ups

- [ ] Configure security/secrets and dependency/vulnerability scanners in CI — from completed 2026-12-30 task; unblocked whenever CI hardening is picked up.
