/* Écran 2 : tableau de scores. Ce module détient la partie en cours (`game`) et relie les règles à l'affichage. */
(() => {
  const { sounds } = App;
  const { isMuted, setMuted } = App.synth;
  const { byId } = App.dom;
  const { COLORS } = App.colors;
  const { isReducedMotion, vibrate } = App.motion;
  const { cancelAll, enqueue } = App.scheduler;
  const { floatLabel, showToast } = App.texts;
  const { rateGame } = App.rating;
  const { createGameId, findPlayer, playTurn, ranking, setActivePlayer, undoTurn } = App.rules;
  const { findDangers } = App.threats;
  const { addToHistory, removeFromHistory, saveGame } = App.storage;
  const { closeConfirmDialog, confirmDialog } = App.confirmDialog;
  const { animateCardsIn, createCards, getCardElement, resetCardPoses, rollScore, scrollToCard, syncCards, wiggleCard } = App.playerCards;
  const { closeScoreboard, openScoreboard } = App.scoreboard;
  const { closeStatsPanel, openStatsPanel } = App.statsPanel;
  const { animateNewDangers, animateTurn, maybeShowRandomBanner } = App.turnAnimations;
  const { animateTurnEntryIn, initTurnEntry, resetTurnEntry, syncTurnEntry } = App.turnEntry;
  const { hideWinScreen, showWinScreen } = App.winScreen;
  const { keepScreenOn } = App.wakeLock;

  const screen = byId('screen-board');
  let game = null;
  let isHandoverPending = false; // le tour est joué, mais ses animations retiennent encore l'écran sur son joueur

  function getGame() {
    return game;
  }

  /* ---------- Synchronisation de l'affichage ---------- */

  /*
   * Met tout à jour sauf les scores des cartes, qui ont leur propre animation.
   * `active` : joueur à montrer comme actif, s'il diffère de celui de la partie (voir play).
   */
  function sync({ animate, active = game.active }) {
    const shownGame = { ...game, active };
    isHandoverPending = active !== game.active;
    syncCards(shownGame, { animate });
    syncTurnEntry(shownGame);
    byId('btn-undo').disabled = !game.moves.length;
  }

  function setGame(newGame) {
    game = newGame;
    saveGame(game);
    keepScreenOn(!game.winner);
  }

  /* Coupe les animations en cours et affiche tout de suite leur état final. */
  function interruptAnimations() {
    cancelAll();
    resetCardPoses(game);
  }

  function scrollToActiveCard() {
    if (!game.winner) scrollToCard(game.players[game.active].id);
  }

  /* Passe l'affichage au joueur suivant. */
  function handOver() {
    sync({ animate: true });
    scrollToActiveCard();
  }

  /* Le joueur suivant n'attend pas la fin des animations : on lui passe la main dès qu'il touche à l'écran. */
  function handOverNow() {
    if (!isHandoverPending) return;
    interruptAnimations();
    handOver();
  }

  /* ---------- Actions ---------- */

  function recordFinishedGame() {
    const { note, stars, label, turnsPerPlayer } = rateGame(game);
    addToHistory({
      id: game.id,
      date: Date.now(),
      winner: findPlayer(game, game.winner).name,
      players: ranking(game).map(({ name, score }) => ({ name, score })),
      rounds: turnsPerPlayer,
      note, stars, label,
    });
  }

  /*
   * Joue le tour du joueur actif (0 = main vide). La partie est enregistrée tout de suite, mais l'écran reste
   * sur ce joueur pendant ses animations (score, rétrogradation, palier) avant de passer au suivant.
   */
  function play(points) {
    if (game.winner) return;
    interruptAnimations();

    const playedBy = game.active;
    const dangersBefore = findDangers(game);
    const { game: newGame, result } = playTurn(game, points);
    setGame(newGame);
    resetTurnEntry();
    sync({ animate: true, active: playedBy });
    scrollToCard(result.playerId);

    animateTurn(game, result);
    if (result.type === 'win') {
      recordFinishedGame();
      return;
    }
    enqueue(handOver);
    if (result.type === 'score') animateNewDangers(dangersBefore, findDangers(game));
    maybeShowRandomBanner(result);
  }

  function undo() {
    const undone = undoTurn(game);
    if (!undone) return;
    const previousGame = game;
    interruptAnimations();
    hideWinScreen();
    if (previousGame.winner) removeFromHistory(previousGame.id);
    setGame(undone.game);

    sounds.undo();
    vibrate(20);
    sync({ animate: true });
    game.players.forEach(({ id, score }, i) => {
      const previousScore = previousGame.players[i].score;
      if (previousScore === score) return;
      rollScore(id, previousScore, score, { duration: 0.7, ease: 'power2.inOut' });
      floatLabel(getCardElement(id), 'Annulé', COLORS.cream);
      wiggleCard(id);
    });
    scrollToActiveCard();
    showToast({ title: 'Coup annulé', text: `${findPlayer(game, undone.playerId).name} reprend son tour.`, duration: 1.6, angle: 0 });
  }

  function selectPlayer(index) {
    handOverNow();
    if (game.winner || index === game.active) return;
    setGame(setActivePlayer(game, index));
    sounds.pop();
    vibrate(10);
    sync({ animate: true });
  }

  /* ---------- Son ---------- */

  function syncSoundButton() {
    const button = byId('btn-sound');
    button.setAttribute('aria-pressed', isMuted());
    button.setAttribute('aria-label', isMuted() ? 'Activer le son' : 'Couper le son');
    button.classList.toggle('muted', isMuted());
  }

  function toggleSound() {
    setMuted(!isMuted());
    syncSoundButton();
    sounds.points(500);
  }

  /* ---------- Affichage de l'écran ---------- */

  /* Remplace la partie affichée, sans animation d'entrée. */
  function replaceGame(newGame) {
    cancelAll();
    setGame(newGame);
    resetTurnEntry();
    hideWinScreen();
    createCards(game, { onSelect: selectPlayer });
    sync({ animate: false });
  }

  function showBoardScreen(newGame) {
    replaceGame({ ...newGame, id: newGame.id ?? createGameId() });
    screen.hidden = false;
    if (game.winner) showWinScreen(game, { animate: false });
    if (!isReducedMotion()) {
      animateCardsIn();
      animateTurnEntryIn();
      gsap.from('.topbar > *', { y: -40, opacity: 0, duration: 0.6, stagger: 0.08, ease: 'back.out(2)', clearProps: 'all' });
    }
    scrollToActiveCard();
  }

  function hideBoardScreen() {
    screen.hidden = true;
    keepScreenOn(false);
    hideWinScreen();
    closeScoreboard();
    closeStatsPanel();
    closeConfirmDialog();
  }

  /* `onNewGame` revient à la création de partie ; `onRematch` relance une partie avec les mêmes joueurs. */
  function initBoardScreen({ onNewGame, onRematch }) {
    initTurnEntry({ onPlay: play });
    ['pointerdown', 'click', 'input'].forEach((type) => byId('entry').addEventListener(type, handOverNow, true));
    syncSoundButton();

    byId('btn-undo').addEventListener('click', undo);
    byId('btn-win-undo').addEventListener('click', undo);
    byId('btn-sound').addEventListener('click', toggleSound);
    byId('btn-scores').addEventListener('click', () => openScoreboard(game));
    ['btn-stats', 'btn-win-stats', 'win-note'].forEach((id) => {
      byId(id).addEventListener('click', () => openStatsPanel(game));
    });
    byId('btn-rematch').addEventListener('click', onRematch);
    byId('btn-win-new').addEventListener('click', onNewGame);
    byId('btn-new').addEventListener('click', async () => {
      sounds.click();
      const confirmed = await confirmDialog({
        title: 'Nouvelle partie ?',
        text: 'La partie en cours et tous les scores seront effacés.',
        confirmLabel: 'Oui, recommencer',
      });
      if (confirmed) onNewGame();
    });
  }

  App.boardScreen = { getGame, play, replaceGame, showBoardScreen, hideBoardScreen, initBoardScreen };
})();
