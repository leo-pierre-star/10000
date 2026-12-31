/*
 * Petites mélodies tristes (mais drôles) pour les séries de mains vides : toujours un air, jamais un bruitage.
 * Les airs connus sont tous dans le domaine public.
 * Le choix de la musique selon la longueur de la série se fait dans content/empty-hands.js.
 */
(() => {
  const { bell, brass, chord, horn, organ, piano, playMelody, thump, violin } = App.instruments;
  const { noteToFreq, tone } = App.synth;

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
    trombone() { trombone([58, 57, 56], 0.42); },

    longTrombone() { trombone([60, 59, 58, 57, 56, 55], 0.36); },

    violin() {
      const lament = [[69, 1.5], [74, 0.5], [72, 1], [69, 1], [70, 1.5], [67, 0.5], [69, 2.5]];
      playMelody(lament, { beat: 0.45, play: (note, at, duration) => violin(note, at, duration, 0.13) });
    },

    /* « Ah ! vous dirai-je, maman » en mineur : la comptine tombe goutte à goutte. */
    rainyNurseryRhyme() {
      const melody = [
        [72, 1], [72, 1], [79, 1], [79, 1], [80, 1], [80, 1], [79, 2],
        [77, 1], [77, 1], [75, 1], [75, 1], [74, 1], [74, 1], [72, 3],
      ];
      playMelody(melody, { beat: 0.32, play: (note, at) => piano(note, at, 1.1, 0.22) });
      [48, 51, 53, 51, 50, 48, 55, 48].forEach((note, i) => piano(note, i * 0.64, 1.3, 0.16));
    },

    /* « Frère Jacques » en mineur, très endormi (comme dans la 1re symphonie de Mahler). */
    sleepyFrereJacques() {
      const melody = [
        [62, 1], [64, 1], [65, 1], [62, 1], [62, 1], [64, 1], [65, 1], [62, 1],
        [65, 1], [67, 1], [69, 2], [65, 1], [67, 1], [69, 2.5],
      ];
      playMelody(melody, { beat: 0.38, play: (note, at, duration) => horn(note, at, duration * 0.95, 0.2) });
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

    /* Le destin frappe à la porte : 5e symphonie de Beethoven (1808). */
    fate() {
      const motif = [[67, 1], [67, 1], [67, 1], [63, 6], [null, 1], [65, 1], [65, 1], [65, 1], [62, 8]];
      playMelody(motif, {
        beat: 0.2,
        play(note, at, duration) {
          [note, note - 12].forEach((voice) => brass(voice, at, duration * 0.9, 0.18));
          violin(note + 12, at, duration * 0.9, 0.06);
        },
      });
    },

    /* « Sonate au clair de lune » de Beethoven (1801). */
    moonlight() {
      const triplets = [
        [56, 61, 64], [56, 61, 64], [56, 61, 64], [56, 61, 64],
        [57, 61, 64], [57, 61, 64], [57, 62, 66], [57, 62, 66],
        [56, 60, 66], [56, 61, 64], [56, 61, 63], [54, 60, 63],
      ];
      const step = 0.17;
      const bass = [[49, 0], [45, 12], [42, 18], [44, 24]]; // [note, position en croches]
      triplets.flat().forEach((note, i) => piano(note, i * step, 1.2, 0.2));
      bass.forEach(([note, position]) => [note, note + 12].forEach((voice) => piano(voice, position * step, 2.2, 0.14)));
      [49, 61, 64, 68].forEach((note) => piano(note, 36 * step, 2.2, 0.17));
    },

    /* L'air du charmeur de serpents, joué à la flûte. */
    snakeCharmer() {
      const melody = [
        [69, 0.5], [71, 0.5], [72, 0.5], [71, 0.5], [69, 1], [null, 1],
        [69, 0.5], [71, 0.5], [72, 0.5], [76, 0.5], [71, 0.5], [72, 0.5], [69, 2],
      ];
      playMelody(melody, {
        beat: 0.56,
        play: (note, at, duration) => tone({
          freq: noteToFreq(note), at, duration, type: 'triangle', volume: 0.24, attack: 0.03, hold: 0.7, vibrato: { rate: 6, depth: 30 },
        }),
      });
      for (let i = 0; i < 8; i++) chord([45, 52, 57], i * 0.56, 0.3, 0.16);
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

    /* « La Lettre à Élise » de Beethoven (1810) en musique d'attente téléphonique. */
    holdMusic() {
      const melody = [
        [76, 1], [75, 1], [76, 1], [75, 1], [76, 1], [71, 1], [74, 1], [72, 1], [69, 3],
        [60, 1], [64, 1], [69, 1], [71, 3], [64, 1], [68, 1], [71, 1], [72, 4],
      ];
      playMelody(melody, {
        beat: 0.18,
        play: (note, at, duration) => tone({
          freq: noteToFreq(note), at, duration, type: 'square', volume: 0.12, attack: 0.01, hold: 0.7, lowpass: 1600,
        }),
      });
    },

    /* Thème du « Lac des cygnes » de Tchaïkovski (1877). */
    swanSong() {
      const melody = [
        [78, 2], [71, 0.5], [73, 0.5], [74, 0.5], [76, 0.5], [78, 1.5], [74, 0.5], [78, 1.5], [74, 0.5],
        [78, 1.5], [71, 0.5], [74, 0.5], [71, 0.5], [67, 0.5], [74, 0.5], [71, 2.5],
      ];
      playMelody(melody, { beat: 0.42, play: (note, at, duration) => violin(note, at, duration, 0.14) });
      [0, 2, 4, 6, 8, 10, 12].forEach((position) => chord([47, 59, 62, 66], position * 0.42, 0.8, 0.14));
    },

    /* « Dies irae » (chant grégorien des morts), chanté par un fantôme. */
    ghostlyDiesIrae() {
      const chant = [[72, 1], [71, 1], [72, 1], [69, 1], [71, 1], [67, 1], [69, 1], [69, 2.5]];
      playMelody(chant, {
        beat: 0.5,
        play(note, at, duration) {
          const voice = { at, duration: duration * 1.1, attack: 0.08, hold: 0.7, vibrato: { rate: 6, depth: 45 } };
          tone({ ...voice, freq: noteToFreq(note), volume: 0.2 });
          tone({ ...voice, freq: noteToFreq(note - 12), volume: 0.12, type: 'triangle' });
        },
      });
    },

    /* « L'Hymne à la joie » de Beethoven (1824), par une fanfare qui joue de plus en plus faux. */
    offKeyOdeToJoy() {
      const melody = [
        [64, 1], [64, 1], [65, 1], [67, 1], [67, 1], [65, 1], [64, 1], [62, 1],
        [60, 1], [60, 1], [62, 1], [64, 1], [64, 1.5], [62, 0.5], [62, 3],
      ];
      const beat = 0.3;
      playMelody(melody, {
        beat,
        play(note, at, duration) {
          const drift = 0.05 * (at / beat); // en demi-tons
          brass(note, at, duration * 0.9, 0.2);
          brass(note - drift, at, duration * 0.9, 0.16);
        },
      });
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
