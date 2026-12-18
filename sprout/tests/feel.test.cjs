// 角色和宠物均使用游戏帧时钟。这里不依赖浏览器、计时器或动画帧的快慢。
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const env = { window: {} };
for (const name of ['tween', 'feel'])
  vm.runInNewContext(readFileSync(require.resolve('../' + name + '.js'), 'utf8'), env);
const { follower, chest } = env.window.SproutFeel;
function track(reduced = false) {
  const next = follower(reduced);
  return (t, dir, x = 320, y = 460) => next(t, { x, y, dir }, 0, 680, 0, 520, 152, 58, false);
}

test('短暂回头不换边，持续转向才飞过头顶，暂停不漂移', () => {
  const at = track();
  const start = at(0, 1);
  at(.01, -1);
  assert.equal(at(.11, 1).x, start.x);
  at(.3, -1);
  assert.equal(at(.43, -1).x, start.x);
  const mid = at(.64, -1);
  assert.deepEqual(at(.64, -1), mid);
  assert.ok(Math.abs(mid.x - 320) < .01 && mid.y < 250);
  const finish = at(.86, -1);
  assert.equal(finish.x, 472);
  assert.ok(Math.abs(finish.y - start.y) < 12);
  assert.equal(env.TWEEN.getAll().length, 0);
});

test('飞行中再次转身和切换关卡互不干扰，靠墙或高跳时始终可见', () => {
  const first = track();
  first(0, 1);
  first(.1, -1);
  first(.23, -1);
  first(.31, 1);
  const prev = first(.429, 1);
  const now = first(.431, 1);
  assert.ok(Math.abs(prev.x - now.x) < 4);
  const second = track();
  assert.equal(second(0, 1, 61).x, 213);
  assert.equal(first(.90, 1).x, 168);
  assert.equal(second(.4, 1, 61, 58).y, 60);
  assert.ok(first(1, -1, 12).x >= 46);
  assert.ok(second(1, 1, 658).x <= 634);
});

test('减少动效时伙伴直接就位，宝箱不拆层，普通模式沿铰链抬盖', () => {
  const at = track(true);
  assert.deepEqual(at(0, 1), at(10, 1));
  assert.equal(at(10.01, -1).x, 472);
  const calls = [];
  const c = new Proxy({}, {get: (_, k) => (...args) => {
    calls.push([k, ...args]);
    if (k === 'createRadialGradient') return {addColorStop() {}};
  }});
  chest(c, {}, 0, 0, 24, true);
  chest(c, {}, 0, 0, 200, false);
  assert.deepEqual(calls.map(a => a[0]), ['drawImage', 'drawImage']);
  chest(c, {}, 0, 0, 59, false);
  assert.equal(calls.filter(([op]) => op === 'clip').length, 2);
  assert.ok(calls.find(([op]) => op === 'rotate')[1] > 0);
  assert.equal(calls.filter(([op]) => op === 'save').length, calls.filter(([op]) => op === 'restore').length);
});
