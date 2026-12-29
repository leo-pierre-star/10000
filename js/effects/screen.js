/* Effets plein écran : flash, secousse, pulsation, pénombre, particules et chute d'emojis. */
(() => {
  const { byId, createElement } = App.dom;
  const { pickRandom, randomBetween } = App.random;
  const { GOLDS } = App.colors;
  const { isReducedMotion } = App.motion;
  const { onCancel, track } = App.scheduler;

  const OVERLAYS = ['#fx-flash', '#fx-pulse', '#fx-gloom'];
  const particleLayer = byId('fx-particles');

  onCancel(() => {
    gsap.killTweensOf([...OVERLAYS, '#app']);
    gsap.set(OVERLAYS, { opacity: 0 });
    gsap.set('#app', { x: 0, y: 0, rotation: 0, scale: 1 });
    particleLayer.replaceChildren();
  });

  function flash(color, opacity, duration) {
    const overlay = byId('fx-flash');
    overlay.style.background = color;
    const peak = isReducedMotion() ? Math.min(opacity, 0.25) : opacity;
    return track(gsap.timeline()
      .fromTo(overlay, { opacity: 0 }, { opacity: peak, duration: 0.06, ease: 'power1.out', overwrite: 'auto' })
      .to(overlay, { opacity: 0, duration, ease: 'power2.out' }));
  }

  /* Secoue toute l'appli, de moins en moins fort. */
  function shake(amplitude, duration) {
    if (isReducedMotion()) return;
    const stepDuration = 0.045;
    const steps = Math.round(duration / stepDuration);
    const timeline = gsap.timeline();
    for (let i = 0; i < steps; i++) {
      const strength = amplitude * (1 - i / steps);
      timeline.to('#app', {
        x: randomBetween(-strength, strength), y: randomBetween(-strength, strength),
        rotation: randomBetween(-strength, strength) * 0.04, duration: stepDuration, ease: 'none',
      });
    }
    timeline.to('#app', { x: 0, y: 0, rotation: 0, duration: 0.08 });
    track(timeline);
  }

  /* Battements de cœur rouges, calés sur le son du palier 9 000. */
  function pulseTension() {
    const overlay = byId('fx-pulse');
    const timeline = gsap.timeline();
    if (isReducedMotion()) {
      timeline.fromTo(overlay, { opacity: 0 }, { opacity: 0.35, duration: 0.6 }).to(overlay, { opacity: 0, duration: 0.8 }, '+=1.5');
      track(timeline);
      return;
    }
    [0, 0.6, 1.1, 1.5, 1.85, 2.15, 2.4].forEach((beat) => {
      timeline
        .to(overlay, { opacity: 0.9, duration: 0.07, ease: 'power2.out' }, beat)
        .to(overlay, { opacity: 0.25, duration: 0.1 }, beat + 0.09)
        .to(overlay, { opacity: 0.75, duration: 0.07 }, beat + 0.17)
        .to(overlay, { opacity: 0.2, duration: 0.25 }, beat + 0.26)
        .to('#app', { scale: 1.025, duration: 0.07, ease: 'power2.out' }, beat)
        .to('#app', { scale: 1, duration: 0.18 }, beat + 0.09);
    });
    timeline.to(overlay, { opacity: 0.9, duration: 0.08 }, 2.6).to(overlay, { opacity: 0, duration: 1.2, ease: 'power2.out' }, 2.7);
    track(timeline);
  }

  /* Plonge l'écran dans la pénombre pendant `duration` secondes. */
  function gloom(opacity, duration) {
    track(gsap.timeline()
      .to('#fx-gloom', { opacity, duration: 0.5, ease: 'power2.out' })
      .to('#fx-gloom', { opacity: 0, duration: 0.7, ease: 'power2.in' }, `+=${duration}`));
  }

  /* Fait pleuvoir des emojis du haut de l'écran. */
  function rainEmojis(emojis, count) {
    if (isReducedMotion()) return;
    const drops = Array.from({ length: count }, (_, i) => {
      const drop = createElement('span', 'falling-emoji', emojis[i % emojis.length]);
      drop.style.left = `${randomBetween(2, 92)}%`;
      drop.style.fontSize = `${randomBetween(24, 46)}px`;
      return drop;
    });
    particleLayer.append(...drops);
    const timeline = gsap.timeline({ onComplete: () => drops.forEach((drop) => drop.remove()) });
    drops.forEach((drop) => {
      timeline.to(drop, {
        y: window.innerHeight + 120, rotation: randomBetween(-90, 90),
        duration: randomBetween(1.8, 3), ease: 'power1.in',
      }, randomBetween(0, 1.4));
    });
    track(timeline);
  }

  /* Éclats qui jaillissent d'un élément. */
  function burst(element, { colors = GOLDS, count, spread = 110 }) {
    if (isReducedMotion()) return;
    const box = element.getBoundingClientRect();
    const shards = Array.from({ length: count }, () => {
      const shard = createElement('i', Math.random() < 0.4 ? 'particle sq' : 'particle');
      const size = randomBetween(6, 14);
      Object.assign(shard.style, {
        left: `${box.left + box.width * 0.8}px`, top: `${box.top + box.height / 2}px`,
        width: `${size}px`, height: `${size}px`, background: pickRandom(colors),
      });
      return shard;
    });
    particleLayer.append(...shards);
    const timeline = gsap.timeline({ onComplete: () => shards.forEach((shard) => shard.remove()) });
    shards.forEach((shard) => {
      const angle = randomBetween(0, Math.PI * 2);
      const distance = randomBetween(40, spread);
      timeline
        .to(shard, {
          x: Math.cos(angle) * distance, y: Math.sin(angle) * distance - randomBetween(10, 50),
          rotation: randomBetween(-360, 360), duration: randomBetween(0.6, 1.1), ease: 'power3.out',
        }, 0)
        .to(shard, { opacity: 0, scale: 0, duration: 0.4, ease: 'power1.in' }, 0.5);
    });
    track(timeline);
  }

  App.screen = { flash, shake, pulseTension, gloom, rainEmojis, burst };
})();
