// node --test sprout/tests/weapons.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const host = { window: {} };
vm.runInNewContext(readFileSync(require.resolve('../battle.js'), 'utf8'), host);
const dt = 1 / 120;
const weapons = Array.from({ length: 36 }, (_, i) => i + 5);

function setup(gear, options = {}) {
  const platforms = [
    { x: -500, end: 314, y: 505 },
    { x: 432, end: 838, y: 505 },
    { x: 976, end: 1286, y: 505 },
  ];
  if (options.stage === 3) platforms.push({ x: 1400, end: 1760, y: 505 });
  const gate = platforms.at(-1).end + 440;
  const landing = { x: gate - 320, end: gate + 350, y: 505 };
  platforms.push(landing);
  const floor = { x: -600, end: 1700, y: 505 };
  const road = options.boss
    ? { start: 0, gate: 660, tile: floor, landing: floor }
    : { start: 0, gate, tile: platforms[0], landing };
  const hero = { x: 0, y: 505, dir: 1 };
  const events = [];
  let frame = 0;
  const game = host.window.createBattle({
    island: 1, stage: 1, gear, owned: [0, gear],
    platforms: options.boss ? [floor] : platforms,
    hero, road, ...options,
    emit: (type, data) => events.push({ type, frame, ...data }),
  });
  function step(n = 1, attack = false, auto = false) {
    for (let i = 0; i < n; i++) {
      frame++;
      game.update(dt, attack, auto);
    }
  }
  const seen = type => events.filter(e => e.type === type);
  return { ...game, hero, gate, step, seen, s: game.state() };
}

// 两个同高的休息中靶子，足够多的体力可区分来回、多弹与溅射次数。
function range(gear, options = {}, gap = 480) {
  const w = setup(gear, options);
  w.hero.y = 535;
  const [a, b] = w.s.monsters;
  for (const [i, m] of [a, b].entries()) {
    const x = 240 + gap * i;
    Object.assign(m, {
      x, home: x, x0: x, y0: m.y, phase: 'rest', duration: 100, hp: 50, maxHp: 50,
    });
  }
  return { ...w, a, b };
}

test('试用装备本关有效，路边拾取不换下永久装备，非法编号不会流入战斗', () => {
  const w = setup(6, { trialGear: 40, owned: [0, 5, 6, 44, null, -3] });
  assert.equal(w.s.pickup.gear, 40);
  w.hero.x = 230;
  w.step();
  assert.equal(w.s.gear, 6);
  assert.deepEqual([...w.s.available], [0, 5, 6, 40]);
  assert.equal(w.select(40), true);
  assert.equal(w.select(39), false);
  const restored = setup(6, { ...w.save(), trialGear: 7 });
  assert.equal(restored.s.gear, 40);
  assert.equal(restored.s.pickup, null);
  assert.equal(setup(40, { owned: [0], trialGear: 41 }).s.gear, 0);
  assert.equal(setup(0, { trialGear: 1.5 }).s.pickup.gear, 1);
});

test('快捷键每条路线只经过最高形态，手动仍可选中任一已学的形态', () => {
  const w = setup(0, { owned: [1, 2, 3, 4, ...weapons] });
  for (const gear of [1, 2, 3, 4, 8, 12, 15, 18, 21, 24, 27, 30, 33, 36, 38, 40, 0]) {
    assert.equal(w.cycle(), true);
    assert.equal(w.s.gear, gear);
  }
  assert.equal(w.select(5), true);
  w.step(30, true);
  assert.equal(w.save().gear, 5);
  w.cycle();
  assert.equal(w.s.gear, 12);
});

test('36 种形态都可按住连发，成长提高单发威力，弹数和扩张半径参与碰撞', () => {
  for (const gear of weapons) {
    const w = range(gear);
    w.step(1, true);
    const count = [8, 18, 36].includes(gear) ? 3 : [7, 14, 23, 24, 29, 33, 34, 35].includes(gear) ? 2 : 1;
    const first = w.s.shots[0], radius = first.r;
    assert.equal(w.s.shots.length, count, gear);
    assert.equal(w.seen('cast').length, 1);
    assert.equal(w.seen('cast')[0].count, count);
    assert.ok(w.s.shots.every(b => b.gear === gear && Number.isFinite(b.vx + b.vy + b.r)));
    if (gear === 15) assert.deepEqual([first.originX, first.originY], [33, 467]);
    const upgraded = range(gear, { tier: 25 });
    upgraded.step(1, true);
    assert.equal(upgraded.s.shots[0].power, first.power * 6);
    w.step(10, true);
    if ([5, 6, 7, 8, 30].includes(gear)) assert.ok(first.r > radius);
    w.step(245, true);
    assert.ok(w.seen('cast').length >= 4, gear);
    assert.ok(w.seen('hit').length >= 3, gear);
  }
});

test('利剑、激光、龙卷和钻头逐个穿透，弯刀飞回时能再次命中', () => {
  for (const gear of [5, 6, 7, 8, 15, 28, 29, 30, 31, 32, 33]) {
    const w = range(gear);
    w.step(1, true);
    const count = w.s.shots.length;
    w.step(140);
    for (const id of [0, 1]) assert.equal(w.seen('hit').filter(e => e.id === id).length, count, gear);
  }
  for (const gear of [22, 23, 24]) {
    const w = range(gear);
    w.step(1, true);
    const count = w.s.shots.length;
    w.step(105);
    assert.equal(w.seen('hit').length, 2 * count, gear);
    assert.equal(w.s.shots.length, 0);
  }
});

test('弹跳锤、雷击和连爆能跨过普通震波的边缘，火、冰与泼彩只波及范围内的目标', () => {
  for (const gear of [9, 10, 11, 12, 25, 26, 27]) {
    const w = range(gear);
    w.step(1, true);
    w.step(135);
    assert.equal(w.a.hp, 47);
    assert.equal(w.b.hp < 50, [10, 12, 26, 27].includes(gear), gear);
    if (gear === 12) assert.equal(w.seen('chain').length, 2);
    if (gear >= 26) assert.equal(w.seen('blast').length, 2);
  }
  for (const gear of [11, 16, 17, 18, 19, 20, 21, 32]) {
    const w = range(gear, {}, 245);
    w.step(1, true);
    for (let frame = 0; frame < 80 && w.a.hp === 50; frame++) w.step();
    assert.ok(w.a.hp < 50, gear);
    assert.equal(w.b.hp < 50, [11, 17, 18, 21].includes(gear), gear);
    assert.equal(w.a.frozen, ({ 19: 1, 20: 1.6, 21: 2 })[gear] || 0);
    assert.equal(w.b.frozen, gear === 21 ? 2 : 0);
    if (gear === 32) assert.equal(w.seen('blast')[0].radius, 160);
  }
});

test('追踪炸弹与磁针可锁定更远的目标，晶针可在穿透后转向，多弹迎击只结算一次', () => {
  for (const gear of [26, 27, 34, 35, 36]) {
    const w = range(gear, { advanced: true }, 300);
    Object.assign(w.a, { x: 485, x0: 485, home: 485 });
    w.step(1, true);
    w.step(100);
    assert.equal(w.a.hp < 50, [27, 35, 36].includes(gear), gear);
  }
  const w = range(36, {}, 380);
  w.b.tile.y -= 145;
  w.b.y0 -= 145;
  w.step(1, true);
  w.step(120);
  assert.ok(w.b.hp < 50);
  const parry = setup(14, { island: 2, index: 1, advanced: true });
  parry.hero.x = 150;
  for (let i = 0; i < 200 && !parry.s.shots.some(s => s.enemy); i++) parry.step();
  parry.step(22);
  parry.step(1, true);
  parry.step(90);
  assert.equal(parry.seen('parry').length, 1);
  assert.equal(parry.s.hp, 3);
});

test('爆裂与时光爆裂共享首击，时光只放慢小怪和敌弹，换装或读档不会重复触发', () => {
  for (const gear of [37, 38]) {
    const options = { owned: [37, 38] };
    const w = range(gear, options);
    w.a.armored = true;
    w.step(32, true);
    assert.equal(w.seen('burst').length, 0);
    w.a.armored = false;
    for (let i = 0; i < 40 && !w.s.slow && w.a.hp === 50; i++) w.step();
    assert.equal(w.a.hp, 46);
    assert.equal(w.b.hp, 46);
    assert.equal(w.seen('burst').length, 1);
    const before = w.b.progress;
    const shot = { enemy: true, source: w.b, x: 700, y: 330, r: 10, age: 0, vx: 20, vy: 0, gravity: 0, life: 1 };
    w.s.shots.push(shot);
    w.select(gear === 37 ? 38 : 37);
    w.step(60, true);
    const expected = gear === 38 ? 0.175 : 0.5;
    assert.ok(Math.abs(shot.age - expected) < 1e-8);
    assert.ok(Math.abs((w.b.progress - before) * w.b.duration - expected) < 1e-8);
    assert.equal(w.seen('burst').length, 1);
    assert.ok(w.a.hp < 46);
    assert.equal(w.b.hp, 46);
    assert.equal(w.save().burstSpent, true);
    const restored = range(gear, { ...options, ...w.save() });
    restored.step(110, true);
    assert.equal(restored.seen('burst').length, 0);
    w.step(310);
    assert.equal(w.s.slow, 0);
  }
});

test('回心与深眠共用一次机会，回心不会浪费在满血时，深眠与骑士盾独立消耗', () => {
  const w = range(39, { owned: [39, 40] });
  w.step(60, true);
  assert.equal(w.seen('sleep').length, 0);
  w.s.hp = 1;
  w.step(100, true);
  assert.equal(w.s.hp, 2);
  assert.equal(w.seen('sleep').length, 1);
  w.select(40);
  w.step(80, true);
  assert.equal(w.s.shield, false);
  const restored = range(40, w.save());
  restored.step(120, true);
  assert.equal(restored.s.hp, 2);
  assert.equal(restored.seen('sleep').length, 0);
  const dream = range(40, { hp: 2, form: 'knight' });
  dream.step(60, true);
  assert.equal(dream.s.hp, 3);
  assert.equal(dream.save().dreamShield, true);
  const double = range(40, { ...dream.save(), form: 'knight' });
  double.hero.x = 150;
  double.select(0);
  const touch = () => {
    double.s.shots.push({
      enemy: true, source: double.a, x: 150, y: 467, r: 12, age: 0, vx: 0, vy: 0, gravity: 0, life: 1,
    });
    double.step(190);
  };
  touch();
  assert.equal(double.s.shield, true);
  assert.equal(double.s.dreamShield, false);
  assert.equal(double.save().dreamShield, undefined);
  touch();
  double.setForm('rainbow');
  assert.equal(double.s.shield, false);
  assert.equal(double.save().shieldSpent, true);
  touch();
  assert.equal(double.s.hp, 2);
  assert.equal(double.seen('block').length, 2);
});

test('飞行中换装和变身仍按出手时的彩虹效果结算，分裂小蘑菇不会被同一发伤害', () => {
  for (const gear of weapons) {
    const w = range(gear, { form: 'rainbow' });
    w.step(1, true);
    w.select(0);
    w.setForm('');
    w.step(70);
    assert.ok(w.a.frozen > 0, gear);
    assert.ok(w.seen('chain').length > 0, gear);
    assert.ok(w.b.hp < 50, gear);
    assert.ok(w.seen('hit').every(e => e.gear === gear), gear);
  }
  const mushroom = setup(38, { island: 6, tier: 25, defeated: [1] });
  mushroom.hero.x = 340;
  mushroom.step(1, true);
  mushroom.step(40);
  assert.equal(mushroom.seen('split').length, 1);
  assert.equal(mushroom.s.monsters.length, 2);
  assert.equal(mushroom.seen('defeat').length, 0);
});

test('36 种形态都能自动通过九岛各段，末关的空陆目标、精英与蘑菇都能清场', () => {
  for (const gear of weapons) {
    for (let island = 1; island <= 9; island++) {
      for (let index = 0; index < 5; index++) {
        const w = setup(gear, { island, stage: 3, index, tier: 3 * island - 1, advanced: true });
        while (w.hero.x < w.gate - 45) {
          w.hero.x += 398 * dt;
          w.step(1, false, true);
        }
        assert.equal(w.s.hp, 3);
        assert.equal(w.s.gear, gear);
        assert.equal(w.seen('defeat').length, 3, [gear, island, index].join('-'));
      }
    }
  }
});

test('每种形态打首领时都须按信号反击，单点、按住和自动每轮只扣一格血', () => {
  for (const gear of weapons) {
    for (const tier of [0, 9, 26]) {
      for (const mode of ['tap', 'hold', 'auto']) {
        const w = setup(gear, {
          island: Math.floor(tier / 3) + 1, stage: tier % 3 + 1, tier, boss: true,
          royal: tier === 26 ? 'king' : '', form: 'super',
        });
        const [m] = w.s.monsters;
        let previous, wait = -1, vy = 0;
        for (let frame = 0; frame < 3300 && m.hp; frame++) {
          if (m.cue === 'jump' && previous !== 'jump') wait = 24;
          if (wait >= 0 && wait-- === 0) vy = -624;
          vy += 1248 * dt;
          w.hero.y = Math.min(505, w.hero.y + vy * dt);
          const hit = mode === 'hold' || (mode === 'tap' && m.cue === 'open' && previous !== 'open');
          previous = m.cue;
          w.step(1, hit, mode === 'auto');
          if (tier && frame === 110) assert.ok(!w.save().burstSpent && !w.save().sleepSpent);
          assert.equal(w.s.slow, 0);
        }
        const count = 3 + Math.floor(tier / 9);
        assert.deepEqual(w.seen('hit').map(h => h.monsterHp), Array.from({ length: count }, (_, i) => count - i - 1));
        assert.equal(w.seen('cue').filter(e => e.cue === 'open').length, count - (tier ? 0 : 1));
        assert.equal(w.seen('defeat').length, 1);
        assert.equal(w.s.hp, 3);
        assert.equal(w.s.shots.length, 0);
        if (mode === 'tap') assert.equal(w.seen('cast').length, count);
      }
    }
  }
});
