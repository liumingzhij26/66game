// node --test sprout/tests/petcoach.test.cjs
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
global.window = global;
require('../lessons.js');
require('../petcoach.js');
const Coach = global.SproutPetCoach;

test('三种典型儿童错因（少排、多排、乘加混淆）生成准确且选项含正解与错解', () => {
  const less = Coach.make(6, 7, 'less');
  assert.equal(less.wrongAnswer, 36);
  assert.equal(less.answer, 42);
  assert.equal(less.fix, 'addRow');
  assert.equal(less.petRows.length, 6);
  assert.ok(less.options.includes(42) && less.options.includes(36) && less.options.length === 3);

  const more = Coach.make(4, 6, 'more');
  assert.equal(more.wrongAnswer, 28);
  assert.equal(more.answer, 24);
  assert.equal(more.fix, 'dropRow');
  assert.equal(more.petRows.length, 7);
  assert.ok(more.options.includes(24) && more.options.includes(28));

  const add = Coach.make(3, 5, 'add');
  assert.equal(add.wrongAnswer, 8);
  assert.equal(add.answer, 15);
  assert.equal(add.fix, 'equalRows');
  assert.deepEqual(add.petRows, [3, 5]);
  assert.ok(add.options.includes(15) && add.options.includes(8));
});

test('优先从错题和到期口诀抽题，小红花评级与存档清理安全', () => {
  assert.deepEqual(Coach.pickFact(['1x5', '6x7'], ['4x5'], ['2x3']), [6, 7]);
  assert.deepEqual(Coach.pickFact(['6x7'], ['4x5'], ['2x3'], '6x7'), [4, 5]);
  assert.deepEqual([0, 1, 2, 3, 5, 6, 9].map(Coach.rank), [0, 1, 1, 2, 2, 3, 3]);
  assert.deepEqual(Coach.clean({ prince: 3, rex: 0, drake: -1, griffin: '2', hacker: 5, cub: 7 }), { prince: 3, cub: 7 });
});
