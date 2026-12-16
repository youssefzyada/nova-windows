# NOVA Desktop v27.14 — Ultimate Search & Desktop Upgrade

Built on top of the live v27.13 codebase (not a rewrite). Every existing app, window, file and
setting keeps working; the new work is additive where that was safer, surgical where it had to be.

## 1. Search (new: `nova-ultimate.js`)
- One search surface for apps, files, folders, settings, system tools, commands, recent apps and
  past searches. Opens with **Ctrl/Cmd+K**, the taskbar search button, or the Start menu's search box.
- Real-time results while typing, grouped as **Best match / Applications / Files / Settings /
  System tools / Commands / Recent searches**.
- Ranking: exact → prefix → word start → substring → subsequence → one-typo tolerance, with a small
  boost for apps you opened recently. Case-insensitive, and Arabic queries are normalised
  (hamza/alef/yaa/taa-marbuta and diacritics) so `المتصفح` and `المتَصفح` both match.
- Arabic and English names for every app and setting.
- Matched text is highlighted; every row carries its icon, name, short description and category.
- Keyboard: ↑ ↓ move, Enter opens, Esc closes, Tab cycles. Empty state and "no results" state.
- Results are real: an app result opens that app's window, a file result opens the file, a setting
  result opens the Settings window on that page (reusing an open Settings window).

## 2. Launcher
- The taskbar no longer says **START**. It is a new independent glyph (three rounded tiles and a
  dot, drawn as SVG) with no NOVA mark and no NOVA name. Clicking it opens the existing app menu.

## 3. Settings (apps.js)
Five new pages that show only real, browser-reported values: **Storage**, **Network**,
**Bluetooth**, **Accounts**, **Privacy**. Storage lists NOVA's own file counts and the storage this
site is allowed to use; Network shows online state, connection type, downlink and RTT; Bluetooth
states honestly what a web page can and cannot do; Accounts has a working **Lock** button; Privacy
lists the `nova.*` keys held on this device and can clear search history.

## 4. File Explorer (additive wrapper)
- New toolbar: search inside the current folder, sort by name or date, grid/list switch, Paste.
- Context menu now includes Copy, Cut, Paste here, New folder, New text document, Rename, Delete and
  Properties (with real byte counts), in addition to opening items.
- Existing breadcrumbs, sidebar, double-click and long-press behaviour are untouched.

## 5. Visual polish
Window shadows and focus glow, hover states on desktop icons and taskbar buttons, softer window
bar separator. No layout changes, no new effects that cost frames.

## 6. Kept from v27.13 (regressions guarded)
Task Manager still runs the app's own honest version (the old layer override stays retired), the
service worker still matches the page's versioned URLs, and the manifest keeps 192/512/maskable
icons plus the iOS tags. `CACHE_NAME` is bumped to `nova-desktop-shell-v27.14`.
