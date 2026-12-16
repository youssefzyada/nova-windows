# NOVA Desktop v27.14 — delivery notes

## Files added
- `nova-ultimate.js` — search system, launcher glyph, file-explorer tools, recents/history.
- `nova-ultimate.css` — search panel, launcher glyph, explorer toolbar, desktop polish.
- `CHANGELOG-v27.14.md`, `NOVA-v27.14-NOTES.md` — this documentation.

## Files modified
- `index.html` — version stamps 27.14, loads the two new files, Ultimate CSS last in `<head>`.
- `apps.js` — Settings: five new pages (Storage, Network, Bluetooth, Accounts, Privacy) + nav entries.
- `service-worker.js` — `CACHE_NAME` → `nova-desktop-shell-v27.14`, new files added to the precache.

## Bugs fixed in this release
- The Start button said START and carried the old label; it now shows an original glyph.
- Search only looked at app names; it now indexes files, settings, tools, commands and history.
- Explorer had no in-folder search, no sorting, no list view and no copy/paste; all four exist now.
- Settings had no storage, network, Bluetooth, account or privacy information at all.

## Known limitations (tested honestly)
- A web page cannot read the host drive, CPU or per-process memory. Storage shows the browser's
  quota for this site, and Task Manager keeps saying "unavailable" instead of inventing numbers.
- Bluetooth: the page can only report whether the browser exposes `navigator.bluetooth`; it cannot
  pair devices or change system settings.
- Search typo tolerance is one edit distance on words of 4+ characters; longer typos are not caught.
- Offline: the app shell is cached by the service worker; the weather widget and any web page you
  open in the Browser app still need a connection.
- Tested in Chromium (desktop and iPhone-sized viewports). Firefox and Safari were not exercised.

## Run it locally
Unzip, keep all files together, open `index.html` — or, for the service worker, run
`python3 -m http.server 8000` in the folder and open `http://localhost:8000`.
