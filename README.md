# Mesocycle — 14-Day Log

A single-page training log for a 14-day microcycle. Installs on Android as an
offline PWA, tracks PRs, and exports every logged set to a spreadsheet.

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
date, weekday, cycle, cycle_day, day_title, exercise, is_main_lift,
set, weight, unit, reps, est_1rm, notes
```

Rows are ordered by date, `est_1rm` is Epley (`weight × (1 + reps ÷ 30)`), and
notes containing commas are quoted properly. In Sheets: **File → Import →
Upload**. If a download is ever refused by the host, **Copy to clipboard** in
the same dialog gives you the identical text to paste into a blank sheet.

**Backup JSON** next to it is the complete state — sets, notes, and the cycle
anchor — and **Restore** rebuilds it exactly. That is also how you move a log
between origins, since each origin has its own storage.

## Files

| File | Why it exists |
| --- | --- |
| `index.html` | The whole app — markup, styles, program definition, logic. |
| `manifest.json` | Makes Chrome offer a real install instead of a bookmark. |
| `sw.js` | Precaches the shell so it opens with no signal. |
| `icon-*.png` | Home-screen icons; the `maskable` one is inset for Android's circle crop. |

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

### Why JSON, not CSV round-trip

**Backup JSON → Restore** is the real safety net; CSV is export-only, for
analysis. CSV is lossy — it drops the cycle anchor and the unit, cannot
represent a session with notes but no sets, and re-parsing exercise names
back into keys is exactly where a rename bug would bite hardest. The JSON
backup is the complete state, byte for byte, and restores to the same thing
it came from.

## How offline works

`sw.js` precaches the six shell files on install and serves **cache first** —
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
