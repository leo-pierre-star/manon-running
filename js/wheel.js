window.Wheel = (function () {
  const { $, pick, rand } = U;
  const N = CFG.wheelSlices;
  const A = 360 / N;
  const NS = 'http://www.w3.org/2000/svg';
  let rot = 0;

  const polar = (r, deg) => {
    const a = (deg * Math.PI) / 180;
    return [(r * Math.sin(a)).toFixed(3), (-r * Math.cos(a)).toFixed(3)];
  };

  function bonusIndexes(b) {
    const set = new Set();
    for (let j = 0; j < b; j++) set.add(Math.floor((j + 0.5) * N / b));
    return set;
  }

  function build(bonusSet) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '-100 -100 200 200');
    let h = '<circle r="99" fill="#0b2638"/>';
    for (let i = 0; i < N; i++) {
      const [x0, y0] = polar(94, i * A);
      const [x1, y1] = polar(94, (i + 1) * A);
      const bonus = bonusSet.has(i);
      const fill = bonus ? CFG.abricot : (i % 2 ? '#38a3a5' : '#22577a');
      h += `<path d="M0 0 L${x0} ${y0} A94 94 0 0 1 ${x1} ${y1} Z" fill="${fill}" stroke="#c7f9cc" stroke-width=".6"/>`;
      if (bonus) h += `<text transform="rotate(${i * A + A / 2}) translate(0,-72)" text-anchor="middle" font-size="13" dominant-baseline="middle">🍑</text>`;
      else h += `<circle transform="rotate(${i * A + A / 2}) translate(0,-80)" r="1.8" fill="#c7f9cc" opacity=".7"/>`;
    }
    h += '<circle r="96" fill="none" stroke="#80ed99" stroke-width="3"/>';
    svg.innerHTML = h;
    return svg;
  }

  // p : probabilité de bonus (0..1). Résout { bonus: boolean } une fois la roue validée.
  function open(p) {
    return new Promise((resolve) => {
      const modal = $('#wheelModal');
      const rotEl = $('#wheelRot');
      const spin = $('#wSpin');
      const res = $('#wResult');
      const odds = $('#wOdds');
      const pointer = $('.w-pointer');
      const card = $('.wheel-card');

      const b = Math.round(p * N);
      const bonusSet = bonusIndexes(b);
      rotEl.innerHTML = '';
      rotEl.appendChild(build(bonusSet));
      gsap.set(rotEl, { rotation: rot });

      odds.textContent = b
        ? `Chance de bonus : ${Math.round(p * 100)} % — si ça tombe sur 🍑, ton ticket n’est pas consommé ET tu gardes ta course.`
        : 'Quota de bonus atteint : la roue est sage cette fois.';
      res.textContent = '';
      spin.textContent = 'LANCER LA ROUE';
      spin.disabled = false;
      modal.hidden = false;
      gsap.fromTo(card, { y: 80, scale: 0.85, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.6)' });
      Sound.whoosh();

      let stage = 'ready';
      let lastSlice = -1;

      function launch() {
        stage = 'spinning';
        spin.disabled = true;
        Sound.unlock();
        const bonus = Math.random() < p && b > 0;
        const candidates = [];
        for (let i = 0; i < N; i++) if (bonusSet.has(i) === bonus) candidates.push(i);
        const s = pick(candidates);
        const off = rand(-0.38, 0.38) * A;
        const target = (360 - (s * A + A / 2 + off)) % 360;
        const cur = ((rot % 360) + 360) % 360;
        const total = rot + 360 * Math.floor(rand(5, 8)) + ((target - cur + 360) % 360);

        const o = { r: rot };
        gsap.to(o, {
          r: total, duration: rand(6, 7.5), ease: 'power4.out',
          onUpdate: () => {
            gsap.set(rotEl, { rotation: o.r });
            const idx = Math.floor((((360 - (o.r % 360)) + 360) % 360) / A);
            if (idx !== lastSlice) {
              lastSlice = idx;
              Sound.tick();
              gsap.fromTo(pointer, { rotation: -22 }, { rotation: 0, duration: 0.18, ease: 'power2.out', overwrite: true });
            }
          },
          onComplete: () => {
            rot = total % 360;
            stage = 'done';
            if (bonus) {
              res.textContent = pick(PHRASES.oddsBonus);
              Sound.bonus();
              Fx.burst(innerWidth / 2, innerHeight * 0.45, 120);
              U.vibrate([60, 40, 60, 40, 120]);
              gsap.fromTo(card, { scale: 1.06 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1.2,0.3)' });
            } else {
              res.textContent = pick(PHRASES.oddsNormal);
              Sound.grumble();
              U.vibrate(40);
            }
            gsap.from(res, { y: 20, opacity: 0, duration: 0.5, ease: 'back.out(2)' });
            spin.textContent = 'CONTINUER';
            spin.disabled = false;
            spin.dataset.bonus = bonus ? '1' : '';
          }
        });
      }

      spin.onclick = () => {
        if (stage === 'ready') return launch();
        if (stage === 'done') {
          const bonus = !!spin.dataset.bonus;
          gsap.to(card, { y: 60, opacity: 0, duration: 0.3, onComplete: () => { modal.hidden = true; resolve({ bonus }); } });
        }
      };
    });
  }

  return { open };
})();
