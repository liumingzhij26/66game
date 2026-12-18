// node --test sprout/tests/egg-weapons.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const host = { window: {} };
for (const name of ['battle', 'forge', 'charms']) {
  vm.runInNewContext(readFileSync(require.resolve('../' + name + '.js'), 'utf8'), host);
}

function scene(gear, options = {}) {
  const tile = { x: -500, end: 314, y: 505 };
  const platforms = [tile, { x: 432, end: 838, y: 505 }, { x: 976, end: 1286, y: 505 }];
  const landing = { x: 1406, end: 2000, y: 505 };
  const road = { start: 0, gate: 1726, tile, landing };
  const hero = { x: 0, y: 535, dir: 1 };
  let frame = 0;
  const events = [];
  const game = host.window.createBattle({
    island: 1, stage: 1, gear, owned: [0, 1, 22, 23, 24, 37, 38], hero, platforms, road, ...options,
    emit(type, event) { events.push({ type, frame, ...event }); },
  });
  const state = game.state();
  if (!options.boss) {
    for (const [i, m] of state.monsters.entries()) {
      const x = 240 + i * 480;
      Object.assign(m, { x, home: x, x0: x, y0: m.y, phase: 'rest', duration: 100, hp: 50, maxHp: 50 });
    }
  }
  function run(ticks, attack = false, auto = false) {
    for (let i = 0; i < ticks; i++) {
      frame++;
      game.update(1 / 120, attack, auto);
    }
  }
  return { ...game, run, hero, state, seen: type => events.filter(e => e.type === type) };
}

test('双倍蓄能只多一次，先用基础机会，换形态和读档仍共用余额', () => {
  for (const gear of [37, 38]) {
    const game = scene(gear, { burstBonus: true });
    assert.equal(game.save().burstBonus, true);
    game.run(1, true);
    game.run(60);
    assert.equal(game.seen('burst').length, 1);
    assert.equal(game.seen('burst')[0].bonus, false);
    assert.equal(game.state.monsters[1].hp, 46);
    assert.equal(game.save().burstSpent, true);
    assert.equal(game.save().burstBonus, true);
    const resumed = scene(gear, game.save());
    resumed.select(gear === 37 ? 38 : 37);
    resumed.run(170, true);
    assert.equal(resumed.seen('cast')[0].charged, true);
    assert.equal(resumed.seen('burst').length, 1);
    assert.equal(resumed.seen('burst')[0].bonus, true);
    assert.equal(resumed.state.monsters[1].hp, 46);
    assert.equal(resumed.save().burstSpent, true);
    assert.equal('burstBonus' in resumed.save(), false);
    const spent = scene(gear, resumed.save());
    spent.run(120, true);
    assert.equal(spent.seen('burst').length, 0);
  }
});

test('空挥和护甲都不扣额外一发，旧档、非法标记与工坊维持一次', () => {
  for (const armed of [false, true]) {
    const game = scene(38, { burstBonus: true, burstSpent: true, defeated: armed ? [] : [0,1] });
    if (armed) game.state.monsters[0].armored = true;
    game.run(150, true);
    if (armed) assert.ok(game.seen('shell').length);
    assert.equal(game.seen('burst').length, 0);
    assert.equal(game.save().burstBonus, true);
  }
  for (const options of [{}, { burstBonus: 1 }, { training: true, burstBonus: true }]) {
    const game = scene(37, options);
    game.run(140, true);
    assert.equal(game.seen('burst').length, 1);
    assert.equal('burstBonus' in game.save(), false);
  }
});

test('首领举盾时第二发不能穿盾，反击窗口每轮只扣一格，不会减速', () => {
  for (const gear of [37,38]) {
    const game = scene(gear, { island: 2, boss: true, burstBonus: true, remaining: 3 });
    game.hero.y = 505;
    game.run(67, true);
    assert.equal(game.seen('burst').length, 0);
    assert.equal(game.save().burstBonus, true);
    game.run(3000, false, true);
    assert.deepEqual(game.seen('hit').map(e => e.monsterHp), [2, 1, 0]);
    assert.deepEqual(game.seen('burst').map(e => e.bonus), [false, true]);
    assert.ok(game.seen('burst').every(e => e.slow === 0));
    assert.equal('burstBonus' in game.save(), false);
  }
});

test('弯刀三种形态随出刃、回扫依次交换口诀，持续连击只偶尔出现且不改伤害', () => {
  for (const gear of [22, 23, 24]) {
    const game = scene(gear, { bladePair: [3, 7] });
    const plain = scene(gear);
    game.hero.x = plain.hero.x = 175;
    game.run(1, true);
    const turn = game.state.melee.beats[1];
    assert.deepEqual(game.seen('blade').map(e => e.formula), ['3×7']);
    game.run(479, true);
    const [out, back] = game.seen('blade');
    assert.equal(game.seen('blade').length, 2);
    assert.equal(out.returning, false);
    assert.equal(back.returning, true);
    assert.equal(back.formula, '7×3=21');
    assert.ok(Math.abs(back.frame / 120 - turn) < 0.01);
    game.run(240, true);
    plain.run(720, true);
    assert.equal(game.seen('blade').length, 4);
    assert.deepEqual(game.seen('contact'), plain.seen('contact'));
    assert.deepEqual(game.save(), plain.save());
  }
});

test('换装打断回扫，无口诀、非法因数、其他武器、试招和演练不展示', () => {
  const interrupted = scene(24, { bladePair: [9,19] });
  interrupted.run(1, true);
  interrupted.select(0);
  interrupted.run(150);
  assert.deepEqual(interrupted.seen('blade').map(e => e.formula), ['9×19']);
  const advanced = scene(22, { bladePair: [19,9] });
  advanced.run(36, true);
  assert.equal(advanced.seen('blade')[1].formula, '9×19=171');
  for (const bladePair of [null, [0,8], [1.2,8], [4,20], [11,11], [1], ['2',7], [2,7,3]]) {
    const game = scene(22, { bladePair });
    game.run(90, true);
    assert.equal(game.seen('blade').length, 0);
  }
  for (const opts of [{ training: true }, { boss:true, rehearsal:{ move:'charge' } }, { gear:1 }, { gear:0 }]) {
    const game = scene(22, { bladePair: [3,7], ...opts });
    game.run(90, true);
    assert.equal(game.seen('blade').length, 0);
  }
});

test('窄屏空中回扫时两行都在屏内，减少动效保留文字，超时和重开不残留', () => {
  for (const reduced of [false, true]) {
    const game = scene(23, { bladePair: [9,19] });
    const text = [];
    const context = {
      save() {}, restore() {}, strokeText() {},
      fillText(value, x, y) { text.push({value, x, y}); },
    };
    const p = host.window.Charms.createPainter(context, {}, reduced);
    game.run(1,true);
    game.hero.y -= 160;
    game.run(50);
    const [a,b] = game.seen('blade');
    p.event('blade',a);
    p.tick(.17);
    p.event('blade',b);
    p.tick(.8);
    const empty = {gear:23, monsters:[], shots:[]};
    p.world(empty, 0, -133, 550);
    const draw = () => p.front(empty, 0, game.hero, false);
    draw();
    assert.deepEqual(text.map(label => label.value), ['9×19', '19×9=171']);
    assert.ok(text.every(label => label.x > -33 && label.x < 317));
    assert.ok(text[1].y - text[0].y >= 43);
    p.tick(1.1);
    draw();
    p.event('blade',a);
    p.reset();
    draw();
    assert.equal(text.length, 2);
  }
});
