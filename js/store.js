window.Store = (function () {
  const KEY = CFG.storageKey;

  // Attribue une surprise unique à chaque ticket (conserve celles déjà valides)
  function dealTwists(tickets) {
    const n = PHRASES.twists.length;
    const seen = new Set();
    tickets.forEach((t) => {
      if (Number.isInteger(t.tw) && t.tw >= 0 && t.tw < n && !seen.has(t.tw)) seen.add(t.tw);
      else t.tw = null;
    });
    const pool = [];
    for (let i = 0; i < n; i++) if (!seen.has(i)) pool.push(i);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    tickets.forEach((t) => { if (t.tw === null) t.tw = pool.pop(); });
    return tickets;
  }

  const fresh = () => ({
    v: 1,
    tickets: dealTwists(Array.from({ length: CFG.totalTickets }, () => ({ doneAt: null, tw: null }))),
    bonus: 0,
    cooldownUntil: 0,
    pending: null,
    unlocked: false,
    finaleSeen: false,
    muted: false
  });

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.tickets) && s.tickets.length === CFG.totalTickets) {
        const st = Object.assign(fresh(), s);
        dealTwists(st.tickets);
        return st;
      }
    } catch (e) { /* ignore */ }
    return fresh();
  }

  let state = load();
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function reset() {
    const keep = { unlocked: state.unlocked, muted: state.muted };
    state = Object.assign(fresh(), keep);
    save();
  }

  const doneCount = () => state.tickets.filter((t) => t.doneAt).length;
  const resting = () => Date.now() < state.cooldownUntil;

  // Code de sauvegarde : base64 du JSON + checksum
  function exportCode() {
    const payload = JSON.stringify({
      t: state.tickets.map((t) => t.doneAt || 0),
      w: state.tickets.map((t) => t.tw),
      b: state.bonus,
      c: state.cooldownUntil,
      f: state.finaleSeen ? 1 : 0
    });
    const b64 = btoa(unescape(encodeURIComponent(payload)));
    return 'MC1-' + b64 + '-' + U.hash(b64).toString(36);
  }

  function importCode(code) {
    try {
      const m = String(code).trim().match(/^MC1-(.+)-([a-z0-9]+)$/i);
      if (!m || U.hash(m[1]).toString(36) !== m[2].toLowerCase()) return false;
      const p = JSON.parse(decodeURIComponent(escape(atob(m[1]))));
      if (!Array.isArray(p.t) || p.t.length !== CFG.totalTickets) return false;
      const prev = state.tickets;
      state.tickets = dealTwists(p.t.map((x, i) => ({
        doneAt: x || null,
        tw: Array.isArray(p.w) ? p.w[i] : prev[i].tw
      })));
      state.bonus = p.b | 0;
      state.cooldownUntil = p.c | 0;
      state.finaleSeen = !!p.f;
      state.pending = null;
      save();
      return true;
    } catch (e) { return false; }
  }

  return {
    get state() { return state; },
    save, reset, doneCount, resting, exportCode, importCode
  };
})();
