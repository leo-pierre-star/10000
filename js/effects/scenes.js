/* Grandes scènes : chacune combine son, vibration, textes et effets. */
(() => {
  const { sounds } = App;
  const { VICTORY_FINALE_AT, milestoneSound, victorySound } = App.celebrations;
  const { SAD_TUNES } = App.sadTunes;
  const { stageForStreak, tuneForStreak } = App.emptyHands;
  const { DEMOTION_LINES, DEMOTION_TITLES, EMPTY_HAND_WORDS, MILESTONE_TEXTS } = App.phrases;
  const { fillTemplate, formatNumber } = App.format;
  const { pickRandom, randomBetween } = App.random;
  const { COLORS, GOLDS, PALETTE, REDS } = App.colors;
  const { cannons, confettiFrom, confettiRain, fire, fireworks } = App.confetti;
  const { isReducedMotion, vibrate } = App.motion;
  const { later, wait } = App.scheduler;
  const { burst, flash, gloom, pulseTension, rainEmojis, shake } = App.screen;
  const { floatLabel, showBanner, showTitle, showToast } = App.texts;

  function waitForScene(seconds) {
    return wait(isReducedMotion() ? seconds / 2 : seconds);
  }

  /* ---------- Paliers de 1 000 ---------- */

  /* `duration` : temps avant l'animation suivante. `play` reçoit la carte du joueur et une fonction qui affiche le titre. */
  const MILESTONE_SCENES = {
    1: {
      duration: 1.5,
      play(card, title) {
        flash(COLORS.gold, 0.28, 0.5);
        burst(card, { count: 14 });
        title({ hold: 0.5, maxWidth: 22 });
      },
    },
    2: {
      duration: 1.7,
      play(card, title) {
        flash(COLORS.gold, 0.32, 0.55);
        burst(card, { count: 22, spread: 140 });
        confettiFrom(card, GOLDS, 30);
        title({ hold: 0.7, maxWidth: 22 });
      },
    },
    3: {
      duration: 2,
      play(card, title) {
        flash(COLORS.gold, 0.35, 0.6);
        confettiFrom(card, PALETTE, 130);
        title({ hold: 0.9 });
      },
    },
    4: {
      duration: 2.3,
      play(card, title) {
        flash(COLORS.orange, 0.35, 0.6);
        confettiFrom(card, PALETTE, 120);
        cannons(1);
        title({ hold: 1.1 });
      },
    },
    5: {
      duration: 3,
      play(card, title) {
        flash(COLORS.gold, 0.45, 0.7);
        confettiFrom(card, PALETTE, 150);
        cannons(3);
        showBanner(['MI-', 'PARCOURS'], { hold: 1.5, top: 22, maxWidth: 20 });
        later(1.6, () => title({ hold: 0.6, maxWidth: 20 }));
      },
    },
    6: {
      duration: 2.6,
      play(card, title) {
        flash(COLORS.orange, 0.4, 0.7);
        shake(7, 0.4);
        cannons(4);
        confettiFrom(card, PALETTE, 150);
        title({ hold: 1.4, color: COLORS.orange, outline: COLORS.cream });
      },
    },
    7: {
      duration: 3.2,
      play(card, title) {
        flash(COLORS.cream, 0.4, 0.6);
        fireworks(7, 0.38);
        title({ hold: 1.8 });
      },
    },
    8: {
      duration: 3.9,
      play(card, title) {
        flash(COLORS.gold, 0.5, 0.7);
        shake(9, 0.5);
        fireworks(9, 0.33, { silent: true });
        cannons(3, 0.35);
        later(2.25, () => { shake(6, 0.4); cannons(2, 0.3); }); // sur l'accord final
        title({ hold: 2.4, color: COLORS.orange, outline: COLORS.cream });
      },
    },
    9: {
      duration: 4.4,
      play(card, title) {
        pulseTension();
        title({ hold: 2.4, color: COLORS.red, outline: COLORS.cream, subtitleBackground: COLORS.gold, subtitleColor: COLORS.blue, angle: -3 });
        later(2.6, () => {
          flash(COLORS.orange, 0.5, 0.8);
          confettiFrom(card, REDS, 90);
        });
      },
    },
  };

  function milestoneVibration(thousands) {
    if (thousands >= 9) return [60, 80, 60, 300, 60, 80, 60];
    if (thousands >= 5) return [60, 40, 120];
    return [40];
  }

  function milestoneScene(thousands, { name, card }) {
    const { duration, play } = MILESTONE_SCENES[thousands];
    const subtitle = `${name} · ${MILESTONE_TEXTS[thousands]}`;
    milestoneSound(thousands);
    vibrate(milestoneVibration(thousands));
    play(card, (options) => showTitle(formatNumber(thousands * 1000), { subtitle, ...options }));
    return waitForScene(duration);
  }

  /* ---------- Mains vides ---------- */

  const TUNE_DELAY = 0.5; // la petite chute se fait entendre avant la musique

  /* Chaque main vide a sa petite chute ; la musique s'ajoute à partir de la troisième d'affilée. */
  function emptyHandScene(streak, { name, card }) {
    sounds.emptyHand();
    vibrate(streak >= 3 ? [60, 40, 60, 40, 120] : 40);
    floatLabel(card, streak >= 2 ? `Main vide ×${streak}` : 'Zilch !', COLORS.cream);

    const stage = stageForStreak(streak);
    if (!stage) {
      return Math.random() < 0.4
        ? showBanner([pickRandom(EMPTY_HAND_WORDS)], { hold: 0.5, maxWidth: 22 })
        : wait(0.5);
    }

    const message = fillTemplate(pickRandom(stage.messages), { name, count: streak });
    if (streak === 2) {
      showToast({ title: '2 mains vides d’affilée', text: message, tone: 'warn' });
      return wait(0.6);
    }

    // Plus la série est longue, plus l'écran s'assombrit, plus il pleut, plus la scène dure.
    const misery = Math.min(1, (streak - 3) / 15);
    const hold = 1 + 1.4 * misery;
    later(TUNE_DELAY, SAD_TUNES[tuneForStreak(streak)]);
    gloom(0.35 + 0.45 * misery, hold);
    if (stage.emojis) rainEmojis(stage.emojis, Math.round(10 + 25 * misery));
    showToast({ title: stage.title, text: `${name} : ${streak} mains vides d’affilée`, tone: streak >= 4 ? 'danger' : 'warn' });
    return showTitle(`${streak} D’AFFILÉE`, {
      subtitle: message, hold, color: COLORS.cream, outline: COLORS.red, maxWidth: 17,
    });
  }

  /* ---------- Rétrogradation, dépassement ---------- */

  function demotionScene({ thief, victim, thiefCard }) {
    sounds.demotion();
    vibrate([90, 40, 90, 40, 260]);
    flash(COLORS.red, 0.6, 0.9);
    shake(16, 0.75);
    showTitle(pickRandom(DEMOTION_TITLES), {
      subtitle: fillTemplate(pickRandom(DEMOTION_LINES), { thief, victim }),
      hold: 1.2, color: COLORS.red, outline: COLORS.cream, angle: randomBetween(-6, -2),
    });
    later(0.1, () => {
      confettiFrom(thiefCard, REDS, 110);
      burst(thiefCard, { colors: [COLORS.red, COLORS.orange], count: 24, spread: 150 });
    });
    later(0.45, () => confettiFrom(thiefCard, [COLORS.red, COLORS.orange], 60, { spread: 100, startVelocity: 45, ticks: 200 }));
  }

  function bustScene(card) {
    sounds.bust();
    vibrate([200, 60, 120, 60, 300]);
    flash(COLORS.red, 0.7, 0.9);
    shake(20, 0.8);
    showTitle('BOOM', { subtitle: 'Trop haut !', hold: 1, color: COLORS.orange, outline: COLORS.red, angle: -4, maxWidth: 30 });
    burst(card, { colors: REDS, count: 30, spread: 170 });
    return waitForScene(2);
  }

  /* ---------- Victoire ---------- */

  function victoryScene() {
    victorySound();
    vibrate([200, 80, 200, 80, 500]);
    flash(COLORS.gold, 0.6, 0.9);
    shake(10, 0.5);
    fire({ particleCount: 220, spread: 360, startVelocity: 55, origin: { x: 0.5, y: 0.45 }, colors: PALETTE, ticks: 260 });
    later(0.5, () => cannons(4, 0.28));
    later(1.4, () => fireworks(8, 0.4, { silent: true }));
    later(VICTORY_FINALE_AT, () => {
      cannons(4, 0.28);
      confettiRain(3.5);
    });
  }

  App.scenes = { milestoneScene, emptyHandScene, demotionScene, bustScene, victoryScene };
})();
