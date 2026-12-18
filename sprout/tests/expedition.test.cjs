'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
global.window = global;
require('../lessons.js');
require('../scouts.js');
require('../expedition.js');
const X = Expedition;
test('新旧 24 种小怪在同一本图鉴中独立计数，复活和导入不重复登记', () => {
  const e = X.blank();
  for (const [i,creature] of X.creatures.entries()) {
    const cp = { idx:i % 5, discoveries:[] };
    const island = i % 9 + 1;
    assert.ok(X.record(e,cp,island,creature.id,4));
    assert.equal(X.record(e,cp,island,creature.id,4),false);
    assert.deepEqual(e.seen[creature.id],{island,count:1});
  }
  assert.equal(Object.keys(e.seen).length,24);
  assert.deepEqual(X.clean(e,27).seen,e.seen);
});
test('按手动表现调节预警，两次无伤升档，失误后恢复，固定难度不受影响', () => {
  const e = X.blank();
  X.tune(e, true, true);
  assert.equal(X.aid(e), 0);
  X.tune(e, true, true);
  assert.equal(X.aid(e), -1);
  for (const a of [0, 1, 1, 2]) {
    X.tune(e, false);
    assert.equal(X.aid(e), a);
  }
  X.tune(e, true, false);
  assert.equal(X.aid(e), 1);
  X.tune(e, true, false);
  assert.equal(X.aid(e), 0);
  for (const mode of [1, 2, 3]) {
    e.mode = mode;
    X.tune(e, false);
    X.tune(e, false);
    assert.equal(X.aid(e), 2 - mode);
  }
});
test('旧存档仅按通关数解锁，已领取的伙伴、头饰和隐藏变身能独立恢复', () => {
  const e = X.clean(null, 27);
  assert.ok(X.forms.every((f) => X.unlocked(e, 27, f)));
  assert.equal(X.forms.filter((f) => X.unlocked(e, 0, f)).length, 1);
  assert.deepEqual(X.clean({ pet: 'x', form: 'super', hat: 'cap', gates: { 9: 3 } }, 1), X.blank());
  Object.assign(e, { pet: 'bee', form: 'angel', gates: { 1: 3, 2: 3 } });
  assert.deepEqual(X.clean(e, 3), e);
  const cp = { idx: 1 };
  X.normalize(cp);
  assert.equal(X.record(e, cp, 2, 'turtle', 0), true);
  assert.equal(X.record(e, cp, 2, 'turtle', 0), false);
  cp.idx = 2;
  assert.equal(X.record(e, cp, 2, 'turtle', 0), true);
  assert.equal(e.seen.turtle.count, 2);
});
test('九座秘境 27 道机关全部在九九表内，奖励只取本岛数额', () => {
  assert.equal(
    X.secrets.reduce((sum, s) => sum + s.gold, 0),
    270,
  );
  for (let id = 1; id <= 9; id++)
    for (let i = 0; i < 3; i++) {
      const q = X.question(id, i);
      assert.ok(q.a >= 1 && q.b >= 1 && q.a <= 9 && q.b <= 9);
      assert.equal(q.kind, ['array', 'missing', 'pattern'][i]);
      assert.equal(q.options.filter((n) => n === q.answer).length, 1);
    }
});
