import { App } from './app.js';

const { createGame, playTurn } = App.rules;

/* Joue une suite de tours (0 = main vide) ; les joueurs s'appellent A, B, C… et jouent à tour de rôle. */
export function playAll(playerCount, turns) {
  const names = 'ABCDEFGH'.slice(0, playerCount).split('');
  return turns.reduce((game, points) => playTurn(game, points).game, createGame(names));
}

export function scores(game) {
  return game.players.map((player) => player.score);
}
