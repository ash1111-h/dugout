# Dugout — setup and launch guide

This package contains:

- `index.html` — the standalone game and email/password account interface.
- `supabase-schema.sql` — a combined, one-paste database setup script (tables, row-level security, and opt-in leaderboard function).
- `supabase-step1-tables-and-security.sql` and `supabase-step2-leaderboard-compact.sql` — the same SQL split into two scripts for staged setup.

The game can run as a guest without any account configuration. Email/password accounts, cloud saves, and the shared leaderboard become active after the Supabase steps below.

## 1. Create the backend project

1. Create a project in Supabase: <https://supabase.com/dashboard>.
2. Choose a strong database password and keep it private.
3. Open **SQL Editor**, create a new query, paste all of `supabase-schema.sql`, and run it.
4. Confirm that these tables exist under **Table Editor**: `dugout_profiles`, `dugout_daily_saves`, and `dugout_daily_results`.
5. Confirm the `dugout_leaderboard` function exists under **Database → Functions**.

The SQL enables Row Level Security, restricts each player to their own saved games and results, and only returns display names and scores from profiles that explicitly opt in. It does not expose email addresses or other players' Supabase account IDs through the leaderboard.

## 2. Enable email/password authentication

1. In Supabase, open **Authentication → Sign In / Providers** (the menu label may vary) and ensure Email is enabled.
2. Keep email confirmation enabled for real users. This makes new players verify their address before their first sign-in.
3. Open **Authentication → URL Configuration**.
4. After deploying the site, set **Site URL** to its final public URL.
5. Add the exact deployed URL to **Redirect URLs**. Also add your local development address if you test locally, such as `http://localhost:8000/**`.

Supabase sends confirmation and password-reset emails. Important for a public launch: Supabase's built-in SMTP service is not a general public mail sender. Current Supabase documentation says it only delivers to pre-authorized addresses associated with the project's team. Before inviting anyone outside that team, configure a custom SMTP provider under Authentication → SMTP Settings, then test confirmation and password-reset emails to an ordinary non-team address. See the official [custom SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp).

## 3. Connect Dugout to Supabase

Use the project's **publishable** key for the browser. Current Supabase guidance recommends the `sb_publishable_...` key for shipped browser code; legacy `anon` keys remain compatible for now but are being deprecated by the end of 2026. Never use the secret key in a web page.

1. In the Supabase dashboard, open **Settings → API Keys** or the project's **Connect** dialog.
2. Copy the **Project URL** shown for the project.
3. Copy the public **publishable key** (`sb_publishable_...`). If your project only shows the legacy `anon` key, that can work during migration, but prefer the publishable key for a new setup.
4. The current development build already contains the project's URL and public publishable key. If you deploy this exact build, do not replace them with placeholders. If you create a different Supabase project, replace only those two constants in `index.html` with that project's URL and public publishable key.
5. Confirm the URL is the project root (`https://odulayjarrfqaggemftw.supabase.co`), not the REST endpoint ending in `/rest/v1/`.

Only use the public browser key here. **Never paste a `sb_secret_...` key, `service_role` key, database password, SMTP password, or any other secret into the HTML or a public repository.** The publishable key is designed to be public; the SQL security policies are what restrict database access. Supabase's current documentation says the older `anon` / `service_role` key pair is being deprecated by the end of 2026, so use the publishable key for a new project.

## 4. Put the site online (GitHub Pages)

1. Sign in to GitHub and create a **public** repository named `dugout` (GitHub Pages on the free plan is simplest with a public repository).
2. Upload the package’s `index.html` file to the repository root.
3. Commit the file to the `main` branch.
4. Open the repository's **Settings → Pages**.
5. Under **Build and deployment**, choose **Deploy from a branch**, select `main`, choose `/ (root)`, and save.
6. Wait for GitHub Pages to publish the site. GitHub will show the public URL, usually `https://YOUR-USERNAME.github.io/dugout/`.
7. Copy that exact URL into Supabase **Authentication → URL Configuration** as both the Site URL and an allowed Redirect URL. Save.
8. The app sends that URL as the confirmation and password-reset redirect. If you customize Supabase email templates, make sure they honor the redirect destination (Supabase documents using `{{ .RedirectTo }}` where appropriate).
9. Open the published URL over HTTPS. Test the game as a guest first, then create a test account.

Alternative: use Netlify's static-site deploy flow. Upload the package folder containing the configured `index.html`; then set the Netlify URL as the Supabase Site URL and Redirect URL.

## 5. Test before sharing

- Create an account using an email address you can access. Complete the confirmation email.
- Sign in and check that the account label changes.
- Finish today's puzzle. Refresh the page and make sure the result remains.
- Open Dugout in another browser or device, sign in to the same account, and verify today's progress and stats appear.
- Sign out. Confirm guest play works and the guest save is separate from the signed-in save.
- Test the password-reset link and set a new password.
- In Account, change the display name and check **Show my display name and scores on the public leaderboard**. Save. Confirm the name appears in the board. Uncheck it and save; it should disappear from public results.
- Try a separate guest browser. It should be able to play without an account and should not see private saves.

Use a nickname on the public leaderboard rather than your full name. Do not use a school name, phone number, home location, or other identifying detail. The signed-in community leaderboard reveals only that nickname and the scores you opt into sharing; it does not display email addresses or persistent account IDs.

## 5A. Optional roster refresh to Lahman 2025

The current embedded graph is still the original Lahman 2021.2 snapshot through 2020. The repository includes a migration builder at `tools/build_dugout_database.py`, but the migration has **not** been run on the live dataset yet.

1. Download the official SABR/Lahman 2025 CSV release from <https://sabr.org/lahman-database/>.
2. Extract `People.csv`, `Appearances.csv`, and `Teams.csv`. Optional files: `AllstarFull.csv`, `AwardsPlayers.csv`, and `HallOfFame.csv`.
3. Run from the repository folder:

   ```bash
   python tools/build_dugout_database.py index.html People.csv Appearances.csv Teams.csv --allstar AllstarFull.csv --awards AwardsPlayers.csv --hof HallOfFame.csv --output index-updated.html
   ```

4. The default import includes MLB historical major-league league IDs only (NA, NL, AA, UA, PL, FL, AL). Negro Leagues and other league records are excluded by default; only use `--include-other-leagues` if you intentionally want a broader, separately explained historical dataset.
5. Run the audit and graph/schedule checks against `index-updated.html`. Keep the original `index.html` and all 1,100 published daily puzzles unchanged until the migrated output passes the browser and puzzle regression tests.

The builder preserves existing player IDs, team-season indices, and the published schedule. It writes a separate output file and will refuse to overwrite the source HTML. It does not replace browser QA or the manual release steps.

## 5B. Latest migration results

The pinned 2025 data migration completed successfully in GitHub Actions. The MLB-only preview contains 21,227 unique players (+17,536), 3,264 team-seasons, 221 team labels, and data through 2025. All 1,100 published daily puzzles were preserved and checked to retain a 2–5-link standard route. The route distribution is 308 at 2 links, 463 at 3, 300 at 4, and 29 at 5.

- [Migration QA report](DUGOUT-2025-MIGRATION-RESULTS.md)
- [Download preview artifact](https://github.com/ash1111-h/dugout/actions/runs/44839480607/artifacts/14679912920)

The artifact contains `index-updated.html` and the CSV source files. It is not yet the committed `index.html`, and it has not been deployed to GitHub Pages. Keep `main` unchanged until browser, Supabase, and mobile acceptance tests pass.

## 6. Known limitations before a public launch

- **The player graph now uses the SABR Lahman 2025 database** (21,227 players, data through the 2025 season). The original 1,100 daily puzzles are all kept; some were moved later to make room for modern-era puzzles (see "Modern-era mix and tests" below and `DUGOUT-2025-MIGRATION-RESULTS.md`).
- **Leaderboard scores are client-reported.** Row Level Security prevents one player from editing another player's records and blocks future-dated rows, but it cannot prove that a player's browser really played the puzzle fairly. The leaderboard function returns up to 100 opted-in users per view. Do not advertise this as a cheat-proof competitive ranking. A true anti-cheat leaderboard requires server-side puzzle secrecy and result verification.
- **The game schedule and answer graph are embedded in the HTML.** A technically curious user can inspect them. Server-side puzzle delivery would be needed to hide answers.
- **Supabase configuration is required for accounts.** The current branch already contains a configured project URL and public publishable key, but the SQL scripts must be installed in that project. Live authentication, email delivery, SQL policy behavior, and cross-device sync must still be verified in the real project.
- **Unlimited statistics are currently stored locally per guest/account browser profile.** They persist on that browser but are not part of the Supabase cloud-sync tables, so they do not follow the account to a second device.
- **Custom email delivery is required before accepting signups from the general public.** Supabase's built-in SMTP service currently only sends to pre-authorized project-team addresses. Configure custom SMTP and test a non-team mailbox before sharing the signup page widely. Add a self-service account-deletion process before a broad public launch; this starter currently provides sign-in, sign-out, profile, and recovery, but not in-app account deletion.

## Current branch upgrades

- Completed-game rarity is calculated from the actual successful player sequence, not the example shortest route. Failed guesses are excluded; when the final successful player is adjacent to the target, the target is included as the last route node.
- Rarity combines player connectivity, the existing player fame score, number of shared team-seasons, and a capped route-length factor. It is an estimate based on the embedded graph, not a live popularity ranking.
- Unlimited played/win/loss totals, streaks, and guess distribution now persist in local storage, separated between guest and signed-in browser profiles. These stats are not cloud-synced.
- Added a keyboard skip link and explicit accessible naming/description for the player autocomplete input.

## Security notes

- The game never writes passwords to local storage.
- Guest data and each signed-in account use separate local-storage keys on a shared browser.
- The database stores each user's save and result rows under their own Supabase Auth user ID.
- Leaderboard visibility is opt-in and defaults to off. The leaderboard RPC returns an `is_self` flag rather than exposing other players' account UUIDs.
- Emails are used by Supabase Auth and are not returned by the leaderboard function.
- The browser contains only the public project key; never add a service-role secret.

## Attribution

The roster snapshot embedded in this version originated from Lahman Baseball Databank release 2021.2. Dugout's player selection and connection graph were packaged for this game. The source website should continue to credit the Lahman Baseball Databank and Sean Lahman. For a roster refresh, use SABR's official database release and retain its attribution/license notice: <https://sabr.org/lahman-database/>.


## Official documentation

- GitHub Pages quickstart: <https://docs.github.com/en/pages/quickstart>
- Supabase JavaScript library pinned in this build: `@supabase/supabase-js` 2.119.2 (the HTML uses a version-pinned CDN URL; npm lists 2.119.2 as the current published version as of this guide's review).
- Supabase JavaScript client releases: <https://github.com/supabase/supabase-js/releases>
- Supabase API keys and browser security: <https://supabase.com/docs/guides/getting-started/api-keys>
- Supabase email/password authentication: <https://supabase.com/docs/guides/auth/passwords>
- Supabase redirect URL configuration: <https://supabase.com/docs/guides/auth/redirect-urls>

## Modern-era mix and tests (Dugout 2.0)

- Unlimited and generated Daily puzzles draw from four era lanes (classic, historical, veteran active since 2020, and "recent debut" = first MLB appearance in 2020 or later; this is a games-based proxy, not an official rookie designation). Weights are `ERA_MIX` in `index.html`.
- The original 1,100 daily pairs are kept in `D.sch`. The Daily schedule starts on 2026-11-22 (puzzle #1). Days 1-4 and about a third of later days 1-1100 were swapped for modern-era pairs (`D.ovr`); the displaced originals play on days 1101-1512 (`D.ext`). Regenerate with `node tools/build_daily_overrides.js index.html 0.35`.
- Tests (Node 20+, no dependencies except Playwright for the browser test): `node tests/audit_db.js index.html origin/main`, `node tests/coverage_sim.js index.html 400 1100`, `node tests/browser_test.js` (needs `playwright` with Chromium installed). Results are in `DUGOUT-2.0-BRANCH-QA.md`.

## Dugout 3.0 additions

- **Familiarity score (`m`, 0-100)** per player, built from All-Star selections, major/minor awards, Hall of Fame and regular seasons (`familiarity()` in `tools/build_dugout_database.py`). Unlike career fame it can rate a young star.
- **Unlimited controls:** *Players* (Famous / Mixed / Deep cuts) sets how well known modern endpoints must be, and *Era* (Mixed / Pre-2000 / Since 2020) restricts the era. Mixed is the default; 2024+ debutants get a lower bar because they have had little time to earn awards.
- **Challenge links:** after any game, "Copy challenge link" gives `?c=<startId>.<targetId>`; opening it loads that exact pair. Invalid links are ignored and fall back to today's Daily.
- **Share image:** "Save image" makes a 1080x1080 PNG (uses the native share sheet where available, otherwise downloads).
- **Frozen live schedule:** `data/daily-schedule-v1.json` is the published Daily schedule; `tests/audit_db.js` fails if it differs from `main`. `tools/apply_schedule.py` writes it into rebuilt data.
- **CI:** `.github/workflows/dugout-checks.yml` rebuilds the data from the pinned pre-2.0 page (`d32596a`) and checks it matches `index.html` exactly, then runs syntax, audit, simulation and Playwright browser tests. `.github/workflows/offseason-refresh.yml` is a manual job that rebuilds from new Lahman CSVs and opens a draft PR.
- Compare pool/era settings with `node tests/pool_sim.js index.html 150`.

### Supabase hardening (3.0)
Verified against the live project with a rolled-back test transaction: inconsistent results and future dates are rejected, a finished daily result cannot be rewritten (first write wins), other users' rows cannot be written, the leaderboard returns opted-in players, and `dugout_delete_my_account()` removes a player's data and auth user. Limits: results are still reported by the browser (the server cannot replay a game), so a determined cheater can post a fake first result; "Prevent leaked passwords" must be switched on in the Supabase dashboard.


## Career Path
`career.html` is a second kind of game on the same data: a daily mystery player shown as a team-by-team career with the name hidden. You get six guesses. Each miss unlocks another clue: years with each team, then first and last season, then name length, initials and finally the first two letters of each name. Wrong guesses also say whether the answer debuted earlier or later. It has its own daily puzzle for baseball, football and basketball (puzzle #1 = 2026-11-23 like the other games), the same sport themes, a 60-day archive where played days are final, a spoiler-free share image and share text. Answers come from the 800 / 600 / 450 most famous MLB / NFL / NBA players with 3 to 12 career stops, in a fixed shuffled order (`mulberry32` seed per sport), so every device gets the same puzzle.

Data: `tools/build_career.py` writes `data/career/{mlb,nfl,nba}.json` (names of every player for the guess box, plus career stints for the answer pool); CI re-runs it and fails if the committed files differ. `node tests/career_test.js` plays full games on all three sports. **Limits:** results and streaks are saved on the device only (no cloud sync yet); the page fetches its data files, so it needs to be served over http(s) (GitHub Pages is fine, a `file://` open is not); stints inherit the source limits (basketball from 2017-18 lists only a player's final team each season, so mid-season trades can be missing, and football only covers 1999 on).

## Football and basketball (3.0)
`football.html` and `basketball.html` are the same game engine with different data, linked from a sport switcher on all three pages. They are generated from `index.html` by `tools/build_sports_pages.py` (every replacement is asserted), so a gameplay fix in the baseball page reaches all three after a rebuild.

- **Football**: nflverse rosters 1999–2025 (`tools/build_nfl.py` -> `data/sports/nfl.json`, 11,705 players). Fame comes from career regular-season stats (yards, TDs, sacks, interceptions, tackles) as a percentile; linemen, kickers and punters have no stats there and rank low as endpoints. Rosters are end-of-season snapshots, so a player traded mid-season may appear only for his final team. Pre-1999 careers are cut off.
- **Basketball**: seasons through 2016-17 from peasant98/TheNBACSV (Basketball-Reference), 2017-18 on from gabriel1200/site_Data tracking tables; fame from award history (MVP, All-NBA, DPOY, ROY and others), Win Shares and career length (`tools/build_nba.py` -> `data/sports/nba.json`, 3,865 players). **Limits:** the two sources have no shared player ID, so players are matched by name and age (a few people may be split or merged); from 2017-18 on only a player's final team each season is listed; players with fewer than one 20-game season are left out; ABA seasons are not covered.
- Daily puzzles for both start 2026-11-23 and are generated deterministically; stats and saves are stored per sport in the browser. Accounts, cloud saves and a per-sport leaderboard work on all three pages (baseball uses its original tables; football and basketball use `dugout_sport_*` tables). Each sport page has its own colour theme (navy for football, hardwood orange for basketball).
- Tests: `node tests/audit_sports.js`, `node tests/sport_sim.js <page>`, `node tests/sports_browser_test.js`. All run in CI.

### One account, three games (3.0)
- **Same day one everywhere.** Daily puzzle #1 is 2026-11-23 on all three pages. Baseball keeps its original calendar (so no puzzle changed date) and only its displayed number is shifted by one (`DAY_LABEL_SHIFT`).
- **One login.** The pages share one origin, so a single Supabase session is shared; the "My Dugout" panel (account menu) shows your record and streak for all three sports, and your most-used players for the current sport.
- **Most-used players (Immaculate-Grid style).** After you win a signed-in Daily, the middle players of your chain are recorded in `dugout_path_picks` (insert allowed only after a recorded win, max 6 per puzzle). After you finish a puzzle, `dugout_popular_picks` returns the most-used players that day, but only when at least 3 players have solved it (so one person's picks cannot be read off). Guests are shown a sign-in prompt. Results are client-reported, like the rest of the leaderboard data.
- Tests: `node tests/cloud_stub_test.js` drives the signed-in paths against a stubbed Supabase library; the SQL was tested in rolled-back transactions on the live project.

### Names and wording per sport
Baseball is **Dugout** ("Safe at home" / "Out at the plate"), football is **Huddle** ("Touchdown" / "Turnover", 🏈 on the share card) and basketball is **Fast Break** ("Bucket" / "Airball", 🏀). Each page has its own share-image palette and browser theme colour. The shared account panel is called "My games". These are set in `tools/build_sports_pages.py`. Visual polish (soft shadows, rounded controls, focus glow, win/loss result cards, reduced-motion and forced-colors support) lives in the shared stylesheet in `index.html`.

### Played days are final; share image shows your path
A day you already played on its own day (on this device, or on any device when signed in, because results sync) opens as an "Already played" result in the Puzzle menu instead of a fresh puzzle; only days you missed can be played from the menu, and those still don't count toward streaks. The saved share image now draws the route you actually took (successful guesses only, with the team-season each link shared). `node tests/locked_and_share_test.js` covers both. Limit: archive (missed-day) progress is still stored per device.

### Saved routes (3.1)
Every finished daily now stores the route you played (`days[date].g`, the same packed log as a saved game) next to its score, locally and in the account (`route jsonb` on `dugout_daily_results` and `dugout_sport_results`; first write wins, but an empty route can be filled in later). Opening a played day from the Puzzle menu shows the finished game exactly as you played it, with the share image, and it stays final. Results from before this change are filled in from the finished game still stored for today and yesterday, and from the account's saved games (done for the existing account when the column was added). A result with no route anywhere (a day older than that on a device that never synced) still shows the plain "Already played" view. `node tests/locked_and_share_test.js` and `node tests/cloud_stub_test.js` cover it, including a second device that gets the route from the account.
