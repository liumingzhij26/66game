// node --test sprout/tests/placement.test.cjs
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
global.window = global;
require('../placement.js');
const P = global.SproutPlacement;

test('高手跳级按答对题数直飞 2～6 岛，保留已有高星且金币只补发一次', () => {
  const data = { levels: { 1: 3 }, gold: 10, placementDone: false };
  const plan = P.apply(data, 4);
  assert.equal(plan.targetIsland, 5);
  assert.equal(plan.gold, 80);
  assert.equal(data.gold, 90);
  assert.equal(data.levels[1], 3);
  assert.equal(data.levels[12], 1);
  assert.equal(data.levels[13], undefined);
  assert.equal(P.vanguardUnlocked(data.levels), true);

  // 重复跳级不能刷金币
  const again = P.apply(data, 5);
  assert.equal(again.gold, 0);
  assert.equal(data.gold, 90);
  assert.equal(data.levels[15], 1);
});

test('通关未满 9 关时不能开启星狮先遣试玩', () => {
  assert.equal(P.vanguardUnlocked({ 1: 3, 2: 3, 3: 3 }), false);
  const nine = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [i + 1, 1]));
  assert.equal(P.vanguardUnlocked(nine), true);
});
