# Known issues & TODO

Detailed setup notes, known quirks, and follow-up work. Keep [`AGENTS.md`](../AGENTS.md) to the
short critical gotchas and link here.

## Runtime & migrations

- `DATABASE_URL` must be present at runtime for auth; the app builds without it (placeholder
  connection string + `force-dynamic` layout). Run `pnpm --filter @dashvu/db db:migrate` once
  configured; migrations `0016` (wipes old text notes) and `0017` (`habit.color`,
  `bookmark.faviconUrl`) apply on top of `0015`.

## Google Calendar & Tasks

- Uses `react-big-calendar` (month/week/day) + `date-fns` (`dateFnsLocalizer`); the widget fetches
  events via `calendar.getEvents` and shows a reconnect prompt when `hasCalendar` is false. Enabling
  the Google Calendar API + consent-screen scope is a manual Cloud console step (see `.env.example`).
- `calendar.getEvents` fans out over the user's **entire calendar list** (`calendarList.list` with
  `showHidden: true`, including shared/subscribed/hidden calendars; `freeBusyReader` entries are
  filtered out in code) with bounded concurrency + a 60s per-calendar cache;
  `calendar.listCalendars` backs the per-instance filter.
- `widgetGroup.settings.hiddenCalendarIds` is an **exclude list** (all calendars shown by default,
  new ones appear automatically), editable in Settings drawer → Widget settings → Calendars.
- Events carry `color`/`foregroundColor` from their calendar (applied via `eventPropGetter`) and a
  compound `id` (`<calendarId>:<eventId>`) to avoid cross-calendar collisions.
- Two **synthetic** calendars are exposed alongside the real ones: `__birthdays__` ("Birthdays") is
  derived from Primary's `eventType: "birthday"` events (Primary is fetched even when hidden so
  Birthdays still works), and `__tasks__` ("Tasks") comes from the Google Tasks API via
  `getTasksClientForUser` — each dated task becomes an all-day event on its `due` date, and undated
  tasks appear on the client-local `today`. (`due` is the scheduled date; the newer Google Tasks UI
  "deadline" is not exposed by the API, so task events link to the task via `webViewLink` instead.)
- The client sends `timeMinDate`/`timeMaxDate`/`today` as `YYYY-MM-DD` to avoid UTC boundary bugs;
  tasks are fetched unfiltered and range-filtered server-side because the Tasks API drops undated
  tasks when `dueMin`/`dueMax` are set.
- Tasks require the `tasks.readonly` scope (`hasTasks` in the session); enabling the Google Tasks
  API + scope on the consent screen is a manual Cloud console step, then the user must re-connect
  Google once. `calendar.getEvents` returns `{ events, tasksError }` (`tasksError` is `"disabled" |
"scope" | "unknown" | null`) so the widget can show an inline hint (with a reconnect action for
  `scope`) instead of failing silently.

## Build & infrastructure

- `pnpm build` (Next 15.5.27) intermittently fails with `Invariant: no direct app page entry found
for /_not-found`: `app-paths-manifest.json` comes out with only some entries (`/page` +
  `/api/trpc/[trpc]` observed both times) although all routes compiled. Not caused by app code —
  hit across unrelated changes and clean builds (~2 in 11 observed); re-run the build, or
  `rm -rf apps/web/.next` if it persists. `next@15.5.28/29` may contain a fix (not yet upgraded).
- `cache.ts` / `ratelimit.ts` are per-instance in-memory; correct for a single server, decorative
  under serverless/multi-instance. Swap to Redis/KV via the existing documented seams (`fetchCached`,
  `rateLimit` signatures) once the deployment target is decided.
- The bookmark icon route's 24h in-memory cache has the same per-instance limitation.
- Playwright E2E is planned but not set up — tracked in [`planning/backlog.md`](../planning/backlog.md).

## Backlog / follow-ups

- Split `MapWidget.tsx` (~1,218 lines) into hooks and subcomponents (target layout sketched in the
  quality plan). Its prerequisite — the `exhaustive-deps` cleanup — is already done.
- Export/import layout and richer per-widget settings fields are still TODO.
- Optional Notes follow-ups: task-list checkboxes + preserve-checked-state setting (deferred), and
  editing-feedback ideas saved for a later pass.
