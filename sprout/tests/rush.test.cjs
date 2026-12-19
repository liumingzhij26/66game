// node --test sprout/tests/rush.test.cjs
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
global.window = global;
require('../rush.js');
const R = global.SproutRush;

test('三种极速塔模式出题范围、四选项和纪录统计准确', () => {
  for (const mode of ['classic', 'hard', 'royal']) {
    for (let i = 0; i < 15; i++) {
      const q = R.nextQuestion(mode);
      assert.equal(q.a * q.b, q.answer);
      assert.equal(q.options.length, 4);
      assert.ok(q.options.includes(q.answer));
      if (mode === 'hard') assert.ok(q.a >= 6 && q.a <= 9 && q.b >= 4 && q.b <= 9);
      if (mode === 'royal') assert.ok(q.a >= 2 && q.a <= 9 && q.b >= 11 && q.b <= 19);
    }
  }
  const rush = R.clean({ best: { classic: 12, hard: -5 }, fast: { '6x7': 1400, '9x2': 900, bad: 100 } });
  assert.equal(rush.best.classic, 12);
  assert.equal(rush.best.hard, 0);
  assert.deepEqual(rush.fast, { '6x7': 1400 });

  const res = R.recordRun(rush, 'classic', { hits: 18, maxCombo: 11, fastestMs: 920, fastHits: { '7x8': 1300 } });
  assert.equal(res.isRecord, true);
  assert.equal(res.delta, 6);
  assert.equal(rush.best.classic, 18);
  assert.equal(rush.combo, 11);
  assert.equal(rush.fast['7x8'], 1300);
});
