// node --test sprout/tests/battle.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const host = { window: {} };
vm.runInNewContext(readFileSync(require.resolve('../battle.js'), 'utf8'), host);
const { createBattle } = host.window;
const dt = 1 / 120;

// The first two ledges match the opening route. Use level ground to isolate spell movement.
function setup(options = {}) {
  const { island = 1, stage = 1, index = 0 } = options;
  const platforms = [
    { x: -500, end: 314, y: 505 },
    { x: 432, end: 838, y: 505 },
    { x: 976, end: 1286, y: 505 },
  ];
  if (stage === 3) platforms.push({ x: 1400, end: 1760, y: 505 });
  const gate = platforms.at(-1).end + 440;
  const landing = { x: gate - 320, end: gate + 350, y: 505 };
  platforms.push(landing);
  const floor = { x: -600, end: 1700, y: 505 };
  const road = options.boss
    ? { start: 0, gate: 660, tile: floor, landing: floor }
    : { start: 0, gate, tile: platforms[0], landing };
  const hero = { x: 0, y: 505, dir: 1 };
  const events = [];
  let t = 0;
  const game = createBattle({
    island,
    stage,
    index,
    hero,
    road,
    platforms: options.boss ? [floor] : platforms,
    ...options,
    emit(type, event) {
      events.push({ type, t, ...event });
    },
  });
  function step(n = 1, attack = false, auto = false) {
    for (let i = 0; i < n; ++i) {
      t += dt;
      game.update(dt, attack, auto);
    }
  }
  const seen = (type) => events.filter((e) => e.type === type);
  return { ...game, hero, gate, platforms, events, seen, step, s: game.state() };
}

test('起点安全，走过才拾取，拾取后可轮换，单次按键也能施法', () => {
  const w = setup();
  w.step(2400);
  assert.equal(w.events.length, 0);
  assert.equal(w.s.hp, 3);
  assert.equal(w.s.pickup.x, 230);
  assert.equal(w.s.pickup.gear, 1);
  assert.equal(w.cycle(), false);
  assert.equal(w.select(3), false);
  w.hero.x = 200;
  w.step(1);
  assert.equal(w.s.pickup, null);
  assert.equal(w.s.gear, 1);
  assert.deepEqual([...w.s.available], [0, 1]);
  w.cycle();
  assert.equal(w.s.gear, 0);
  w.cycle();
  w.hero.x = 413;
  w.step(1, true);
  w.step(80);
  assert.equal(w.seen('cast').length, 1);
  assert.equal(w.seen('pickup').length, 1);
  assert.equal(w.seen('defeat')[0].kind, 'hedgehog');
  assert.equal(w.seen('switch').length, 2);
  const snapshot = w.save();
  assert.equal(snapshot.picked[0], 1);
  assert.deepEqual([...snapshot.defeated], [0]);
  const restored = setup(snapshot);
  assert.equal(restored.s.pickup, null);
  assert.equal(restored.s.monsters.length, 1);
  assert.equal(restored.s.monsters[0].kind, 'squirrel');
  assert.equal(restored.s.gear, 1);
  const next = setup({ ...snapshot, index: 1, defeated: [] });
  assert.equal(next.s.monsters.length, 2);
  assert.equal(next.s.pickup.gear, 2);
  assert.deepEqual([...next.s.available], [0, 1]);
});

test('刺猬冲撞、松鼠扔松果和猫头鹰俯冲前先示警，三颗心耗尽只触发一次阵亡', () => {
  for (const [index, kind] of ['hedgehog', 'squirrel', 'owl'].entries()) {
    const w = setup({ index, defeated: [1] });
    w.hero.x = kind === 'squirrel' ? 700 : 540;
    w.step(60);
    assert.equal(w.s.monsters[0].kind, kind);
    assert.equal(w.s.monsters[0].phase, 'warn');
    assert.equal(w.s.hp, 3);
    w.step(34);
    assert.equal(w.s.monsters[0].phase, 'attack');
    if (kind === 'squirrel') {
      assert.equal(w.s.shots[0].enemy, true);
      assert.equal(w.s.shots[0].gear, -1);
    }
    w.step(1200);
    assert.equal(w.s.hp, 0, kind);
    const hurt = w.seen('hurt');
    assert.deepEqual(
      hurt.map((e) => e.hp),
      [2, 1, 0],
    );
    assert.ok(w.seen('warn')[0].t + 0.5 <= hurt[0].t);
    for (let i = 1; i < hurt.length; i++) assert.ok(hurt[i].t - hurt[i - 1].t >= 1.55);
    assert.equal(w.seen('death').length, 1);
    const before = w.events.length;
    w.step(900, true, true);
    w.cycle();
    assert.equal(w.events.length, before);
  }
});

test('命中前跳起可避开冲撞和松果，落地后仍可攻击身后的小怪', () => {
  for (const index of [0, 1]) {
    const w = setup({ index, tier: 1, gear: 1, owned: [0, 1], defeated: [1] });
    w.hero.x = 662;
    w.step(82);
    w.hero.y = 260;
    w.step(95);
    assert.equal(w.s.hp, 3);
    w.hero.y = 505;
    w.hero.x = 653;
    w.step(1, true);
    assert.equal(w.s.dir, -1);
    w.step(50);
    assert.equal(w.seen('defeat').length, 1);
    assert.equal(w.s.hp, 3);
  }
});

test('空中可向空处施法，锁定范围之外的怪物不会让主角强制转向', () => {
  const w = setup({ defeated: [0] });
  w.hero.y = 284;
  w.hero.dir = -1;
  w.step(1, true);
  assert.ok(w.s.shots[0].vx < 0);
  w.step(110);
  assert.equal(w.s.shots.length, 0);
  assert.equal(w.s.monsters[0].hp, 2);
});

test('不会从身后远处突袭，恢复的存档和导出的快照也不会互相改写', () => {
  const w = setup({ index: 1, defeated: [1], picked: [2, -1, -1, -1, -1], gear: 2 });
  w.hero.x = 810;
  w.step(600);
  assert.equal(w.s.hp, 3);
  assert.equal(w.seen('warn').length, 0);
  const previous = w.save();
  previous.picked[0] = 4;
  previous.defeated.push(0);
  assert.equal(w.save().picked[0], 2);
  assert.deepEqual([...w.save().defeated], [1]);
  w.hero.x = 540;
  w.step(280);
  assert.equal(w.s.hp, 2);
  const restored = setup({ ...w.save(), index: 1 });
  assert.equal(restored.s.hp, 2);
  assert.deepEqual([...restored.s.available], [0, 2]);
  assert.equal(restored.s.gear, 2);
});

test('五种装备依次强化，只有对应装备的等级发生变化', () => {
  for (let gear = 0; gear < 5; gear++) {
    function power(tier) {
      const w = setup({ tier, gear, owned: [0, gear] });
      w.step(1, true);
      return (w.s.melee || w.s.shots[0]).power;
    }
    for (let n = 1; gear + n * 5 <= 27; n++) {
      const tier = gear + 5 * n;
      assert.equal(power(tier - 1), power(gear) * n);
      assert.equal(power(tier), power(gear) * (n + 1));
    }
  }
});

test('风刃只斩近敌、回旋星来回命中、火球波及邻近小怪、冰球冻结后解冻', () => {
  const wind = setup({ tier: 1, gear: 1, owned: [0, 1] });
  wind.hero.x = 389;
  wind.hero.y = 535;
  wind.step(1, true);
  wind.step(113);
  assert.equal(wind.seen('defeat').length, 1);
  assert.equal(wind.s.shots.length, 0);
  assert.equal(wind.s.monsters[0].hp, 2);

  const spin = setup({ tier: 2, gear: 2, owned: [0, 2] });
  spin.hero.x = 320;
  spin.step(1, true);
  spin.step(100);
  assert.equal(spin.seen('hit').length, 1);
  assert.equal(spin.seen('defeat').length, 1);
  assert.equal(spin.s.shots.length, 0);

  const fire = setup({ tier: 3, gear: 3, stage: 3, defeated: [0], owned: [0, 3] });
  fire.hero.x = 972;
  fire.step(1, true);
  fire.step(100);
  assert.equal(fire.seen('blast').length, 1);
  assert.equal(fire.seen('defeat').length, 2);

  const ice = setup({ tier: 4, gear: 4, owned: [0, 4] });
  ice.hero.x = 310;
  ice.step(1, true);
  ice.step(40);
  assert.equal(ice.seen('freeze').length, 1);
  const mob = ice.s.monsters[0];
  const progress = mob.progress;
  ice.step(100);
  assert.equal(mob.progress, progress);
  assert.ok(mob.frozen > 0);
  ice.step(115);
  assert.equal(mob.frozen, 0);
  assert.notEqual(mob.progress, progress);
});

test('打开五个宝箱前只有普通小怪，自动前进能安全通过所有路段', () => {
  let pickups = 0,
    defeats = 0;
  for (let tier = 0; tier < 27; tier++) {
    const island = Math.floor(tier / 3) + 1,
      stage = (tier % 3) + 1;
    let combat = {};
    for (let index = 0; index < 5; index++) {
      const w = setup({ ...combat, island, stage, index, tier, defeated: [] });
      assert.equal(
        w.s.monsters.some((m) => m.boss),
        false,
      );
      while (w.hero.x < w.gate - 45) {
        w.hero.x += 398 * dt;
        w.step(1, false, true);
      }
      assert.equal(w.s.hp, 3);
      assert.equal(w.s.monsters.length, 0, [island, stage, index].join('-'));
      pickups += w.seen('pickup').length;
      defeats += w.seen('defeat').length;
      combat = w.save();
    }
  }
  assert.equal(pickups, 135);
  assert.equal(defeats, 315);
});

test('只认购买和本关拾取的装备，捡到已有装备不替换已选装备', () => {
  const w = setup({ tier: 26, gear: 4 });
  assert.deepEqual([...w.s.available], [0]);
  assert.equal(w.s.gear, 0);
  assert.equal(w.select(4), false);
  const purchased = setup({ owned: [0, 1, 2, 3, 4], gear: 4 });
  purchased.hero.x = 230;
  purchased.step();
  assert.equal(purchased.seen('pickup')[0].gear, 1);
  assert.equal(purchased.s.gear, 4);
  assert.equal(purchased.save().picked[0], 1);
  const trial = setup({ owned: [0, 1], gear: 1 });
  trial.hero.x = 230;
  trial.step();
  assert.equal(trial.s.gear, 1);
  assert.equal(trial.save().picked[0], 2);
  trial.cycle();
  assert.equal(trial.s.gear, 2);
  assert.deepEqual([...trial.s.available], [0, 1, 2]);
});

test('长按时每次升级减少基础间隔的 1%，小于一帧的差值也能累积', () => {
  for (let tier = 0; tier <= 27; tier++) {
    const w = setup({ tier, defeated: [0, 1] });
    w.step(1400, true);
    const casts = w.seen('cast');
    const actual = (casts[40].t - casts[0].t) / 40;
    assert.ok(Math.abs(actual - 0.25 * (1 - tier * 0.01)) < dt / 39);
  }
});

function arena(tier, wave = 0, gear = 0, more = {}) {
  return setup({
    boss: true,
    tier,
    island: Math.floor(tier / 3) + 1,
    stage: (tier % 3) + 1,
    wave,
    gear,
    owned: [0, gear],
    ...more,
  });
}

test('守卫场没有路边小怪和掉落，三个难度都必须各自命中 3、4、5 次，自动也按回合反击', () => {
  for (let tier = 0; tier < 27; tier++) {
    for (let wave = 0; wave <= Math.floor(tier / 9); wave++) {
      for (let gear = 0; gear < 5; gear++) {
        const w = arena(tier, wave, gear);
        const hearts = 3 + Math.floor(tier / 9);
        assert.equal(w.s.pickup, null);
        assert.equal(w.s.monsters.length, 1);
        const boss = w.s.monsters[0];
        assert.equal(boss.boss, true);
        assert.equal(boss.kind, ['rex', 'drake', 'griffin'][(tier + wave) % 3]);
        assert.equal(boss.maxHp, hearts);
        w.step(3000, false, true);
        const hits = w.seen('hit');
        assert.deepEqual(
          hits.map((h) => h.monsterHp),
          Array.from({ length: hearts }, (_, i) => hearts - i - 1),
        );
        assert.equal(w.seen('defeat').length, 1);
        const chances = w.seen('cue').filter((e) => e.cue === 'open');
        assert.equal(chances.length, hearts - (tier < 3 ? 1 : 0));
        assert.ok(w.seen('defeat')[0].t < 25);
        assert.equal(w.s.hp, 3);
        assert.equal(w.s.monsters.length, 0);
        assert.equal(w.s.shots.length, 0);
      }
    }
  }
});

// 游戏的轻点起跳速度和重力。用提示决定何时按键，不读招式时序。
function fight(w, delay, singleTap = false) {
  const m = w.s.monsters[0];
  let wait = -1,
    vy = 0,
    last = '';
  for (let frame = 0; frame < 3600 && w.s.hp && m.hp; frame++) {
    if (m.cue === 'jump' && last !== 'jump') wait = delay;
    if (wait >= 0 && wait-- === 0) vy = -624;
    vy += dt * 1248;
    w.hero.y = Math.min(505, w.hero.y + dt * vy);
    const attack = !singleTap || (m.cue === 'open' && last !== 'open');
    last = m.cue;
    w.step(1, attack);
  }
}

test('后期读档保留首领血量，五种武器每轮点一下都只能打掉一格，回旋也不多扣', () => {
  for (let gear = 0; gear < 5; gear++) {
    const w = arena(26, 1, gear, { defeated: [0], remaining: 4 });
    assert.equal(w.s.monsters[0].hp, 4);
    assert.equal(w.s.monsters[0].cue, 'guard');
    fight(w, 24, true);
    const hits = w.seen('hit');
    assert.deepEqual(
      hits.map((e) => e.monsterHp),
      [3, 2, 1, 0],
    );
    assert.equal(w.seen('cast').length, 4);
    assert.equal(w.seen('defeat').length, 1);
    assert.equal(w.s.hp, 3);
  }
});

test('前 3 关允许抢先攻击，第 4 关起原地连发会落败，不能靠读档反复抢先', () => {
  for (let tier = 0; tier < 27; tier++) {
    for (let gear = 0; gear < 5; gear++) {
      const w = arena(tier, 0, gear);
      w.step(120, true);
      assert.equal(w.seen('hit').length, tier < 3 ? 1 : 0);
      w.step(1800, true);
      assert.equal(w.seen('death').length, tier < 3 ? 0 : 1);
      assert.equal(w.seen('defeat').length, tier < 3 ? 1 : 0);
    }
  }
  const loaded = arena(0, 0, 0, { remaining: 2 });
  loaded.step(120, true);
  assert.equal(loaded.seen('hit').length, 0);
});

test('全 54 波能看信号轻点起跳，无伤应对连招，反应稍慢也来得及', () => {
  for (let tier = 0; tier < 27; tier++) {
    for (let wave = 0; wave <= Math.floor(tier / 9); wave++) {
      for (const [x, delay] of [
        [-116, 0],
        [0, 24],
        [370, 47],
        [660, 47],
      ]) {
        const w = arena(tier, wave, (tier + wave) % 5);
        w.hero.x = x;
        fight(w, delay);
        const hitCount = 3 + Math.floor(tier / 9);
        const combos = Math.floor(tier / 9) + (tier >= 24 && wave === 2 ? 1 : 0);
        const jumps = w.seen('cue').filter((e) => e.cue === 'jump');
        assert.equal(jumps.length, hitCount + combos - (tier < 3 ? 1 : 0));
        assert.equal(jumps.filter((e) => e.combo === 2).length, combos);
        assert.equal(w.seen('hit').length, hitCount);
        assert.equal(w.seen('defeat').length, 1);
        assert.equal(w.s.hp, 3, '第 ' + (tier + 1) + ' 关第 ' + (wave + 1) + ' 波');
      }
    }
  }
});

test('守卫起手提示后可以跳跃闪避，站在场地两端也无法永久免伤', () => {
  for (let tier = 0; tier < 27; tier++) {
    const w = arena(tier);
    const boss = w.s.monsters[0];
    for (let frame = 0; frame < 300 && boss.phase !== 'attack'; frame++) w.step();
    assert.equal(boss.phase, 'attack');
    assert.equal(w.seen('warn').length, 1);
    assert.equal(w.s.hp, 3);
    // 与场景的普通跳跃相同的初速度和重力。
    for (let frame = 1; frame <= 130; frame++) {
      const t = frame * dt;
      w.hero.y = Math.min(505, 505 - 624 * t + 624 * t * t);
      w.step();
    }
    assert.equal(w.s.hp, 3, boss.kind + ' ' + tier);
    for (const x of [-116, 0, 640]) {
      const waiting = arena(tier);
      waiting.hero.x = x;
      waiting.step(1800);
      assert.equal(waiting.seen('death').length, 1);
      assert.equal(waiting.s.hp, 0);
    }
  }
});

test('天凤的 1、2、3 个橙圈在跳跃提示时锁定，冰球不会滑进两个橙圈之间', () => {
  for (const [difficulty, tier] of [1, 10, 19].entries()) {
    const w = arena(tier);
    const m = w.s.monsters[0];
    w.hero.x = 210;
    w.step(160);
    assert.equal(m.kind, 'drake');
    assert.equal(m.phase, 'warn');
    assert.equal(m.cue, 'guard');
    assert.deepEqual([...m.landingXs], [210, 80, 340].slice(0, difficulty + 1));

    w.hero.x = 510;
    for (let i = 0; i < 160 && m.cue !== 'jump'; i++) w.step();
    assert.equal(m.cue, 'jump');
    const locked = [510, 640, 380].slice(0, difficulty + 1);
    assert.deepEqual([...m.landingXs], locked);
    w.hero.x = 445;
    w.step(40);
    assert.deepEqual([...m.landingXs], locked);
    assert.deepEqual(
      Array.from(w.s.shots, (b) => b.landingX),
      locked,
    );
    w.step(45);
    assert.deepEqual(
      Array.from(w.s.shots, (b) => b.x),
      locked,
    );
    w.step(15);
    assert.equal(w.s.hp, 3);
  }
  for (const x of [80, 210, 340]) {
    const w = arena(19);
    w.hero.x = 210;
    for (let i = 0; i < 240 && w.s.monsters[0].cue !== 'jump'; i++) w.step();
    w.hero.x = x;
    w.step(110);
    assert.equal(w.s.hp, 2);
  }
});

test('第 10～18 关狮鹫在尾声连俯冲两次，后九关连招第二击仍是震地', () => {
  let twinCount = 0;
  for (let tier = 9; tier < 27; tier++) {
    for (let wave = 0; wave <= Math.floor(tier / 9); wave++) {
      const w = arena(tier, wave);
      const m = w.s.monsters[0];
      const pattern = [];
      for (let i = 0; i < 3000 && m.hp > 0; i++) {
        w.step(1, false, true);
        if (m.phase === 'warn' && m.progress === 0) {
          pattern.push({ move: m.move, combo: m.combo, twin: m.twinDive });
        }
      }
      assert.ok(pattern.length > 3);
      assert.equal(pattern[0].combo, 0);
      if (m.kind === 'griffin' && tier < 18) {
        twinCount++;
        assert.equal(pattern[0].move, 'dive');
        assert.deepEqual(pattern.slice(-2), [
          { move: 'dive', combo: 1, twin: true },
          { move: 'dive', combo: 2, twin: true },
        ]);
        assert.equal(pattern.filter((p) => p.twin).length, 2);
        const cues = w
          .seen('cue')
          .filter((e) => e.cue !== 'guard')
          .map((e) => e.cue);
        assert.deepEqual(cues.slice(-3), ['jump', 'jump', 'open']);
      }
      if (tier >= 18) {
        const follow = pattern.filter((p) => p.combo === 2);
        assert.ok(follow.length >= 2);
        assert.ok(follow.every((p) => p.move === 'quake'));
      }
    }
  }
  assert.equal(twinCount, 6);
});

test('陪练只重放致败的一招，旧存档中的其他动作不会变成双俯冲', () => {
  for (const move of ['dive', 'charge']) {
    const w = arena(11, 0, 0, { rehearsal: { move, combo: 2 } });
    w.step(600, true, true);
    const m = w.s.monsters[0];
    assert.equal(m.move, move);
    assert.equal(m.combo, 2);
    assert.equal(m.twinDive, move === 'dive');
    assert.equal(w.seen('warn').length, 1);
    assert.equal(w.seen('touch').length, 1);
    assert.equal(w.seen('demonstrated').length, 1);
    assert.equal(w.seen('cast').length, 0);
    assert.equal(w.s.hp, 3);
  }
});

test('挑战模式俯冲衔接三处落点，切换难度后也不改变已预告的第二招', () => {
  for (const [aid, following] of [[-1, 'throw'], [0, 'quake'], [1, 'quake']]) {
    // 第 27 关首领一只剩两格血时，下一组连招以俯冲开始。
    const w = arena(26, 0, 0, { remaining: 2, aid });
    const m = w.s.monsters[0];
    for (let frame = 0; frame < 600 && m.phase !== 'rest'; frame++) w.step();
    const first = w.seen('cue').at(-1);
    assert.deepEqual([first.move, first.combo, first.cue, first.nextMove], ['dive', 1, 'guard', following]);
    w.setAid(aid === -1 ? 1 : -1);
    for (let frame = 0; frame < 200 && m.phase !== 'warn'; frame++) w.step();
    assert.deepEqual([m.move, m.combo, m.landingXs.length], [following, 2, following === 'throw' ? 3 : 0]);
  }
  for (let tier = 18; tier < 27; tier++) {
    for (let wave = 0; wave < 3; wave++) {
      const w = arena(tier, wave, 0, { aid: -1 });
      fight(w, 38);
      assert.equal(w.s.hp, 3);
      assert.equal(w.seen('hit').length, 5);
    }
  }
});

const newKinds = {
  turtle: [3, 0],
  frog: [2, 2],
  bee: [2, 0],
  ghost: [8, 0],
  mushroom: [6, 0],
  crab: [3, 1],
  snowman: [7, 0],
  dragon: [8, 2],
  robot: [8, 1],
};
function encounter(kind, options = {}) {
  const [island, index] = newKinds[kind];
  const w = setup({ island, index, defeated: [1], ...options });
  const [m] = w.s.monsters;
  assert.equal(m.kind, kind);
  w.hero.x = 560;
  w.hero.on = w.platforms[1];
  return { ...w, m };
}

test('地图仍有 315 个固定槽，十二种小怪都能自然发现，后期空陆交替和精英逐段出现', () => {
  const kinds = new Set();
  let slots = 0,
    elites = 0;
  for (let island = 1; island <= 9; island++) {
    for (let stage = 1; stage <= 3; stage++) {
      for (let index = 0; index < 5; index++) {
        const w = setup({ island, stage, index });
        for (const [id, m] of w.s.monsters.entries()) {
          kinds.add(m.kind);
          slots++;
          assert.equal(m.id, id);
          if (m.elite) {
            elites++;
            assert.ok(island >= 8 && index);
          }
          if (id && [6, 7].includes(island)) assert.notEqual(m.flying, w.s.monsters[id - 1].flying);
        }
        assert.equal(w.nova(), true);
        assert.equal(w.seen('defeat').length, stage === 3 ? 3 : 2);
        const loaded = setup({ island, stage, index, ...w.save() });
        assert.equal(loaded.s.monsters.length, 0);
      }
    }
  }
  assert.equal(slots, 315);
  assert.equal(elites, 24);
  assert.deepEqual(kinds, new Set(['hedgehog', 'squirrel', 'owl', ...Object.keys(newKinds)]));
});

test('九种新怪会预警后攻击，铠甲小龟缩壳挡住魔法，冰面带来短暂减速', () => {
  for (const kind of Object.keys(newKinds)) {
    const w = encounter(kind);
    if (kind === 'ghost') w.hero.dir = 1;
    w.step(1, kind === 'turtle');
    assert.equal(w.m.phase, 'warn', kind);
    const beat = new Set();
    let high = 0,
      low = 0,
      fire = 0,
      chill = 0,
      direction = new Set();
    for (let tick = 0; tick < 320; tick++) {
      w.step();
      const m = w.m;
      if (m.phase === 'attack') {
        const height = m.tile.y - m.r - m.y;
        if (m.progress > 0.5) high = Math.max(high, height);
        else low = Math.max(low, height);
        beat.add(m.beat);
        direction.add(m.dir);
        fire = Math.max(fire, m.fire || 0);
      }
      chill = Math.max(chill, w.s.chill);
    }
    const hurt = w.seen('hurt')[0];
    assert.ok(hurt && hurt.t > w.seen('warn')[0].t + 0.5, kind);
    if (kind === 'turtle') {
      assert.equal(w.seen('shell').length, 1);
      assert.equal(w.m.hp, w.m.maxHp);
    }
    if (kind === 'crab') assert.equal(direction.size, 2);
    if (kind === 'frog') assert.ok(low >= 61 && high > 2 * low);
    if (kind === 'robot') {
      assert.deepEqual([...w.m.sequence], [2, 4, 6]);
      assert.deepEqual([...beat].sort(), [0, 1, 2]);
    }
    if (kind === 'bee') assert.equal(w.m.swarm.length, 2);
    if (kind === 'dragon') assert.equal(fire, w.m.reach);
    if (kind === 'snowman') {
      assert.equal(w.m.ice.tile, w.hero.on);
      assert.equal(chill, 0.48);
      assert.equal(w.s.chill, 0);
    }
  }
});

test('幽灵在注视下停住，转身才靠近，预警中再次面对它会停止突袭', () => {
  const w = encounter('ghost');
  w.hero.x = 320;
  w.step(240);
  assert.equal(w.m.shy, true);
  assert.equal(w.m.x, w.m.home);
  w.hero.dir = -1;
  w.step(80);
  assert.ok(w.m.x < w.m.home - 80);
  assert.equal(w.m.phase, 'warn');
  w.hero.dir = 1;
  w.step(120);
  assert.equal(w.m.phase, 'patrol');
  assert.equal(w.s.hp, 3);
});

test('分裂蘑菇共用一个槽，星光魔法只结算一次且不会影响首领', () => {
  const w = encounter('mushroom', { tier: 27, owned: [3], gear: 3 });
  w.hero.x = 340;
  w.step(1, true);
  w.step(50);
  assert.equal(w.seen('split').length, 1);
  assert.equal(w.s.monsters.length, 2);
  assert.ok(w.s.monsters.every((m) => m.small && m.id === 0));
  assert.equal(w.seen('defeat').length, 0);
  assert.deepEqual([...w.save().defeated], [1]);
  assert.equal(w.nova(), true);
  assert.equal(w.nova(), false);
  assert.equal(w.seen('defeat').length, 1);
  assert.deepEqual([...w.save().defeated], [0, 1]);
  const lead = arena(26, 2, 2, { form: 'super' });
  assert.equal(lead.nova(), false);
  assert.equal(lead.s.monsters[0].hp, 5);
  lead.step(4500, false, true);
  assert.equal(lead.seen('hit').length, 5);
  assert.equal(lead.seen('defeat').length, 1);
});

test('变身保留当前魔法，分别附带波及、冻结、连锁，骑士和彩虹共用一次格挡', () => {
  for (const form of ['fire', 'ice', 'thunder', 'rainbow', 'super']) {
    const splash = form === 'fire';
    const w = setup({ form, stage: splash ? 3 : 1, defeated: splash ? [0] : [] });
    w.hero.x = splash ? 946 : 311;
    w.step(1, true);
    w.step(44);
    assert.equal(w.s.gear, 0);
    const combined = form === 'rainbow' || form === 'super';
    assert.equal(w.seen('blast').length, splash || combined ? 1 : 0);
    assert.equal(w.s.monsters[0].frozen > 0, combined || form === 'ice');
    assert.equal(w.seen('chain').length, combined || form === 'thunder' ? 2 : 0);
    assert.equal(w.s.monsters[1].hp, form === 'ice' ? 2 : 1);
    assert.equal(w.s.shield, combined);
  }
  const w = setup({ form: 'knight' });
  w.hero.x = 540;
  w.step(150);
  assert.equal(w.s.hp, 3);
  assert.equal(w.seen('block').length, 1);
  w.setForm('');
  w.setForm('rainbow');
  assert.equal(w.s.shield, false);
  assert.equal(w.save().shieldSpent, true);
  assert.equal(setup({ ...w.save(), form: 'super' }).s.shield, false);
  w.step(360);
  assert.equal(w.s.hp, 2);
});

test('改变难度影响后续预警，自动或陪练始终采用标准节奏', () => {
  for (const scene of ['小怪', '首领', '自动', '陪练']) {
    const timings = [-1, 0, 1, 2].map((aid) => {
      const rehearsal = scene === '陪练' ? { move: 'dive', combo: 2 } : null;
      const w = scene === '小怪' ? setup() : arena(19, 0, 0, { rehearsal });
      w.setAid(aid);
      w.hero.x = 540;
      w.step(scene === '小怪' ? 1 : 80, false, scene === '自动');
      assert.equal(w.s.monsters[0].phase, 'warn');
      return w.s.monsters[0].duration;
    });
    if (['自动', '陪练'].includes(scene)) assert.equal(new Set(timings).size, 1);
    else assert.ok(timings.every((n, i) => !i || n > timings[i - 1]));
  }
});

test('每种新怪的预告、攻击、回位和变身特效都能用已登记的素材绘制，全部坐标有效', () => {
  const renderer = { window: {} };
  vm.runInNewContext(readFileSync(require.resolve('../charms.js'), 'utf8'), renderer);
  const { Charms } = renderer.window;
  const art = Object.fromEntries([...Charms.assets, 'star'].map((key) => [key, { width: 140, height: 130 }]));
  let depth = 0;
  const ctx = new Proxy(
    {},
    {
      get(_, method) {
        return (...args) => {
          if (method === 'drawImage') assert.ok(args[0]);
          if (method === 'save') depth++;
          if (method === 'restore') depth--;
          for (const arg of args) if (typeof arg === 'number') assert.ok(Number.isFinite(arg), method);
          if (String(method).endsWith('Gradient')) return { addColorStop() {} };
        };
      },
    },
  );
  for (const reduced of [false, true]) {
    const painter = Charms.createPainter(ctx, art, reduced);
    for (const kind of Object.keys(newKinds)) {
      const w = encounter(kind);
      let count = 0;
      const render = (t) => {
        painter.tick(dt);
        while (count < w.events.length) {
          const event = w.events[count++];
          painter.event(event.type, event);
        }
        painter.world(w.s, t, 0, 1280);
        painter.front(w.s, t, w.hero, false);
        assert.equal(depth, 0);
      };
      for (let n = 0; n < 337; n++) {
        const previous = w.m.phase;
        w.step();
        if (n % 13 === 0 || previous !== w.m.phase) render(n * dt);
      }
      w.setForm('rainbow');
      w.step(1, true);
      render(3);
      w.step(48);
      render(3.4);
      w.nova();
      render(3.5);
      painter.reset();
    }
  }
});

test('第二岛以后远程小怪在屏内先示警再进入自动瞄准范围，屏外不偷袭', () => {
  let inView = false;
  const w = setup({island:2,stage:1,index:1,defeated:[1],visible:()=>inView});
  assert.equal(w.s.monsters[0].kind,'squirrel');
  w.hero.x=133;
  w.step(35,true);
  assert.equal(w.seen('warn').length,0);
  assert.equal(w.s.monsters[0].hp,w.s.monsters[0].maxHp);
  inView = true;
  w.step(1,true);
  assert.equal(w.seen('warn').length,1);
  w.step(92,true);
  assert.ok(w.s.shots.some(s=>s.enemy));
  assert.equal(w.s.hp,3);
});

test('最后一下我来会挡住连射、误按和残余攻击，等反击时一次轻点，也能返回全自动', () => {
  for (const level of [0, 11, 26]) {
    for (const gear of [0,1,2,3,4,6,10,14,18,24,34,37]) {
      let semi = true;
      const w = arena(level,Math.floor(level/9),gear,{myFinish:()=>semi,rainStrike:true});
      const target = w.s.monsters[0];
      w.step(120 * 32,false,true);
      assert.equal(target.hp,1,'必须留一格血 '+level+'/'+gear);
      assert.equal(w.seen('defeat').length,0);
      assert.equal(w.s.hp,3);
      if (level===11) semi=false;
      else {
        for(let i=0;i<1200 && target.cue==='open';i++) w.step(1,false,true);
        w.step(1,true,true);
        assert.equal(target.hp,1);
        for(let i=0;i<1200 && target.cue!=='open';i++) w.step(1,false,true);
        assert.equal(target.cue,'open');
        w.step(1,true,true);
      }
      w.step(120 * 12,false,true);
      assert.equal(w.seen('defeat').length,1,'反击必须生效 '+level+'/'+gear);
    }
  }
});
