/* Sonidos suaves sintetizados con Web Audio; silenciables. */
(function () {
  let ctx = null, muted = localStorage.getItem('hyc-muted') === '1', buzz = null;
  const ac = () => { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; } } return ctx; };
  function tone(freq, dur = 0.08, type = 'sine', vol = 0.06, when = 0) {
    if (muted || !ac()) return;
    const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const S = {
    get muted() { return muted; },
    toggle() { muted = !muted; localStorage.setItem('hyc-muted', muted ? '1' : '0'); if (muted) S.buzzStop(); return muted; },
    click() { tone(660, 0.05, 'triangle', 0.04); },
    snap() { tone(520, 0.06, 'square', 0.025); tone(780, 0.06, 'square', 0.02, 0.05); },
    good() { tone(523, 0.12); tone(659, 0.12, 'sine', 0.06, 0.1); tone(784, 0.2, 'sine', 0.06, 0.2); },
    bad() { tone(220, 0.18, 'sawtooth', 0.04); tone(180, 0.25, 'sawtooth', 0.04, 0.12); },
    drop() { tone(300, 0.1, 'triangle', 0.05); tone(200, 0.12, 'triangle', 0.04, 0.08); },
    fire() { if (muted || !ac()) return; const n = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate * 0.8, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); n.buffer = b; const g = ctx.createGain(); g.gain.value = 0.08; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; n.connect(f).connect(g).connect(ctx.destination); n.start(); },
    buzzStart() {
      if (muted || !ac() || buzz) return;
      const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = 110; f.type = 'lowpass'; f.frequency.value = 600; g.gain.value = 0.025;
      o.connect(f).connect(g).connect(ctx.destination); o.start(); buzz = { o, g };
    },
    buzzStop() { if (buzz) { try { buzz.o.stop(); } catch (e) { /* ya parado */ } buzz = null; } },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.06, i * 0.12)); },
  };
  window.Sound = S;
})();
