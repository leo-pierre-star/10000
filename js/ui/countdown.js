/* Décompte « 3, 2, 1, GO ! » avant une partie. */
(() => {
  const { sounds } = App;
  const { byId } = App.dom;
  const { COLORS } = App.colors;
  const { isReducedMotion, vibrate } = App.motion;
  const { track } = App.scheduler;
  const { randomBetween } = App.random;

  const STEP_DURATION = 0.8;
  const STEPS = [
    { n: 3, color: COLORS.red },
    { n: 2, color: COLORS.orange },
    { n: 1, color: COLORS.gold },
    { n: 0, color: COLORS.cream },
  ];

  function playCountdown() {
    const host = byId('countdown');
    const number = byId('countdown-n');
    host.hidden = false;

    const timeline = gsap.timeline({ onComplete: () => { host.hidden = true; } });
    STEPS.forEach(({ n, color }, i) => {
      const at = i * STEP_DURATION;
      const isGo = n === 0;
      timeline.call(() => {
        number.textContent = isGo ? 'GO !' : n;
        number.classList.toggle('go', isGo);
        number.style.color = color;
        sounds.countdown(n);
        vibrate(isGo ? [60, 40, 120] : 25);
      }, null, at);
      if (isReducedMotion()) {
        timeline.fromTo(number, { opacity: 0 }, { opacity: 1, duration: 0.15 }, at);
      } else {
        timeline
          .fromTo(number, { scale: 3, rotation: randomBetween(-25, 25), opacity: 0 }, { scale: 1, rotation: randomBetween(-8, 8), opacity: 1, duration: 0.55, ease: 'elastic.out(1, 0.5)' }, at)
          .to(number, { scale: 0.2, opacity: 0, duration: 0.18, ease: 'power3.in' }, at + 0.6);
      }
    });
    timeline.to({}, { duration: 0.05 }, STEPS.length * STEP_DURATION - 0.05);
    return track(timeline);
  }

  App.countdown = { playCountdown };
})();
