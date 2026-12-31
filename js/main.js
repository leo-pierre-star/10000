/* Point d'entrée : enchaîne création de la partie, décompte et tableau de scores. */
(() => {
  const { click } = App.sounds;
  const { initAudio } = App.synth;
  const { FIRST_BANNER } = App.phrases;
  const { initDevTools } = App.dev;
  const { cancelAll, ignoreCancellation, later } = App.scheduler;
  const { createGame, createRematch } = App.rules;
  const { clearGame, loadGame } = App.storage;
  const { getGame, hideBoardScreen, initBoardScreen, showBoardScreen } = App.boardScreen;
  const { initConfirmDialog } = App.confirmDialog;
  const { playCountdown } = App.countdown;
  const { hideSetupScreen, initSetupScreen, showSetupScreen } = App.setupScreen;
  const { initOffline } = App.offline;
  const { initScoreboard } = App.scoreboard;
  const { initStatsPanel } = App.statsPanel;
  const { initTooltip } = App.tooltip;
  const { showRandomBanner } = App.turnAnimations;

  let isStarting = false; // évite un double départ pendant le décompte

  async function startGame(game, hideCurrentScreen) {
    if (isStarting) return;
    isStarting = true;
    try {
      await hideCurrentScreen();
      await playCountdown();
      showBoardScreen(game);
      later(0.9, () => showRandomBanner(FIRST_BANNER));
    } catch (error) {
      ignoreCancellation(error);
    } finally {
      isStarting = false;
    }
  }

  function leaveBoard() {
    cancelAll();
    click();
    hideBoardScreen();
  }

  function backToSetup() {
    leaveBoard();
    clearGame();
    showSetupScreen();
  }

  initAudio();
  initTooltip();
  initStatsPanel(); // avant la confirmation : Échap doit d'abord fermer celle-ci, qui s'ouvre par-dessus
  initConfirmDialog();
  initScoreboard();
  initSetupScreen({ onStart: (names) => startGame(createGame(names), hideSetupScreen) });
  initBoardScreen({
    onNewGame: backToSetup,
    onRematch: () => startGame(createRematch(getGame()), leaveBoard),
  });
  initDevTools();
  initOffline();

  const savedGame = loadGame();
  if (savedGame) showBoardScreen(savedGame);
  else showSetupScreen();
})();
