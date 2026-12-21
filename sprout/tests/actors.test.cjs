// node --test sprout/tests/actors.test.cjs
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const host = { window: {} };
for (const file of ['actors', 'charms', 'battle'])
  vm.runInNewContext(readFileSync(require.resolve('../' + file + '.js'), 'utf8'), host);
const { SproutActors, Charms, createBattle } = host.window;

test('四种首领招式的蓄力末帧接上出手首帧，投掷张嘴、震地落爪和俯冲收翼各有节拍', () => {
  for (const move of ['throw', 'charge', 'dive', 'quake']) {
    const frame = (phase, progress) =>
      SproutActors.pose(
        Object.freeze({
          move,
          boss: true,
          kind: 'drake',
          id: 0,
          phase,
          progress,
          duration: 0.72,
        }),
        0,
      );
    const first = frame('attack', 0);
    assert.deepEqual(frame('warn', 1), first, move);
    if (move === 'throw') assert.ok(frame('attack', 0.14).jaw > first.jaw);
    if (move === 'quake') {
      assert.ok(first.paw > 0.95);
      assert.ok(frame('attack', 0.43).paw < 0);
    }
    if (move === 'dive') assert.ok(frame('attack', 0.4).wing > first.wing);
    if (move === 'charge') assert.ok(frame('attack', 0.45).lean < 0);
    const last = frame('attack', 1),
      rest = frame('rest', 0);
    for (const key of Object.keys(last)) assert.ok(Math.abs(last[key] - rest[key]) < 1e-9, move + ' ' + key);
  }
});

function painterFor(reduced) {
  let depth = 0;
  const drawn = [];
  const rings = [];
  const ctx = new Proxy(
    {},
    {
      get:
        (_, key) =>
        (...args) => {
          if (key === 'save') depth++;
          if (key === 'restore') depth--;
          if (key === 'drawImage') drawn.push(args[0].name);
          if (key === 'ellipse' && args[2] === args[3]) rings.push(args[2]);
          if (typeof key === 'string' && key.endsWith('Gradient')) return { addColorStop() {} };
          for (const arg of args) if (typeof arg === 'number') assert.ok(Number.isFinite(arg), key);
        },
    },
  );
  const art = Object.fromEntries([...Charms.assets, 'star'].map(name => [name, { name, width: 420, height: 420 }]));
  const painter = Charms.createPainter(ctx, art, reduced);
  const floor = { x: -500, end: 900, y: 500 };
  const hero = { x: 0, y: 500, dx: 0, dy: 0, dir: 1, on: floor };
  let boss;
  const battle = createBattle({
    hero,
    gear: 0,
    island: 1,
    stage: 1,
    boss: true,
    remaining: 1,
    road: { tile: floor, start: 0, gate: 660, landing: floor },
    platforms: [floor],
    emit(type, e) {
      if (type !== 'defeat') return;
      boss = battle.state().monsters[0];
      painter.event(type, e);
    },
  });
  for (let i = 0; i < 900 && !boss; i++) battle.update(1 / 120, true, true);
  assert.ok(boss);
  assert.equal(battle.state().shots.length, 0);
  assert.equal(battle.state().monsters.length, 0);
  // 清掉原对象，验证收招只读取快照。
  boss.kind = 'invalid';
  boss.tile = null;
  function draw(dt) {
    drawn.length = 0;
    rings.length = 0;
    painter.tick(dt);
    painter.ending(10);
    painter.front(battle.state(), 10, hero, false);
    assert.equal(depth, 0);
    return drawn.slice();
  }
  return { painter, draw, rings };
}

test('真实末击已清空碰撞体，退场仍显示首领，金币稍后出现，跨波次不留残影', () => {
  const { draw } = painterFor(false);
  assert.deepEqual(draw(0.06), ['rex']);
  assert.deepEqual(draw(0.13), ['rex']);
  assert.deepEqual(draw(0), ['rex']);
  assert.deepEqual(draw(0.07), ['rex']);
  assert.deepEqual(draw(0.11), ['rex', 'gold']);
  assert.deepEqual(draw(0.09), Array(5).fill('gold'));
  assert.deepEqual(draw(0.32), []);
  const second = painterFor(false);
  second.painter.reset();
  assert.deepEqual(second.draw(0.33), []);
});

test('减少动态时不附加退步和升空，原有短结算立即出金币', () => {
  const { draw } = painterFor(true);
  assert.deepEqual(draw(0), Array(5).fill('gold'));
});

test('双倍反击分两拍扩散金环，减少动效时省去光环', () => {
  for (const reduced of [false, true]) {
    const { painter, draw, rings } = painterFor(reduced);
    painter.reset();
    painter.event('burst', {gear:0, x:100, y:390, radius:245, doubled:true});
    draw(.04);
    assert.equal(rings.length, reduced ? 0 : 2);
    draw(.08);
    assert.equal(rings.length, reduced ? 0 : 4);
    if (!reduced) assert.ok(rings[0] > rings[2]);
    draw(.28);
    assert.equal(rings.length, 0);
  }
});
