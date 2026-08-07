# Mesocycle — 14-Day Log

A single-page training log for a 14-day microcycle. Installs as an offline PWA;
data lives in `localStorage` on the device, exported as CSV or JSON on demand.

## Files

| File | Why it exists |
| --- | --- |
| `index.html` | The whole app — markup, styles, program definition, logic. |
| `manifest.json` | Makes Chrome offer a real install instead of a bookmark. |
| `sw.js` | Precaches the shell so it opens with no signal. |
| `icon-*.png` | Home-screen icons; the `maskable` one is inset for Android's circle crop. |

## Deploy

Any static host works. On GitHub Pages, from **Settings → Pages**, serve the
`main` branch from `/ (root)`.

## After changing a shipped file

Bump `VERSION` in `sw.js`. It names the cache, and the old one is dropped on
activate — without a bump, phones keep serving the copy they already have.

## Local check

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

The service worker only registers over http/https, so opening `index.html`
straight off disk gives you the app without offline caching.
