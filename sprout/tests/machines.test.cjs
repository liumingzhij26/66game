'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
global.window = global;
require('../lessons.js');
require('../odyssey.js');
require('../machines.js');

test('九岛固定机关不挤占复习题，练习场、首领和旧档不匹配的题照旧', () => {
  const placed = [];
  for (let n = 1; n <= 27; n++) {
    const qs = Lessons.plan(Math.ceil(n / 3), 1 + (n - 1) % 3, ['1x4', '7x8', '6x6']);
    for (const [idx, q] of qs.entries()) {
      const run = {n, qs, idx};
      const id = Machines.match(run);
      assert.equal(Machines.match({...run, n: null}), 0);
      assert.equal(Machines.match({...run, boss: true}), 0);
      if (id) placed.push([id,n,idx,q.answer]);
    }
  }
  assert.deepEqual(placed, [
    [1,1,3,4], [2,4,3,8], [3,7,4,15], [4,10,4,20], [5,13,4,25],
    [6,17,0,36], [7,20,2,56], [8,22,2,3], [9,25,4,45],
  ]);
  assert.equal(Machines.match({ n: 20, idx: 2, qs: [null, null, Lessons.make(7, 8, 'calc')] }), 0);
  assert.equal(Machines.match({ n: 7, idx: 4, qs: [null, null, null, null, Lessons.make(5, 3)] }), 0);
  assert.equal(new Set(Machines.names).size, 9);
});

test('每个机关单独成为隔天错题时，仍保留原题型、未知量和对应的九岛机关', () => {
  // 每关只留这一题到期，避免在较早的位置提前换题、掩盖后面的机关回归。
  for (const [id, n, idx, answer] of [
    [1,1,3,4], [2,4,3,8], [3,7,4,15], [4,10,4,20], [5,13,4,25],
    [6,17,0,36], [7,20,2,56], [8,22,2,3], [9,25,4,45],
  ]) {
    const stage = (n - 1) % 3 + 1;
    const original = Lessons.plan(id, stage)[idx];
    const rows = {};
    SproutReview.record(rows, original, false, '2026-12-14', { missed: true });
    const qs = SproutReview.campaign(id, stage, rows, '2026-12-15', [original.key]);
    const task = qs[idx];
    assert.deepEqual([task.key, task.kind, task.answer], [original.key, original.kind, answer], '第 ' + n + ' 关');
    assert.ok(task.options.includes(answer));
    assert.equal(Machines.match({ n, idx, qs }), id);
  }
});

test('跳过到期的花篮题后，后面的普通题仍能换个问法', () => {
  const initial = Lessons.plan(2, 1), rows = {};
  for (const q of initial.slice(3)) SproutReview.record(rows, q, false, '2026-12-14');
  const qs = SproutReview.campaign(2, 1, rows, '2026-12-15', []);
  assert.deepEqual(qs.slice(3).map(q => [q.kind, q.answer]), [['array', 8], ['story', 10]]);
});

test('只恢复有效操作与提示，未知字段不能带入题面', () => {
  for (const raw of [undefined, null, '1', {}, {move: 16}, {move: -1}, {move: 2.5}, {move: '1'}])
    assert.equal(Machines.clean(raw), undefined);
  assert.deepEqual(Machines.clean({move: 6, hint: true, text: '外来提示'}), {move: 6, hint: true});
  assert.deepEqual(Machines.clean({move: 0, hint: 'false'}), {move: 0, hint: false});
});
