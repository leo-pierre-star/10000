/* Écran de victoire : vainqueur, classement et note de la partie. */
(() => {
  const { byId, createElement, splitLetters } = App.dom;
  const { isReducedMotion } = App.motion;
  const { track } = App.scheduler;
  const { formatNote, formatNumber, formatStars } = App.format;
  const { rateGame } = App.rating;
  const { findPlayer, ranking } = App.rules;
  const { computeAwards, computePlayerStats } = App.stats;
  const { randomBetween } = App.random;

  const screen = byId('win');
  const kicker = byId('win-kicker');
  const winnerName = byId('win-name');
  const rankingList = byId('ranking');
  const note = byId('win-note');
  const funFact = byId('win-fun');

  function renderRank({ rank, name, score }) {
    const item = createElement('li', `rank-${Math.min(rank, 4)}`);
    item.append(
      createElement('span', 'rk', rank === 1 ? '👑' : rank),
      createElement('span', 'nm', name),
      createElement('span', 'sc', formatNumber(score)),
    );
    return item;
  }

  function renderFunFact(game) {
    const award = computeAwards(computePlayerStats(game)).find(({ stat }) => stat === 'zeros');
    return award ? `${award.icon} ${award.title} : ${award.names} (${award.text})` : '';
  }

  /* Adapte la taille du nom à sa longueur, pour qu'il tienne sur une ligne. */
  function fitWinnerName(name) {
    const width = Math.max(name.length, 3) * 1.05 + 1.2; // largeur approximative, en em
    winnerName.style.fontSize = `min(${Math.min(11, 80 / width).toFixed(1)}vw, ${Math.round(480 / width)}px)`;
  }

  function render(game) {
    const { name } = findPlayer(game, game.winner);
    const rating = rateGame(game);
    winnerName.textContent = name;
    fitWinnerName(name);
    rankingList.replaceChildren(...ranking(game).map(renderRank));
    byId('win-note-num').textContent = formatNote(rating.note);
    byId('win-note-stars').textContent = formatStars(rating.stars);
    byId('win-note-label').textContent = rating.label;
    funFact.textContent = renderFunFact(game);
  }

  function showWinScreen(game, { animate }) {
    render(game);
    screen.hidden = false;

    const letters = splitLetters(byId('win-bravo'));
    const ranks = [...rankingList.children];
    const buttons = [...screen.querySelectorAll('.win-actions .btn')];
    const animated = [screen, kicker, winnerName, funFact, note, ...ranks, ...buttons];
    gsap.killTweensOf(animated);
    gsap.set(animated, { clearProps: 'opacity,transform,visibility' });
    if (!animate || isReducedMotion()) return;

    track(gsap.timeline()
      .fromTo(screen, { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0)
      .fromTo(kicker, { y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'back.out(2)' }, 0.2)
      .fromTo(letters, { y: 160, opacity: 0, rotation: () => randomBetween(-40, 40), scale: 0.3 }, { y: 0, opacity: 1, rotation: 0, scale: 1, duration: 1, stagger: 0.09, ease: 'elastic.out(1, 0.5)' }, 0.3)
      .fromTo(winnerName, { scale: 0, rotation: -12, opacity: 0 }, { scale: 1, rotation: -3, opacity: 1, duration: 1.1, ease: 'elastic.out(1, 0.45)' }, 0.9)
      .fromTo(ranks, { x: -120, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, stagger: 0.09, ease: 'back.out(1.8)' }, 1.4)
      .fromTo(note, { opacity: 0, scale: 0.4, rotation: -8 }, { opacity: 1, scale: 1, rotation: 0, duration: 0.9, ease: 'elastic.out(1, 0.5)', clearProps: 'opacity,transform' }, 1.6)
      .fromTo(funFact, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', clearProps: 'all' }, 1.7)
      .fromTo(buttons, { y: 50, opacity: 0, scale: 0.8 }, { y: 0, opacity: 1, scale: 1, duration: 0.7, stagger: 0.12, ease: 'elastic.out(1, 0.6)', clearProps: 'all' }, 1.8));
  }

  function hideWinScreen() {
    screen.hidden = true;
  }

  App.winScreen = { showWinScreen, hideWinScreen };
})();
