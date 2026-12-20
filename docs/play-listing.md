# Google Play listing (what is in Play Console)

Everything Play Console asks for, ready to paste. Internal testing can start before most of this is
filled in; Play Console's dashboard lists what it still needs at each step. Check every answer
against what the app does on the day you submit. The Data safety answers come from the
privacy page (dailynoodle.co.uk/privacy.html) and must change whenever it does.

## Store listing

**App name** (30 max): `Daily Noodle – Puzzle Games`

**Short description** (80 max; live on Google Play, read 4 Dec 2026):

> Nine daily puzzles: crossword, Sudoku, Minesweeper, word groups & more. No ads.

**Full description** (4,000 max; live on Google Play, read 4 Dec 2026). Read off the public
listing page, not copied from Play Console: the reading tool expands contractions, so "It is"
and "you would" below may be "It's" and "you'd" in Play Console, and the order of the
opening paragraph's sentences is as the page showed it. Paste the exact text from Play
Console over this the next time the listing changes.

> A mini crossword, a Sudoku with a maths twist, Minesweeper played with logic, a word-groups puzzle, a geography quiz and more: nine short brain teasers in one free app. New every morning, in British English, with no adverts and no account needed. Each puzzle takes a few minutes, so they fit a coffee break, a commute or the wait for the kettle.
>
> Word games, logic puzzles, number puzzles and trivia, all in one daily habit.
>
> TODAY'S NINE
> • Mini – a mini crossword small enough for a coffee break.
> • Doku – a crossword with no clues. Place every letter so each line spells a word.
> • Sweep – Minesweeper. Find the mines with logic alone.
> • Path – a number logic puzzle. Draw one unbroken trail from 1 to 36.
> • Link – a word-groups puzzle. Sixteen words, four hidden groups. Watch out for the tiles that bluff.
> • Tangle – a timed word game. Find as many words as you can before the clock runs out.
> • Borders – a geography quiz. Name the country from its outline.
> • Reckon – a trivia and estimation game. Guesstimate ten numbers – the closer you get, the more you score.
> • Tally – Sudoku with a maths twist. Make every cage hit its number.
>
> PLAY WITH FRIENDS
> Start a private league for family, friends or colleagues and see everyone's results on a daily board, with gold, silver and bronze for the top three. Share your result with one tap. It is built for the group chat.
>
> KEEP YOUR STREAK
> Every puzzle keeps its own streak, and the finish page shows your personal bests and milestones. Missed a day? Past puzzles wait in the archive.
>
> FREE, WITH NO ADVERTS
> No adverts and no account needed to play. Sign in with your email if you would like your results and streaks on every phone and on dailynoodle.co.uk.
>
> Sound, vibration and animations can each be switched off in Account.

**What's new** (live, 4 Dec 2026): "From the Lab: try Tilt, Redact and Tumbler, three new
puzzles on trial, and vote on whether they should go daily. Tally share links now open
straight in the app. Small fixes and polish."

**App category:** Games › Puzzle (or Word). **Tags:** Crossword, Word, Logic, Trivia.

**Contact email:** contact@dailynoodle.co.uk (the address on the privacy page). **Website:**
https://dailynoodle.co.uk. **Privacy policy:** https://dailynoodle.co.uk/privacy.html. The app
also links to the policy from Account › Privacy.

## Graphics

| Asset             | Size                                          | File                                                                              |
| ----------------- | --------------------------------------------- | --------------------------------------------------------------------------------- |
| App icon          | 512 × 512 PNG                                 | `assets/images/play-store-icon.png` (the app's green DP, `scripts/make-icons.js`) |
| Feature graphic   | 1024 × 500 PNG                                | `store/feature-graphic.png` (source: `store/feature-graphic.html`)                |
| Phone screenshots | 2–8, 9:16, at least 1080 px on the short side | `store/screenshots/play-light-*.png` (from 4 Dec 2026; see Screenshots below)     |

### Screenshots (#201, 4 Dec 2026)

Live on Play until replaced: the five dark `play-1-today` … `play-5-archive` (Alec's phone
captures of 8 Nov). The new set is light mode, a fresh install on the emulator, framed the same
way (brand green, caption, status bar cropped). Upload in this order, replacing all five (order revised 10 Dec, below the table):

| #   | File                                         | Shows                     | Caption                                       |
| --- | -------------------------------------------- | ------------------------- | --------------------------------------------- |
| 1   | `store/screenshots/play-light-2-today.png`   | Today, nothing played yet | Words, logic, numbers and trivia, every day   |
| 2   | `store/screenshots/play-light-3-mini.png`    | A Mini two words in       | A mini crossword for a coffee break           |
| 3   | `store/screenshots/play-light-4-finish.png`  | That Mini's finish sheet  | Beat your time. Keep your streak.             |
| 4   | `store/screenshots/play-light-5-leagues.png` | Leagues                   | Race your friends in a private league         |
| 5   | `store/screenshots/play-light-6-archive.png` | The Archive               | Missed a day? It's in the archive             |
| 6   | `store/screenshots/play-light-1-welcome.png` | The first-run welcome     | New puzzles every day (no number, Alec 4 Dec) |

Upload order changed on 10 Dec 2026 (app review, Alec's OK): Today and a puzzle in play lead,
because the first two screenshots are what most people see on the listing and the welcome is
mostly text. The file names keep their old numbers; upload in the order of this table.

How to retake them: Actions › Emulator checks › Run workflow, `only` = `play-light,play-dark`
(after about 5 am UK, when the day's puzzles are out). The flow is
`.maestro/review/play-shots.yaml`; it also makes the same six in dark mode
(`play-dark-*`), not uploaded. Frame the raw captures with
`python3 store/frame-play-shots.py <raw folder> <out folder>` (needs Pillow); captions are in
that script.

## App content declarations

- **Ads:** No.
- **App access:** All features are available without signing in. Sign-in is optional and only adds sync.
- **Content rating (IARC questionnaire):** category "Game" (puzzle). Answer No to violence, fear,
  sexuality, gambling, drugs, language and crude humour. Users can't talk to each other, but
  league nicknames are shown to the members of a league, so answer Yes to "users can
  interact/share content", limited to nicknames and results. This should rate as PEGI 3 or
  Everyone.
- **Target audience:** 13 and over. Choosing an under-13 group brings in Play's Families policy,
  and the app isn't built for it.
- **News app:** No. The app opens puzzles only.
- **Government app / financial features / health:** No.

## Data safety (draft, from the privacy page)

Data is encrypted in transit (HTTPS only). Nothing is sold, and nothing is shared with third parties,
because Supabase acts as our processor and Play doesn't count processors as sharing.

| Play data type                                                 | Collected?                                                                                   | Why                                    | Optional?                                                                     |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------- |
| App activity › App interactions                                | Yes, for every puzzle, native or web page (opened, start and finish, time, checks and hints) | Analytics                              | Yes: the "Don't record my visits" switch on the privacy page in the app       |
| Device or other IDs                                            | Yes: a random visit code; a second random code if the player joins a league                  | Analytics; app functionality (leagues) | The visit code, yes; the league code only exists if the player joins a league |
| App activity › Other user-generated content                    | Yes, if the player joins a league: nickname and puzzle results, shown to that league         | App functionality                      | Yes (leagues are optional)                                                    |
| Personal info › Email address                                  | Yes, only when the player signs in to sync                                                   | Account management                     | Yes (sign-in is optional)                                                     |
| App info and performance › Crash logs, Diagnostics             | Yes: the app's crash and save notes (`insights.app_errors`, since 5 Nov 2026), kept 90 days  | Analytics                              | Yes: the same "Don't record my visits" switch                                 |
| Location, contacts, photos, files, messages, financial, health | No                                                                                           |                                        |                                                                               |

**Deletion:** a signed-in player can delete their synced results in Account, or their whole
account (Account › Delete my account, #188): email address, sign-in, synced copy, Lab votes,
league PIN and push subscriptions are deleted. League nicknames and results are **retained,
anonymised** (shown as "Former player", unlinked from the account, email, nickname and phone),
because league points count players beaten; privacy.html `#league-results` discloses it. For
anything else (or without the app) the privacy page's contact address takes requests. Play's
"Delete account URL" and "Delete data URL" stay https://dailynoodle.co.uk/privacy.html#delete
(set 8 Nov 2026), the page's "Delete your data" section.

**Data deletion answers in Play Console:** checked in Play Console on 28 Nov 2026, after
Delete my account went live, and nothing needed changing. The form already has the Delete
account URL and the Delete data URL above, and "delete some or all data without deleting the
account" is Yes. Play's per-data-type questions are only collected/shared, ephemeral,
required/optional and purposes: there is no per-type deletion answer and no retention note.
So the in-app route and the anonymised league results are disclosed on privacy.html (`#delete`,
`#league-results`), which both links open. Keep that page current rather than looking for a
Play field.

**Updated in Play Console on 8 Nov 2026:** App info and performance (crash logs, diagnostics) and
the two deletion links, after the legal check (project doc `claude/legal-compliance-2026-11-08.md`).
Change this table and the Play Console form together, and whenever privacy.html changes.

Every puzzle counts the same since 25 Oct 2026 (Alec's call): the app records native puzzles
exactly as the website's pages (page view, start, finish), with one random visitor code shared by
native puzzles and the pages the app opens. The privacy page's switch, opened from Account ›
Privacy, stops it. So the "App interactions" row applies to every puzzle.

Share and league-invite taps (#309, 20 Dec 2026) are App interactions too: the same anonymous
events as the website's (privacy.html › What is recorded lists them from 20 Dec), for analytics,
stopped by the same switch. The Play answers don't change: App interactions is already Yes,
for Analytics, optional.
