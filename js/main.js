/* Point d'entrée : enchaîne création de la partie, décompte et tableau de scores. */
import { click } from './audio/sounds.js';
import { initAudio } from './audio/synth.js';
import { FIRST_BANNER } from './content/phrases.js';
import { initDevTools } from './dev.js';
import { cancelAll, ignoreCancellation, later } from './effects/scheduler.js';
import { createGame, createRematch } from './game/rules.js';
import { clearGame, loadGame } from './storage.js';
import { getGame, hideBoardScreen, initBoardScreen, showBoardScreen } from './ui/board-screen.js';
import { initConfirmDialog } from './ui/confirm-dialog.js';
import { playCountdown } from './ui/countdown.js';
import { hideSetupScreen, initSetupScreen, showSetupScreen } from './ui/setup-screen.js';
import { initStatsPanel } from './ui/stats-panel.js';
import { initTooltip } from './ui/tooltip.js';
import { showRandomBanner } from './ui/turn-animations.js';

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
initSetupScreen({ onStart: (names) => startGame(createGame(names), hideSetupScreen) });
initBoardScreen({
  onNewGame: backToSetup,
  onRematch: () => startGame(createRematch(getGame()), leaveBoard),
});
initDevTools();

const savedGame = loadGame();
if (savedGame) showBoardScreen(savedGame);
else showSetupScreen();
