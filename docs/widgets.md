# Widgets, auth, and integrations

Detailed behavior and constraints for widgets, sharing, connectors, and auth/provider integration.
Read this before changing a widget's behavior, the transfer framework, or auth/provider handling.
The core widget contract lives in [`AGENTS.md`](../AGENTS.md).

## Dictionary & keyless connectors

Keyless data widgets read through the connector registry
(`packages/api/src/connectors/registry.ts`, `getConnector(id).invoke(...)`): one connector per source,
registered in `CONNECTORS` and mirrored in `connectorIdSchema`.

The `dictionary` widget composes the `dictionaryApi` connector (definitions/phonetics,
dictionaryapi.dev) with `datamuse` (synonyms/antonyms) via the `dictionary` router. When
`dictionaryApi` is slow/unavailable the router falls back to the reliable `wiktionary` connector
(Wikimedia REST, definitions only), so lookups still resolve. Its Word of the Day is picked
deterministically from `WORD_OF_THE_DAY` in `@dashvu/core`. Outbound requests via `fetchWithRetry`
take an optional `timeoutMs` (AbortController) so a dead origin fails fast.

## Map

The `map` widget (kind `map`) is a route planner: it composes the `photon` connector
(geocode/reverse, Komoot), `osrm` (driving/cycling/walking routes + TSP via `trip`) and `transitous`
(MOTIS public-transit itineraries) through the `map` router (`packages/api/src/routers/maps.ts`). A
`valhalla` connector implements the same normalized `RouteResult` and can replace OSRM by switching
`ROUTING_ENGINE` there.

- Per-instance state (`mode`/`points`/`pinnedIds`, see `mapSettingsSchema`) is persisted in
  `widgetGroup.settings` via `onSettingsChange`; `points[0]` is the origin, the last point is the
  fixed destination, and the rest are stops (legacy `origin`/`stops` settings are migrated on load;
  the UI labels the list "Stops").
- Optimize works and stays. Any point can be pinned; start/end are fixed by default. Pinned middle
  stops stay at their exact position; `map.optimize` splits the route into segments between fixed
  anchors (origin, pinned stops, destination), optimizes each segment, and falls back to
  `nearestNeighborOrder` from `@dashvu/core` on engine failure. OSRM uses
  `source=first&destination=last` and `waypoint_index` is inverted into visiting order (never
  returned directly).
- Map search is always visible in the map's non-scrolling area and follows the shared search
  pattern. The `+` button toggles click-to-add mode; map clicks add only in that mode (with a visible
  pin/cursor cue), selecting a search result adds immediately and exits the mode, and clicking `+`
  again exits. `Use my location` is the crosshair inside the search bar and adds a stop.
- Saved locations are **per user** (`savedLocation`,
  `map.listSavedLocations`/`create`/`import`/`rename`/`remove`), shared across map instances, shown
  only in the quick-add list as chips with a kebab menu, and never drawn as map markers. Legacy
  per-instance `favourites` are imported once, deduped by coordinates, then cleared only after
  success.
- Per-user map state (`lastKnownLocation`, `geolocationPromptedAt`) lives in
  `userPreferences.settings.map` via `map.getUserState`/`updateUserState`; `user.updatePreferences`
  merges settings keys so theme/reduce-motion writes cannot wipe it. New empty map instances request
  geolocation once (persisted prompt timestamp; denied/unavailable falls back to the last known
  location); new instances use current location as origin when allowed, otherwise show the empty
  prompt.
- The Leaflet canvas (`MapCanvas.tsx`) is dynamic-`ssr:false` like `WeatherRadar.tsx` and uses
  `Marker` + `divIcon` (so markers are draggable) and `Polyline` (no marker-icon assets); it is
  `isolate`d so Leaflet's internal z-indexes can't paint over modals/dropdowns. The Leaflet
  container is a dedicated child with a **stable className**; never put dynamic React classes or
  React children on it, or React will overwrite Leaflet's classes and blank the map. The map is
  resizable (drag handle, session-persisted) and the stops list fills the remaining height.

## Spotify

- Playback bar uses local progress interpolation between polls and corrects on each poll; anchor to
  the local receipt time (`dataUpdatedAt`), not Spotify's server `timestamp`.
- The widget header has a device selector. Devices and playback state refresh every 5s while the
  selector is open; `NO_ACTIVE_DEVICE` shows available devices plus a hint to open Spotify on a
  device.
- Selecting a device derives the desired play/pause state from live playback before transferring
  (playing starts immediately on the new device; paused stays paused), then polls until the new
  device, track, and play state are reflected. Transfer errors stay inline in the selector.
- When overriding `authorization` on a provider whose default is a **string** (e.g. Spotify:
  `authorization: "https://accounts.spotify.com/authorize?scope=..."`), you must re-specify `url`, or
  Auth.js's deep-merge replaces the string with `{}` and drops the endpoint (causes `TypeError:
Invalid URL` in `getAuthorizationUrl`). Use `authorization: { url, params: { scope } }`.

## Calendar, Tasks & auth handler

- Calendar is month view only. Clicking `+N more` opens a centered day agenda modal styled like the
  event details modal; selecting a row swaps to the detail pane with Back and prev/next stepping;
  clicking a regular event opens the existing detail modal. Mobile stays a centered scrollable modal
  for now. Esc/overlay step back one level (detail → list → dismiss).
- Google Calendar uses `react-big-calendar` + `date-fns`; setup/scope details, synthetic
  `__birthdays__`/`__tasks__` calendars, timezone-safe date inputs, and Tasks scopes live in
  [`known-issues.md`](./known-issues.md#google-calendar--tasks).
- `apps/web/src/app/api/auth/[...nextauth]/route.ts` is a **custom handler** — do not revert it to
  `export const { GET, POST } = handlers`. Next normalizes `127.0.0.1`/`[::1]` → `localhost` inside
  `NextRequest`/`NextURL`, which would make Auth.js emit `http://localhost:3000` redirect URIs
  (unacceptable: Spotify only allows loopback IP literals). The route rebuilds the request from
  `AUTH_URL` and calls `@auth/core`'s `Auth()` directly with the config exported from `src/auth.ts`.
- Auth.js does **not** refresh tokens/scope for an already-linked account on re-sign-in. To pick up
  new scopes (e.g. Calendar), the `signIn` callback in `apps/web/src/auth.ts` upserts the Google
  account's tokens/scope when the provider returns fresh credentials.

## Notes + sharing + transfer framework

- The `notes` widget is a TipTap v3 notebook (`notePage` tabs + stacked rich `note` sections with
  TipTap JSON `content` and plain-text `text`; old text-only notes were wiped in migration `0016`).
  The active tab lives in `widgetGroup.settings.activePageId`; deleting the last normal page
  auto-recreates "Page 1"; the pinned **Inbox** page is created lazily on the first received share
  and stays pinned last (no menu/drag).
- Sharing always sends one rich `note` payload from `@dashvu/core` (`buildNoteSectionPayload`/
  `buildNoteTabPayload`, list/plain helpers in `core/src/notes.ts`); `TRANSFER_RECEIVER_CAPABILITIES`
  maps both `planner` and `notes` to `note`, and `bookmarks` to `link`. Sources exclude their own
  Notes instance.
- Planner parses list items into individual todos (`buildPlannerTodoTexts`, fallback single truncated
  todo) via `planner.createMany`/`removeMany`; Notes stores the section in the receiver's Inbox via
  `notes.receive` (external Dictionary/Fun Pack sources keep source captions; Notes→Notes shares are
  caption-less). Tab sharing (three-dot menu, other Notes instances only) flattens the page into one
  note.
- `SendToMenu` is a click-only icon popover (Share icon; absolutely attached inside its relative
  wrapper so it scrolls naturally with the trigger; flips/caps height against the nearest scroll
  container on open/resize; hidden with no compatible targets) and the toast offers Undo plus Open
  (switches the receiver's active page to Inbox and scrolls it into view).
- Section editing chrome (toolbar + drag handle/share/move/delete) only renders while the section is
  focused; sections drag within a tab and can be dragged over another page tab (hover switches pages
  mid-drag) via `notes.moveSection`; the page three-dot menu always shows Share tab (disabled when no
  other Notes instance exists). `SearchCombobox` flips results above when the field sits in the
  lower half of its widget `<section>`.
- Switching widget instances syncs server `title`/`settings`/`groupId` immediately, remounts the
  widget body by group key, and invalidates widget queries so data reloads without a page refresh.

## Batch 2 productivity widgets

Batch 2 widgets use inline widget settings panels and pure helpers in `@dashvu/core` (`habits.ts`,
`focus-timer.ts`, `countdown.ts`, `world-clock.ts`, `bookmarks.ts`).

- **Habits**: per-user habits + check-ins via the `habits` router; per-instance `habitIds` subset
  where unset = all and first edit materializes the subset. Three tabs: Today (one-tap list with
  7-day strip/past-day toggles/progress), Streaks (vertical large rings), History (read-only
  HabitKit-style grids grouped by Daily/Weekly with filter toggles + multi-select habit picker with
  Current/Best/30-day or 4-week stats); History picker sits at the bottom, and cells never toggle.
  Full-widget Manage view for add/edit (name, cadence/target, color swatches/custom/auto), visibility
  checks, and "Delete everywhere?" confirm. Stored `habit.color` from migration `0017` with
  deterministic palette fallback.
- **Focus timer**: state in per-instance settings (`workMin`, `breakMin`, `status`, `mode`, `endsAt`,
  `remainingMs`); completion stops at the next mode waiting for Start (no auto-start/daily target),
  with chime, Notification (requested on first Start), and toast.
- **Countdown**: up to 8 label/date cards in per-instance settings; cards show days left / Today /
  days ago and roll over locally.
- **World clock**: local timezone row always first, `SearchCombobox` over `WORLD_CITIES`, max 12
  saved cities, persisted 12/24h toggle, hour-based day/night shading, live ticking.
- **Bookmarks**: speed-dial tile grid (per-instance router + SSRF-guarded server metadata fetch in
  `packages/api/src/bookmarks.ts`: http(s), DNS private/loopback rejection, manual redirect
  revalidation, 5s timeout, 100KB cap; discovers `faviconUrl` stored via migration `0017`). The
  authenticated same-origin route `/api/bookmark-icon?id=<bookmarkId>` fetches icon bytes server-side
  (SSRF-safe redirects, 512KB/content-type caps, CSP/nosniff, in-memory cache; stored `faviconUrl` →
  `/favicon.ico` → lazy page metadata discovery) so CORP/hotlink/mixed-content failures don't blank
  icons, with globe fallback on failure. Supports edit title/URL, drag reorder (disabled while
  filtering), filter + Enter opens first result, single-URL add, bookmarks HTML export import
  (file upload, sequential creates, skipped/failed summary), duplicate URL rejection, and `"link"`
  transfer receiver.
