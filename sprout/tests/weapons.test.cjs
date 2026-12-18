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

const styles = {sword:[5,6,7,8], hammer:[9,10,11,12], crescent:[1,22,23,24],
  vortex:[28,29,30], drill:[31,32,33], spike:[34,35,36]};
const handheld = Object.values(styles).flat();
const projectiles = weapons.filter(id => !handheld.includes(id));

test('21 种近战挥空不打远敌，能连续出招，升级增加伤害，换装收招', () => {
  for (const [style,ids] of Object.entries(styles)) for (const gear of ids) {
    assert.equal(host.window.createBattle.melee(gear),style);
    const w = range(gear);
    w.step(1,true);
    const first=w.s.melee;
    assert.equal(first.gear,gear);
    assert.equal(first.kind,style);
    assert.equal(w.seen('cast')[0].count,first.beats.length);
    w.step(245,true);
    assert.ok(w.seen('cast').length >= 4,gear);
    assert.equal(w.seen('contact').length,0,gear);
    assert.equal(w.a.hp,50);
    assert.equal(w.b.hp,50);
    const enhanced=range(gear,{tier:26});
    enhanced.step(1,true);
    assert.equal(enhanced.s.melee.power,first.power*6);
    enhanced.hero.x=165;
    enhanced.select(0);
    enhanced.step(70);
    assert.equal(enhanced.s.melee,null);
    assert.equal(enhanced.seen('contact').length,0);
  }
});

test('贴身时按武器的真实拍数命中，每拍只伤一次，不发射弹体或串到远处', () => {
  const counts=[1,1,2,3, 1,2,1,1, 1,2,3,3, 2,3,4, 2,3,4, 1,2,3];
  for (const [i,gear] of handheld.entries()) {
    const w=range(gear,{form:'rainbow'});
    w.hero.x=175;
    w.step(1,true);
    const first=w.s.melee;
    assert.equal(w.seen('contact').length,0);
    for (let j=0;j<62;j++) {
      w.step();
      assert.equal(w.s.shots.length,0);
    }
    const hits=w.seen('contact');
    assert.equal(hits.length,counts[i],gear);
    assert.equal(w.a.hp,50-first.power*counts[i]);
    assert.ok(w.a.frozen>0);
    assert.equal(w.b.hp,50);
    assert.equal(w.seen('chain').length,counts[i]);
    assert.equal(hits[0].heavy, first.kind==='hammer');
    assert.ok(hits.every(h=>h.hitStop>0 && h.style===first.kind && h.gear===gear));
    assert.equal(w.s.melee,null);
  }
});

test('重砸比快斩更晚落下，击退更远，停顿更久。挥空、打在盾上不触发命中反馈', () => {
  const results=[5,9].map(gear=>{
    const w=range(gear);
    w.hero.x=158;
    w.step(1,true);
    while(w.s.melee && !w.seen('contact').length) w.step();
    const [hit]=w.seen('contact');
    assert.equal(w.a.phase,'recoil');
    w.step(12);
    return { ...hit, gap:w.a.x-240 };
  });
  const [sword,hammer]=results;
  assert.ok(hammer.frame>sword.frame && hammer.hitStop>sword.hitStop && hammer.gap>sword.gap);
  const shell=range(5);
  shell.hero.x=160;
  shell.a.armored=true;
  shell.step(1,true);
  shell.step(30);
  assert.equal(shell.a.hp,50);
  assert.equal(shell.seen('contact').length,0);
  assert.equal(shell.seen('shell').length,1);
});

test('近战跟随身体，可在空中反身。挥刀不能隔着身位打中背后，环身风和针能打两面', () => {
  for (const gear of [5,28,34]) {
    const w=range(gear,{},160);
    w.hero.x=320;
    w.hero.y=502;
    w.step(1,true);
    w.step(12);
    assert.equal(w.a.hp<50,gear!==5);
    assert.ok(w.b.hp<50);
  }
  const w=range(9);
  w.hero.x=155;
  w.step(1,true);
  w.hero.x=0;
  w.step(42);
  assert.equal(w.a.hp,50);
  w.hero.x=302;
  w.hero.y=462;
  w.step(50,true);
  assert.equal(w.s.dir,-1);
  assert.ok(w.a.hp<50);
});

test('工坊远程形态保持弹数、成长、连发与命中，银河光枪可穿透多个目标', () => {
  for (const gear of projectiles) {
    const w=range(gear);
    w.step(1,true);
    const count=gear===18?3:gear===14?2:1;
    const first=w.s.shots[0];
    assert.equal(w.s.melee,null);
    assert.equal(w.s.shots.length,count,gear);
    assert.equal(w.seen('cast')[0].count,count);
    assert.ok(w.s.shots.every(b => b.gear === gear && Number.isFinite(b.vx + b.vy + b.r)));
    if (gear>=13 && gear<=15) assert.deepEqual([first.originX,first.originY],[33,447], '从枪口高度出手');
    const upgraded=range(gear,{tier:25});
    upgraded.step(1,true);
    assert.equal(upgraded.s.shots[0].power,first.power*6);
    w.step(255,true);
    assert.ok(w.seen('cast').length>=4,gear);
    assert.ok(w.seen('hit').length>=3,gear);
  }
  const laser=range(15);
  laser.step(1,true);
  laser.step(90);
  for (const id of [0,1]) assert.equal(laser.seen('hit').filter(e=>e.id===id).length,1);
});

test('连爆能跨过普通爆风的边缘，火、冰只波及范围内的目标', () => {
  for (const gear of [25, 26, 27]) {
    const w = range(gear);
    w.step(1, true);
    w.step(135);
    assert.equal(w.a.hp, 47);
    assert.equal(w.b.hp < 50, [26, 27].includes(gear), gear);
    if (gear >= 26) assert.equal(w.seen('blast').length, 2);
  }
  for (const gear of [16, 17, 18, 19, 20, 21]) {
    const w = range(gear, {}, 245);
    w.step(1, true);
    for (let frame = 0; frame < 80 && w.a.hp === 50; frame++) w.step();
    assert.ok(w.a.hp < 50, gear);
    assert.equal(w.b.hp < 50, [17, 18, 21].includes(gear), gear);
    assert.equal(w.a.frozen, ({ 19: 1, 20: 1.6, 21: 2 })[gear] || 0);
    assert.equal(w.b.frozen, gear === 21 ? 2 : 0);
  }
});

test('追踪炸弹可以锁定更远的目标，针刺只在身边生效，多弹迎击只结算一次', () => {
  for (const gear of [26, 27, 34, 35, 36]) {
    const w = range(gear, { advanced: true }, 300);
    Object.assign(w.a, { x: 485, x0: 485, home: 485 });
    w.step(1, true);
    w.step(100);
    assert.equal(w.a.hp < 50, gear === 27, gear);
  }
  const w = range(36, {}, 380);
  w.b.tile.y -= 145;
  w.b.y0 -= 145;
  w.step(1, true);
  w.step(120);
  assert.equal(w.b.hp,50);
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
  for (const gear of projectiles) {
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

function reach(w, predicate) {
  const [m] = w.s.monsters;
  for (let t = 0; t < 650 && !predicate(m); t++) w.step();
  assert.ok(predicate(m), '未到达指定招式');
  return m;
}
const showdown = { boss: true, island: 9, stage: 3, wave: 2 };

test('利剑四个阶段都能在跳跃提示时弹回三颗首领飞弹，飞弹碰盾不会偷扣血', () => {
  for (const gear of [5,6,7,8]) for (const royal of ['', 'king']) {
    const w = setup(gear, { ...showdown, royal });
    const m = reach(w, m => m.cue === 'jump');
    assert.equal(m.move, 'throw');
    w.step(1, true);
    reach(w, m => m.countered === 'reflect');
    const returned = w.s.shots.filter(b => b.reflected);
    assert.equal(returned.length, 3);
    assert.ok(returned.every(b => !b.enemy && b.gear === gear));
    const d = returned.map(b => Math.abs(m.x - b.x));
    w.step(14);
    assert.ok(returned.every((b,i) => Math.abs(m.x - b.x) < d[i]));
    reach(w, m => m.cue === 'open');
    assert.equal(w.seen('parry').length, 1);
    assert.equal(w.s.hp, 3);
    assert.equal(m.hp, 5);
    w.step(1, true);
    reach(w, m => m.hp === 4);
    assert.equal(w.seen('hit').length, 1);
  }
});

test('锤子四个阶段能在第二拍震波时击碎地刺，换招仍要重新防守', () => {
  for (const gear of [9,10,11,12]) for (const royal of ['', 'king']) {
    const w = setup(gear, { ...showdown, remaining: 1, royal });
    reach(w, m => m.combo === 1 && m.cue === 'jump');
    w.hero.y = 300;
    const m = reach(w, m => m.combo === 2 && m.cue === 'jump');
    assert.equal(m.move, 'quake');
    w.hero.y = 505;
    w.step(48);
    w.step(1, true);
    reach(w, m => m.cue === 'open');
    assert.equal(w.seen('parry').length, 1);
    assert.equal(w.seen('parry')[0].countered, 'smash');
    assert.equal(w.s.hp, 3);
    assert.equal(m.hp, 1);
    reach(w, m => m.combo === 1 && m.cue === 'jump');
    assert.equal(m.countered, '');
    w.step(96);
    assert.equal(w.s.hp, 2);
  }
});

test('剑不能代替锤子，第二拍失误会记下前招，连续按攻击不会多次反弹', () => {
  const w = setup(5, { ...showdown, royal: 'king', remaining: 1, hp: 1 });
  w.step(720, true);
  assert.equal(w.seen('parry').length,1);
  const death = w.seen('death')[0];
  assert.deepEqual([death.move, death.combo, death.previous], ['quake',2,'throw']);
  assert.equal(w.seen('hit').length,0);
  const hammer = setup(9, { ...showdown, royal: 'king', remaining: 1, hp: 1 });
  hammer.step(720, true);
  assert.equal(hammer.seen('parry').length, 0);
  assert.equal(hammer.seen('death')[0].move,'throw');
});

const ranged = [0, 2, 3, 4, ...projectiles];

test('20 件远程各有弹道，向左射击出手、命中和击飞同向，飞行时换装不换招', () => {
  const paths = new Set();
  for (const gear of ranged) {
    const w = range(gear, {hp:2, owned:[0,gear,13]}, 930);
    w.hero.x = 548;
    w.hero.dir = -1;
    w.a.hp = 1;
    const previous = { ...w.hero };
    w.step(1,true);
    const shot = w.s.shots[0];
    assert.equal(w.s.kick.dir, -1);
    assert.equal(w.s.kick.gear, gear);
    paths.add(shot.style);
    assert.equal(w.select(gear === 0 ? 13 : 0), true);
    assert.equal(w.s.kick, null);
    w.step(100);
    assert.deepEqual(w.hero, previous, '后坐不影响跑跳');
    assert.equal(w.s.kick, null);
    assert.equal(w.seen('rangedHit').length, 1, gear);
    const [hit] = w.seen('rangedHit');
    assert.equal(hit.dir, -1);
    assert.equal(hit.gear, gear);
    assert.equal(hit.style, shot.style);
    assert.ok(Number.isFinite(hit.angle + hit.x + hit.y));
    assert.equal(w.seen('defeat')[0].knock, -1);
    assert.ok(shot.trail.length > 0 && shot.trail.length <= 10);
  }
  assert.equal(paths.size, 20);
});

test('空放和打在护甲上都不触发命中声、接力、回血或爆裂', () => {
  for (const gear of ranged) {
    const w = range(gear, {hp:1}, 1000);
    w.a.armored = true;
    w.step(1, true);
    w.step(125);
    assert.ok(w.seen('shell').length > 0, gear);
    assert.equal(w.a.hp, 50);
    assert.equal(w.s.hp, 1);
    for (const type of ['rangedHit','blast','burst','sleep']) assert.equal(w.seen(type).length, 0, gear);
    const miss = setup(gear, {defeated:[0,1]});
    miss.step(1, true);
    miss.step(250);
    assert.equal(miss.s.shots.length, 0);
    assert.equal(miss.seen('rangedHit').length, 0);
  }
});

test('魔杖每第三发加力，停手后重起。星豆枪每三发留一拍，双枪交叉、龙焰散开', () => {
  const w = range(0);
  w.step(89, true);
  assert.deepEqual(w.seen('cast').map(e => e.charged), [false,false,true]);
  assert.deepEqual(w.seen('rangedHit').map(e => e.charged), [false,false,true]);
  assert.equal(w.a.hp, 46);
  w.step(75);
  w.step(1,true);
  assert.equal(w.seen('cast').at(-1).volley, 1);
  const gun = range(13);
  gun.step(62, true);
  const [a,b,c,d] = gun.seen('cast');
  assert.equal(b.frame-a.frame, c.frame-b.frame);
  assert.ok(d.frame-c.frame > b.frame-a.frame);
  const twin = range(14);
  twin.step(1,true);
  twin.step(4);
  const [top,bottom] = twin.s.shots;
  assert.ok(top.y < bottom.y);
  twin.step(9);
  assert.ok(top.y > bottom.y);
  const fire = range(18);
  fire.step(1,true);
  fire.step(12);
  const [up,mid,down] = fire.s.shots;
  assert.ok(up.y + 35 < mid.y && mid.y + 35 < down.y);
});

test('火山弹飞得比火球高，炸弹弹起两次，冰球和暴雪向前滚大，时光环逐渐加速', () => {
  function path(gear) {
    const w = range(gear);
    w.a.x = w.a.home = w.a.x0 = 520;
    w.step(1, true);
    const b = w.s.shots[0], trace = [];
    for (let i = 0; i < 120 && !w.seen('rangedHit').length; i++) {
      trace.push({ height: -b.lift, radius:b.r, x:b.x });
      w.step();
    }
    assert.ok(w.seen('rangedHit').length, gear);
    return trace;
  }
  const maxHeight = id => Math.max(...path(id).map(p => p.height));
  assert.ok(maxHeight(17) > maxHeight(3) + 60);
  const bounce = path(25).map(p => p.height);
  assert.equal(bounce.filter((h,i) => h > bounce[i-1] && h >= bounce[i+1]).length, 2);
  for (const id of [4,21]) {
    const trace = path(id);
    assert.ok(trace.at(-1).radius > trace[0].radius + 10);
  }
  const clock = path(38);
  assert.ok(clock[36].x - clock[30].x > clock[6].x - clock[0].x);
});

test('接力弹飞到后才炸第二次，雷电变身不抢目标，爆风不重复播放着弹声', () => {
  for (const gear of [26,27]) for (const form of ['', 'thunder']) {
    const w = range(gear,{form});
    w.step(1,true);
    for (let i=0; i<70 && w.a.hp===50; i++) w.step();
    assert.equal(w.a.hp,47);
    assert.equal(w.b.hp,50);
    assert.equal(w.s.shots.filter(shot => shot.link).length,1);
    w.step(60);
    const hits = w.seen('rangedHit');
    assert.equal(hits.length,2);
    assert.equal(hits[1].link,true);
    assert.ok(hits[1].frame-hits[0].frame > 10);
    assert.equal(w.b.hp,47);
    assert.equal(w.seen('blast').length,2);
    const near = range(gear,{},186);
    near.step(1,true);
    near.step(75);
    assert.equal(near.b.hp,47);
    assert.equal(near.seen('rangedHit').length,1);
  }
});
