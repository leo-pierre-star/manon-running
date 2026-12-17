window.Cards = (function () {
  const { $, $$, pad, rand, pick } = U;
  const S = () => Store.state;
  const slots = [];
  let busy = false;
  let wasResting = false;

  const changed = () => document.dispatchEvent(new CustomEvent('state:changed'));

  /* ---------- Construction d'un ticket ---------- */
  function buildTicket(i, big) {
    const slot = document.createElement('div');
    slot.className = 'slot' + (big ? ' big' : '');
    slot.dataset.i = i;
    const tw = PHRASES.twists[S().tickets[i].tw] || PHRASES.twists[0];
    slot.innerHTML = `
      <div class="ticket">
        <div class="t-stub"><span class="t-num">${pad(i + 1)}</span><span class="t-tag">FORFAIT<br>MANON</span></div>
        <div class="t-prize">
          <span class="t-emoji">${tw.e}</span>
          <b class="t-word">1 COURSE</b>
          <span class="t-title">${tw.t}</span>
          <span class="t-sub">${tw.d}</span>
        </div>
        <canvas class="t-scratch"></canvas>
        <div class="stamp"><span>VALIDÉ</span><small></small></div>
        <div class="t-rest"><span class="zzz">💤</span><b class="t-count">--:--:--</b><small>repos</small></div>
      </div>`;
    return slot;
  }

  /* ---------- Couche à gratter ---------- */
  function paintCover(canvas) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const c = canvas.getContext('2d', { willReadFrequently: true });
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.globalCompositeOperation = 'source-over';

    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#b8ece6');
    g.addColorStop(0.28, '#38a3a5');
    g.addColorStop(0.5, '#8fd9d0');
    g.addColorStop(0.75, '#2f8f92');
    g.addColorStop(1, '#a6e6dd');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);

    for (let k = 0; k < w * h / 18; k++) {
      c.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(11,38,56,.10)';
      c.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
    }

    c.save();
    c.translate(w / 2, h / 2);
    c.rotate(-0.32);
    c.fillStyle = 'rgba(11,38,56,.2)';
    c.font = `800 ${Math.max(9, w * 0.062)}px Unbounded, sans-serif`;
    c.textAlign = 'center';
    const step = Math.max(20, w * 0.13);
    for (let y = -h; y < h; y += step) {
      c.fillText('GRATTE · GRATTE · GRATTE · GRATTE', (y / step) % 2 ? 24 : -24, y);
    }
    c.restore();

    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `${w * 0.26}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    c.fillText('👟', w / 2, h * 0.42);
    c.fillStyle = '#0b2638';
    c.font = `900 ${Math.max(12, w * 0.1)}px Unbounded, sans-serif`;
    c.fillText('GRATTE', w / 2, h * 0.68);
    c.font = `600 ${Math.max(9, w * 0.05)}px 'Space Grotesk', sans-serif`;
    c.fillText('du doigt, sans pitié', w / 2, h * 0.78);
    return true;
  }

  function enableScratch(canvas, onProgress, onDone) {
    const c = canvas.getContext('2d');
    let drawing = false, lx = 0, ly = 0, done = false, lastCheck = 0, lastFlake = 0, lastVib = 0;
    const radius = () => Math.max(16, canvas.clientWidth * 0.085);

    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) * (canvas.clientWidth / r.width), (e.clientY - r.top) * (canvas.clientHeight / r.height)];
    };

    function check(force) {
      const now = performance.now();
      if (!force && now - lastCheck < 110) return;
      lastCheck = now;
      const W = canvas.width, H = canvas.height;
      const d = c.getImageData(0, 0, W, H).data;
      const step = 6;
      let clear = 0, total = 0;
      for (let y = 0; y < H; y += step) {
        for (let x = 0; x < W; x += step) {
          total++;
          if (d[(y * W + x) * 4 + 3] < 40) clear++;
        }
      }
      const p = clear / total;
      onProgress(p);
      if (!done && p >= CFG.scratchThreshold) {
        done = true;
        drawing = false;
        Sound.scratchStop();
        onDone();
      }
    }

    canvas.addEventListener('pointerdown', (e) => {
      if (done) return;
      canvas.setPointerCapture(e.pointerId);
      drawing = true;
      [lx, ly] = pos(e);
      stroke(lx, ly, lx, ly);
      Sound.unlock();
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drawing || done) return;
      const [x, y] = pos(e);
      const dist = Math.hypot(x - lx, y - ly);
      stroke(lx, ly, x, y);
      Sound.scratchMove(dist);
      const now = performance.now();
      if (now - lastFlake > 55) {
        lastFlake = now;
        Fx.flake(e.clientX, e.clientY);
      }
      if (now - lastVib > 120) {
        lastVib = now;
        U.vibrate(6);
      }
      lx = x; ly = y;
      check(false);
    });
    const end = () => {
      if (!drawing) return;
      drawing = false;
      Sound.scratchStop();
      if (!done) check(true);
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);

    function stroke(x0, y0, x1, y1) {
      c.globalCompositeOperation = 'destination-out';
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.lineWidth = radius() * 2;
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1 + 0.01, y1);
      c.stroke();
    }
  }

  /* ---------- Grille ---------- */
  function buildGrid() {
    const grid = $('#grid');
    grid.innerHTML = '';
    for (let i = 0; i < CFG.totalTickets; i++) {
      const slot = buildTicket(i, false);
      slot.addEventListener('click', () => onSlotTap(i));
      grid.appendChild(slot);
      slots.push(slot);
    }
  }

  function paintGrid() {
    slots.forEach((s, i) => {
      if (!S().tickets[i].doneAt) paintCover($('canvas', s));
    });
  }

  function renderSlots() {
    const st = S();
    const rest = Store.resting();
    slots.forEach((s, i) => {
      const t = st.tickets[i];
      const done = !!t.doneAt;
      s.classList.toggle('is-done', done);
      s.classList.toggle('is-rest', !done && rest);
      if (done) $('.stamp small', s).textContent = U.fmtDate(t.doneAt);
    });
  }

  function onSlotTap(i) {
    if (busy) return;
    const t = S().tickets[i];
    const slot = slots[i];
    if (t.doneAt) {
      gsap.fromTo(slot, { scale: 0.94 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1.4,0.35)' });
      Sound.pop();
      return;
    }
    if (Store.resting()) {
      Fx.refuse(U.refusePhrase());
      Fx.shake(slot, 8);
      Sound.error();
      U.vibrate([40, 40, 40]);
      return;
    }
    Sound.unlock();
    openScratch(i, false);
  }

  /* ---------- Vue de grattage ---------- */
  const probability = () => {
    const st = S();
    if (st.bonus >= CFG.maxBonus) return 0;
    const used = Store.doneCount();
    return CFG.bonusMin + (CFG.bonusMax - CFG.bonusMin) * (used / (CFG.totalTickets - 1));
  };

  async function openScratch(i, resume) {
    if (busy) return;
    busy = true;
    const modal = $('#scratchModal');
    const holder = $('#scratchHolder');
    const hint = $('#scratchHint');
    const pct = $('#scratchPct');
    const later = $('#scratchLater');
    const next = $('#scratchContinue');
    next.hidden = true;
    next.disabled = false;
    holder.innerHTML = '';
    const big = buildTicket(i, true);
    holder.appendChild(big);
    const canvas = $('canvas', big);
    $('#scratchTitle').textContent = 'TICKET N°' + pad(i + 1);
    hint.textContent = resume ? 'Il reste la roue du destin…' : 'Gratte avec ton doigt ☝️';
    pct.textContent = '0 %';
    later.hidden = !!resume;
    modal.hidden = false;
    gsap.fromTo(modal, { opacity: 0 }, { opacity: 1, duration: 0.25 });
    gsap.fromTo(big, { y: 120, scale: 0.7, rotation: -6, opacity: 0 }, { y: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.6, ease: 'back.out(1.5)' });
    Sound.thud();

    await U.sleep(60);

    const close = () => new Promise((res) => {
      gsap.to(modal, { opacity: 0, duration: 0.3, onComplete: () => { modal.hidden = true; holder.innerHTML = ''; res(); } });
    });

    later.onclick = async () => { await close(); busy = false; };

    function offerWheel() {
      next.hidden = false;
      next.onclick = async () => {
        next.disabled = true;
        next.hidden = true;
        Sound.unlock();
        await resolve();
      };
    }

    async function afterScratch() {
      const st = S();
      st.pending = i;
      Store.save();
      hint.textContent = 'UNE COURSE !';
      gsap.to(canvas, { opacity: 0, duration: 0.5, onComplete: () => { canvas.style.display = 'none'; } });
      Sound.ding();
      U.vibrate([30, 30, 80]);
      const r = big.getBoundingClientRect();
      Fx.burst(r.left + r.width / 2, r.top + r.height * 0.6, 90);
      later.hidden = true;
      await U.sleep(500);
      offerWheel();
    }

    async function resolve() {
      const st = S();
      const { bonus } = await Wheel.open(probability());
      const lastOne = !bonus && Store.doneCount() === CFG.totalTickets - 1;

      if (bonus) {
        st.bonus++;
        st.pending = null;
        st.cooldownUntil = Date.now() + CFG.cooldownMs;
        Store.save();
        hint.textContent = '🍑 Ton ticket revient dans ta poche !';
        canvas.style.display = '';
        paintCover(canvas);
        gsap.fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: 0.6 });
        await U.sleep(2000);
      } else {
        st.tickets[i].doneAt = Date.now();
        st.pending = null;
        st.cooldownUntil = lastOne ? 0 : Date.now() + CFG.cooldownMs;
        Store.save();
        $('.stamp small', big).textContent = U.fmtDate(st.tickets[i].doneAt);
        stampIn($('.stamp', big), big);
        hint.textContent = lastOne ? 'DERNIÈRE COURSE VALIDÉE !' : 'Course validée ✔';
        await U.sleep(1700);
      }
      await close();
      renderSlots();
      changed();
      busy = false;
      if (lastOne) document.dispatchEvent(new CustomEvent('finale:request'));
      else if (bonus) Fx.giant('BONUS ABRICOT');
    }

    if (resume) {
      canvas.style.display = 'none';
      pct.textContent = '100 %';
      offerWheel();
      return;
    }

    requestAnimationFrame(() => {
      paintCover(canvas);
      enableScratch(canvas, (p) => { pct.textContent = Math.min(100, Math.round(p / CFG.scratchThreshold * 100)) + ' %'; }, afterScratch);
    });
  }

  function stampIn(stamp, ticket) {
    gsap.fromTo(stamp,
      { scale: 3.2, opacity: 0, rotation: -35 },
      {
        scale: 1, opacity: 1, rotation: -12, duration: 0.35, ease: 'power3.in',
        onComplete: () => {
          Sound.stamp();
          U.vibrate(80);
          Fx.screenShake(8);
          const r = ticket.getBoundingClientRect();
          Fx.burst(r.left + r.width / 2, r.top + r.height * 0.6, 40);
        }
      });
  }

  /* ---------- Repos 48h ---------- */
  function tick() {
    const st = S();
    const rest = Store.resting();
    const left = st.cooldownUntil - Date.now();
    const txt = U.fmtDuration(left);
    const done = Store.doneCount();
    const banner = $('#rest');
    if (banner) {
      banner.classList.toggle('is-on', rest);
      $('#restTitle').textContent = done === CFG.totalTickets
        ? 'FORFAIT ÉPUISÉ 🏅'
        : rest ? 'REPOS OBLIGATOIRE' : 'LES JAMBES SONT PRÊTES';
      $('#restTime').textContent = rest ? txt : done === CFG.totalTickets ? '' : 'Gratte un ticket !';
      $('#restFill').style.width = rest ? (100 - (left / CFG.cooldownMs) * 100) + '%' : '100%';
    }
    if (rest) slots.forEach((s) => { $('.t-count', s).textContent = txt; });
    if (wasResting && !rest) {
      renderSlots();
      Sound.unlockRest();
      U.vibrate([50, 40, 50]);
      gsap.fromTo(slots.filter((s) => !s.classList.contains('is-done')), { scale: 0.9 }, { scale: 1, duration: 0.7, stagger: 0.05, ease: 'elastic.out(1.3,0.4)' });
      Fx.giant('LES JAMBES SONT PRÊTES');
    }
    wasResting = rest;
  }

  function init() {
    buildGrid();
    renderSlots();
    wasResting = Store.resting();
    tick();
    setInterval(tick, 1000);
    document.fonts && document.fonts.ready.then(paintGrid);
    let rt;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(paintGrid, 250); });
  }

  // À appeler quand la page est visible (le canvas a besoin d'une taille)
  function ready() {
    paintGrid();
    const p = S().pending;
    if (p !== null && p !== undefined && !S().tickets[p].doneAt) setTimeout(() => openScratch(p, true), 800);
  }

  return { init, ready, renderSlots, tick, paintGrid };
})();
