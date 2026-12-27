/* ═══════════════════════════════════════════════════════════════
   feedback.js — Vibrații (haptic) + efecte sonore (SFX) rGdbet
   Sunetele sunt sintetizate cu Web Audio (fără fișiere externe).
   Setările: localStorage rgb_fx_sound / rgb_fx_haptic ('0' = oprit)
═══════════════════════════════════════════════════════════════ */
'use strict';
(function () {
  const pref = k => localStorage.getItem(k) !== '0';
  const soundOn = () => pref('rgb_fx_sound');
  const hapticOn = () => pref('rgb_fx_haptic');

  /* ── Vibrații: pod Android.vibrate(ms) sau navigator.vibrate ── */
  let vibTimers = [];
  function vibrate(pattern) {
    if (!hapticOn()) return;
    try {
      vibTimers.forEach(clearTimeout); vibTimers = [];
      const pat = Array.isArray(pattern) ? pattern : [pattern];
      if (window.Android && typeof Android.vibrate === 'function') {
        let t = 0;                                  // pat = [vibr, pauză, vibr, pauză, ...]
        pat.forEach((ms, i) => {
          if (i % 2 === 0 && ms > 0) vibTimers.push(setTimeout(() => { try { Android.vibrate(ms); } catch (e) {} }, t));
          t += ms;
        });
      } else if (navigator.vibrate) navigator.vibrate(pat);
    } catch (e) {}
  }

  /* ── Audio ── */
  let ctx = null;
  function ac() {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  ['touchstart', 'pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => ac(), { once: true, passive: true }));

  function tone(c, { f, f2, t0 = 0, dur = 0.3, type = 'sine', vol = 0.12, attack = 0.005, vib }) {
    const o = c.createOscillator(), g = c.createGain(), now = c.currentTime + t0;
    const P = window.RG_SFX;                          // profil de sunet al temei (theme-engine.js); null = Cyber Neon, neschimbat
    if (P) { f *= P.mult || 1; if (f2) f2 *= P.mult || 1; vol *= P.vol || 1; if (P.type && type === 'triangle') type = P.type; }
    o.type = type; o.frequency.setValueAtTime(f, now);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + dur);
    if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = vib.rate; lg.gain.value = vib.depth; l.connect(lg); lg.connect(o.frequency); l.start(now); l.stop(now + dur + 0.05); }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g); g.connect(c.destination); o.start(now); o.stop(now + dur + 0.05);
  }
  function noise(c, { t0 = 0, dur = 0.05, vol = 0.1, hp = 2500 }) {
    const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), now = c.currentTime + t0;
    f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol;
    s.buffer = buf; s.connect(f); f.connect(g); g.connect(c.destination); s.start(now);
  }

  const sfx = {
    /* casierie: clic mecanic + „ka-ching” + sclipire de monede */
    cash(c) {
      noise(c, { dur: 0.04, vol: 0.18, hp: 1800 });
      tone(c, { f: 1568, t0: 0.05, dur: 0.55, vol: 0.13, type: 'triangle' });
      tone(c, { f: 2093, t0: 0.13, dur: 0.75, vol: 0.12, type: 'triangle' });
      tone(c, { f: 3136, t0: 0.13, dur: 0.4, vol: 0.05, type: 'sine' });
      [0.34, 0.4, 0.47, 0.53].forEach((t, i) => noise(c, { t0: t, dur: 0.03, vol: 0.07, hp: 5000 + i * 600 }));
    },
    /* fluier de arbitru: două suflări cu vibrato */
    whistle(c) {
      tone(c, { f: 2750, f2: 3000, dur: 0.22, vol: 0.1, attack: 0.02, vib: { rate: 38, depth: 90 }, type: 'sine' });
      tone(c, { f: 2850, f2: 3100, t0: 0.27, dur: 0.38, vol: 0.1, attack: 0.02, vib: { rate: 38, depth: 90 }, type: 'sine' });
      noise(c, { dur: 0.6, vol: 0.015, hp: 3500 });
    },
    /* mesaj nou: două note scurte, discrete */
    pop(c) {
      tone(c, { f: 660, dur: 0.12, vol: 0.09, type: 'sine' });
      tone(c, { f: 990, t0: 0.09, dur: 0.2, vol: 0.09, type: 'sine' });
    },
    /* obiectiv atins: arpegiu triumfal + casierie */
    /* schimbare de temă: swoosh scurt + acord, diferit per temă */
    theme(c, id) {
      const seq = { obsidian: [392, 523, 659], emerald: [440, 554, 659, 880], inferno: [110, 165, 220], vortex: [523, 784, 1175, 1568] }[id] || [440, 660];
      seq.forEach((f, i) => tone(c, { f, f2: f * 1.5, t0: i * 0.09, dur: 0.4, vol: 0.08, type: id === 'inferno' ? 'sawtooth' : 'sine' }));
      noise(c, { dur: 0.35, vol: 0.05, hp: id === 'inferno' ? 700 : 3000 });
    },
    goal(c) {
      [523, 659, 784, 1047].forEach((f, i) => tone(c, { f, t0: i * 0.11, dur: 0.35, vol: 0.1, type: 'triangle' }));
      setTimeout(() => { if (soundOn()) sfx.cash(c); }, 450);
    }
  };
  function play(name) { if (!soundOn()) return; const c = ac(); if (c) try { sfx[name](c); } catch (e) {} }

  window.rgbFx = {
    ticketSaved() { play('whistle'); vibrate([60, 50, 60]); },
    win()         { play('cash');    vibrate([90, 60, 90, 60, 220]); },
    message()     { play('pop');     vibrate(45); },
    goal()        { play('goal');    vibrate([120, 70, 120, 70, 120, 70, 320]); },
    theme(id)     { if (!soundOn()) return; const c = ac(); if (c) try { sfx.theme(c, id); } catch (e) {} vibrate(id === 'inferno' ? [40, 30, 90] : 35); },
    isSound: soundOn, isHaptic: hapticOn,
    toggle(kind) {
      const k = kind === 'sound' ? 'rgb_fx_sound' : 'rgb_fx_haptic';
      const on = !pref(k); localStorage.setItem(k, on ? '1' : '0');
      if (on) { kind === 'sound' ? play('pop') : vibrate(60); }
      return on;
    }
  };
})();
