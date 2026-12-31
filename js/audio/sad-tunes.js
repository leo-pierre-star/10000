/*
 * Petites mélodies tristes (mais drôles) pour les séries de mains vides : toujours un air, jamais un bruitage.
 * Elles sont courtes, sauf le désespoir final. Le choix selon la longueur de la série se fait dans content/empty-hands.js.
 */
(() => {
  const { brass, clarinet, piano, playMelody, violin } = App.instruments;
  const { noteToFreq, tone } = App.synth;

  const SAD_TUNES = {
    /* « Wah wah wah waaah ». */
    trombone() {
      [58, 57, 56].forEach((note, i) => brass(note, i * 0.42, 0.4, 0.22));
      tone({
        freq: noteToFreq(55), toFreq: noteToFreq(52), at: 1.26, duration: 1.2, volume: 0.25,
        type: 'sawtooth', lowpass: 900, toLowpass: 300, vibrato: { rate: 6, depth: 40 },
      });
    },

    /* Clarinette qui dégringole demi-ton par demi-ton, sur un piano qui claudique. */
    tumblingClarinet() {
      const beat = 0.26;
      const melody = [[72, 1], [71, 1], [70, 1], [69, 1], [68, 1], [67, 3.5]];
      playMelody(melody, { beat, play: (note, at, duration) => clarinet(note, at, duration, 0.16) });
      [48, 55, 60, 53, 56, 48, 55].forEach((note, i) => piano(note, i * beat, 0.4, 0.2));
    },

    /* Piano solitaire qui descend une gamme mineure, de plus en plus lentement. */
    lonelyPiano() {
      const melody = [[74, 1], [72, 1], [70, 1], [69, 1.2], [67, 1.3], [64, 1.6], [65, 4]];
      const beat = 0.26;
      const end = playMelody(melody, { beat, play: (note, at) => piano(note, at, 1.2, 0.3) });
      [[50, 57], [46, 53], [45, 52]].forEach((chord, i) => chord.forEach((note) => piano(note, i * 2 * beat, 1.2, 0.18)));
      [50, 57, 62].forEach((note) => piano(note, end - 4 * beat, 1.4, 0.18));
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
