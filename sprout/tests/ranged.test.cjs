// node --test sprout/tests/ranged.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const host = { window: {} };
for (const file of ['battle', 'charms']) {
  vm.runInNewContext(readFileSync(require.resolve('../' + file + '.js'), 'utf8'), host);
}
const { createBattle, Charms } = host.window;
const dt = 1 / 120;

function encounter(options = {}) {
  const platforms = [
    { x: -500, end: 314, y: 505 },
    { x: 432, end: 838, y: options.height || 505 },
    { x: 976, end: 1286, y: 505 },
  ];
  if (options.stage === 3) platforms.push({ x: 1400, end: 1760, y: 505 });
  const gate = platforms.at(-1).end + 440;
  const landing = { x: gate - 320, end: gate + 350, y: 505 };
  platforms.push(landing);
  const tile = options.boss ? { x: -600, end: 1700, y: 505 } : platforms[0];
  const hero = { x: 0, y: 505, dir: 1, on: tile };
  const events = [];
  let frame = 0;
  const game = createBattle({
    island: 2, stage: 1, defeated: [1], hero, platforms,
    road: { start: 0, tile, gate, landing },
    ...options,
    emit: (type, data) => events.push({ type, frame, ...data }),
  });
  hero.x = options.boss ? 0 : 150;
  const s = game.state();
  const step = (n = 1, attack = false, auto = false) => {
    for (let i = 0; i < n; ++i) {
      frame++;
      game.update(dt, attack, auto);
    }
  };
  const enemy = () => s.shots.find((b) => b.enemy);
  const launch = () => {
    for (let i = 0; i < 240 && !enemy(); i++) step();
    assert.ok(enemy(), s.monsters[0]?.kind);
    return enemy();
  };
  const seen = (type) => events.filter((e) => e.type === type);
  return { ...game, s, m: s.monsters[0], hero, platforms, gate, step, launch, enemy, seen };
}

const shooters = [
  ['squirrel', 1, 1], ['bee', 2, 0], ['frog', 2, 2], ['crab', 3, 1], ['owl', 3, 2],
  ['mushroom', 6, 0], ['snowman', 7, 0], ['robot', 8, 1], ['dragon', 8, 2],
  ['hedgehog', 1, 0, true], ['turtle', 3, 0, true],
];

test('十一种远攻先示警，抛物线与预告一致，站着不动会受击，看到出手再轻点跳跃也能躲过', () => {
  for (const [kind, island, index, advanced] of shooters) {
    for (const delay of [null, 0, 30]) {
      const w = encounter({ island, index, advanced, height: 449 });
      assert.equal(w.m.kind, kind);
      const shot = w.launch();
      assert.equal(w.seen('warn')[0].ranged, true);
      assert.ok(w.m.bolt && w.m.phase === 'attack');
      const plan = w.m.bolt;
      assert.ok(Math.abs(plan.x + plan.vx * plan.life - w.m.aimX) < 1e-6);
      assert.ok(Math.abs(plan.y + (plan.vy + plan.gravity * plan.life / 2) * plan.life - w.m.aimY) < 1e-6);
      assert.equal(w.s.hp, 3);
      for (let i = 0; i < 110; i++) {
        if (delay !== null && i >= delay) {
          const t = (i - delay) * dt;
          w.hero.y = 505 - 624 * t + 624 * t * t;
          w.hero.on = null;
        }
        w.step();
        if (!w.enemy()) break;
        assert.ok(Math.abs(plan.y + (plan.vy + plan.gravity * shot.age / 2) * shot.age - shot.y) < 1e-6);
      }
      assert.equal(w.enemy(), undefined);
      assert.equal(w.s.hp, delay === null ? 2 : 3, kind + ' ' + delay);
      if (delay === null) assert.ok(w.seen('hurt')[0].frame - w.seen('warn')[0].frame > 120);
    }
  }
});

test('松果和魔法弹可以迎击，近战只打掉来弹，远程还能命中发射者', () => {
  for (const [island, index] of [[2, 1], [7, 0], [8, 2]]) {
    for (const gear of [0,1,2,3,4,13,14,15,16,17,18,19,20,21,25,26,27,37,38,39,40]) {
      const w = encounter({ island, index, gear, owned: [gear], advanced: true, height: 440 });
      w.launch();
      if (gear === 1) {
        while (w.s.shots.some(b => b.enemy && b.x - w.hero.x > 185)) w.step();
      } else w.step(22);
      w.step(1, true);
      w.step(83);
      assert.deepEqual(w.seen('parry').map((e) => e.gear), [gear]);
      assert.equal(w.s.hp, 3);
      assert.equal(w.m.hp < w.m.maxHp, gear !== 1, w.m.kind + ' ' + gear);
    }
  }
});

test('双枪和龙焰只分出一发拦截，其余各自瞄准发射者', () => {
  for (const gear of [14, 18]) {
    const w = encounter({ island: 2, index: 1, gear, owned: [gear], advanced: true, height: 440 });
    const incoming = w.launch();
    w.step(22);
    w.step(1, true);
    const outgoing = w.s.shots.filter(b => !b.enemy);
    assert.equal(outgoing.filter(b => b.straight && b.mark === incoming).length, 1);
    assert.equal(outgoing.filter(b => !b.straight && b.mark === w.m).length, gear === 14 ? 1 : 2);
    w.step(85);
    assert.equal(w.seen('parry').length, 1);
    assert.equal(w.s.hp, 3);
    assert.ok(w.seen('rangedHit').length > 0);
  }
});

test('瞄准只跟随前半段，锁定后移动和起跳都不追踪，转屏、退回起点或跑过发射者会取消', () => {
  let visible = false;
  const w = encounter({ advanced: true, visible: () => visible });
  w.step(260);
  assert.equal(w.seen('warn').length, 0);
  visible = true;
  w.step(30);
  w.hero.x = 240;
  w.hero.y = 370;
  w.hero.on = null;
  w.step(32);
  assert.equal(w.m.aimX, 240);
  assert.equal(w.m.aimY, 449);
  w.hero.x = 150;
  w.step(20);
  assert.equal(w.m.aimX, 240);
  visible = false;
  w.step(300);
  assert.equal(w.m.phase, 'patrol');
  assert.equal(w.m.bolt, null);
  assert.equal(w.s.hp, 3);
  for (const x of [80, 805]) {
    visible = true;
    w.hero.x = 150;
    w.step(25);
    assert.ok(w.m.bolt);
    w.hero.x = x;
    w.step(260);
    assert.equal(w.m.bolt, null);
    assert.equal(w.s.hp, 3);
  }
});

test('开局教学有安全期，普通首岛保留近战，进阶前方能先远攻，动作难度仍会调节预警', () => {
  const tutorial = encounter({ island: 1, tutorial: true, advanced: true });
  tutorial.step(400);
  tutorial.hero.on = tutorial.platforms[1];
  tutorial.hero.x = 570;
  tutorial.step(255);
  assert.equal(tutorial.seen('warn').length, 0);
  assert.equal(tutorial.s.hp, 3);
  const plain = encounter({ island: 1 });
  plain.step(300);
  assert.equal(plain.seen('warn').length, 0);
  const delays = [-1, 0, 1, 2].map((aid) => {
    const w = encounter({ island: 1, advanced: true, aid });
    w.step();
    assert.ok(w.m.bolt);
    return w.m.duration;
  });
  assert.ok(delays.every((d, i) => !i || d > delays[i - 1]));
  const ghost = encounter({ island: 8, advanced: true });
  ghost.step(500);
  assert.equal(ghost.m.shy, true);
  assert.equal(ghost.seen('warn').length, 0);
});

test('射击中被冰冻会取消蓄力，解冻后重新预警', () => {
  const w = encounter({ island: 8, index: 2, advanced: true, gear: 4, owned: [4] });
  w.hero.x = 245;
  w.step(30);
  assert.ok(w.m.bolt);
  w.step(1, true);
  w.step(50);
  assert.ok(w.m.frozen > 0);
  assert.equal(w.m.bolt, null);
  w.step(200);
  assert.equal(w.m.frozen, 0);
  assert.equal(w.enemy(), undefined);
  w.launch();
  assert.equal(w.seen('warn').length, 2);
  assert.equal(w.s.hp, 3);
});

test('普通和减少动效下的蓄力、出手和击落都有提示，全部绘制坐标有效', () => {
  const art = Object.fromEntries([...Charms.assets, 'star'].map((key) => [key, { width: 100, height: 100 }]));
  for (const reduced of [false, true]) {
    let depth = 0;
    const labels = new Set();
    const ctx = new Proxy({}, {
      get(_, name) {
        return (...args) => {
          if (name === 'save') depth++;
          if (name === 'restore') depth--;
          if (name === 'fillText') labels.add(args[0]);
          if (name === 'drawImage') assert.ok(args[0]);
          for (const arg of args) if (typeof arg === 'number') assert.ok(Number.isFinite(arg), name);
          if (String(name).endsWith('Gradient')) return { addColorStop() {} };
        };
      },
    });
    for (const [kind, island, index, advanced] of shooters) {
      const painter = Charms.createPainter(ctx, art, reduced);
      const w = encounter({ island, index, advanced });
      labels.clear();
      const render = () => {
        painter.world(w.s, 0, 0, 1000);
        painter.front(w.s, 0, w.hero, false);
        assert.equal(depth, 0, kind);
      };
      w.step(60);
      render();
      w.launch();
      render();
      w.step(12);
      w.step(1, true);
      w.step(25);
      assert.equal(w.seen('parry').length, 1, kind);
      painter.event('parry', w.seen('parry')[0]);
      render();
      for (const text of ['!', '跳或打！', '击落！']) assert.ok(labels.has(text), kind);
    }
  }
});

test('进阶自动前进能走完九岛 135 段，路上无伤且没有漏掉小怪', () => {
  for (let tier = 0; tier < 27; tier++) {
    for (let index = 0; index < 5; index++) {
      const island = Math.floor(tier / 3) + 1, stage = tier % 3 + 1;
      const w = encounter({ tier, island, stage, index, advanced: true, defeated: [] });
      w.hero.x = 0;
      while (w.hero.x < w.gate - 45) {
        w.hero.x += 398 * dt;
        w.step(1, false, true);
      }
      assert.equal(w.s.hp, 3);
      assert.equal(w.s.monsters.length, 0, [island, stage, index].join('-'));
    }
  }
});

test('进阶王子俯冲、狮王投掷起手，最后一关狮王投掷接震地，手动和自动都能通关', () => {
  for (let tier = 0; tier < 27; tier++) {
    for (const royal of ['cub', 'king']) {
      for (const auto of [false, true]) {
        const island = Math.floor(tier / 3) + 1, stage = tier % 3 + 1;
        const w = encounter({ tier, island, stage, royal, boss: true, advanced: true, wave: royal === 'king' ? 1 : 0 });
        assert.equal(w.m.royal, royal);
        let previous, wait = -1, vy = 0;
        for (let i = 0; i < 3600 && w.m.hp; i++) {
          if (w.m.cue === 'jump' && previous !== 'jump') wait = 30;
          if (wait >= 0 && wait-- === 0) vy = -624;
          vy += 1248 * dt;
          w.hero.y = Math.min(505, w.hero.y + vy * dt);
          previous = w.m.cue;
          w.step(1, !auto && previous === 'open', auto);
        }
        const moves = w.seen('cue').filter((e) => e.cue === 'jump').map((e) => e.move);
        assert.equal(moves[0], royal === 'cub' ? 'dive' : 'throw');
        if (tier >= 9 && royal === 'cub') assert.deepEqual(moves.slice(-2), ['dive', 'dive']);
        if (tier === 26 && royal === 'king') assert.deepEqual(moves.slice(-2), ['throw', 'quake']);
        assert.equal(w.seen('hit').length, 3 + Math.floor(tier / 9));
        assert.equal(w.m.hp, 0);
        assert.equal(w.s.hp, 3);
      }
    }
  }
});

test('练一招能重现王子和狮王的第二击，首领投掷不能靠持续攻击抵消', () => {
  for (const [royal, move] of [['cub', 'dive'], ['king', 'quake']]) {
    const w = encounter({ island: 9, stage: 3, boss: true, royal, rehearsal: { move, combo: 2 } });
    w.step(480, true, true);
    assert.equal(w.m.move, move);
    assert.equal(w.seen('warn').length, 1);
    assert.equal(w.seen('touch').length, 1);
    assert.equal(w.seen('demonstrated').length, 1);
    assert.equal(w.s.hp, 3);
  }
  const king = encounter({ island: 9, stage: 3, boss: true, royal: 'king', remaining: 1 });
  king.step(280, true);
  assert.equal(king.seen('parry').length, 0);
  assert.equal(king.s.hp, 2);
  assert.equal(king.m.hp, 1);
});
