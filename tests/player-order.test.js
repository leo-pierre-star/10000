import assert from 'node:assert/strict';
import { test } from 'node:test';
import { App } from './app.js';

const { moveItem, startFrom } = App.playerOrder;
const TABLE = ['A', 'B', 'C', 'D'];

test('un joueur se déplace vers le bas, vers le haut, ou reste en place', () => {
  assert.deepEqual(moveItem(TABLE, 0, 2), ['B', 'C', 'A', 'D']);
  assert.deepEqual(moveItem(TABLE, 3, 0), ['D', 'A', 'B', 'C']);
  assert.deepEqual(moveItem(TABLE, 1, 1), TABLE);
});

test('le joueur tiré au sort commence et chacun garde ses voisins', () => {
  assert.deepEqual(startFrom(TABLE, 2), ['C', 'D', 'A', 'B']);
  assert.deepEqual(startFrom(TABLE, 0), TABLE);
});
