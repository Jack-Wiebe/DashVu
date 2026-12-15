# DashVu

[![CI](https://github.com/Jack-Wiebe/DashVu/actions/workflows/ci.yml/badge.svg)](https://github.com/Jack-Wiebe/DashVu/actions/workflows/ci.yml)

A customizable personal dashboard. This repository is a **pnpm + Turborepo monorepo** containing the
DashVu web application and its shared packages.

## Features

- Sign in with Google and/or Spotify (Auth.js v5, database sessions).
- Multiple dashboards (tabs) with per-user layout persisted in Postgres (Neon + Drizzle): edit mode
  with add/remove, drag-and-drop reorder, and resize.
- Widgets: Spotify player (playback controls, playlist switcher, device selector), Google Calendar
  (month/week/day views + day agenda), image Gallery with canvas filters, Weather, Fun Pack,
  Planner, Generative Art, News, Discover, Dictionary, Map (route planning, saved locations),
  Calculator, and Play widgets (daily word game, trivia, typing test, mini nonogram, decision
  wheel).
- Widget instances are shared across dashboards: name, settings, and content live on the instance,
  while placement lives per dashboard.
- Integrations run server-side via tRPC — no OAuth tokens reach the browser.

## Tech stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS + shadcn/ui · Auth.js v5 · Neon +
Drizzle · tRPC v11 + TanStack Query · Turborepo.

## Requirements

- Node.js `^22.22.2 || ^24.15.0 || >=26.0.0` (24 LTS recommended — matches `engines` in
  `package.json`; the test stack, vitest 5 + jsdom 31, does not run on Node 20)
- pnpm (via `corepack enable`; the repo pins `pnpm@12.4.2`)

## Getting started

```bash
pnpm install
cp .env.example .env   # then fill in the values
pnpm dev               # http://127.0.0.1:3000
```

See [`.env.example`](./.env.example) for the required environment variables. Local OAuth redirect URIs
must use `http://127.0.0.1:3000` (Spotify rejects `http://localhost`).

## Workspace layout

| Path                  | Description                               |
| --------------------- | ----------------------------------------- |
| `apps/web`            | Next.js 15 (App Router) application       |
| `packages/config`     | Shared tsconfig bases + Tailwind preset   |
| `packages/ui`         | Shared presentational components          |
| `packages/validators` | Shared zod schemas                        |
| `packages/core`       | Framework-agnostic pure logic             |
| `packages/db`         | Neon + Drizzle data layer                 |
| `packages/api`        | tRPC routers + server-side Spotify/Google |

## Scripts

| Command             | Description                     |
| ------------------- | ------------------------------- |
| `pnpm dev`          | Start `apps/web` in development |
| `pnpm build`        | Build all packages (Turborepo)  |
| `pnpm lint`         | Run ESLint across the workspace |
| `pnpm typecheck`    | Type-check across the workspace |
| `pnpm test`         | Run Vitest suites (Turborepo)   |
| `pnpm format`       | Format with Prettier            |
| `pnpm format:check` | Check formatting only           |

## Status

Active development. Shipped: the Phase 2 map UX and the calendar day agenda; this branch is a
quality-hardening pass (unit test coverage, save queue, error boundaries, perf cleanups). Next up:
Phase 3 (gallery storage). See [`AGENTS.md`](./AGENTS.md) for the detailed roadmap.

## Documentation

- [`AGENTS.md`](./AGENTS.md) — contributor and AI-agent guide (conventions, security rules, roadmap).
- [`CLAUDE.md`](./CLAUDE.md) — quick reference for Claude Code.
- [`docs/testing.md`](./docs/testing.md) — Playwright E2E plan (planned, not yet implemented).
- [`docs/map.md`](./docs/map.md) — map widget working notes and known issues.

## License

See [LICENSE](./LICENSE).
