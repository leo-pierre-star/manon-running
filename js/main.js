(function () {
  const { $, $$, pick, rand } = U;
  const S = () => Store.state;
  const N = CFG.totalTickets;
  const marqueeTls = [];

  gsap.registerPlugin(ScrollTrigger);
  Fx.init();
  Cards.init();
  Finale.init();
  gsap.set('.run-ico', { xPercent: -50 });

  /* ---------- Progression / stats ---------- */
  function buildDots() {
    const dots = $('#runDots');
    dots.innerHTML = '';
    for (let i = 0; i <= N; i++) {
      const d = document.createElement('i');
      d.style.left = (i / N * 100) + '%';
      dots.appendChild(d);
    }
  }

  function renderProgress() {
    const st = S();
    const done = Store.doneCount();
    const pct = done / N * 100;
    gsap.to('#runFill', { width: pct + '%', duration: 1.2, ease: 'power3.out' });
    gsap.to('#runner', { left: pct + '%', duration: 1.4, ease: 'power3.out' });
    gsap.to('#sufferer', { left: Math.max(0, pct - 13) + '%', duration: 1.7, ease: 'power3.out' });
    $$('#runDots i').forEach((d, i) => d.classList.toggle('on', i <= done));
    $('#sufferer i').textContent = done < 3 ? '🙂' : done < 6 ? '😅' : done < 9 ? '🥵' : '💀';
    $('#runLabel').textContent = PHRASES.runner[done];
    U.animateNumber($('#stOwed'), done + st.bonus);
    U.animateNumber($('#stLeft'), N - done);
    U.animateNumber($('#stBonus'), st.bonus);
    $('#finaleBtn').hidden = done < N;
  }

  document.addEventListener('state:changed', renderProgress);
  document.addEventListener('finale:request', () => setTimeout(Finale.show, 300));

  /* ---------- Entrée dans le site ---------- */
  function enterApp(firstTime) {
    document.title = 'Manon Courses ✦ Forfait 10 séances';
    document.body.classList.remove('is-locked');
    $('#app').hidden = false;
    $('#sndBtn').hidden = false;
    Cards.ready();
    renderProgress();

    const chars = $$('.t-line').flatMap((l) => Fx.splitChars(l));
    const slots = $$('.slot', $('#grid'));
    slots.forEach((s, i) => gsap.set(s, { rotation: i % 2 ? 1.3 : -1.3, opacity: 0, y: 70 }));

    gsap.timeline()
      .from('.m1, .m2', { xPercent: (i) => (i ? 40 : -40), opacity: 0, duration: 1, stagger: 0.15, ease: 'power3.out' }, 0)
      .from(chars, { yPercent: 115, rotation: () => rand(-18, 18), opacity: 0, duration: 0.8, stagger: 0.04, ease: 'back.out(1.7)' }, 0.1)
      .from('.kicker, .lead', { opacity: 0, y: 24, duration: 0.7, stagger: 0.15 }, 0.7)
      .from('.run, .stat', { opacity: 0, y: 30, duration: 0.7, stagger: 0.1 }, 0.9);

    ScrollTrigger.batch(slots, {
      start: 'top 92%',
      once: true,
      onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, duration: 0.7, stagger: 0.09, ease: 'back.out(1.4)' })
    });
    gsap.to('.title', { yPercent: -18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    ScrollTrigger.create({
      onUpdate: (self) => {
        const v = Math.min(Math.abs(self.getVelocity()) / 300, 6);
        marqueeTls.forEach((tl) => gsap.to(tl, { timeScale: 1 + v, duration: 0.15, overwrite: true, onComplete: () => gsap.to(tl, { timeScale: 1, duration: 1 }) }));
      }
    });
    setTimeout(() => ScrollTrigger.refresh(), 300);

    Fx.startPhrases(firstTime ? 'ON COURT, LA MAN ?' : pick(PHRASES.big));

    if (Store.doneCount() === N && !S().finaleSeen) setTimeout(Finale.show, 1500);
  }

  /* ---------- Gate ---------- */
  const gate = $('#gate');
  const form = $('#gateForm');
  const input = $('#gateInput');
  const msg = $('#gateMsg');
  const bib = $('#bib');
  let fails = 0;

  function initMarquees() {
    marqueeTls.push(Fx.marquee($('.m1'), PHRASES.marquee.map((t) => t + ' ✦'), -1, 38));
    marqueeTls.push(Fx.marquee($('.m2'), PHRASES.marquee.slice().reverse().map((t) => t + ' ✺'), 1, 46));
  }

  function initGate() {
    document.body.classList.add('is-locked');
    gate.hidden = false;
    gsap.from(bib, { y: -400, rotation: 14, opacity: 0, duration: 1.1, ease: 'bounce.out', delay: 0.2 });
    $$('.gate-bgtext span').forEach((s, i) => {
      gsap.fromTo(s, { xPercent: i % 2 ? -50 : 0 }, { xPercent: i % 2 ? 0 : -50, duration: 22 + i * 4, ease: 'none', repeat: -1 });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      Sound.unlock();
      const ok = U.hash(U.normalize(input.value)) === CFG.passHash;
      if (!ok) {
        fails++;
        msg.textContent = fails % 3 === 0 ? PHRASES.hint : pick(PHRASES.wrong);
        Sound.error();
        U.vibrate([60, 40, 60]);
        gsap.fromTo(bib, { x: -16 }, { x: 0, duration: 0.6, ease: 'elastic.out(1.4,0.2)' });
        gsap.fromTo(msg, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.3 });
        input.select();
        return;
      }
      S().unlocked = true;
      Store.save();
      input.blur();
      Sound.ding();
      U.vibrate(60);
      await gsap.to(bib, { y: -innerHeight, rotation: -20, duration: 0.7, ease: 'power3.in' });
      await countdown();
      enterApp(true);
      await gsap.to(gate, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'power4.inOut' });
      gate.hidden = true;
    });
  }

  async function countdown() {
    const el = $('#countdown');
    el.hidden = false;
    for (const t of ['3', '2', '1', 'GO!']) {
      el.textContent = t;
      const go = t === 'GO!';
      el.classList.toggle('go', go);
      Sound.beep(go);
      U.vibrate(go ? 150 : 40);
      if (go) Fx.burst(innerWidth / 2, innerHeight / 2, 120);
      await gsap.fromTo(el, { scale: 2.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'expo.out' });
      await U.sleep(go ? 250 : 380);
    }
    el.hidden = true;
  }

  /* ---------- Son ---------- */
  const sndBtn = $('#sndBtn');
  const paintSnd = () => { sndBtn.textContent = Sound.muted ? '🔇' : '🔊'; };
  sndBtn.addEventListener('click', () => {
    Sound.unlock();
    Sound.setMuted(!Sound.muted);
    paintSnd();
    Sound.pop();
  });
  paintSnd();

  /* ---------- Sauvegarde ---------- */
  const saveModal = $('#saveModal');
  const saveMsg = $('#saveMsg');
  $('#saveBtn').addEventListener('click', () => {
    $('#saveCode').value = Store.exportCode();
    $('#restoreCode').value = '';
    saveMsg.textContent = '';
    saveModal.hidden = false;
    gsap.fromTo('.save-card', { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: 'back.out(1.5)' });
  });
  $('#saveClose').addEventListener('click', () => { saveModal.hidden = true; });
  $('#saveCopy').addEventListener('click', async () => {
    const t = $('#saveCode');
    try { await navigator.clipboard.writeText(t.value); } catch (e) { t.select(); document.execCommand('copy'); }
    saveMsg.textContent = 'Copié ✔';
  });
  $('#restoreBtn').addEventListener('click', () => {
    if (Store.importCode($('#restoreCode').value)) {
      saveMsg.textContent = 'Restauré ✔';
      Cards.renderSlots();
      Cards.tick();
      renderProgress();
      setTimeout(() => { saveModal.hidden = true; }, 700);
    } else {
      saveMsg.textContent = 'Code invalide 😬';
      Sound.error();
    }
  });
  $('#finaleBtn').addEventListener('click', Finale.show);

  /* ---------- Mode dev (?dev) ---------- */
  if (CFG.dev) {
    const p = document.createElement('div');
    p.className = 'dev';
    p.innerHTML = '<b>DEV</b><button data-a="reset">reset</button><button data-a="skip">fin repos</button><button data-a="nine">9 faits</button><button data-a="fin">finale</button><button data-a="phrase">phrase</button>';
    document.body.appendChild(p);
    p.addEventListener('click', (e) => {
      const a = e.target.dataset.a;
      if (!a) return;
      const st = S();
      if (a === 'reset') { Store.reset(); location.reload(); }
      if (a === 'skip') { st.cooldownUntil = 0; Store.save(); Cards.renderSlots(); Cards.tick(); }
      if (a === 'nine') { st.tickets.forEach((t, i) => { t.doneAt = i < 9 ? Date.now() - 1e6 : null; }); Store.save(); Cards.renderSlots(); renderProgress(); }
      if (a === 'fin') Finale.show();
      if (a === 'phrase') Fx.giant(pick(PHRASES.big));
    });
  }

  /* ---------- Démarrage ---------- */
  initMarquees();
  buildDots();
  if (S().unlocked) { gate.hidden = true; enterApp(false); } else initGate();
})();
