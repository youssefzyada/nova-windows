/* ============================================================
   NOVA Desktop v27.18 — live web search
   Order of work:
     1. NOVA's own search Worker (real web results, key stays server-side)
     2. Wikipedia (en/ar) + DuckDuckGo Instant Answer as a fallback
   Nothing is invented: if a source returns nothing, the UI says so.
   The Worker allows 10 requests / 60s per IP, so every query is cached,
   duplicate calls share one request, and requests are spaced out.
   ============================================================ */
(() => {
  'use strict';
  if (window.NOVA_WEB) return;

  const WORKER = 'https://flat-moon-35a6.youssefzyada4292.workers.dev/';
  /* The Worker checks this exact marker; it is not the app version. */
  const CLIENT = 'nova-windows-v27.17';
  const CACHE_TTL = 10 * 60 * 1000;
  const CACHE_MAX = 60;
  const MIN_GAP = 1100;           /* ms between Worker calls */

  const decodeOnce = s => String(s || '')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n))
    .replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
  const strip = s => decodeOnce(decodeOnce(s)).replace(/\s+/g, ' ').trim();

  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

  const cache = new Map();        /* query -> { at, value } */
  const inflight = new Map();     /* query -> Promise */
  let lastCall = 0;

  const cacheGet = k => {
    const hit = cache.get(k);
    if (!hit) return null;
    if (Date.now() - hit.at > CACHE_TTL) { cache.delete(k); return null; }
    return hit.value;
  };
  const cacheSet = (k, v) => {
    cache.set(k, { at: Date.now(), value: v });
    if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
  };
  const gap = async () => {
    const wait = MIN_GAP - (Date.now() - lastCall);
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    lastCall = Date.now();
  };

  /* ---------- 1. NOVA search Worker ---------- */
  async function worker(q) {
    await gap();
    const r = await withTimeout(fetch(WORKER + '?q=' + encodeURIComponent(q), {
      method: 'GET',
      headers: { 'X-NOVA-Client': CLIENT },
      mode: 'cors',
      cache: 'no-store'
    }), 8000);
    if (!r.ok) throw new Error('worker http ' + r.status);
    const j = await r.json();
    const list = Array.isArray(j.results) ? j.results : [];
    return list.filter(x => x && x.url).map(x => ({
      title: strip(x.title) || String(x.url),
      snippet: strip(x.snippet || ''),
      url: String(x.url),
      source: /serper/i.test(String(x.source || '')) ? 'Web' : (x.source || 'Web')
    }));
  }

  /* ---------- 2. fallback: Wikipedia + DuckDuckGo ---------- */
  async function wiki(q, lang, limit) {
    const url = 'https://' + lang + '.wikipedia.org/w/api.php?action=query&list=search&srsearch='
      + encodeURIComponent(q) + '&format=json&origin=*&srlimit=' + (limit || 5);
    const r = await withTimeout(fetch(url, { mode: 'cors' }), 6000);
    if (!r.ok) throw new Error('http ' + r.status);
    const j = await r.json();
    return ((j.query && j.query.search) || []).map(s => ({
      title: s.title,
      snippet: strip(s.snippet),
      url: 'https://' + lang + '.wikipedia.org/wiki/' + encodeURIComponent(String(s.title).replace(/ /g, '_')),
      source: lang === 'ar' ? 'ويكيبيديا' : 'Wikipedia'
    }));
  }

  async function ddg(q) {
    const url = 'https://api.duckduckgo.com/?q=' + encodeURIComponent(q) + '&format=json&no_html=1&skip_disambig=1';
    const r = await withTimeout(fetch(url, { mode: 'cors' }), 6000);
    if (!r.ok) throw new Error('http ' + r.status);
    const j = await r.json();
    const out = [];
    if (j.AbstractText && j.AbstractURL) {
      out.push({ title: j.Heading || q, snippet: j.AbstractText, url: j.AbstractURL, source: 'DuckDuckGo' });
    }
    const walk = list => (list || []).forEach(t => {
      if (t.Topics) return walk(t.Topics);
      if (t.Text && t.FirstURL) out.push({ title: String(t.Text).split(' - ')[0].slice(0, 80), snippet: t.Text, url: t.FirstURL, source: 'DuckDuckGo' });
    });
    walk(j.RelatedTopics);
    return out.slice(0, 5);
  }

  async function fallback(q) {
    const arabic = /[\u0600-\u06FF]/.test(q);
    const done = await Promise.all([
      wiki(q, arabic ? 'ar' : 'en', 5).then(r => ({ k: 'wikipedia', r })).catch(e => ({ k: 'wikipedia', err: String(e.message) })),
      ddg(q).then(r => ({ k: 'duckduckgo', r })).catch(e => ({ k: 'duckduckgo', err: String(e.message) }))
    ]);
    const sources = { wikipedia: false, duckduckgo: false };
    const errors = [];
    let results = [];
    done.forEach(d => {
      if (d.err) { errors.push(d.k + ': ' + d.err); return; }
      sources[d.k] = true;
      if (d.r && d.r.length) results = results.concat(d.r);
    });
    return { results, sources, errors };
  }

  const dedupe = list => {
    const seen = {};
    return list.filter(r => { const k = r.url; if (!k || seen[k]) return false; seen[k] = 1; return true; });
  };

  async function run(q) {
    /* 1. live web search */
    try {
      const web = await worker(q);
      if (web.length) {
        return {
          results: dedupe(web).slice(0, 10),
          sources: { web: true, wikipedia: false, duckduckgo: false },
          mode: 'web',
          note: '',
          errors: []
        };
      }
      var webNote = 'Live web search returned nothing for this query.';
    } catch (e) {
      var webNote = 'Live web search is unavailable right now.';
      var webErr = String(e && e.message || e);
    }

    /* 2. fallback */
    const fb = await fallback(q);
    const errors = fb.errors.slice();
    if (webErr) errors.unshift('web: ' + webErr);
    return {
      results: dedupe(fb.results).slice(0, 8),
      sources: { web: false, wikipedia: fb.sources.wikipedia, duckduckgo: fb.sources.duckduckgo },
      mode: fb.results.length ? 'fallback' : 'none',
      note: webNote + (fb.results.length ? ' Showing Wikipedia and DuckDuckGo results.' : ''),
      errors
    };
  }

  window.NOVA_WEB = {
    /* { results:[{title,snippet,url,source}], sources:{web,wikipedia,duckduckgo}, mode:'web'|'fallback'|'none', note, errors } */
    search(q) {
      const query = String(q || '').trim();
      if (query.length < 2) return Promise.resolve({ results: [], sources: {}, mode: 'none', note: '', errors: [] });
      const key = query.toLowerCase();
      const cached = cacheGet(key);
      if (cached) return Promise.resolve(cached);
      if (inflight.has(key)) return inflight.get(key);
      const p = run(query).then(res => { cacheSet(key, res); inflight.delete(key); return res; },
        err => { inflight.delete(key); throw err; });
      inflight.set(key, p);
      return p;
    },
    clearCache() { cache.clear(); }
  };
})();
