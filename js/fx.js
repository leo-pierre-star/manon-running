window.Fx = (function () {
  const { $, rand, pick } = U;
  const C = CFG.colors;
  const PAL = [...C, '#ffffff', CFG.abricot];
  let giantLayer, confettiFn, timer, running = false;

  function splitChars(el) {
    const txt = el.textContent;
    el.setAttribute('aria-label', txt);
    el.innerHTML = '';
    const chars = [];
    for (const ch of txt) {
      const s = document.createElement('span');
      s.className = 'char';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = ch === ' ' ? '\u00a0' : ch;
      el.appendChild(s);
      chars.push(s);
    }
    return chars;
  }

  function init() {
    giantLayer = $('#giant');
    const cv = $('#confetti');
    confettiFn = confetti.create(cv, { resize: true, useWorker: false });
    initBlobs();
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) initCursor();
  }

  function initBlobs() {
    U.$$('.blob').forEach((b) => {
      const drift = () => gsap.to(b, {
        x: rand(-30, 30) + 'vw',
        y: rand(-25, 25) + 'vh',
        scale: rand(0.8, 1.4),
        duration: rand(9, 16),
        ease: 'sine.inOut',
        onComplete: drift
      });
      drift();
    });
  }

  function initCursor() {
    const cur = $('#cursor');
    document.body.classList.add('has-cursor');
    const qx = gsap.quickTo(cur, 'x', { duration: 0.25, ease: 'power3' });
    const qy = gsap.quickTo(cur, 'y', { duration: 0.25, ease: 'power3' });
    addEventListener('pointermove', (e) => { qx(e.clientX); qy(e.clientY); });
    document.addEventListener('pointerover', (e) => {
      cur.classList.toggle('hot', !!e.target.closest('button, .slot, input, textarea, a'));
    });
  }

  function marquee(el, items, dir, speed) {
    const track = $('.track', el);
    const group = Array.from({ length: 3 }, () => items.map((t) => `<span>${t}</span>`).join('')).join('');
    track.innerHTML = `<div class="grp">${group}</div><div class="grp" aria-hidden="true">${group}</div>`;
    const tl = gsap.fromTo(track, { xPercent: dir > 0 ? -50 : 0 }, { xPercent: dir > 0 ? 0 : -50, duration: speed, ease: 'none', repeat: -1 });
    return tl;
  }

  /* ---------- Grosses phrases : carton de titre, les mots claquent un par un ---------- */
  const BANDS = [
    { bg: '#80ed99', fg: '#0b2638' },
    { bg: '#ffb04a', fg: '#0b2638' },
    { bg: '#c7f9cc', fg: '#22577a' },
    { bg: '#57cc99', fg: '#0b2638' },
    { bg: '#22577a', fg: '#c7f9cc' }
  ];
  let lastBand = -1;

  function giant(text) {
    if (!giantLayer) return;
    const vw = innerWidth;
    let bi;
    do { bi = Math.floor(Math.random() * BANDS.length); } while (bi === lastBand);
    lastBand = bi;
    const col = BANDS[bi];
    const fromLeft = Math.random() < 0.5;

    const band = document.createElement('div');
    band.className = 'slam';
    band.style.background = col.bg;
    band.style.color = col.fg;
    giantLayer.appendChild(band);

    // un mot par ligne, sauf les mots très courts regroupés
    const lines = [];
    text.split(' ').forEach((w) => {
      const last = lines[lines.length - 1];
      if (last && last.length < 4 && w.length < 4) lines[lines.length - 1] = last + ' ' + w;
      else lines.push(w);
    });
    const els = lines.map((l) => {
      const d = document.createElement('div');
      d.className = 'sl-line';
      const s = document.createElement('span');
      s.textContent = l;
      d.appendChild(s);
      band.appendChild(d);
      return d;
    });
    // chaque ligne est ajustée à la largeur de l'écran
    const maxH = Math.min(vw * 0.3, 200, innerHeight * 0.5 / lines.length);
    els.forEach((d) => {
      const s = d.firstChild;
      d.style.fontSize = '100px';
      d.style.fontSize = Math.min(100 * (vw * 0.86) / s.offsetWidth, maxH) + 'px';
    });

    gsap.set(band, { rotation: rand(-4, 4), top: '50%', yPercent: -50 });
    gsap.set(els, { opacity: 0 });
    Sound.whoosh();

    const tl = gsap.timeline({ onComplete: () => band.remove() });
    tl.fromTo(band, { clipPath: fromLeft ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)' },
      { clipPath: 'inset(0 0 0 0)', duration: 0.35, ease: 'power4.out' });
    els.forEach((d, i) => {
      tl.fromTo(d,
        { opacity: 0, scale: 1.8, y: -30 },
        {
          opacity: 1, scale: 1, y: 0, duration: 0.22, ease: 'power4.in',
          onComplete: () => { Sound.pop(); Fx.screenShake(4); }
        }, 0.3 + i * 0.28);
    });
    tl.to({}, { duration: 1.1 })
      .to(band, { clipPath: fromLeft ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)', duration: 0.35, ease: 'power3.in' });
  }

  function modalOpen() {
    return !!document.querySelector('.modal:not([hidden]), #finale:not([hidden]), #gate:not([hidden])');
  }

  function schedule() {
    if (!running) return;
    timer = setTimeout(() => {
      if (!document.hidden && !modalOpen()) giant(pick(PHRASES.big));
      schedule();
    }, rand(11000, 21000));
  }
  function startPhrases(first) {
    if (running) return;
    running = true;
    if (first) setTimeout(() => { if (!modalOpen()) giant(first); }, 2600);
    schedule();
  }

  /* ---------- Phrases de refus ---------- */
  function refuse(text) {
    const old = U.$$('.refuse');
    if (old.length > 1) old[0].remove();
    const el = document.createElement('div');
    el.className = 'refuse';
    el.innerHTML = '<span></span>';
    el.firstChild.textContent = text;
    document.body.appendChild(el);
    gsap.set(el, { xPercent: -50, yPercent: -50, left: '50%', top: rand(28, 62) + '%', rotation: rand(-7, 7) });
    gsap.timeline({ onComplete: () => el.remove() })
      .from(el, { scale: 0.2, opacity: 0, y: 40, duration: 0.45, ease: 'back.out(2.4)' })
      .to(el, { duration: 1.6 })
      .to(el, { y: -70, opacity: 0, duration: 0.4, ease: 'power2.in' });
  }

  function shake(el, amount) {
    amount = amount || 6;
    gsap.fromTo(el, { x: -amount }, { x: 0, duration: 0.5, ease: 'elastic.out(1.2,0.25)', clearProps: 'x' });
  }

  function screenShake(amount) {
    const t = $('#app');
    gsap.fromTo(t, { x: -amount, y: amount * 0.6 }, { x: 0, y: 0, duration: 0.5, ease: 'elastic.out(1.4,0.2)', clearProps: 'x,y' });
  }

  /* ---------- Confettis ---------- */
  function burst(x, y, count) {
    if (!confettiFn) return;
    confettiFn({
      particleCount: count || 70, spread: 80, startVelocity: 38, gravity: 0.9,
      origin: { x: x / innerWidth, y: y / innerHeight }, colors: PAL, ticks: 140, scalar: 0.9
    });
  }

  function flake(x, y) {
    const f = document.createElement('i');
    f.className = 'flake';
    f.style.left = x + 'px';
    f.style.top = y + 'px';
    f.style.background = pick(['#c7f9cc', '#80ed99', '#ffffff', '#57cc99']);
    document.body.appendChild(f);
    gsap.to(f, { x: rand(-30, 30), y: rand(30, 80), rotation: rand(-180, 180), opacity: 0, duration: rand(0.5, 0.9), ease: 'power1.in', onComplete: () => f.remove() });
  }

  function finale() {
    if (!confettiFn) return;
    const shapes = [];
    try {
      ['👟', '🐈', '🧀', '🍑', '🏅'].forEach((t) => shapes.push(confetti.shapeFromText({ text: t, scalar: 3 })));
    } catch (e) { /* shapeFromText indisponible */ }
    const base = { colors: PAL, zIndex: 300 };
    const shot = (o) => confettiFn(Object.assign({}, base, o));

    // Explosion centrale
    shot({ particleCount: 220, spread: 360, startVelocity: 58, ticks: 320, scalar: 1.2, origin: { x: 0.5, y: 0.5 } });
    setTimeout(() => shot({ particleCount: 140, spread: 360, startVelocity: 40, ticks: 260, scalar: 1, origin: { x: 0.5, y: 0.45 } }), 350);
    if (shapes.length) {
      setTimeout(() => shot({ particleCount: 40, spread: 120, startVelocity: 55, scalar: 3, shapes, flat: true, ticks: 300, origin: { x: 0.5, y: 0.6 } }), 500);
    }

    // Canons latéraux
    const end = Date.now() + 7000;
    (function cannons() {
      shot({ particleCount: 7, angle: 62, spread: 60, startVelocity: 65, origin: { x: 0, y: 0.95 } });
      shot({ particleCount: 7, angle: 118, spread: 60, startVelocity: 65, origin: { x: 1, y: 0.95 } });
      if (Date.now() < end) setTimeout(cannons, 90);
    })();

    // Feux d'artifice aléatoires
    let n = 0;
    const fw = setInterval(() => {
      shot({
        particleCount: 60, spread: 360, startVelocity: 25, ticks: 90, gravity: 0.5, scalar: 0.9,
        origin: { x: rand(0.1, 0.9), y: rand(0.1, 0.5) }
      });
      if (++n > 14) clearInterval(fw);
    }, 450);

    // Pluie d'emojis
    if (shapes.length) {
      let m = 0;
      const rain = setInterval(() => {
        shot({ particleCount: 6, spread: 50, angle: 90, startVelocity: 8, gravity: 0.7, scalar: 3, shapes, flat: true, ticks: 400, origin: { x: rand(0, 1), y: -0.1 } });
        if (++m > 12) clearInterval(rain);
      }, 500);
    }
  }

  return { init, splitChars, marquee, giant, startPhrases, refuse, shake, screenShake, burst, flake, finale };
})();
