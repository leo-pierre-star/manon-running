window.Sound = (function () {
  let ctx, master, noiseBuf, muted = Store.state.muted;
  let sSrc, sGain, sTimer;

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  // À appeler depuis un geste utilisateur (obligatoire sur iOS)
  function unlock() {
    init();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  function tone(o) {
    if (!ctx) return;
    const t0 = ctx.currentTime + (o.delay || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t0 + o.t);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(o.v || 0.3, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.t);
    osc.connect(g).connect(master);
    osc.start(t0);
    osc.stop(t0 + o.t + 0.05);
  }

  function noise(o) {
    if (!ctx) return;
    const t0 = ctx.currentTime + (o.delay || 0);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = o.type || 'bandpass';
    f.frequency.value = o.freq || 2000;
    f.Q.value = o.q || 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(o.v || 0.3, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.t);
    src.connect(f).connect(g).connect(master);
    src.start(t0);
    src.stop(t0 + o.t + 0.05);
  }

  function scratchMove(speed) {
    if (!ctx || muted) return;
    if (!sSrc) {
      sSrc = ctx.createBufferSource();
      sSrc.buffer = noiseBuf;
      sSrc.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 3200;
      f.Q.value = 0.8;
      sGain = ctx.createGain();
      sGain.gain.value = 0;
      sSrc.connect(f).connect(sGain).connect(master);
      sSrc.start();
    }
    sGain.gain.setTargetAtTime(Math.min(0.5, 0.05 + speed * 0.012), ctx.currentTime, 0.02);
    clearTimeout(sTimer);
    sTimer = setTimeout(scratchStop, 90);
  }

  function scratchStop() {
    if (!sSrc) return;
    const s = sSrc, g = sGain;
    sSrc = null;
    g.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
    s.stop(ctx.currentTime + 0.15);
  }

  const fx = {
    ding() {
      tone({ f: 880, t: 0.5, v: 0.25 });
      tone({ f: 1320, t: 0.6, v: 0.18, delay: 0.08 });
      tone({ f: 1760, t: 0.7, v: 0.1, delay: 0.16 });
    },
    stamp() {
      tone({ f: 160, f2: 40, t: 0.3, v: 0.7, type: 'triangle' });
      noise({ t: 0.12, v: 0.5, freq: 900, q: 0.7 });
    },
    tick() { tone({ f: 1500 + Math.random() * 200, f2: 700, t: 0.04, v: 0.12, type: 'square' }); },
    whoosh() { noise({ t: 0.6, v: 0.18, freq: 700, q: 0.6 }); },
    error() {
      tone({ f: 150, f2: 90, t: 0.28, v: 0.25, type: 'sawtooth' });
      tone({ f: 120, f2: 70, t: 0.28, v: 0.2, type: 'sawtooth', delay: 0.1 });
    },
    grumble() { tone({ f: 220, f2: 110, t: 0.18, v: 0.18, type: 'sawtooth' }); },
    beep(high) { tone({ f: high ? 1000 : 600, t: high ? 0.5 : 0.18, v: 0.3, type: 'square' }); },
    unlockRest() {
      [523, 659, 784].forEach((f, i) => tone({ f, t: 0.35, v: 0.2, delay: i * 0.09 }));
    },
    bonus() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone({ f, t: 0.4, v: 0.22, delay: i * 0.09, type: 'triangle' }));
    },
    fanfare() {
      const seq = [523, 523, 523, 659, 784, 659, 784, 1046];
      seq.forEach((f, i) => tone({ f, t: 0.35, v: 0.25, delay: i * 0.13, type: 'triangle' }));
      tone({ f: 1046, t: 1.2, v: 0.25, delay: 1.1, type: 'triangle' });
      tone({ f: 784, t: 1.2, v: 0.2, delay: 1.1, type: 'triangle' });
    },
    pop() { tone({ f: 400, f2: 900, t: 0.12, v: 0.2 }); },
    thud() {
      tone({ f: 150, f2: 70, t: 0.16, v: 0.22 });
      tone({ f: 620, f2: 420, t: 0.06, v: 0.05, type: 'triangle' });
    }
  };

  function setMuted(m) {
    muted = m;
    Store.state.muted = m;
    Store.save();
    if (master) master.gain.value = m ? 0 : 0.8;
    if (m) scratchStop();
  }

  const api = { unlock, scratchMove, scratchStop, setMuted, get muted() { return muted; } };
  Object.keys(fx).forEach((k) => { api[k] = (...a) => { if (!muted && ctx) fx[k](...a); }; });
  return api;
})();
