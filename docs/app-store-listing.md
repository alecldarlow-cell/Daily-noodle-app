# App Store listing (what goes in App Store Connect)

Everything App Store Connect asks for, ready to paste, drafted on 28 Nov 2026 (#216) from
`docs/play-listing.md`, the code and the privacy page. Nothing here is live yet: the app isn't on
the App Store. Check every answer against what the app does on the day you submit, and against
https://dailynoodle.co.uk/privacy.html; the App Privacy answers must change whenever that page
does. Tracker: #218.

**26 Dec 2026:** Alec's Apple Developer membership is active (individual, Team ID `49AYY8C3NP`), so
the App Store shows his own name as the seller. Copy below brought up to date: ten dailies since
Tumbler joined on 21 Dec, and no puzzle count in the words (his 4 Dec rule).

## Before the first submission

- **#188 in-app account deletion** and **#215 the sign-in code** are both live (28 Nov 2026), as
  Apple's deletion rule and the review notes below need.
- **Sign in with Apple** is not needed: Apple asks for it only when an app offers a third-party
  or social login. Daily Noodle's sign-in is email only.
- **Macs and Apple Vision Pro:** App Store Connect also offers iPhone apps on Apple silicon Macs
  and Vision Pro ("Designed for iPhone") unless you untick them under Pricing and Availability.
  The app has only been checked on iPhone, so untick both for the first release.
- **Export compliance** is already answered by the build (`ios.config.usesNonExemptEncryption:
false` in `app.json`), so App Store Connect won't ask.

## Product page

**Name** (30 max): `Daily Noodle: Daily Puzzles` (the Play title). App Store names must be unique;
if it's taken, `Daily Noodle` or `The Daily Noodle`.

**Subtitle** (30 max): `Mini crossword, sudoku & more`

**Keywords** (100 max, commas, no spaces; words already in the name and subtitle count without
being repeated here):

> word,logic,brain,minesweeper,trivia,geography,quiz,maths,streak,league,mines,groups,teaser,anagram

**Promotional text** (170 max; can change at any time without a new version):

> Fresh puzzles every morning. Build streaks and race friends in private leagues. No adverts.

**Description** (4,000 max; changes need a new version). The Play description with Tumbler added and
the count taken out:

> A mini crossword, a Sudoku with a maths twist, Minesweeper played with logic, a word-groups puzzle, a geography quiz and more: short brain teasers in one free app. New every morning, in British English, with no adverts and no account needed. Each puzzle takes a few minutes, so they fit a coffee break, a commute or the wait for the kettle.
>
> Word games, logic puzzles, number puzzles and trivia, all in one daily habit.
>
> TODAY'S PUZZLES
> • Mini – a mini crossword small enough for a coffee break.
> • Doku – a crossword with no clues. Place every letter so each line spells a word.
> • Sweep – Minesweeper. Find the mines with logic alone.
> • Path – a number logic puzzle. Draw one unbroken trail from 1 to 36.
> • Link – a word-groups puzzle. Sixteen words, four hidden groups. Watch out for the tiles that bluff.
> • Tangle – a timed word game. Find as many words as you can before the clock runs out.
> • Borders – a geography quiz. Name the country from its outline.
> • Reckon – a trivia and estimation game. Guesstimate ten numbers – the closer you get, the more you score.
> • Tally – Sudoku with a maths twist. Make every cage hit its number.
> • Tumbler – a word puzzle on four wheels of letters. Give them a spin and close in on today's word.
>
> PLAY WITH FRIENDS
> Start a private league for family, friends or colleagues and see everyone's results on a daily board, with gold, silver and bronze for the top three. Share your result with one tap. It's built for the group chat.
>
> KEEP YOUR STREAK
> Every puzzle keeps its own streak, and the finish page shows your personal bests and milestones. Missed a day? Past puzzles wait in the archive.
>
> FREE, WITH NO ADVERTS
> No adverts and no account needed to play. Sign in with your email if you'd like your results and streaks on every phone and on dailynoodle.co.uk.
>
> Sound, vibration and animations can each be switched off in Account.

**Category:** Games, with Puzzle and Word as the game subcategories. Not the Kids category: the
app isn't built for under-13s (Play's target audience is 13 and over too).

**Support URL:** https://dailynoodle.co.uk (contact address on the privacy page).
**Marketing URL:** https://dailynoodle.co.uk. **Privacy policy URL:**
https://dailynoodle.co.uk/privacy.html.

**Copyright:** `2026` and your name as it appears on the Apple Developer account.

**Price:** Free. No in-app purchases. **Availability:** the same countries as Play (check Play
Console's list).

## Screenshots

- iPhone 6.9-inch display, portrait, 1320 × 2868 px: 3 to 10 of them. App Store Connect scales
  them down for smaller iPhones. No iPad screenshots: the app is iPhone only
  (`ios.supportsTablet: false`).
- Ready to upload, 1320 × 2868, framed like the Play set (house green, Archivo ExtraBold caption,
  the screen as a rounded card), in order: `store/screenshots/appstore-1-today`, `-2-mini`,
  `-3-leagues`, `-4-archive`, each `-dark.png` (to match the Play set) or `-light.png`. Captions
  reuse the Play set's: "New puzzles, fresh every morning"; "Beat your time. Keep your
  streak."; "Race your friends in a private league"; "Missed a day? It's in the archive".
- They're from a fresh install on the iOS simulator (`.github/workflows/ios-simulator.yml`,
  28 Nov 2026), so nothing is solved and there are no streaks. Richer scenes like the Play set's
  (solve times, a streak, a league board) can be captured from TestFlight on a played phone later.
  Raw captures come from the run's `ios-results` artifact (`store-light`, `store-dark`).
- Screenshots must show the app as it runs on iPhone: never the Play set's Android captures.

## App Privacy ("nutrition label")

From the privacy page and the Play Data safety table. No tracking: nothing is used to track people
across other companies' apps or websites, there's no advertising, and nothing is sold. Supabase
is our processor.

Data collected, as App Store Connect groups it:

- **Contact info › Email address.** Only when a player signs in. Purpose: App functionality
  (sign-in and sync). Linked to the user: yes.
- **User content › Gameplay content.** A signed-in player's synced saves, streaks and stars.
  Purpose: App functionality. Linked: yes.
- **User content › Other user content.** A league nickname and puzzle results, shown to that
  league's members, only if the player joins a league. Purpose: App functionality. Linked: yes
  (to the league code, and to the account if signed in).
- **Identifiers › Device ID.** The random visit code (not the advertising identifier; the app
  never asks for it). Purpose: Analytics. Linked: no.
- **Identifiers › User ID.** The random league code, only if the player joins a league. Purpose:
  App functionality. Linked: yes.
- **Usage data › Product interaction.** Each puzzle's open, start, finish, time, checks and hints,
  and anonymous Lab votes (one per device per trial puzzle). Purpose: Analytics. Linked: no.
  Stopped by the privacy page's "Don't record my visits" switch.
- **Diagnostics › Crash data and Other diagnostic data.** The app's crash and save notes
  (`insights.app_errors`, kept 90 days; what broke, never who). Purpose: App functionality and
  Analytics. Linked: no. Stopped by the same switch.

Not collected: location, contacts, photos, files, messages, browsing or search history, health,
financial info, purchases, sensitive info.

Check against the privacy page before submitting: the Lab votes line, and whether rewards (stars)
sync for signed-in players by then.

## Age rating questionnaire

Answer for what's in the app on the day:

- **Content descriptors:** None for all of them (violence, horror, profanity, mature or suggestive
  themes, sexual content, drugs, alcohol and tobacco, medical information, simulated gambling,
  gambling, loot boxes).
- **Contests:** None. Leagues show gold, silver and bronze for the day's top three, with no
  prizes; check Apple's definition on the day.
- **Unrestricted web access:** No. The app's web views only open dailynoodle.co.uk pages (how to
  play, privacy, the board); every other link goes to the phone's browser
  (`src/shared/webview/navigation.ts`).
- **User-generated content and social features:** Yes, limited. League members see each other's
  nicknames and results. There are no profiles, messages, feeds, followers or photos. League
  rules must be ticked before joining; players can Report and Hide others.
- **Messaging and chat:** No. **Advertising:** No. **Age assurance or parental controls:** No.

Expect the lowest or a low band. If it comes out higher, re-check the user-generated content
answers.

## App Review information

**Sign-in required:** No; all puzzles play without an account. Leave the demo account fields empty
and explain in the notes.

**Notes** (paste; assumes #188 and #215 are in the build):

> Daily Noodle is a free set of daily puzzles: no adverts, no purchases, no tracking. Every puzzle
> plays without an account. Signing in is optional: it syncs results and streaks across devices
> and is needed only for Leagues.
>
> To sign in: open Account, enter any email address you can read and tap "Email me a sign-in
> link", then type the 8-digit code from the email into the app (or tap the link in the email on
> this iPhone). There is no password.
>
> To try Leagues after signing in: Leagues › Start a league, then play any puzzle on Today; the
> result appears on the league's board.
>
> To delete an account: sign in, then Account › Help & privacy › Delete my account, and confirm.

**Contact:** your name, contact@dailynoodle.co.uk and a phone number Apple can reach.

## EU Digital Services Act

App Store Connect asks whether you're a trader before the app can be offered in the EU. A free
hobby app with no income is likely non-trader. If you declare trader status (for example once it
starts charging), Apple shows your address, phone and email on the EU product page.

## Content rights

"Does your app contain, show, or access third-party content?" Yes: fonts, word lists and map
outlines, used under their licences (Account › Open-source licences, `THIRD-PARTY-NOTICES.md`). You
hold the rights to use them.
