# Completed

Record tasks here only after the user confirms completion and all chosen review is done, grouped by phase when a phase finishes.

## Standalone tasks

### Task: Empty Home starter, Quick Start wizard, 1×1 default widgets, and resize preview

- **Classification:** feature
- **Completed:** 2026-12-30
- **Outcome:** New users get an empty dashboard named "Home" (migration `0018_tough_union_jack.sql` changes the dashboard name default only), added widgets start at `1w1h`, empty-state/toolbar copy is "Edit"/"Done" with updated prompts, a replayable 5-step Quick Start wizard persists `quickStartDone` in user preferences and can enter edit mode, and resize dragging shows a smooth portal preview with snap emphasis, commit/cancel, keyboard clamping, and remaining-column limits. Key files: `apps/web/src/components/QuickStartWizard.tsx`, `WidgetResizeHandle.tsx`, `SortableWidget.tsx`, `PreferencesProvider.tsx`, `SettingsDrawer.tsx`, `Dashboard.tsx`, `NavBar.tsx`, `apps/web/src/lib/widget-registry.ts`, `packages/core/src/widget-resize.ts`, `packages/api/src/routers/dashboard.ts`, `packages/db/src/schema.ts`, and `packages/db/drizzle/0018_tough_union_jack.sql`.
- **Verification:** Review round 2: `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build`, and uncached `pnpm exec turbo run test --force` (341 tests / 48 files: validators 9/78, core 19/147, api 6/44, web 14/72) all passed; manual smoke checklist confirmed passed by user on 2026-12-30 (including migration `0018_tough_union_jack.sql`).
- **Follow-ups:** Non-blocking recommendation to configure security/secrets and dependency/vulnerability scanners in CI; no other follow-ups recorded.
