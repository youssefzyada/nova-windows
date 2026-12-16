# NOVA Desktop v27.13 — Studio Edition

A browser-based desktop environment with a NOVA Control Hub and command palette. Extract the ZIP, keep the files together, and open `index.html` in a modern browser. For best compatibility, run a local server from this folder:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## New in v27.13
- Click **NOVA** in the taskbar to open Control Hub.
- Press `Ctrl/⌘ + K` to search and launch apps, find virtual files, or calculate simple expressions.
- Press `Ctrl/⌘ + Shift + N` to open Control Hub.
- Press `Esc` to close an overlay.

NOVA is a browser-based desktop simulator, not a replacement for Windows. Its virtual files are stored in browser storage. Browser security does not expose host CPU usage, Windows processes, or per-process memory. The Hub labels browser-only metrics and unavailable values honestly.

## Install / offline use
For install and offline-shell support, serve NOVA from `localhost` or HTTPS (service workers are not available from a plain `file://` page). After the first successful load, supported browsers can cache the NOVA shell and may offer an **Install NOVA** action in the Control Hub. Internet-backed services still require a connection.
