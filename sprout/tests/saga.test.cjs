// node --test sprout/tests/saga.test.cjs
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../study.js');
global.window = global;
require('../saga.js');
const Saga = global.SproutSaga;

test('九岛跨天连续剧覆盖第 2～9 岛，次日才解锁且不重复触发', () => {
  assert.equal(Saga.list().length, 8);
  assert.equal(Saga.get(1), null);
  for (const ep of Saga.list()) {
    assert.equal(ep.per * ep.answer, ep.total);
    assert.ok(ep.choices.includes(ep.answer));
  }
  const sagas = Saga.clean();
  assert.equal(Saga.unlock(sagas, 1, '2026-12-19', 'rex'), false);
  assert.ok(Saga.unlock(sagas, 2, '2026-12-19', 'rex'));
  assert.equal(Saga.unlock(sagas, 2, '2026-12-20', 'prince'), false);
  assert.ok(Saga.unlock(sagas, 6, '2026-12-19', 'drake'));
  assert.equal(Saga.waiting(sagas, '2026-12-19'), null);
  assert.equal(Saga.waiting(sagas, '2026-12-20').island, 2);
  assert.equal(Saga.answer(sagas, 2, '2026-12-19', 2), false);
  assert.ok(Saga.answer(sagas, 2, '2026-12-20', 3));
  assert.equal(sagas[0].done, '');
  assert.ok(Saga.answer(sagas, 2, '2026-12-20', 2));
  assert.equal(sagas[0].done, '2026-12-20');
  assert.equal(Saga.answer(sagas, 2, '2026-12-20', 2), false);
  assert.equal(Saga.waiting(sagas, '2026-12-20').island, 6);
});

test('连续剧存档清理拦截非法岛屿、日期和伙伴标识', () => {
  const cleaned = Saga.clean([
    { island: 2, day: '2026-12-19', pet: '<bad>', pick: 3, done: '2026-12-19' },
    { island: 2, day: '2026-12-20', pet: 'rex', pick: 2, done: '2026-12-21' },
    { island: 9, day: '2027-02-29', pet: 'rex' },
    { island: 8, day: '2026-12-19', pet: 'king', pick: 4, done: '2026-12-20' },
  ]);
  assert.deepEqual(cleaned, [
    { island: 2, day: '2026-12-19', pet: '', pick: 3, done: '' },
    { island: 8, day: '2026-12-19', pet: 'king', pick: 4, done: '2026-12-20' },
  ]);
});
