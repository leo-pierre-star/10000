/* Musiques de joie : paliers de 1 000 à 9 000, puis victoire à 10 000. */
(() => {
  const { accordion, applause, arpeggio, bell, brass, cheer, chord, clap, deepBoom, firework, heartbeat, horn, partyHorn, playMelody, sparkle, thump, timpaniRoll } = App.instruments;
  const { noise, noteToFreq, tone } = App.synth;

  /* ---------- Paliers ---------- */

  /* 7 000 : fanfare de cuivres et feu d'artifice. */
  function fanfare() {
    const volume = 0.3;
    [0, 0.2, 0.4].forEach((at) => brass(60, at, 0.18, volume));
    brass(67, 0.6, 0.45, volume);
    brass(64, 1.05, 0.2, volume);
    brass(67, 1.25, 0.2, volume);
    brass(72, 1.5, 1.1, volume);
    brass(76, 1.5, 1.1, volume * 0.8);
    brass(79, 1.5, 1.1, volume * 0.8);
    noise({ filter: 'lowpass', freq: 800, at: 1.5, duration: 0.6, volume: 0.12 });
    bell(noteToFreq(96), 1.5, 0.12, 1.4);
    firework(1);
    firework(1.5);
  }

  /*
   * 8 000 : grand final d'orchestre. L'ampleur vient des graves (timbales, cors, explosions sourdes)
   * et de l'harmonie, pas des aigus : rien de strident.
   */
  function orchestralFinale() {
    timpaniRoll(0, 1, 0.3);
    [48, 55, 60, 64].forEach((note) => {
      tone({ freq: noteToFreq(note), duration: 1.1, volume: 0.07, type: 'sawtooth', lowpass: 300, toLowpass: 1500, attack: 0.95 });
    });

    const chords = [
      { at: 1.05, duration: 0.6, notes: [41, 53, 60, 65, 69] }, // fa
      { at: 1.65, duration: 0.6, notes: [43, 55, 59, 65, 71] }, // sol
      { at: 2.25, duration: 2.2, notes: [36, 48, 55, 60, 64, 72] }, // do
    ];
    chords.forEach(({ at, duration, notes }) => {
      notes.forEach((note) => horn(note, at, duration, 0.14));
      thump(at, 0.3);
      deepBoom(at, 0.25);
    });
    playMelody([[60, 0.3], [65, 0.3], [67, 0.3], [71, 0.3], [72, 1.9]], {
      at: 1.05, beat: 1, play: (note, at, duration) => brass(note, at, duration, 0.26),
    });
    arpeggio([48, 52, 55, 60, 64, 67, 72, 76, 79], 2.3, 0.08, 0.16);
    timpaniRoll(2.4, 0.9, 0.16);
    deepBoom(3.4, 0.35);
  }

  /* 9 000 : tension, cœur qui s'emballe et accord menaçant. */
  function suspense() {
    tone({ freq: 60, toFreq: 420, duration: 2.6, volume: 0.22, type: 'sawtooth', lowpass: 300, toLowpass: 2400, attack: 0.4 });
    noise({ freq: 400, toFreq: 4000, q: 2, duration: 2.6, volume: 0.12, attack: 0.6 });
    [0, 0.6, 1.1, 1.5, 1.85, 2.15, 2.4].forEach((at) => heartbeat(at, 0.55));
    [48, 51, 54].forEach((note) => {
      tone({ freq: noteToFreq(note), at: 2.6, duration: 1.2, volume: 0.27, type: 'sawtooth', lowpass: 700 });
    });
  }

  const MILESTONE_SOUNDS = {
    1() {
      bell(noteToFreq(79), 0, 0.28, 1);
      bell(noteToFreq(86), 0.1, 0.2, 1);
      sparkle(0.1);
    },
    2() {
      arpeggio([72, 76, 79, 84], 0, 0.08, 0.2);
      bell(noteToFreq(91), 0.3, 0.16, 1);
      sparkle(0.3);
    },
    3() {
      arpeggio([60, 64, 67, 72, 76, 79], 0, 0.07, 0.2);
      chord([72, 76, 79], 0.45, 0.8, 0.22);
      sparkle(0.5);
    },
    4() {
      arpeggio([60, 64, 67, 72, 76, 79, 84], 0, 0.065, 0.2);
      chord([60, 64, 67, 72], 0.5, 0.9, 0.28, 'sawtooth');
      bell(noteToFreq(96), 0.55, 0.14, 1.2);
      sparkle(0.6);
    },
    5() {
      chord([60, 64, 67], 0, 0.5, 0.25, 'sawtooth');
      chord([65, 69, 72], 0.4, 0.5, 0.25, 'sawtooth');
      chord([67, 71, 74], 0.8, 0.5, 0.25, 'sawtooth');
      chord([60, 64, 67, 72, 76], 1.2, 1.4, 0.32, 'sawtooth');
      arpeggio([72, 76, 79, 84, 88], 1.2, 0.07, 0.15, 'sine');
      sparkle(1.3);
    },
    6() {
      brass(60, 0, 0.16, 0.26);
      brass(64, 0.18, 0.16, 0.26);
      brass(67, 0.36, 0.16, 0.26);
      brass(72, 0.54, 0.9, 0.28);
      brass(76, 0.54, 0.9, 0.22);
      bell(noteToFreq(96), 0.54, 0.12, 1.2);
      sparkle(0.6);
    },
    7: fanfare,
    8: orchestralFinale,
    9: suspense,
  };

  function milestoneSound(thousands) {
    MILESTONE_SOUNDS[thousands]();
  }

  /* ---------- Victoire ---------- */

  /* Galop d'« Orphée aux Enfers » (Offenbach, 1858, domaine public), alias le french cancan. */
  const CANCAN_MELODY = [
    [72, 2],
    [74, 0.5], [77, 0.5], [76, 0.5], [74, 0.5],
    [79, 1], [79, 1],
    [79, 0.5], [81, 0.5], [76, 0.5], [77, 0.5],
    [74, 1], [74, 1],
    [74, 0.5], [77, 0.5], [76, 0.5], [74, 0.5],
    [72, 0.5], [79, 0.5], [74, 0.5], [76, 0.5],
    [72, 1],
  ];
  /* Une basse par mesure de deux temps, avec son accord à contretemps. */
  const CANCAN_BASS = [
    [48, [60, 64, 67]], [43, [59, 62, 65]], [48, [60, 64, 67]], [48, [60, 64, 67]],
    [43, [59, 62, 65]], [43, [59, 62, 65]], [43, [59, 62, 65]], [48, [60, 64, 67]],
  ];

  const VICTORY_FINALE_AT = 5.1; // instant de l'accord final, pour synchroniser les confettis

  function victorySound() {
    const beat = 0.3;
    const start = 0.6;

    cheer(0, 1.4, 0.12);
    partyHorn(0, 0.45, 0.12);

    playMelody(CANCAN_MELODY, {
      at: start,
      beat,
      play(note, at, duration) {
        accordion(note, at, duration, 0.36);
        bell(noteToFreq(note), at, 0.16, 0.35);
      },
    });
    CANCAN_BASS.forEach(([bass, offbeatChord], bar) => {
      const at = start + bar * 2 * beat;
      [0, beat].forEach((offset) => {
        tone({ freq: noteToFreq(bass), at: at + offset, duration: 0.2, volume: 0.24, type: 'triangle' });
        thump(at + offset, 0.25);
        chord(offbeatChord, at + offset + beat / 2, 0.12, 0.24);
        clap(at + offset + beat / 2, 0.07);
      });
    });

    // « Ta-daaa ! », langues de belle-mère et ovation.
    [48, 60, 64, 67, 72].forEach((note) => horn(note, VICTORY_FINALE_AT, 1.4, 0.2));
    deepBoom(VICTORY_FINALE_AT, 0.4);
    partyHorn(VICTORY_FINALE_AT + 0.5, 0.35, 0.1);
    partyHorn(VICTORY_FINALE_AT + 0.95, 0.7, 0.1);
    cheer(VICTORY_FINALE_AT, 3, 0.16);
    applause(VICTORY_FINALE_AT, 3);
  }

  App.celebrations = { milestoneSound, VICTORY_FINALE_AT, victorySound };
})();
