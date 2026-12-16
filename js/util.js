window.U = (function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const pad = (n) => String(n).padStart(2, '0');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function hash(str, seed) {
    seed = seed || 0;
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0, ch; i < str.length; i++) {
      ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
    h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
    h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
  }

  function normalize(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  }

  function fmtDuration(ms) {
    ms = Math.max(0, ms);
    const s = Math.floor(ms / 1000);
    return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor((s % 3600) / 60)) + ':' + pad(s % 60);
  }

  function fmtDate(ts) {
    const d = new Date(ts);
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1);
  }

  function vibrate(p) {
    try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* ignore */ }
  }

  // Évite de répéter les dernières phrases tirées
  const recent = [];
  function refusePhrase() {
    const P = window.PHRASES;
    let txt, guard = 0;
    do {
      if (Math.random() < 0.4) txt = pick(P.refuseSingles);
      else txt = pick(P.refuseStarts) + pick(P.refuseEnds);
      guard++;
    } while (recent.includes(txt) && guard < 20);
    recent.push(txt);
    if (recent.length > 12) recent.shift();
    return txt;
  }

  function animateNumber(el, to) {
    const from = parseInt(el.textContent, 10) || 0;
    if (from === to) { el.textContent = to; return; }
    const o = { v: from };
    gsap.to(o, { v: to, duration: 0.8, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.v); } });
  }

  return { $, $$, rand, pick, pad, sleep, hash, normalize, fmtDuration, fmtDate, vibrate, refusePhrase, animateNumber };
})();
