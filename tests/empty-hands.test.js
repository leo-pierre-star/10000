import assert from 'node:assert/strict';
import { test } from 'node:test';
import { App } from './app.js';

const { SAD_TUNES } = App.sadTunes;
const { EMPTY_HAND_STAGES, stageForStreak } = App.emptyHands;

test('une main vide isolée n’a pas de mise en scène', () => {
  assert.equal(stageForStreak(1), undefined);
});

test('chaque série de 2 à 19 a sa propre étape, puis la dernière se prolonge', () => {
  for (let streak = 2; streak <= 19; streak++) assert.equal(stageForStreak(streak).from, streak);
  assert.equal(stageForStreak(42).from, 19);
});

test('chaque étape a des messages valides et, à partir de 3, sa propre musique', () => {
  EMPTY_HAND_STAGES.forEach(({ from, tune, messages }) => {
    assert.ok(messages.length >= 3);
    messages.join(' ').match(/\{\w+\}/g)?.forEach((slot) => assert.match(slot, /^\{(name|count)\}$/));
    if (from >= 3) assert.equal(typeof SAD_TUNES[tune], 'function', `étape ${from}`);
  });
  const tunes = EMPTY_HAND_STAGES.map(({ tune }) => tune).filter(Boolean);
  assert.equal(stageForStreak(2).tune, undefined);
  assert.equal(new Set(tunes).size, tunes.length);
});
