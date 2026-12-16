window.Finale = (function () {
  const { $, $$ } = U;

  function show() {
    const el = $('#finale');
    el.hidden = false;
    document.body.classList.add('is-locked');
    el.scrollTop = 0;
    Store.state.finaleSeen = true;
    Store.save();

    const l1 = $$('.fin-line', el).flatMap((l) => Fx.splitChars(l));
    const tl = gsap.timeline();
    tl.fromTo(el, { clipPath: 'circle(0% at 50% 60%)' }, { clipPath: 'circle(150% at 50% 60%)', duration: 0.9, ease: 'power3.out' })
      .from('.fin-medal', { scale: 0, rotation: -360, duration: 1, ease: 'back.out(1.7)' }, 0.3)
      .from(l1, { yPercent: 130, rotation: () => U.rand(-20, 20), opacity: 0, duration: 0.6, stagger: 0.03, ease: 'back.out(1.8)' }, 0.8)
      .from('.fin-2', { opacity: 0, y: 30, duration: 0.6 }, '+=0.2')
      .from('.fin-3', { opacity: 0, scale: 0.6, duration: 0.7, ease: 'elastic.out(1.2,0.5)' }, '+=0.1')
      .from('.fin-sign, #finClose', { opacity: 0, y: 20, duration: 0.5, stagger: 0.15 });

    gsap.to('.fin-medal', { y: -14, rotation: 6, duration: 1.1, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    Sound.fanfare();
    Fx.finale();
    U.vibrate([100, 50, 100, 50, 300]);
  }

  function init() {
    $('#finClose').addEventListener('click', () => {
      gsap.to('#finale', {
        opacity: 0, duration: 0.4,
        onComplete: () => {
          $('#finale').hidden = true;
          gsap.set('#finale', { opacity: 1, clearProps: 'clipPath' });
          document.body.classList.remove('is-locked');
        }
      });
    });
  }

  return { init, show };
})();
