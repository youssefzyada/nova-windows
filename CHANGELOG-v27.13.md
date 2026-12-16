# NOVA Desktop v27.13 — Studio Edition

## New experience layer
- Added NOVA Control Hub with a live Cairo-independent local clock/date display, quick app launch, open-window count, session uptime, browser-reported JavaScript heap (when available), and online/offline status.
- Added a command palette with app search, virtual-file search, and safe numeric calculations.
- Added keyboard shortcuts: `Ctrl/⌘ + K` opens the command palette; `Ctrl/⌘ + Shift + N` opens NOVA Control Hub; `Esc` closes the active overlay.
- Added a branded NOVA taskbar launcher and responsive glass/blue visual styling.
- Implemented as an additive layer; existing desktop apps, virtual file system, and settings remain intact.

## Accuracy notes
- Memory is reported only when the browser exposes `performance.memory`; otherwise it displays N/A.
- Online status means the browser reports a network connection, not that every internet service is reachable.
- Session uptime starts when this page session loads and is not the computer's total uptime.
- Added installable web-app metadata and a service worker that caches the local NOVA shell for repeat/offline launches on supported localhost/HTTPS origins.
- Added an install action when the browser exposes its PWA installation prompt.
