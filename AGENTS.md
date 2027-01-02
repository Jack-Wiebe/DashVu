# AGENTS.md

Guidance for AI agents and contributors working in DashVu. Keep this file short: project rules,
hard limits, and pointers. Detailed subsystem docs live in `docs/`.

## Docs index

- [`docs/widgets.md`](docs/widgets.md) — per-widget behavior, auth/provider handling, Notes/sharing/transfer framework, Batch 2 widgets, connectors.
- [`docs/roadmap.md`](docs/roadmap.md) — single source of truth for roadmap, locked decisions, remaining batches, deferred work.
- [`docs/known-issues.md`](docs/known-issues.md) — setup notes, known quirks, follow-up backlog.
- [`TESTING.md`](TESTING.md) — testing guidelines, commands, and manual smoke-check rules.
- [`docs/smoke-checklist.md`](docs/smoke-checklist.md) — manual smoke checklist per batch.
- [`AGENT_SKILLS.md`](AGENT_SKILLS.md) / [`GLOSSARY.md`](GLOSSARY.md) — workflow skill index and terms; [`templates/`](templates/) — handoff/planning/ADR starters.

## Project

DashVu is a customizable personal dashboard (Spotify, Gallery, Calendar, Notes, Maps, productivity
widgets, and more) built as a scalable CRUD app with a real database for user configuration. Keep
the app runnable at the end of every change.

## Git workflow (read first)

- **Never run `git commit`, `git push`, `git amend`, or any other git-mutating command.** The
  maintainer performs all git operations manually. Make and verify changes in the working tree, then
  stop — do not stage, commit, or push.
- Commit messages cover the entire working tree (all pending modified + untracked files are one
  commit). Conventional Commits are enforced (commitlint + husky `commit-msg`); body lines ≤ 100
  chars; multi-line bodies via a message file (`git commit -F <file>`). `pre-commit` runs Prettier
  via lint-staged.

## Monorepo layout

```
apps/
  web/                 Next.js 15 (App Router) application
packages/
  config/              Shared tsconfig bases + Tailwind theme preset
  ui/                  Shared presentational components
  validators/          Shared zod schemas
  core/                Framework-agnostic pure business logic
  db/                  Neon + Drizzle schema + client
  api/                 tRPC routers, connectors, server-side Spotify/Google/Bookmarks proxies
```

## Tech stack

- **Package manager:** pnpm · **Build orchestration:** Turborepo
- **Language:** TypeScript (strict) · **Framework:** Next.js 15 App Router, React 19
- **Styling:** Tailwind CSS + shadcn/ui (Radix primitives)
- **Auth:** Auth.js v5 (`next-auth` beta) + `@auth/drizzle-adapter`, database sessions
- **Database:** Neon (serverless Postgres) + Drizzle ORM
- **Data fetching:** tRPC v11 + TanStack Query v5
- **Target:** Web/PWA only for now

## Commands (run from the repository root)

```bash
pnpm install              # install all workspace deps
pnpm dev                  # run apps/web in dev
pnpm build                # build all packages via turbo
pnpm lint                 # eslint all packages (ESLint CLI)
pnpm typecheck            # tsc --noEmit all packages
pnpm test                 # vitest across core/validators/api/web
pnpm format               # prettier --write
pnpm format:check         # prettier --check
```

Run a single app with a filter, e.g. `pnpm --filter @dashvu/web dev`.

## Environment variables

- Real values live in a **git-ignored `.env` at the repository root**; copy `.env.example` to start.
- Required: `AUTH_URL`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_SPOTIFY_ID`,
  `AUTH_SPOTIFY_SECRET`. Optional: `DATABASE_URL` (Neon; required at runtime for auth),
  `DASHVU_USER_AGENT` (outbound User-Agent; see `packages/api/src/http.ts`).
- Legacy names (`NEXTAUTH_*`, `GOOGLE_CLIENT_ID`, `SPOTIFY_CLIENT_ID`) work as fallbacks in
  `apps/web/src/env.ts`. `apps/web/next.config.js` loads root `.env` explicitly; env is validated at
  runtime in `apps/web/src/env.ts` (`@t3-oss/env-nextjs` + `zod`).
- **Turborepo Strict Mode (v2):** only env vars declared in `turbo.json` (`env`/`globalEnv`) pass to
  CI tasks. App vars (`AUTH_*`, `NEXTAUTH_*`, `DATABASE_URL`, `GOOGLE_CLIENT_*`, `SPOTIFY_CLIENT_*`,
  `DASHVU_USER_AGENT`) are declared on `build`, `dev`, `lint`, `typecheck`; declare any new required
  var there too or `pnpm build` fails env validation at page-data collection.
- **Local OAuth must use `http://127.0.0.1:3000`**, not `localhost` (Spotify rejects localhost
  redirects). Register `.../api/auth/callback/spotify` and `.../api/auth/callback/google`.

## Security rules (must follow)

- Server-only modules **must** start with `import "server-only";` (e.g. Spotify, Google, bookmarks
  fetch/icon helpers).
- Never send secrets or OAuth refresh tokens to the client; never use `NEXT_PUBLIC_*` for secrets;
  never commit `.env` or print token values in logs/toasts.
- Spotify and Google tokens live in the `account` DB table and refresh server-side in
  `packages/api/src/spotify.ts` / `google.ts`. The client session exposes only `id`, `name`, `email`,
  `image`, `hasSpotify`, `hasCalendar`, `hasTasks`; never add tokens to the session.
- Validate ownership on widget-content procedures; no secrets or long-lived signed URLs to the client.

## Core conventions

- Do not add comments unless they add real value. Client Components must declare `"use client"`.
- **Widgets:** follow `WidgetConfig` (`apps/web/src/types/widget.ts`), render through
  `apps/web/src/components/Widget.tsx`, and register in `apps/web/src/lib/widget-registry.ts`
  (`WIDGET_REGISTRY`: kind → `{ Type, Icon, defaultTitle, group }`). `Type` is a
  lazy-loaded chunk; the kind enum lives in `@dashvu/validators` (`widgetKindSchema`). Widget `size`
  is a grid token (`WxH`, width 1–3, height 1–6) mapped to Tailwind col/row-span classes by
  `widgetSizeClasses` — never store raw Tailwind classes in DB; grid uses `auto-rows-[24rem]`.
- **Search UIs:** reuse shared `SearchCombobox` (`apps/web/src/components/SearchCombobox.tsx`,
  `menuSurfaceClass`, `useOnClickOutside`, Esc; adaptive above/below placement). Render searches in
  the widget's non-scrolling area — `overflow-y-auto` ancestors clip dropdowns. Read
  [`docs/widgets.md`](docs/widgets.md) before changing a widget, connector, auth/provider behavior,
  sharing/transfer, or bookmark icon handling.
- **Dashboards/tabs:** multiple tabs per user; server layout bootstraps via
  `dashboard.bootstrap()` (`{ dashboards, activeId, active }`); client store
  `DashboardsProvider.tsx`; `setActive` persists `userPreferences.activeDashboardId`; first dashboard
  is created empty and named "Home". Tab management gated to edit mode; click always switches.
- **Layout & instances:** client auto-saves placement via `dashboard.saveLayout`
  (`kind`/`size`/`position`/`groupId`) through a serial save queue. A `widgetGroup` is the widget
  **instance** (per user/kind: name, settings jsonb, content); a `widget` row is only a placement on
  a dashboard. Settings are per-instance; size/position per-placement. `saveLayout` resolves groups
  via `resolveWidgetGroupIds` (`packages/api/src/groups.ts`), reusing owned `groupId`s/shared
  instances; instances persist after their last placement is deleted. `Widget.tsx` waits until
  `groupId` is known before mounting a widget body.
- **Content widgets:** tables keyed to `widgetGroup.id` (`ON DELETE CASCADE`). Procedures take
  `widgetId`/`groupId`, verify `widget → dashboard → userId` and scope rows by group; item mutations
  join back to `widgetGroup.userId`. Return dates as ISO strings (no superjson transformer).
- **Database:** `drizzle-orm/neon-http` **does not support `db.transaction`** — write multi-step
  operations sequentially. Schema changes: edit `packages/db/src/schema.ts`, run
  `pnpm --filter @dashvu/db db:generate`, commit generated SQL in `packages/db/drizzle/`; the user
  runs `db:migrate`.
- **Server/data access:** tRPC routers in `packages/api` (`appRouter`); handler
  `apps/web/src/app/api/trpc/[trpc]/route.ts`; client hooks `apps/web/src/lib/trpc/client.tsx`.
  Put pure logic in `@dashvu/core` and shared validation in `@dashvu/validators` rather than
  duplicating in `apps/web`.
- **Tests:** Vitest colocated (`src/**/*.test.ts`, component `*.tsx` jsdom + Testing Library); import
  assertions explicitly from `vitest`. `@dashvu/api` Vitest resolves `react-server` so `server-only`
  modules are testable; `apps/web` maps `@/`. Run `pnpm test`.

## Known gotchas

- Next 15.5.27 `pnpm build` intermittently fails with `Invariant: no direct app page entry found for
/_not-found`; re-run or `rm -rf apps/web/.next`.
- `cache.ts`/`ratelimit.ts` (and bookmark icon cache) are per-instance in-memory.
- See [`docs/known-issues.md`](docs/known-issues.md) for Calendar/Tasks setup, migrations, backlog.

<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": false` in the root `turbo.json` or `turbo.jsonc` to opt out; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->

<!-- BEGIN agent-workflow-pack -->

# Agent workflow

Human-approved workflow for project work. `AGENT_SKILLS.md` is the skill index; read `GLOSSARY.md`
for workflow terms and `.opencode/skills/<id>/SKILL.md` for stage detail. Use `/workflow` as the
default entrypoint (`@workflow` in opencode).

## Hard limits

- **Never run a Git mutation or database migration.** Git mutations (`add`, `commit`, `push`,
  `restore`, `checkout`, `switch`, `reset`, `rebase`, `merge`, `stash`, `pull`, `fetch`, `tag`,
  `branch`, `clean`, `cherry-pick`, `revert`, `mv`, `rm`, `config`, `worktree`, `update-ref`,
  `apply`, or editing `.git/`) and migrations/rollbacks/resets/seeds are performed by the user
  alone. Read-only Git inspection is expected. Hand over a suggested commit message instead. Editing
  migration source files as code is allowed.
- **Do not silently create planning, glossary, ADR, research, or other project files.** Ask first.
- **Confirmed secrets block handoff.**
- Loading a skill or reading instructions never grants approval and never overrides these limits.

## Modes, stages, and gates

- **Modes are harness permissions:** Plan mode inspects/interviews/plans without writing; Build mode
  permits a specifically approved write. Only the user switches modes; a mode is not a stage.
- **Stages:** Discover (`/discovery`), Dev (`/feature`, `/bug`, `/chore`, `/refactor`), Testing
  (`/testing`), Review (`/commit-review`; optional `/pr-review`). Use these stage names.
- **Approval is narrow and per-session:** Plan approval permits only writing the approved Plan/
  handoff in a Build-mode step; implementation, tests, and stage entry need fresh approval. Prior
  session approvals are historical; a direct skill invocation is consent to enter that stage in the
  current session. Every stage stops and asks before loading a successor; no skill auto-loads the
  next stage. A user request to skip the workflow waives gates for that task but keeps hard limits
  and material uncertainty checks.
- **Tracking/handoff:** the single active Task record is `planning/handoff.md` (from
  `templates/planning/handoff.md`) with control block, Decisions, Manual smoke checklist, and
  Discover/Dev/Testing/Review areas; `planning/backlog.md`, `in-progress.md`, `completed.md` are
  concise indexes. This project has not initialized `planning/` yet — keep existing
  `docs/roadmap.md`/`docs/smoke-checklist.md` authoritative and ask before creating planning files.
  Fresh sessions read the control block, active stage section, and named inputs only, verify the
  worktree baseline, re-approve writes, and report drift instead of resetting. Record decisions
  (settled/revisit) and update the checkpoint at stage boundaries.
- **Interview method:** before planning, map unresolved decisions, gather facts yourself, and ask
  all currently answerable questions in one `question` picker round (recommended option first,
  labeled Recommended). Every picker includes a **Dig deeper (pros/cons)** option; if selected,
  display visible pros/cons for every option before re-asking the same question. Confirm shared
  understanding before presenting the Plan.
- **Dev:** Plan mode proposes Plan (acceptance criteria, tests, files/seams, risks); after Plan
  approval a Build-mode step writes the handoff/Plan/Slices only; after fresh approval implement in
  small red-green unit TDD slices, run static analysis, author a concrete Manual smoke checklist in
  the handoff, stop and ask before Testing. Material scope changes need a new Plan/approval.
- **Testing:** maps observable changes to integration/E2E coverage or a documented exemption; edits
  tests/docs only; runs full suite with exact results; verifies/updates checklist; returns product
  failures to Dev; stops before Review.
- **Review:** `/commit-review` is read-only, verifies complete handoff/criteria/testing/static
  analysis, finalizes and prints the Manual smoke checklist in chat, and always supplies a
  Conventional Commits suggestion in the prescribed blockquote-banner/nested-`text` fence format
  with no double quotes (use single quotes/backticks). Findings return to Dev/Testing; records are
  appended only after approved Build-mode writes. `/pr-review` is read-only per-criterion
  met/gap/unverified reporting. Complete a Task only after user confirms all chosen review; update
  `planning/completed.md`, clear `in-progress`, delete the handoff.
- Optional helper skills are installed-only; recommend at most one with brief benefit and ask before
  using unless directly invoked. `/discovery` may research current facts in-session but asks before
  persistent artifacts.

<!-- END agent-workflow-pack -->
