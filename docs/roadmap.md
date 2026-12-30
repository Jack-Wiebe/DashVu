# Roadmap & backlog

Single source of truth for DashVu's planned work. Completed implementation specs are intentionally
summarized here; their details live in git history and the current widget docs
([`docs/widgets.md`](./widgets.md)).

## Status

- **Content expansion (active)**: 20 new widgets + cross-widget transfer framework, shipped in
  batches. Batches 1 (Play arcade) and 2 (Productivity + sharing) are shipped. Next: Batch 3 (Feeds
  rework), then Batch 4 (Live data), Batch 5 (Art).
- **Deferred**: Phase 3 Gallery S3/R2 storage and Phase 4 Fun Pack pack expansion remain planned
  below.

## Locked decisions

### Content expansion

- **Lazy widget registry**: every entry's `Type` is a `React.lazy` chunk with a Suspense skeleton in
  `Widget.tsx`, so first load only includes widgets on the current dashboard. Every entry carries a
  `group` (Productivity / Play / Feeds / Data / Art / Tools / Media) driving the grouped/searchable
  Add-widget picker.
- **Games**: client-local date defines "today"; progress is per widget instance (`gameRecord`).
- **Feeds**: keep internal kind `news`, relabel UI "Feeds"; settings migration `source` →
  `sources[]`.
- **Read state / read-later / habits / crypto watchlist**: per user. **Bookmarks**: per instance.
- **Crypto**: keyless-first (CoinPaprika), optional CoinGecko demo key fallback only if configured.
- **All new connectors** go through `fetchCached` + `rateLimit` with short TTLs (widgets share
  calls).
- **ISS passes**: full SGP4 (`satellite.js` + TLE).
- **Palette**: sinks = Daily art, APOD, Gallery, Generative art, Upload/URL. Stores palette + source
  label (no bytes). Widget-local controls; send-to replaces with undo. Cross-origin via strict
  allowlist proxy streaming bytes (`image/*` only, ≤ 10 MB, no off-host redirects, short cache).
  Extraction is client-side (downscale to ~128px, k-means) — server never decodes.
- **Shared location service** (per user) for Air quality / ISS passes / Moon rise-set.
- **Transfer framework**: opt-in receiver contract; same dashboard; list receivers by instance name;
  toast + undo. Implemented as source-rich-note + receiver parsing, with click-only attached
  `SendToMenu`; see [`docs/widgets.md`](./widgets.md#notes--sharing--transfer-framework).
- Merge to main every 2–3 widgets. T1 (`typecheck`, `lint`, `format:check`) + T2 (`test`) per step;
  T3 (`build`) + manual smoke per merge.

### Deferred: Gallery storage (Phase 3)

- Use an S3-compatible storage adapter. Cloudflare R2 is the recommended free target (10 GB storage,
  1M writes, 10M reads, free egress); provider stays swappable via `S3_ENDPOINT`, `S3_REGION`,
  `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`. Private bucket, short-lived signed URLs,
  bucket CORS configured for canvas filtering. Update `turbo.json` env declarations; no storage
  secrets reach the client.
- New `galleryImage` table keyed to `user.id`: `id`, `userId`, `storageKey`, `thumbnailKey`,
  `filename`, `contentType`, `size`, `width`, `height`, `createdAt`; cascade on user delete; limits
  10 MB per image, 100 images/user enforced server-side; deleting an image removes original +
  thumbnail objects.
- `gallery` router: `list`, `createUploadUrl`, `finalizeUpload`, `delete`, `signedUrl`,
  `thumbnailUrl`. Flow: presigned direct PUT upload, `finalizeUpload` validates object type/size,
  generates a thumbnail with `sharp`, stores metadata. JPEG/PNG/WebP only.
- Gallery UI: thumbnail-grid library dialog, one-at-a-time upload with progress/error, delete, set
  current image explicitly, apply canvas filters to uploaded images, remove the old Data-URL upload
  path. Uploading keeps the current image; if none exists use the newest upload.
- Persist per instance in `widgetGroup.settings`: `filterId`, `filterParam`,
  `source: "random" | "upload"`, `currentImageId`, optional `lastRandomUrl`. Uploaded source restores
  the exact image; random source restores filter but loads a fresh image; filter changes persist
  immediately.

### Deferred: Fun Pack expansion (Phase 4)

- New packs: meditation, affirmations, learnings, vocabulary, history/news; per-instance config;
  hide disabled packs and skip their fetches; users can enable/disable, reorder, choose category
  where supported, choose item count; text + links; manual shuffle only.
- Sources: Human Concepts (meditation), affirmations.dev (affirmations), Wikipedia random
  (learnings), local word list + dictionaryapi.dev (vocabulary), existing Wikimedia On This Day
  (history/news). Every new pack has a small curated local fallback; a failed source returns a
  per-pack error/fallback indicator, not an empty widget.
- Add `funPackSettingsSchema` in `widgetGroup.settings`:
  `packs: Array<{ id, enabled, order, category?, count }>` (existing quote/joke/fact/on-this-day
  become pack IDs; new IDs meditation/affirmations/learnings/vocabulary/history). UI: settings drawer
  list with switches, drag reorder, category selector, count stepper, per-pack shuffle.
- `funPack.getPack` accepts enabled packs/options; skip disabled fetches; return text + optional
  link; manual shuffle refetches only the selected pack; no automatic daily rotation unless
  re-added.

## Remaining batches

### Batch 3 — Feeds rework

- **Feeds** (kind `news` relabelled; no data migration): 7 catalog themes, merged sources, open in
  new tab, per-user mark-on-open, auto + manual refresh, Hacker News top/best/new.
- **Read-later**: per user, manual remove; new `readLater` / `feedRead` tables (`feedRead` retention
  90 days).
- **Wikipedia featured**: article + Picture of the Day + send-to (link payloads can target the new
  Bookmarks receiver).
- New connectors through `fetchCached` + `rateLimit`.

### Batch 4 — Live data

- **Crypto ticker**: watchlist, per-instance subset, sparklines, quote currency; CoinPaprika
  default, optional CoinGecko demo key.
- **Earthquakes**: list + window.
- **ISS**: map/track/telemetry/passes (full SGP4 + TLE).
- **Air quality**: shared location, AQI bars + outlook.
- **Space weather**: Kp gauge, wind, flares.
- **Currency**: ECB rates + converter (show rate date; "24h change" is meaningless on weekends).
- **Shared per-user location service** for Air quality / ISS passes / Moon rise-set.

### Batch 5 — Art

- **Daily art**: per-instance museum picker.
- **Palette**: 5 lanes; strict allowlisted image proxy streaming `image/*` ≤ 10 MB with no off-host
  redirects and short cache; client-side k-means; stores palette + source label only.
- **APOD**: date nav + explanation; video days show thumbnail + link fallback.
- **Moon phase**: local math, grid, next full/new, rise/set (uses shared location service).
- **Year progress**: bars + rings.

## Cross-cutting work

- New DB tables: `gameRecord`, `habit`, `habitCheckin`, `bookmark`, `note`, `readLater`,
  `feedRead`. Unique constraints for idempotency; sequential writes only (neon-http); migrations per
  batch.
- `feedRead` retention: 90 days. Proxy caps: `image/*`, 10 MB, allowlisted hosts, no off-host
  redirects.
- Data-viz primitives (sparkline, gauge, heatmap, ring) built once, reused across batches.
- Every widget: validators kind enum + registry entry + defaults + unit tests for pure logic.
- DB changes: edit `packages/db/src/schema.ts`, run `pnpm --filter @dashvu/db db:generate`, commit
  generated SQL in `packages/db/drizzle/`; user runs `db:migrate`.
- Validate ownership on every widget-content procedure; server-only for storage/Spotify/Google; no
  secrets or long-lived signed URLs to the client.
- Docs: update [`AGENTS.md`](../AGENTS.md), [`docs/widgets.md`](./widgets.md),
  [`docs/smoke-checklist.md`](./smoke-checklist.md), and README per batch.
- Verification: `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, plus manual smoke.

## Open technical decisions & risks

- Gallery: R2 account/credentials and bucket provisioning still needed before Phase 3 can ship
  (adapter lets implementation start before provider finalization).
- Confirm `sharp` works in the deployment runtime; otherwise move thumbnail generation to a worker.
- Palette CORS: proxy must stream bytes (redirects taint canvas).
- Dead catalog feeds are skipped silently server-side.
- CoinGecko keyless limits: CoinPaprika defaults; key optional.
- Fun Pack APIs are third-party and may change; local fallbacks are mandatory.
- Calendar month-only agenda still wants a quick mobile check.

## Shipped summary (details in git history)

- **Batch 1 — Play arcade**: lazy registry + Add-widget picker, Daily Word, Trivia, Typing test,
  Mini Nonogram, Decision Wheel, per-instance `gameRecord`, celebrations.
- **Batch 2 — Productivity + sharing**: Notes TipTap notebook + sharing/transfer + SearchCombobox +
  Planner todos-only + instance-switch fix; Focus timer, Countdown, World clock, redesigned Habits
  (three tabs, colors), redesigned Bookmarks speed dial + favicon proxy.
- **Phase 1/2/5**: settings/instancing/edit-control fixes, Map UX (pin/optimize/saved locations/
  search/geolocation), Calendar day agenda; behavior/constraints preserved in
  [`docs/widgets.md`](./widgets.md) and [`docs/known-issues.md`](./known-issues.md).
