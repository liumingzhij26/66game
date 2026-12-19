// node --test sprout/tests/magicnums.test.cjs
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
global.window = global;
require('../magicnums.js');
const Magic = global.SproutMagicNums;

test('5 个百变魔法数各有两对不同因数且坐标无越界', () => {
  assert.deepEqual(Magic.all().map(m => m.n), [12, 16, 18, 24, 36]);
  for (const m of Magic.all()) {
    assert.equal(m.pairs.length, 2);
    for (const [r, c] of m.pairs) {
      assert.equal(r * c, m.n);
      const pts = Magic.coords(m.n, r, c);
      assert.equal(pts.length, m.n);
      for (const p of pts) {
        assert.ok(p.x > 0 && p.x < 100 && p.y > 0 && p.y < 100);
      }
    }
  }
  assert.deepEqual(Magic.partner(3, 8), [4, 6]);
  assert.deepEqual(Magic.partner(6, 4), [3, 8]);
  assert.deepEqual(Magic.partner(6, 6), [4, 9]);
  assert.equal(Magic.partner(5, 7), null);
});

test('百变徽章进度严格核对两种排法均已在工坊收下', () => {
  const half = Magic.progress({ 12: ['2x6'], 24: ['3x8', '4x6'] });
  assert.equal(half.lit, 1);
  assert.equal(half.done[12], false);
  assert.equal(half.done[24], true);
  assert.equal(half.mastered, false);

  const full = Magic.progress({
    12: ['2x6', '3x4'], 16: ['2x8', '4x4'], 18: ['2x9', '3x6'], 24: ['3x8', '4x6'], 36: ['4x9', '6x6'],
  });
  assert.equal(full.lit, 5);
  assert.equal(full.mastered, true);
});
