import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SAD_TUNES } from '../js/audio/sad-tunes.js';
import { EMPTY_HAND_STAGES, stageForStreak } from '../js/content/empty-hands.js';

test('une main vide isolée n’a pas de mise en scène', () => {
  assert.equal(stageForStreak(1), undefined);
});

test('chaque série de 2 à 19 a sa propre étape, puis la dernière se prolonge', () => {
  for (let streak = 2; streak <= 19; streak++) assert.equal(stageForStreak(streak).from, streak);
  assert.equal(stageForStreak(42).from, 19);
});

test('chaque étape a des messages valides et, à partir de 3, une musique qui existe', () => {
  EMPTY_HAND_STAGES.forEach(({ from, tune, messages }) => {
    assert.ok(messages.length >= 3);
    messages.join(' ').match(/\{\w+\}/g)?.forEach((slot) => assert.match(slot, /^\{(name|count)\}$/));
    if (from >= 3) assert.equal(typeof SAD_TUNES[tune], 'function', `étape ${from}`);
  });
});
