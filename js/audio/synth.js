/*
 * Synthétiseur minimal (Web Audio) : tous les sons de l'appli sont fabriqués ici, sans fichier audio.
 * Deux briques : `tone` (oscillateur) et `noise` (bruit filtré). Les instruments sont dans instruments.js.
 */
(() => {
  const { loadMuted, saveMuted } = App.storage;
  const { randomBetween } = App.random;

  const MASTER_VOLUME = 0.85;
  const SILENCE = 0.0001; // une rampe exponentielle ne peut pas atteindre 0

  let context = null;
  let master = null; // volume général (coupé en mode muet)
  let bus = null; // sons en cours, remplacé par stopAllSounds()
  let noiseBuffer = null;
  let muted = loadMuted();

  /* Numéro de note MIDI → fréquence en Hz (69 = la 440, 60 = do central, +12 = une octave). */
  function noteToFreq(note) {
    return 440 * 2 ** ((note - 69) / 12);
  }

  /* ---------- Contexte audio ---------- */

  function createNoiseBuffer() {
    const length = context.sampleRate * 2;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) samples[i] = randomBetween(-1, 1);
    return buffer;
  }

  function connectNewBus() {
    bus = context.createGain();
    bus.connect(master);
  }

  function ensureContext() {
    if (context) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    context = new AudioContext();
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.ratio.value = 6;
    compressor.connect(context.destination);
    master = context.createGain();
    master.gain.value = muted ? 0 : MASTER_VOLUME;
    master.connect(compressor);
    connectNewBus();
    noiseBuffer = createNoiseBuffer();
  }

  function resumeContext() {
    context?.resume().catch(() => { /* le prochain geste réessaiera */ });
  }

  /* iOS n'autorise le son que si le contexte est créé, puis utilisé, pendant un geste de l'utilisateur. */
  function unlockAudio() {
    ensureContext();
    if (!context) return;
    resumeContext();
    const silence = context.createBufferSource();
    silence.buffer = context.createBuffer(1, 1, 22050);
    silence.connect(context.destination);
    silence.start();
  }

  function initAudio() {
    const gestures = ['touchend', 'pointerdown', 'click', 'keydown'];
    const onGesture = () => {
      unlockAudio();
      if (context?.state === 'running') {
        gestures.forEach((type) => document.removeEventListener(type, onGesture, true));
      }
    };
    gestures.forEach((type) => document.addEventListener(type, onGesture, true));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && context?.state !== 'running') resumeContext();
    });
  }

  function isMuted() { return muted; }

  function setMuted(value) {
    muted = value;
    saveMuted(muted);
    if (master) master.gain.value = muted ? 0 : MASTER_VOLUME;
  }

  /* Coupe en douceur tout ce qui joue, y compris les notes déjà programmées. */
  function stopAllSounds() {
    if (!context) return;
    const oldBus = bus;
    oldBus.gain.setValueAtTime(1, context.currentTime);
    oldBus.gain.linearRampToValueAtTime(0, context.currentTime + 0.08);
    setTimeout(() => oldBus.disconnect(), 200);
    connectNewBus();
  }

  /* ---------- Briques sonores ---------- */

  /* Volume : montée en `attack` secondes, tenue jusqu'à `hold` (part de la durée), puis extinction. */
  function createEnvelope({ start, duration, volume, attack, hold = 0 }) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(SILENCE, start);
    gain.gain.linearRampToValueAtTime(volume, start + attack);
    if (hold) gain.gain.setValueAtTime(volume, Math.max(start + attack, start + duration * hold));
    gain.gain.exponentialRampToValueAtTime(SILENCE, start + duration);
    gain.connect(bus);
    return gain;
  }

  function createFilter({ type, freq, toFreq, q, start, duration }) {
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, start);
    if (toFreq) filter.frequency.exponentialRampToValueAtTime(toFreq, start + duration);
    if (q) filter.Q.value = q;
    return filter;
  }

  function addVibrato(oscillator, { rate, depth }, start, end) {
    const lfo = context.createOscillator();
    const amount = context.createGain();
    lfo.frequency.value = rate;
    amount.gain.value = depth;
    lfo.connect(amount).connect(oscillator.detune);
    lfo.start(start);
    lfo.stop(end);
  }

  /*
   * Joue une note.
   *   freq, toFreq       fréquence en Hz, et fréquence d'arrivée pour un glissando
   *   at, duration       début (dans `at` secondes) et durée
   *   type               'sine' (doux), 'triangle', 'square' ou 'sawtooth' (riche, vite agressif)
   *   lowpass, toLowpass filtre passe-bas en Hz : plus il est bas, plus le son est feutré
   *   detune             désaccord en centièmes de demi-ton
   *   vibrato            { rate: Hz, depth: centièmes de demi-ton }
   */
  function tone({
    freq, toFreq, at = 0, duration = 0.2, type = 'sine', volume = 0.25,
    attack = 0.006, hold, detune = 0, lowpass, toLowpass, vibrato,
  }) {
    if (muted) return;
    ensureContext();
    if (!context) return;

    const start = context.currentTime + at;
    const end = start + duration + 0.05;
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.detune.value = detune;
    oscillator.frequency.setValueAtTime(freq, start);
    if (toFreq) oscillator.frequency.exponentialRampToValueAtTime(toFreq, start + duration);
    if (vibrato) addVibrato(oscillator, vibrato, start, end);

    const envelope = createEnvelope({ start, duration, volume, attack, hold });
    if (lowpass) {
      oscillator.connect(createFilter({ type: 'lowpass', freq: lowpass, toFreq: toLowpass, start, duration })).connect(envelope);
    } else {
      oscillator.connect(envelope);
    }
    oscillator.start(start);
    oscillator.stop(end);
  }

  /* Joue du bruit filtré (souffle, explosion, pluie…). `filter` : 'lowpass', 'bandpass' ou 'highpass'. */
  function noise({
    filter = 'bandpass', freq = 1000, toFreq, q = 1, at = 0, duration = 0.3, volume = 0.25, attack = 0.004, hold,
  }) {
    if (muted) return;
    ensureContext();
    if (!context) return;

    const start = context.currentTime + at;
    const source = context.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;
    source
      .connect(createFilter({ type: filter, freq, toFreq, q, start, duration }))
      .connect(createEnvelope({ start, duration, volume, attack, hold }));
    source.start(start, Math.random());
    source.stop(start + duration + 0.05);
  }

  App.synth = { noteToFreq, initAudio, isMuted, setMuted, stopAllSounds, tone, noise };
})();
