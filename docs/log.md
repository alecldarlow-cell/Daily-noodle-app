# Build log

The plan, build brief and contracts live in the Claude doc
**The Daily Noodle app — conversion plan** (tabs: Plan, Build brief, Contracts):
https://claude.ai/artifact/HmMQXKYfM23GanNGuV62zB

Each session takes the first work package not marked done, and appends an entry
below when it finishes.

## Status

| WP  | Deliverable                                                   | Status                                                                                                                                                                                                          |
| --- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0   | App repo scaffolded, CI green                                 | done ([#1](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/1))                                                                                                                                        |
| 1   | `@noodle/core` with differential test against `dn-core.js`    | done ([#2](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/2))                                                                                                                                        |
| 2   | Site publishes `feed-lite.json` and per-puzzle JSON (site PR) | done ([site #21](https://github.com/alecldarlow-cell/dailynoodle/pull/21))                                                                                                                                      |
| 3   | Today and Archive screens, offline-capable                    | done ([#3](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/3))                                                                                                                                        |
| 4   | WebView bridge: play, finish, share, saves                    | done ([#5](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/5))                                                                                                                                        |
| 5   | Leagues: board, join, submit, first-run handoff               | done ([#8](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/8))                                                                                                                                        |
| 6   | EAS builds, TestFlight and Play internal track                | config ready; needs Alec’s accounts ([guide](https://claude.ai/artifact/CpiPm7oB6wtisZ8x9DDbtm))                                                                                                                |
| 7   | Optional sign-in and sync, web and app                        | built in app, site and database; switched off until Resend + redirect URLs                                                                                                                                      |
| 8   | Port recipe, shared start card and finish sheet, Mini native  | done ([#7](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/7))                                                                                                                                        |
| 9   | Sweep and Path native                                         | done ([#11](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/11))                                                                                                                                      |
| 10  | Link, Tangle, Reckon, Borders native                          | done ([#12](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/12), [#18](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/18)); full replay passed 25 Oct                                      |
| 11  | Doku native                                                   | done ([#15](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/15), [#22](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/22)); full replay passed 25 Oct                                      |
| 12  | Polish, notifications decision, release decision              | polish and board link done ([#26](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/26), [#25](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/25)); notifications and release decisions open |

## Entries

### 24 Oct 2026 — WP0

- Repo is `alecldarlow-cell/Daily-noodle-app` (the plan said `dailynoodle-app`; read the doc's name as this one). It is
  **public** at first; the plan assumed private. Alec made it private on 24 Oct 2026. Nothing secret is or will be committed
  (only the Supabase anon key, already public in the site), but Alec may want it
  private before WP5.
- Expo SDK 58 (`expo` 58.0.19, React Native 0.88, React 19.3, Expo Router 58 with
  native tabs), TypeScript 6 strict with `noUncheckedIndexedAccess`. Versions pinned
  exactly from the SDK 58 template, because `expo install` needs Expo's version API,
  which this workspace's network blocks.
- Feature-first layout per Piers §3.3: routes in `src/app/` (thin re-exports),
  `src/features/{today,archive,leagues,account}`, `src/shared/{theme,ui}`,
  `packages/core` (`@noodle/core`, npm workspace).
- ESLint (Expo config + Prettier + `eslint-plugin-boundaries`); `npm run lint:selftest`
  proves the boundaries bite (cross-feature, shared→feature, route→feature internals).
- Tests: jest-expo + React Native Testing Library, not Vitest (ADR-004); 14 tests,
  100% lines. Expo's lazy globals vs Jest 30 teardown needed `test/resolve-lazy-globals.js`.
- CI: `.github/workflows/ci.yml` runs format, lint, boundary self-test, typecheck, tests
  with coverage on every PR and on `main`.
- Placeholder screens for the four tabs, house colour tokens from `front.css`, site icons.
- Needs Alec: turn on branch protection for `main` requiring the `check` job.

### 24 Oct 2026 — WP1

- `@noodle/core` (`packages/core/src`): `london` (londonDay, dayBefore), `ids` (types,
  `TYPE_OF_ID`, player numbers, storage keys), `saves` (a save store over any
  Web-Storage-shaped KV: getDone, putDone, saveProgress, saveStreak, failure notices
  and retry; mergeStreak, mergeProgress, same, progressOnly), `streaks`, `played`
  (resultText, playedState, clock, overall run), `share` (all eight lines + short
  link), `today` (acceptToday).
- **Streaks are three rules, not one** (found reading the engines): Mini/Doku bump on a
  solve; Sweep/Link also reset to 0 on a loss; Path has no pre-18-Oct grace day. Plus
  Doku's seed-from-results and the `{last, n, best}` round streak (Tangle, Borders,
  Reckon; Tangle and Reckon count only on the puzzle's own day — the caller decides).
- **Differential tests** against the site's own code, vendored by
  `scripts/vendor-site.js` from dailynoodle@c26f3ba (dn-core.js verbatim; functions
  lifted by name from front.js and the engines): 10,000 instants (a third within 90
  min of London midnight, a third within 48 h of a clock change) for londonDay and
  dayBefore; 2,000 seeded cases each for mergeStreak, mergeProgress, saveProgress with
  write failures, putDone/getDone with failure and retry, the Mini/Doku, Sweep, Link and
  Path streak updates, Path's live count, Doku's seed, card wording and played state,
  clocks, and Sweep/Link share lines. All identical. Mutation check: breaking the
  grace-day rule or the 🔥 threshold fails the suite.
- Tangle, Borders and Reckon share lines are tested against the agreed examples (their
  engine functions close over page state, so they can't be lifted).
- **Contract correction:** Tangle's share line ends ` ★` when the star word was found
  (`engines/tangle.js` shareLine). The plan's Contracts tab omitted it; fixed there.
- Nightly `Site drift` workflow: clones the site, fails if the vendored copies are stale,
  and reruns the differential tests against the new site code.
- 74 tests, 97.7% lines. `dn-core.js`'s `saveStreak` also tries an async external store
  (`window.storage`, a Claude-artifact API); the app has no such store, so the port
  writes to its KV only.
- Not done here (deferred by design): the site adopting `@noodle/core` (open decision on
  the Plan tab; WP3 or later).

### 24 Oct 2026 — WP2 (site repo)

- [dailynoodle #21](https://github.com/alecldarlow-cell/dailynoodle/pull/21), merged and
  deployed: `tools/puzzle-json.js` writes `reports/<page>.json` for every released puzzle
  page with a `DN_PUZZLE` object (475 of 525 released cards; the 50 without are older
  self-contained pages) and `feed-lite.json` (180 KB). Evaluated in an empty `vm` sandbox
  with a 200 ms limit; plain data only. All 5,182 pages in `reports/` parse.
- Site regression check green; Build feed's live health check (now including today's
  eight data files and feed-lite) passed after deploy. `SITE.md` › _Puzzle data for the app_.
- Claude's workspace can't reach dailynoodle.co.uk directly (network allowlist); live
  checks are read from the site's own post-deploy step.

### 24 Oct 2026 — WP3

- `shared/storage`: AsyncStorage (SDK 58's vetted 2.2.0) behind a synchronous in-memory
  cache, hydrated at launch before the first screen, written through; per-key change
  subscriptions; `saves` = @noodle/core's save store over it. **Not MMKV**: v4 needs
  `react-native-nitro-modules`, which SDK 58 doesn't vet; the brief allowed either.
- `shared/query` (React Query, refetch on returning to the app), `shared/time`
  (London-day hook that ticks over at midnight and on resume; dates with a fixed month
  table — Node's Intl writes "Sept", the site writes "Sep"), `shared/played`
  (played states + overall run from saves), `shared/ui` (PuzzleRow, Note, Screen).
- **Today**: today's eight in the daily order; a list is used only if dated today in
  London; yesterday's list → "Nearly ready" with retries at 1, 5, 15 min; no signal →
  last accepted list for today, else "No connection" at the first failure (not after
  the retries); Try again cancels a pending retry and asks now (React Query otherwise
  waits out the backoff). Results in the site's words; run chip from 2 days.
- **Archive**: `feed-lite.json`, kept for offline; chips by type, find by number, months
  newest first; results on each row.
- Routes: root stack with the tab group and `play/[type]/[file]` (placeholder until WP4).
- 103 tests, 97% lines. One cosmetic `act()` warning from SectionList virtualisation.
- **Maestro**: flows written (`.maestro/today|archive|offline.yaml`). The CI job is
  deferred to WP6: Maestro needs an installed build, which EAS produces there. Running
  iOS simulators on GitHub's macOS runners for every PR would also cost about 10× Linux
  minutes for a hobby project; WP6 should decide between EAS Workflows' Maestro step
  and a nightly macOS job.

### 24 Oct 2026 — housekeeping

- Repo made private by Alec. Branch protection for `main` can't be set from Claude's
  workspace (GitHub settings writes are blocked), and GitHub Free doesn't offer it on
  private repos. Merges stay gated by the session rule: only when `check` is green.
- Expo SDK 58 confirmed as the current stable SDK (npm `latest`, 24 Oct 2026; 59 is canary only).
- Merged topic branches can't be deleted from the workspace either (the proxy refuses
  ref deletes); `wp0-scaffold`, `wp1-core`, `wp3-today` remain on GitHub, harmless.

### 24 Oct 2026 — WP4

- `shared/webview`: every puzzle plays through its live page in `react-native-webview`
  14.0.1 (SDK 58's vetted version), at `…/reports/<file>.html?via=app`.
- **Injected before the page's scripts** (`injection.ts`, ES5, tested by running it in a
  browser-shaped Node sandbox): `window.__DN_APP = 2`; the app's puzzle saves written into
  the page's localStorage (the app is the source of truth); any saves only the page had
  sent up once; every later write to a puzzle key (`digi-<type>-v1|streak`) reported with
  the open puzzle's id; `navigator.share` → the phone's share sheet; `dn:puzzle_end`
  forwarded (for WP5). Seeds are escaped so a value can't end the script. Game and board
  keys are never touched.
- **Merging page writes** (`messages.ts`): result docs through @noodle/core's
  `saveProgress` (a result the app holds is kept; new ones come in; the open puzzle's
  unfinished round takes the page's newer state); streak docs replace the app's.
- **Navigation** (`navigation.ts`): the page's own assets, the guide and privacy page load
  in place; "← Puzzles" and home go back; the finish sheet's Next opens that puzzle in the
  app; the board, games, other pages and other sites open in the browser (board moves in
  app with WP5). A failed load offers Try again.
- **Site** ([dailynoodle #22](https://github.com/alecldarlow-cell/dailynoodle/pull/22),
  merged and deployed): `page_view.inst` is 2 inside the app; browser test `track:app-inst`.
- `.maestro/bridge.yaml` added (runs from WP6). 151 tests, 97.8% lines.
- Can't be proven from here: real-phone behaviour of the injected script (iOS WKWebView
  and Android WebView both run `injectedJavaScriptBeforeContentLoaded` before page
  scripts, per the library). First hand check on Alec's phone once WP6 builds exist.

### 24 Oct 2026 — parallel lanes

- Alec allowed parallel work. `shared/results` (`announceFinish` / `onFinish`) is the seam
  between lanes: the bridge (and native players from WP8) announce a finish with the
  page path and the site's `dn:puzzle_end` detail; leagues (WP5) subscribe. Features
  still never import each other.

### 24 Oct 2026 — WP5

- [#8](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/8), merged. Leagues tab: league switcher, All puzzles
  (board_overall: day and Monday–Sunday week), each puzzle's day board with the day bar, start / join (code, pasted
  invite link, or `/leagues?join=<code>`) / leave, League settings (PIN, Send me my link / Paste a link; owners:
  rename, Let back in, Remove, New join code, Close), invites and board shares through the share sheet
  (`…board.html?join=<code>&v=2`). Wording from board.html ("this browser" read as "this app").
- `@noodle/core` `board.ts` and `handoff.ts`: ports of dn-board.js (noodle-board-v1 in the browser's shape, pid as
  uuid v4, submit mapping, claim, settlePending, backfillPlan, moveLink) and dn-track.js's #dnmove= import.
  Personal-link merges use dn-track's mergeObj (the site's rule; first result kept).
- Differential against the site's own code (dn-board.js and dn-track's import block vendored, watched by Site
  drift): 600 seeded cases each — identical storage after a link import, identical links, identical
  board_backfill / board_submit calls, identical claim state. Five deliberately broken rules each fail the suite.
- `features/leagues`: typed rpc over @supabase/supabase-js 2.118.0 (EXPO*PUBLIC_SUPABASE_URL / \_ANON_KEY; without
  them every call fails `not_configured`, so no test can reach the live project), 16 board*\* wrappers with argument
  names pinned by a test, React Query hooks, Yup 1.7.1 schemas. `LeagueResults` (mounted in `src/app/_layout.tsx`)
  submits every `onFinish` for members; backfill when the board opens.
- "Already a player?" (Leagues intro, Account): code or invite → nickname → PIN → board_claim, or "Which leagues
  should this app use?"; or a personal link → saves merge, board adopted. Identity is never inferred.
- 213 tests at merge. Deferred: CI job with a local Supabase stack (needs WP6 builds for its Maestro step); the
  finish sheet's "See today's board" (bridge and native) still not routed to the Leagues tab — follow-up.
- Contracts tab correction: noodle-board-v1 leagues also hold `members` and `pin`, as the site saves them.

### 25 Oct 2026 — WP8

- [#7](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/7), merged: the port recipe
  (`docs/port-recipe.md`), shared `start-card` (house.js) and `finish-sheet` (finish.js: kicker, result, note,
  share line + `dailynoodle.co.uk/<type>` through the share sheet, stats, Next row, board slot, countdown and
  run, recap), and the Mini played natively (`features/puzzles/mini`: model, oracle, finishing, simulate, screen).
- **Differential replay** (`scripts/replay.js`): the oracle's moves through the page's real controls (site
  harness, headless Chromium, paused fake clock, jittered taps) and through the native model; board compared after
  every move, then both saves, the `dn:puzzle_end` detail, share line, sheet text, and the reopened sheet.
  `--all`: 761 Minis × 4 variants (fresh, live streak across London midnight, pre-tz grace, lapsed): 3,044/3,044
  identical, 144,956 moves. Mutation check catches broken delete-back and Check-all counting. CI job `replay`
  (`--sample 50`); nightly `Replay nightly` runs `--all` (~100 min).
- `enabled = true` for the Mini; other types stay on the bridge. Data from `reports/<file>.json`, kept as
  `noodle-app-puzzle:<file>`; no data, refused data or offline without a copy → the bridge.
- Site wins over the brief: the Mini's clock starts on the first letter, delete or reveal, not on Play. Reveal all,
  Reset and the keyboard toggle are hidden on every device on the site, so not ported; outcome always "solved".
- No new dependencies. Celebration and haptics left for WP12. Today's list fetch moved to `shared/today`.
- `.maestro/mini.yaml` written; `bridge.yaml` now opens the Doku.

### 25 Oct 2026 — WP6 (preparation)

- Alec's calls: home-screen name **Daily Noodle**; bundle id / package **uk.co.dailynoodle.app**.
- `app.json`: bundle ids, `runtimeVersion` fingerprint policy, `expo-updates` plugin, iOS export-compliance flag.
  `eas.json`: development / preview / production profiles extending a base that carries the public Supabase
  values. ADR-005: `expo-updates` 58.0.18 and `expo-dev-client` 58.0.15 (first-party, SDK-vetted).
- `.github/workflows/release.yml`: on every merge, an EAS Update to `preview`; "Run workflow" builds (profile,
  platform, optional TestFlight submit). Every job skips until the `EXPO_TOKEN` secret exists.
- Account screen shows "Version · channel · update" (`shared/build`).
- `docs/install.md`: Alec's one-off steps (Expo, Apple, Play accounts; `eas init`; `EXPO_TOKEN`; first iOS build
  by hand for certificates; testers). Config validated with `expo config`; both bundles build.
- Open: Maestro in CI once builds exist (EAS Workflows step vs nightly macOS job).

### 25 Oct 2026 — WP7

- **Database** (site [#23](https://github.com/alecldarlow-cell/dailynoodle/pull/23), docs
  [#24](https://github.com/alecldarlow-cell/dailynoodle/pull/24)): `toolchain/sql/2026-10-25-sync.sql`, a private
  `sync` schema storing a signed-in player's save documents verbatim, reached only through `sync_pull` /
  `sync_push` / `sync_forget`, callable only by the signed-in user on their own rows; puzzle keys and
  `noodle-board-v1` only; 256 KB per document. PGlite tests SYNC-01..04. **Applied to the live project** with
  Alec's go-ahead after a rolled-back dry run; advisors show only the expected notices.
- **Design change from the plan:** no `user_id` on `board.players` and no `board_claim` variant. The league
  identity syncs as the `noodle-board-v1` document, and pulling runs the personal-link import (`importMove`), so
  a phone in no league becomes the account's player, and a phone playing as someone else asks ("Which leagues
  should this app use?") instead of switching. The board schema is untouched.
- **App** (`features/account`): sign-in by email link (`signInWithOtp`, back to `dailynoodle://auth`, the
  `/auth` route sets the session); session in the secure store, chunked under 2 KB per item
  (`expo-secure-store` 58.0.2); its own Supabase client, separate from the anonymous leagues client. Sync is
  always pull → merge → push (`runSync`), so two phones never overwrite each other; it runs on opening the app,
  on returning to it, on signing in, and 3 s after every finish (`SyncRunner`, mounted at the root). Account
  card: email form (Yup), "Check your email", signed in as …, last synced, Sync now, Sign out, Delete my synced
  copy (asks first; keeps this phone's saves). Off unless the build sets `EXPO_PUBLIC_SYNC=1`.
- 317 tests, 97.8% lines.
- **Before turning it on** (Alec): Resend account, verify dailynoodle.co.uk with its DNS records in Cloudflare,
  Supabase Auth › SMTP (smtp.resend.com, 465, user `resend`, the API key, sender e.g.
  `noreply@dailynoodle.co.uk`), and `dailynoodle://auth` in Auth › URL Configuration › Redirect URLs. Then set
  `EXPO_PUBLIC_SYNC=1` in `eas.json`. Supabase only emails its own organisation's members without a custom sender.
- Not yet: website sign-in (the site's half of WP7). It can follow once email works, reusing the same functions
  and the site's dn-track import.

### 25 Oct 2026 — WP9

- [#11](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/11), merged: Sweep and Path native, ported line for line from `engines/sweep.js` and `engines/path.js` following `docs/port-recipe.md`. Both on.
- **Sweep**: the engine's gate (`deduceStep` with `why`, `solveNoGuess`, `countSolutions`) refuses what the page refuses; dig, long-press flag, Dig/Flag modes, crossed-out numbers, the all-36-called nudge. One mine ends it (`{o:'loss', s, b}`, streak to 0 via `recordResultStreak`); "Play again (not recorded)" replays as the page does. Hint with `provable()`, the wrong-flag line, the page's wording, ringed numbers and a 2.4 s mark. `shareSweep` with the day from the id.
- **Path**: the two-end tap rules unchanged (Alec's call), Undo, Hint's forced square; clock starts on Play; `{t:'m:ss'}`, `bumpPathStreak`, `sharePath`.
- **Replay**: one runner, `scripts/replay/<type>.js` modules, `--shard k/n`. `--all`: Sweep 731 pages, 4,386 runs, 162,973 moves; Path 760 pages, 3,040 runs, 130,476 moves; all identical. The 30 older Sweep pages without `DN_PUZZLE` stay on the bridge. Breaking the model on purpose fails the replay.
- **Site findings**: (1) after Play again, `finish.js show()` dropped the adopted title, time and streak ids (Sweep and Link): fixed on the site, [site #31](https://github.com/alecldarlow-cell/dailynoodle/pull/31); (2) Path doesn't repaint after a refused tap, so when Hint switches ends the old end stays lit (ported as painted; Alec's call whether to fix on the site).

### 25 Oct 2026 — WP10 (Link, Tangle)

- [#12](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/12) merged: Link and Tangle native; [#16](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/16): their screen tests get the Mini's 30 s timeout. Both on.
- **Link**: `engines/link.js` ported line for line (gate, toggle, submit in board order, one away, free repeats, the settle, four mistakes and the reveal, restoreDone, replay label, Play again (not recorded)). Random deals and shuffles are passed in as moves; the replay reads each order from the page. Record `{o,t,m,r,g}`, `recordResultStreak` on today's first go only, `shareLink`.
- **Tangle**: `engines/tangle.js` ported as an engine with storage, clock and timers handed in: gate, save via `saveProgress`, drag and tap tracing with the page's hit-testing, 3-2-1 then 90 s on the page's 100 ms tick, scoring, pause on back or leaving the app, endRound `{o:'played',s,w,st,d}`, best, own-day streak.
- **Replay** `--all` identical: Link 347 pages, 2,082 runs, 72,870 moves; Tangle 671 pages, 3,355 runs, 70,455 moves; confirmed again on `main` (run 40189412051, which also passed Mini: 761 pages, 3,044 runs, 144,916 moves).
- Left: haptics (WP12), Tangle's settings switches, hardware-keyboard typing and Yesterday's answers.

### 25 Oct 2026 — WP11 (Doku)

- [#15](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/15) merged off (the lane stopped at the usage limit before its full replay); [#22](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/22) switches it on after a sample proof (Alec's call: native now, sample first, full overnight).
- Ported line for line from `engines/doku.js`: tile-then-square and type-on-keyboard placing, send back, Hints switch, the full-grid note, the clock from the first tile or delete, `putDone {s}`, `bumpSolveStreak` in `digi-doku-streak` seeded by `seedDokuStreak`, `shareDoku`.
- Replay (`scripts/replay-doku.js`): five variants per Doku; CI samples 20. Sample proof for switching on: today and the next three days, 20/20 runs identical (493 moves). Full replay of every Doku dispatched on GitHub on the evening of 25 Oct.
- Not ported (hidden on the page on every device): Reveal all, Reset, drag and drop from touch.

### 25 Oct 2026 — WP10 (Reckon, Borders)

- [#18](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/18): Reckon and Borders native. The lane stopped mid-way; Claude rebased it onto Sweep/Path and Doku (merging both lanes' replay runners: `begin`/`probe` hooks for players with their own home screen and a frame-timed clock), wired their starts to the visit recorder, and switched both on after a sample proof (Alec's call): today and the next three days, every variant, identical (Reckon 16/16 runs, 640 moves; Borders 16/16, 396 moves), plus CI's 20 each. Full replay of every Reckon (438) and Borders (680) dispatched on GitHub the same evening.
- Reckon: Ballpark's two-decade scale and wording, scoring 100/75/50/25, `{p,b,z,g,secs,d}`, `cur` resumed exactly, own-day streak, `shareReckon`, "Today's ten".
- Borders: four names in the page's stamped order, Show on map halves the base, run bonus, `{c,p,secs,ans,on}`, Borderline's atlas updated in place, streak on every finished round, `shareBorders`; outlines drawn by the engine's own drawing code in a WebView loaded on first use (no new dependency).

### 25 Oct 2026 — sign-in, recording, CI and the site

- **Website sign-in** (site [#28](https://github.com/alecldarlow-cell/dailynoodle/pull/28), [#30](https://github.com/alecldarlow-cell/dailynoodle/pull/30), [#32](https://github.com/alecldarlow-cell/dailynoodle/pull/32)): `dn-sync.js`, a card under the board, sync = pull → `dnMove.importData` (dn-track's `#dnmove=` rules, exposed unchanged) → push; puzzle pages pull on open and push after the finish; switched off (`ON = false`) until Resend and the redirect URLs. App [#17](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/17): the same league rules in the app (skip the account's own player; hold back the board while a choice is pending) and a re-vendor.
- **App plays recorded like website plays** (Alec's call): app [#19](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/19), site [#29](https://github.com/alecldarlow-cell/dailynoodle/pull/29) (privacy wording). Native puzzles send page_view / puzzle_start / puzzle_end exactly as dn-track.js, `inst: 2`; one visitor code (`digi.aid`/`sid`/`last`/`optout`) shared both ways with every page the app opens; the privacy page's switch stops native recording too; nothing from development builds.
- **Play listing** ([#14](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/14)): `docs/play-listing.md`, `store/feature-graphic.png`, Account › Privacy opens the privacy page in the app.
- **Publishing outage, 11:33–13:40**: a race in the new SYNC-WEB-08 test (a step during the board's one reload after a sync) failed every release; fixed by a settled marker the tests wait for (site #32), which also turns CI failures into annotations Claude can read. Then BOARD-E2E-01 (records) raced two phones; with Alec's go-ahead the phones now finish in turn, every check unchanged ([site #33](https://github.com/alecldarlow-cell/dailynoodle/pull/33)).
- **CI cost and speed** (Alec's call: a sample does): app [#20](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/20) replays only the types a change touches, each on its own runner at once (about 7 minutes, from 20); [#21](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/21) the nightly replays new or edited puzzles (≤10 a type) and a type in full only when the site changes its engine. The old full nightly was disabled.
- **Rule from Alec**: touch the site only when the app needs it or he asks; site bugs the app's testing finds are reported, and fixed when tested and harmless (site #31).
- **Alec's to-do guide**: https://claude.ai/artifact/CpiPm7oB6wtisZ8x9DDbtm (first Android build, EXPO_TOKEN, phone test, Resend, Play internal testing, branch protection, tidy-ups, iPhone without a Mac).
- **Actions minutes**: the app repo was private, so its runs counted against 2,000 free minutes a month; 1,786 were used by mid-afternoon (the lanes' full replays 779, CI 993 before #20). Alec made the repo public on 25 Oct (history checked first: only the public Supabase key), so Actions are free; the nightly is back on.

### 25 Oct 2026 — full proof of Doku, Reckon and Borders

- Replay nightly, dispatched with types `doku reckon borders` (run 40208602946): every Doku (2 shards), Reckon (4)
  and Borders (6) identical. All eight native types are now proved on every puzzle with data. The run recorded
  the engine hashes as verified, so later nights replay only new or edited puzzles unless an engine changes.

### 25 Oct 2026 — See today's board

- [#25](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/25): members see "🏆 See today's board" on every
  native finish sheet, opening Leagues on that puzzle and day (`p`, `d` params, as board.html). Once the result is
  on the board, `board_moment` gives the league-record or personal-best line (site wording), and a league record
  adds 🏆 to the share line (finish.js `tagged`). Shared reaches leagues only through a `BoardSlotProvider` at the
  root. A bridged page's board.html link opens Leagues too.
- Started by a lane that was stopped; finished by Claude (an un-awaited unmount in the new test left the next
  render inside an open act), rebased over polish. 778 tests, 98.18% lines; CI replayed all eight types (one
  Link timing blip on CI, 120/120 identical locally on the same sample, green on rerun).

### 25 Oct 2026 — WP12 (polish)

- [#26](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/26), merged; no model changes.
- **Haptics** (`shared/haptics`, expo-haptics 58.0.7, ADR-006): each type's `hooks/feel.ts` rule compares the
  state before and after a move (tap / error / success), so the replay-proved models are untouched and opening a
  screen never buzzes; Reckon honours its saved `hap` setting (read, never written).
- **Finish entrance**: a short fade-and-rise on a fresh finish only, still under reduce motion (built-in Animated).
- **Accessibility**: a quiet timer clock, stat and Back labels, 44 pt Play/Share, Link groups and the Tangle grid
  labelled, font-scale caps on fixed grids. **Small phones**: Mini, Doku, Sweep and Path boards fit 320 wide.
- Left for a real phone: buzz strength, entrance timing, TalkBack on the clock, largest text sizes, Mini at
  568 pt height. Haptics need a new EAS build (native module).

### 25 Oct 2026 — Expo project linked

- [#27](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/27): project id `e45ae724-8006-40ea-87ac-45ef75ceef81`,
  owner `smellyoldog`, EAS Update URL, from Alec's `eas init` on his PC. Alec's first Android preview build was
  started from his PC the same afternoon (before polish merged, so without haptics).
- **Needs Alec**: EXPO_TOKEN secret (then Claude runs a second build with everything), the phone test, Resend and
  the two redirect URLs, Play internal testing, branch protection and auto-delete of merged branches (now free).

### 25 Oct 2026 — first phone test (Pixel 10 Pro)

- Branch `fix/android-tab-icons-crash`. Tested on Alec's phone over Wi-Fi debugging (adb): install, crash log,
  screenshots and taps.
- **Launch crash fixed**: preview build `0410537b` crashed on open; the native tabs' `md` icons need
  `expo-symbols` on Android. Added 58.0.4 with Alec's approval (ADR-007). Preview build `31289795` (commit
  3371b13) opens with no crash.
- **Phone checks**: Today lists the eight puzzles; Mini and Sweep native; a Mini solved by tapping (0:18, streak
  1, Share opens Android's sheet, "Next: Doku"); Leagues and Account render; Account › Privacy opens in the app.
- **Archive chips clipped** at 115% font size: the row could shrink under the list. `flexShrink: 0` plus a test;
  checked on the phone through an EAS Update to preview.
- **Release workflow**: eas-cli 25.3.0 refuses `update --non-interactive` without `--environment` (seen running it
  by hand), so the first run with EXPO_TOKEN would have failed. Added `--environment preview`, and the commit
  message now goes through an env var (first line only).
- The 17:19 build failure was a stale `node_modules` on Alec's PC (expo-haptics not installed yet, so the local
  fingerprint differed). Run `npm ci` after pulling, before `eas build`.
- Set up by Claude in Alec's browser: Resend domain verified (DKIM, two forge CNAMEs, DMARC on Cloudflare);
  Supabase custom SMTP through Resend (Alec pasted the key); redirect URLs `dailynoodle://auth` and
  `https://dailynoodle.co.uk/board.html` added; merged branches auto-delete in both repos.
- **Not yet**: sign-in stays off (Alec's call; switching it on means site `dn-sync.js` ON = true with SYNC-WEB-01
  updated, then `EXPO_PUBLIC_SYNC=1`). Left for Alec: airplane-mode check and "Bring my leagues here" with his
  personal link; deleting the 43 already-merged branches.
- **Leagues broken by a hand-published update, then fixed**: `eas update` doesn't read eas.json's build env, so
  the first chip-fix update shipped without `EXPO_PUBLIC_SUPABASE_*` ("Leagues aren't available in this build").
  Republished with the preview profile's env; Alec then added his league. Release now evals
  `scripts/eas-profile-env.js preview` before `eas update` (tested). Publish updates by hand the same way.

### 25 Oct 2026 — build settings on phones; sign-in on

- **Release builds never saw the Supabase settings in two places**: `shared/track/app.ts` (visit recording) and
  `authClient.syncEnabled` read `process.env` through a default parameter, and Expo only fills in
  `process.env.EXPO_PUBLIC_NAME` written out in full (a release build's `process.env` is just NODE_ENV). So app
  plays were never recorded from phones (since #19) and sign-in could not be switched on. Found by exporting a
  bundle with `--no-bytecode`; `shared/env` BUILD_ENV fixes both, and a test refuses any other `process.env` use.
- **Sign-in on** (Alec's call, after seeing the website card on his phone): site
  [#34](https://github.com/alecldarlow-cell/dailynoodle/pull/34) (`ON = true`, SYNC-WEB-01 now tests the
  published card, with his approval) first, then `EXPO_PUBLIC_SYNC=1` in eas.json here.
- **Left for Alec**: try sign-in once both are live (Account › email link on the phone; then board.html on the
  laptop) and check results appear on both.

### 25 Oct 2026 — puzzle visual polish

- Earlier today, also merged: app #31 (BUILD_ENV), #32 (`.gitattributes` LF, so CI builds the same fingerprint as
  a Windows clone and updates reach phones), #33 (Tangle screens opt out of React Compiler; count-in froze on 3).
  Play internal testing release 3 (0.1.0) is out to testers.
- **Polish** ([#34](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/34)): Instrument Serif and
  Archivo bundled (OFL); one shared `StartLayout` for all eight start cards (Tangle, Borders, Reckon homes rebuilt
  on it); finish sheet to finish.css values; Tangle word chips; Sweep raised squares and start pulse; Link words
  no longer break mid-word; Reckon's guess big and centred. Checked on the phone over EAS Update against the site
  (old archive puzzles; one accidental open of today's Doku 104 with no moves, a stray `start` event only).
- Tests proved: every font family bundled; no Georgia or `fontWeight` left in the players; `splitHero`;
  `tileLines`; the Sweep start pulse appears once and stops after the first dig. 810 tests pass.
- **Left**: start cards say "Today’s Mini" on archive puzzles too (as the site's house.js does); Mini's Check
  buttons sit above the grid where the site puts them below.

### 26 Oct 2026 — sign-in link stuck on "Signing in"

- **Bug** (Alec, Pixel): tapping the email link opened the app's auth screen but the spinner never ended.
  `AuthLinkScreen` read the link with expo-linking's `useURL()`, which only sees the launch URL or link events
  after mount. With the app already open, the link arrives as a new intent and expo-router navigates to `/auth`
  before the screen mounts, so the URL stayed null. Supabase's side was fine (`redirect_to=dailynoodle://auth`).
- **Fix** ([#37](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/37)): `useLinkingURL()`, which reads
  the latest link expo-linking tracks natively (updated on new intents). Shipped to preview over EAS Update.
- **Process slip**: #37 was merged before its CI finished; CI then passed on the PR and on main, and
  `npm run check` passed locally afterwards (810 tests). The `fix/auth-link-warm-start` branch needs deleting by
  hand (the session couldn't).
- **Left for Alec**: try the email link on the Pixel with the app already open, and again with it closed.

### 26 Oct 2026 — polish from Alec's Pixel test (celebration, records, finish sheets)

- **Win celebration** ([#39](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/39)): the site's board
  wave (Mini/Doku/Sweep diagonal, Path all at once) and confetti at the site's moments, from a root layer so it
  carries on over the sheet; fresh wins only, nothing under reduced motion; built-in Animated, no new dependency.
  Bursts trimmed to 150/60 (site 200/80). #39 was merged before its CI finished; CI then passed.
- **Archive** ([#40](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/40)): find-by-number box removed
  (Alec's call).
- **Leagues Records pill** ([#41](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/41)): `board_records`
  — league records, honours, players, player cards, `?p=records`. LeaguesScreen.test's "unknown puzzle" example
  was `?p=records`; now `?p=crossword` (same intent). Not ported yet: the daily board's "🏅 League record" line,
  "🏆 New league record" on a row, 👑 after names on the daily/All boards.
- **Tangle** ([#42](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/42)): letter board no longer moves
  (fixed-height word list, word line and toast line).
- **Finish sheets** ([#44](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/44),
  [#45](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/45)), from a side-by-side review against
  finish.js/finish.css: Link squares/bands/marks (drawn ✓ ✕: the bundled fonts have no ✓ ✕ ⚑ ★), dark-mode group 4,
  one `FinishLink` style, bold note runs (Tangle, Reckon), sheet colours; `RecapGrid` at the site's 300 wide for
  Mini/Doku/Sweep, Path's thread line and pills, Sweep drawn flags, Reckon badges, equal Tangle chips, Borders
  recap palette. Dropped: no-wrap emoji in the share line (would make the shown line differ from the sent one).
- **Link in play** ([#46](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/46)): miss wobble + red,
  spent pip flash, the settle (tiles turn one by one, fly to the band's row), band landing swell; timed to the
  model's SETTLE_MS, so the model and replay are untouched.
- **Sign-in link fix** (morning, [#37](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/37)) is logged above.
- Tests proved: confetti physics against the site's per-frame loop; burst timing/aim/cancel; reduced motion off
  everywhere; boards wave the right squares; records tab end to end; Tangle heights constant through a round;
  sheet parts in light and dark; Link motion on miss, repeat, settle and landing. `check` green on every PR.
- **Needs Alec**:
  - **App icon** ([#43](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/43), merged on Alec's go-ahead):
    DN inside Android's safe zone, opaque iOS square, themed monochrome. It changed the fingerprint, so JS updates
    no longer reach the current install: a new preview build (Release › Run workflow, Android) is needed.
  - On the Pixel (EAS Update, reopen twice): the celebration, Records, Tangle, the finish sheets, Link's motion.
- **Small bits** ([#48](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/48), Alec's go-ahead): records
  load with every board view: 👑 for last week's champion, "🏆 New league record" on the row, the "🏅 League record"
  line under each daily board, tap a name for their card; Tangle's "Play more boards in Yarn".

### 26 Oct 2026, polish batch B1 (Mini, Doku, Sweep, Path, shared chrome)

- [#57](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/57) (not merged):
  - A Sweep from a past day says "A past puzzle — this one won't change your streak." in place of the site's "Today's result is already in — this is a replay". This changes only the text on screen; the model and the replay are untouched.
  - The bar's flame now shows each type's live streak, the same number as its start card.
  - The bar clocks all read "0:03".
  - The clock pauses while the app is in the background (shared `usePuzzleClock`).
  - Path shakes the square and buzzes on a rejected tap.
  - New shared helper `pressable()` in `@/shared/ui` gives every in-scope button a pressed look.
  - Contrast fixes on Mini, Doku, Path and Sweep.
  - Shared chrome: stat numbers stay on one line, the Share pill stacks under the share line at large text, the board bar's name is a heading, and a fresh finish is announced and focused for screen readers.
  - Boards are now sized from the space they actually get (`useBoardFit`).
- Tests proved:
  - Archive wording and the flame against a lapsed or live streak.
  - The clock pauses on background and on iOS's inactive state (AppState mocked).
  - Pressed looks on every in-scope button.
  - Mini, Doku and Path colours in light and dark, including contrast ratios.
  - Path shake and buzz, and the Sweep wrong-flag ring and pulse.
  - Boards shrink to fit a measured slot.
  - The finish announcement and focus.
  - `check` is green (916 tests, 98.31% lines).
- Left:
  - The gap above the board on tall phones. The board is as wide as the screen allows and stays centred in a taller space; closing the gap means changing the layout.
- Needs Alec:
  - Decide that tall-phone layout.
  - Phone checks: background pause, TalkBack/VoiceOver on a finish, font scale 2.0, dark mode.

- **Polish B2: Link/Tangle/Borders/Reckon** (26 Oct, branch `polish/batch-b2-puzzles`, PR linked from the branch):
  Link: an archive Link never played no longer says "· replay" / "Today's result is already in" (display only:
  `shownLabel`/`shownMsg`; the model's `msg`/`label` and the replay are untouched), the bar's flame is Link's live
  streak as on its start card, dark-mode board colours (g4 `#ECEEF4` on paper, soft red miss tint), one tile font
  per board (link.js fitFont), mistakes-left read with its count. Tangle: board capped by height, gold tokens,
  each tile a screen-reader button. Borders: text caps + scrolling column. Reckon: narrow top row, pip hitSlop,
  score label with its number. All four: pressed state; iOS announcements for the feedback line.
  Tests proved: each of these through the screens (GIVEN/WHEN/THEN), `check` green. Left: Borders map WebView still
  reloads per question (needs a phone to verify an injectJavaScript redraw). Needs the phone: VoiceOver on the
  four, Tangle on an SE-size phone, Borders at font scale 2.0, Link in dark mode.

### 26 Oct 2026 · Polish batch A: shell, Today, Archive ([#54](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/54))

- Status bar from the scheme; tab bar and stack headers themed from tokens (green Android pill, Archivo labels);
  light puzzle paper = house canvas `#FCFCFB` (Alec's call), light `sheet` `#F1F0EC` so cards still show; masthead
  and PuzzleRow hold at font scale 2.0; 44–48 pt targets (chips, Done switch, Note buttons); real pull-to-refresh
  state + themed spinner on Today and Archive; skeleton rows; site `.note` look; "No connection" only when offline.
- Back-to-Today bug: a second Back after a puzzle closed fell through to the tabs (`backBehavior` 'initialRoute').
  Now 'none' (test reproduces it on the old value); tabs anchored under every screen; +not-found and error boundary.
- Tests proved: router flows via `renderRouter` (Archive → puzzle → Back ×2, cold deep link, not-found, crash/retry),
  tokens, large-text layout maths, skeleton motion/reduce-motion, refresh spinner lifecycle. `check` green locally.
- **Needs Alec**: Android Back on a non-Today tab now exits the app (trade-off of the fix); phone pass in light/dark
  and at 2.0 (list in the PR). Optional players follow-up: `router.dismiss()` instead of `router.back()` in the eight
  `*Screen.tsx` `back` helpers.

### 26 Oct 2026 — Polish C: Leagues and Account ([#55](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/55))

- Fixed:
  - Settings' rename box now follows the league picked. Before this, Save could rename a league to another league's name.
  - Pull to refresh reloads the boards, with a themed spinner.
  - A failed board has Try again and tells offline apart from a server fault (`BoardError('offline')`).
  - No raw Supabase text reaches players (`sayError`, `authMessage`).
  - Account points to a league choice left pending by sync.
  - Repeat taps into Leagues act again (an `n` param, and the route is cleared once read).
  - The sign-in screen has Cancel and a 15 s give-up.
  - Shared `Button`/`TextField` (44 pt, field edge 3:1), the app's fonts and 44 pt targets throughout.
  - `keyboardShouldPersistTaps="handled"` on the shared `Screen`.
- Tests proved: the rename test fails without the fix; refresh, offline/retry, repeat asks, the pending pointer, the auth timeout, button/field contrast, no `fontWeight` in either feature. `check` green.
- Left: the offline invite still reads as "expired" (joining review); `/auth` header (router).
- Needs Alec (phone): the keyboard taps on iOS's number pad; `setParams` clearing under NativeTabs (repeat "Bring my leagues here", reopen an invite after "Not now"); the fonts and spinner in dark mode.

### 26 Oct 2026, polish batch D (brand, saved progress, Tangle, tall phones, Back, small fixes)

- [#61](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/61) (not merged; stacked on #54, #53, #57):
  - Green DP icon, adaptive icon and splash, drawn by `scripts/make-icons.js` from Archivo ExtraBold. Light and dark splash. This needs a new native build.
  - Mini, Doku, Sweep and Path keep an unfinished round under `noodle-app-progress-<type>` (new app-only keys, approved by Alec). It is replayed through the model's own `init`/`apply`.
  - Tangle uses the site's blue thread and tiles.
  - On tall phones the four grid boards sit under the bar (`BOARD_SLOT`).
  - The tabs keep their default Back. `usePlayerExit` guards a double Back in all eight players.
  - Doku has bigger bank tiles, and Hints sits on the message line.
  - A cut card blurb ends in one ellipsis.
  - How to play and Privacy show one header.
  - Sweep draws its flag and mine as the site does.
  - Mini clue numbers are at least 10 pt.
  - Link, Tangle, Borders and Reckon use the shared `pressable()`.
- Tests proved: the router's Back in both cases, and the exit helper. Progress for all four types: restore, write, clear on finish, bad values, another puzzle. Colours and glyphs, layout, the blurb cut, and icons against the tokens and the script's output. `check` green (1132 tests, 98.73% lines).
- Left:
  - Date labels are unchanged: they already follow the site cards' `relTime` rule.
  - The Today card could show "In progress" for a kept round. The site shows it only for Tangle, Borders and Reckon.
- Needs Alec: a native build for the icon and splash, then the phone checks listed in the PR.

### 26 Oct 2026 — League joining: App Links and one way in ([#58](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/58), this PR; site [dailynoodle#37](https://github.com/alecldarlow-cell/dailynoodle/pull/37))

- Why: the league-joining review (Alec's go-ahead, 26 Oct). Six ways in became three: join (a link or a code, through
  one invite screen), "Already in X? Pick your name" with the PIN, and sign-in sync.
- **App Links** (#58, merged): invites are `https://dailynoodle.co.uk/join.html?c=CODE`. Android opens them in the app
  (`app.json` intentFilters, verified by the site's `/.well-known/assetlinks.json`, which is live with the EAS key's
  SHA-256); `+native-intent` → `systemPath()` → `/leagues?join=`. Never board.html (it carries the website's sign-in
  links). Browsers go on from join.html to `board.html?join=CODE&v=2`. Leaderboard shares keep board.html.
- **One way in** (this PR):
  - A typed code opens the invite screen (peek first): league name, "Already in X? Pick your name", and "No league has that code".
  - An invite that can't be fetched says "Couldn't reach the leagues" + Try again, not "expired". Back is there for players in no league too.
  - The personal link is gone from the app: PasteForm, "Send me my link" / "Paste a link", `?go=paste` (now just opens Leagues), `useHandoff`. `importMove` stays for sync.
  - Intro: no separate claim link. Account: "I have a league PIN", with sign-in as the way to bring leagues across.
  - After joining (sync builds): "Sign in on Account".
- Tests proved: the systemPath/decide rules (auth, board and other-host links untouched), the intent filter is exactly join.html, the join journeys above, offline vs. expired, the claim pending choice both ways. Changed on purpose: the invite share text, the Account button's label, PendCard's wording. `check` green.
- Left:
  - Play's app-signing fingerprint goes into assetlinks.json after the first Play upload (site PR).
  - Switching the website's own invites to join.html (Alec: later).
  - iOS universal links, with an iOS build.
- Needs Alec: a new native build for App Links. On the phone: `adb shell pm get-app-links uk.co.dailynoodle.app` shows verified; tapping a join.html invite in WhatsApp opens the app on the invite.

### 26 Oct 2026 — refinement session: review, batches, builds, Play closed test

- **Review:** five code-audit agents (app shell, shared chrome, both puzzle groups, Leagues/Account), plus a phone pass in dark, light and font scale 2.0 on old archive puzzles. Notes are outside the repo, in Claude's side-session notes.
- **Alec's calls:**
  - Past days' heading: kept #50's rule. App #35 was closed.
  - Mini's Check buttons sit below the clue bar ([#36](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/36)).
  - The flame shows that puzzle type's streak.
  - Borders: points everywhere, no run bonus (site [dailynoodle#35](https://github.com/alecldarlow-cell/dailynoodle/pull/35), app [#56](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/56)).
  - Warm paper in light mode; Tangle in the site's blue; save mid-puzzle progress; boards top-aligned on tall phones.
  - Icon: green **DN** ([#63](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/63)), after a DP version.
  - Version 0.2.0 ([#62](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/62)).
- **Merged:**
  - Polish C [#55](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/55), A [#54](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/54), B2 [#53](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/53), B1 [#57](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/57), D [#61](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/61).
  - Tangle replay seed fix [#59](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/59). The seeded "other day" was Tangle 1, which now has a data file.
  - Site [dailynoodle#36](https://github.com/alecldarlow-cell/dailynoodle/pull/36) (another session): data files for Tangle 1–9 and Borders 1–2.
  - League joining (another session): #58 and #60, site #37.
- **Proved on the phone** (preview build `8bd9988f`, installed over adb):
  - the green pill tabs;
  - `pm get-app-links`: dailynoodle.co.uk verified, and a `join.html` link opens the app;
  - Back from an archive board returns to Archive with its filters;
  - Mini 94 reopened with its letters and 0:10;
  - boards sit under the top bar.

  The launcher showed DP then; DN came after.

- **Play:**
  - New phone screenshots in `store/screenshots/new/` (untracked), saved as a store-listing draft. They show a real old-Mini-92 solve: 2:59, no checks; it now counts in Alec's played stats.
  - Closed testing – Alpha: United Kingdom; testers are the Google Group `dailynoodle-testers@googlegroups.com` (anyone can join, owner-only posting and member list).
  - The account is personal, so production needs 12 opted-in testers for 14 days.
- **Ops notes:**
  - `gh` isn't installed. PRs and merges go through the REST API with the git credential.
  - The Release workflow only queues EAS builds. Expo's free queue took about 2 hours this afternoon.
  - A stray jest process from a finished agent locked `node_modules` (EPERM on `npm ci`); stopping it fixed that.
- **Left:**
  - Borders cards still say "out of ten" / "Scored 5/10": the site's blurb and the app's result line.
  - Upload the DN 0.2.0 build (production EAS `2b29e8d6…`) to the closed track. It's over 10 MB, so Alec drags it in.
  - Send everything for review.
  - Add Play's app-signing SHA-256 to assetlinks.json.
  - Share the group link in WhatsApp once the release is live.

### 26 Oct 2026 — Borders rows say points (this PR; site [dailynoodle#38](https://github.com/alecldarlow-cell/dailynoodle/pull/38))

- Why: Borders scores in points since 26 Oct (100 a right answer, 50 with Show on map, no run bonus; site #35, app #56), but a phone check found "Scored 5/10" on the Today/Archive rows and "Your score is out of ten" in the Borders blurb.
- Site (#38, merged): every Borders file's standfirst now ends "100 points for each right answer." (past and forthcoming; the generator copies the newest file, so future days follow). Played cards on Puzzles show "650 points · 7/10".
- App (this PR): `@noodle/core` `resultText('borders')` matches: "650 points · 7/10", "Scored 7/10" only for a save with no points. Re-vendored the site at `cca96754` (only Borders' result line changed). The blurb comes from the site's feed, so it needs no app change.
- Tests proved: the four Borders wordings (`played.test.ts`); the Today row reads "Borders 20, 650 points · 7/10" (fails on the old wording); the differential test against the new front.js. `check` green (1152 tests, 98.76% lines).
- Left: nothing.
- Needs Alec: nothing (JS-only; reaches phones with the next build or update).

### 26 Oct 2026 — Production updates from CI (this PR)

- Why: an update published by hand from Alec's Windows PC (`eas update --channel production`, commit 5bb9ccf) got runtime `d75928f0…`, but the Play build (EAS `2b29e8d6`, versionCode 5) has `fa92e2c3…`, so it never reached the Play build. Fingerprints computed on Windows differ from Linux ones.
- New `.github/workflows/update-production.yml` ("Update production"): "Run workflow" on main publishes an EAS Update to the production channel from Linux, with the production profile's env, the same way release.yml publishes preview. It never runs on a merge. The message defaults to the commit's first line.
- Tests proved (`scripts/tests/release-workflows.test.ts`): the workflow has only a manual trigger (fails if a push trigger is added), stops off main, publishes to production with the production env from ubuntu, and uses release.yml's eas-cli pin; release.yml's automatic update still goes to preview only.
- `check` green (1158 tests, 98.76% lines).

### 27 Oct 2026 — Mini keyboard bottom row collapsed on older Pixels (this PR)

- **Bug** (tester via Alec, older non-flagship Pixel; tracker AF-009): the Mini's bottom keyboard row (Z–M and ⌫) drew as thin bars, so those letters and Delete couldn't be pressed.
- **Cause**: every key was `flex: 1` with `maxWidth: 40` (⌫ `flex: 1.5`, `maxWidth: 64`). Reproduced in Yoga 3.2.1 (scratch, not a repo dependency): when the keyboard slot is 367–372 pt, just under the bottom row's natural 372 pt, Yoga collapses every key in that row to its 2 pt border. The slot is the window less 24 pt, so phones about 391–396 pt wide (Pixel 4a/5 class, 393 pt) hit it; the top two rows never do.
- **Fix**: `keyWidths(width)` sets every letter key to one explicit width (the widest that fits ten keys, up to 40) and ⌫ to 1.5 keys (up to 64), from the keyboard's measured width (`onLayout`), estimated from the window on the first frame. No flex sizing left in the keyboard. Keys are now the same width on every row.
- **Tests proved** (`keyboard.test.tsx`): from 250 to 560 pt every row fits and no key is under 21 pt; at a 368.7 pt slot keys are 33 and ⌫ 50; after measuring, all 26 letters and ⌫ take those widths and still type. Checked separately in Yoga: fixed widths give no collapsed key and no overflowing row anywhere from 250 to 560 pt. `check` green (1163 tests).
- **Ship**: JS only; published to production with the Update production workflow after merge.

### 27 Oct 2026 — production updates weren't reaching the Play build (this PR)

- **Found while shipping #68**: main's Android fingerprint was `d75928f0…`; the Play build (0.2.0, versionCode 5, EAS `2b29e8d6`) is `fa92e2c3…`, the fingerprint of the DN icon commit 66127a6. Linux and Windows give the same `d75928f0…`, so the 26 Oct note blaming Windows fingerprints was wrong.
- **Cause**: 36c015f ("keep the four Play screenshots") added two ignore rules to the root `.gitignore`, which @expo/fingerprint hashes (`bareGitIgnore`). From then on every production update (the 26 Oct 19:25 run, and #68's this morning) went to a runtime no store build has.
- **Fix**: root `.gitignore` restored to its 66127a6 content; the two rules moved to `store/.gitignore` (checked: still ignored). Android fingerprint back to `fa92e2c3…`.
- **Guard**: `store/runtime.json` records the Play build's runtime; `scripts/tests/runtime.test.ts` fingerprints the checkout (≈1.5 s) and fails on any mismatch, so a native change can't silently cut Play phones off from updates. Proved: passes with the fix, fails with the old `.gitignore`. After a new store build, update `store/runtime.json`.
- `check` green (1164 tests).
- **Ship**: Update production run after merge, which also carries #66 (Borders points) and #68 (Mini keyboard) to Play phones.

### 27 Oct 2026 — Doku: the bank is the keyboard (this PR)

- **Feedback** (testers via Alec, tracker AF-014): tapping an empty (yellow) square brought the phone's keyboard up, which covered the letter bank, so players lost sight of which letters were left and had to close the keyboard to check.
- **Change** (screen only; the replay-proved model is untouched): the hidden TextInput is gone, so the phone's keyboard never opens. Where the model says the page would have the keyboard up (`state.kbd`, after a tap on an empty square), a bank tile sends the model a `key` move with its letter: it goes into the yellow square and the next tap fills the next empty square of the word, as typing did. Otherwise a tile tap is the page's `tile` move (pick up, then tap a square). Moves are the model's own, so play still replays identically.
- **Tests proved** (`DokuScreen.test.tsx`, replacing the phone-keyboard test): no text input exists after a square tap; square then tiles fill and run on with nothing left in the hand; tapping a placed letter sends it back; tile-then-square still works. The first two fail on the old screen. `check` green (1166 tests).
- **Not done**: a hardware keyboard no longer types into Doku (it went through the hidden input). The website on phones still raises the keyboard; same fix there is a site change if wanted.
- **Ship**: JS only; production update after merge.

### 29 Oct 2026 — unattended run: Release A (coordinator)

- **Scope** agreed with Alec on 28 Oct (plan › "Unattended run"): H1–H4 and the tracker's agreed proposals, as two releases. Three lane agents in worktrees opened eight app PRs; the coordinator merged them one at a time, each re-checked on top of the previous merge: #73, #72, #76, #77, #71, #74, #75, #78. Entries for each follow.
- **Website blocked:** this run could read `dailynoodle` but not push to it (the repo wasn't in the session's sources, and there was no tool to attach it). So everything website-first waits: S1 sync and A9 (R3, R4), S2 and A10 (Link timer R10, AF-028, Link's part of AF-029), S3 and A5 (finish sheet AF-019, AF-015, AF-022), S4 (AF-016 Borders map, AF-026 Path wording), AF-027 Tangle flash, AF-031 Mini typing, and the site's copy of AF-001, AF-004, AF-017 and AF-025. No live database change was made.
- **CI notes:**
  - #76 went red after #72 was merged into it: its new double-tap test looked the Try again button up again after the first press, and under coverage the screen had already switched to its loading view. The fix (beabde4) presses the same button twice in one act. It still proves one request.
  - #75's first `check` failed with an unreadable log; it passed twice locally in CI mode and on the one re-run.
  - The first Release run after #77 failed at its new gate: it checked out #76's merge commit, which has no `scripts/ci-gate.js` yet. It is a one-off at the switch to `workflow_run`. The next run (for #77's own commit) passed.
- **Fingerprint:** main `9db5eed` still matches `store/runtime.json` (runtime test green).
- **Release A publish:** this session's safety check refused the Update production dispatch, so it needs Alec's go-ahead or his own Run workflow. Status and the published commit are recorded in the next entry.
- **Needs Alec:**
  - G2: account deletion is a request emailed to contact@dailynoodle.co.uk, and nothing deletes the auth user automatically. Will he delete it by hand, and is that mailbox watched?
  - If the saves can never be read, the app offers only Try again (deliberately no "continue without saves"). OK?
  - Update production now waits up to 15 min for the commit's CI and refuses a red one. OK?
  - "Replace your round?" (AF-020) asks before replacing a kept round, rather than keeping both. OK?
  - Attach `dailynoodle` with push access for the next run.

### 29 Oct 2026 — H1 Safe saves (R1, R2) ([#73](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/73))

- **Why:** code review findings.
  - R1: a failed disk write was only logged and `flush()` still resolved, so a result could show as saved and be lost when the app closed.
  - R2: a failed read at launch was treated as an empty store, so the next save overwrote old history.
- **Change, R1:** failed writes stay queued (latest value per key). They retry after 2/5/15/30 s, on every later write, and when the app is put away. A quiet "Couldn't save, retrying" line shows while a critical key is unsaved, and `flush()` rejects. Results, streaks, rounds in progress and league identity are critical; caches are dropped on failure. Keys unchanged.
- **Change, R2:**
  - Hydration is all-or-nothing, and a throw or a partial read commits nothing.
  - No disk write happens before a successful read, and the disk wins over any earlier in-memory write.
  - A "Couldn't load your saves" screen with Try again replaces running on empty.
- **Tests proved:**
  - Fault injection: failed result and streak writes show the notice; when storage comes back the retry succeeds; a relaunch the next day keeps the original result and date.
  - Failed and partial launch reads followed by finishes: old results, `digi.aid`, the league board and streaks all survive.
  - The load-failure screen retries into the app.
  - `check` green (1177 tests, 98.7% lines); runtime fingerprint unchanged.
- **Left:** none of this has been seen on a real phone yet (the H5 device pass). If the saves can never be read, the player has only Try again and a relaunch; there is no "continue without saves", on purpose.
- **Needs Alec:** nothing (JS only; ships with the next update).

### 29 Oct 2026: Button rule and Daily Noodle header ([#72](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/72); tracker AF-019 rule, AF-002)

- **What:** the shared Button has filled, tonal and text variants. Every one is at least 48 × 48 with a pressed look. Destructive buttons are red and never filled. There is a loading spinner, automatic for promise-returning presses such as Share. The text field is 48 tall. Leagues and Account usages move to variants; Leave and Close league are red tonal. The masthead swaps DP/NoodlePuzzles for a code-drawn green DN mark and "Daily Noodle".
- **Why:** the AF-019 app-wide button rule; AF-002, three names for one app.
- **Tests proved:** variant styles and sizes, pressed, disabled, loading and accessibility (`Button.test.tsx`); the masthead (`Screen.test.tsx`); Share spins until the sheet opens, and Leave league is not filled (`LeaguesScreen.test.tsx`). `check` green (1180 tests, 98.69% lines); runtime fingerprint unchanged.
- **Left:** the finish sheet's buttons come with the AF-019 sheet redesign. Puzzle controls are unchanged. League invite text still says "on Noodle Puzzles", as the website's board.html does; change both together (site first).
- **Ship:** JS only, over the air.

### 29 Oct 2026 — H3 Recovery and privacy (R5, R7, R8, R9) ([#76](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/76))

- **R5:** `flush()` rechecks opt-out, and setting `digi.optout` drops the queue. Proved: no queued event is sent after opt-out, on the timer or on backgrounding.
- **R7:** with a connection error and no kept copy, the puzzle shows native "No connection" and Try again (a native refetch). The web player is only for pages without data and for refused data. Proved: offline → fail → reconnect → Try again plays natively and keeps the data.
- **R8:** the board id is in the board, records, mine and moment query keys; the moment is a minute fresh; old-id queries are dropped when the id changes. No storage key changed. Proved: after adopting another player in the same league and reopening a finished puzzle, the right board and records show and there's no stale trophy.
- **R9:** `parseFeedLite` checks the feed at download and on reading the cache. Non-lists are refused and the last good copy is kept; bad, mismatched and duplicate cards are dropped. Proved: Today and the Archive still render with the bad cards left out.
- Checks: `check` steps green (1185 tests, 98.68% lines); runtime fingerprint unchanged.
- **Left:** R6 (reloading by itself when the connection returns) needs a connectivity dependency: Release B, ADR first.
- **Needs Alec:** nothing (JS only).

### 29 Oct 2026 — Release safety (G1, G3) ([#77](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/77))

- **G1:**
  - release.yml now runs on `workflow_run` when CI completes, only for a push to main that CI passed, and checks out that exact commit. Before, it published preview on every push.
  - `scripts/ci-gate.js` runs before every `eas update` in release.yml and update-production.yml. It fails unless every CI run for that sha is green.
  - Release skips without going red if main has moved on.
  - Production is still Run workflow only, and waits up to 15 minutes for CI that's still running.
  - Both workflows have `actions: read`.
- **G3:** sign-in auto-refresh starts while the app is active and stops in the background (Supabase's React Native guide).
- **Tests proved:**
  - The gate refuses red, cancelled, running and missing CI; it publishes only when all green; the wait is bounded; API errors fail.
  - The workflow tests prove the gate exists, precedes `eas update` in both workflows and can't be bypassed, and that release.yml triggers on CI completion, not push.
  - Refresh pauses in the background.
  - `check` steps green (1187 tests); runtime fingerprint unchanged.
- **Left:** the first real run of the new release trigger happens on the first merge after this one. Check its "Only a green commit…" step publishes. `workflow_run` workflows run from the default branch's copy, so it takes effect once this is on main.
- **Needs Alec:** nothing to set up (the workflow token is enough). Update production may now say "CI for … is still in_progress" and wait, or refuse a red commit; re-run once CI is green.

### 29 Oct 2026 — A8 (b): rounds survive the app being closed (AF-029, Tangle/Borders/Reckon)

- Why: AF-029 asked whether Tangle, Borders and Reckon resume after the app is fully closed, not just backgrounded.
- Found: all three already do, from the site's own saves (`digi-tangle-v1` days, `digi-borders-v1`/`digi-reckon-v1` `cur`): reopening shows the start screen with Resume and the time unchanged. Gap: Tangle saved only on background and every 5 s, so closing from iOS's app switcher (inactive, no background) gave back up to 5 s.
- Change: `useTangleGame` also calls the engine's `leave()` (its pagehide save) when the app goes inactive. No model change; no new keys.
- Tests proved (`coldStart.test.tsx`, a new store hydrated from the fake phone storage, no unmount): each type reopens paused behind Resume with the same answers, score and time; the inactive case failed before the fix. `check` green (1170 tests, 98.79% lines); runtime test green.
- Left: Link (waits on the website keeping Link's round). Unchanged site behaviour noted, not touched: a Borders hint taken on the current question is not remembered across a reload (the site's `start()` resets `cur.hint`), same as on the website.
- Needs Alec: nothing. JS only; ships over the air.

### 29 Oct 2026 — A8 (a): Today and Archive (AF-020, AF-023, AF-030)

- Why: testers couldn't see a round waiting, could lose one by starting another of the type, were told puzzles would appear offline by themselves, and the Archive repeated today's set.
- AF-020: cards say "Continue" (was "In progress") with the round's time (grid types' clock from `noodle-app-progress-*`, Tangle's time left); grid types' part-way cards now get the dot mark too. Starting another puzzle of a one-round type (Mini, Doku, Sweep, Path, Borders, Reckon) while another holds the round asks first (Cancel / Go to the kept one / Start this one). Chose warn over keep-both: Borders/Reckon's single `cur` is the site's format, and keep-both for grid types needs new per-puzzle keys and a migration.
- AF-023: offline notes say "Puzzles you've opened before still work; pull down or tap Try again when you're back online." and no longer promise auto-reload; Today shows it over a kept list too; offline, opened puzzles' cards say "Downloaded".
- AF-030: Archive lists puzzles before today only, with "Today's puzzles are on the Today tab ›" at the top.
- Tests proved: see the PR (rounds, question, Today and Archive screens, PuzzleRow); "In progress" expectations changed to "Continue" on purpose. `check` green (1201 tests, 98.68% lines); runtime test green.
- Left: auto-reload when back online (R6, later store build). Link has no Continue until it keeps a round (website first). Whether the website's archive page should also start from yesterday (AF-030 says "if the website's archive page also starts with today, change it to match"): site change, not made this run.
- Needs Alec: nothing. JS only; ships over the air.

### 29 Oct 2026: Account screen redesign ([#75](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/75); tracker AF-018 with AF-001, AF-003, AF-004, AF-012, plan G2)

- **What:** Account rebuilt top to bottom:
  - the sign-in card: "Sign in or create an account", then "Check your email" with a 60 s Send again;
  - the signed-in status: tick, "Signed in", the email, and one line "Synced … · Sync now" that also carries errors and the league choice; Sign out is tonal;
  - SETTINGS: Vibration and Animations, app-wide, under the new key `noodle-app-settings`;
  - LEAGUES: "Join a league" / "Join with a code";
  - PRIVACY & DATA: "how to change it"; "Delete my saved data" as a plain row with a confirm screen and a red tonal Delete; "Request account deletion" emailing contact@dailynoodle.co.uk;
  - the version footer.
    Vibration gates every haptic, since all go through `buzz()`, and Reckon's saved `hap` is no longer read. `useReduceMotion()` honours the app's Reduced, and Link and Tangle now use it.
- **Tests proved:** signed-out and signed-in states, the 60 s resend countdown, the delete confirm flow (cancel, success, failure), the deletion-request mailto, the switches persisting, Vibration off silencing every buzz (Reckon included), and Reduced stopping motion even with the phone allowing it. Runtime fingerprint unchanged.
- **Left / needs Alec:**
  - G2: the request route is an email to contact@dailynoodle.co.uk. Nothing deletes the sign-in account automatically, so Alec deletes the Supabase auth user by hand on each request, and someone should check the mailbox is watched.
  - The website's account card and privacy page wording need a site PR to match.
  - The Sound switch comes with AF-013 (Release B).
- **Ship:** JS only, over the air.

### 29 Oct 2026: Leagues: compact controls, margins, Tangle without time ([#78](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/78); tracker AF-017, AF-007, AF-025, part of G5)

- **What:**
  - the league picker moves into the heading ("Family ▾"), with Start a new league and Join with a code in its menu, replacing the LEADERBOARD label and league chips;
  - the puzzle chips are 32 pt in one edge-to-edge row (44 pt tap targets via hitSlop);
  - the day is one slim line, "‹ Today · Wed 28 Oct ›", without "All eight puzzles";
  - board and record rows have 10 pt right padding;
  - Tangle's result has no time line (rows "29 pts", share "🥇 Martin 29 pts");
  - the controls are split into `BoardControls.tsx`.
- **Tests proved:** picker states and switching, chip sizes and tap targets, the day line wording, edge-to-edge chips, right padding on board and record rows, and Tangle's rows and share without the time (Borders and Reckon unchanged). Runtime fingerprint unchanged.
- **Left:** the optional sticky bar (skipped, not trivial); the Leagues scroll bar at the edge (AF-007 point 3); the website's dn-board.js and board.html need the same AF-025 and AF-017 change through a site PR; the rest of the G5 Board split.
- **Ship:** JS only, over the air.

### 29 Oct 2026 — Release A published (over the air)

- Update production run [40950996721](https://github.com/alecldarlow-cell/Daily-noodle-app/actions/runs/40950996721) published main `12ffc1e` (#71–#79) to the production channel at 20:43 UTC, after Alec's go-ahead in the session. Its new CI gate passed. Before the run, the fingerprint still matched the Play build (`fa92e2c3…`; runtime test green).
- This was the only production update of the run. None follows Release B.

### 29 Oct 2026 — Release B (0.3.0 store build): reconnect, sound, share links ([#80](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/80))

- **R6, reconnect:** NetInfo 12.0.1 (ADR-008) drives React Query's onlineManager. Failed queries reload when the connection returns, so Today, Archive and puzzle data load without a tap. The offline wording no longer asks for one.
- **AF-013/AF-012, sound:** expo-audio 58.0.10 (ADR-009, playback only, RECORD_AUDIO blocked). The website's tones for Tangle, Borders and Reckon are rendered to `assets/sounds` by `scripts/make-sounds.js`. A Sound switch sits on Account (on by default, `noodle-app-settings.sound`), and the phone's silent mode is followed. The finish fanfares are the three games' jingles. Models are untouched (saves identical with Sound on and off).
- **AF-010, share links:** App Links for `/<type>`, `/<type>/` and `/<type>/index.html` open today's puzzle of that type. `board.html?join=` is routed in JS, but board.html is not an App Link (the website's sign-in emails land there).
- **Version 0.3.0.** `store/runtime.json` android is `ea55e856…`, "0.3.0, pending Play upload".
- **Tests proved:** see the PR. `check` green, and runtime test green on the new fingerprint.
- **Left:**
  - The celebration jingle for Mini, Doku, Sweep, Path and Link. The website goes first (site PR), then the app adds the notes to `make-sounds.js`.
  - board.html as an App Link (needs the website's sign-in redirect moved off board.html first).
  - Play's app-signing SHA-256 in assetlinks.json (AF-024). It now lists two fingerprints, and it's unconfirmed whether either is Play's.
  - iOS universal links.
  - After the Play upload, confirm the build's runtime is `ea55e856…` (else correct `store/runtime.json`) and drop "pending".
- **Needs Alec:**
  - Build and upload 0.3.0 after Release A's update is published.
  - On the phone, check `adb shell pm get-app-links uk.co.dailynoodle.app` (verified), a WhatsApp tap on `dailynoodle.co.uk/mini`, and sound on and off, on silent, and with music playing.

- **Merged** 29 Oct after Release A was out. CI: `replay path` failed once with an unreadable log, then passed on the one re-run; it had been green on the same code before main's docs-only merge.
- **Store build:** queued through Release ("Run workflow", production, android) as run [40953273792](https://github.com/alecldarlow-cell/Daily-noodle-app/actions/runs/40953273792) on `78c26e1`. The EAS build id is only in that run's log, which this workspace can't read; find it on expo.dev. Alec uploads it to Play's closed track. After that, check the runtime is `ea55e856…` and drop "pending" from `store/runtime.json`.

### 30 Oct 2026 — Second unattended run: website S1–S6, app A5, A8, A9, A10, and one production update

The previous run couldn't push to the website. This one could, so the website went first, then the app.

- **Website (dailynoodle), all live 29 Oct, each Build feed run and live check green:**
  - [#40](https://github.com/alecldarlow-cell/dailynoodle/pull/40) S3: new finish screen (AF-019, AF-015, AF-022), rank line, and the celebration jingle with a Sound switch (AF-013, key `dn-sound`).
  - [#41](https://github.com/alecldarlow-cell/dailynoodle/pull/41) S5: Tangle without times (AF-025), slim day line (AF-017), "Daily Noodle" invites; join.html passes `p`/`d` on.
  - [#44](https://github.com/alecldarlow-cell/dailynoodle/pull/44) S2: Link pauses while away and keeps its round in `digi-link-v1.cur` (R10, AF-029), waiting clock (AF-028); Tangle green flash (AF-027); Mini skips filled squares (AF-031).
  - [#42](https://github.com/alecldarlow-cell/dailynoodle/pull/42) S1: sync revisions with compare-and-swap and pull-merge-retry (H2), plus the account wording (AF-001, AF-004).
  - [#45](https://github.com/alecldarlow-cell/dailynoodle/pull/45) S4: Borders big map (AF-016), Path "path" wording (AF-026; 657 forthcoming blurbs from 1 Nov).
  - [#46](https://github.com/alecldarlow-cell/dailynoodle/pull/46) S6: Path start card and guide wording; SITE.md assetlinks labels corrected.
- **Live database:** migration `sync_revision` (additive): `rev` column, `sync.rev_seq`, `sync_pull_rev`/`sync_push_rev` (signed-in only), old `sync_push` bumps the revision. Dry-run in a rolled-back transaction first; all 42 rows for 3 accounts kept. Security advisor: the same expected notices as 28 Oct.
- **App:**
  - [#82](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/82): leaderboard shares link join.html (AF-010).
  - [#83](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/83) A5: finish screen matching S3, plus the jingle.
  - [#85](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/85) A8: Borders map, Path wording, Tangle tile flash, Mini skip-filled.
  - [#86](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/86) A10: Link pause and resume. The round is kept in `digi-link-v1.cur`, the website's format, instead of a new key, so the replay can compare the whole save.
  - [#84](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/84) A9: sync revisions (R3), and "Keep this one" remembered under the new app-only key `noodle-app-league-keep` (R4).
  - A5, A8, A10 and A9 were stacked and merged together: once S2 and S4 were live, only the full stack could match the website. The stack top's CI was green on `check` and all eight replays; the tree merged to main ([07d8302](https://github.com/alecldarlow-cell/Daily-noodle-app/commit/07d8302d4033f80147c1966663b21a299d7b5290)) is identical to the one tested, and main's CI was green.
- **Replay expectations changed only for:** the Link timer pause and waiting clock, the Mini skip-filled rule, and the finish-screen readers (screen-reading only, no model change).
- **Release:** production update run [41005008387](https://github.com/alecldarlow-cell/Daily-noodle-app/actions/runs/41005008387) published main `07d8302` at 04:51 London, 30 Oct; its CI gate passed. It targets the 0.3.0 runtime (`ea55e856…`), so testers get it once the 0.3.0 Play build is installed. No store build.
- **Left / needs Alec:**
  - G2: automated deletion was parked by Alec (email route stays). Site PR #43 is closed unmerged; its branch and SQL are kept.
  - AF-024: Play's app signing key (`0A:E9:05:AD…`) is already in assetlinks.json; still to check `pm get-app-links` on a Play-installed phone.
  - Yarn still flashes rarer words yellow: change it?
  - Not seen on a real phone: the Borders big map, the jingle on silent, the Link pause through the lock screen, and two-device sync.

### 30 Oct 2026 — Boards in thumb reach on tall phones (this PR; tracker AF-032)

- **Feedback** (players via Alec): on tall phones boards sat under the top bar with a large empty gap above the controls (Sweep 106: about half a screen), so every tap was a stretch.
- **Change** (Alec's call 30 Oct, replacing his 26 Oct top alignment): the shared `BOARD_SLOT` now uses `justifyContent: 'flex-end'`, so Mini, Doku, Sweep and Path hold the board at the bottom of the spare height, just above their controls. Link's rows and Tangle's board do the same. On short phones there is no spare height, so nothing moves. Board sizing is unchanged.
- **Tests proved:** `layout.test.tsx` expects the bottom alignment for all four board players, and Link and Tangle (it failed on the old alignment). `check` green (1421 tests); runtime test green.
- **Ship:** JS only; production update after merge (reaches testers on 0.3.0).

### 30 Oct 2026 — Fixes from an outside code review ([#90](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/90); website [#48](https://github.com/alecldarlow-cell/dailynoodle/pull/48))

Alec ran an outside review of the app and asked for its findings to be checked and fixed. All six held up when checked against the code (the trophy one only in the finish sheet; the Leagues screens rebuild their share text each time).

- **High — Link sync could undo newer progress.** The website's import has kept the round with the newer `at` since 29 Oct (AF-029), but `@noodle/core` `mergeMoved` was never given that line, so a phone holding an older Link round kept it on sync and pushed it over the account's newer one. Ported from dn-track.js; vendored copies refreshed (`dn-move.js`, `dn-board.js` were stale).
- **High — a finished Tangle round came back as "Resume".** A round paused mid-play reaches the account as `playing`; once finished, the account kept its own copy of that day (first-result rule) and the import kept the phone's. A new device then offered Resume with the old time left. Website first ([#48](https://github.com/alecldarlow-cell/dailynoodle/pull/48), merged, live with Build feed): a finished day beats the same day still in play, in `importData` and `forAccount`. The app takes the same rule in `mergeMoved` and `syncEngine` `forAccount`. Accounts already stuck at `playing` are repaired the next time the phone that finished syncs.
- **Medium — "Play more" skipped the replacement warning.** The finish sheet now asks "Replace your … in progress?" as the Today and Archive cards do (`openPuzzle` takes an opener, so the player replaces its screen).
- **Medium — late league answers for a previous player.** League refreshes, joins, leaves, owner actions, pins and the results backfill capture the player id when they start and write only if the install is still that player (`stillPlayer`).
- **Medium — reconnect missed Wi-Fi with the line down.** `isOnline` also reads `isInternetReachable` (false = offline; null = unknown = online), so reloads fire when the Internet returns on the same Wi-Fi.
- **Low — 🏆 stuck on the share line.** It now comes off when the record no longer stands (asked again after a minute) or the player leaves the league.
- **Tests proved:** each new test failed on the old code and passes now (sync engine 4, core differential vs dn-track.js 1, network 2, Today reconnect 1, leagues identity 2, backfill 1, Play more 3 + opener 1, trophy 2). Website: `tangle-day-sync.test.js` (3), unit suite 105/105, `regression` green.
- **Ship:** JS only; production update after merge (reaches testers on 0.3.0).
- **Needs Alec:** the site branch `fix/tangle-finished-day-sync` couldn't be deleted from here (proxy refused); delete it on GitHub when convenient. Not seen on a real phone: Play more's warning, and the Wi-Fi reconnect.

- **Release:** production update run [41167212864](https://github.com/alecldarlow-cell/Daily-noodle-app/actions/runs/41167212864) published main `5c31b39` (#90) at 04:07 London, 31 Oct, on Alec's go-ahead; its CI gate passed. JS only, 0.3.0 runtime. Still to see on a phone: Play more's warning and the Wi-Fi reconnect.

### 31 Oct 2026 — 0.3.0 on Google Play

- Alec uploaded the 0.3.0 build (Release run 40953273792, `78c26e1`) to the Play closed track. Before that, the Play Console asked for sign-in details for review; the App access declaration was the fix.
- Runtime re-checked: `78c26e1` and main both fingerprint to `ea55e856…`, matching `store/runtime.json`, so the overnight update (`07d8302`) and the board-alignment update (#88) reach testers once they're on 0.3.0. "Pending" dropped from the note.

### 3 Nov 2026 — Doku board stays still as the bank empties

- **Feedback** (Alec, Doku 113): the board jumped a row's height when the bank went from 3 rows to 2, and back when a tile returned.
- **Cause:** the board sits at the bottom of its slot, directly on the bank (AF-032), and the bank was only as tall as its current rows.
- **Change:** `bankHeight` works out the height of the full bank (every tile, for that window) and the bank keeps it all game. The board keeps its place and size; empty rows stay as space in the bank, and "bank empty" is centred in it. Resuming a part-played Doku now has the same layout as a fresh start.
- **Tests proved:** `layout.test.tsx`: heights for 16 and 12 tiles at 412 pt (193 matches the 3-row bank in Alec's screenshot), the 560 pt column limit, and the height held after a tile goes down.

### 3 Nov 2026 — Reckon rules 2 (site branch `reckon-scoring-v2`)

- Reckon now picks its scoring from the page, as the site does: `r:2` days score 20% / 60% / 2.2× / 3× for 100 / 80 / 60 / 40, 20 for a miss; earlier days keep Ballpark's. Finish note no longer says "No bullseyes today". Tests in `reckon/tests/model.test.ts`. The bullseye note test changed with the agreed wording.
- A rules 2 opener carries `e:1`, so a build from before this still opens those days, with the old scoring. Needs Alec to run Update production once the site ships.

### 4 Nov 2026 — Tally, the ninth daily, native (this PR; site PR first)

- **Change** (plan `tally-daily-launch-plan.md`; Alec moved the first daily to Thu 5 Nov, Tally 12): Tally joins `@noodle/core` (types, ids, board, saves, share, played, run keys), sync and bridge key lists, the short link `/tally`, leagues (timed, "All nine puzzles"), rounds, tiles and start card. New `src/features/puzzles/tally/` (model, oracle, finishing, simulate, screen, hook) ported from `engines/tally.js`.
- **Unfinished rounds** use the site's `digi-tally-v1.cur`, not an app slot, so a round carries between website and app. The sheet opens straight after the last number, as the page's does.
- **Vendored site copies refreshed**, which also clears the red Site drift runs of 3 and 4 Nov. Those were stale copies only: the differential tests passed once re-vendored.
- **`/tally` in app.json is deliberately left out:** app links there are native config and would change the fingerprint. The short link opens in the browser until the next store build; `systemPath` already handles it then.
- **Tests proved:** model, oracle, finishing and screen tests (GIVEN/WHEN/THEN). Replay `--type tally` against the site branch with the tracker injected (as Build feed does). A rule broken on purpose was caught. Expected lists changed only for the ninth type (`PUZZLE_TYPES`, `NATIVE`, jingle types, chips, weekly total now 9 a day).
- **Left:** the nightly replay covers every Tally. Not seen on a real phone: board look, keypad, Notes, a round carried from web to app.

### 4 Nov 2026 — Tally released, a day earlier than planned

- **Dates:** first daily moved from Fri 6 Nov to Thu 5 Nov at Alec's request, then he asked to go today. Website [#62](https://github.com/alecldarlow-cell/dailynoodle/pull/62) merged 19:18 London and Tally 11 is today's ninth puzzle. Leagues still start Thu 5 Nov: `board_submit` refuses earlier Tally days, so 4 Nov counts 8 puzzles.
- **Database:** migrations `tally_board`, `tally_sync` and `tally_insights` applied live; the advisor shows no new kinds of warning. `sync.saves` did need the key added.
- **Review fixes before merge:** finish time rounds to nearest (`readExact`, not Path's floor), a kept round shows the start card with the clock waiting and writes nothing on opening, "boards played" on the start card, counts of 8 a day before 5 Nov and 9 after (`dayCount`, site and app), `.maestro/tally.yaml`.
- **Tests proved:** `check` and every replay green on `d964fab`. Full Tally replay on a site copy: 1,450 of 1,732 runs with no differences when this was written; it ran from the first app commit, before the review fixes, which change the screen hook and not the model. The nightly replay covers all of Tally.
- **Release:** Update production run [41897648865](https://github.com/alecldarlow-cell/Daily-noodle-app/actions/runs/41897648865) published `d964fab` at 19:33 London. JS only, runtime `ea55e856…`, native player.
- **Still to do:** not yet seen on a real phone. `/tally` opens in the browser until the next store build adds it to the app links. The replay does not cover `useTallyGame` or `cur` writes after a reload.

### 4 Nov 2026 — New puzzle card icons (site PR #63 first)

- **Change:** Alec's new set. `PuzzleTile` now shows one fixed icon per type on Today and the archive, in light and dark, in place of the day's grid. Mini, Doku, Path, Sweep and Link are new; Borders, Tally and Reckon redrawn; Tangle unchanged. PNGs at 288 px in `assets/images/tiles/`, drawn from the site's `assets/<type>-thumb.svg`. `mask` is still read, and the grid stays as a fallback for a type with no icon.
- **Tests proved:** `PuzzleCard` and `TodayScreen` updated for the new behaviour (every daily type draws its icon; a mask no longer draws a grid). Local tile tests and type check; `check` on the pull request.
- **Left:** not yet seen on a real phone.

### 4 Nov 2026 — Puzzle icons: no tile behind them

- **Change:** Alec's call after seeing the set live: no square within a square. Icons are redrawn from the site's SVGs with a transparent background and a tight crop, and `PuzzleTile` draws them with no border, so they fill the 96 pt space. Same in light and dark.
- **Tests proved:** `check` on the pull request. Not yet seen on a real phone.

### 4 Nov 2026 — League points: players beaten (site PR #65 first)

- **Change:** Alec's call. The All puzzles note now reads "Each puzzle you finish scores 1 point for every player you beat." The points come from the site's `board_overall`, so the rule itself needs no app change; the old wording stays until the next app update reaches phones.
- **Tests proved:** `check` on the pull request.

### 5 Nov 2026 — Start and finish pages (site PR #68 first)

- **Change (Alec's list, all nine):** start pages use the type's icon at 132 pt, a full-width green button, no top-right streak, and "Ready to play" (older days keep "Yesterday’s Mini" or "From the archive"). Link's kept round reads "Part-played". Finish: recap grids centred, Play next shows that puzzle's icon. Streaks are named ("Mini streak", "🔥 5-day Mini streak"); Today's chip reads "daily streak". The old `*Art` start pictures are gone.
- **Date bomb fixed in tests:** the Leagues tests expected "of 8 done" but ran on the real date, so they went red on 5 Nov when `boardText` moved to nine. They now expect nine. This was not caused by this change.
- **Tests proved:** type check, lint, jest; strings updated for the new wording; replay on the pull request. Not yet seen on a real phone.
- **Test race fixed:** `NativePlay`'s loading check failed twice on GitHub (it passed locally) because the data could arrive before the check ran. The test now holds the answer until it has seen the loading state; the assertions are unchanged.

### 5 Nov 2026 — Fixes from Alec's review of the app (this PR; website [#71](https://github.com/alecldarlow-cell/dailynoodle/pull/71) first)

- **Error log.** `shared/report` sends crashes, uncaught errors and failed saves to the site's `log_app_error`: what broke, never who; emails, ids and tokens scrubbed; five reports a launch; off in development and after an opt-out. Website #71 added the table, function and privacy line. Migrations `app_errors` and `tangle_score_only` are live, with Alec's go-ahead. The Morning site check reads the log and flags errors.
- **League results catch up.** A result that couldn't be sent went up only when the Board mounted. `useCatchUp` now tries at launch and on return to the app, at most every 10 minutes, with the last 14 days' rows.
- **Updates.** `shared/updates` asks on return to the app, at most hourly, and downloads in the background. A downloaded update restarts the app only on a return to Today after 15 minutes away; otherwise the next cold start applies it. Expo's guidance: background download is safe; reloading while backgrounded is experimental, so it never does.
- **Today downloads.** `keepToday` fetches all of today's puzzles as the list arrives, as the website's worker does, then `trimPuzzles` keeps kept puzzle data under 2 MB, oldest first, never today's or one with a round waiting. Android's AsyncStorage database is capped at 6 MB (library default; the Expo 58 template doesn't change it), and this also keeps today's download from filling it faster. `CachedStorage.removeItem` is new, for caches only.
- **Tangle ties** are website only (#71): ranking on score alone. No live league's table moved.
- **Tests proved:** report, updater, runner, keepPuzzles, cachedStorage and catch-up tests (GIVEN/WHEN/THEN); website TANGLE-TIE-02 shows the old ranking. `npm run check` green. Not seen on a real phone.
- **Left:** `board_backfill` ignores more than 1,500 rows, which a full-set player reaches in about 5.5 months, while the app records them as sent; catch-up's 14-day window avoids it, but the Board's full copy does not. `/tally` app links still wait for the next store build.

### 5 Nov 2026 — Email first for leagues, and the crown explained (website crown PR first)

- **Email first (Alec's call):** Start a league and Join no longer ask for a PIN. Where sign-in is on, the nudge on the board now asks a player with no PIN to sign in (`signin-nudge`), and goes once they have synced. A PIN stays in League settings and in Already in this league? for existing players, and owners can still Let back in.
- **Crown:** `CrownNote` shows "👑 Last week’s champion" under the boards when the league has a champion.
- **Tests proved:** see the pull request. Not seen on a real phone.

- **Release:** production update run [42110558997](https://github.com/alecldarlow-cell/Daily-noodle-app/actions/runs/42110558997) published main `5f7f3b8` on 5 Nov on Alec's go-ahead. JS only. Still to see on a phone: error reports arriving, the update check, today's puzzles offline, the sign-in nudge and the crown line.
- **Open from the review, not started:** stale Account card after sign-in, a silent failed PIN save, changing a nickname, a 6-digit sign-in code, Doku's two-tap tile mode, and the 1,500-row limit in the Board's full copy.

### 5 Nov 2026 — Long histories, Monday card, Doku hint (website #73 first)

- **Long histories:** `board_backfill` ignores more than 1,500 rows a call, and the client recorded them as sent. `backfillCalls` now sends batches of 1,000, as `dn-board.js` does.
- **Monday card (Alec's call):** on Mondays the board opens with last week's top three, Share and Close, when at least two players took part. Close lasts the day (`noodle-board-recap-<code>`, a disposable key).
- **Doku hint:** on an empty board the message line says "Tap a square, then tap letters to fill it", until the first letter is down. Controls are unchanged.
- **Left, on Alec's call:** Path stays tap by tap; no reminders or iPhone build for now; no widget.

### 6 Nov 2026 — Email replaces PINs, nickname change, Account card (website #74 first)

- **Email only (Alec's call):** no PIN prompts or settings in the app; the sign-in card shows to anyone who hasn't synced. Existing PINs still work on Already in this league?, because 9 of 13 PIN holders have no account, and Let back in covers the rest. The Account screen's Join with a code now opens the code form, not the PIN claim form.
- **Change nickname:** League settings › You, per league, through `board_set_nick` (migration `board_set_nick`).
- **Account card:** follows the sync time and any pending choice as they change.

### 6 Nov 2026 — Archive calendar and Stats tab (website #75, #76, #77 first)

- **Inventory first:** the Archive tab was already a month-by-month list with type chips and an All / Not done / Done switch, from yesterday (AF-030). The website had no separate archive (Puzzles lists every card). Neither had stats. Tally saves `done[id] = {t, s, d}`.
- **What changed:** Archive keeps the list as its default (Alec's pick from the mocks). A List | Calendar switch shows a month grid of released puzzles up to yesterday, with each day's finished count, a tick when a type is chosen, and the day's rows below ([#107](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/107)). A fifth **Stats** tab sits between Archive and Leagues ([#108](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/108)). It uses only this phone's saves and is read-only: overall figures, per type, a spread, a monthly trend drawn from zero, All / On the day / Catch-ups, and "Your 2026 in Noodle" from 1 Dec to 31 Jan, shared as one line with no link. `@noodle/core` `stats.ts` ports the website's `dn-stats.js`, which is vendored verbatim. Events: `archive_open`, `archive_play` {type, id}, `stats_open` (`recorder.event`).
- **Switches (Alec):** the website's `features.json` `{"archive": true, "stats": true}`. Setting one to `false` hides the calendar or the Stats tab with no app update. The last copy is kept for offline use, and a feature counts as on if the file can't be read.
- **Note: archive plays and leagues.** Unchanged: a finished archive puzzle is sent to the board like any other and lands on that puzzle's own day board, first result kept.
- **Note: archive plays and streaks.** Unchanged: each type's streak counts the London days you finished one, whatever the puzzle's date, so a catch-up counts on the day you play it (Sweep and Link on a win). Tangle's streak only moves for today's board.
- **Note: past Tangles.** Left exactly as before: one round per board, no replays.
- **Website:** `archive.html`, `stats.html`, `dn-stats.js`, `features.json`, and an admin "Archive and stats" card. Migration `admin_archive_stats` was applied live with Alec's go-ahead: read-only, admin only. In the security advisor it appears only with the other admin functions, with no new kind of warning. `privacy.html` was updated.
- **Tests proved:** a differential test where the app's stats equal `dn-stats.js` on 150 random save sets, in every mode and on every date. Calendar unit and screen tests, Stats screen tests (read-only, modes, year card and share line, trend and spread labels), the tracker event, and features. `check` is green (1,548 tests) and every replay is green.
- **Release:** Update production run [42218012726](https://github.com/alecldarlow-cell/Daily-noodle-app/actions/runs/42218012726) published `b5faeb9` at 12:30 London. JS only, 0.3.0 runtime.
- **Still to do:** not yet seen on a real phone, including the tab icon (`chart.bar` / `bar_chart`), the calendar at large text sizes, and the trend lines drawn with Views.

### 6 Nov 2026 — Stats switched off; Archive switches on one row

- **Stats off** (Alec, after trying them live: they add little for players; he wants this kind of figure in admin, to calibrate puzzles). Website [#78](https://github.com/alecldarlow-cell/dailynoodle/pull/78) sets `features.json` `stats: false`, so the app hides its Stats tab with no update. No code was removed; set it back to `true` to restore.
- **Archive:** List | Calendar and All / Not done / Done now share one row, wrapping at large text ([#110](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/110), Alec's call from his phone). The layout test was updated to the new structure.
- **Release:** Update production run [42222260746](https://github.com/alecldarlow-cell/Daily-noodle-app/actions/runs/42222260746) published `47f3ead`. JS only, 0.3.0 runtime.
- **Needs Alec:** say whether to build an admin Calibration view (per type: times by band, solve rate, outlier puzzles) from the existing `puzzle_end` events.

### 6 Nov 2026 — New app icon: the noodle n (0.4.0 store build)

- **What:** the launcher icon, Play listing icon, adaptive icon and splash move from the green **DN** monogram to the noodle n Alec chose (6 Nov, after a design review against the puzzle-app market and Apple's and Google's icon guidance). One white noodle drawn as an "n": an arch, a U-turn on the same baseline, a climb back up, ending in a play-marigold dot whose top is level with the arch. It sits on a faint vertical glow of the house green (`#118553` → `#0C6F44`, midpoint the accent) with a soft shadow, and fills 73% of the tile's height.
- **How:** `scripts/make-icons.js` now builds the mark as polygons (no font) and still has no dependencies; `--check` guards the committed PNGs. New `android-icon-background.png` carries the glow across the adaptive icon's visible 72 dp (`backgroundImage` in app.json; `backgroundColor` stays the house green). The adaptive foreground is 5% smaller than the full icon's mark so all of it, shadow included, sits more than 20 px inside the 66/108 safe circle. The themed icon is the mark alone in one colour. Light and dark splash are the icon on the masthead's rounded tile.
- **Tests proved** (`appIcon.test.ts`, rewritten for the new mark): greens centre on the accent and the dot is `play`; adaptive layers' sizes, the glow, every pixel inside the safe circle with margin, a one-colour themed icon; iOS and Play icons opaque, the glow at the corners, the mark centred and 70–76% tall, white stroke, marigold dot level with the arch; both splashes; images match the script. Proved they bite: the old DN icon fails two of them.
- **Version 0.4.0.** Icons change the native fingerprint, so `store/runtime.json` android is `e442790c…`, "pending Play upload". Production OTA updates from this merge on only reach the 0.4.0 build: queue the production Android build from main straight after merging, and Alec uploads it to the Alpha track.
- **Left:** the in-app masthead still shows the DN monogram (`src/shared/ui/Screen`): a JS change for later, if Alec wants it to match. iOS: Apple's dark and tinted icon variants and an Icon Composer `.icon` (the unused Expo template `assets/expo.icon` is still there) when the iPhone build happens.

### 7 Nov 2026 — Reckon: only the track band picks a value (site #83 first)

- **Bug (Alec, from his phone):** aiming for Lock in with 300 on the scale, his thumb landed a few pixels high and the guess locked in at 4,600. The scale took any touch in its box, label strip included, and that strip sat right against Lock in: about 10 pt of dead zone, not the 50 it looks like.
- **Fix:** `ReckonSlider` moves the responder from the box to a 44 pt band around the track (18 above, 14 below: the knob and the ticks); the label strip is `pointerEvents="none"`, hidden from screen readers (the band carries the slider's value), and the box has no handler. `ReckonPlay`'s − / Lock in / + row sits 8 pt lower. The track and labels keep their places; nothing else changes. Website: the same change in `engines/reckon.js`/`.css` ([#83](https://github.com/alecldarlow-cell/dailynoodle/pull/83)).
- **Tests proved:** `ReckonScreen.test.tsx` — a touch on the label strip or the box leaves the guess alone, a touch on the band moves it, the band is 44 pt and the controls row 8 pt lower; red on the old components. `check` green (1,550 tests).
- **Release:** JS only. Merging publishes to preview; the Play build gets it from an Update production run (Alec's call).

### 7 Nov 2026 — 0.4.0 store build uploaded (noodle-n icon)

- **Build:** EAS production Android build `45e8a37d`, 0.4.0 (version code 7), from main `f6d4e4e` ([#112](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/112)); its fingerprint is `e442790c`, matching `store/runtime.json`.
- **Play:** Alec uploaded the `.aab`; release 7 (0.4.0) created on the Alpha track with en-GB notes ("A fresh new look: Daily Noodle has a new app icon and splash screen."), 0.3.0 not carried over, 100% rollout, no errors or warnings, no devices lost. Sent for review 7 Nov, about 15:15 London.
- **Next:** once Google approves it, testers who update get the new icon and the production updates published since the merge.

### 7 Nov 2026 — Archive drops the Today link; masthead carries the noodle n

- **Archive** ([#115](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/115), Alec from his phone): the "Today's puzzles are on the Today tab ›" line above the filters is gone; the tab bar already leads to Today. The AF-030 test now proves the link is absent. The filter rows are unchanged (Alec still deciding whether to fold List/Calendar and Done into a filter button).
- **Masthead** (Alec: the pages should match the new icon): the green DN monogram drawn in code is replaced by `assets/images/masthead-mark.png`, the launcher icon's noodle n on its rounded green tile, 120 px for the 30 pt box. `scripts/make-icons.js` draws it with the other icons, so `--check` guards it. Not in app.json, so the native fingerprint is unchanged: JS-and-asset only, reaches 0.4.0 by update.
- **Tests proved:** `Screen.test.tsx` (the mark is the image at 30 pt, no "DN" text), `PuzzleCard.test.tsx` page masthead, `appIcon.test.ts` (masthead mark: clear rounded corner, the glow green, white noodle, marigold dot; matches the script). `check` green (1,550 tests).
- **Release:** Update production run [42390711778](https://github.com/alecldarlow-cell/Daily-noodle-app/actions/runs/42390711778) published `2ea5447` (#115, #116) at 16:21 London, at Alec's request ahead of Google's review of 0.4.0. Android group on runtime `e442790c…` (the 0.4.0 build), so 0.3.0 phones ignore it and 0.4.0 picks it up on install; nothing more to run after approval.

### 7 Nov 2026 — Account tidied

- **What (Alec: "polish it up"):** the Leagues card is gone (joining is on the Leagues tab only, and the PIN is on its way out). Privacy & data becomes one **Help & privacy** card: How to play, Privacy (its "what's recorded and how to change it" as the line under), Contact us (an email to contact@), and one **Delete my data** row. That opens a screen with both kinds of deleting, each saying what it does: the saved copy (signed in only; red Delete as before) and the account itself (the email request, G2). Signed in, Sign out is a quiet text button on the "Signed in" heading row instead of a big button.
- **Tests proved:** AccountScreen (sections and their order, no Leagues card, How to play / Privacy / Contact open the right places, mail fallback, signed-out delete screen offers only the request, signed-in shows both, Cancel/Delete/failure as before), SyncCard and polish suites unchanged apart from the removed join button. `check` green (1,552 tests).

### 7 Nov 2026 — Leagues: the arrows step through the puzzles (option A)

- **What (Alec chose A from the canvas https://claude.ai/artifact/WLfuqegackgFcJqoncctwT):** the emoji chip row is gone. Under the league name, a pager: ‹ [puzzle tile] Mini 119 / Today · Sat 7 Nov ›. The arrows (44 pt) and a sideways swipe on the board step All puzzles → Mini → Doku … → Tally; a row of dots under it shows where you are, each a tap straight there. On a puzzle's board a line says your place overall today and this week ("Today overall 3rd · 12 pts · Week 3rd · 52 pts"). The date arrows hide behind an "Earlier days" link (then "Back to today"); Records is a "🏅 League records" link beside it. All puzzles and Records show the noodle mark; puzzles their tile from Today/Archive. Share texts keep their emoji.
- **Tests proved:** controls.test (pager stops and order, arrows step and stop at the ends, 44 pt targets, swipe thresholds, the puzzle's headline in the pager, the You line, Earlier days / Back to today, ordinals), LeaguesScreen and records suites updated to reach days and Records the new way. `check` green (1,556 tests).

### 7 Nov 2026 — Tab order: Today, Leagues, Archive, Account

- Alec: order the tabs by use. Leagues moves to second, before Archive (Stats, when switched on, sits after Archive). `scripts/tests/tabOrder.test.ts` pins the order. `check` green (1,557 tests). JS only.
- Archive filter options mocked (D tile chips + filter button, E icon strip, F one picker with a sheet) on the canvas https://claude.ai/artifact/WLfuqegackgFcJqoncctwT; waiting on Alec's pick.

### 7 Nov 2026 — Archive: one row of controls (option F + the tick)

- **What (Alec picked F with the done tick, canvas https://claude.ai/artifact/WLfuqegackgFcJqoncctwT):** the type chips and the two segmented switches are replaced by one row: a picker button (tile or noodle mark, the type's name, ▾) that opens a bottom sheet of tiles (All and each puzzle, names under them); a "✓ Hide done" switch with the finished cards' green tick; and a round calendar button at the end (only when features.json allows the calendar). "Done only" is gone (Alec agreed). Hide done shows on the list only.
- **Tests proved:** archive suites rewritten for the picker, the sheet (order, selection, scrim closes), Hide done alone and with a type, "All done here", tap sizes ≥ 44 pt, the row's order, calendar toggle and features switch. `check` green.

### 7 Nov 2026 — Leagues clean-up

- **What (Alec, from his phone):** Records is the pager's last stop (after Tally), not a link; inside it Honours, then Players, then League records. The league's name moves to the masthead's kicker ("NOODLERS ▾"), its menu opening under the masthead, so the board starts a row higher. Swipe now captures the touch before the page's scroll (it often lost) and claims sooner. "Not played yet: …" and the 👑 note share one small line; the standing league-record line under each board and the Records link are gone (a row still says 🏆 New league record). More room above and below the table.
- **Tests proved:** controls (kicker in the masthead, 44 pt with slop; stops end at Records; swipe thresholds and capture), records (last stop; section order), LeaguesScreen, emailFirst (notes line). `check` green.

### 7 Nov 2026 — Tab bar: icons hold still, selection shows at once

- **What (Alec: the chosen icon jumps up and the highlight is slow):** `tabBarProps` sets `labelVisibilityMode: 'labeled'` (every tab keeps its label, so no icon lifts when chosen) and `disableIndicator: true` (no Material pill growing in). The chosen tab shows by colour: accent icon, ink label. Both are props expo-router's NativeTabs passes to the native view at runtime: JS only, no fingerprint change, ships over the air.
- **Tests proved:** chrome.test (labelled, no indicator, chosen colour differs). `check` green.

### 7 Nov 2026 — Account: plain settings switches, Privacy without its sub-line

- **What (Alec):** Settings are three plain on/off switches, Vibration, Sound and Animations, with no descriptions. Animations on = follow the phone (`motion: 'phone'`), off = reduced; the stored settings and key are unchanged. The Privacy row is just "Privacy".
- **Signed-in card "S1" (Alec picked it 18:53):** one row: a 44 pt round avatar with the email's first letter, the email (one line) with the quiet sync line under it (accent dot, "Synced … · Sync now", error and Leagues-choice variants unchanged), and a small outlined Sign out pill on the right. No tick or "Signed in" heading; the card sits under a "Your account" section label, so the page reads Your account / Settings / Help & privacy.
- **Tests proved:** AccountScreen (three switches in order, no description text; Animations off/on saves 'reduced'/'phone'; Privacy has no hint or sub-line; "Your account" label only when sign-in exists), SyncCard (avatar letter, one-line email, sync dot and line, outlined Sign out returns to the form). `check` green.

### 7 Nov 2026 — Puzzle cards: tidier meta line, result on the right

- **What (Alec, from his phone):** Today's cards no longer say "Today"; Archive cards drop "~3 min". Once a puzzle has a result (solved, scored, or "Continue · 1:12"), the result sits right-aligned where How to play was, and How to play goes. Unplayed cards keep How to play. So the rules stay reachable after a game, every finish sheet's footer now has "How to play <Type> ›" (opens /how-to-play at that type), one shared place for all types.
- **Tests proved:** PuzzleRowLayout (result on the right, no How to play or room for it; How to play spacing for unplayed cards unchanged), PuzzleCard, TodayScreen/TodayRounds (labels without "Today", Continue on the right), ArchiveA8 (Continue on the right, no How to play), finishSheet (How to play link routes with the type). `check` green.

### 7 Nov 2026 — Account: switches with contrast, account card as rows; Archive sheet title

- **What (Alec, from the live 0.4.0 Account tab):** the settings switches' thumb is white and the off track uses a new `switchOff` token (≥ 3:1 against the card in both schemes; `hair` was barely visible). The signed-in card now reads like the page's other cards, label left and action right: avatar and email; **Sync** with "Just now" / "54 min ago" and a round refresh button (labelled "Sync now", 48 pt with slop); **Sign out ›** as a full-width row. Errors, "Choose on Leagues" and Syncing… show in the Sync row as before. Archive's type sheet is titled "Choose a puzzle".
- **Tests proved:** switch thumb and off-track contrast in both schemes; the card's rows, short times (`agoShort`), refresh button size, Sign out row size and behaviour; sheet title. `check` green.

### 7 Nov 2026 — Puzzle cards sit within the tile's height

- **What (Alec approved the "Cards" mocks, https://claude.ai/artifact/WLfuqegackgFcJqoncctwT):** on Today and in the Archive, each card's text column is the tile's height (96 pt, growing only at large text): title, the description in two lines, then the callout row pinned to the foot of the tile. Left: when ("Today" is back on Today; "Yesterday", "2d ago", a date in the Archive; plus "Downloaded" offline). Right: exactly one thing, the result once there is one ("Solved in 2:20", "24 points", "Continue · 1:12"), else How to play. No reading time anywhere. 20 pt above and below each card; dividers kept. The finish sheet's How to play (#124) stays.
- **Tests proved:** new PuzzleRowAligned.test (96 pt column, row pinned to its foot, 20 pt padding, two-line clamp, left/right per state: Today unplayed/played, Archive unplayed/played, in progress); PuzzleCard, PuzzleRowLayout, TodayScreen, TodayRounds updated for "Today" back and no reading time. `check` green.

### 7 Nov 2026 — Leagues decluttered, refreshing itself

- **What (Alec, from his phone, 19:58–20:17):** no pull-to-refresh on Leagues (it fired when he swiped the pager). Instead the route tells LeaguesScreen when the tab is in view (`useFocusEffect`), and while it is, the league list and every board showing refresh every 60 s (`AUTO_REFRESH_MS`) and again on coming back to the tab (not on the first showing, which is already fetching). "Invite people" and "League settings" move into the NOODLERS ▾ menu (leagues, Invite, League settings, Start, Join); settings open as a card at the top of the board with Done. The pager's date is a 44 pt button (▾) that opens the earlier days and closes back to today; the "Earlier days" link is gone. The footer "Private leagues…" shows only off the board. Share leaderboard is a compact tonal button, the only action under a board; Records has no Invite button. Puzzle boards lose the "Today overall · Week" line (All puzzles has the totals) and its extra overall query. Last week's champion is no longer shown anywhere (no 👑 on rows, cards or the notes line; RECORDS_HOW no longer mentions it; the data stays). The Monday recap card no longer renders: Leagues looks the same every day (its storage key untouched; boardText's recap helpers kept, still tested).
- **Tests proved:** controls (menu order, settings open/close from the menu, Share the only action, no footer/Earlier days/Invite, date button 44 pt opening earlier days, no standing line and no extra overall request), polish (no RefreshControl; 60 s refresh while focused, stops when left; refresh on return, not on first showing), records (no Invite on Records, Invite via menu; no crown on rows/cards), emailFirst (no crown or champion note). `check` green.

### 7 Nov 2026 — Leagues spacing

- Alec: one rule only between the masthead and the table (the pager's top rule and the first table's top rule removed), the table close to the dots, and room round Share (24 pt above, 32 below). Pager stays at the top (Alec considered the bottom for thumb reach; the swipe covers that). `controls.test.tsx` pins it. `check` green.

## 2026-11-07 — Podium medals (P4)

- Leagues boards: places 1–3 are struck-metal discs (gold, silver, bronze, with a rim, a highlight and the number) instead of the 🥇🥈🥉 emoji. Share texts keep the emoji; accessibility labels unchanged.
- Your own row, when you place, takes a faint tint of your medal's colour instead of the green.
- The first time you see today's board for a league and puzzle (or All puzzles) on which you placed, your medal pops and a shine sweeps across it, once. New disposable key `noodle-board-medal-shine` (`{ day, keys }`); no key renamed. Reduced motion (app switch or phone) skips it.
- Tests: medal.test.tsx (disc colours, tint, once-a-day claim, unreadable store, animation once, reduced motion) and a LeaguesScreen podium test.

## 2026-11-08 — Leagues swipe on an empty board; frozen masthead and pager

- From Alec's Android testing on 8 Nov.
- **Swipe:** on a board, the swipe area (`board-swipe`) fills the space from the pager down to the tab bar (`flex: 1`), so an empty board swipes too. `claimsSwipe` is unchanged and still claims only mostly-sideways moves. The board scrolls in its own ScrollView (`board-scroll`) inside the swipe area. Swipes aren't claimed while the settings card or a player's card is open. The league menu sits outside the swipe area.
- **Frozen masthead:** `Screen` draws the masthead outside the scrolling content on every tab, as Archive already did. Pull-to-refresh, keyboard insets and `keyboardShouldPersistTaps` stay on the page's ScrollView. The 12 pt gap under the rule moved from the masthead's margin to the content's top padding.
- **Frozen pager:** on a Leagues board, `Screen` runs with `scroll={false}`. The puzzle pager (arrows, tile, title, day, dots) stays put, and everything below it scrolls: the settings card, notices, rows, "Not played yet", "This week" and Share.
- **Tests:** Screen (masthead outside the scroll, refresh and keyboard props kept, scroll off). Leagues: a swipe on an empty board moves to the next stop, a vertical drag isn't claimed, the pager and masthead sit outside `board-scroll` while the notes, This week and Share are inside it, and settings isn't swiped.
- **One test changed with the intended layout change:** Button.test's keyboard-taps check walked up from the masthead to the page ScrollView. The masthead is no longer inside it, so the check now walks up from the page content. Its assertion is unchanged.

## 2026-11-08 — Start pages: the house line on the card, the rule leads How to play

- **What (Alec approved 06:49; site first, dailynoodle PR #110, merged 07:31 UTC):** every puzzle's start page says the type's house line (the card description from the site's `tools/standfirst.js`) instead of the old rule sentence. Link's line carries the day's trap count ("Today, three tiles are bluffing.") from `file.data.traps`, as the site's generated `dnHouseLine` works it out. The rule sentence, worked out exactly as before (`ruleFor`: Mini's clues, Doku's tiles, Sweep's mines; Tangle's star length; Borders and Reckon fixed), is now How to play's first paragraph. A part-played round keeps its progress line (Link "Paused at…", Tangle "Round paused", Borders and Reckon "Question 4 of 10…").
- **Where:** `houseLine` and `HOUSE_LINE` in `src/shared/start-card/copy.ts`; `StartCard` takes `line` (defaults to the type's house line) and puts `rule` first in How to play; the six grid screens pass `line`. Tangle's `homeCard` and Borders' and Reckon's `homeView` return the house line as the fresh `status` and the old sentence as `rule`, which their Home components put first in How to play. The line is worked out from the puzzle, not the file's `standfirst`, so Doku 32 (its card line pinned on the site as reviewed legacy) opens on the house line, as on the site.
- **Replays:** Borders 24/24 and Reckon 24/24 identical (the home status compared, now the house line on both sides); Tangle 30/30 after the replay's web reader also reads How to play's first paragraph (`rule`), so the rule text is compared too; Link 18/18, Sweep 18/18. All run against the site branch of PR #110. The standfirst needed no passing into the simulations: both sides work the line out from the type (and Link's traps). The app's 17 lines (8 types, Link with 0–8 traps) were checked word for word against the site's generated block.
- **Tests:** new `houseLine.test.tsx` (every house line word for word; Link's count for none, one, many; a Link card with three traps and the rule first in How to play, in order; Sweep's mine count moved from the card to How to play; a paused round keeps its line). Changed with the intended copy: the "says what the page says" start tests for Mini, Doku, Sweep, Path, Link, Tally, Borders and Reckon now expect the house line on the card and the rule in How to play; Tangle's `homeCard` and Borders' `homeView` expectations gain the `rule` field and the new status; the a11y test's scaling check reads the card's line. `check` green.
- **Not done:** the vendored site files (`packages/core/vendor`) were left as they are: refreshing them would also pull in unrelated site changes (Lab result texts). Production update not dispatched (Alec's).

## 2026-11-08 — Finish page B3 (every puzzle type)

- **What (Alec approved design B3 at 07:07, mock-ups `FinishB3*.dc.html` on the canvas):** one left-aligned column on the paper. Top bar: ← Puzzles, and an outlined accent **Share** pill (48 pt tap target, same share text and short link). A small faint kicker ("SWEEP 115"; an earlier day's adds `relDay`, "MINI 117 · 3D AGO"), the result in Archivo heavy 72 (unit small and muted), the outcome word under it (18 pt, green; coral on a lost round). On a solved round, the **reward block**: a 30 pt lead and a main line, the first of personal best (gold ★, "Your fastest Mini yet, by 12s" / "Your best Tangle yet, by 6 points", from the results on the phone, needing 3 earlier finishes; none for Link), streak milestone 7/30/50/100/365 (🔥 on gold) or the streak from 2 days (🔥 on a warm disc); its second line is the league line. Then one 58 pt filled **Next** button (tile, "Next: Path 113", "1 of 9 done today", ›); all done is a tonal "All 9 done / Try the archive" to the Archive. A small label (YOUR BOARD, YOUR WORDS, YOUR GRID, …; THE ANSWER on a lost round) over the recap; footer "New Sweep in 17h 29m" · "How to play ›". Link's Play again stays after the recap.
- **League line (leagues' BoardLink):** "1st in Noodlers today · See board ›" (one tap target to that board and day); "Noodlers board today" until the rank comes; "Not placed in Noodlers today" on a lost or unranked round; "Noodlers board for Thu 5 Nov" on an earlier day's puzzle; a league record reads "New league record in Noodlers" and still tags the share line 🏆. Standing alone (no main line), a podium place leads with the PlaceMedal disc, shining only on a fresh finish. Not in a league: no line (the "Start a league with friends" invitation is gone from the sheet).
- **Notes:** shown small under the outcome only for Tangle (longest word), Reckon (bullseyes), Borders (who you missed, new atlas countries) and Link (which group caught you out). Gone for Mini, Doku, Sweep, Path, Tally. The models still write every note (the replays are unchanged).
- **Accessibility:** the outcome word is the heading ("Sweep 115 · Swept", ", 3d ago" on an earlier day) and takes focus on a fresh finish; the announcement is "Swept in 31 seconds. 26-day Sweep streak.".
- **Tests proved:** finishSheet.test (rules: personal best needs three and must beat all, points types, Sweep losses left out, Link none; milestones; labels; spoken result. Sheet: main state order with streak and league lines, best over streak, two earlier not enough, milestone, no streak → league line leads, lost round coral/no reward/THE ANSWER after Next, not in a league, archive kicker and that day, Share pill and spinner, announcement and focus, Tangle points, Link picture/note/Play again last, Next 58 pt, all-done tonal button, jingles), boardLink.test (each line wording, lost, earlier day, record, medal when alone, no league). `check` green (1,607 tests).
- **Tests changed with the intended layout change:** the nine \*Screen tests (outcome word instead of "· Title", notes gone for Mini/Doku/Sweep/Path, streak via `finish-reward-main`, the lost answer after Next), polish.test, chrome.test, start-card a11y.test (header name, streak text), boardLink and identity tests (new line wording; the moment line is now the league line).
- **Needs Alec:** the server's "⭐ New personal best" line is no longer shown (the local best replaces it); for an archive play the Next button still picks from today's list, so its second line stays "N of 9 done today" rather than "From the archive". The website keeps the old sheet until the handover.

## 2026-11-08 — Puzzle pages: Mini keyboard and Help, one bar, per-puzzle polish

- **What (Alec's layout review of 8 Nov, mocks approved 08:25; project doc `claude/app-puzzle-layout-review-2026-11-08.md`):**
  - **Mini:** the keyboard runs edge to edge (`KB_BLEED` 8 into the screen's padding, 5 pt gaps), keys 56 pt tall from a 700 pt window (46 below it), letters 20 pt. The bottom row is Help · Z–M · ⌫, Help a quiet outlined key where Shift would be. The Check word / Check all / Reveal word row is gone: Help opens a sheet (`MiniHelp`) with Check square (new move `checkCell`: the cursor's square only, counted as a check), Check word, Check all and Reveal word, each naming its scope ("6 Across", "Whole grid") and closing the sheet. Reveal is unchanged (Alec parked it). How to play's second line names Help.
  - **One bar:** Reckon, Borders and Tangle use the grid puzzles' `PuzzleBar` (back, "Type N", difficulty where the type has one, streak), with one thing on the right: the score for Reckon and Borders (new `score` prop, "100 pts", read as "100 points so far"), Tangle's countdown (new `urgent` prop turns it red in the last ten seconds). `colors` lets a type keep its own palette. Back replaces the pause buttons: on Reckon and Borders it runs the pause sheet's Back to start (the round is kept, the start screen offers Resume) and leaves; on Tangle it pauses to the home card and leaves. The pause sheets stay in code for a restored paused state.
  - **Reckon:** the top row's chip, ‹ › arrows and serif score are gone; the pack chip sits in the question card as "Engineering · 1 of 10". The arrows only stepped between questions already played, which the pips (44 pt touch) still do.
  - **Tangle:** under the bar, the time bar with "N pts · M words" beside it. The traced word's slot is outlined (dashed, `CUR_H`), so it always has its place. Tap mode already submits by tapping the last letter again; nothing on screen says so (left for Alec).
  - **Link:** tiles keep `TILE_PAD` 8 clear a side (was 4) and the board font allows wide capitals (0.72 em), so seven-letter words (DENMARK, CLICHED) no longer touch the edges. Submit was already disabled until four are picked.
  - **Path:** given checkpoints are full ink in Archivo ExtraBold; the numbers laid are a step softer (ink soft). The far end is ringed in the brand blue, not marigold.
  - **Doku:** given letters are full ink in Archivo ExtraBold (were ink soft), on their shaded squares.
  - **Sweep:** the mines-left count rides in the Flag button ("⚑ Flag 7", read "Flag, 7 mines left"); the outlined counter is gone and Hint joins the Dig/Flag row. Dark mode's hidden squares are a step lighter (#555C78). Long press already flagged.
  - **Tally:** cage walls are drawn over the squares on one shared grid (`cageLines`): each wall once, centred on its grid line, running 1.25 pt past both ends, so walls no longer double where cages meet or kink at corners. Lines inside a cage are a full point (were a hairline). Notes already showed a filled on state.
  - **Borders:** the scale bar's labels sit on its ends: 0 under the start, the distance centred on the end tick with "km" after it.
  - Not changed: the empty space above the boards on every page but the Mini (Alec, 8 Nov).
- **Tests proved:** Mini keyboard (widths for 250–560 pt with Help and ⌫, Help first and ⌫ last in the bottom row, tall/short heights, Help presses), Help sheet (scope names, each option runs in order and closes, close and scrim), model `checkCell`, Mini screen (every Help option, checks 3 / reveals 1 in the finish detail). PuzzleBar (score in place of the clock, urgent red, a type's palette). Reckon and Borders (back keeps the round, Resume returns, no pause button, the bar's name and score), Reckon chip and pips, Tangle (bar header, back leaves, the slot's height), Link (seven-letter words clear `TILE_PAD`), Path (givens heaviest and full ink, far end blue), Doku (given letter ink and weight), Sweep (count inside Flag, Hint in the row), Tally (`cageLines`: lines once, walls once on the grid and past corners), Borders scale labels. `check` green (1,624 tests).
- **Tests changed with the intended layout change:** Mini keyboard sizes and order, the Mini screen's order and help buttons, Mini/shared polish (checks via Help), Reckon top-row tests (now bar and chip), Borders pause test (now back), cold-start Reckon and Borders (score from the bar), Tangle back and slot height, Link's 18 pt case (a four-letter set), Doku's given ink, Sweep's mode button names.
- **Needs Alec:** a look on a phone (no device here); whether Tangle should say "tap the last letter again to submit"; the website keeps its own layouts (note added to `claude/app-changes-2026-11-07.md`).

## 2026-11-08 — Finish page: reward line aligned; podium disc on the league line

- From Alec's testing of B3 (PR #133) on 8 Nov.
- **Alignment:** the league line under the reward was a 44 pt-tall row, so the 🔥 icon sat off the text. The row is now only as tall as its words, and `hitSlop` (12 pt above and below, `LINK_SLOP`) keeps the 44 pt tap target.
- **Podium disc:** a place from 1st to 3rd always shows its disc on the league line. Standing alone it leads at 30 pt, as before. Under a reward line (a streak, personal best or milestone) it's a 20 pt disc inside the line. `PlaceMedal` takes a `size` prop.
- **Tests:** boardLink (20 pt disc under a reward, 30 pt standing alone, hitSlop with no minHeight). One check changed with the intended design: "no disc under a reward line" became "a 20 pt disc".

## 2026-11-08 — Finish page: the reward block as two rows

- Alec chose this on 8 Nov: two rows, icons lined up in one column at the same size.
- Row 1 is the reward (🔥 streak, ★ personal best or a gold milestone) with its 30 pt icon. Row 2 is the league line, led by the podium disc at 30 pt for 1st to 3rd, or a 30 pt blank so the words line up under row 1's. Alec considered showing only one line, by priority, and kept two rows.
- The slot's `lead` is now true on every solved round. Lost rounds keep the plain line. Outside the finish sheet the disc stays small (20 pt).
- **Tests:** boardLink covers the 30 pt disc in the reward block and the blank for 4th or lower. finishSheet: the slot gets `lead: true`, and the block stacks its rows. One intended-design expectation changed (`lead: false` became `true`).

## 2026-11-08 — Finish page: the reward block's two rows match

- Alec, 8 Nov: the flame and coin looked like different sizes. Both were 30 pt, but the flame's faint disc blended into the background.
- The streak's 🔥 now sits on an ember disc (`EMBER`, face #4A2414, rim #C2702E, 2.5 pt) with a rim like the coin's.
- In the reward block, the league line's words are 16 pt, matching the reward line. Elsewhere they stay 14 pt.
- **Tests:** finishSheet (ember disc size and rim), boardLink (16 pt words in the block).

## 8 Nov 2026 — Copyright audit: open-source licences (not a WP)

- Audit of both repos (project doc `claude/ip-audit-2026-11-08.md`): no copied code, art, sounds or puzzles. Alec asked for credits and licences.
- `scripts/make-notices.js` writes `THIRD-PARTY-NOTICES.md` (every non-dev package in the lock with its shipped licence text, plus the fonts, SCOWL word-list notice and Natural Earth). Account › Help & privacy gains an **Open-source licences** row that opens it in the browser.
- Tests: `scripts/tests/notices.test.ts` fails if a package in the lock is missing from the notices (rerun `node scripts/make-notices.js` after `npm ci` when dependencies change); AccountScreen tests updated for the new row. `npm run check` green (1,630 tests).
- Site side: dailynoodle PR #111 (privacy page Credits and licences, site notices). Ships to phones with the next app update.

## 8 Nov 2026 — League rules, Report and Hide (Google Play user-generated content policy; not a WP)

- Alec's go-ahead after the Play policy check: nicknames and league names are seen by other players.
- **Rules tick:** Start, Join (invite) and Change nickname carry a required "I'll keep names friendly" tick (`RulesTick` in leagues/components/ui.tsx) linking `privacy.html#league-rules`; the form says "Tick the box to agree to the league rules." until ticked.
- **Hide / Report:** League settings › Players for members (owners keep Remove / Let back in): Hide/Show (this phone only, `noodle-board-hidden-v1`, the website's key and shape; `hooks/hidden.ts` `unhide` drops hidden players' rows from every board) and Report (email to contact@ with league and name). "Something not right? Report it to us" for everyone.
- **Server:** wider rude-word list in `board.clean()` (site `toolchain/sql/2026-11-08-board-name-rules.sql`, applied to live `digi` 8 Nov; security advisor unchanged). Error text for `bad_nick`/`bad_name` adds "and kept friendly (see League rules)", as the site; vendor refreshed.
- Tests: `src/features/leagues/tests/safety.test.tsx` (helpers, report email, tick required, hide/show, report); existing league tests tick the box. Site: dailynoodle PR #113 (merged first).
- Ships with the next app update (OTA: no native change).

## 8 Nov 2026 — Play Console Data safety and listing notes (not a WP)

- After the legal check (project doc `claude/legal-compliance-2026-11-08.md`), Alec asked for the Play Console Data safety form to be fixed. Done in Play Console on 8 Nov: App info and performance › Crash logs and Diagnostics added (collected, not shared, kept, optional through "Don't record my visits", for Analytics), because the app has sent crash and save notes since 5 Nov. Both deletion links now go to `privacy.html#delete`. Managed publishing is off, so it went to review on its own.
- `docs/play-listing.md` now matches Play Console: the Data safety row, the deletion links and the live short and full descriptions (the short description already said nine).
- Site side: dailynoodle PR #112 (privacy page: who runs it, legal basis, services, rights, 30-day complaint reply).
- Docs only; no code change.

## 8 Nov 2026 — Play store listing refreshed (not a WP; [#140](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/140))

- Alec asked for the Play listing to match the current app. New short and full descriptions (nine puzzles incl. Tally, leagues with podium medals, per-puzzle streaks and personal bests, archive, no adverts) in `docs/play-listing.md`.
- `store/feature-graphic.png` rebuilt from `store/feature-graphic.html`: the noodle-n icon, "Nine new puzzles", a Tally pill.
- `store/screenshots/play-1…5`: Alec's phone captures of 8 Nov, status bar cropped, framed on brand green with a caption. Real league and player names replaced (league "Tea Break"; Ellie, Dan, Sam, Priya, Tom, Grandad) at Alec's request.
- Uploaded to the default store listing in Play Console by Claude through Alec's built-in browser (images fetched from this branch on GitHub), with the store icon swapped from the blue DN to the noodle-n. AI asset declaration: "Don't label" (Alec: no AI-made assets). Sent for review on 8 Nov together with an earlier, unsubmitted Data safety questionnaire change (Alec approved sending both).
- **Left:** Play's "shop status keywords" note on the short description; if it survives review, try dropping "fresh".

## 9 Nov 2026 — Link: no second wobble; a clearer "round in progress" question (not a WP)

- Alec, 9 Nov: after a wrong four, a right four made some of the wrong four's tiles flash red again. Cause: the board kept the wrong four (`miss`) after its wobble, and a tile that moved (the rows closing up as a band lands, or Shuffle) is drawn afresh, so its wobble played again. `LinkBoard` now forgets the four when its 760 ms are up (`MISS_MS`), or as soon as the tiles move or a right four starts settling.
- Alec also opened an older Link (87, 3 Nov) by mistake from today's card: the "Replace your Link in progress?" question's buttons were "Go to Link 87" and "Start Link 93". `openPuzzle` now asks "Link 87 isn't finished", names both with their day ("You started Link 87 (Tue 3 Nov)… starting Link 93 (today) loses your progress on Link 87.") and the buttons say what they do: Cancel, "Carry on with Link 87", "Start Link 93 instead". All nine types and both lists (Today, Archive, Play more) use it.
- Not changed: an earlier day's finish shows "Noodlers board for Tue 3 Nov" without a place, as designed (Alec: leave the board as it is). Nothing was lost: the result was saved, and See board opened 3 Nov's board.
- **Tests:** motion.test.tsx (a right four after a wrong one, and Shuffle after one: no wobble, no red); openPuzzle.test.ts (the new question, `dayWord`: today, yesterday, a date, none). Intended-design changes to the question's expected words in openPuzzle, TodayOpen, TodayRounds, ArchiveA8 and playerBack tests. `npm run check` green (1,640 tests, 98.8% lines).
- Ships with the next app update (OTA: no native change).

## 10 Nov 2026 — Android Back stuck on a puzzle (not a WP)

- Alec, 10 Nov: on Sweep 117's start page neither Android's Back (button or swipe) nor "← Puzzles" did anything.
- Cause: `usePlayerExit`'s latch (first Back wins, later ones swallowed) listened to Android's Back even when its player was not the screen on show. When a screen sat above a player, that screen's Back tripped the player's latch, and once back on the player every Back was ignored. Two ways in: a Today/Archive card (or a league board's "Play …") tapped twice, which stacked two copies; and the finish page's How to play (7 Nov), which opens over the player.
- Fix: the latch counts Android's Back only while its player is focused (`useIsFocused`); a second tap on the same card within 800 ms (`DOUBLE_TAP_MS`) is dropped (`openPuzzle`'s push, and `pushPuzzle` for the league board).
- **Tests:** playerBack.test.tsx (How to play then Back, twice; two stacked copies, own Back and Android's): the four new tests fail on the old code and pass now. openPuzzle.test.ts (double tap, after the guard, two different puzzles, league board). The player tests' expo-router mocks gain `useIsFocused: () => true` (the new hook; no assertion changed). `npm run check` green (1,648 tests).
- **Release:** [#143](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/143); Update production run [42782944481](https://github.com/alecldarlow-cell/Daily-noodle-app/actions/runs/42782944481) published `8c6f6a4` at Alec's request (10 Nov, 08:30 London). JS only. Not checked on a phone yet: Alec to confirm once the app has picked it up.

## 10 Nov 2026 — README says what the app is (not a WP)

- Distribution review, 10 Nov (project doc `claude/distribution-plan-2026-11-10.md`): the public README still said "eight daily puzzles" and "iPhone and Android". It now leads with the nine puzzles by name and the true store status (Android testing, iPhone later), since a public README is read by search and AI tools. Site side: dailynoodle PR #119 (structured data, AI sources in admin).
- Found, not changed (needs a native build): `/tally` is missing from the App Links intent filter in `app.json`, so `dailynoodle.co.uk/tally` share links open the browser; no in-app review prompt yet. Both are batch 3 of the plan.
- Docs only; no code change.

## 10 Nov 2026 — The guide's per-type pages open inside the app (not a WP)

- Alec's go-ahead, 10 Nov (distribution plan: split the guide). The site now has a guide page per puzzle type (`how-to-play/<type>.html`, dailynoodle PR #120). The app's web view allowed only `how-to-play.html`, so the site hides its links to those pages inside the app. `decide()` now allows `/how-to-play/<lower-case>.html` as well; other site pages still open in the browser.
- **Tests:** navigation.test.ts (two type pages allowed; a path that climbs out, a capitalised name and about.html are not).
- JS only: goes out with the next production update. **Then, site side:** stop hiding the "More about <Type>" links in the app, and point the website's own "How to play" links at the type pages.

## 11 Nov 2026 — The Lab in the app: panel, one-tap vote, native Tilt, Redact and Tumbler (not a WP; [#148](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/148))

- Alec's go-ahead (project doc `claude/lab-in-app-brief.md`; mock https://claude.ai/artifact/8D4omvW21JB9zX19QJ3XjD, Option 3 and the one-tap finish). Trials restart from the day this ships; the site added Lab pages through 19 Dec.
- **Core:** `LAB_TYPES` (tilt, redact, tumbler) apart from `PUZZLE_TYPES`, so a trial never reaches Today's count, streak run, stats or leagues; `AnyType`, `labelOf`, `labPlayed`, `labRunning`, the votes document (`noodle-lab-votes-v1`, the website's shape). Ids and keys are the ones a daily would keep (`digi-<type>-v1`), so graduating renames nothing.
- **Feed:** feed-lite's Lab cards parsed into `lab`, never `items`.
- **Today:** "From the Lab" panel under the dailies (pale marigold `labSoft`/`labInk`/`labLine` tokens, contrast-tested): running trials (newest today or yesterday) as compact rows, "Try it ›" / "Continue" / "Rate it" / "✓ Rated", "N OF 3 RATED". No panel when none is running.
- **shared/lab:** `LabStartCard`, `LabFinishSheet` (Lab badge, time, the one question "Should <Name> go daily?" Yes/No with no submit, next trial, recap, "A Lab trial: it isn’t in your streaks or leagues."), vote sender to the site's `lab_vote` with this phone's own `noodle-lab-voter` code (not the tracker's), the account's token when signed in.
- **Archive:** a Lab choice in the picker; trials ended show "· Retired"; list only.
- **Web view:** the bridge carries the Lab types' saves and `noodle-lab-votes-v1`; the site tags votes from the app as source app.
- **Native players** (built in parallel lanes, merged): Redact, Tumbler, Tilt ported line by line from engines/\*.js, same keys and record shapes; plays tracked with their slugs (`word-redact`, `word-tumbler`, `logic-tilt`) with `type: null`, so the leagues never see them. Differential replay identical on every page: redact 252/252 runs (63 pages), tumbler 252/252 (63), tilt 159/159 (53); after the merge, a 5-page sample of each identical again.
- **Tests:** core lab.test (16), feedLite (Lab cards), TodayLab, ArchiveLab, shared/lab (vote sender, castVote, trials, finish, start), tokens (Lab contrast), webview messages (Lab keys), each player's model/finishing/oracle/screen tests, tracker (Lab slug). `npm run check` green: 1,778 tests, 98.71% lines.
- **Site side:** dailynoodle PR [#123](https://github.com/alecldarlow-cell/dailynoodle/pull/123), merged first (Lab votes on the web finish, admin Lab card, privacy line, SITE.md › Lab trial votes, Lab pages to 19 Dec). Database applied live 11 Nov with Alec's go-ahead: migrations `lab_votes` and `lab_votes_admin_not_anon`.
- **For Alec:** confirm the graduation bar (suggested ~20 votes and 70% Yes, read with abandons). Wording: the Lab start card says "Tilts played" where the web says "mazes played". Ships in the next Play build (native code is JS only, but new tile images are bundled assets).

## 10 Nov 2026 — Tally share links open the app (not a WP)

- Alec's go-ahead, 10 Nov (distribution plan, batch 3): `/tally`, `/tally/` and `/tally/index.html` join the short-link App Links in `app.json`, as the other eight types. `systemPath` already sent `/tally` to `/?open=tally`; only Android's filter was missing, so a shared Tally result opened the browser.
- **Tests:** appLinks.test.ts now expects nine types (an intended change to the expected list).
- **Needs a native build** (app.json changes the runtime fingerprint): it reaches phones with the next Play build, not by OTA. No site change: assetlinks.json is per domain.
- **Left:** nothing; the rating prompt below rides on the same branch.

## 10 Nov 2026 — The store's rating sheet, asked once (not a WP; ADR-010)

- Alec's go-ahead, 10 Nov (distribution plan, batch 3): `expo-store-review` 58.0.2 and `src/shared/review`. The finish sheet asks the store for its rating sheet at most once per app version, 2.5 s after a fresh win of today's puzzle that puts the type's day streak at five or more. Never after a loss, an archive puzzle or a reopened puzzle. The version that asked is kept under the new disposable key `noodle-app-review`.
- **Tests:** review.test.ts (asks once, again on a new version; the four not-that-moment cases; store unavailable or erroring). Jest stand-in `test/mocks/expo-store-review.js`. `THIRD-PARTY-NOTICES.md` regenerated.
- **Needs a native build**, with the Tally App Link on the same branch (draft PR #146): `scripts/tests/runtime.test.ts` is red by design until that build ships and `store/runtime.json` records it. **Do not merge before then.**
- **Needs Alec:** include this branch in the next Play build. The sheet can only be seen on a Play install.

## 10 Nov 2026 — 0.5.0 for the next store build (not a WP)

- Alec, 10 Nov: build the Tally App Link and the rating sheet for Google Play. Version 0.5.0 in `app.json`, `package.json` and the lock file; `scripts/tests/version.test.ts` expects it.
- The production Android build is started from this branch (`tally-app-link`) with the Release workflow. After Alec uploads the `.aab` to Play: put that build's runtime version in `store/runtime.json`, then merge PR #146.

## 15 Nov 2026 — The Lab ships (from `lab-held`)

- **Alec, 15 Nov:** ship the Lab now, over the air to the production build (0.4.0).
- **What:** reverts #150 (the hold-back), then the two `lab-held` commits from 12 Nov: thumbs on the vote's Yes/No with the chosen answer filled, and the start cards counting as the website does. Same code as `lab-held`, plus main's workflow hardening (`ad03664`).
- **Native:** none. `runtime.test` green: the Android fingerprint is still `e442790c…`, matching `store/runtime.json`, so an Update production run reaches 0.4.0 phones with no store build. (The 11 Nov note "ships in the next Play build" was overcautious: the tile images are bundled assets, which updates carry.)
- **Tests proved:** `npm run check` green, 209 suites, 1,778 tests.
- **Trial:** day 1 is the day the production update goes out; review the admin Lab card at day 14.
- **Left:** bring this into the 0.5.0 branch (`tally-app-link`) so 0.5.0 keeps the Lab and the 12 Nov tweaks.

## 15 Nov 2026 — The Lab in the website's pink, with a flask

- **Alec, 15 Nov (after seeing the panel on his phone in dark mode):** the all-marigold text was loud, and marigold already means "in progress" in the app. Chose the website's Lab pink and a flask mark from mocks in both modes.
- **What:** `labSoft`/`labInk`/`labLine` become pink (light `#FBEAF1`/`#C2185B`/`#F2CFDD`; dark `#2A1621`/`#F48FB8`/`#45283A`). The panel's line and one-line descriptions use `muted`, like the dailies; Lab pink stays on the counter, "Try it" and its chevron. A flask (`assets/images/icons/flask.png`, white 96 px, tinted like the thumb) on a Lab-pink tile before "From the Lab" (`LabMark`) and in the finish sheet's FROM THE LAB badge (`LabFlask`).
- **Native:** none; assets travel with updates. JS only, ships by Update production to 0.4.0.
- **Tests proved:** tokens contrast now also checks `muted` on the panel (every pair ≥ 4.5:1 in both schemes; lowest is the green "✓ Rated" on light pink, 4.65); TodayLab shows the mark; the finish badge shows the flask; LabMark's tile and tint. `npm run check` green.

## 15 Nov 2026 — More room above the Lab panel

- **Alec, 15 Nov (from his phone):** the panel sat tight under the last daily. Now 24 px above it (was 8), and the last daily drops its hairline when the panel follows (`PuzzleRow` `rule`, default on; on everywhere else, and on Today when no trial runs).
- **Tests proved:** TodayLab: with a trial running the last daily (Reckon) has no rule and the one above keeps it; with every trial retired the last daily keeps its rule. JS only, ships by Update production.

## 15 Nov 2026 — Link: no Play again after a loss

- **Alec, 15 Nov (from a player taking a second go at the day's Link):** remove Link's replay. The finish sheet already shows all four groups, so a second go only re-enters them.
- **What:** the sheet after a loss no longer offers "Play again (not recorded)" (`PlayAgain` removed from `LinkParts`). The model keeps its `again` move, unused. The oracle's `loss` variant ends at the loss; `simulate` reports `again: false`, and `replay-link.js` still reads the page's button, so the replay proves it's gone on both sides. Saves, streaks and the same-day "· replay" label are unchanged. Sweep keeps its Play again.
- **Site side:** dailynoodle PR [#131](https://github.com/alecldarlow-cell/dailynoodle/pull/131), merged first.
- **Tests proved:** LinkScreen (a lost Link offers no Play again, its save and streak as before), sheetParts, play (the loss variant ends on one sheet). `npm run check` green: 209 suites, 1,779 tests. Differential replay against the site branch: 72/72 runs identical (12 Links, 2,268 moves).
- **Native:** none. JS only, ships by Update production to 0.4.0.
- **Left:** bring this into the 0.5.0 branch (`tally-app-link`) with the Lab.

## 15 Nov 2026 — 0.5.0 branch takes Link's no-replay

- **Alec, 15 Nov:** update 0.5.0. Merged main (`5af8945`, #155: Link, no Play again after a loss) into `tally-app-link`; the Lab and its 15 Nov tweaks were already in. Clean merge.
- **Tests proved:** `npm run check` on the branch: 1,788 of 1,789 pass; the one red is `runtime.test`, red by design until the 0.5.0 store build ships (see the 10 Nov entry). PR #146 still not to be merged before then.

## 15 Nov 2026 — main moves to 0.5.0 (PR #146 merged)

- **Alec, 15 Nov:** merge now. 0.5.0 (version code 8) was already published to production at 12:07 (Play submission 9, full rollout), carrying 10 Nov code: no Lab, no pink, no Link no-replay until this update.
- **What:** `store/runtime.json` now records 0.5.0's runtime `5008b778` (recomputed from the build's commit `96f02e7`, identical to the branch). PR #146 merged; Update production then publishes to 0.5.0 phones.
- **0.4.0 phones** keep the update they have (the Lab, the pink, Link's no-replay) and get no new ones; Play moves them to 0.5.0.

## 15 Nov 2026 — Delete branches workflow

- **Alec, 15 Nov:** clear old branches without deleting them by hand. `.github/workflows/delete-branches.yml` (Run workflow, dry run by default) deletes branches whose PR merged with no later commits, plus any named in "also"; never main or a branch with an open PR. Merged PRs already auto-delete their branch (repo setting).

## 16 Nov 2026 — Lab rows follow today's puzzle

- **Alec, 16 Nov (from his phone):** "the new day's Lab puzzles haven't appeared". They had: the rows open today's puzzle, but "✓ Rated" follows the vote, which is one per type for the whole trial, so a rated type looked finished every day after.
- **What:** each Lab row now says where you are with today's puzzle: "Try it", "Continue", "Rate it" (finished, type not yet rated) or "✓ Done" (finished and rated; green, no chevron). The header's "N OF 3 RATED" still counts votes. No storage, vote or database change.
- **Tests proved:** TodayLab: a type rated on an earlier puzzle says "Try it" on a new one; finished + rated says "✓ Done"; part-played says "Continue". `npm run check` green.
- **Native:** none. JS only, ships by Update production.

## 16 Nov 2026: Tumbler clues on the wheels (Alec, after Helen's play)

- **Feedback:** a tester couldn't see her submits (they sat below the screen) and expected the line itself to change colour, so she took ages. Alec chose (16 Nov): the line as a neutral outline, the clues marked on the wheels strictly from what the submits showed (nothing deduced), and the board sized to the screen.
- **What:** `model.ts wheelMarks` (g green on its wheel; x grey everywhere, or tried here and not green; n in the word, tried here; a in the word, not found, dot where not ruled out), drawn by `TumblerBoard tileLook`; the line is an ink outline (was marigold); `tileFor(width, height)` shrinks the tiles until Submit and the latest submit fit in the measured body (`BOARD_CHROME`). Copy says "outlined line" (START_MSG and How to play, matching the site's engines/house.js and engines/tumbler.js, site PR first).
- **Tests proved:** model tests for the marks (line reads like the submit row, grey everywhere, amber dot, nothing deduced, a repeated letter, a found amber losing its dots); tileFor fits a 600-high body. `npm run check` green.
- **Native:** none. JS only, ships by Update production after the site PR merges (the replay compares the start message).

## 16 Nov 2026 — Reckon: miles and imperial units (Alec, after a tester asked for miles)

- **Alec, 16 Nov:** full imperial, a switch on each question ("Brits are annoying flicking between metric and imperial"), Reckon on web and app, mock approved, then "build and deploy". Site PR first: alecldarlow-cell/dailynoodle#136.
- **What:** `units.ts` ports the site's `units` block (`engines/reckon.js`): a `km | miles` style switch under the reading on every question with a convertible unit; question, reading, scale, answer, note and recap convert; feet and inches read "5 ft 6 in"; one remembered setting per kind in the save (`un`, `unT`, new keys in `digi-reckon-v1`; nothing renamed). Model: `unitsOf`, `readoutParts`, the `units` move, `recapRows(P, rec, un)`. Guesses are kept and scored in metric (`R.cur`, `R.g` divided back by the factor), so scores and shares are unchanged and the replays (metric by default) are untouched.
- **Tests proved:** `units.test.ts`: all 549 facts with a metric unit convert exactly as the site does (spec, question, note, rungs hashed, answer wording), from `tests/units-fixture.json`, written by `node scripts/reckon-units-fixture.js ../dailynoodle`; every imperial rung scores as its metric value; the switch keeps the guess, saves per kind, shows the tip once, does nothing when paused or on a unitless question; a bullseye in feet scores as in metres. ReckonScreen: tap feet, question and reading in feet, tip, saved, back to metres. `npm run check` green (1,806 tests).
- **Left:** if the site's units block changes, rerun the fixture script (the nightly drift check doesn't cover it yet).
- **Native:** none. JS only, ships by Update production.

## 17 Nov 2026 — Lab panel: no "N OF 3 RATED" count

- **Alec, 17 Nov (from his phone):** the header said "2 OF 3 RATED" while all three rows said "Try it". The count was right (votes are one per type for the whole trial) but the rows follow today's puzzle, so it read as wrong. He chose to drop the count (or make it per day); dropped, as a vote is never per day.
- **What:** `LabPanel` no longer shows the count; rows unchanged. No storage, vote or database change.
- **Tests proved:** TodayLab: no `lab-rated` and no "RATED" text in the panel; row callouts as before. `npm run check` green (1,806 tests).
- **Native:** none. JS only, ships by Update production.

## 17 Nov 2026 — Lab saves and votes in sign-in sync

- **Alec, 17 Nov:** a signed-in player's Lab status should match on the website and the app ("Do it").
- **What:** `syncEngine.ts` `SYNC_KEY` adds tilt, redact and tumbler saves and streaks; `noodle-lab-votes-v1` syncs too, merged per type by latest `at` (`newerVotes`) before the import. The voter code (`noodle-lab-voter`) never syncs.
- **Site and database:** migration `lab_sync` applied first (a key the database refuses fails the whole push); site PR dailynoodle#139 (dn-sync.js the same, and the Puzzles front page now syncs on open).
- **Tests proved:** syncEngine: Lab saves merge both ways, each type keeps its latest vote, junk entries ignored, the voter code stays on the phone; `npm run check` green (1,808 tests).
- **Native:** none. JS only, ships by Update production.

## 20 Nov 2026 — Count the rating asks; Rate Daily Noodle row

- **Alec, 20 Nov:** no ratings or reviews five days after 0.5.0 went live, though many players have five-day streaks. The ask (ADR-010) is wired correctly, but Google rations its sheet and never says whether it showed, so we can't tell a dead trigger from a hidden sheet. He chose (20 Nov) to count the asks and add a rating link.
- **What:** `askForReview` records an anonymous `review_ask` {type, streak, v} when it asks the store, and `review_skip` (once per launch) when the store says it can't show its sheet, through `recorder.event` like `archive_open` (path `review`; `log_events` takes any `^[a-z_]{3,40}$` event, no database change). Account › Help & privacy gains **Rate Daily Noodle**, opening the Play listing (`market://`, then the web page), recorded as `review_link`; hidden on iPhones (no App Store listing).
- **Reading it:** `select event, count(*), count(distinct anon_id) from events where event like 'review_%' group by 1`. Many asks and no ratings means Google is holding the sheet back; few asks means the trigger.
- **Tests proved:** review: one `review_ask` with type, streak and version; nothing when it isn't the moment; one `review_skip` per launch however many wins; a throwing recorder still asks. Account: the row opens `market://`, falls back to the web listing, records the tap, still opens if recording throws, and isn't shown on iOS. `npm run check` green.
- **Native:** none. JS only, ships by Update production.

## 20 Nov 2026 — Link: "One away" and "Not a group" told apart, and held

- **Alec, 20 Nov (player feedback):** the two warnings looked the same and vanished too quickly; make them different colours, or show them longer. Both done, web and app. Site PR first: alecldarlow-cell/dailynoodle#141.
- **What:** "One away" is tone `near` (amber, `pt.near` on `pt.nearTint`), "Not a group" stays `bad` (red on `pt.badTint`), each in a pill whose padding its margins take back, so nothing moves. The model's `hold` keeps a verdict up for `VERDICT_HOLD` (3 s) through tile taps; `verdictEnd {n}` (scheduled by `linkGame`, timed by `simulate`) clears it if a tap asked. Deselect, "Four at a time", "Already tried", a landing and the reveal end it at once, as `engines/link.js` does.
- **Tests proved:** model: the hold through a tap, a stale `verdictEnd` ignored, no tap keeps the line, the three moves that end it; polish: amber then red, held 2.3 s after a tap, gone by 3.3 s. Differential replay against the site branch: 36/36 runs identical (1,134 moves, 6 Links). `npm run check` green (1,820 tests).

## 20 Nov 2026 — Cryptic in the Lab (native); Redact retired

- **Alec, 20 Nov:** after the day-6 Lab read-out (Redact: half its starters never finished, fewest came back), retire Redact and put Cryptic in its slot from 21 Nov, on the website and in the app ("publish to the app").
- **Site first:** dailynoodle#127 (Cryptic pages from 21 Nov to 19 Dec, Redact's unreleased days removed, `LAB_RETIRED` on the website's From the Lab), and migration `lab_cryptic` applied live (votes, admin read-out, type regexes and sync accept Cryptic).
- **What:** `src/features/puzzles/cryptic`: model (a line-by-line port of engines/cryptic.js: the wrapped answer, the gate, typing, Delete, Clear, Enter, the hint ladder, reveal-all finishes), finishing (`digi-cryptic-v1` done `{t, s, h}` and `cur {id, letters, hints, s, at}` as the page keeps them; `digi-cryptic-streak`; share `🕵️ Cryptic #N — 0:48 · 1 hint · 🔥n`), the screen (Lab start card, the clue as printed in an ACROSS card with the answer as one crossword light, Hint/Reveal and Clear, the clue-type panel, an on-screen keyboard with Enter, the Lab finish with "How it works"). Core: `LAB_TYPES` adds cryptic (`DP·CRYP`), `LAB_RETIRED = {redact: '2026-11-21'}` so Redact leaves Today's Lab panel on the 21st (it stays in the Archive, marked Retired). Sync and the web-view bridge carry `digi-cryptic-v1/-streak`. Tile from the site's `assets/cryptic-thumb.svg` (rendered as the other tiles; Tumbler's re-render is byte-identical). "Learn the clue types" opens the site guide at `#cryptic`.
- **Font:** the clue is set in the house Instrument Serif, not the website's Georgia (fonts.test: Android drops a custom face under a system one).
- **Replay:** `scripts/replay/cryptic.js` with `oracle.ts` / `simulate.ts` (solve, tries, hints, reveal, resume): `node scripts/replay.js --type cryptic --all` identical to engines/cryptic.js on all 29 pages, 145 runs, 1,290 moves. The one difference found on the way: the play event's `hints` counts this session's hints only (dn-track.js counts Hint taps on the page), so a resumed clue no longer reports hints taken before.
- **Tests proved:** every one of the 29 Cryptic pages (`tests/pages.json`, from the site) passes the gate and solves by typing its answer; the hint ladder, reveal-all, wrong answers, saves in the page's shape, resume from a website save, the Lab finish and recap; Redact retired on its day. `npm run check` green (1,897 tests).
- **Native:** none. JS only, ships by Update production.

## 20 Nov 2026 — The Lab in the Archive

- **Alec, 20 Nov:** "add the played lab puzzles to the archive … a lab filter and each could have their normal puzzle icon with a little pink lab label".
- **What:** `ArchiveScreen`: All also lists the Lab puzzles you've played (finished, or part-played: "Continue"), among the dailies by date; Hide done hides the finished ones; a daily type shows only its own. The Lab choice was already there (every Lab puzzle before today, retired ones marked). `PuzzleRow` takes `lab`: a small pink "LAB TRIAL" label (`labSoft`/`labInk`) on the tile's foot, and "Lab trial" in the row's spoken label. Website the same: dailynoodle#142.
- **Tests proved:** ArchiveLab: played Lab puzzles in All with the label, part-played says Continue, Hide done, unplayed stay out, a daily type shows none, every Lab row labelled. `npm run check` green.
- **Native:** none. JS only, ships by Update production.

## 21 Nov 2026 — No Hint on Path or Sweep

- **Alec, 21 Nov:** "Remove the path hint button … Remove sweep hint button. Leave mini checks." Path and Sweep are solved unaided so the planned gold stars can be judged on time for them (design: project doc `claude/rewards-review-2026-11-21.md`).
- **Site first:** dailynoodle#143 (engines hide and remove the button, notes and How to play drop Hint).
- **What:** `PathScreen` loses its Hint button (Undo stays); `SweepScreen` loses its Hint button (Dig and Flag stay). The models' hint actions and Sweep's prover stay (the oracle and replay use them); nothing dispatches them from the screens. Finish notes aren't shown for these two in the app, so no wording changes here. The play event's `hints` is now always 0 for both.
- **Tests:** PathScreen, Path polish, SweepScreen and Sweep polish now expect no Hint button; the Sweep archive test that pressed Hint on a wrong flag is gone with the feature. Path and Sweep suites 128/128, lint and typecheck clean.
- **Stale test fixed first:** `TodayLab.test.tsx` failed on main from 21 Nov (its fixture used Redact with the real date, and `LAB_RETIRED` retires Redact that day, as intended). Alec asked for it fixed so this could go live: #168 moves the fixture to Cryptic, no app code changed.
- **Native:** none. JS only, ships by Update production.

## 2026-11-21 — Cryptic definition hint visibility (outside WP order)

- PR #166: hinted definition now on the brand tint as well as underlined (the brand-blue hairline was near-invisible in dark mode; Android ignores underline colour). CrypticScreen test covers it.

## 21 Nov 2026 — Gold stars

- **Alec, 21 Nov:** after a player asked for "a reward or gold star system": gold stars only, for a really good result (about one finish in ten), no currency; speed may be used; not on Account; share line unchanged; Archive plays earn gold; back-date them all. Design and data: project doc `claude/rewards-review-2026-11-21.md`.
- **Site first:** dailynoodle#144 (`dnCore.gold`, finish sheet, Puzzles cards, Archive rows, Mini `h` flag).
- **What:** `@noodle/core` `gold(type, record)` (`packages/core/src/gold.ts`), a port of `dnCore.gold`: Mini under 0:40 with no checks or reveals; Doku under 0:30; Sweep won under 0:30; Path under 0:20; Tally under 1:00; Link no mistakes under 1:00; Tangle 40+; Borders 10/10; Reckon 750+; never Lab. `playedState` adds `gold` (only when gold), so Today and the Archive rows show a gold star in place of the tick (`PuzzleRow`, `assets/images/gold-star-small.png`) and read "gold star". The finish sheet takes the puzzle's `id` (all nine screens pass `file.id`) and, for a gold saved result, shows a big star beside the result (`gold-star.png`, entering after the result) and a "Gold star · why" row above the streak; the screen reader hears it. A personal best's disc now shows 🏆 instead of ★, so "gold star" means one thing. Mini's record carries `h: 1` when Check or Reveal was used. New tokens `goldInk`, `goldSoft`. The two star PNGs were drawn from the site's star SVG in Chromium (no new dependency).
- **Vendor:** `scripts/vendor-site.js` skips comments while lifting (an apostrophe in a front.js comment had stopped it lifting `resultText`, so the vendored copy couldn't be refreshed); re-vendored, and the differential test now checks `playedState` with gold against front.js.
- **Tests:** gold.test (every rule either side of its threshold, the site's dn-core.js giving the same reasons, Lab and broken records, playedState), finishSheet (big star and line on a gold Path, none on a slow one or a lost Sweep, 🏆 on a personal best), PuzzleCard (gold star replaces the tick, spoken), Mini model (`h: 1`).
- **Native:** none. JS and two images only, ships by Update production.

## 21 Nov 2026 — Gold star in a disc

- **Alec, 21 Nov:** after seeing the bare corner star on his phone (it sat on the tile's numbers), picked option A from a mock: the gold star as the tick's own disc and ring, a touch larger, a gold face and a dark star. Website the same: dailynoodle#145.
- **What:** `PuzzleRow`'s gold mark is a 28 pt disc (gold face, 2.5 pt ring in the canvas colour, as the tick's) holding `assets/images/gold-star-mark.png` (the site's star SVG in dark gold, drawn in Chromium). The finish sheet keeps its big bare star.
- **Tests:** PuzzleCard checks the disc's size and ring. JS and one image only, ships by Update production.

## 21 Nov 2026 — Gold: one coin everywhere, green result words

- **Alec, 21 Nov:** after the gold disc on his phone ("is it gold enough?"; the finish page's star "isn't the same"; "the gold text looks yellow"), chose one shaded coin everywhere with every result's words kept green. Website the same: dailynoodle#146.
- **What:** `assets/images/gold-coin.png` (the site's coin SVG: shaded gold face, darker rim, shine, dark star) is the corner mark in `PuzzleRow` (in the tick's canvas ring, 28 pt), the finish sheet's 30 pt icon on its "Gold star" row and the big mark beside the result. The three earlier star images and the `goldInk`/`goldSoft` tokens are gone; the "Gold star" words are bold ink, and card results stay the accent green.
- **Tests:** PuzzleCard, finishSheet and gold suites unchanged and green. JS and one image, ships by Update production.

## 22 Nov 2026 — Hook-dependency disables explained or fixed (queue #172)

- **Queue:** issue #172 (p1, careful), from the 7 Nov code review: `react-hooks/exhaustive-deps` was off with no reason in `LeaguesScreen.tsx`, `PuzzleWebView.tsx` and `SitePageWebView.tsx`. All three disables are gone; none needed a reason comment.
- **Stale-data bug found (the web views):** the bridge script runs on every page load in a WebView (Android `onPageStarted`, iOS a document-start user script), but its seed was read once, when the WebView opened. So a second load in the same WebView (the finish sheet's Reload near midnight, or a guide page and back to the puzzle) wrote that old seed over the page's newer saves: a puzzle just finished showed as it was when opened. Same on the privacy page: an opt-in made there was undone by the app's old opt-out.
- **What:** `buildInjection(seed, load)` takes a load name for one opening of one WebView (`file#attempt#id`, `newLoadId()` per mount) and keeps it in the page's sessionStorage (`dn-app-bridge-load`, a new key); a later load with the same name skips writing the seed (and the opt-out clearing), keeping the page's own storage. A new opening or Try again gets a new name and seeds as before; without sessionStorage it seeds every time, as before. `file`/`path` and `attempt` are now real inputs to the memo, so the deps are complete.
- **LeaguesScreen:** the refresh effect lists `mine.refetch` and the query client. Both are stable (TanStack's observer is made once per hook and binds `refetch`), so behaviour is unchanged.
- **Tests proved:** injection: a second load in the same WebView keeps the page's newer save and sends nothing up; a page opt-in survives; a new load name reseeds; no or throwing sessionStorage seeds as before; load names are unique and escaped. The first two fail on the old script. PuzzleWebView and SitePageWebView: a re-render keeps the load name, and a new opening or Try again gets a new one. Leagues: re-rendering in view neither refreshes at once nor restarts the minute (fails if `refetch` were a new function each render). `npm run check` green (1,917 tests, 98.4% lines).
- **Needs Alec:** review and merge (labelled careful). Worth a phone check: finish a puzzle in a web view, open How to play from the finish sheet and come back, or use Reload, and the result should still show.
- **Native:** none. JS only, ships by Update production.

## 22 Nov 2026 — One part-played round per puzzle; the "isn't finished" question gone

- **Alec, 22 Nov:** "Tally 25 isn't finished … Only one Tally can be part-played at a time" came up too often. He asked for a recommendation from the code (keep every puzzle's round rather than expire old ones), then said to build it.
- **Site first:** dailynoodle#153. Tally, Link, Borders and Reckon keep `digi-<type>-v1.rounds[id]` (stamped `at`, newest 10), `cur` still holds the latest, and merges go per puzzle. That also fixes the website silently overwriting the other round.
- **What:** `@noodle/core` `roundFor`/`keepRound`/`dropRound`/`mergeRounds` (`packages/core/src/rounds.ts`), used by `mergeProgress` and the personal-link import (`mergeMoved`). Tally `finishing.ts`, Link `withRound`/`readRound`, and Borders/Reckon `stampRound` in `persist` mirror the engines. Borders/Reckon hosts gain `wall` (Date.now) for `at`; the hooks and simulators pass it. Grid types: `noodle-app-rounds-<type>` = {id: round} (new key; the old slot keeps the latest; `readProgress` reads the puzzle's own first). `roundOf` takes the grid rounds; `played.ts` reads `rounds[id]` as front.js does. `heldElsewhere`, usePlayed's `held` and openPuzzle's question are removed: Today, Archive and Play more open straight away. The trim keeps every kept round's puzzle data. Re-vendored from the site PR branch.
- **Tests proved:** core `rounds.test` (2,000 random saves: every helper and `mergeProgress` match the vendored dn-core.js; the Tally 25/29 story; pruning; old `cur` saves). Differential `mergeProgress` now generates `rounds`. board.test: the personal-link import of rounds matches dn-track.js. progress.test: each grid type keeps another puzzle's round alongside and clears only its own on finishing; readProgress prefers the puzzle's own; newest ten. Link round, Today, Archive and playerBack tests now expect straight-away opening (changed with the behaviour). Replays against the site PR: tally, borders and reckon 24/24 identical (6 each). `npm run check` is green (1,924 tests, 98.45% lines).
- **Needs Alec:** merge dailynoodle#153 first. **Link's replay** here fails 24/36 until app #163 (Link verdicts) is merged, because the site's amber "One away" is already live and only #163 ports it. With #163 merged in locally, link replays 36/36 identical and the link tests pass. Merge order: site #153, app #163, then this (re-vendor at the merged site commit if the drift check asks).
- **Native:** none. JS only, ships by Update production.
- **Lab too (Alec, 22 Nov: "lab should work the same"):** Tilt, Redact, Tumbler and Cryptic keep `rounds[id]` on the site (dailynoodle#153, second commit) and in the app (`finishing.ts` saveCur/clearCur/restoreCur via core `holdsRound`/`forgetRound`); `labPlayed` reads every part-played Lab puzzle. Tests: core rounds.test (Lab), Cryptic finishing (another clue's round kept through play and solve), Tilt's kept-shape test now expects `rounds` (changed with the behaviour). Replays: tilt, tumbler, cryptic, redact, tally all identical. `npm run check` green (1,926 tests).

## 22 Nov 2026 — Path and Sweep replays follow the site's no-Hint pages

- **Why:** since 21 Nov (site #143, app 494e3f8) the web pages have no Hint button, but the Path and Sweep replay lists still pressed Hint and the models' finish notes still counted hints, so `replay path`/`replay sweep` (and the nightly) were red, which blocked Update production for the one-round-per-puzzle work (#181). Alec, 22 Nov: port it, then publish.
- **What:** Path `finishNote` is "Every square, one to 36." (as engines/path.js), Sweep's "All N mines found." fresh or reopened. Oracles press no Hint: Path's `hints` variant becomes `refused` (unaided true steps with refused taps, same seed), and `ends`/`undo` drop their Hint. Sweep's `hint` variant becomes `deduce` (`byProof`: a flag the numbers prove safe comes off, then a proved-safe square is dug or a proved mine flagged), `boom` drops its Hint, and `wrongflag`/`unproved` finish by deduction. The replay drivers lose the Hint control. The models' hint actions stay (unused by the screens).
- **Tests:** the oracle and model tests changed with the behaviour (notes; no list presses Hint). Replays against site main: path 24/24, sweep 36/36 identical. `npm run check` is green (1,930 tests, 98.41% lines).

## 23 Nov 2026 — Dead exports removed (queue #173, PR #183)

- **Queue:** issue #173 (p2, M, safe): knip flagged about 100 unused exports. The nightly run couldn't run knip itself (fetching a tool that isn't a dependency was refused in the cloud workspace), so the sweep used the TypeScript language service instead (find references for every exported value in `src/` and `packages/`, outside `src/app` routes and the barrels), then checked each hit against the replay scripts, which `require` models and simulators from JS that the type checker can't see. Types and interfaces were left alone (knip's `--include exports` doesn't cover them).
- **Deleted (used nowhere):** core `isDay` (and its barrel line), leagues `hasPin` and `isCrowned`, Reckon `reopen` (a one-line wrapper of `init`), tracker `TRACK_KEY` (a regex of the storage keys, not a key; no key changed).
- **No longer exported (used only in their own file):** 149 values, e.g. `refreshLeagues`, `useBoardPid`, `submitFor`, each model's `SITE_TYPE`/`puzzleOf`. Barrel lines for them went too: core `boardLeagues`, `clockSecs`, `savedResults`, `MOVE_TAG`, `MOVE_BASE`, `mergeMoved`, `adoptBoard`, `TYPE_OF_ID`, `LAB_OF_ID`, `followsOn`, `STATS_MIN_TREND`, `STATS_MIN_YEAR`; motion `WAVE_CELL_MS`/`WAVE_STEP_MS`; played `KEPT_BUDGET`; report `FATAL_GRACE_MS`.
- **Kept on purpose:** about 355 exports used only by tests (fixtures, simulators, oracles and the differential tests need them); the simulators' `snapshot`, Link's `heroCode` and Reckon's `live`, which replay scripts use from JS; `GRID_STREAK_TYPES`, which `GridStreakType` is derived from. All listed in the PR.
- **Tests proved:** new core `surface.test` (every barrel value is defined; the removed helpers are gone, which fails on the old main; the used ones remain). `tsc` is the check that nothing imported a de-exported name. Replays against site main: reckon 16/16, link 24/24, borders 16/16, sweep 18/18 identical; every replay driver and model, oracle and simulator still loads. `npm run check` green.
- **Native:** none. No behaviour change; JS only.

## 24 Nov 2026 — Board.tsx split into its parts (queue #174, PR #184)

- **Queue:** issue #174 (p2, M, careful): `src/features/leagues/components/Board.tsx` was 1,006 lines (the rest of the G5 Board split). Split with no change in behaviour or look; every function body and style moved as it was.
- **What:** `Board.tsx` (281 lines) keeps the pager, the swipe, which board shows, and `claimsSwipe`/`swipeStep`/`ordinal`; it re-exports `reportUrl`. New: `BoardNotices.tsx` (`BoardFailed`, `TopCard`, the `noodle-board-pinlater` and `noodle-app-sync` keys, unchanged), `BoardViews.tsx` (`DayView`, `OverallView`), `BoardRows.tsx` (`Row`, `NotesLine`, `ShareBtn`), `LeagueSettings.tsx` (`Settings`, `confirm`, `reportUrl`), `boardShared.ts` (`RecordsCtx`, `share`, `syncOn`). Five unused styles (`youLine`, `youText`, `youBold`, `links`, `linkText`) were dropped. No storage key, puzzle id or path changed.
- **Tests proved:** every existing leagues test passes unchanged (20 suites, 188 tests, before the new one). Look: a throwaway harness (not committed) rendered the Leagues tab before and after the split (All puzzles, three puzzle boards, settings as owner and as player, a failed board, with the sign-in card) and the eleven rendered trees, styles included, were byte-identical. New `boardSplit.test` (no part over 400 lines; Board's old exports still there; a `Row` on its own is a button only when records can open a card). `npm run check` green (1,937 tests, 98.42% lines).
- **Needs Alec:** review and merge (labelled careful). No phone check needed beyond a glance at Leagues.
- **Native:** none. JS only.

## 25 Nov 2026 — Site drift checks the Reckon units fixture (queue #175)

- **Queue:** issue #175 (p2, S, safe), from the 16 Nov parked list: `units-fixture.json` was written by `scripts/reckon-units-fixture.js ../dailynoodle` but nothing reran it, so a change to the site's `units` block in `engines/reckon.js` (or to the Reckon quizzes it reads) would go unnoticed.
- **What:** the script takes `--check`: it rebuilds the facts from the site clone, compares them byte for byte with the committed fixture, writes nothing, and exits 1 naming each fact added, gone or changed (first twenty, then a count) and how to regenerate. `site-drift.yml` runs it as a last step with `if: !cancelled()`, so a red vendored-code step still gets the fixture checked too. The script's body moved into `build`/`differences`/`main` (exported for the tests); the write mode is unchanged.
- **Tests proved:** new `scripts/tests/unitsFixture.test.ts`: no differences on the same facts; a changed, a new and a gone fact each named; reordering still stale; a broken or non-list file reported, not thrown; `--check` exits 0 and leaves the file alone when current, exits 1 and writes nothing when stale or missing; the site path is taken from either side of `--check`; the write mode's output passes the check; the workflow step runs the check, without `continue-on-error`, even after a failed step. Run against site main (cc64bf6): `--check` says current (549 facts), and the write mode reproduces the committed fixture byte for byte. Against a copy of the site with the km→miles factor changed: exit 1, the km facts listed, fixture untouched. `npm run check` green (1,949 tests, 98.42% lines).
- **Native:** none. CI and a script only; nothing ships to phones.

## 26 Nov 2026 — Tumbler: tap to pick, line in the middle (site PR #169)

- **Why:** Alec, 26 Nov: players should be able to press a letter to select it on each wheel; after a tap mock he chose the outlined line in the middle row (was row 2), live now on web and app, with a smooth glide and a pulse once the letter lands.
- **What:** `model.ts` gains the `pick` move: the letter at row i comes to the line the shortest way round (`pickSteps`, at most three tiles up or down; arrows and drag still turn down), one turn, and `glide` {k, d, seq} for the board to draw. `READ = 3` is the drawn line; offsets keep their meaning through `LINE = 1` (the line letter is `wheels[k][(1 + off) mod 7]`), so boards start on the same word, `cur.o` saves from web or app resume on the same line, and `restoreDone` is unchanged in effect. `TumblerBoard`: every tile off the line is a button ("Bring X to the line"); a pick is drawn at its new position then slid back (layout effect, before the frame) and glides home in 150 + 75 ms a tile (`Easing.bezier(.22,.8,.3,1)`), then the line letter pulses (scale to 1.12 and a brand ring, 420 ms), all on the native driver; the wheel clips letters gliding past its ends. Reduced motion: no glide, no pulse (as the site). How to play wording as engines/house.js. `scripts/replay/tumbler.js` can drive a `pick` (taps the page's tile, waits out its glide).
- **Tests proved:** model: every off-line tile of every wheel lands on the line in one turn without moving the other wheels; step table 3,2,1,−1,−2,−3; the line, a bad wheel, a bad row and a solved board are ignored; picks count on and a turn keeps the last glide; the start word is the same as before the move. Screen: tapping letters to make a word and then the secret, with reduced and full motion (the glide and pulse path runs), saves at most one turn a tap, and the submit lands. `npm run check` green. The oracle's `turns` variant now taps its middle word onto the line (`pickTo`); replay against site main (4231173, PR #169 merged): tumbler 252/252 runs identical (5,111 moves) across 63 Tumblers.
- **Needs Alec:** a feel check on the phone once it reaches him.
- **Native:** none. JS only (core Animated); ships by Update production.

## 27 Nov 2026 — Review fixes: licences, Archive, Leagues (queue #192, #191, #200; PRs #203, #204, #205)

- **Why:** an outside review of the app (27 Nov) was triaged with Alec into issues #188–#202; he picked these three as high value and low risk to build now.
- **#192 (PR #203):** Account › Open-source licences opens an in-app screen (`/licences`, `LicencesScreen`): the fonts, word lists and maps, then all 741 packages with their licence, full texts one tap away on GitHub. The list is `src/features/account/notices.json`, written by `make-notices.js` (its `--check` and `notices.test` fail if it drifts from the lock); kept out of Prettier. The version line is a small centred footer.
- **#191 (PR #204):** Archive month headers are sticky, on the canvas colour (padding, not margin). "All done here" offers Back to Today and Show finished ones; "No puzzles match" offers Show all puzzles (when a type is picked) and Back to Today.
- **#200 (PR #205):** the pager has a line under its dots ("Mini · 2 of 11"); each dot is 32 × 44 pt to the touch (hitSlop). The dots stay: they are the one-tap way to a puzzle or Records. A Play next card under the board, on today, offers the first of today's puzzles not finished (skipping the board's own); hidden when all are done and on Records. Share keeps its 32 pt below (Alec, 7 Nov).
- **Tests proved:** LicencesScreen (credits, count, full-texts link, a failed open swallowed); Account (in-app route, footer style); Archive (sticky headers and their background, both empty states' actions); Leagues `pagerNext.test` (label, dot targets, `todaysCards`, Play next pick/open/skip/hide). `npm run check` green for #192; Prettier, ESLint, typecheck and the feature suites green for #191 and #200; CI `check` green on each.
- **Also:** #199 tab icons mocked (https://claude.ai/artifact/8ziEw7u7FPEe727T7sT6oK); Alec chose Option A: every icon carries its dot, marigold when selected.
- **Needs Alec:** a phone glance at the sticky months and the Play next card, light and dark.
- **Native:** none. JS only; ships by Update production.

## 27 Nov 2026 — Noodle-line tab icons (queue #199)

- **Why:** the review (27 Nov) found the stock Material tab icons generic; Alec chose Option A of the mock (https://claude.ai/artifact/8ziEw7u7FPEe727T7sT6oK): one rounded line plus a dot per icon, the dot marigold on the selected tab.
- **What:** `scripts/make-tab-icons.js` (no dependencies; reuses make-icons.js's rasteriser, now exported) draws today, leagues, archive and account at 24/48/72 px into `assets/images/tabs/`, white on clear; `--check` fails on a stale PNG. `(tabs)/_layout.tsx` uses them via `src` (Stats, hidden, keeps its stock icon). Shapes: the noodle-n; a podium with the winner's dot; a calendar with a played day; the n's arch as shoulders with a dot head.
- **Not yet:** the marigold dot. expo-router 58.0.26 tints Android tab icons one colour; 58.0.33 passes `renderingMode` through as `tinting` but needs react-native-screens 4.30.1, a native change. Alec chose the shapes now over the air, the dot with the next store build: issue #206.
- **Tests proved:** `scripts/tests/tabIcons.test.ts`: four icons at three sizes, every PNG what the script draws, white on clear with enough line, and the tab bar uses them (no stock icons). make-icons `--check` still current. Typecheck, ESLint, Prettier clean.
- **Needs Alec:** a look on the phone (and #202's emulator pass) that the icons tint grey and green and sit right in the bar.
- **Native:** none. JS and bundled images; ships by Update production.

## 27 Nov 2026 — Sweep tile: the board's flag (no queue issue; Alec's call in chat)

- **Why:** after the app review, Alec found the Sweep tile's red explosion out of line with the rest of the set (the only red in it). From a mock (https://claude.ai/artifact/MNYZrNbcT53otvSaMFvizr) he agreed with a flag, drawn as the game draws it.
- **What:** `assets/images/tiles/sweep-light.png` / `-dark.png`: the hit cell is now marigold with the board's flag (`SweepGlyphs` FlagGlyph / the site's `FLAG_SVG`: ink pole, two-tone blue pennant), fixed colours in both themes. Rendered from the site's new `assets/sweep-thumb.svg` (dailynoodle#170) in Chromium at 288 px, and only that cell spliced into the existing PNGs, so the numbers, grid and frame stay pixel-for-pixel as they were (a full re-render differs by font anti-aliasing).
- **Tests proved:** the PNGs stay 288 px RGBA; the existing tile tests and `npm run check` cover their use. Checked by eye beside Path in light and dark.
- **Native:** none. Bundled images; ships by Update production.

## 27 Nov 2026 — Borders: the map no longer reloads per question (queue #190)

- **Why:** the outline picture was a WebView keyed by question, so every question (and the hint's inset) made a new page that loaded and flashed (log, 26 Oct: needed a phone to verify an injectJavaScript redraw). Raised again by the 27 Nov review.
- **What:** `Picture` takes an optional `update` script. The page loads once per round (keyed only by colour scheme); later questions and the inset are drawn into it with `injectJavaScript` (`mapUpdate`: sets `C`, `setInset`, `go()`), each redraw posting `drawn:<n>` back. If a redraw hasn't reported within `REDRAW_FALLBACK_MS` (1.5 s), the page reloads with the current question: the worst case is the old behaviour. `mapHtml` gains `setInset`; the first question's page is otherwise unchanged. The big map and other pictures keep plain reloads.
- **Tests proved:** `picture.test.tsx` (first page loads with nothing run; the next question and the hint redraw in place with no remount; same content runs nothing; no report → reload with the current question; the script's shape; plain pictures unchanged). `BordersScreen.test` now checks the hint's inset is drawn in place and that one page served all ten. ESLint, typecheck clean; Borders suites green.
- **Needs Alec / #202:** a round on a device to see no flash between questions, light and dark.
- **Native:** none. JS only; ships by Update production.

## 27 Nov 2026 — Emulator checks workflow (queue #202)

- **Why:** the review's never-tested list (small screen, double text, leave and return, reduced motion, Back from each tab) had no device run; Alec asked for an Android emulator wherever it can stand in for his phone. This sandbox has no KVM, and there's no installable build of the current runtime, so the run lives in GitHub Actions (free on the public repo).
- **What:** `.github/workflows/emulator.yml` (Run workflow only): prebuilds Android, assembles a release APK for x86_64 with over-the-air updates switched off (so it runs this commit's JavaScript), boots an Android 14 Pixel emulator with KVM, installs Maestro and runs `scripts/emulator-checks.sh`. That runs `.maestro/review/`: `back.yaml` (#189: each tab's Back to Today, a puzzle back to Today or Archive, Today's Back leaves), `borders-round.yaml` (#190: three maps in a row, and the inset), `resume.yaml`, and `screens.yaml` (every screen and puzzle, start card and board) under normal, dark, font scale 2.0, a 320 × 569 dp screen and animations off. Screenshots, logs and a summary upload as the `emulator-results` artifact.
- **Not covered (phone, #193):** TalkBack listening, one-handed feel, thumb mis-taps.

## 28 Nov 2026 — iOS prep, so the App Store is ready if Alec decides (tracker #218)

- **Why:** Alec asked for the iOS work done now (no Apple account yet, so nothing that needs one or money), so going to the App Store later is paying, filling in ids and building. Issues #213–#218 list it; #188 (in-app deletion) is the other requirement.
- **#216 (PR #219, merged):** `docs/app-store-listing.md`, everything App Store Connect asks for: product page, App Privacy answers from the privacy page, age rating answers, review notes, the EU trader question.
- **#214 (PR #220, merged):** `ratingUrls()`; the Rate row appears on iPhone once `APP_STORE_ID` is filled in. Android unchanged.
- **#213 (PR #221, held; site dailynoodle#189, draft):** `ios.associatedDomains` for the site's links, and the site's `apple-app-site-association`. Held because any `app.json` change moves the Android runtime fingerprint; it merges with the next store build. The site file waits for the Team ID.
- **#215 (this PR):** the sign-in email's code. `verifyCode()` (`verifyOtp`, type `email`, 6 to 10 digits, spaces ignored, refusals in the house's words: `codeShape`, `badCode`); SyncCard's "Check your email" adds a "Code from the email" box (number pad, one-time-code autofill) and "Sign in with the code". Hidden unless the site's `features.json` says `"signInCode": true` (`cachedFeatures`, off by default, unlike the other switches). ADR-002 updated.
- **Tests proved:** `signInCode.test.tsx` (switch off: the card as before; on: the wording, the labelled number box, a right code with spaces signs in, keyboard submit, a wrong code's line, letters never reach Supabase, a new email clears the code; `verifyCode` lengths, offline, no client; `codeMessage`). `features.test` adds the switch's default-off parsing and the cached read; its two expectations gain `signInCode: false`, the new field. Account and features suites green.
- **Needs Alec:** the Supabase email templates gain the code, steps for Muse in `docs/muse/supabase-sign-in-code.md`. Then the site's `features.json` gets `"signInCode": true` (a site PR), which shows the box on Android too.
- **Native:** none. JS only; ships by Update production, hidden until the switch.

## 28 Nov 2026 — League offer on the finish sheet (no queue issue; Alec's go-ahead after mocks)

- **Why:** Alec wants growth through players' own groups; league players are the best-retained (20 of 30 played in the week to 27 Nov) and invites had stalled. In the app a player in no league saw nothing on a finished puzzle. Mocks: https://claude.ai/artifact/HQCoWaw8LD2KdSU583LAZA. Site twin: dailynoodle PR #194 (SITE.md › League offer, same rules).
- **Alec's calls:** shown to anyone in no league with 3+ days played (longer-standing players straight away, with the "<N> days of puzzles" wording); asked once, then once more after 30 days; the app keeps a small "Start a league with friends ›" line like the website; the 6 Nov "Join my league" share invite stays for later, separately.
- **What:** `hooks/leagueOffer.ts` (days from the `digi-<type>-v1` saves' dates, `offerDue`, asks/tap kept in the site's `noodle-leagueoffer-v1` shape, the words). `LeagueOffer.tsx` fills the board slot for a non-member: the card on a fresh finish (`celebrate`) when an ask is due, else the quiet line; the cup is the Leagues tab icon tinted (no SVG library). Start opens Leagues `go=start&from=offer`, where Start a league reads "Start and invite" and opens the share sheet with the existing invite after creating; Join opens the code form. `board_create {from}` is now recorded from the app as the site does; `league_offer_view` / `_tap {act}` / `_dismiss` with {days, n}. The key is disposable (a dismissed prompt).
- **Tests proved:** `leagueOffer.test.tsx` (days counting, due rules incl. 30 days, kept shape and junk, words; card asks once and Start routes with from=offer; Not now restores the line; Join routes to the code form; 2 days, reopened and a recent ask stay quiet; a member never sees it). `boardLink.test` no-league case updated to the new behaviour (was "no line"). `LeaguesScreen.test`: from the offer "Start and invite" shares the invite and records board_create {from: offer}; from the intro "Start league", no share. Full suite 2010 passed with coverage; lint, boundaries, typecheck, format.
- **Shipped (28 Nov 2026, Alec's OK):** site PR #194 and this PR #223 merged on green; Update production published at 16:18 UTC (update groups 1f0f33d7… and 7d4c5da2…, Android update 01a222f6…), so 0.5.0 phones get it on their next return to the app.
- **Needs Alec:** a look at the card on his phone, light and dark.
- **Native:** none. JS only.

## 28 Nov 2026 — iOS simulator checks and App Store screenshots (#217, helps #202)

- **Why:** part of the iOS prep (tracker #218): find iPhone problems and take the App Store screenshots without an Apple account or money.
- **What:** `.github/workflows/ios-simulator.yml` (Run workflow only, macOS 26 runner, free on this public repo): prebuild iOS, Release build for the simulator, unsigned, with over-the-air updates off; then `scripts/ios-simulator-checks.sh` on iOS 26.5 simulators. It runs `.maestro/review/` under normal, dark, the largest Dynamic Type, Reduce Motion and an iPhone SE (or a mini), plus `links.yaml` (the app's own links) and `store-shots.yaml` (6.9-inch, 9:41 status bar). Inputs: `app_run` reuses an earlier run's app (`ios-app` artifact, 7 days) to test flow changes in about 20 minutes, and `only` picks checks. A failing check prints its last steps and what was on screen.
- **Flow fixes (both platforms):** the review flows waited for `play-screen`, which only the web-view fallback has. They now wait for any player's first screen (`start-card|finish-sheet|lab-finish|play-screen|<type>-home`), which is why #202's Android run had never passed. Borders' Next is tapped by id through `borders-next.yaml`, which taps the big map when a wrong answer opens it (it hides Next and reads "…. Next"). Today rows are scrolled to the middle, settled and retried once upward (a row at the edge can sit behind iOS's see-through tab bar, and a centred scroll can overshoot). Back on iPhone is the header's "Back to Puzzles", retried once.
- **Results (runs 46155343502 to 46170058738):** all green across the runs: Borders light and dark, resume, links, every puzzle's start card and board in normal, dark, largest text, Reduce Motion and on the SE (every board fits), and both screenshot sets. One Reduce Motion run couldn't reach the site ("Couldn't load today's puzzles", Stats tab shown by the switches' fallback); green on re-run. The final flows haven't had one all-in-one run.
- **Screenshots:** `store/screenshots/appstore-{1-today,2-mini,3-leagues,4-archive}-{dark,light}.png`, 1320 × 2868, framed like the Play set with its captions (PIL, Archivo ExtraBold, #0e7a4b). They show a fresh install; see `docs/app-store-listing.md`.
- **Watch on a real iPhone (TestFlight):** the Borders map on the SE came out blank in one capture (it drew on the 6.1-inch phone, so likely load timing). Haptics, the ring/silent switch and VoiceOver listening can't be checked on a simulator.
- **Native:** none. CI tooling, flows, docs and images only.

## 28 Nov 2026 — App Store review notes fix; iPhone build facts (no WP; tracker #218)

- **Why:** Alec asked for whatever iPhone prep was still missing; he has an Apple account but hasn't joined the Developer Program yet. #217 shipped in a parallel lane (#227) while this session's own version (PR #224) was running, so #224 is closed as superseded.
- **Release build facts (from #224's runs on Xcode 26.6, iOS 26.5):** the app privacy manifest is aggregated correctly (UserDefaults CA92.1, file timestamp C617.1, boot time 35F9.1, `NSPrivacyTracking` false, no collected types). `UIDeviceFamily` is iPhone only, the minimum iOS is 16.4 and encryption is declared. Release has no local-network or Bonjour keys. Nothing here blocks an upload.
- **Docs (`docs/app-store-listing.md`):** the review notes now give #211's real deletion path (Account › Help & privacy › Delete my account). New step: untick Macs and Vision Pro ("Designed for iPhone") for the first release, since the app has only been checked on iPhone.
- **Decision (Alec):** a deleted owner's league passes to its longest-standing member (#211 comment); no code change needed.
- **Found:** `emulator.yml` and `ios-simulator.yml` build with the live Supabase settings, so their runs send test plays and events to the live database: #225. Not fixed here: the change needs a full rebuild of both, and the App Store screenshots are already taken.
- **Needs Alec:** #211's live steps (run the migration on a copy, back up, apply, merge #173 then #211); the sign-in-code template step for Muse; then the Apple Developer Program and the account steps in #218.
- **Native:** none. Docs only.

## 28 Nov 2026 (evening) — Sign-in code checked; account deletion held at the live step (#215, #188)

- **Sign-in code (#215):** Claude checked the Supabase dashboard (built-in browser) instead of Muse. Both the "Magic link or OTP" and "Confirm sign up" templates already carry `{{ .Token }}`. Email OTP length is **8**, which the app accepts (6 to 10), and nothing was changed there. The App Store review notes said "6-digit" and now say 8. Switch: dailynoodle PR #208 (`"signInCode": true`). It is red on FEATURES-01, which pins `features.json` to exactly `archive` and `stats`. Held for Alec: adding the new key to that list is a test edit.
- **Account deletion (#188, PRs dailynoodle#173 and #211):** Alec, 28 Nov: "if confident then you can merge; make sure it's adequately tested". Done so far:
  - Re-ran #173's PGlite suite: 6/6. Broke the function four ways (results deleted, other sign-ins deleted, others' saves wiped, owner not passed on); each turned the suite red.
  - Read-only checks on live, all fine: only Supabase's own auth tables reference `auth.users`, and all cascade (scim_users sets null). No triggers on `auth.users` or on the eight tables involved. The only cascading foreign key outside auth is members → leagues. `postgres` may delete from `auth.users`. All eight tables are owned by `postgres` with row security not forced. Existing postgres-owned definer functions (`board.settle_owner`, `board.park`) already write these tables.
  - **Not done:** a rolled-back live trial (fake players in a fake league) and applying the `account_delete` migration. Both were refused by the session's safety check, and not retried another way. Nothing has been written to the live database. #173 and #211 stay unmerged until the function is live.
- **Native:** none. Docs only.

## 28 Nov 2026 — Delete my account from inside the app (queue #188; site PR dailynoodle#173, app PR below)

- **Why:** deletion was an email and a hand delete in Supabase (parked 29 Oct); after the 27 Nov review Alec wanted it built, keeping league tables intact by anonymising (points are players beaten). He rated it high risk, so it is careful: two PRs left for review, nothing applied to live.
- **Database (site PR #173):** `toolchain/sql/2026-11-28-account-delete.sql`, migration `account_delete`, additive (one function, its grants). `public.account_delete()` takes no argument and acts only on `auth.uid()`. It deletes `sync.saves`, the `u:<id>` Lab votes and the `auth.users` row. The board id in the synced `noodle-board-v1` gets a fresh random id on members, results, game_daily and league owner; active memberships become "Former player" (numbered if taken); PIN and push subscriptions go. An owned league passes to the longest-standing current member. A board id another account also syncs is left alone. Idempotent. The read-only `2026-11-28-account-delete-check.sql` is for the branch and live runs. privacy.html `#delete`/`#league-results`.
- **App:** Account › Help & privacy has a signed-in-only "Delete my account" row; Delete my data's account card opens the same confirm screen (signed out, it is still the email request). The confirm screen lists what's deleted, what happens to league results and what stays, with a red Delete my account and Keep it. `deleteAccount` syncs first (so the account holds this phone's league id), calls `account_delete`, then signs out locally (`scope: 'local'`); the phone keeps its saves. If the database hasn't got the function (PGRST202) it says "isn't switched on yet" and offers the email request. `docs/play-listing.md`: deletion and retention described, with the Play Console data-deletion answers to change once live.
- **Tests proved:** site `account-delete.test.js` ACCOUNT-DELETE-01..06 on PGlite (another player byte-for-byte unchanged and their tables the same with "Former player"; no trace of the deleted id, email, board id or nickname; per-table counts; twice harmless; caller-only, no argument; a shared board id not reached; additive: no existing function, column, constraint, index, policy or grant changed; the only cascading FK outside auth is members → leagues, never deleted from); a hand mutation check turned them red. Site `test:unit` 228/228. App `deleteAccount.test.tsx` (row, confirm wording and red button, Keep it, sync then a no-argument delete then local sign-out with the phone's saves kept, failure and retry, function missing → email fallback, failed sync doesn't block, refusals) and the Account tests; the signed-in email-request tests became signed-out ones (the behaviour moved). `npm run check` green.
- **Needs Alec:** (1) run the migration on a Supabase branch or restored copy with the check file before and after one test deletion, which also proves `delete from auth.users` is allowed on the hosting; (2) back up, apply `account_delete`, merge site #173 then this PR; (3) Update production, then the Play Console data-deletion answers. Decisions: owner hand-over vs no owner; "Former player" stays on daily boards (keeps points).
- **Native:** none. JS only; ships by Update production after the migration is live.

## 28 Nov 2026 — Play Console Data safety checked after account deletion went live (#188)

- **Why:** step (3) of #188's live steps: match the Play Console data-deletion answers to Delete my account.
- **Found (Play Console, built-in browser):** the Data safety form already matched. The Delete account URL and Delete data URL are both https://dailynoodle.co.uk/privacy.html#delete, and "delete some or all data without deleting the account" is Yes. Play's per-data-type pages ask only collected/shared, ephemeral, required/optional and purposes, with no deletion answer or retention note, so the per-type changes `docs/play-listing.md` planned don't exist. The store preview shows "Delete app account" and "Manage app data" with that link.
- **Changed:** nothing in Play Console (no draft, nothing sent for review; Publishing overview has no pending changes). `docs/play-listing.md` now says so and points to privacy.html as the place the in-app route and the anonymised league results are disclosed.
- **Native:** none. Docs only.

## 28 Nov 2026 (late) — Account deletion live; sign-in code on (#188, #215)

- **Alec's calls (28 Nov):** apply `account_delete` to live, merge, and push the app update; FEATURES-01 may list the new `signInCode` key.
- **Live database:** migration `account_delete` applied 20:4x UTC (additive: one function). Checked after: the live source matches the tested file (md5), no arguments, definer, empty search_path; `authenticated` may run it, `anon` and public may not. No data changed by applying it.
- **Merged:** site #173 (function file, privacy page), #210 (SITE.md records it applied), #208 (`signInCode: true`, FEATURES-01 lists it); app #211 (Delete my account; main merged in, `useAccount` import conflict resolved keeping both sides; `npm run check` 2022/2022). Site published; live `features.json` and privacy page checked.
- **Update production:** run 46188226414 at 7fa12e7, published (Android update 01a223ec-399d-7cc3…, iOS 01a223ec-399d-7a34…). 0.5.0 phones get Delete my account and the sign-in code box on their next return to the app.
- **Needs Alec:** Play Console › Data safety: the data-deletion answers in `docs/play-listing.md` (now true). A real deletion end to end hasn't been run; the first player to use it is the first live run, so check `log_app_error` for `account_delete` failures in the next days.
- **Native:** none.

## 28 Nov 2026 — Every past Cryptic in the Archive's All (built 26 Nov; merged 28 Nov, outside WP order)

- **Alec, 26 Nov:** asked for Cryptic Lab puzzles to show in the Archive on the app and the website. Played ones already showed (All, with the Lab label) and every past one showed under Lab; asked what he expected, he chose **unplayed Cryptics in All**.
- **Site first:** dailynoodle#167 (`LAB_IN_ALL = ['cryptic']` in archive.js, SITE.md, new ARCHIVE-LAB-03 which fails on main).
- **What:** `ArchiveScreen` `LAB_IN_ALL = ['cryptic']`: All lists every Cryptic before today, played or not, with its Lab label; other trials still join All only once played; Hide done hides finished ones; today's stays on Today.
- **Tests proved:** new ArchiveLab case (fails on the old screen). `npm run check` green (1,950 tests).
- **Native:** none. JS only, ships by Update production.

## 28 Nov 2026 — Emulator checks build again, and pass (#202)

- **Why:** a tidy-up after the iOS work. Main's `emulator.yml` (#210) had never built: it appended a second `expo.modules.updates.ENABLED` to a manifest that prebuild already gives one, and Gradle's manifest merger refuses duplicates. The queue fixed that, plus the emulator's start-up and failure logging, on `queue/202-emulator-fix` on 27 Nov, but never opened a PR; its runs still failed because of the flow bugs #227 fixed.
- **What:** those five commits replayed onto main (switch the manifest's own entry to false and check it; one AVD folder; time out and print the emulator log; adb on the PATH; failing flows print their log; a smoke step prints the screen and app log first). `back.yaml` opens the newest past Mini from the Archive's All view: the filter pills it tapped were replaced by the type picker. New `only` input, as on the iOS workflow.
- **Results:** run 46183860869 was the first Android pass: borders-round, resume, every puzzle in normal, dark, text ×2, small and reduced motion all ✅; back ❌ only at the gone Mini pill, after every Back step had passed. Back re-run with `only: back`: first a fresh emulator's "Pixel Launcher isn't responding" dialog covered the app (the app had started fine), so the workflow now sets `hide_error_dialogs` and each check closes system dialogs; then ✅ (run 46189885014). All nine Android checks green.
- **Still for #202:** reviewing the screenshots for overlap, clipping and 44 pt targets; resume in every player (resume.yaml covers Borders); the clocks' accessibility labels; predictive back on and off.
- **Live database (#225, my mistake):** `ios-simulator.yml` (#227) copied `emulator.yml`'s live `EXPO_PUBLIC_SUPABASE_*` and `SYNC`, so test builds sent opens, plays and error reports to the live `log_events` / `log_app_error`. Both workflows now build without them (sender, error log, Lab votes and sync all off), and `scripts/tests/ci-no-live-db.test.ts` keeps it so (it fails on the old files). Re-verified on Android without them: screens-normal and back ✅ (run 46192182431). Stray rows, if Alec wants them gone (ask before deleting): iOS, 28 Nov 11:30–12:05, 14:58–15:19, 15:22–16:03, 16:07–16:49, 16:52–17:20, 17:22–17:47 UTC (there's no real iOS app, so every iOS row is a test); Android, 28 Nov 20:15–20:47, 21:04–21:06, 21:21–21:23, and 27 Nov 18:28–18:37, 19:18–19:26 (mixed with real players; the emulator is a Pixel 6 on Android 14).
- **Native:** none. CI tooling and flows only.

## 29 Nov 2026 — Android Back on the tabs checked; predictive back tried and kept off (queue #189)

- **Why:** #189 (external review, 27 Nov): Back on Leagues, Archive or Account was said to close the app; finish the `router.dismiss()` follow-up; try predictive back.
- **Found:** on main the tab Back already behaves. The emulator's `back` flow (Pixel 6, Android 14) presses Back on Leagues, Archive and Account and lands on Today each time, a puzzle returns to where it was opened, and Back on Today leaves the app: ✅ on main 68b5619 (run 46222097275), as on 28 Nov (46192182431). No code change for that part.
- **Predictive back:** tried on a throwaway branch (`predictiveBackGestureEnabled: true`, nothing else): the same flow ❌ at its first step, Back on Leagues no longer reached Today (run 46222095445). So it stays **off**. It is also a native change: the flip changes the Android fingerprint (`runtime.test.ts` red, `a9d0e70e…` vs the store's `5008b778…`), so it could only ship with a new store build. The trial is on branch `trial/189-predictive-back` (not for merge; this run could not delete it).
- **`router.dismiss()` follow-up:** not done. The players' Back is one helper now (`usePlayerExit`), and the real-router tests already prove it returns to Archive or Today with `router.back()`; switching means changing the router mock in 38 player test files, which this run left for Alec rather than edit tests wholesale.
- **Tests proved:** the two emulator runs above; `npm run check` green. Docs only.
- **Needs Alec:** the issue's phone check on Android 14+ (Back from a player returns to Today with progress saved, no surprise exits); whether the `dismiss()` switch is still wanted given the cost above, or #189 can close.
- **Native:** none.

## 29 Nov 2026 — Audit follow-ups (#234), #202 status, design mocks

- **Not logged before (#234):** Update production ran at 02:19 UTC on 29 Nov (run 46215265470, commit 68b5619: the emulator checks fix, #231, with the 26 Nov "unplayed Cryptics in All" change already on main). JS only, over the air to 0.5.0 phones.
- **Approvals (#234):** the `careful` PRs #180 (bridge seeds once), #184 (Board split) and #209 (Borders redraws in place) had no approval on record. Alec accepted all three after the fact on 29 Nov, noted on each PR.
- **Stale branches (#234, Alec's go-ahead):** `queue/202-emulator-fix`, `trial/189-predictive-back` and `ios-sim-shots` deleted by the Delete branches workflow (dry run first: exactly those three). `queue/217-ios-simulator` deleted too: its App Store flow was a stale draft (it waited for `play-screen`) of what main already runs as `.maestro/review/store-shots.yaml`, and its launch gate was superseded by #227.
- **#202:** the clocks' accessibility labels pass (every player uses `PuzzleBar`: role timer, whole-minute `clockLabel`, no live region; `a11y.test.tsx`). Not done: the screenshot review (the run artifacts can't be downloaded from the cloud workspace), resume in every player (players resume differently; one flow per type, each try a 40-minute run), predictive back (off, see #189).
- **Mocks for Alec's pick:** first-run welcome (#198), light-mode depth (#194), buttons and press feel (#195), one control strip (#196), on one canvas, https://claude.ai/artifact/5DCJ9cePTWBfBXebQUYRNq, linked on each issue. Nothing built.
- **#176:** Alec had no preference, so it's the recommended fix: page the backfill (cap kept as a guard), tested on a branch database first. Moved to `ready`.
- **Native:** none. Docs only.

## 29 Nov 2026 — Bug check fixes (#248–#252)

- **Why:** Muse's bug check on 8cb8d0b. Each finding was checked against the code before logging. Not logged: "no validate gate" (wrong: `NativePlay.tsx` validates every type), the settings-only save retry (by design: the `report` flag), Reckon `#NaN` (validate rejects such ids), and the cosmetic edge cases (no files given).
- **#249, merged ([#255](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/255)):** the five Lab finishes save the result before the streak, as the dailies do.
- **#251, merged ([#258](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/258)):** Tangle pauses and saves on `inactive` as well as `background` (iOS calls, app switcher). Android never reports `inactive`.
- **#252 ([#259](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/259), safe):** four small fixes: `trackerIds` keeps the current id, Delete my data has a double-tap guard, an ok-but-empty claim is a failure, and the sign-in throws are caught.
- **#248 ([#256](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/256), careful, open for review):** Borders keeps a stored result (no overwrite, no second streak bump), Reckon's best comes from the kept result, and Tangle `endRound` keeps a stored result. The website's engines have the same latent pattern; a site PR to match is Alec's call.
- **#250 ([#257](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/257), careful, open for review):** `importMove` skips streak days that aren't dates, and a key that won't merge no longer stops the rest. This differs from `dn-track.js` for malformed data only.
- **Tests proved:** every new test fails on the old code and passes now; `npm run check` green on each branch (2,030–2,034 tests); CI's check and replays green on every PR.
- **Needs Alec:** review and merge #256 and #257; whether to match #248 on the website; an iPhone check of #258 before the iOS launch (#218).
- **Native:** none. JS only; ships over the air.

## 1 Dec 2026 — Light mode depth: deeper canvas, white start card with shadow (queue #194)

- **Why:** Alec's pick on #194 (29 Nov): the proposal mock, app first. Light canvas #FCFCFB → #F4F3EF, hair #E6E6E2 → #DCDBD5, faint #6E737B → #63686F, cards and sheets white, a soft two-layer shadow on Today's rows and the start and finish cards. Dark unchanged; JS only; the website follows separately.
- **What ([#262](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/262)):** the three light tokens in `tokens.ts`; the puzzle paper in `puzzle.ts` (the same canvas). The puzzle `sheet` (start card, Cryptic card, Borders recap tiles) goes from the warm #F1F0EC to white: on the new paper #F1F0EC is a luminance step of 0.025, below the 0.04 the 26 Oct rule asked for, and white is 1.11:1 off it. New `theme/shadow.ts`: the pick's shadow as React Native `boxShadow` values (New Architecture; Android 9 and later draw it), light only, on the start card of all nine puzzles.
- **Contrast (light, new canvas):** ink 16.2, muted 5.4, faint 5.1 (the old one 4.3), accent 4.8, bad 5.9, startedInk 5.8, brand 4.8, labInk 5.3; all 4.5:1 or better on the canvas and on white. Puzzle tokens on the new paper pass too except the players' red `bad` #E4483B: 3.6:1 (3.9:1 before), used as 13–17 pt text in Link's verdict line and the puzzle bar's urgent clock. Not changed here.
- **Alec's calls (1 Dec, on the three open points):** keep Today's rows as hairline rows, not cards (the mock drew the current app as cards too; cards would also change the Archive and the Lab panel), so the shadow is on the start card only; the `puzzlePaper.test.ts` change (darker card → white card a visible step lighter) is approved; the finish sheet has no card, so it stays as it is. Merged.
- **Left:** the splash background in `app.json` stays #FCFCFB (native; it changes the fingerprint) until the next store build. The players' red as text (3.6:1) is a separate follow-up. The website follows only after Alec has seen this on his phone.
- **Tests proved:** `tokens.test.ts` (the new values; every house text token 4.5:1 on canvas and white; the old faint fails on the new canvas; white-on-canvas step ≥ 1.1, was < 1.05; firmer hairline; dark unchanged), `puzzlePaper.test.ts` (paper = canvas, white sheet ≥ 1.1:1 off it, the old sheet would vanish, nine puzzle text tokens 4.5:1), new `shadow.test.tsx` (the two layers; light and unknown get them, dark none; a light start card is white with the shadow on #F4F3EF, a dark one unchanged). Seven of them fail on main. `npm run check` green: 2,064 tests, 98.5% lines.
- **Native:** none (runtime fingerprint test green). JS only; ships by Update production (Alec's call).

## 2 Dec 2026 — Resume in every player, on the emulator (queue #202)

- **Why:** the last open part of #202's device pass: leave mid-puzzle in every player (to the background, and closed and relaunched) and it resumes exactly, clock correct. `resume.yaml` only took Borders screenshots and asserted nothing.
- **What ([#264](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/264)):** `.maestro/review/resume/<type>.yaml` for all 13 players (nine dailies, four Lab trials). From a fresh install each makes a move that works whatever the day's puzzle is, then:
  - goes to the home screen for 30 s and comes back without a restart (`away.yaml`): the move is there, and the clock carried on from where it stopped without counting the time away (0:1x–0:3x; counting it would read 0:4x or more);
  - leaves and is closed by Android while away (`killed.yaml`: home, `killApp`, cold launch): Today's row says Continue with the kept time, and the puzzle reopens on its board or its part-played card with the move and the kept time.
  - Borders and Reckon show a score, not a clock, so they check the question they were on. Tangle checks its countdown and "Round paused". Redact is retired, so it opens by the app's link to its last puzzle (`dailynoodle://play/redact/2026-11-20-word-redact-0034`).
  - `scripts/emulator-checks.sh` runs them as `resume-<type>` (pick with `only`) in place of the Android `resume` screenshots; iOS keeps `resume.yaml`. A failing check now prints its failing step (not Maestro's logger stack trace) and what was on screen. `emulator.yml` says to run after about 5 am UK.
- **Results:**
  - Run 46807852936 (04:25 UTC) couldn't test anything. Today's puzzles weren't out yet (dailynoodle#241), so Today said "Nearly ready".
  - After the 07:03 Build feed, run 46831496131: Mini, Doku, Sweep, Path, Tangle, Borders, Tally, Cryptic, Tilt and Tumbler ✅.
  - Reckon and Redact first failed on flow faults: Reckon's "2 of 10" is a nested text with no element of its own on Android, and Redact sat past a 30 s scroll of the Lab list. Fixed, then ✅ (46837678406).
  - Link ❌ on its clock, below. With its clock checks set to warn for one probe run (46849023197, reverted), the rest of the flow ✅: the guess kept after both ways of leaving, Today's "Continue · 1:12", the part-played card and Resume.
  - So every player resumes as it was after both ways of leaving. Every clock carries on correctly, except Link's on-screen clock.
  - One run of all 13 on the final flows (46852433321, e8e7876): 12 ✅; `resume-link` ❌ at its clock check, as #265 predicts.
- **Found, #265:** Link's clock on the board stays at 0:00 in the release build, though the game's own clock runs: the kept time was 1:12, and time away wasn't counted.
  - Cause: React Compiler (`experiments.reactCompiler`) caches `dnTime(game.clock())` in `useLinkGame`, read from one mutable `LinkGame` object. It's Tangle's #33 fault again, and Tangle opted out with `'use no memo'`. Jest doesn't run the compiler, so `LinkScreen.test.tsx` passes.
  - Phones show a frozen clock; recorded times, shares and the "Paused at" card are right.
  - `resume-link` keeps its clock checks required, so it stays ❌ until #265 is fixed (likely one line plus a `noMemo` test like Tangle's).
- **Tests proved:** the emulator runs above. New `scripts/tests/resume-flows.test.ts` (every type in `PUZZLE_TYPES` and `LAB_TYPES` has a flow and is in the script's list; each flow starts fresh, goes away then is closed, checks after each, checks the clock except Borders and Reckon, and runs only flows that exist); it fails when a type is dropped from the script or a clock check is removed. `npm run check` green.
- **Still for #202:** predictive back stays off (#189). With this, every item on #202's list has a result; the one failure is #265.
- **Needs Alec:** nothing for this PR. #265 is `ready` (careful: a player change) for a later queue run or for you.
- **Native:** none. CI flows, script and a test only.

## 2 Dec 2026 — Link's board clock frozen at 0:00 (#265), PR #266

- Alec saw it on his phone (Link 116, clock 0:00 mid-round). Cause as diagnosed on #265: React
  Compiler memoised `dnTime(game.clock())` on the mutable `LinkGame`. Fix: `'use no memo';` in
  `useLinkGame.ts` and `LinkScreen.tsx`, guard test `link/tests/noMemo.test.ts`.
- Proved: compiling both files with babel-plugin-react-compiler shows them memoised before and
  not after; `npm run check` green; Emulator checks `only: resume-link` (run 46944420722): the
  board's clock now reaches 0:1x after Play in a release build (the step that failed for #265).
- Left: that run failed twice at later steps that need the clock below 0:40 after two guesses
  (first run: Today's row read "Continue · 0:40"). On the CI emulator the round takes longer
  than the check allows. The check wasn't changed (no editing checks to get green): its window
  needs a decision.

## 2 Dec 2026 (later) — #266 merged; Link's resume check window (Alec's call)

- #266 merged after `check` was green: the Link clock fix goes out over the air.
- Alec agreed to widen `resume-link`'s clock checks from 0:10–0:39 to 0:10–0:59 (the CI
  emulator plays slower than a person). Only Link's flow changed; the other players passed as
  they were. Proved by Emulator checks `only: resume-link` on this branch (see the PR).

## 4 Dec 2026 — Site drift green again: dn-board.js re-vendored (queue #263)

- **Why:** the nightly Site drift run had been red since 29 Nov with `stale: dn-board.js`
  (runs 46268371513, 46455020120, 46764444417, 47032167798). The site's change was section 4
  of `dn-board.js`, the website's league offer card (site PR #194, 28 Nov).
- **What:** `node scripts/vendor-site.js --site ../dailynoodle` at site main `9e9d431`:
  `dn-board.js` gains section 4 (CSS, `offerDue`/`playDays`/`offer`, its `dn:puzzle_end`
  listener); the other vendored files change only in their commit line. No app code changed:
  the app's own offer (`leagues/hooks/leagueOffer.ts`, 28 Nov, PR #223) already has the same
  rules, and the test below proves it by running both.
- **New test:** `leagues/tests/leagueOfferSite.test.ts` runs the site's section 4 in the
  leagues sandbox (`boardSite.ts` takes an optional page: clock, tracker, finish-sheet DOM)
  against the app's rules on the same storage: 400 seeded players, 1–4 finishes each over the
  following weeks (gaps of 0, 1, 29, 30 days less 1 ms, 30 and 31 days), with Start, Join, Not
  now or no tap. Same asks, same `noodle-leagueoffer-v1` byte for byte, same event props, same
  words, same small line back.
- **Tests proved:** passes on the re-vendored copy; fails on the old copy (the site never
  asked), on the site asking from 4 days instead of 3, and on the app waiting 29 days or using
  the long wording from 8 days. `--check` exits 0 and the Reckon units fixture is current (549
  facts). `npm run check` green: 2,149 tests, 98.46% lines.
- **Found, not changed:** three hand-corrupted values of the offer key, which neither side
  ever writes, read differently: `{"a":["x"]}` (the site counts the junk ask, the app drops
  it), a tap time that isn't a number (`"t":"x"`: the site treats it as tapped, the app as not), a top-level array (the site
  can't save its ask into it). The key is a dismissed prompt, so the worst case is one ask
  more or less. Kept out of the test's inputs.
- **Native:** none. Vendored copies and tests only; nothing ships to phones.

## 30 Nov 2026 — Long histories in the Board's copy, checked (queue #176)

- **Why:** #176 (filed 21 Nov from the parked list): `board_backfill` ignores a call with more than 1,500 rows, and the app recorded such rows as sent. Alec's pick (29 Nov): page the backfill, keep the cap as a guard, test on a branch database first.
- **Found:** already done on 5 Nov ("Long histories", website #73). `backfillCalls` sends pages of 1,000 (`BACKFILL_BATCH`), as `dn-board.js` does, and `runBackfill` saves the fill only after every page has gone through. The parked-list line came from that day's earlier entry, written before the fix. No app code change.
- **Added:** `leagues/tests/longHistory.test.tsx`. The Board's full copy (`useBackfill`) of 1,710 saves (nine dailies × 190 days), against a stand-in server that ignores a call over 1,500 rows as the SQL does: two calls (1,000 and 710), every result lands once and in order, the fill counts 1,710, and nothing more is due. A tracker id goes with the first page only. A failed second page leaves the fill at 0 and the whole history due again. With paging switched off (one call), 3 of the 5 tests fail.
- **Database check:** no Supabase branch, because nothing in the database changes and a branch costs money. Instead, the app's own `backfillCalls` pages ran against the site's disposable PGlite database with the checked-in board migrations (`tools/tests/board-db.js`, no network): one 1,710-row call stored 0; the app's 2 calls stored 1,545, which is every row the board accepts (Tally's 165 rows from before 5 Nov count as Lab rounds and are refused by design); a repeat stored 0 more; 1,500 rows were taken and 1,501 ignored, so the guard stays. Scratch script only, not committed. The live function was not read or touched.
- **Tests proved:** the above; `npm run check` green.
- **Needs Alec:** review the PR; merging it closes #176. Optional: the same check as a permanent site backend test (a site PR).
- **Native:** none. Tests and docs only.

## 3 Dec 2026 — Link's long words: a 12 pt floor that scales, and breaks instead of shrinking (queue #254)

- **Why:** the #202 screenshot review (run 46183860869, Link 112): on a 320 pt screen
  PINCUSHION, HURRICANE and BEETROOT shrank to about 7 pt (`adjustsFontSizeToFit`), and at
  text ×2 the words came out no bigger than at ×1 (the floor was 12 pt drawn, not scaled).
- **What ([#270](https://github.com/alecldarlow-cell/Daily-noodle-app/pull/270)):** new
  `link/tileFit.ts`. Words are measured with Archivo Bold's own advance widths (a table from
  `assets/fonts/Archivo-Bold.ttf`), not the 0.72 em estimate. The board's one size is 12–18 pt
  times the text size (capped ×1.3), in whole pixels. A word too wide at the floor drops its
  letter spacing, then may use the website's 5 pt edge, then breaks onto two lines (three at
  most): at a space or after a hyphen first, else evenly (link.css `.wrap-words`). `LinkBoard`
  draws that size itself (`allowFontScaling={false}`); `adjustsFontSizeToFit` is only a guard.
  A chosen or wrong tile's ring no longer narrows its word's room.
- **What it looks like (Link 112):** 320 pt ×1 at 12 pt: BEET|ROOT, FLOU|NCE, PINCU|SHION,
  HURR|ICANE. 411 pt ×1 at 12.2 pt: nothing breaks. 411 pt ×2 at 15.6 pt: BEET|ROOT,
  PINCU|SHION, HURR|ICANE. Stock-wide (4,254 words), a board at its floor breaks 25% of words at
  320 pt, 2% at 411 pt; at ×2, 17% at 411 pt and 53% at 320 pt (29 on three lines).
- **Tests proved:** new `longWords.test.tsx` (21): the advance table matches the font file
  (parsed in the test); the stock's widest words at 320 pt ×1, the Pixel 6 at ×2 and 320 pt ×2
  stay at or above the scaled floor, on ≤ 2 (≤ 3) lines, every line inside its padding; text
  size never makes a board smaller; the break ladder; whole pixels; Link 112 rendered at 320 pt
  and at font scale 2. Three board tests fail on the old `LinkBoard`. `npm run check` green:
  2,167 tests, 98.5% lines.
- **Changed test (for Alec):** `polish.test.tsx` asserted a long-word board at ×1.3 is drawn
  the same as at ×1; #254 asks for bigger, so it now expects 12 × 1.3. Nothing else changed.
- **Needs Alec:** review #270 (careful): the changed assertion, the 5 pt edge before a break
  (without it every six-letter word broke at 320 pt), and a look on the emulator or a phone
  (the cloud workspace can't open screenshot artifacts).
- **Native:** none. JS only; ships over the air.

## 2 Dec 2026 — Small screens: Play back on every start card (queue #253)

- **Why:** found in #202's screenshot review (`screens-small`, 320 × 568 dp). Play fell off the bottom of every start card: about 553 pt sat above Play's bottom edge, against about 500 pt of screen. Borders' was out of sight entirely, the others showed only its top edge.
- **What:**
  - **Compact card:** `StartLayout` draws compact when the window is under 640 pt tall (`useStartFit`, `SHORT_SCREEN`). An iPhone SE's 667 and every taller phone keep the full card. As `useBoardFit` does for boards, it also measures: if the full card's bottom runs past its scroll view (a long line, a large font), it goes compact for that height, and stays compact while the height holds. Compact means a name at 52 (was 72), a picture at 72 (was 132), and tighter spacing in the bar, date, card and numbers. The name, the day's line, the numbers, How to play and Play's 52 pt pill are unchanged.
  - **Pictures:** all five cards that use the layout (`StartCard`, Borders, Reckon and Tangle's home cards, `LabStartCard`) now pass their picture as a function of size, so the layout sets it.
- **Emulator check:** `start-fit-small` (new, in `scripts/emulator-checks.sh`). On the small screen it opens each daily's start card fresh (`.maestro/review/start-card.yaml`), dumps the screen and checks with `scripts/start-fit.js` that Play's whole 52 pt pill is inside the card's scroll view. A dump clips bounds, so a cut-off pill reads short. The screenshots can't be viewed from the cloud workspace, so this puts the answer in the log.
- **Flow fix:** `player.yaml` and `resume/open-today.yaml` now give a puzzle up to 4 s to open before deciding a tap on Today was lost. The first `screens-small` run (46988810161) failed when the check looked while Sweep's card was still arriving, then scrolled a Today that was gone.
- **Results:**
  - On a throwaway branch (main plus the check only, run 46988814405), `start-fit-small` ❌ on all nine: Borders' Play absent (−4 px), the others 29–81 px of 117. This matches the issue.
  - On this branch (runs 46988810161, 46993395175), `start-fit-small` ✅ on all nine: the full 117 px with 220–420 px to spare. `screens-small`, `screens-normal`, `resume-mini` and `resume-borders` ✅.
  - `screens-text2` ❌ on Today: the scroll couldn't bring the Sweep row fully into view at double text size, before any start card. It fails on main too (run 46998557383, at Link), so it isn't this change: #269.
- **Tests proved:** new `startFit.test.tsx`:
  - a 320 × 568 phone gets the compact card from the first frame, with Play, the name, the line and the numbers still there; so does a Lab card;
  - an iPhone SE and a tall phone keep the full card (72 name, 132 picture);
  - a full card measured past its scroll view goes compact and stays compact once the compact card fits; a new height tries the full card again.
  - Removing the stays-compact rule turns it red.
  - New `start-fit.test.ts`: fits; cut off (clipped short); absent; below the scroll view; a home card's scroll view; a denser screen.
  - `npm run check` green: 2,159 tests, 98.5% lines.
- **Left:** the throwaway branch `probe/253-start-fit-main` (this session can't delete branches; the Delete branches workflow can).
- **Native:** none. JS only; ships by Update production. `careful`, so it's left for Alec's review.

## 4 Dec 2026 — Gold star row on the start card

- **Alec, 4 Dec:** players couldn't tell how to earn a gold star, or how to get one on every puzzle. He picked option C from the mocks (https://claude.ai/artifact/MoGVKK6cH5kBcQaoGHFDYU), a row under the start card's numbers, then said "It doesn't need a count. Can just be the rule."
- **What:** `StartLayout` takes `gold` and draws the gold coin with "**Gold star** · <target>" under the numbers, between hairlines, read aloud as "Gold star: under 0:20". `@noodle/core` `goldTarget(type)` holds the nine targets, word for word as the site's `dnCore.goldTarget`. `StartCard` (the six grid and tile types), `TangleHome`, `BordersHome` and `ReckonHome` pass it. The Lab start card passes nothing, so it has no row. Vendored site code refreshed from the site PR.
- **Site:** dailynoodle#250 does the same on the website's start cards, and #247 (merged) added the targets to How to play, which the app opens.
- **Tests proved:** `gold.test.ts` checks that `goldTarget` matches the vendored `dn-core.js` for the nine types, the Lab and unknown keys, and names the same time as the finish sheet's reason. `startCard.test.tsx` checks the Mini card shows the row with its spoken label, and a start page without `gold` has none. `npm run check` is green: 2,196 tests.
- **Native:** none. JS only; ships by Update production.

## 4 Dec 2026 — Reckon finish: what the round means in plain words (queue #290)

- **Alec, 4 Dec:** approved the median line (`/tmp/proposals/spec-290.md`): a second sentence on Reckon's finish note, "Half your guesses were within X: <band>."
- **What:** `model.ts` `halfText(guesses, answers)`, word for word as the site's `engines/reckon.js` `halfText`: the fifth-best guess's gap k = max(g/a, a/g), rounded up as `offText` rounds; under 2 times a percentage, from 2 times "N times either way". Bands at rules 2's zone edges on every day: ≤ 20% sharp reckoning, ≤ 60% good reckoning, ≤ 2.2 times in the ballpark, beyond that a tough round. Five or more spot on: "Half your guesses were spot on: sharp reckoning." `noteFor` adds it after the existing sentence, except after ten bullseyes. `finishing.ts` `sheetInfo` already calls `noteFor`, so a reopened round shows the same line from its saved guesses.
- **Site:** dailynoodle#254 (must merge first; the replay compares the note with the site's main).
- **Tests proved:** new `reckon/tests/half.test.ts` (the proposal's five worked rounds on Reckon 46, band edges, gaps under the answer, spot on, ten bullseyes, a broken save, a rules 1 day, a reopened sheet). `model.test.ts`'s note expectations now carry the second sentence (a deliberate behaviour change, nothing else changed). Reckon jest 69/69; tsc, eslint, prettier clean. `replay reckon --site <site branch> --sample 6`: 24/24 runs identical.
- **Needs Alec:** merge dailynoodle#254, then this PR leaves draft.

## 4 Dec 2026 — Link says "One mistake left" in words (#289)

- **What:** with three mistakes spent and the round still on, Link's message line reads "One mistake left. Choose carefully." (`LAST_CHANCE`, `quietMsg` in `model.ts`) wherever it would otherwise go blank: after the third mistake's verdict has had its 3 s hold and a tile is tapped, after Deselect, after a right four lands (not the last), and when a kept round resumes. The verdict ("One away" / "Not a group"), "Four at a time", "Already tried that one" and the paused line keep the line for their moment, so the wrong guess is named first. The pips' spoken label is singular at one left ("1 mistake left").
- **Site first:** the replay compares the message line, so dailynoodle#251 makes the same change in `engines/link.js` (`setMsg`, new puzzle check `link:one-left`). It must merge before this app PR's `replay link` can go green (CI clones the site's `main`).
- **Tests proved:** model tests (two left stays blank; verdict first, then the warning after the hold or the next tap; Deselect, a cleared note and a right four come back to it; resume swaps the paused line for it; the last group wins without it; the fourth mistake still gives the out note) and a screen test (shown and announced to VoiceOver). `jest src/features/puzzles/link` 130 passed; tsc, eslint, prettier clean. Replay `--sample 20` against the site branch: 120/120 identical (3,780 moves). The same against the site's old engine differs at the line (Link 78 loss, move 24), so the replay does check it.
- **Needs Alec / left:** merge dailynoodle#251 first, then re-run this PR's checks. Neither PR merged here.

## 4 Dec 2026 — Finish share: the date, and an invite line (#285)

- **Alec, 4 Dec (approved spec):** line 1 names the puzzle's own date after its number, in Sweep's style (`✏️ Mini #146, 4 Dec — 1:27 · 🔥5`; Sweep is unchanged). A lost Link keeps its time. The shared message gets a second line, only in the message and never on the sheet: "Can you beat me?" after solving today's puzzle with no help (all nine types), "Have a go:" after losing today's round, and nothing on an archive puzzle or after help. The short link stays last; 🏆 stays on line 1.
- **What:** `@noodle/core` `share.ts` has `dnDay()`, a `date` on every dated share function, a lost Link's time, `shareInvite()` and `shareMessage(type, line, invite)`. The Mini, Doku, Path, Tally and Link `commitFinish`/`reopenInfo` take the page's date (the hooks pass `file.date`, the simulators their `date`). Borders and Reckon use `P.date`, and Tangle's `shareLine` uses `P.date`. `FinishSheet` sends `shareMessage(type, line, shareInvite({ today, solved, help: save h }))`. Tally's simulator takes the date, and `scripts/replay/tally.js` passes it. `vendor-site.js` now also lifts link.js `dnDay`. The vendored site code comes from the site PR's branch.
- **Site:** dailynoodle#255 (the engines and `finish.js` `invite()`). It must merge first, because the replay reads the site's main.
- **Tests proved:** `share.test.ts` covers the nine lines with dates, a lost Link with its time, `shareInvite` for a win, a loss, an archive puzzle and help, and the message with an invite. `differential.test.ts` checks `shareLink` and `dnDay` against the engines' `dnLink`/`dnDay` on 2,000 seeded cases. `finishSheet.test.tsx` covers a win today (the sheet shows no invite), a loss today, an archive puzzle, a save with `h`, and Tangle, Borders and Reckon. `boardSlot.test.tsx` checks 🏆 stays on line 1 above the challenge. The puzzle tests are updated to the dated lines. A local replay against the site branch was identical for all nine types (2–3 puzzles each, including Link's loss variant).
- **Left:** only Mini's save marks help. A Doku finished with Reveal all still says "Can you beat me?", because Doku saves no help flag.

## 4 Dec 2026 — League board: "Updated" line and Invite button (#287)

- **Why:** pull to refresh went (it fired on the pager swipe), so nothing said the board was fresh; inviting was two taps away in the league menu.
- **What:** a small faint "Updated just now" / "Updated 2 min ago" / "Updated 1 hr ago" line under the pager (fixed, not scrolling), from the board query's `dataUpdatedAt`, re-read each minute; none until the board loads. An "Invite" tonal house `Button` (read aloud "Invite people") sits beside "Share leaderboard" on the All and puzzle boards, and alone on an empty board. Not on Records. The invite message now lives once, `invite()` in `boardShared.ts`, used by the board button, the league menu and the new league's card.
- **Tests proved:** new `boardFresh.test.tsx`: the text at each step; the line under the pager and outside the scroll; it counts 1, 2 min with fake timers and goes back to just now on a refetch; no line before load; Invite is 48 tall like Share and shares exactly the menu's message; Invite alone on an empty board; on a puzzle's board too. `controls.test.tsx`'s "Share is the only action, no Invite" test now expects Share and Invite (the decision #287 reverses). Focused jest on leagues and shared/ui: 305 pass.
- **Native:** none. JS only; ships by Update production.

## 4 Dec 2026 — First-run welcome (queue #198)

- **Alec, 29 Nov:** build it as mocked (https://claude.ai/artifact/5DCJ9cePTWBfBXebQUYRNq#artboard-Main).
- **What:** new feature `features/welcome`. `WelcomeGate` in the root layout shows `WelcomeScreen` in place of
  the app's screens, so before Today, when the phone has never seen it and holds nothing played (no
  `digi-<type>-v1` / `digi-<type>-streak` key, the Lab's included, and no `noodle-app-rounds-*` /
  `noodle-app-progress-*` round). Copy word for word from the mock. _Start playing_ is the 52 pt marigold
  (`t.play` / `t.onPlay`, through `Press`); _Skip_ top right; Android Back skips too. The note stays: the
  Account › How to play row exists (`account-how-to-play`).
- **New storage key:** `noodle-app-welcome` (`{"v":1,"seen":true}`), written as soon as the welcome shows.
  `noodle-app-*`, so sync and the personal link leave it out. No key renamed or read differently.
- **Motion:** arrives with `Entrance` over `MOTION.enter` (220 ms; `Entrance` takes an optional `duration`,
  default unchanged); nothing moves under reduced motion.
- **Fit:** under 700 pt tall the page tightens (mark 52, heading 36); the page scrolls under large text and
  Start playing stays pinned below it; no text is limited to a number of lines.
- **Tests proved:** `welcome/tests/welcome.test.tsx` (18): a first launch shows it with the mock's copy and writes
  the key; Start playing, Skip and Android Back each land on Today and a relaunch from the same disk goes straight
  to Today; a phone with a result, a streak, a Lab result or a round in progress never sees it; identity ids and
  settings alone don't count; light and dark colours; 320 × 568 at text ×2; the entrance timing and reduced motion;
  TalkBack order and hidden icons. Focused jest, `tsc`, eslint and prettier green; full `check` left to CI.
- **Release note (Play, proposed):** "New players get a short welcome before Today: nine puzzles a day, streaks,
  and leagues if you want them. Shown once."
- **Wording (Alec, 4 Dec 2026):** plainer copy in place of the mock's: "Nine short puzzles, new every morning. Free, no
  adverts, no account." / Nine a day / Keep a streak / Leagues, if you want them.
- **Needs Alec:** the wording on screen and screenshots before merging; the Android feedback tracker wasn't found
  in this repo or its issues, so the release-note line above is here for him to copy across. Stacked on #273.
- **Native:** none. JS only; ships over the air.

## 4 Dec 2026 — Start cards: one teaching line each (queue #288, draft for Alec)

- **Why:** from the external polish review of 4 Dec: what a new player most needs was only in How to play. The five lines are the issue's wording, for Alec to approve.
- **What:** `copy.ts` `TEACH` holds the lines word for word as the site's (dailynoodle#253: `engines/house.js` `TEACH`, `borders.js` `#playTeach`): Doku "Sudoku with letters, not numbers.", Path "Tap the 1 or the 36 to grow from either end.", Link "Three right gets a ‘one away’. Guessing the same four twice costs nothing.", Tally "Each cage must make its number: 12× means multiply to 12.", Borders "Stuck? Show on map for half points.". `StartLayout` takes `teach` and draws it under the status line in the same style (`<testID>-teach`); `StartCard` and `BordersHome` pass it. Mini, Sweep, Tangle, Reckon and the Lab have none. A part-played round keeps its progress line with the teaching line under it, as on the site. The house line, `ruleFor` and How to play are unchanged.
- **Small screens:** on the site (no compact card) Play drops below the fold at 320×568 on Doku, Path, Tally and Link. In the app the compact card (useStartFit) keeps it on screen: emulator run 47351831884 (`only=start-fit-small`, this branch) ✅ on all nine, Play's whole 117 px pill inside the 1226 px scroll view; its bottom at 1142 px on Link (the tightest, 84 px to spare), 1124 Borders, 1090 Tally, 1038 Doku and Path, 972 Mini. Text not shrunk.
- **Tests proved:** new `teach.test.tsx`: the five lines word for word and none for the rest; Doku, Path and Tally show the line under the house line and before Play; Mini and Sweep show none; Link shows it after the trap count and under a part-played progress line. `BordersScreen.test.tsx` checks Borders' line. Removing `teach` from `StartCard` turns five red. Focused jest for start-card, Doku, Path, Link, Tally and Borders: 39 suites, 363 tests green; tsc, eslint, prettier clean.
- **Needs Alec:** approve the wording, and the small-phone point (site Play below the fold on four cards at 320×568). Both PRs are drafts; not merged.
- **Native:** none. JS only.

## 4 Dec 2026 — Light-mode Play screenshots (#201, not a WP)

- **What:** `.maestro/review/play-shots.yaml` takes the Play screenshots on the emulator from a fresh install: the first-run welcome, Today, a Mini two across words in (today's answers read from the site by `.maestro/scripts/mini-today.js`), that Mini's finish sheet, Leagues and the Archive. `scripts/emulator-checks.sh` runs it as `play-light` and `play-dark` (Android demo-mode status bar). `store/frame-play-shots.py` (Pillow, run by hand, not part of the app) frames them like the 8 Nov set: brand green, Archivo ExtraBold caption, status and gesture bars cropped.
- **Run:** Emulator checks run 47386342645 (`only: play-light,play-dark`, `shots: true`), both green. Every image looked at.
- **Files:** `store/screenshots/play-light-{1-welcome,2-today,3-mini,4-finish,5-leagues,6-archive}.png` (to upload, in that order) and the same six as `play-dark-*` (a retake of the dark set with the current Sweep tile; not for upload unless Alec prefers dark). The 8 Nov `play-1…5` files are left as they are.
- **Listing doc:** `docs/play-listing.md` has the live title ("Daily Noodle – Puzzle Games"), short and full descriptions and What's new, read from the public Play page on 4 Dec (the reader may have expanded "It's"/"you'd"; check against Play Console), and the new screenshot order.
- **Tests:** `scripts/tests/play-shots.test.ts` (the script runs light then dark; the flow's six shots in order, the Mini shot before the finish sheet, every flow and script it runs exists; the answers script types exactly the first two across words and lists every square in reading order).
- **Needs Alec:** in Play Console › Store listing › Phone screenshots, remove the five 8 Nov images and upload `play-light-1` … `play-light-6` in order, then send for review.

## 4 Dec 2026 — Welcome without the number (#198 follow-up)

- **Why (Alec):** no puzzle count in the copy, in case the number changes.
- **What:** standfirst "Short puzzles, new every morning. Free, no adverts, no account."; first point "A new set every day" (was "Nine a day"). The nine-square glyph stays as an icon.
- **Tests:** welcome 18/18; the Play screenshot 1 is retaken from this branch (play-light, play-dark).

## 5 Dec 2026 — Release jobs install without scripts (security review, not a WP)

- **Why:** the jobs that publish over-the-air updates ran `npm ci`, so any dependency's install script ran in the same job that later holds `EXPO_TOKEN`. The site's workflows already install with `--ignore-scripts`.
- **What:** `release.yml` (both jobs) and `update-production.yml` now run `npm ci --ignore-scripts`. CI, the emulator and the replays are unchanged: they hold no publishing secret.
- **Proved:** from a fresh `npm ci --ignore-scripts`, `npx expo export --platform android` builds the production bundle (6.6 MB Hermes bytecode), and format, lint, typecheck and the full jest suite pass (242 suites, 2,297 tests).
- **Needs Alec:** nothing. If a future dependency needs its install script to bundle, the update job will fail at the export step rather than publish something wrong.
- **Native:** none.

## 5 Dec 2026 — Site link rules re-copied; links carry and accept only saves (security review, not a WP)

- **Why:** the site changed what a personal link (`#dnmove=`) may carry and bring (site PRs #259, live 5 Dec 2026): saves, streaks, Lab answers and the tracker id only, never a sign-in session or a setting. The app's copies in `packages/core/vendor` had drifted and `@noodle/core` still packed and merged by the old rule.
- **What:** vendor files re-copied from site `1247f73`. `handoff.ts`: `packMove` no longer packs `noodle-…` keys other than the Lab answers; new `linkData` (the site's filter) and `importLink` (import a link from outside, filtered). `importMove` is unchanged and still used by sign-in sync with the account's own documents, as on the site. No screen takes a link from a person today; one that does must call `importLink`.
- **Tests proved:** the differential tests now send links carrying a session, a setting, a board key and a bad tracker id, and the app merges them exactly as the site does (ignored); the packed link is still character for character the site's; a new case shows a session and device notes stay out of a packed link. The two comparisons were changed to follow the site's new contract, not loosened: they failed against the re-copied site until the app matched it. `packages/core` 136 tests, format, lint, typecheck and the vendor `--check` pass.
- **Needs Alec:** nothing.
- **Native:** none.

## 8 Dec 2026 — control strip row spacing (Tally 45 screenshot)

- **What:** Alec's phone showed Tally's keys, Notes/Erase/Undo and message flush together. Players set `gap: 10` on `ControlStrip`, but that only reached the strip's one child (the controls box). The gap now sits on the controls box (`STRIP_GAP` = 10), fixing Tally, Doku, Mini, Path and Sweep at once. Mini's board is about 10 shorter as a result.
- **PR:** #304. `npm run check` green locally (2,293 tests, 98.5% lines); CI `check` green.
- **Native:** none. JS only; ships over the air.
- **Needs Alec:** merge #304 (my merge was blocked in this session), then run Update production when he wants it out.

## 8 Dec 2026 — Link's finish note gives the time (Alec's screenshot of Link 122)

- **Why:** Link's gold star is "no mistakes, under 1:00", but the sheet never showed the time: its result is the guess squares, and the sheet uses only the day-streak stat. Alec picked "in the note line".
- **What:** `finishNote` takes the shown time; on a win it reads "All four groups, no mistakes, in 0:42." / "All four groups in 1:05, with one mistake. X caught you out." Fresh and reopened (`commitFinish`, `reopenInfo`). A loss is unchanged. Same on the site (dailynoodle #271, merged first, so the Link replay matches).
- **Tests:** new model test (win with and without mistakes, loss, no time); `play.test.ts` and `LinkScreen.test.tsx` note expectations changed deliberately to the new wording. `npm run check` green locally (2,294 tests, 98.5% lines).
- **Native:** none. JS only; ships over the air.

## 8 Dec 2026 — Tally: drawn signs and clearer cage walls (Alec's option B)

- **Why:** a player read a cage's ÷ as + (the typeface's dots are tiny at clue size), and in dark mode the cage walls (#4A5066) were barely brighter than the lines inside cages (#3A3F52). Alec chose option B from four mocks: bold walls, drawn signs.
- **What:** `TallyBoard.tsx` `OpSign` draws + − × ÷ as bars and dots in a 15pt box (÷ a full-width bar with two 3.8pt dots well clear of it; × the + turned); clue number 18 (was 15). Walls `EDGE` 4 (was 2.5) in Tally's new `wall` colour (#141726 light, #D5D9E6 dark); lines inside cages in the new `gridSoft` (#E2E5EC / #2E3346). `lineSoft` is unchanged (keypad borders). The finish recap is unchanged. Site: dailynoodle#272 (same look in `engines/tally.css`).
- **Tests:** new `tally/tests/TallyBoard.test.tsx` (sign shapes, colours in both modes, labels still say the sign); `pagePolish.test.tsx`'s wall length now reads `EDGE` (changed with the behaviour). `npm run check` green (2,298 tests).

## 9 Dec 2026 — Link's tile words bigger: semi-condensed Archivo, tighter tiles (Alec's call)

- **Why:** Alec's screenshot of Link 123 on his phone (411 pt): every tile at the 12 pt floor and
  MAYFL|OWER, GREYH|OUND broken mid-word. Measured over all 741 Link boards, 58% sat at the floor
  on his phone. He looked at per-tile sizes and chose to keep one size for the board.
- **What:** the tile words are Archivo SemiCondensed Bold (`FONT.tile`,
  `assets/fonts/ArchivoSemiCondensed-Bold.ttf`, the official static from Omnibus-Type/Archivo,
  OFL as `OFL-Archivo.txt`), no letter spacing (`TILE_SPACING` 0.3 → 0), padding 8 → 6 pt
  (`TILE_PAD`, link.js `fitFont`'s room). `tileFit.ts`'s advance table is the new face's. One size
  per board, 12–18 pt, the break ladder and the text-size rules are unchanged. Site:
  dailynoodle#276 (`font-stretch:87.5%`, no letter spacing).
- **What it looks like:** Link 123 at 411 pt: 12 → 13.2 pt, every word on one line. All boards at
  411 pt: typical 12 → 14.4 pt, 1% at the floor (was 58%); at 360 pt, 50% (was 91%); at 320 pt, 84%
  (was 100%).
- **Changed tests (for Alec):** they pinned the old face and padding. `longWords.test.tsx`: the
  advance check reads the new font file; "never smaller at ×2" keeps its 1.2× growth check for
  boards at their floor and checks never-smaller for the rest; the ×1.3 floor checks (unit and
  rendered Link 112) run on a 320 pt phone, where Link 112 is still at its floor; WORDSWORTH's
  three-line case uses a 60 pt tile (was 68). `polish.test.tsx`: the seven-letter check measures
  the words instead of the 0.72 em estimate, `TILE_PAD ≥ 6` (was 8), and the floor-scaling check
  uses a 64 pt tile (was 80). No other test changed. `npm run check` green: 2,299 tests, 98.5% lines.
- **Native:** none. A new font asset and JS; ships over the air.

## 10 Dec 2026 — Shares and invites are counted (app review of 10 Dec, not a WP)

- **Why:** the review (project doc `claude/app-review-2026-12-10.md`, finding B) found that none of the app's five
  share points recorded anything, so there was no telling whether the 4 Dec "Can you beat me?" line or league
  invites are used. The website records them (`engines/finish.js`, `board.html`, `stats.js`). Alec, 10 Dec: "fix please".
- **What:** new `shared/share` (`shareSheet(message, log)`): opens the phone's share sheet and records the tap as
  the same anonymous event the website sends, through `appRecorder.event` (so the opt-out stops it too).
  - Finish sheet and Lab finish sheet: `share_click` {method: 'native', type} on the puzzle's page
    (`resultShare`), then `share_done` only on an iPhone that says the message went.
  - League board Share: `board_share` {type: the puzzle type, or 'all'}; league invite (the menu's Invite people,
    the new league's card, Start and invite): `board_invite` {}; both on `board.html`.
  - Year card (Stats, switched off by features.json): `share_click` {type: 'year'} on `stats.html`, as stats.js.
  - Never the message, the league, a nickname or a player id.
- **Android counts taps only:** React Native's Share always answers "shared" on Android, even when the sheet is
  closed with nothing sent (reactnative.dev/docs/share, read 10 Dec), so `share_done` there would be a false count.
  Compare `share_click` between app and website, not `share_done`.
- **Tests proved:** `shared/share/tests/shareSheet.test.ts` (the tap is recorded before the sheet answers; Android
  no `share_done`; iPhone shared and dismissed; events with no partner; a sheet that can't open; a recorder that
  throws; nothing recorded with no log; no message text in what's recorded) and a new `shareEvents.test.tsx` beside
  each call site (finish sheet, Lab sheet, Leagues: All board, a puzzle's board, Invite people, Start and invite;
  the year card). No existing test changed.
- **Also:** `docs/play-listing.md` screenshot upload order: Today first, the welcome last (Alec's OK, 10 Dec).
- **Needs Alec:** the privacy page's "What is recorded" list has no line for Share and Invite taps (true of the
  website's own share counts since October, too). A line was proposed in chat; site change first, then this ships.
- **Native:** none. JS only; ships by Update production.

## 11 Dec 2026 — Today's cards fill in when the build runs after the app opens (queue #308)

- **Why:** Alec's phone at 06:30 on 10 Dec: the app was open before the site's build, so Today later showed today's names (puzzles-today.json retries after 1, 5 and 15 minutes) but no standfirsts until a restart. The cards come from feed-lite (`['feed-lite']`, 30-minute `staleTime`, not tied to the day), and nothing refetched it when today's list arrived. The Lab panel reads the same copy, so it showed yesterday's trials.
- **What:** new `useTodayCards(items)` (`src/features/today/hooks/`) builds Today's id → card map (moved out of `TodayScreen`) and, when today's list holds an id the cards lack, refetches feed-lite once for that list. It waits for a fetch already on its way (a cold start) rather than doubling it, and asks only once per list, so a site copy still behind leaves the names with no loop. The Lab panel, Stats and the Archive share the query, so they pick up the new copy too.
- **Tests proved:** new `TodayLateBuild.test.tsx` (GIVEN/WHEN/THEN): open before the build, today's list arrives on the one-minute retry (fake clock) → all eight standfirsts show without a remount, and the Lab panel shows today's Tilt and Tumbler, not yesterday's Tilt; the same after Try again; feed-lite still behind → exactly one extra fetch, names shown, none more 20 minutes on; opened after the build with an old kept card list, or with today's list kept and old cards → feed-lite fetched once. Against `main`'s `TodayScreen` the first four fail; dropping the in-flight check fails the "not doubled" test, dropping the once-per-list check fails the no-loop test. `npm run check` green: 244 suites, 2,305 tests, 98.5% lines (the hook and `TodayScreen` 100%).
- **PR:** #310 (safe: merged by the queue run once CI `check` was green).
- **Native:** none. JS only; ships over the air.

## 13 Dec 2026 — Your year in Noodle as a story, from Leagues and Account (Alec's pick from mocks)

- **Why:** the year card was built on Stats, which has been off since 6 Nov, so nobody could see it (app review 10 Dec, finding G). Alec chose a banner on Leagues that opens a run of full-screen cards, dismissable, with a row on Account for the whole window. Mocks: https://claude.ai/artifact/6EfCadZ2PWiB1tAxs2nuQE.
- **What:** new `src/shared/year` (shared, because Leagues and Account both use it): `YearBanner` (marigold, above Leagues' home view; its X saves the year in `noodle-year-banner`, a disposable key, not synced), `YearStory` (route `/year`, up to nine cards: intro, puzzles and days, longest run, favourite, weekday, busiest month, bests, nemesis and bumps, share; tap right to go on, the left third to go back; a card with nothing to say is left out), `useYear`. Account's Help & privacy card leads with "Your 2026 in Noodle" from 1 Dec to 31 Jan. It does not follow the `stats` switch.
- **Core:** `statsYearCard` gained `months`, `weekday`, `nemesis`, `booms`, `slips`, as the site's `dn-stats.js` (dailynoodle PR, site first); `packages/core/vendor/dn-stats.js` re-vendored from that branch, and the differential test compares every new field over 150 random saves.
- **Events:** `year_open` {from: leagues|account}, as the website. The story's Share is not counted yet: that comes with #309 (`shareSheet`), which is still a draft.
- **Tests:** `src/shared/year/tests/year.test.tsx` (order of cards, taps, nemesis and bumps, bars, share line, banner hide, cards left out, outside the window), two cases added to `LeaguesScreen.test.tsx`, new `account/tests/accountYear.test.tsx`. No existing test changed.
- **Not proved:** the cards have not been seen on a phone or emulator from this session; the website's version of the same design was checked by screenshot. Alec to look on his phone after the update.
- **Native:** none. JS and one PNG (`assets/images/year-noodle.png`); ships over the air.

## 17 Dec 2026 — Site link rules brought up to date with main (queue #312, replaces #303)

- **Why:** Site drift had been red since 6 Dec. #303 (the 5 Dec entry above) fixed it but was never merged and had come to conflict with `main`.
- **What:** #303's commit merged into a branch from `main` (only this log conflicted; both sides kept), and the vendor files re-copied from the site's current `main`, `156341e`. Against #303 the re-copy changed only the commit lines: the site's link rules have not moved since. No app code beyond #303's.
- **Tests proved:** on `main` with the site re-copied, the same two `board.test.ts` tests fail as in the nightly runs; on this branch `packages/core` passes (136) and the drift check's two commands (`vendor-site.js --check`, `reckon-units-fixture.js --check`) exit 0. Taking the filter out of `importLink`, or the new key rule out of `packMove`, each turns two tests red. Sign-in sync still calls `importMove`, unfiltered; the account tests pass (137). `npm run check` green: 246 suites, 2,322 tests, 98.5% lines.
- **Test change to look at (from #303):** four calls in `board.test.ts` go from `importMove` to `importLink`, because the site now filters links and not sync. They are still compared with the site's own code.
- **Needs Alec:** merge the PR (marked careful: it touches the save-import code). Use a merge commit and #303 closes with it. The next nightly Site drift run should then be green.
- **Native:** none. JS only.

## 18 Dec 2026 — 0.6.0 for the next store build (not a WP)

- Alec, 18 Dec: do the Play build now, as the one store build that carries the app through 2027 (longevity review in chat that morning). Branch `release/0.6.0`.
- **What:** Expo SDK 58.1 patch line (`expo` 58.1.4 and every SDK package to its newest in-range version; react-native 0.88.2, expo-router 58.1.1, react-native-screens 4.31.0), `jest` 30.5.2, `npm audit fix`; ADR-011. Version 0.6.0 (`app.json`, `package.json`, lock, `version.test.ts`). Licences regenerated with `make-notices`.
- **Rides along (each needed a store build):** the marigold dot on the chosen tab (#206, Option A: accent line plus marigold dot, drawn untinted with `renderingMode` `{ default: 'template', selected: 'original' }`; `make-tab-icons.js` now draws plain, `-on-light` and `-on-dark` PNGs); the splash background to the canvas #F4F3EF (#291); `ios.associatedDomains` (#221's commit, #213), harmless on Android and ready for a first iPhone build.
- **Left out on purpose:** PKCE sign-in (#302) is JavaScript only and waits for Alec's real-phone sign-in test, so it can follow over the air without holding up the build.
- **Tested:** `npm run check`: 246 suites, 2,326 tests; all pass except `runtime.test`, red by design until 0.6.0's runtime is recorded. Audit after: 0 high or critical in runtime dependencies (was 1 critical, 4 high); the one critical left is lint-only (`handlebars` under `eslint-plugin-boundaries`).
- **Next:** production Android build from this branch with the Release workflow; Alec uploads the `.aab` to Play (closed testing first, as for 0.5.0). Then put the build's runtime version in `store/runtime.json`, and merge this branch. Note: the rating sheet is asked once per app version, so a player who saw it on 0.5.0 may see it once more on 0.6.0.
- **18 Dec, shipped:** Alec uploaded the `.aab` (EAS build c6e8a34b, version code 9) to the Google Play production track; sent for review at 100% roll-out together with the six light-mode phone screenshots (#201), which replace the five dark ones. `store/runtime.json` now records runtime `774cb227…`, so `runtime.test` is green and production over-the-air updates target 0.6.0 phones. Phones still on 0.5.0 get no new over-the-air updates until Play updates them.

## 5 Dec 2026 — Sign-in link only completes on the phone that asked (security review, not a WP)

- **Why:** the emailed link came back to `dailynoodle://auth#access_token=…` carrying the whole session. On Android any app can register `dailynoodle://`, so another app on the phone could have read it; and any link of that shape signed the app into whatever account it named.
- **What:** `authClient` uses Supabase's PKCE flow. The link now returns `dailynoodle://auth?code=…`; `completeLink` redeems the code once (`exchangeCodeForSession`) with the secret kept in the secure store when the link was asked for. A link that carries a session is refused. New line `AUTH_WORDS.otherPhone` for a link this phone didn't ask for (another phone, an older email, or asked for before this update): it points to the newest email and the typed code. Error reports scrub `code=` as they do tokens. ADR-002 updated. The typed code, the website's sign-in and the redirect address Supabase allows (`dailynoodle://auth`) are unchanged.
- **Tests proved:** the client asks for the code flow; a link with a code signs in and goes to Account; the same link handled twice redeems once; a session-carrying link and a code with no secret sign nobody in and show the new line; expired, offline, not-a-link and no-sync cases keep their words; the 15-second wait still applies. `npm run check` green locally (242 suites, 2,297 tests).
- **Not proved here:** the real email round trip. No test may touch live Supabase, so the first real sign-in by link must be tried on a phone on the preview channel before a production update: ask for a link, open it on the same phone (signs in), then open an older email's link (refused, with the new line) and type a code (signs in).
- **Needs Alec:** that phone check, then the production update when he chooses. One-off effect: a link asked for before the update and opened after it is refused; asking again or typing the code works.
- **Native:** none. JS only; ships over the air.

- **18 Dec 2026, shipped (Alec: "merge and publish"):** rebased onto 0.6.0 (one commit, cherry-picked; only docs/log.md conflicted). Published as a production over-the-air update to runtime 774cb227 (0.6.0 phones only). Alec chose this over a preview-build phone test after weighing the risk: 6 email sign-ins in 30 days, the typed code (signInCode on) unchanged as the fallback, and rollback by republishing the previous update. Alec to try the three-step check on his own phone once Play gives it 0.6.0.

## 20 Dec 2026 — #313 brought up to date again, and the Reckon units fixture (queue #312, Alec: "313/312 do the fix please")

- **Why:** #313 (17 Dec entry above) was green but came to conflict with `main` again after 0.6.0 and #317 (18 Dec), only in this log. Site drift was still red each night, 18 to 20 Dec, and for a second reason as well: the site added Reckon facts on 17–18 Dec, so "Reckon units fixture current?" failed too.
- **What:** `main` merged into the branch (only this log conflicted; both sides kept, the 17 Dec entry first). `src/features/puzzles/reckon/tests/units-fixture.json` regenerated with `node scripts/reckon-units-fixture.js ../dailynoodle` from the site's `main` at `69bd560` (764 facts). No app code changed beyond #303's.
- **Tests proved:** against the site's current `main`, both commands the drift job runs exit 0: `vendor-site.js --check`, and `reckon-units-fixture.js --check` after regenerating (before: 513 questions new to the fixture). `units.test.ts` converts every one of the 764 facts as the site does. `npx jest src/features/puzzles/reckon packages/core`: 20 suites, 205 tests. `npm run check` green: 246 suites, 2,332 tests, 98.51% lines.
- **PR:** #313. Merged on Alec's go-ahead once CI `check` was green (merge commit, so #303 closes with it). The next nightly Site drift run should be green.
- **Native:** none. JS only.

## 20 Dec 2026 — #309 brought up to date and finished: the year story's Share is counted too (Alec: "you can do 309 but check what's live")

- **Checked live first:** the website records exactly the events #309 sends: `share_click`/`share_done` {method, type} from `engines/finish.js`, `board_share` {type} and `board_invite` {} from `board.html`, and `share_click` {type: 'year'} from `dn-year.js` and `stats.js`. The live privacy page had no line for them. Site PR dailynoodle#292 adds one under What is recorded, plus a sentence in the app section, with tests that every share event sends only the fields the line describes. That PR merges before this one.
- **What:** `main` merged in twice (only this log conflicted the first time; both sides kept). The year story (13 Dec, after #309 was drafted) shared without recording anything. Its Share now goes through `shareSheet`: `share_click` {type: 'year'}, no `share_done`, recorded on the page its `year_open` used. That page comes from the new `yearOpening(from)` in `@/shared/year` (Account's row is `account.html`; the Leagues banner and anything else is `board.html`), which the year route uses for both events. `docs/play-listing.md`: share taps are App interactions, so the Play answers don't change.
- **Tests proved:** new `src/shared/year/tests/shareEvents.test.tsx` (GIVEN/WHEN/THEN): Share records `share_click` {type: 'year'} on the given page, with no `share_done` even when the iPhone reports "shared" and never the message; with no page it uses `board.html`; `yearOpening` for account, leagues, none and anything else. Against the year story before this change all five tests fail. #309's own tests are unchanged and pass. Lint caught a test importing the route (boundaries), so the rule moved into the shared module.
- **PR:** #309, out of draft. Merged on Alec's go-ahead once CI `check` was green and the site line was live.
- **Native:** none. JS only; ships by Update production, which stays Alec's call.

## 2026-12-20 — Tangle: the board on the finish sheet

- **Why:** Alec: at the end of the daily Tangle people want to be able to see the board.
- **What:** `recap()` (model.ts) now carries `board` (the day's tiles, `Qu` as shown) and each word's `path` (the engine's trace). `TangleRecap` shows a small board under the key; every word chip is a button, and a tap opens that word's trace (tiles tinted in order, numbered, first solid, caption "WORD, n points, found/missed. Tap again to close.") on a board under its group, since the app's sheet can't pin the top board as the website does. Site twin: dailynoodle PR #294.
- **Tests proved:** model.test.ts "GIVEN the recap's board" (tiles, Qu, every word's path spells it); TangleScreen.test.tsx finish flow taps ORIGINAL, checks the trace tiles and caption, taps again to close. The existing recap expectation gained the new `path` field. `npm run check` green locally (2,359 tests).
- **Native:** none. JS only; ships by Update production, which stays Alec's call.

## 2026-12-20 — Lab: Prism, Queue and Rule (Alec: "Stick 3 of each in the archive … Both web and app but I'll test on app")

- **Why:** three new Lab candidates (Prism, Queue, Rule; site PR on branch `lab-prism-queue-rule`, SITE.md › Prism, Queue and Rule). The site back-dates three boards of each (16–18 Dec 2026), so they sit in the Archive's Lab list, not on Today. The app dropped any feed card whose type it didn't know, so without this they would not show at all.
- **Alec's call (20 Dec):** native players first, not the web player (the resume-flow test expects every Lab type to have one).
- **What:** `LAB_TYPES`, `LAB_LABEL` and the id prefixes (PRSM, QUEU, RULE) in `packages/core/src/lab.ts`; the start card's "played" words; tile pictures `assets/images/tiles/{prism,queue,rule}-{light,dark}.png`, rendered in Chromium at 288 px from the site's `assets/<type>-thumb.svg` (the same render of Tilt's icon matches its PNG pixel for pixel); the bridge (`BRIDGED_KEY`) and sign-in sync (`syncEngine` `SYNC_KEY`) carry `digi-{prism,queue,rule}-v1`/`-streak`. Native players for all three (`src/features/puzzles/{prism,queue,rule}`), ported line by line from the engines on docs/port-recipe.md: model, oracle, finishing, simulate, `scripts/replay/<type>.js`, hook, screen, tests, `.maestro/review/resume/<type>.yaml` (opened from Archive › Lab by the new `open-archive-lab.yaml`, since these boards aren't running trials), `RESUME_TYPES`. Prism is drawn with plain Views (every beam runs along the grid; prisms are bordered-box triangles), so no new dependency. Rule includes the site fix dailynoodle#297 (a reopened Rule showed "0 tests"), found while porting: the site PR merges first.
- **Database:** migration `lab_prism_queue_rule` (site `toolchain/sql/2026-12-20-lab-prism-queue-rule.sql`), applied live 20 Dec on Alec's go-ahead ("as long as careful"): live definitions read first, the migration tested twice over on PGlite, a dry run on live in a rolled-back transaction, then applied and re-read; the old definitions are saved as `…-rollback.sql`. `lab_vote` takes the three types and `sync.saves` their keys, so sync never pushes a key the database refuses. No app test touches the live database.
- **Replay (`node scripts/replay.js --type <t> --all`):** identical on the site's pages (Prism 12/12, Queue 9/9, Rule 9/9 runs), and on a scratch copy of the site with 46 more generated boards each, never committed (Prism 196/196 runs, 2,408 moves; Queue 147/147, 1,918; Rule 147/147, 1,529). Each model was broken on purpose once (score, turn rule, clue wording, wrong-rule cost) and the replay failed.
- **Tests proved:** each type's model, oracle, finishing and screen tests (GIVEN/WHEN/THEN; 150 across the three and the resume-flow test); `lab.test.ts` (the three ids map to their types, names and save keys), `feedLite.test.tsx` (their cards land under `lab`, not the dailies), `ArchiveLab.test.tsx` (Lab lists Prism 1, Queue 1, Rule 1; a played Prism says "Solved in 1:30"; a tap opens `/play/queue/…`).
- **PRs:** site alecldarlow-cell/dailynoodle#295 (merged, live 21:21) and #297 (the Rule fix); app #319.
- **Native:** none. JS and images only; ships over the air. Alec said yes to Update production once this is merged (20 Dec).

## 2026-12-20 — Tumbler goes daily, Tilt retired (Alec: "Tumbler is being promoted… Tilt isn't being promoted but please allow its games to go into the archives")

- **Why:** Alec's Lab decision of 20 Dec 2026. Tumbler is the tenth daily from Mon 21 Dec (Tumbler 65), with leagues by fastest time. Tilt leaves the Lab from 21 Dec, and every Tilt is listed in the Archive. Cryptic stays in the Lab. Site PR dailynoodle#296 goes first; checklist in the site's `toolchain/lab-promotion.md`.
- **What:**
  - `@noodle/core`: Tumbler moves from `LAB_TYPES` to `PUZZLE_TYPES` (ids `TUMB`, label, grid streak), so Today lists it with the dailies and the Archive picker gets its tile.
    - Gold: under 0:20, as dn-core.js.
    - `played` ("Found in 0:42", a kept round is "Continue"), the run keys, stats, board types and backfill reader, and the handoff key.
    - `LAB_RETIRED.tilt = '2026-12-21'`.
    - Vendored site files regenerated from the site branch.
  - Archive: `LAB_IN_ALL` gains Tilt.
  - TumblerScreen: the house `StartCard` and `FinishSheet` (streak, best and words found, the short link, gold, jingle, no Lab vote), with the Medium band and streak in the bar.
    - Its finishes and visits now carry type `tumbler`, so they reach the leagues. The board refuses rounds dated before 21 Dec.
  - Start-card copy (rule, house line, How to play); finish-sheet recap label, personal best and jingle; WebView slug; part-played rounds; `boardText.dayCount` (10 from 21 Dec).
  - The year story no longer counts the puzzles.
- **Tests proved:** `npm run check` green locally (2,361 tests).
  - Tumbler opens on the house start card and finishes on the house sheet, with type `tumbler` on visits and finishes.
  - Its gold cases match the site's.
  - The pager has twelve stops.
  - Tilt stops being a running trial on 21 Dec.
  - Every Tilt is in All.
  - The Lab specs now use Cryptic and Redact where they used Tumbler.
- **Native:** none. JS only, so it ships by Update production, which stays Alec's call. Until then the installed app still shows Tumbler under From the Lab (nothing breaks), and Tilt's row goes on 22 Dec by its own rule.
- **Needs Alec:** publish the over-the-air update after the site PR is live.

## 2026-12-20 — Prism board shrank to nothing and crashed (Alec: "Merge and publish the fix for prism")

- **Why:** Alec played Prism in the app after #319: the board "zoomed out" and the app crashed.
- **Cause:** Prism is the only player whose board slot sits inside a ScrollView, so the slot is only as tall as the board. `useBoardFit` sizes the board from the slot's height less its 6 pt frame, so every layout shrank it 6 pt until it was gone, and the teaching boards (`(side − 40) / 2`) went negative. Queue and Rule don't use `useBoardFit`.
- **What:** PrismScreen sizes its board from the slot's width alone, capped by the window height (`prismSide`: 200–520 pt); the teaching boards are never under 100 pt.
- **Tests proved:** `PrismFit.test.tsx` lays the slot out ten times as tall as the board it holds: it failed before the fix (320 → 314) and passes after. `npm run check` green locally (2,437 tests).
- **Native:** none. JS only; ships by Update production (Alec said publish, 20 Dec).

## 2026-12-21 — League tests read the day's puzzle count (Alec: "Yes, fix them")

- **Why:** from 21 Dec 2026 Tumbler is the tenth daily, so `dayCount(today)` is 10 and two league tests that hard-coded "of 9" failed on main (red outside any change).
- **What:** `LeaguesScreen.test.tsx` and `controls.test.tsx` take the count from `dayCount(today)`, so they hold whatever the line-up on the day they run. No app code changed.
- **Tests proved:** both files green (66 tests) on 21 Dec.

## 2026-12-21 — Lab polish from Alec's playtest (Alec: "Can you do the other improvements")

- **Why:** Alec's playtest log (project doc `claude/lab-playtest-log-2026-12-20.md`) and his picks in chat on 21 Dec. Site PR alecldarlow-cell/dailynoodle#307 went first (merged).
- **What:**
  - **Prism.**
    - No Show a prism button, no colour band, no start line (`START_MSG` is ''). The model keeps the hint move, so old saved rounds with shown prisms still load.
    - Slim edge strips: `PR` = 28 drawing units, the page's new ring, with `at()`, `boxUnits()` and `stripBox()`. The teaching boards keep a square-deep ring.
    - A result keeps the beams shone (`done[id].f`), so a reopened board and its recap draw them. The recap is up to 360 pt, centred (LabFinishSheet's `recapNode` centres every Lab recap).
    - How to play no longer mentions shown prisms.
  - **Queue and Rule.** No start line. Tighter rows, clue and rule cards. Rule's tiles are 62 pt (was 72), so each fits a phone without scrolling.
  - **Tile pictures** for Prism, Queue, Rule, Cryptic and Tumbler, redrawn from the site's new icons. Chromium at 288 px renders the existing Tilt and Mini tiles pixel for pixel, so the method matches.
  - **Replay** (`scripts/replay/prism.js`): taps the strip (`rect.pt`) and reads the rings as rects in the PR geometry. The oracle's detour no longer uses Show a prism.
- **Tests proved:**
  - `reopen.test.ts`: a result with beams reopens with every beam, and an older one with none.
  - Strip geometry.
  - `oracle.test.ts`: the detour uses every control the page has, and no hint.
  - Replay against the site branch: Prism 12/12, Queue 9/9, Rule 9/9 runs identical.
  - `npm run check` green apart from the two league tests, which #322 fixed.
- **Native:** none. JS and images only, so it ships by Update production (Alec's call).

## 2026-12-21 — Lab icon: the flask (Alec chose A1)

- The Archive picker's Lab chip shows a flask (assets/images/tiles/lab-light.png / lab-dark.png, drawn from the site's
  new assets/lab-thumb.svg, site PR dailynoodle#308) in place of Redact's tile, retired from the Lab on 20 Nov.
  Drawn the way the other tiles were: a Redact re-render matched redact-\*.png pixel for pixel.
- Test: ArchiveLab "the Lab chip shows the flask" (fails without the change). npm run check green on main after the 08:09 league-count fix (2,438 tests).
- JS and images only: ships by Update production, when Alec chooses.

## 2026-12-21 — A second tap on Leagues starts the board over (Alec: "Build, test, merge and publish")

- **Why:** Alec liked Leagues reopening where he left it, and asked for a tap on the tab while it shows to go back to the first screen (All puzzles · Today).
- **What:**
  - `useRetap` (leagues feature) counts `tabPress` events that arrive while the Leagues tab is focused. NativeTabs emits `tabPress` before switching, so arriving from another tab doesn't count and still keeps the board where it was.
  - Board: scrolled more than 8 pt down, a re-tap scrolls the board to the top; at the top, it goes back to All puzzles, today, with the day arrows closed and any player card shut (`retapStep`). The league stays.
  - LeaguesScreen: a re-tap also closes the league menu and League settings.
- **Tests proved:** `retap.test.tsx` (7): a re-tap from Mini yesterday lands on All puzzles today in the same league (`ptype` 'all'); scrolled down, the first tap leaves Mini showing and the next starts over; the menu closes; `useRetap` counts only while focused and unsubscribes. `npm run check` green (2,458 tests).
- **Not proved on a device:** the emulator checks run without Supabase, so leagues are off there and no board shows. If the native event didn't arrive, the tab would just behave as before.
- **Native:** none. JS only; ships by Update production (Alec said publish).

## 2026-12-21 — Every tab scrolls back to the top on a second tap (Alec tested Leagues; asked for the rest)

- **Why:** Alec confirmed the Leagues re-tap (#326) works on his phone. Today and Archive didn't scroll up on a second tap: the native effect doesn't find the page's scroll view under the masthead.
- **What:**
  - New `@/shared/retap`: `useRetap` moved here from the leagues feature, plus `useTabRetap` (the route's own navigation), `RetapContext` and `useOnRetap`.
  - Each tab route (Today, Leagues, Archive, Stats, Account) provides its re-tap count. `Screen` scrolls its page to the top on a re-tap. Archive scrolls its list or calendar to the top and keeps the filters. Leagues' board works as before.
- **Tests proved:** `shared/retap` tests (hook counting only while focused, `useOnRetap` not firing on first render or outside a tab, `Screen` scrolling to the top; that test fails with the scroll removed). `ArchiveRetap.test.tsx`: the list scrolls up and keeps the Mini filter; the calendar scrolls up and stays a calendar. `npm run check` green (2,464 tests).
- **Native:** none. JS only; ships by Update production.

## 2026-12-21 — Santa hats on Christmas Day (Alec: "Mock first, build, test, merge, publish after")

- **Why:** Alec wanted Santa hats on Christmas Day. After three mocks (hats on letters were too small on a phone) he chose mock B: a hat on the noodle mark and on each daily card's tile, bobble at the back, white fur edged grey in light mode. Same as the site (site PR #314, SITE.md › Christmas Day hats).
- **What:** `SantaHat` (shared/ui) draws `assets/images/santa-hat-{light,dark}.png` (the site's `assets/santa-hat.svg` drawn to PNG) at the site's sizes and spots (`HAT_PLACES`); `isChristmas(day)` is true for a London day ending `-12-25`. Today passes `hat` to `Screen` (masthead mark) and to each daily `PuzzleRow` (tile corner) from `useLondonDay()`, so it comes on at London midnight and goes the next. Archive, Leagues and the other tabs stay plain, like the site. Decoration only: no keys or ids change.
- **Tests proved:** `SantaHat.test.tsx` (isChristmas on the 24th/25th/26th and another year; each hat absolute, at its size and spot, not tappable or read out). `TodayChristmas.test.tsx`: on 25 Dec the mark and all eight cards wear a hat; on 24 Dec, 26 Dec and 1 Jan none do.
- **Native:** none. JS only; ships by Update production (Alec said publish).

## 21 Dec 2026 — Celebration jingle: the Marimba hop (outside the WP list, Alec's ask)

- **What:** Alec chose a new completion jingle from six options in chat (the "Marimba hop", then the richer "R1"), after a research check (`claude/jingle-research-2026-12-21.md` in the Noodle Puzzles project). Website PR https://github.com/alecldarlow-cell/dailynoodle/pull/315 (engines/finish.js `JINGLE` is now a spec: nine mallet notes in a small seeded room, panned, lightly varied, faded by 1.09 s; merged and live). App PR https://github.com/alecldarlow-cell/Daily-noodle-app/pull/329: `scripts/make-sounds.js` `renderJingle()` renders the same spec mono and unvaried to `assets/sounds/jingle.wav`; `loudness()` added. Only jingle.wav changed.
- **Tests proved:** `npm run check` green (265 suites, 2,466 tests); `sounds.test.ts` adds the jingle within 2 dB of the other finish sounds on a phone speaker (jingle −27.0 dB; Tangle star −27.1, Borders pass −25.4; old jingle −28.2) and ending silent. The site's version rendered through a Web Audio engine, centred, matches this file to 0.03 dB.
- **Left / needs Alec:** players get the new file with the next app release (an asset change, no native change). Listen on a real phone: if it feels quiet, raise `gain` in both repos together and re-measure with `loudness()`.

## 22 Dec 2026 — Prism (Lab): time is the score, 3 to 5 prisms (outside the WP list, Alec's ask: "Deploy but start tomorrow")

- **Why:** Alec played a test page and found scoring by beams wasn't enjoyable (`claude/prism-variety-2026-12-22.md` in the Noodle Puzzles project). Site PR https://github.com/alecldarlow-cell/dailynoodle/pull/320 (SITE.md › Prism: time is the score).
- **What:** the model, finish, screen, oracle and replay follow the site's engine. The time is the score, beams used are only counted, a wrong check costs nothing, red rings show only after a wrong check and hold until the next (kept in the round as `rg`), and Reveal sits beside Check. A new result has no `sc`; one that has it keeps its points. Prism 6 on (23 Dec) has 3, 4 or 5 prisms (`r: 2`), which older builds already play.
- **Tests changed with the rule:** the points, "+5", live-ring and Reveal-wording expectations in `prism/tests` (`model`, `finishing`, `PrismScreen`). New ones cover held rings, the praise note, old points kept, and four prisms.
- **Tests proved:** `node scripts/replay.js --type prism --all` against the site branch: 180/180 runs identical over all 45 boards (2,579 moves). The Prism suites, lint, types and format pass locally; the full suite is this PR's `check`.
- **Native:** none. JS only; ships by Update production (Alec said deploy).

## 26 Dec 2026 — iPhone: release prep and a full simulator pass (tracker #218)

- **Why:** Alec's Apple Developer membership started today (Team ID `49AYY8C3NP`); he asked for the iPhone app to be created and tested ready for release.
- **Site half of universal links:** dailynoodle#189 merged and live with the real Team ID.
- **This PR (#333):** `docs/app-store-listing.md` brought up to date (ten dailies, no count in the copy); `eas.json` submit settings for App Store Connect (Android fingerprint unchanged); store shots take seven scenes, framed by `store/frame-appstore-shots.py`; Tumbler added to the screens pass; a choice of Mac runner (GitHub had none free for the first try); a `shots_run` input that copies a run's screenshots and logs to the throwaway branch `ios-sim-shots` (Alec's OK).
- **Simulator run 51973517134** (iOS 26.5, main's app code): the nine app checks passed (screens in light, dark, largest text, reduced motion and small screen; Borders round in light and dark; resume; links) and light store shots. Dark store shots failed: today's list didn't load on that launch, though the site was up.
- **Bug found from it, both platforms:** `isConnectionError` only knew React Native's fetch error (a TypeError). The app runs on Expo's fetch, which throws a plain Error, "fetch failed: …", so a phone with no connection was told "Something went wrong at our end" on Today, the Archive and a puzzle. Fixed in `src/shared/net/http.ts`; the new test uses Expo's own error class and fails on the old code. JavaScript only.
- **Left:** dark and tinted icons (#235) still wait for the next Android store build, as they move the Android runtime.
- **Needs Alec:** the first signed build from his PC, a real iPhone through TestFlight, and Apple's EU trader question.

## 26 Dec 2026 — Leagues: the second tap on the tab always starts over (Alec: "doesn't always work")

- **Why:** tapping Leagues again should scroll the board up, then go to All puzzles, today. Sometimes further taps did nothing.
- **Cause:** the board chose between the two from its last reported scroll position, with `scrollEventThrottle={64}`. React Native on Android drops throttled events, the last included, so a board at the top could be recorded as scrolled down; each tap then scrolled to where it already was. A quick second tap, during the scroll up, only restarted the scroll.
- **What:** `Board.tsx` reports every scroll (throttle 16) and remembers that a tap has sent it up; until someone drags the board, the next tap starts over.
- **Tests proved:** `retap.test.tsx` adds a missing last report, a drag after going up, and the throttle; the first and last fail on the old code.
- **Not proved on a device:** leagues are off in the emulator checks.
- **Native:** none. JS only; ships by Update production.

## 28 Dec 2026 — Doku: the clock starts on Play (Alec: waiting for the first move is an unfair advantage)

- **Why:** Doku's clock waited for the first tile, so a player could study or solve the board untimed.
- **What:** `useDokuGame` starts the clock on Play, as Path does and as the site's engine now does (dailynoodle, branch `doku-clock-on-play`; SITE.md › Players). The replay's native side counts from Play too. Saves, keys and ids are unchanged, and a round already part-played resumes at its kept time.
- **Tests changed with the rule:** the screen test that expected the clock to wait for the first tile now expects it to run from Play; the oracle test adds that a minute's study counts.
- **Left:** a round left before any move isn't kept, so reopening it starts a new clock (the same on Path).
- **Native:** none. JS only; ships by Update production (Alec asked for the over-the-air update).

## 28 Dec 2026 — Mini: the clock starts on Play too (Alec: "Should start on open then")

- **Why:** every Mini clue could be read before the clock started, the same unfair advantage as Doku's.
- **What:** `useMiniGame` starts the clock on Play, with the site's engine (dailynoodle, branch `mini-clock-on-play`). How to play now says "The clock starts when you tap Play." The replay's native side counts from Play. Saves, keys and ids are unchanged.
- **Tests changed with the rule:** the screen test that expected the clock to wait for the first letter, and the rule line's wording. New: a minute reading the clues counts.
- **Native:** none. JS only; ships by Update production.

## 28 Dec 2026 — Mini, Doku and Path keep their clock from Play (Alec: "Do it for the app")

- **Why:** a player could tap Play, read the board, leave without a move and come back to a fresh clock.
- **What:** `useKeepRound` writes the round as soon as it is live, moves or not, and `resumeRound` and `roundOf` accept a round with no moves. It reopens on its board at its time, and its card says Continue. Time away still doesn't count. Same keys and shape; an older build reads a round with no moves as none. Sweep is unchanged: its clock starts with the first dig, which is a move.
- **Tests:** for each type, left at 20 seconds with no move, it carries on from 20 and plays to its finish; opening only the start card keeps nothing. Changed with the rule: `rounds.test.ts` expected a round with no moves to be no round.
- **Left:** the website keeps no unfinished round for Mini, Doku, Path or Sweep, so a reload there restarts the clock. Alec chose the app only for now.
- **Native:** none. JS only; ships by Update production.

## 1 Jan 2027 — Site drift: re-vendor the site's code (#338; Alec: "Update the site nightly tests please")

- **Why:** the nightly Site drift check was red from 23 Dec to 31 Dec. `packages/core/vendor/site.js` was lifted from site commit `912879c` (20 Dec), and the site's `front.js` changed after it (`fe4ade9`, 22 Dec: Prism's result line shows a time).
- **What:** `node scripts/vendor-site.js --site <fresh dailynoodle clone>` at site `93c082c`. The only code change in `site.js` is Prism's case in `resultText`; `dn-move.js` and `SOURCE.md` change only their source commit. Vendored files are used only by the differential tests and are never imported by the app.
- **App port unchanged:** the app's `resultText` (`played.ts`) covers the ten dailies only, and Prism is a Lab type, so nothing needed porting.
- **Tests proved:** `vendor-site.js --check` was stale before and passes after; the Reckon units fixture check passes; `npx jest packages/core` 150 of 150; `npm run check` green (2,498 tests, 97.58% lines).
- **Native:** none. Test-only files; nothing reaches players.

## 1 Jan 2027 — iPhone: a capital I shows in Doku, Mini and Cryptic (a player's report; Alec: fix and send over the air)

- **Why:** an iPhone player placed an I in today's Doku; the tile left the bank and the square stayed blank.
- **Cause:** iOS React Native measures an empty `Text` with a stand-in "I" and caches it at zero width, so a real "I" in the same style gets no width and is never drawn (react-native #58798; the code is in our 0.88.2). The move was right, and the puzzle could still be finished. Android and the website are not affected.
- **What:** Doku, Mini and Cryptic squares hold no `Text` while empty (PR https://github.com/alecldarlow-cell/daily-noodle-app/pull/340). Any new board where letters are typed in should do the same.
- **Tests proved:** one per board, all failing on the old code; `npm run check` green (2,501 tests). New simulator check `letter-i` (`.maestro/review/letter-i.yaml`), its screenshots read by eye: on the 26 Dec build (run 53182418969) the I's are missing on Doku and Mini; with the fix (run 53192504226) they all show.
- **Left:** Cryptic is covered by its unit test only, not on a simulator. The branch `check/ios-letter-i-before` was only for the "before" run and can go (Delete branches, "also").
- **Native:** none. JS only; ships by Update production.

## 1 Jan 2027 — iPhone: swiping across a puzzle no longer leaves it (Alec: players going back by accident, Tangle most)

- **Why:** two TestFlight reports on 27 Dec, and players telling Alec. From iOS 26 a swipe right anywhere on a screen goes back, and the puzzle screens never turned it off.
- **What:** `NativePlay.tsx` sets `gestureEnabled: false` once a puzzle is in its player, the left edge included (PR https://github.com/alecldarlow-cell/daily-noodle-app/pull/341). Every start card, board and finish sheet has its own way back. The loading, no-connection and web-page screens keep the swipe, as they may have no other way out on an iPhone. Any new player needs its own back on every page.
- **Tests proved:** the new unit test in `doku/tests/NativePlay.test.tsx` fails on the old code; `npm run check`'s tests pass (2,503). New simulator checks `swipe-tangle`, `swipe-reckon`, `swipe-doku`: on the old app all three land on Today after one swipe (run 53196559977); with the fix all three stay (run 53196562324), and on Tangle and Doku the back arrow then leaves.
- **Left:** the leftover branch `check/ios-letter-i-before` was used for the "before" run and can go.
- **Native:** none. JS only; ships by Update production.
