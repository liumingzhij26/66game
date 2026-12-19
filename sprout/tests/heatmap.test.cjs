// node --test sprout/tests/heatmap.test.cjs
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
global.window = global;
require('../rush.js');
require('../heatmap.js');
const H = global.SproutHeatmap;

test('9×9 星空热力图准确按五档分级汇总 45 句口诀', () => {
  const data = {
    facts: { '2x3': { total: 1, first: 0 }, '3x4': { total: 2, first: 1 }, '6x7': { total: 3, first: 2 }, '7x8': { total: 4, first: 3 } },
    post: { shiny: ['6x7'] },
    recalls: {},
    rush: { fast: { '7x8': 1500 } },
  };
  assert.equal(H.tierOf('1x1', data), 0);
  assert.equal(H.tierOf('2x3', data), 1);
  assert.equal(H.tierOf('3x4', data), 2);
  assert.equal(H.tierOf('6x7', data), 3);
  assert.equal(H.tierOf('7x8', data), 4);

  const s = H.stats(data);
  assert.equal(s.total, 45);
  assert.equal(s.lit, 3);
  assert.equal(s.gold, 2);
  assert.equal(s.fast, 1);
});
