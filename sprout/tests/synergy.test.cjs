// node --test sprout/tests/synergy.test.cjs
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
global.window = global;
require('../synergy.js');
const S = global.SproutSynergy;

test('五组元素共鸣按变身、武器与灵宠准确触发', () => {
  assert.equal(S.active({ gear: 16, form: 'fire', pet: '' }).id, 'flame');
  assert.equal(S.active({ gear: 19, form: 'ice', pet: '' }).id, 'frost');
  assert.equal(S.active({ gear: 28, form: 'thunder', pet: '' }).id, 'storm');
  assert.equal(S.active({ gear: 5, form: 'knight', pet: '' }).id, 'aegis');
  assert.equal(S.active({ gear: 37, form: '', pet: 'king' }).id, 'royal');
  assert.equal(S.active({ gear: 0, form: '', pet: '' }), null);
});

test('首领弱点情报能识别当前武器是否克制', () => {
  assert.equal(S.bossIntel('rex', 19).countered, true);
  assert.equal(S.bossIntel('rex', 0).countered, false);
  assert.equal(S.bossIntel('drake', 9).countered, true);
  assert.equal(S.bossIntel('comet', 37).countered, true);
});
