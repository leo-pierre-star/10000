import assert from 'node:assert/strict';
import { test } from 'node:test';
import { App } from './app.js';

const { SAD_TUNES } = App.sadTunes;
const { EMPTY_HAND_STAGES, stageForStreak, tuneForStreak } = App.emptyHands;

test('une main vide isolée n’a pas de mise en scène', () => {
  assert.equal(stageForStreak(1), undefined);
});

test('chaque série de 2 à 19 a sa propre étape, puis la dernière se prolonge', () => {
  for (let streak = 2; streak <= 19; streak++) assert.equal(stageForStreak(streak).from, streak);
  assert.equal(stageForStreak(42).from, 19);
});

test('chaque étape a des messages valides', () => {
  EMPTY_HAND_STAGES.forEach(({ messages }) => {
    assert.ok(messages.length >= 3);
    messages.join(' ').match(/\{\w+\}/g)?.forEach((slot) => assert.match(slot, /^\{(name|count)\}$/));
  });
});

test('la musique commence à la 3e main vide et change à 5, 10 et 15', () => {
  assert.deepEqual([1, 2].map(tuneForStreak), [undefined, undefined]);
  const changes = [3, 5, 10, 15].map(tuneForStreak);
  assert.equal(new Set(changes).size, 4);
  assert.deepEqual([4, 9, 14, 42].map(tuneForStreak), changes);
  changes.forEach((tune) => assert.equal(typeof SAD_TUNES[tune], 'function'));
});
