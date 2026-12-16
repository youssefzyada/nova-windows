# NOVA Desktop v27.12

## Realism and accuracy update
- Reworked Task Manager to list currently open NOVA windows and shell services.
- Removed randomly generated CPU and memory values from the process list.
- Shows browser JavaScript heap usage only when the browser exposes it.
- Shows measured shell animation frame rate and session uptime.
- Clearly explains that host CPU usage and per-process memory are not exposed to browser apps.
- Updated the displayed release version and opening instructions.

## Important limitation
NOVA remains a browser-based desktop simulator. Its virtual file system is stored in browser storage and it cannot directly act as a native Windows operating system or inspect Windows processes.
