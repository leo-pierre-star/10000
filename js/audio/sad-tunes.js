/*
 * Petites musiques tristes (mais drôles) pour les séries de mains vides.
 * Le choix de la musique selon la longueur de la série se fait dans content/empty-hands.js.
 */
(() => {
  const { bell, brass, clap, organ, piano, playMelody, thump, violin } = App.instruments;
  const { noise, noteToFreq, tone } = App.synth;

  /* « Wah wah wah waaah », avec une longue plainte à la fin. */
  function trombone(notes, beat) {
    notes.forEach((note, i) => brass(note, i * beat, beat * 0.95, 0.22));
    const last = notes.at(-1) - 1;
    tone({
      freq: noteToFreq(last), toFreq: noteToFreq(last - 3), at: notes.length * beat, duration: 1.2,
      volume: 0.25, type: 'sawtooth', lowpass: 900, toLowpass: 300, vibrato: { rate: 6, depth: 40 },
    });
  }

  const SAD_TUNES = {
    /* Deux notes résignées. */
    sigh() {
      playMelody([[64, 0.8], [60, 2]], { beat: 0.4, play: (note, at, duration) => violin(note, at, duration, 0.14) });
    },

    trombone() { trombone([58, 57, 56], 0.42); },

    longTrombone() { trombone([60, 59, 58, 57, 56, 55], 0.36); },

    violin() {
      const lament = [[69, 1.5], [74, 0.5], [72, 1], [69, 1], [70, 1.5], [67, 0.5], [69, 2.5]];
      playMelody(lament, { beat: 0.45, play: (note, at, duration) => violin(note, at, duration, 0.13) });
    },

    storm() {
      noise({ filter: 'highpass', freq: 2200, q: 0.5, duration: 4, volume: 0.05, attack: 0.6, hold: 0.7 });
      [0.2, 1.9].forEach((at) => {
        noise({ filter: 'lowpass', freq: 900, toFreq: 50, at, duration: 1.8, volume: 0.5, attack: 0.02 });
        tone({ freq: 70, toFreq: 30, at, duration: 1.4, volume: 0.4 });
      });
    },

    crickets() {
      [0, 0.9, 1.8, 2.7].forEach((at) => {
        [0, 0.07, 0.14, 0.21].forEach((chirp) => {
          tone({ freq: 3300, at: at + chirp, duration: 0.05, volume: 0.09 });
        });
      });
    },

    /* Marche funèbre de Chopin (1839, domaine public). */
    funeralMarch() {
      const march = [
        [58, 1], [58, 0.75], [58, 0.25], [58, 1],
        [61, 0.75], [60, 0.25], [60, 0.75], [58, 0.25], [58, 0.75], [57, 0.25], [58, 1.5],
      ];
      playMelody(march, {
        beat: 0.5,
        play(note, at, duration) {
          brass(note - 12, at, duration * 0.9, 0.2);
          tone({ freq: noteToFreq(note), at, duration, volume: 0.12, type: 'triangle' });
        },
      });
      for (let i = 0; i < 7; i++) thump(i * 0.5, 0.35);
    },

    /* Moniteur cardiaque : bip… bip…… biiiiiip. */
    flatline() {
      [0, 0.6, 1.3, 2.2].forEach((at) => tone({ freq: 740, at, duration: 0.12, volume: 0.1 }));
      tone({ freq: 740, at: 3.1, duration: 1.8, volume: 0.08, hold: 0.9 });
    },

    deathKnell() {
      [0, 1.3, 2.6].forEach((at) => {
        bell(noteToFreq(50), at, 0.35, 2.4);
        bell(noteToFreq(53) * 1.01, at, 0.15, 1.6);
      });
    },

    desertWind() {
      noise({ freq: 300, toFreq: 750, q: 4, duration: 2.2, volume: 0.35, attack: 1.2 });
      noise({ freq: 700, toFreq: 250, q: 4, at: 1.8, duration: 2.6, volume: 0.35, attack: 0.8 });
      const whistle = [[69, 1], [72, 0.5], [71, 0.5], [64, 3]];
      playMelody(whistle, {
        at: 0.8, beat: 0.5,
        play: (note, at, duration) => tone({ freq: noteToFreq(note), at, duration, volume: 0.09, attack: 0.06, hold: 0.7, vibrato: { rate: 5, depth: 25 } }),
      });
    },

    /* « Au clair de la lune » sur une boîte à musique qui ralentit et se désaccorde. */
    brokenMusicBox() {
      let at = 0;
      [72, 72, 72, 74, 76, 74, 72, 76, 74, 74, 72].forEach((note, i) => {
        bell(noteToFreq(note - 0.05 * i), at, 0.2, 0.8);
        at += 0.22 + 0.035 * i;
      });
    },

    /* Toccata en ré mineur attribuée à Bach (domaine public). */
    toccata() {
      const opening = [
        [69, 0.1], [67, 0.1], [69, 1], [null, 0.3],
        [67, 0.12], [65, 0.12], [64, 0.12], [62, 0.12], [61, 0.5], [62, 1.6],
      ];
      playMelody(opening, {
        beat: 1,
        play(note, at, duration) {
          organ(note, at, duration, 0.13);
          organ(note - 12, at, duration, 0.13);
        },
      });
    },

    gameOver() {
      [72, 68, 65, 62, 60, 56, 53, 50].forEach((note, i) => {
        tone({ freq: noteToFreq(note), at: i * 0.2, duration: 0.18, volume: 0.13, type: 'square', lowpass: 2000, hold: 0.8 });
      });
      tone({ freq: 146, toFreq: 40, at: 1.7, duration: 1.1, volume: 0.18, type: 'square', lowpass: 1200 });
    },

    /* Tonalité « occupé » du téléphone. */
    busyTone() {
      [0, 1, 2, 3].forEach((at) => tone({ freq: 440, at, duration: 0.5, volume: 0.13, attack: 0.02, hold: 0.95 }));
    },

    sinkingShip() {
      [[0, 1.1], [1.4, 1.8]].forEach(([at, duration]) => {
        [110, 138.6].forEach((freq) => {
          tone({ freq, at, duration, volume: 0.2, type: 'sawtooth', lowpass: 700, attack: 0.12, hold: 0.8 });
        });
      });
      for (let i = 0; i < 14; i++) {
        const freq = 180 + 40 * (i % 5);
        tone({ freq, toFreq: freq * 2.2, at: 2.8 + i * 0.11, duration: 0.09, volume: 0.12 });
      }
    },

    ghost() {
      [[440, 660, 0], [660, 415, 1.1], [415, 740, 2.2], [740, 220, 3.3]].forEach(([freq, toFreq, at]) => {
        tone({ freq, toFreq, at, duration: 1.25, volume: 0.13, attack: 0.15, hold: 0.8, vibrato: { rate: 6, depth: 45 } });
      });
    },

    /* Fanfare qui joue faux, puis un seul spectateur qui applaudit lentement. */
    offKeyFanfare() {
      const fanfare = [[60, 0.2], [60, 0.2], [60, 0.2], [66.6, 0.45], [63.5, 0.2], [66.3, 0.2], [70.6, 1.3]];
      playMelody(fanfare, {
        beat: 1,
        play(note, at, duration) {
          brass(note, at, duration * 0.9, 0.2);
          brass(note + 0.6, at, duration * 0.9, 0.12);
        },
      });
      [3, 3.6, 4.2, 4.8].forEach((at) => clap(at, 0.25));
    },

    /* Grand désespoir de cinéma : piano mélancolique en la mineur, puis violon éploré. */
    despair() {
      const beat = 0.24;
      const bars = [
        [57, 64, 69, 72, 69, 64], // la mineur
        [53, 60, 65, 69, 65, 60], // fa
        [48, 55, 64, 67, 64, 55], // do
        [52, 59, 64, 68, 64, 59], // mi
      ];
      bars.flat().forEach((note, i) => piano(note, i * beat, 1.3, 0.2));

      const lament = [[76, 4], [74, 1], [72, 1], [72, 4], [69, 2], [67, 3], [72, 1.5], [74, 1.5], [71, 4], [68, 2]];
      const end = playMelody(lament, { beat, play: (note, at, duration) => violin(note, at, duration, 0.12) });

      [45, 57, 60, 64, 69].forEach((note, i) => piano(note, end + i * 0.05, 2.4, 0.2));
      violin(69, end, 2, 0.12);
    },
  };

  App.sadTunes = { SAD_TUNES };
})();
