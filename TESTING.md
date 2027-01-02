# Testing

This project requires testing for every feature, bug, chore, and refactor. Every approved Plan includes a test approach; the active handoff records stage evidence and the manual smoke-test checklist.

## Current automated safety net

- **Vitest** covers `@dashvu/core`, `@dashvu/validators`, `@dashvu/api`, and `@dashvu/web` (pure logic plus jsdom + Testing Library component tests).
- There is no Playwright/E2E harness yet — the planned harness is tracked in [`planning/backlog.md`](planning/backlog.md). Until it exists, integration/E2E gaps are covered by deterministic unit/component tests or recorded exemptions plus manual smoke checks. Project-wide manual checks live in [`docs/smoke-checklist.md`](docs/smoke-checklist.md).

## Automated checks

- Code changes add or extend unit tests in small red-green TDD slices during Dev. Refactors also preserve a baseline with characterization tests where needed.
- The Testing stage maps each observable behavior change to acceptance criteria and adds or updates integration and E2E tests. Docs/config-only changes or changes with no meaningful integration/E2E surface record an explicit exemption and use deterministic checks plus the manual smoke checklist. Run the full automated test suite and record exact commands/results; product failures return to Dev before Testing reruns.
- Dev runs configured static analysis early. Review reruns the configured formatting/lint, type-checking, static-analysis, security/secret-scanning, and dependency/vulnerability checks in check-only mode as the authoritative final check, without editing source or Git. If a tool is not configured, note that gap instead of claiming it passed.
- Docs/config-only changes use deterministic checks where available (validator, static checks, link checks). Do not contrive assertions for prose.
- If no executable or automated check is possible, the Plan and handoff state why and name the concrete check or verification that replaces it.

Commands for this project:

```sh
# Full Vitest suite across core/validators/api/web (Turborepo)
pnpm test

# Targeted Vitest file/test
pnpm --filter @dashvu/web exec vitest run <path>

# Formatting, linting, and type-checking
pnpm format:check
pnpm lint
pnpm typecheck

# Build all packages (Next.js + workspaces)
pnpm build
```

- **Windows CRLF caveat:** full `pnpm format:check` fails on untouched files in a `core.autocrlf=true` checkout because working files are CRLF while Prettier expects LF. Check only changed/untracked files with `pnpm exec prettier --check <files>` and do not normalize unrelated files.
- **Not configured:** security/secret scanning and dependency/vulnerability scanners. Record this gap rather than claiming a pass.

## Manual smoke-test checklist

Provide one after every feature, bug, chore, or refactor. Each item should name a concrete user action or command, the expected result, and whether it passed. When the change touches the workflow or tracker, include a fresh-session resume check: the handoff alone is the authority, missing inputs or worktree baseline drift stop and ask, recorded approvals do not authorize new writes, and the Decisions record plus `/audit-decisions` work without prior chat. Task-specific manual smoke items belong in the handoff's `## Manual smoke checklist`: Dev authors them, Testing verifies them, and Review finalizes and prints them in chat; project-wide rows in this file remain the reference pool.

### Manual forever

These stay manual and belong in [`docs/smoke-checklist.md`](docs/smoke-checklist.md):

- Real Google OAuth consent screens and scope re-consent (Calendar/Tasks).
- Spotify device transfer and playback on physical devices.
- Browser-native geolocation permission prompts.
- Visual polish judgments (animations, theme transitions).
