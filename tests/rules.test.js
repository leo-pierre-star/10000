import assert from 'node:assert/strict';
import { test } from 'node:test';
import { playAll, scores } from './helpers.js';
import { App } from './app.js';

const { createGame, createRematch, emptyHandStreak, hasOpened, playTurn, ranking, setActivePlayer, undoTurn, validateNames } = App.rules;

test('noms : un champ vide devient « Joueur N »', () => {
  assert.deepEqual(validateNames([' Léo ', '']).names, ['Léo', 'Joueur 2']);
});

test('noms : les doublons sont repérés sans tenir compte des accents ni des majuscules', () => {
  const { ok, duplicates } = validateNames(['Zoé', 'Max', 'ZOE']);
  assert.equal(ok, false);
  assert.deepEqual([...duplicates], [0, 2]);
});

test('noms : entre 2 et 8 joueurs', () => {
  assert.equal(validateNames(['A']).ok, false);
  assert.equal(validateNames([...'ABCDEFGHI']).ok, false);
  assert.equal(validateNames([...'ABCDEFGH']).ok, true);
});

test('ouverture : moins de 500 points ne compte pas', () => {
  const { game, result } = playTurn(createGame(['A', 'B']), 450);
  assert.equal(result.type, 'open-fail');
  assert.deepEqual(scores(game), [0, 0]);
  assert.equal(game.active, 1);
});

test('ouverture : une fois ouvert, tout score compte', () => {
  assert.deepEqual(scores(playAll(2, [500, 0, 50])), [550, 0]);
});

test('playTurn ne modifie pas la partie reçue', () => {
  const game = createGame(['A', 'B']);
  const copy = structuredClone(game);
  playTurn(game, 500);
  assert.deepEqual(game, copy);
});

test('rétrogradation : une égalité renvoie l’adversaire à son total précédent', () => {
  const before = playAll(2, [500, 600, 400]); // A : 900, B : 600
  const { game, result } = playTurn(before, 300); // B égale A
  assert.deepEqual(scores(game), [500, 900]);
  assert.deepEqual(result.steals, [{ victimId: 'p1', entryIdx: 1, from: 900, to: 500 }]);
});

test('rétrogradation : un joueur ramené à 0 reste ouvert', () => {
  const game = playAll(2, [500, 500]);
  assert.deepEqual(scores(game), [0, 500]);
  assert.equal(hasOpened(game.players[0]), true);
  assert.deepEqual(scores(playTurn(game, 50).game), [50, 500]);
});

test('rétrogradation : tous les joueurs à égalité sont touchés, sans réaction en chaîne', () => {
  const before = playAll(3, [500, 700, 1000, 500, 0, 0, 0]); // A : 1000 a rétrogradé C à 0, puis c'est à B
  assert.deepEqual(scores(before), [1000, 700, 0]);
  assert.deepEqual(scores(playTurn(before, 300).game), [500, 1000, 0]);
});

test('dépassement : au-delà de 10 000 le tour compte 0', () => {
  const { game, result } = playTurn(playAll(2, [9800, 0]), 250);
  assert.equal(result.type, 'bust');
  assert.equal(game.players[0].score, 9800);
});

test('victoire : 10 000 pile arrête la partie', () => {
  const { game, result } = playTurn(playAll(2, [9800, 0]), 200);
  assert.equal(result.type, 'win');
  assert.equal(game.winner, 'p1');
  assert.equal(playTurn(game, 500).result, null);
});

test('paliers : tous les milliers franchis en un tour sont signalés, sauf 10 000', () => {
  assert.deepEqual(playTurn(createGame(['A', 'B']), 3200).result.milestones, [1, 2, 3]);
  assert.deepEqual(playTurn(playAll(2, [9800, 0]), 200).result.milestones, []);
});

test('annulation : on retrouve exactement la partie précédente', () => {
  const before = playAll(2, [500, 600, 400]);
  [0, 300, 200, 9400, 9500].forEach((points) => {
    assert.deepEqual(undoTurn(playTurn(before, points).game).game, before);
  });
  assert.equal(undoTurn(createGame(['A', 'B'])), null);
});

test('série de mains vides : comptée depuis la fin et remise à zéro par un score', () => {
  const streaks = playAll(2, [0, 500, 0, 0, 0, 300]).players.map(emptyHandStreak);
  assert.deepEqual(streaks, [3, 0]);
});

test('classement : les ex æquo partagent le même rang', () => {
  const game = playAll(4, [500, 900, 0, 0]);
  assert.deepEqual(ranking(game).map(({ name, rank }) => name + rank), ['B1', 'A2', 'C3', 'D3']);
});

test('changement manuel de joueur et revanche', () => {
  const game = setActivePlayer(playAll(3, [500]), 2);
  assert.equal(game.active, 2);
  assert.deepEqual(createRematch(game).players.map(({ name, score }) => [name, score]), [['A', 0], ['B', 0], ['C', 0]]);
});
