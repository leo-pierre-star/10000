/* Confettis, canons, feux d'artifice et pluie (bibliothèque canvas-confetti). */
(() => {
  const { byId } = App.dom;
  const { pickRandom, randomBetween } = App.random;
  const { firework } = App.instruments;
  const { COLORS, PALETTE } = App.colors;
  const { isReducedMotion } = App.motion;
  const { later, onCancel } = App.scheduler;
  const { flash } = App.screen;

  const shoot = window.confetti.create(byId('confetti-canvas'), { resize: true, useWorker: false });
  onCancel(() => shoot.reset());

  function fire(options) {
    const particleCount = isReducedMotion() ? Math.ceil(options.particleCount * 0.2) : options.particleCount;
    shoot({ ...options, particleCount, zIndex: 950 });
  }

  /* Position d'un élément, dans le repère de canvas-confetti (de 0 à 1). */
  function originOf(element) {
    const box = element.getBoundingClientRect();
    return { x: (box.left + box.width * 0.75) / window.innerWidth, y: (box.top + box.height / 2) / window.innerHeight };
  }

  function confettiFrom(element, colors, particleCount, options = {}) {
    fire({ particleCount, spread: 80, startVelocity: 38, ticks: 160, origin: originOf(element), colors, ...options });
  }

  /* Deux canons, en bas à gauche et en bas à droite. */
  function cannons(shots, gap = 0.22) {
    const common = { particleCount: 60, spread: 60, startVelocity: 62, colors: PALETTE, ticks: 220 };
    for (let i = 0; i < shots; i++) {
      later(i * gap, () => {
        fire({ ...common, angle: 60, origin: { x: 0, y: 0.85 } });
        fire({ ...common, angle: 120, origin: { x: 1, y: 0.85 } });
      });
    }
  }

  /* `silent` : quand la musique du moment se suffit à elle-même. */
  function fireworks(count, gap, { silent = false } = {}) {
    const palettes = [[COLORS.gold, COLORS.cream], [COLORS.orange, COLORS.gold], [COLORS.red, COLORS.orange], PALETTE];
    for (let i = 0; i < count; i++) {
      if (!silent) later(i * gap, () => firework());
      later(i * gap + 0.45, () => {
        fire({
          particleCount: 80, spread: 360, startVelocity: randomBetween(22, 34), ticks: 90, gravity: 0.8, decay: 0.92, scalar: 0.95,
          origin: { x: randomBetween(0.12, 0.88), y: randomBetween(0.12, 0.5) }, colors: pickRandom(palettes),
        });
        if (!isReducedMotion()) flash(COLORS.cream, 0.08, 0.3);
      });
    }
  }

  function confettiRain(duration) {
    const interval = 0.12;
    for (let i = 0; i < Math.round(duration / interval); i++) {
      later(i * interval, () => {
        fire({ particleCount: 5, angle: 90, spread: 140, startVelocity: 16, origin: { x: Math.random(), y: -0.05 }, colors: PALETTE, gravity: 0.7, ticks: 280 });
      });
    }
  }

  App.confetti = { fire, confettiFrom, cannons, fireworks, confettiRain };
})();
