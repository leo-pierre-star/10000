/* Sons de l'interface et des événements de jeu. Voir aussi celebrations.js (joie) et sad-tunes.js (tristesse). */
(() => {
  const { bell, brass, thump } = App.instruments;
  const { noise, noteToFreq, tone } = App.synth;

  /* ---------- Interface ---------- */

  /* Note de plus en plus haute selon la position du bouton. */
  function tap(position) {
    tone({ freq: noteToFreq(67 + position * 2), duration: 0.09, volume: 0.12, type: 'triangle' });
  }

  function click() {
    tone({ freq: 330, toFreq: 220, duration: 0.07, volume: 0.1, type: 'triangle' });
  }

  function pop() {
    tone({ freq: 300, toFreq: 900, duration: 0.09, volume: 0.14 });
  }

  function clear() {
    tone({ freq: 500, toFreq: 180, duration: 0.16, volume: 0.12, type: 'triangle' });
    noise({ freq: 2500, duration: 0.08, volume: 0.05 });
  }

  function whoosh() {
    noise({ freq: 300, toFreq: 3200, q: 0.8, duration: 0.45, volume: 0.14, attack: 0.12 });
  }

  function undo() {
    tone({ freq: 700, toFreq: 250, duration: 0.22, volume: 0.14, type: 'sawtooth', lowpass: 1500 });
    tone({ freq: 500, toFreq: 200, at: 0.1, duration: 0.22, volume: 0.1, type: 'sawtooth', lowpass: 1200 });
  }

  function error() {
    tone({ freq: 220, duration: 0.14, volume: 0.18, type: 'square', lowpass: 900 });
    tone({ freq: 165, at: 0.15, duration: 0.28, volume: 0.2, type: 'square', lowpass: 700 });
  }

  /* Décompte 3, 2, 1, puis « GO ! » à 0. */
  function countdown(n) {
    if (n === 0) {
      brass(72, 0, 0.5, 0.25);
      brass(79, 0.02, 0.5, 0.2);
      bell(noteToFreq(96), 0, 0.12, 0.8);
      return;
    }
    const step = (3 - n) * 2;
    tone({ freq: noteToFreq(60 + step), duration: 0.22, volume: 0.28, type: 'square', lowpass: 1800 });
    tone({ freq: noteToFreq(72 + step), duration: 0.22, volume: 0.1 });
  }

  /* ---------- Événements de jeu ---------- */

  const PENTATONIC = [0, 2, 4, 7, 9];

  /* Points marqués : plus le score est gros, plus la note est haute. */
  function points(value) {
    const step = Math.min(14, Math.floor(value / 100));
    const freq = noteToFreq(60 + 12 * Math.floor(step / 5) + PENTATONIC[step % 5]);
    bell(freq, 0, 0.26);
    if (value >= 1000) bell(freq * 1.5, 0.09, 0.14, 0.7);
    tone({ freq: freq * 4, duration: 0.12, volume: 0.05 });
  }

  /* Main vide : plus la série est longue, plus la chute est grave, longue et chevrotante. */
  function emptyHand(streak) {
    const misery = Math.min(1, (streak - 1) / 12);
    const pitch = 2 ** -misery; // jusqu'à une octave plus bas
    const stretch = 1 + misery;
    const common = { volume: 0.2, type: 'sawtooth', vibrato: { rate: 7, depth: 70 * misery } };
    tone({ ...common, freq: 330 * pitch, toFreq: 140 * pitch, duration: 0.45 * stretch, lowpass: 900 });
    tone({ ...common, freq: 247 * pitch, toFreq: 110 * pitch, at: 0.2 * stretch, duration: 0.5 * stretch, lowpass: 700 });
  }

  /* Sirène : un adversaire est tout proche (level 2 ou 3). */
  function danger(level) {
    const beeps = level >= 3 ? 4 : 2;
    for (let i = 0; i < beeps; i++) {
      tone({ freq: i % 2 ? 660 : 880, at: i * 0.15, duration: 0.14, volume: 0.16, type: 'square', lowpass: 2400 });
    }
    thump(0, 0.35);
  }

  /* Rétrogradation : grande chute. */
  function demotion() {
    tone({ freq: 900, toFreq: 70, duration: 1.1, volume: 0.22, type: 'sawtooth', lowpass: 2200, toLowpass: 120 });
    tone({ freq: 450, toFreq: 40, at: 0.05, duration: 1.2, volume: 0.2, type: 'square', lowpass: 900, toLowpass: 90 });
    noise({ filter: 'lowpass', freq: 3000, toFreq: 120, duration: 1, volume: 0.3, attack: 0.02 });
    [67, 63, 60, 55].forEach((note, i) => {
      tone({ freq: noteToFreq(note), at: 0.35 + i * 0.22, duration: 0.3, volume: 0.14, type: 'sawtooth', lowpass: 900 });
    });
    thump(0, 0.5);
  }

  /* Dépassement des 10 000 : explosion, puis quatre notes dépitées. */
  function bust() {
    noise({ filter: 'lowpass', freq: 2600, toFreq: 60, duration: 1, volume: 0.55, attack: 0.003 });
    tone({ freq: 140, toFreq: 28, duration: 0.9, volume: 0.6, attack: 0.003 });
    [62, 61, 60].forEach((note, i) => {
      const freq = noteToFreq(note);
      tone({ freq, toFreq: freq * 0.97, at: 0.5 + i * 0.3, duration: 0.28, volume: 0.16, type: 'sawtooth', lowpass: 800 });
    });
    const last = noteToFreq(55);
    tone({ freq: last, toFreq: last * 0.7, at: 1.4, duration: 0.9, volume: 0.16, type: 'sawtooth', lowpass: 800 });
  }

  App.sounds = { tap, click, pop, clear, whoosh, undo, error, countdown, points, emptyHand, danger, demotion, bust };
})();
