// node --test sprout/tests/weapon-motion.test.cjs
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const host = { window: {} };
for (const name of ['battle', 'motion', 'forge', 'rangefx', 'weaponfx', 'charms'])
  vm.runInNewContext(readFileSync(require.resolve('../' + name + '.js'), 'utf8'), host);
const { createBattle, SproutMotion, Charms } = host.window;
const dt = 1 / 120;

function setup(gear, boss = false) {
  const floor = { x: -500, end: 900, y: 505 };
  const hero = { x: 0, y: 505, dir: 1, on: floor, dx: 333, dy: 0 };
  const events = [];
  const game = createBattle({
    hero, gear, boss, owned: Charms.items.map((_, i) => i),
    island: 1, stage: 1, road: { tile: floor, start: 0, gate: 660, landing: floor },
    platforms: [floor], emit: type => events.push(type),
  });
  const s = game.state();
  const pose = (t = 0, reduced = false) => createBattle.pose(s, t, reduced);
  const step = (n, attack = false) => {
    for (let i = 0; i < n; i++) game.update(dt, attack, false);
  };
  return { game, hero, s, events, step, pose };
}

// 通过游戏实际前景画笔捕捉握点，连射时两把枪都必须可见。
function draw(hero, state, reduced = false) {
  const stamps = [], moves = [], stack = [];
  const noop = () => {};
  const ctx = new Proxy({
    globalAlpha: 1,
    createRadialGradient: () => ({ addColorStop: noop }),
    save() { stack.push(this.globalAlpha); },
    restore() { this.globalAlpha = stack.pop(); },
    translate(x, y) { moves.push([x, y]); },
    drawImage(img) { stamps.push([img.name, this.globalAlpha]); },
  }, { get: (obj, key) => obj[key] ?? noop });
  const art = new Proxy({}, { get: (_, name) => ({ name, width: 100, height: 100 }) });
  Charms.createPainter(ctx, art, reduced).front({ ...state, shots: [] }, 0, hero, false);
  assert.equal(stack.length, 0);
  return { stamps, moves };
}

test('所有手持武器共享掌心坐标，跑、跳和着地不会重启出手', () => {
  for (let i = 0; i < Charms.items.length; i++) {
    const { s, hero, step } = setup(i);
    step(1, true);
    step(8);
    for (const reduced of [false, true]) {
      for (const dy of [-550, 350, 0]) {
        hero.on = dy ? null : true;
        hero.dy = dy;
        const pose = SproutMotion.attackPose({ hero, melee: s.melee, kick: s.kick, gear:i, reduced });
        assert.ok(pose.open > 0 && pose.open <= 1, i);
        const { moves } = draw(hero, s, reduced);
        assert.ok(moves.every(pair => pair.every(Number.isFinite)), i);
        if (!['vortex','spike'].includes(s.melee?.kind))
          assert.ok(moves.some(([x,y]) => x === pose.handX && y === pose.handY), i);
      }
    }
  }
});

test('跑射跨过连发长拍不收枪，双枪齐现，停手柔和收回，换装立刻打断', () => {
  for (const gear of [0,13,14,15]) {
    const { s, hero, game, step } = setup(gear);
    for (let i = 0; i < 132; i++) {
      step(1, true);
      const { stamps } = draw(hero, s);
      assert.equal(stamps.length, gear === 14 ? 2 : 1);
      assert.ok(stamps.every(([name, alpha]) => name === Charms.items[gear].icon && alpha === 1));
    }
    while (s.kick.age < s.kick.hold + .05) step(1);
    const alpha = draw(hero, s).stamps[0][1];
    assert.ok(alpha > 0 && alpha < 1);
    step(10);
    assert.equal(s.kick, null);
    step(1, true);
    const shot = s.shots.at(-1);
    assert.ok(game.select(12));
    assert.equal(s.kick, null);
    assert.equal(draw(hero, s).stamps[0][0], Charms.items[12].icon);
    assert.equal(shot.gear, gear);
    step(40, true);
    assert.equal(s.swap, null);
    assert.equal(s.melee.gear, 12);
  }
});

test('提前反击只举锤等待，靠近才挥锤，换装取消等待且不写入存档', () => {
  const { hero, s, step, events, game, pose } = setup(12, true);
  step(1, true);
  step(12);
  assert.equal(pose().melee.waiting, true);
  assert.equal(pose().melee.ready, 1);
  assert.equal(s.melee, null);
  assert.ok(draw(hero, pose()).stamps.length);
  assert.ok(!events.includes('cast') && !events.includes('contact'));
  assert.ok(!('windup' in game.save()));
  step(15);
  assert.equal(s.melee.ready, 1);
  assert.equal(s.windup, null);
  assert.ok(!events.includes('contact'));
  step(24);
  assert.equal(events.filter(e => e === 'contact').length, 1);
  const other = setup(9, true);
  other.step(1, true);
  other.game.select(14);
  other.step(60);
  assert.equal(other.pose().melee, null);
  assert.equal(other.s.swap, null);
  assert.ok(!other.events.includes('cast'));
});

test('首领终结只回放最后一击的收势，无额外发弹、连斩、伤害或存档', () => {
  for (const gear of [8,12,14,15]) {
    const { s, hero, step, pose, game, events } = setup(gear, true);
    s.monsters[0].hp = 1;
    step(120, true);
    assert.ok(s.follow);
    assert.equal(s.melee, null);
    assert.equal(s.kick, null);
    const save = game.save(), snapshot = JSON.stringify(s.follow);
    for (const t of [.02, .08, .16]) {
      const view = pose(t);
      assert.ok(view.melee || view.kick);
      if (gear === 8) assert.ok(view.melee.age < view.melee.beats[1]);
      draw(hero, view);
    }
    assert.equal(pose(.18).follow, null);
    assert.equal(pose(.01, true).follow, null);
    assert.equal(JSON.stringify(s.follow), snapshot);
    assert.deepEqual(game.save(), save);
    assert.equal(events.filter(e => e === 'defeat').length, 1);
    assert.equal(events.filter(e => e === 'hit').length, 1);
    assert.equal(s.shots.length, 0);
  }
});
