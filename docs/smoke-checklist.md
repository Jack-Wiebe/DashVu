# Smoke checklist

Manual verification run between commits while no automated E2E suite exists (see
[`TESTING.md`](../TESTING.md) for testing guidelines and [`planning/backlog.md`](../planning/backlog.md)
for the planned Playwright harness). Run the **baseline** after every step; steps add their own
targeted checks on top.

Commands used: `pnpm typecheck && pnpm lint && pnpm format:check` (T1), `pnpm test` (T2),
`pnpm build` at phase gates (T3).

## Baseline (≈2 min)

1. `pnpm dev` → app loads at `http://127.0.0.1:3000`, no console errors.
2. Signed out → sign-in page renders; sign in with Google (or existing session).
3. Dashboard loads with default widgets (Spotify, Gallery, Calendar).
4. Tab strip: switch tabs, add a tab, rename, drag-reorder, three-dot menu opens.
5. Edit mode: toggle on → add widget, remove widget, drag-reorder, resize via handle, toggle off.
6. Settings drawer: gear on a widget → rename, switch instance, create instance; app panel →
   theme toggle (Light/Dark), reduce-motion toggle; Esc + outside click close it.
7. Reload → layout, active tab, theme all persisted.

## Per-step targeted checks

Steps in the quality-hardening plan append their targeted checks here (or reference them in the
plan) when they land. Keep this file truthful: remove checks that no longer apply.

## Content expansion — Batch 1 (Play arcade)

1. **Add-widget picker**: opens grouped (Productivity / Play / Feeds / Data / Art / Tools / Media),
   search filters by name, Esc closes it.
2. **Daily Word**: type with the physical keyboard → letter colors are correct; unknown words are
   rejected; reload restores the board and result; solving shows the share button (copies the emoji
   grid); Hard mode rejects guesses that drop revealed letters; Practice mode uses a separate word
   and never writes to the daily record; the stats panel shows streaks and the guess distribution.
3. **Trivia**: the daily set loads; answering highlights correct/wrong; finishing records today's
   score (reload shows "Today X/10"); Practice with a category fetches a fresh set ("New set").
4. **Typing test**: 15/30/60s modes, live per-character coloring, result shows WPM/accuracy and the
   personal best persists per duration.
5. **Mini Nonogram**: clues render per row/column; filling the solution shows Solved and stays
   solved after a reload.
6. **Decision Wheel**: spins and lands on one of the options; adding/removing options persists.
7. **Lazy loading**: the network tab only fetches widget chunks for widgets on the current
   dashboard; adding a widget shows a skeleton, then content.

## Content expansion — Batch 2 (Productivity + sharing)

Run `pnpm --filter @dashvu/db db:migrate` (includes `0015` tables, `0016` notes rework that wipes old
notes, and `0017` adding `habit.color` + `bookmark.faviconUrl`) before smoking.

1. **Notes tab** (add a Notes widget):
   - Opens with one empty **Page 1** and an Empty state; “Add section” focuses a new TipTap editor
     (toolbar + markdown shortcuts + `/` slash menu insert blocks).
   - Section editing UI (toolbar + drag handle/share/move/delete controls) appears only while that
     section is focused and hides when clicking outside; an open Share popover stays visible even after
     focus leaves the section.
   - Typing autosaves after a short pause; reload restores rich content; empty section removed on blur;
     move up/down and delete controls work.
   - Drag the section handle to reorder within the active tab; drag over another page tab to switch to
     it mid-drag and drop the section into that tab (including Inbox); reload preserves the move.
   - Add a page, rename via double-click/tab menu, delete a page (deleting the last page recreates
     Page 1), drag-reorder tabs, active tab persists after reload.
   - The **Inbox** tab is hidden on a fresh notebook; it appears pinned last after the first received
     share, has no three-dot menu and cannot be dragged; its sections are editable/shareable/deletable.
2. **Sharing**:
   - Dictionary/Fun Pack → Share icon opens a click-only dropdown with Planner **and** other Notes
     instances; selecting Notes adds a section to the receiver's Inbox with a source caption/link;
     selecting Planner adds one truncated todo; toast Undo removes it and Open jumps to the receiver's Inbox.
   - Notes section Share (hover) → Planner parses bullet/numbered lists into one todo per item
     (paragraph-only sections become one todo); other Notes instances receive a caption-less rich section;
     the originating Notes instance is not listed.
   - Every page three-dot menu shows Rename / Share tab / Delete (inactive pages included); if there is
     no other Notes instance, Share tab is visible but disabled with a hint; otherwise it sends the
     whole page (all sections) as one rich note to the receiver's Inbox.
   - Share dropdown is attached to the Share button (not floating): it scrolls naturally with the
     button, flips above when near the bottom of a scroll area, and scrolls internally when space is tight.
3. **Widget instance switching**: in a widget's settings drawer, switch to another instance → its name,
   settings, and content update immediately without a page reload (e.g. Planner/Notes); switching back
   restores the original instance's data.
4. **Search placement**: Weather search near the bottom of the widget shows results above the field;
   Map search near the top still drops below; Esc/outside click dismiss.
5. **Habits**:
   - **Today tab**: daily progress bar (`X of Y done`), large one-tap check circles, streak/weekly
     progress, clickable last-7-days dot strip (today ringed, past days toggle, reload preserves).
   - **Streaks tab**: vertical list of large colored rings with oversized streak numerals; tapping
     a ring toggles today and fills with the habit color; weekly habits show week progress.
   - **History tab**: Daily/Weekly filter toggles + multi-select checkbox habit picker; grouped Daily
     and Weekly sections show read-only GitHub-style grids (weekday + month labels, today ring,
     habit-colored cells, hover date titles) with Current / Best / 30-day (or 4-week) stats; cells
     do not toggle check-ins. Heatmaps adapt 10–26 weeks.
   - **Manage view**: Add/Manage replaces the tab body with Back header + add/edit form (name,
     cadence/target, color swatches/custom picker/auto), all-habits visibility list (unset = all;
     first uncheck materializes this widget's subset), and delete with "Delete everywhere?" confirm.
   - Deterministic colors apply when no color stored; chosen color persists after reload; other
     unconfigured Habits widgets still show all user habits and share check-in history.
6. **Focus timer**:
   - Inline settings changes work/break minutes; Start requests notification permission and counts
     down; Pause/Resume/Reset work; reload while running resumes from `endsAt`.
   - Work completion chimes + toasts/notifies and switches to Break idle waiting for Start; break
     completion switches to Work idle (no auto-start).
7. **Countdown**: add/edit/remove up to 8 label+date cards inline; cards show days left/Today/days
   ago and dates; reload preserves cards.
8. **World clock**: local timezone row always present; `SearchCombobox` filters cities, excludes
   selected/local, adds up to 12; remove city works; 12h/24h toggle persists; day/night shading
   follows each timezone and times update live.
9. **Bookmarks (speed dial)**:
   - Tiles render in a responsive grid; single-URL add without title fetches server title and
     discovered favicon (`apple-touch-icon`/`icon`); icons load through `/api/bookmark-icon?id=…`
     (stored favicon → `/favicon.ico` → lazy metadata discovery → globe fallback) so sites with
     redirect/CORP-blocked icons (e.g. Gmail) still show an icon; unauthenticated icon URL returns 404.
   - Duplicate URL rejected; kebab Edit updates title/URL and Delete removes; drag handle reorders
     tiles (disabled while filtering) and persists after reload.
   - Filter input narrows tiles; Enter opens the first filtered bookmark in a new tab.
   - Import button uploads a browser bookmarks HTML export (Chrome/Edge/Firefox/Google Bookmarks):
     shows progress, creates links sequentially with titles from the file, skips duplicates/invalid,
     and reports created/skipped/failed counts.
   - Private/localhost URL does not fetch metadata server-side (hostname fallback title).
