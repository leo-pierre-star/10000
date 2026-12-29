import assert from 'node:assert/strict';
import { test } from 'node:test';
import { playAll } from './helpers.js';
import { App } from './app.js';

const { findDangers, findTargets } = App.threats;

test('danger : le niveau dépend de l’écart avec le poursuivant le plus proche', () => {
  const levelFor = (gap) => findDangers(playAll(2, [3000, 3000 - gap])).get('p1')?.level;
  assert.deepEqual([200, 500, 1000, 1050].map(levelFor), [3, 2, 1, undefined]);
});

test('danger : un joueur à 0 ne menace personne', () => {
  assert.equal(findDangers(playAll(2, [500, 0])).size, 0);
});

test('cibles : écart à combler et points que la cible perdrait', () => {
  const game = playAll(2, [500, 1000, 200, 300]); // A : 700, B : 1300
  assert.deepEqual(findTargets(game), [{ name: 'B', score: 1300, gap: 600, loss: 300, to: 1000 }]);
});

test('cibles : un joueur pas encore ouvert ne peut viser qu’à partir de 500', () => {
  assert.equal(findTargets(playAll(2, [500])).length, 1);
  assert.equal(findTargets(playAll(2, [2050])).length, 0);
});
