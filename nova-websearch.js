/* ============================================================
   NOVA Desktop v27.16 — real web results inside NOVA
   Sources that actually allow cross-origin reads from a page:
     - Wikipedia / Wikimedia search API (en + ar), CORS via origin=*
     - DuckDuckGo Instant Answer API
   Nothing is invented: if a source returns nothing, the UI says so.
   No API keys, no proxy.
   ============================================================ */
(() => {
  'use strict';
  if (window.NOVA_WEB) return;

  const decodeOnce = s => String(s || '')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n))
    .replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
  const strip = s => decodeOnce(decodeOnce(s)).replace(/\s+/g, ' ').trim();

  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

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

  window.NOVA_WEB = {
    /* returns { results: [{title, snippet, url, source}], sources: {wikipedia, duckduckgo}, errors: [] } */
    async search(q) {
      const query = String(q || '').trim();
      const arabic = /[\u0600-\u06FF]/.test(query);
      const jobs = [
        wiki(query, arabic ? 'ar' : 'en', 5).then(r => ({ k: 'wikipedia', r })).catch(e => ({ k: 'wikipedia', err: String(e.message) })),
        ddg(query).then(r => ({ k: 'duckduckgo', r })).catch(e => ({ k: 'duckduckgo', err: String(e.message) }))
      ];
      const done = await Promise.all(jobs);
      const sources = { wikipedia: false, duckduckgo: false };
      const errors = [];
      let results = [];
      done.forEach(d => {
        if (d.err) { errors.push(d.k + ': ' + d.err); return; }
        if (d.r && d.r.length) { sources[d.k] = true; results = results.concat(d.r); }
        else sources[d.k] = true;
      });
      const seen = {};
      results = results.filter(r => { const k = r.url; if (seen[k]) return false; seen[k] = 1; return true; });
      return { results: results.slice(0, 8), sources, errors };
    }
  };
})();
