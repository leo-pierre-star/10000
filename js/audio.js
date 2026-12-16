/* Sons synthétisés (Web Audio API) : oscillateurs + bruit filtré, aucun fichier audio. */
var Sound = (function () {
  'use strict';

  var ctx = null;
  var master = null;
  var noiseBuf = null;
  var muted = Store.isMuted();
  var listeners = [];

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function ensure() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 6;
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.85;
    master.connect(comp);
    comp.connect(ctx.destination);
    var len = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  /* iOS : le contexte doit être créé/repris dans un geste utilisateur. */
  function unlock() {
    var c = ensure();
    if (!c) return;
    if (c.state !== 'running') { try { c.resume(); } catch (e) { /* ignore */ } }
    try {
      var b = c.createBuffer(1, 1, 22050);
      var s = c.createBufferSource();
      s.buffer = b;
      s.connect(c.destination);
      s.start(0);
    } catch (e) { /* ignore */ }
  }

  function bindUnlock() {
    var evs = ['touchend', 'pointerdown', 'click', 'keydown'];
    function handler() {
      unlock();
      if (ctx && ctx.state === 'running') {
        evs.forEach(function (e) { document.removeEventListener(e, handler, true); });
      }
    }
    evs.forEach(function (e) { document.addEventListener(e, handler, true); });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && ctx && ctx.state !== 'running') { try { ctx.resume(); } catch (e) { /* ignore */ } }
    });
  }

  function ready() {
    if (muted) return null;
    return ensure();
  }

  /* Oscillateur avec enveloppe ; o.f = fréquence, o.to = fréquence finale, o.lp = filtre passe-bas. */
  function tone(o) {
    var c = ready();
    if (!c) return;
    var t0 = c.currentTime + (o.at || 0);
    var dur = o.t || 0.2;
    var osc = c.createOscillator();
    var g = c.createGain();
    var v = o.v === undefined ? 0.25 : o.v;
    var a = o.a === undefined ? 0.006 : o.a;
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t0 + dur);
    if (o.detune) osc.detune.value = o.detune;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(v, t0 + a);
    if (o.hold) g.gain.setValueAtTime(v, t0 + dur * o.hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    var node = osc;
    if (o.lp) {
      var f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(o.lp, t0);
      if (o.lpTo) f.frequency.exponentialRampToValueAtTime(o.lpTo, t0 + dur);
      osc.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  /* Bruit filtré. */
  function noise(o) {
    var c = ready();
    if (!c) return;
    var t0 = c.currentTime + (o.at || 0);
    var dur = o.t || 0.3;
    var src = c.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    var f = c.createBiquadFilter();
    f.type = o.type || 'bandpass';
    f.frequency.setValueAtTime(o.f || 1000, t0);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    f.Q.value = o.q || 1;
    var g = c.createGain();
    var a = o.a === undefined ? 0.004 : o.a;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(o.v === undefined ? 0.25 : o.v, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t0, Math.random());
    src.stop(t0 + dur + 0.05);
  }

  function brass(note, at, dur, v) {
    var f = midi(note);
    tone({ f: f, t: dur, at: at, type: 'sawtooth', v: v * 0.55, lp: f * 3, lpTo: f * 7, a: 0.03, hold: 0.7 });
    tone({ f: f, t: dur, at: at, type: 'sawtooth', v: v * 0.45, detune: 9, lp: f * 3, lpTo: f * 6, a: 0.03, hold: 0.7 });
    tone({ f: f / 2, t: dur, at: at, type: 'square', v: v * 0.2, lp: f * 2, a: 0.03, hold: 0.7 });
  }

  function chord(notes, at, dur, v, type) {
    notes.forEach(function (n) { tone({ f: midi(n), t: dur, at: at, type: type || 'triangle', v: v / notes.length * 1.6, a: 0.02, hold: 0.5 }); });
  }

  function bell(f, at, v, dur) {
    dur = dur || 0.9;
    tone({ f: f, t: dur, at: at, type: 'sine', v: v });
    tone({ f: f * 2.01, t: dur * 0.6, at: at, type: 'sine', v: v * 0.35 });
    tone({ f: f * 3.99, t: dur * 0.3, at: at, type: 'triangle', v: v * 0.15 });
  }

  function arpeggio(notes, at, step, v, type) {
    notes.forEach(function (n, i) { tone({ f: midi(n), t: 0.35, at: at + i * step, type: type || 'triangle', v: v, a: 0.01 }); });
  }

  function thump(at, v) {
    tone({ f: 95, to: 38, t: 0.16, at: at, v: v, type: 'sine', a: 0.004 });
    noise({ type: 'lowpass', f: 240, t: 0.08, at: at, v: v * 0.4 });
  }

  function heartbeat(at, v) {
    thump(at, v);
    thump(at + 0.17, v * 0.75);
  }

  function crackle(at, v) {
    for (var i = 0; i < 7; i++) {
      noise({ type: 'highpass', f: 2500 + Math.random() * 3000, t: 0.05 + Math.random() * 0.06, at: at + Math.random() * 0.45, v: v * (0.4 + Math.random() * 0.6), q: 0.7 });
    }
  }

  var PENTA = [0, 2, 4, 7, 9];
  function noteForValue(value) {
    var idx = Math.max(0, Math.min(14, Math.floor(value / 100)));
    return 72 + 12 * Math.floor(idx / 5) + PENTA[idx % 5] - 12;
  }

  var api = {
    init: function () { bindUnlock(); },
    unlock: unlock,
    isMuted: function () { return muted; },
    setMuted: function (m) {
      muted = !!m;
      Store.setMuted(muted);
      if (master) master.gain.value = muted ? 0 : 0.85;
      listeners.forEach(function (fn) { fn(muted); });
    },
    onMuteChange: function (fn) { listeners.push(fn); },

    tap: function (i) { tone({ f: midi(67 + (i || 0) * 2), t: 0.09, v: 0.12, type: 'triangle' }); },
    key: function () { tone({ f: 620, t: 0.04, v: 0.06, type: 'square', lp: 1800 }); },
    click: function () { tone({ f: 330, to: 220, t: 0.07, v: 0.1, type: 'triangle' }); },
    clear: function () { tone({ f: 500, to: 180, t: 0.16, v: 0.12, type: 'triangle' }); noise({ f: 2500, t: 0.08, v: 0.05 }); },
    whoosh: function () { noise({ type: 'bandpass', f: 300, to: 3200, q: 0.8, t: 0.45, v: 0.14, a: 0.12 }); },
    pop: function () { tone({ f: 300, to: 900, t: 0.09, v: 0.14, type: 'sine' }); },
    undo: function () {
      tone({ f: 700, to: 250, t: 0.22, v: 0.14, type: 'sawtooth', lp: 1500 });
      tone({ f: 500, to: 200, t: 0.22, at: 0.1, v: 0.1, type: 'sawtooth', lp: 1200 });
    },
    ding: function (value) {
      var f = midi(noteForValue(value));
      bell(f, 0, 0.26, 0.9);
      if (value >= 1000) bell(f * 1.5, 0.09, 0.14, 0.7);
      tone({ f: f * 4, t: 0.12, at: 0, v: 0.05, type: 'sine' });
    },
    zero: function () {
      tone({ f: 330, to: 140, t: 0.45, v: 0.2, type: 'sawtooth', lp: 900 });
      tone({ f: 247, to: 110, t: 0.5, at: 0.2, v: 0.2, type: 'sawtooth', lp: 700 });
    },
    sadTrombone: function () {
      [[58, 0], [57, 0.42], [56, 0.84]].forEach(function (n) {
        brass(n[0], n[1] + 0.2, 0.4, 0.22);
      });
      tone({ f: midi(55), to: midi(52), t: 1.0, at: 1.6, v: 0.25, type: 'sawtooth', lp: 900, lpTo: 300 });
    },
    danger: function (level) {
      var n = level >= 3 ? 4 : 2;
      for (var i = 0; i < n; i++) {
        tone({ f: i % 2 ? 660 : 880, t: 0.14, at: i * 0.15, v: 0.16, type: 'square', lp: 2400 });
      }
      thump(0, 0.35);
    },
    error: function () {
      tone({ f: 220, t: 0.14, v: 0.18, type: 'square', lp: 900 });
      tone({ f: 165, t: 0.28, at: 0.15, v: 0.2, type: 'square', lp: 700 });
    },
    steal: function () {
      tone({ f: 900, to: 70, t: 1.1, v: 0.22, type: 'sawtooth', lp: 2200, lpTo: 120 });
      tone({ f: 450, to: 40, t: 1.2, at: 0.05, v: 0.2, type: 'square', lp: 900, lpTo: 90 });
      noise({ type: 'lowpass', f: 3000, to: 120, t: 1.0, v: 0.3, a: 0.02 });
      [67, 63, 60, 55].forEach(function (n, i) { tone({ f: midi(n), t: 0.3, at: 0.35 + i * 0.22, v: 0.14, type: 'sawtooth', lp: 900 }); });
      thump(0, 0.5);
    },
    boom: function () {
      noise({ type: 'lowpass', f: 2600, to: 60, t: 1.0, v: 0.55, a: 0.003 });
      tone({ f: 140, to: 28, t: 0.9, v: 0.6, type: 'sine', a: 0.003 });
      [62, 61, 60, 55].forEach(function (n, i) {
        tone({ f: midi(n), to: midi(n) * (i === 3 ? 0.7 : 0.97), t: i === 3 ? 0.9 : 0.28, at: 0.5 + i * 0.3, v: 0.16, type: 'sawtooth', lp: 800 });
      });
    },
    countdown: function (n) {
      if (n === 0) {
        brass(72, 0, 0.5, 0.25);
        brass(79, 0.02, 0.5, 0.2);
        bell(midi(96), 0, 0.12, 0.8);
      } else {
        tone({ f: midi(60 + (3 - n) * 2), t: 0.22, v: 0.28, type: 'square', lp: 1800 });
        tone({ f: midi(72 + (3 - n) * 2), t: 0.22, v: 0.1, type: 'sine' });
      }
    },
    sparkle: function (at) {
      at = at || 0;
      for (var i = 0; i < 6; i++) {
        tone({ f: midi(90 + Math.floor(Math.random() * 12)), t: 0.14, at: at + i * 0.045, v: 0.05, type: 'sine' });
      }
    },
    firework: function (at) {
      at = at || 0;
      tone({ f: 500, to: 2000, t: 0.45, at: at, v: 0.05, type: 'sine' });
      noise({ type: 'lowpass', f: 600, to: 80, t: 0.5, at: at + 0.45, v: 0.35, a: 0.003 });
      tone({ f: 110, to: 40, t: 0.4, at: at + 0.45, v: 0.3, type: 'sine' });
      crackle(at + 0.5, 0.18);
    },
    applause: function (dur) {
      dur = dur || 2;
      for (var i = 0; i < dur * 22; i++) {
        noise({ type: 'bandpass', f: 1800 + Math.random() * 3500, q: 0.8, t: 0.03 + Math.random() * 0.05, at: Math.random() * dur, v: 0.16 * (1 - 0.4 * Math.random()) });
      }
    },
    fanfare: function (big) {
      var v = 0.3;
      brass(60, 0, 0.18, v); brass(60, 0.2, 0.18, v); brass(60, 0.4, 0.18, v);
      brass(67, 0.6, 0.45, v); brass(64, 1.05, 0.2, v); brass(67, 1.25, 0.2, v);
      brass(72, 1.5, 1.1, v); brass(76, 1.5, 1.1, v * 0.8); brass(79, 1.5, 1.1, v * 0.8);
      noise({ type: 'lowpass', f: 800, t: 0.6, at: 1.5, v: 0.12 });
      bell(midi(96), 1.5, 0.12, 1.4);
      if (big) {
        brass(79, 2.6, 0.3, v); brass(84, 2.9, 1.6, v); brass(88, 2.9, 1.6, v * 0.8); brass(91, 2.9, 1.6, v * 0.7);
        chord([48, 55, 60, 64], 2.9, 1.6, 0.3, 'sawtooth');
        for (var i = 0; i < 10; i++) tone({ f: 90, to: 60, t: 0.1, at: 1.2 + i * 0.06, v: 0.15, type: 'sine' });
      }
    },
    milestone: function (k) {
      switch (k) {
        case 1:
          bell(midi(79), 0, 0.28, 1.0); bell(midi(86), 0.1, 0.2, 1.0); this.sparkle(0.1);
          break;
        case 2:
          arpeggio([72, 76, 79, 84], 0, 0.08, 0.2, 'triangle'); bell(midi(91), 0.3, 0.16, 1.0); this.sparkle(0.3);
          break;
        case 3:
          arpeggio([60, 64, 67, 72, 76, 79], 0, 0.07, 0.2, 'triangle'); chord([72, 76, 79], 0.45, 0.8, 0.22);
          this.sparkle(0.5);
          break;
        case 4:
          arpeggio([60, 64, 67, 72, 76, 79, 84], 0, 0.065, 0.2, 'triangle');
          chord([60, 64, 67, 72], 0.5, 0.9, 0.28, 'sawtooth'); bell(midi(96), 0.55, 0.14, 1.2); this.sparkle(0.6);
          break;
        case 5:
          chord([60, 64, 67], 0, 0.5, 0.25, 'sawtooth');
          chord([65, 69, 72], 0.4, 0.5, 0.25, 'sawtooth');
          chord([67, 71, 74], 0.8, 0.5, 0.25, 'sawtooth');
          chord([60, 64, 67, 72, 76], 1.2, 1.4, 0.32, 'sawtooth');
          arpeggio([72, 76, 79, 84, 88], 1.2, 0.07, 0.15, 'sine'); this.sparkle(1.3);
          break;
        case 6:
          brass(60, 0, 0.16, 0.26); brass(64, 0.18, 0.16, 0.26); brass(67, 0.36, 0.16, 0.26);
          brass(72, 0.54, 0.9, 0.28); brass(76, 0.54, 0.9, 0.22); bell(midi(96), 0.54, 0.12, 1.2);
          this.sparkle(0.6);
          break;
        case 7:
          this.fanfare(false); this.firework(1.0); this.firework(1.5);
          break;
        case 8:
          this.fanfare(true); this.firework(0.4); this.firework(1.2); this.firework(2.0);
          break;
        case 9:
          tone({ f: 60, to: 420, t: 2.6, v: 0.22, type: 'sawtooth', lp: 300, lpTo: 2400, a: 0.4 });
          noise({ type: 'bandpass', f: 400, to: 4000, q: 2, t: 2.6, v: 0.12, a: 0.6 });
          [0, 0.6, 1.1, 1.5, 1.85, 2.15, 2.4].forEach(function (t) { heartbeat(t, 0.55); });
          tone({ f: midi(48), t: 1.2, at: 2.6, v: 0.3, type: 'sawtooth', lp: 700 });
          tone({ f: midi(51), t: 1.2, at: 2.6, v: 0.25, type: 'sawtooth', lp: 700 });
          tone({ f: midi(54), t: 1.2, at: 2.6, v: 0.25, type: 'sawtooth', lp: 700 });
          break;
        default:
          this.ding(k * 1000);
      }
    }
  };
  return api;
})();
