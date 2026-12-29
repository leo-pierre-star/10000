import assert from 'node:assert/strict';
import { test } from 'node:test';
import { playAll } from './helpers.js';
import { App } from './app.js';

const { rateGame } = App.rating;
const { computeAwards, computePlayerStats } = App.stats;

/* Partie terminée où `scored` tours sur `total` ont marqué des points. */
function gameWithSuccess(scored, total) {
  const history = Array.from({ length: total }, (_, i) => (i < scored ? { kind: 'score', points: 500 } : { kind: 'zero', points: 0 }));
  return {
    winner: 'p1',
    players: [
      { id: 'p1', name: 'A', score: 10000, history: history.filter((_, i) => i % 2 === 0) },
      { id: 'p2', name: 'B', score: 8000, history: history.filter((_, i) => i % 2 === 1) },
    ],
  };
}

function teamSuccess(scored, total) {
  return rateGame(gameWithSuccess(scored, total)).criteria.find(({ label }) => label === 'Réussite collective');
}

test('pas de note tant que la partie n’est pas finie', () => {
  assert.equal(rateGame(playAll(2, [500])), null);
});

test('réussite collective : 50 % de tours réussis donne 7/10, 65 % la note maximale', () => {
  assert.ok(Math.abs(teamSuccess(20, 40).value - 7) < 1e-9);
  assert.equal(teamSuccess(26, 40).value, 10);
  assert.equal(teamSuccess(20, 40).detail, '50 % de tours réussis');
});

test('réussite collective : une partie courante (30 à 40 %) n’est ni à 0 ni au maximum', () => {
  [12, 16].forEach((scored) => {
    const { value } = teamSuccess(scored, 40);
    assert.ok(value >= 2.9 && value < 6, `${scored}/40 → ${value}`);
  });
});

test('la note est la moyenne pondérée des critères, dont les poids font 100 %', () => {
  const { note, criteria } = rateGame(gameWithSuccess(16, 40));
  const weights = criteria.reduce((sum, { weight }) => sum + weight, 0);
  const average = criteria.reduce((sum, { value, weight }) => sum + value * weight, 0);
  assert.ok(Math.abs(weights - 1) < 1e-9);
  assert.ok(Math.abs(note - average) <= 0.05 + 1e-9);
});

test('statistiques : mains vides, série, rétrogradations', () => {
  const [a, b] = computePlayerStats(playAll(2, [500, 0, 0, 0, 0, 500, 0])); // B égale A, qui retombe à 0
  assert.deepEqual([a.zeros, a.zeroStreak, a.stolen, a.lost], [3, 3, 1, 500]);
  assert.deepEqual([b.zeros, b.zeroStreak, b.steals, b.best], [2, 2, 1, 500]);
});

test('distinctions : les ex æquo sont regroupés', () => {
  const awards = computeAwards(computePlayerStats(playAll(2, [0, 0])));
  assert.deepEqual(awards.map(({ title, names }) => [title, names]), [['Roi de la main vide', 'A & B']]);
});
