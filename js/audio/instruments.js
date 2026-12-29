/*
 * Instruments fabriqués avec le synthétiseur.
 * Les notes sont des numéros MIDI (60 = do central), les temps et durées sont en secondes.
 */
(() => {
  const { noise, noteToFreq, tone } = App.synth;
  const { randomBetween } = App.random;

  /* ---------- Mélodies ---------- */

  /*
   * Enchaîne une suite de [note, nombre de temps] (note null = silence) sur l'instrument donné.
   * `play` reçoit (note, début, durée). Renvoie l'instant de fin.
   */
  function playMelody(notes, { at = 0, beat, play }) {
    let time = at;
    notes.forEach(([note, beats]) => {
      if (note !== null) play(note, time, beats * beat);
      time += beats * beat;
    });
    return time;
  }

  function arpeggio(notes, at, step, volume, type = 'triangle') {
    notes.forEach((note, i) => {
      tone({ freq: noteToFreq(note), at: at + i * step, duration: 0.35, type, volume, attack: 0.01 });
    });
  }

  function chord(notes, at, duration, volume, type = 'triangle') {
    notes.forEach((note) => {
      tone({ freq: noteToFreq(note), at, duration, type, volume: (volume / notes.length) * 1.6, attack: 0.02, hold: 0.5 });
    });
  }

  /* ---------- Vents et cordes ---------- */

  /* Cuivre éclatant. */
  function brass(note, at, duration, volume) {
    const freq = noteToFreq(note);
    const common = { at, duration, attack: 0.03, hold: 0.7 };
    tone({ ...common, freq, type: 'sawtooth', volume: volume * 0.55, lowpass: freq * 3, toLowpass: freq * 7 });
    tone({ ...common, freq, type: 'sawtooth', volume: volume * 0.45, lowpass: freq * 3, toLowpass: freq * 6, detune: 9 });
    tone({ ...common, freq: freq / 2, type: 'square', volume: volume * 0.2, lowpass: freq * 2 });
  }

  /* Cor d'orchestre : large et rond, sans aigus agressifs. */
  function horn(note, at, duration, volume) {
    const freq = noteToFreq(note);
    const common = { at, duration, attack: 0.05, hold: 0.7 };
    tone({ ...common, freq, type: 'sawtooth', volume: volume * 0.5, lowpass: freq * 2.5, toLowpass: freq * 5, detune: -6 });
    tone({ ...common, freq, type: 'sawtooth', volume: volume * 0.5, lowpass: freq * 2, toLowpass: freq * 3, detune: 6 });
    tone({ ...common, freq, type: 'triangle', volume: volume * 0.6 });
  }

  function violin(note, at, duration, volume) {
    const freq = noteToFreq(note);
    const common = { freq, at, duration: duration * 1.05, attack: 0.09, hold: 0.75, vibrato: { rate: 5.5, depth: 22 } };
    tone({ ...common, type: 'sawtooth', volume, lowpass: 1900 });
    tone({ ...common, type: 'triangle', volume: volume * 0.6 });
  }

  function accordion(note, at, duration, volume) {
    const common = { freq: noteToFreq(note), at, duration: duration * 0.95, attack: 0.015, hold: 0.75, lowpass: 2400 };
    tone({ ...common, type: 'sawtooth', volume: volume * 0.5, detune: -8 });
    tone({ ...common, type: 'square', volume: volume * 0.3, detune: 8 });
  }

  function organ(note, at, duration, volume) {
    const freq = noteToFreq(note);
    [[0.5, 0.5], [1, 1], [2, 0.5], [3, 0.2]].forEach(([harmonic, level]) => {
      tone({ freq: freq * harmonic, at, duration, type: 'triangle', volume: volume * level, attack: 0.02, hold: 0.85 });
    });
  }

  /* Voix de chœur « aaah ». */
  function choir(notes, at, duration, volume) {
    notes.forEach((note) => {
      [-7, 7].forEach((detune) => {
        tone({
          freq: noteToFreq(note), at, duration, type: 'sawtooth', volume: volume / notes.length,
          attack: 0.35, hold: 0.7, lowpass: 900, detune, vibrato: { rate: 4.5, depth: 14 },
        });
      });
    });
  }

  /* Langue de belle-mère (sans-gêne) : « pouêêêt ». */
  function partyHorn(at, duration, volume) {
    tone({ freq: 330, toFreq: 440, at, duration, type: 'sawtooth', volume, lowpass: 1500, attack: 0.03, hold: 0.8, vibrato: { rate: 28, depth: 60 } });
  }

  /* ---------- Percussions ---------- */

  function bell(freq, at, volume, duration = 0.9) {
    tone({ freq, at, duration, volume });
    tone({ freq: freq * 2.01, at, duration: duration * 0.6, volume: volume * 0.35 });
    tone({ freq: freq * 3.99, at, duration: duration * 0.3, volume: volume * 0.15, type: 'triangle' });
  }

  function thump(at, volume) {
    tone({ freq: 95, toFreq: 38, at, duration: 0.16, volume, attack: 0.004 });
    noise({ filter: 'lowpass', freq: 240, at, duration: 0.08, volume: volume * 0.4 });
  }

  function heartbeat(at, volume) {
    thump(at, volume);
    thump(at + 0.17, volume * 0.75);
  }

  /* Roulement de timbales qui enfle. */
  function timpaniRoll(at, duration, volume) {
    const step = 0.075;
    const hits = Math.round(duration / step);
    for (let i = 0; i < hits; i++) {
      tone({ freq: 98, toFreq: 82, at: at + i * step, duration: 0.22, volume: volume * (0.2 + (0.8 * i) / hits) });
    }
  }

  function clap(at, volume) {
    [0, 0.012, 0.026].forEach((delay) => {
      noise({ freq: 1500, q: 1.2, at: at + delay, duration: 0.09, volume });
    });
  }

  /* ---------- Ambiances ---------- */

  function sparkle(at) {
    for (let i = 0; i < 6; i++) {
      tone({ freq: noteToFreq(Math.floor(randomBetween(90, 102))), at: at + i * 0.045, duration: 0.14, volume: 0.05 });
    }
  }

  function applause(at, duration) {
    for (let i = 0; i < duration * 22; i++) {
      noise({
        freq: randomBetween(1800, 5300), q: 0.8, at: at + Math.random() * duration,
        duration: randomBetween(0.03, 0.08), volume: randomBetween(0.1, 0.16),
      });
    }
  }

  /* Clameur d'une foule en liesse. */
  function cheer(at, duration, volume) {
    noise({ freq: 700, toFreq: 1100, q: 1.6, at, duration, volume, attack: 0.35, hold: 0.5 });
    noise({ freq: 1500, toFreq: 1900, q: 2.5, at, duration, volume: volume * 0.5, attack: 0.5, hold: 0.5 });
  }

  /* Explosion de feu d'artifice, sans sifflement. */
  function deepBoom(at, volume) {
    noise({ filter: 'lowpass', freq: 600, toFreq: 80, at, duration: 0.5, volume, attack: 0.003 });
    tone({ freq: 110, toFreq: 40, at, duration: 0.4, volume: volume * 0.85 });
  }

  /* Fusée complète : sifflement, explosion, crépitement. */
  function firework(at = 0) {
    tone({ freq: 500, toFreq: 2000, at, duration: 0.45, volume: 0.05 });
    deepBoom(at + 0.45, 0.35);
    for (let i = 0; i < 7; i++) {
      noise({
        filter: 'highpass', freq: randomBetween(2500, 5500), q: 0.7, at: at + 0.5 + randomBetween(0, 0.45),
        duration: randomBetween(0.05, 0.11), volume: randomBetween(0.07, 0.18),
      });
    }
  }

  App.instruments = {
    playMelody,
    arpeggio,
    chord,
    brass,
    horn,
    violin,
    accordion,
    organ,
    choir,
    partyHorn,
    bell,
    thump,
    heartbeat,
    timpaniRoll,
    clap,
    sparkle,
    applause,
    cheer,
    deepBoom,
    firework,
  };
})();
