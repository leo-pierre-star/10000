/* Textes animés : titre géant, bandeau, notification, étiquette flottante, compteur. */
(() => {
  const { whoosh } = App.sounds;
  const { byId, createElement, splitLetters } = App.dom;
  const { randomBetween } = App.random;
  const { COLORS } = App.colors;
  const { isReducedMotion } = App.motion;
  const { onCancel, track } = App.scheduler;

  const HOSTS = ['fx-big', 'fx-banner', 'toast-wrap'];

  onCancel(() => {
    HOSTS.map(byId).forEach((host) => {
      gsap.killTweensOf(host.querySelectorAll('*'));
      host.replaceChildren();
    });
  });

  /* Les durées sont divisées par deux en mode « animations réduites ». */
  function adaptDuration(seconds) {
    return isReducedMotion() ? seconds / 2 : seconds;
  }

  function longestLength(words) {
    return Math.max(...words.map((word) => word.length));
  }

  /*
   * Titre géant au centre de l'écran (un mot par ligne), avec un sous-titre.
   * `hold` : durée d'affichage en secondes ; `maxWidth` : taille maximale d'une lettre, en vw.
   */
  function showTitle(text, {
    subtitle, hold = 0.9, maxWidth = 24, angle = randomBetween(-5, 5),
    color = COLORS.gold, outline = COLORS.blue, subtitleBackground = COLORS.red, subtitleColor = COLORS.cream,
  }) {
    const words = text.split(' ');
    const size = Math.min(maxWidth, 94 / (longestLength(words) * 0.9));

    const title = createElement('div', 'big-text');
    title.style.fontSize = `min(${size.toFixed(1)}vw, ${Math.round(size * 12)}px)`;
    title.style.color = color;
    title.style.setProperty('--sh', outline);
    const letters = words.flatMap((word) => {
      const line = createElement('div', 'big-line');
      title.append(line);
      return splitLetters(line, word);
    });

    const sub = createElement('div', 'big-sub', subtitle);
    sub.style.background = subtitleBackground;
    sub.style.color = subtitleColor;

    const item = createElement('div', 'big-item');
    item.style.setProperty('--rot', `${angle}deg`);
    item.append(title, sub);
    byId('fx-big').append(item);

    const timeline = gsap.timeline({ onComplete: () => item.remove() });
    if (isReducedMotion()) {
      timeline
        .fromTo(item, { opacity: 0 }, { opacity: 1, duration: 0.2 })
        .to(item, { opacity: 0, duration: 0.3 }, `+=${hold}`);
    } else {
      timeline
        .fromTo(item, { scale: 0.3, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.55, ease: 'elastic.out(1, 0.5)' })
        .fromTo(letters, { y: 60, rotation: () => randomBetween(-30, 30), opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 0.5, stagger: 0.04, ease: 'back.out(2.5)' }, 0)
        .to(item, { scale: 1.06, duration: hold, ease: 'sine.inOut' })
        .to(item, { scale: 2.2, opacity: 0, duration: 0.35, ease: 'power3.in' })
        .fromTo(sub, { y: 30, opacity: 0, scaleX: 0.5 }, { y: 0, opacity: 1, scaleX: 1, duration: 0.5, ease: 'elastic.out(1, 0.6)' }, 0.25);
    }
    return track(timeline);
  }

  const BAND_STYLES = [
    { background: COLORS.red, color: COLORS.cream },
    { background: COLORS.gold, color: COLORS.blue },
    { background: COLORS.orange, color: COLORS.blue },
    { background: COLORS.cream, color: COLORS.red },
  ];

  /* Bandeaux de couleur, un par texte, qui traversent l'écran. */
  function showBanner(lines, { hold, maxWidth, top = randomBetween(18, 48), silent = false }) {
    const size = Math.min(maxWidth, 92 / (longestLength(lines) * 0.88));
    const firstStyle = Math.floor(randomBetween(0, BAND_STYLES.length));

    const bands = lines.map((line, i) => {
      const band = createElement('div', 'band');
      const isOdd = i % 2 === 1;
      Object.assign(band.style, BAND_STYLES[(firstStyle + i) % BAND_STYLES.length], {
        fontSize: `min(${size.toFixed(1)}vw, ${Math.round(size * 9)}px)`,
        transform: `rotate(${(isOdd ? 1 : -1) * randomBetween(1, 3)}deg)`,
        marginLeft: isOdd ? '4vw' : '-3vw',
      });
      band.append(createElement('span', '', line));
      return band;
    });
    const item = createElement('div', 'banner-item');
    item.style.top = `${top}%`;
    item.append(...bands);
    byId('fx-banner').append(item);

    const timeline = gsap.timeline({ onComplete: () => item.remove() });
    timeline.fromTo(bands, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: adaptDuration(0.5), stagger: 0.14, ease: 'power4.out' });
    if (!isReducedMotion()) {
      timeline.fromTo(bands.map((band) => band.firstChild), { x: -60 }, { x: 0, duration: 0.7, stagger: 0.14, ease: 'power3.out' }, 0);
    }
    timeline.to(bands, { clipPath: 'inset(0 0% 0 100%)', duration: adaptDuration(0.4), stagger: 0.1, ease: 'power3.in' }, `+=${hold}`);
    if (!silent) whoosh();
    return track(timeline);
  }

  /* Notification en haut de l'écran. `tone` : '', 'warn' ou 'danger'. Un clic la ferme. */
  function showToast({ title, text, tone = '', duration = 3, angle = -1.5 }) {
    const toast = createElement('div', `toast ${tone}`);
    toast.append(createElement('b', '', title), createElement('span', '', text));
    byId('toast-wrap').append(toast);

    const timeline = gsap.timeline({ onComplete: () => toast.remove() });
    if (isReducedMotion()) {
      timeline.fromTo(toast, { opacity: 0 }, { opacity: 1, duration: 0.2 });
    } else {
      timeline.fromTo(toast, { y: -140, rotation: -6, opacity: 0 }, { y: 0, rotation: angle, opacity: 1, duration: 0.8, ease: 'elastic.out(1, 0.6)' });
    }
    timeline.to(toast, { opacity: 0, y: -40, duration: 0.3, ease: 'power2.in' }, `+=${duration}`);
    toast.addEventListener('click', () => timeline.progress(0.99));
    track(timeline);
  }

  /* Petit texte qui s'envole d'un élément (« +500 »). */
  function floatLabel(element, text, color = COLORS.gold) {
    const box = element.getBoundingClientRect();
    const label = createElement('div', 'float-label', text);
    Object.assign(label.style, { left: `${box.left + box.width * 0.55}px`, top: `${box.top + 6}px`, color });
    byId('fx-particles').append(label);

    const timeline = gsap.timeline({ onComplete: () => label.remove() });
    if (isReducedMotion()) {
      timeline.fromTo(label, { opacity: 0 }, { opacity: 1, duration: 0.2 }).to(label, { opacity: 0, duration: 0.4 }, '+=0.6');
    } else {
      timeline
        .fromTo(label, { y: 14, scale: 0.4, opacity: 0, rotation: -6 }, { y: -30, scale: 1.1, opacity: 1, rotation: 3, duration: 0.45, ease: 'back.out(3)' })
        .to(label, { y: -64, opacity: 0, duration: 0.6, ease: 'power1.in' }, '+=0.35');
    }
    track(timeline);
  }

  /* Fait défiler un nombre de `from` à `to`, en appelant `onUpdate` avec chaque valeur intermédiaire. */
  function countUp(from, to, { duration, ease, onUpdate }) {
    const counter = { value: from };
    return track(gsap.to(counter, {
      value: to, duration: adaptDuration(duration), ease,
      onUpdate: () => onUpdate(Math.round(counter.value)),
      onComplete: () => onUpdate(to),
    }));
  }

  App.texts = { showTitle, showBanner, showToast, floatLabel, countUp };
})();
