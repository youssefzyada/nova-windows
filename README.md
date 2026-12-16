# NOVA Desktop v27.12

Browser-based desktop environment. Extract the ZIP, keep all files together, and open `index.html` in a modern browser. For best compatibility, run a local server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

NOVA is a browser-based desktop simulator, not a replacement for Windows. Its virtual files are stored in the browser profile. Browser security does not expose host CPU usage or per-process memory; Task Manager reports unavailable values honestly rather than generating fake measurements.
