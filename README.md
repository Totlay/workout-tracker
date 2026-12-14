# Mesocycle — Training Log

A single-page training log that runs several programs side by side. Installs
on Android as an offline PWA, tracks PRs, and exports every logged set to a
spreadsheet.

**Live:** https://totlay.github.io/workout-tracker/

Your log lives in `localStorage` on the device that wrote it. Nothing is sent
anywhere, there is no account, and there is no sync between devices — the
repo being public exposes the app's source, never your data.

## Install on the phone

1. Open the live URL in Chrome.
2. **⋮ → Install app.** If the menu says *Install* rather than *Add to Home
   screen*, the manifest and icons were accepted and you are getting a real
   standalone app, not a bookmark.
3. Airplane-mode it once and launch from the icon to confirm the cache took.

## Getting the data into Google Sheets

The **Export CSV** button at the bottom of the app writes one row per set:

```
date, weekday, program, cycle, cycle_day, day_title, exercise, is_main_lift,
set, weight, unit, reps, est_1rm, notes
```

For a weekly program `cycle` is the week of the block and `cycle_day` the
weekday (Monday = 1).

Rows are ordered by date, `est_1rm` is Epley (`weight × (1 + reps ÷ 30)`), and
notes containing commas are quoted properly. In Sheets: **File → Import →
Upload**. If a download is ever refused by the host, **Copy to clipboard** in
the same dialog gives you the identical text to paste into a blank sheet.

**Backup JSON** next to it is the complete state — sets, notes, and the cycle
anchor — and **Restore** rebuilds it exactly. That is also how you move a log
between origins, since each origin has its own storage.

## Programs

`PROGRAMS` in `index.html` holds every program. Each has a schedule kind:

| Kind | Position | Example |
| --- | --- | --- |
| `cycle14` | Day 1–14, counted from the cycle anchor in Setup | Summer 2026 |
| `weekly` | Weekday, `days[0]` = Monday | LiftBJJ 1 |

Which program a date runs is decided by the **timeline** (`S.blocks`): each
block starts on a date and runs until the next one. Setup edits the start
dates. A session stores the program it was logged under, and that stored value
always wins, so moving a start date never relabels days already logged. The
program chip in the header overrides a single date.

"Last" on each set row compares like with like: the same program and the same
slot (cycle day, or weekday). When there is no such session yet, as in the
first week of a new program, it falls back to the most recent session of that
exercise on any day. The card then says *Last (other day)* and hides *Repeat
last*.

A slot with `alts` (the back-extension slot: hip hinge or lumbar) shows a
toggle. The chosen variant is the name the sets are logged under, so each
variant keeps its own PRs. Switching moves any sets already typed that day.

Exercise names are shared across programs wherever it is the same lift
(`Pullups`, `Squat`, `Bench Press`, …), so PRs and history carry across.

## Readiness inputs (schema 5)

Small, optional inputs the analysis needs. Anything skipped reaches the
analysis as unknown rather than guessed.

| Input | Where | Stored |
| --- | --- | --- |
| Morning bodyweight, with 7-day average | Bar at the top of every Lift day | `S.bw[date]` |
| RPE per set | Third field in each set row | `set.rpe` |
| Form broke on a set | Tap the set number on squat cards (`form:true`) | `set.clean = false` |
| Single-leg | Toggle on hip and calf machine cards (`uni:true`) | `session.uni[exercise]` |
| Session start time | Stamped automatically on the first set logged *today* (never for back-filled days) | `session.t` |
| Logged as another day | Program chip → "Log … as": a moved session takes that day's targets and "last" | `session.slot` (weekly programs) |
| Weekly check-in | Card on Sunday (Monday catch-up): sleep, protein, stress, worst warm-up pain for elbow, shoulder and lower back | `S.checkins[monday]` |
| Mid-week pain | **Note pain** button; pre-fills Sunday's card | `S.checkins[monday]` + `pain_log` |
| Change log | Auto (day moved, program override, block start) plus **Log change** | `S.changelog[]` |
| BJJ class start | Time field in a journal entry, pre-filled from the program (`matTime`) | `entry.start` |

The CSV gains `rpe, clean, single_leg, bodyweight` at the **end**, so older
imports keep their column positions.

## Analysis (computed in the app)

Everything numeric is deterministic and offline; the AI layer only ever reads
a summary of it.

- **e1RM** = load × (1 + (reps + RIR) ÷ 30), with RIR = 10 − RPE when RPE is
  logged (plain Epley otherwise). Sets marked "form broke" don't count.
  **Pull-ups use effective load** = bodyweight + belt, with bodyweight taken
  from that day or the nearest logged day within ±3 days. With no bodyweight
  there is no pull-up e1RM; it never assumes a weight. The chart falls back to
  belt-only, labelled as such.
- **Trend**: least-squares slope over the last 28 days (≥3 sessions),
  reported per 4 weeks, plus the 4-week mean. Pull-ups also draw a target-pace
  line (+1.25 kg / 4 wk).
- **Charts**: inline SVG, one series each, trend line and dashed target
  labelled directly, a crosshair tooltip (pointer, or arrow keys when focused)
  and a table view.
- **Calculators on the cards** (LiftBJJ 1):
  - Sat pull-up back-offs: 0.92 to 0.90 × (BW + top belt) − BW, to 0.5 kg.
  - Thu bench back-offs: 0.9 × top, to 1.25 kg.
  - Thu speed pull-ups: 0.725 × 4-week effective e1RM − BW.
- **Progression badges** judge the last same-day session (`PROGRESSION` table):
  - Tue pull-ups / Tue bench: all sets 8 @ ≤ 8 → +1.25 / +2.5.
  - Wed squat: 4×5 clean @ ≤ 7.5 → +2.5.
  - Fri squat: all sets 8 @ ≤ 7.5 → +2.5.
  - Thu bench / Sat pull-ups: top set 5 @ ≤ 8 → +2.5 / +1.25.
  - Sat pull-ups also flag a top set under 4 reps.
  - Accessories step up when every set reaches the top of the rep range.
  - Missing RPE still passes on reps, but is marked unconfirmed.
- **Weekly sets per muscle** (direct 1, indirect ½) from `MUSCLES`. Both
  back-extension variants count toward the same muscles.
- **Load**: lifting = hard sets × RPE (7.5 when unlogged); mats = minutes ×
  session RPE. Ratio = last 7 days ÷ 4-week weekly average (total and mat).
- **Flags**:
  - Two sessions in a row more than 5% under the prior 4-week mean.
  - Saturday pull-up top set under 4 reps in 2 of the last 3 Saturdays.
  - A joint ≥ 3/10 two check-in weeks running.
  - Load ratio ≥ 1.5.

## Codex (the BJJ tree)

The **Codex** tab is a nested map of positions that grows with what you learn.

- **Nodes** (`S.tree.nodes`) are situations: Mount, then *Hip-pressure mount*
  under it, and so on, nested by `parent` as deep as you like. The root shows
  Standing, then the same positions in a **Top** and a **Bottom** column: one
  node, two views.
- Each node holds **options for both sides** ("as top", "as bottom"). An
  option that **leads to** another node (with the side you end up on) is a
  technique, an arrow between positions. A node page lists its *Leads to*
  and *Ways in*. **Flip** swaps which side comes first.
- **Mastery 0–4** for nodes and options: Unseen, Shown, Drilling, Hits in
  rolling, Reliable. Badges in stone, iron, bronze, gold and radiant
  (`tree/badges/<emblem>-<tier>.svg`, generated by `tools/badges.py`).
  Variants wear their family's emblem.
- **Editing** works entirely on the phone and offline: add a position, a
  variant or an option; rename; move (no cycles); delete with **Undo**.
  There's also search and per-node notes. Tree edits redraw only this tab.
- Schema 7 adds `S.tree`. Schema 8 merges in the **fundamentals map** (`SEED_NODES`,
  `SEED_EDGES`): 24 positions with map coordinates and 44 typed techniques.
  The basics start at Shown and the rest is locked. `mergeSeed()` goes by id
  and never overwrites or duplicates anything you've changed. The tree is
  part of Backup JSON and the automatic backups.
- **Map view** (List | Map): [Cytoscape.js](https://js.cytoscape.org) 3.35.1
  plus `cytoscape-edgehandles`, vendored **unminified** in
  `vendor/cytoscape-bundle.js` so it can be patched if ever needed (MIT,
  licences alongside). The map is only a view of `S.tree`.
  - **View:** tap a badge to open it, tap an arrow to edit it, pinch to zoom.
  - **Move:** drag badges to arrange; `x`/`y` are saved.
  - **Connect:** drag from one badge to another to create a technique.
  - Arrows are coloured by type (pass, sweep, escape, transition, takedown,
    control), and ▲ marks top's moves, ▼ bottom's. Locked techniques are
    dashed. Glow (underlay) grows by tier. Submissions show as **⚔ n/m** on
    their position instead of lines to Finish.
  - **Fog of war:** unlocked positions show. A position at **Drilling** or above
    reveals its variants and the positions its techniques lead to, as dim
    frontier. **Show all** lifts the fog.

## Coach (AI judgement on the computed numbers)

The **Coach** panel at the top of the Analysis tab sends a compact summary of
the numbers above to the "deep" model (default `gemini-4-carbon` on Vertex).
The model picks from fixed action types and never sets a load.

| Mode | When | Needs |
| --- | --- | --- |
| Weekly check | Any time | 3+ lifting sessions in the last 7 days |
| 4-week audit | Monthly | 3 weeks of LiftBJJ 1 |
| Flag triage | When a flag fires | A flag not triaged in the last 10 days |

- Payloads (`payloadWeekly`, `payloadAudit`, `payloadTriage`) carry role
  keys (`d6:Pullups` = Saturday pull-ups), effective-load pull-ups, RPE drift,
  combined back-extension sets, check-ins, the lift→BJJ buffer and
  structured journal problems. Nothing raw, never a key.
- `validateActions()` checks every returned action against the program rules
  (e.g. no Saturday bench slot unless bench has truly stalled, no BJJ ramp at a
  load ratio ≥ 1.25 or with a joint ≥ 3/10) and marks the ones that break them.
- **Keep it slim.** The first version (long rule list, "cite every field", a
  five-goal form) made Carbon think through its whole 16k budget at high
  and time out at medium. The slim prompt at **low** thinking answers in about
  10–20 s with zero thinking tokens and passes all six live-eval cases
  (`tests/eval-coach.js`). Requests stop after 3 minutes.

## Tests

`tests/` holds headless suites (jsdom). Set up once: `cd tests && npm i`.

```sh
node core.js     ../index.html ../private/<backup>.json   # programs, migrations, journal, PRs, inputs, CSV
node analysis.js ../index.html ../private/<backup>.json   # e1RM, trends, calculators, badges, flags, charts
node ai.js       ../index.html ../private/<backup>.json   # Vertex, AI Studio, Claude against mocked endpoints
node coach.js    ../index.html ../private/<backup>.json   # coach payloads, gates, rule check, UI (mocked)
node backups.js  ../index.html ../private/<backup>.json   # automatic backups: when, dedupe, cap, quota, restore
node tree.js     ../index.html ../private/<backup>.json   # codex: seed, nesting, options, links, undo, search, Setup access
GK=<vertex key> node eval-coach.js ../index.html ../vendor/google-genai.js gemini-4-carbon   # live, costs a little
```

## Tabs

Three pages in a horizontal scroll-snap strip: **Lift · BJJ · Analysis**.
Swipe between them or tap the bottom bar. Each page scrolls on its own, so
every tab keeps its place.

## BJJ journal

`S.journal` is a flat list of mat sessions, kept apart from lifting sessions
so a day can hold both and doubles can hold two:

```
{ id, date, type, min, rpe, text, created, updated }
```

Load is `min × rpe` (session-RPE, arbitrary units). The class type is
guessed from the program day (`matType`: Mon No-Gi, Wed Gi, Sun Open Mat).
`text` is the raw entry and nothing but you ever rewrites it. An entry opened
and closed with nothing typed is dropped. Mat days on the Lift tab open the
day's entry directly.

## AI: structuring the journal and analysis

Optional, using your own API key. Setup picks the provider and, for Gemini,
the model per task: **entries** (structuring one journal entry) and **deep**
(game reviews, later the lift analysis).

| Button | What it sends | What comes back |
| --- | --- | --- |
| **Structure with …** (in an entry) | That entry's text, class, minutes, RPE, date | Summary, techniques, what worked, problems, takeaways, next focus, questions, all as JSON tied to a fixed list of positions |
| **Run game review** (BJJ tab) | Up to 40 entries from the last six weeks, raw text plus any structured version | Overview, recurring problems with dates, strengths, 1–3 focus areas with drills, questions for a coach |

| | Gemini (Vertex), default | Gemini (AI Studio) | Claude |
| --- | --- | --- | --- |
| Default models | entries `gemini-3.8-flash`, deep `gemini-4-carbon` | `gemini-3.8-flash` for both | `claude-opus-5-5` |
| Choosable | Flash, Hydrogen, Neon, Carbon | same list (non-Flash need a prepaid project) | — |
| SDK (vendored, official) | `@google/genai` 3.7.0, Vertex mode | `@google/genai` 3.7.0 | `@anthropic-ai/sdk` 1.17.0 |
| Call | `models.generateContent`, `responseJsonSchema`, `thinkingConfig.thinkingLevel` | Interactions API, `response_format` schema, `store: false` | Messages API, `output_config.format`, `fallbacks: "default"` |
| Billing | Google Cloud billing account (credits first); not used for training | Free tier: Flash, may be used to improve Google's products. Paid tiers are prepaid in AI Studio. | Anthropic account |
| Key | Cloud console → Gemini Platform → API keys (an auth key bound to a service account with **Agent Platform User**) | `aistudio.google.com/apikey` | `console.anthropic.com` |

- Every call goes through `callAI({ task, system, user, schema, effort, maxTokens })`.
  Effort is `low`/`medium`/`high` (entry: medium, deep: high). Output
  budget defaults to 16k tokens because thinking counts against it; you pay
  only for tokens used.
- Vertex has no Interactions API (it returns 404 there), hence `generateContent`.
  Blocked prompts (`promptFeedback.blockReason`) and safety finishes count as
  refusals, and `MAX_TOKENS` as a cut-off.
- Keys live in their own `localStorage` slots (`mesocycle.key.vertex`,
  `mesocycle.key.gemini`, `mesocycle.apikey`). Provider and models live in
  `mesocycle.aiprovider` and `mesocycle.aimodels.<provider>`. None of it is in
  app state, so it is never in a backup, an export or this repo.
- Results are stored next to the raw text (`entry.ai`, `S.reviews`, last 5)
  and never replace it.
- Position counts over the last 30 days are computed locally; no API call.

To rebuild a bundle: `npm i <package> esbuild`, then
`npx esbuild entry.js --bundle --minify --keep-names --platform=browser --format=iife --global-name=<GoogleGenAISDK|AnthropicSDK> --outfile=vendor/<file>.js`,
where `entry.js` re-exports `GoogleGenAI` (or the default `Anthropic`).

## Records

Both records on a card, and every line on the PR Board, are buttons: tapping
one opens the date it was set, scrolls to the exercise and flashes the exact
set. Every exercise with logged sets on a date is shown even if the day's
program does not list it, so a record always has a set to land on.

## Files

| File | Why it exists |
| --- | --- |
| `index.html` | The whole app — markup, styles, program definition, logic. |
| `manifest.json` | Makes Chrome offer a real install instead of a bookmark. |
| `sw.js` | Precaches the shell so it opens with no signal. |
| `icon-*.png` | Home-screen icons; the `maskable` one is inset for Android's circle crop. |
| `vendor/google-genai.js`, `vendor/anthropic-sdk.js` | The Gemini and Anthropic SDKs, one browser file each, licences alongside. |

## Adding features without losing data

Logged sets are keyed by **date and exercise name**, deliberately independent
of `PROGRAM`. So most changes are already free — adding a day, adding an
exercise to a day, changing a set count, retitling a day. Nothing stored has
to change, and `exercisesForDate()` still surfaces anything logged under a
name the program no longer lists.

Two changes are not free, and both go through a migration:

- **Renaming an exercise.** History stays under the old key, so PRs and the
  "last session" progression chain silently split in two. `renameExercise()`
  folds one into the other, merging where both exist on a date.
- **Changing the shape of a session object.**

To ship either: bump `SCHEMA`, add a function to `MIGRATIONS` under the
version it upgrades *from*, and never delete an old one — a phone can sit on
a cached build for months and arrive needing the whole chain. Restored
backups run the same path, so an old export is upgraded on the way in.

Three guards protect the data underneath:

| Situation | Behaviour |
| --- | --- |
| Stored data is newer than the running build (stale cached app) | Read-only, banner shown, writes refused |
| Stored JSON will not parse | Quarantined to `mesocycle.v1.corrupt`, never overwritten |
| Another tab wrote since this one loaded | This tab adopts it; a stale tab never flushes over a fresh write on unload |

### Automatic backups

On every launch, before anything reads or upgrades the log, `autoSnapshot()`
copies its exact stored bytes into a separate slot (`mesocycle.snapshots`):
always **before a schema upgrade**, otherwise **once a day**. The app also
takes a copy before **Erase all data** and before any restore. The last 5 are
kept, an identical copy is never stored twice, and a full storage quota drops
the oldest copy instead of failing. **Backup JSON → Automatic backups on this
phone** lists them with a Restore button; restoring saves the current state
first, so it can be undone. Copies are never part of the app state or the
JSON export.

They protect against a bad update. They do **not** survive a lost phone or
cleared browser data, so download a JSON now and then for that.

### Why JSON, not CSV round-trip

**Backup JSON → Restore** is the real safety net; CSV is export-only, for
analysis. CSV is lossy — it drops the cycle anchor and the unit, cannot
represent a session with notes but no sets, and re-parsing exercise names
back into keys is exactly where a rename bug would bite hardest. The JSON
backup is the complete state, byte for byte, and restores to the same thing
it came from.

## How offline works

`sw.js` precaches the shell files (and the vendored SDKs) on install and serves **cache first** —
offline is the normal case, not the fallback. A background refetch refreshes
each file when there *is* a network, so the next launch is current. Navigations
fall back to the cached page, so a cold deep link still opens.

The registration is guarded to `http(s)` only. Opening `index.html` straight
off disk still runs the app; it just skips the caching layer, since service
workers cannot register on `file://`.

### After changing a shipped file

Bump `VERSION` in `sw.js`. It names the cache and the old one is dropped on
activate — without a bump, installed phones keep serving the copy they already
have, and your change never arrives.

## Deploy

GitHub Pages serves `main` from `/ (root)`; pushing to `main` republishes.
Pages requires a public repo on a free account. Any static host works — the
paths are all relative, so it runs from a subdirectory or a domain root alike.

## Local check

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

## Notes on two fixed bugs

Worth knowing, because both failed *silently* and could recur:

- **Downloads in a sandboxed frame are blocked without throwing.** The anchor
  trick returns normally while nothing is saved, so the export reported
  success and produced no file. `download()` now prefers a host-provided save
  prompt where one exists, falls back to `.txt` when `.csv` is not an allowed
  extension, and distinguishes *declined* from *blocked*.
- **A missing `<meta charset>`** left every em-dash and `·` in the program as
  mojibake on any host that omits the header. GitHub Pages happens to send
  `charset=utf-8`; not every host does, and the file should not depend on it.
