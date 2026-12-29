/* Écran 2 : tableau de scores. Ce module détient la partie en cours (`game`) et relie les règles à l'affichage. */
/* global gsap */
import * as sounds from '../audio/sounds.js';
import { isMuted, setMuted } from '../audio/synth.js';
import { byId } from '../dom.js';
import { COLORS } from '../effects/colors.js';
import { isReducedMotion, vibrate } from '../effects/motion.js';
import { cancelAll, enqueue } from '../effects/scheduler.js';
import { floatLabel, showToast } from '../effects/texts.js';
import { rateGame } from '../game/rating.js';
import { createGameId, findPlayer, playTurn, ranking, setActivePlayer, undoTurn } from '../game/rules.js';
import { findDangers } from '../game/threats.js';
import { addToHistory, removeFromHistory, saveGame } from '../storage.js';
import { closeConfirmDialog, confirmDialog } from './confirm-dialog.js';
import {
  animateCardsIn, createCards, getCardElement, resetCardPoses, rollScore, scrollToCard, syncCards, wiggleCard,
} from './player-cards.js';
import { closeStatsPanel, openStatsPanel } from './stats-panel.js';
import { animateNewDangers, animateTurn } from './turn-animations.js';
import { animateTurnEntryIn, initTurnEntry, resetTurnEntry, syncTurnEntry } from './turn-entry.js';
import { hideWinScreen, showWinScreen } from './win-screen.js';

const screen = byId('screen-board');
let game = null;

export function getGame() {
  return game;
}

/* ---------- Synchronisation de l'affichage ---------- */

/* Met tout à jour sauf les scores des cartes, qui ont leur propre animation. */
function sync({ animate }) {
  syncCards(game, { animate });
  syncTurnEntry(game);
  byId('btn-undo').disabled = !game.moves.length;
}

function setGame(newGame) {
  game = newGame;
  saveGame(game);
}

/* Coupe les animations en cours et affiche tout de suite leur état final. */
function interruptAnimations() {
  cancelAll();
  resetCardPoses(game);
}

function scrollToActiveCard() {
  if (!game.winner) scrollToCard(game.players[game.active].id);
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

/* Joue le tour du joueur actif (0 = main vide). */
export function play(points) {
  if (game.winner) return;
  interruptAnimations();

  const dangersBefore = findDangers(game);
  const { game: newGame, result } = playTurn(game, points);
  setGame(newGame);
  resetTurnEntry();
  sync({ animate: true });
  scrollToActiveCard();

  animateTurn(game, result);
  if (result.type === 'win') {
    recordFinishedGame();
    return;
  }
  if (result.type === 'score') animateNewDangers(dangersBefore, findDangers(game));
  enqueue(scrollToActiveCard);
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
export function replaceGame(newGame) {
  cancelAll();
  setGame(newGame);
  resetTurnEntry();
  hideWinScreen();
  createCards(game, { onSelect: selectPlayer });
  sync({ animate: false });
}

export function showBoardScreen(newGame) {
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

export function hideBoardScreen() {
  screen.hidden = true;
  hideWinScreen();
  closeStatsPanel();
  closeConfirmDialog();
}

/* `onNewGame` revient à la création de partie ; `onRematch` relance une partie avec les mêmes joueurs. */
export function initBoardScreen({ onNewGame, onRematch }) {
  initTurnEntry({ onPlay: play });
  syncSoundButton();

  byId('btn-undo').addEventListener('click', undo);
  byId('btn-win-undo').addEventListener('click', undo);
  byId('btn-sound').addEventListener('click', toggleSound);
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
