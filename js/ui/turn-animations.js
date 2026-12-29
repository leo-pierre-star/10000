/* Met en scène le résultat d'un tour. Les étapes sont placées dans la file d'animations, l'une après l'autre. */
(() => {
  const { sounds } = App;
  const { BANNERS } = App.phrases;
  const { COLORS } = App.colors;
  const { vibrate } = App.motion;
  const { bustScene, demotionScene, emptyHandScene, milestoneScene, victoryScene } = App.scenes;
  const { enqueue, wait } = App.scheduler;
  const { burst } = App.screen;
  const { floatLabel, showBanner, showToast } = App.texts;
  const { formatNumber } = App.format;
  const { OPEN_MIN, TARGET, emptyHandStreak, findPlayer } = App.rules;
  const { pickRandom } = App.random;
  const { collapseCard, droopCard, getCardElement, popScore, rollScore, scrollToCard, wiggleCard } = App.playerCards;
  const { showWinScreen } = App.winScreen;

  const RANDOM_BANNER_CHANCE = 0.2;

  function showRandomBanner(lines = pickRandom(BANNERS)) {
    return showBanner(lines, { hold: 0.9, maxWidth: 15 });
  }

  /* De temps en temps, un bandeau d'ambiance après un score sans autre animation. */
  function maybeShowRandomBanner({ type, steals, milestones }) {
    const isPlainScore = type === 'score' && !steals.length && !milestones.length;
    if (isPlainScore && Math.random() < RANDOM_BANNER_CHANCE) enqueue(() => showRandomBanner());
  }

  function animatePoints({ playerId, points, before, after }) {
    const card = getCardElement(playerId);
    sounds.points(points);
    vibrate(points >= 1000 ? [30, 30, 70] : 20);
    floatLabel(card, `+${formatNumber(points)}`);
    burst(card, { count: Math.min(30, 10 + Math.round(points / 100)) });
    popScore(playerId);
    return rollScore(playerId, before, after);
  }

  async function animateSteal(game, thiefId, { victimId, from, to }) {
    scrollToCard(victimId);
    demotionScene({
      thief: findPlayer(game, thiefId).name,
      victim: findPlayer(game, victimId).name,
      thiefCard: getCardElement(thiefId),
    });
    floatLabel(getCardElement(victimId), `−${formatNumber(from - to)}`, COLORS.red);
    await collapseCard(victimId, from, to);
    await wait(0.5);
  }

  function animateScore(game, result) {
    const { playerId, steals, milestones } = result;
    const player = findPlayer(game, playerId);
    enqueue(() => animatePoints(result));
    steals.forEach((steal) => enqueue(() => animateSteal(game, playerId, steal)));
    milestones.forEach((thousands) => enqueue(() => {
      scrollToCard(playerId);
      return milestoneScene(thousands, { name: player.name, card: getCardElement(playerId) });
    }));
  }

  function animateWin(game, result) {
    enqueue(() => animatePoints(result));
    enqueue(() => {
      victoryScene();
      showWinScreen(game, { animate: true });
    });
  }

  function animateOpenFail(game, { playerId, points }) {
    enqueue(() => {
      sounds.error();
      vibrate([50, 40, 50]);
      floatLabel(getCardElement(playerId), `✕ ${formatNumber(points)}`, COLORS.red);
      wiggleCard(playerId);
      showToast({
        title: 'Pas encore ouvert !',
        text: `${findPlayer(game, playerId).name} a fait ${formatNumber(points)} : il faut au moins ${OPEN_MIN} points en un seul tour pour ouvrir. Score non compté.`,
        tone: 'warn', duration: 3.6,
      });
      return wait(0.5);
    });
  }

  function animateEmptyHand(game, { playerId }) {
    const player = findPlayer(game, playerId);
    enqueue(() => {
      droopCard(playerId);
      return emptyHandScene(emptyHandStreak(player), { name: player.name, card: getCardElement(playerId) });
    });
  }

  function animateBust(game, { playerId, before, points }) {
    const card = getCardElement(playerId);
    enqueue(() => {
      floatLabel(card, '✕', COLORS.red);
      wiggleCard(playerId);
      showToast({
        title: 'Trop haut !',
        text: `${findPlayer(game, playerId).name} aurait fait ${formatNumber(before + points)} : au-delà de ${formatNumber(TARGET)}, le tour compte 0.`,
        tone: 'danger', duration: 3.4,
      });
      return bustScene(card);
    });
  }

  const ANIMATIONS = {
    score: animateScore,
    win: animateWin,
    zero: animateEmptyHand,
    bust: animateBust,
    'open-fail': animateOpenFail,
  };

  /* `result` : voir playTurn() dans game/rules.js. */
  function animateTurn(game, result) {
    ANIMATIONS[result.type](game, result);
  }

  /* Alerte les joueurs que ce tour vient de mettre en danger, ou plus en danger qu'avant. */
  function animateNewDangers(dangersBefore, dangersAfter) {
    dangersAfter.forEach(({ level }, playerId) => {
      const previousLevel = dangersBefore.get(playerId)?.level ?? 0;
      if (level < 2 || level <= previousLevel) return;
      enqueue(() => {
        sounds.danger(level);
        vibrate(level === 3 ? [60, 40, 60, 40, 60] : [60, 40, 60]);
        floatLabel(getCardElement(playerId), '⚠ Danger !', COLORS.red);
        return wait(0.5);
      });
    });
  }

  App.turnAnimations = { showRandomBanner, maybeShowRandomBanner, animateTurn, animateNewDangers };
})();
