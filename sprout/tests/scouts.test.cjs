// node --test sprout/tests/scouts.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const host = { window: {} };
for (const file of ['forge', 'kingdom', 'scouts', 'battle']) {
  vm.runInNewContext(readFileSync(require.resolve('../' + file + '.js'), 'utf8'), host);
}
const { SproutForge: F, SproutKingdom: K, SproutScouts: S, createBattle } = host.window;
const dt = 1 / 120;
const main = Array.from({ length: 27 }, (_, i) => ({ n: i + 1 }));
const routes = [...main, ...K.routes];
const abilities = F.routes.map(r => r.ids[0]);

// 地面同高，让攻击、自动前进和存档恢复不依赖跳跃落点。
function roadFight(n, index, options = {}) {
  const stage = (n - 1) % 3 + 1;
  const platforms = [
    { x: -500, end: 314, y: 505 },
    { x: 432, end: 838, y: 505 },
    { x: 976, end: 1286, y: 505 },
  ];
  if (stage === 3) platforms.push({ x: 1400, end: 1760, y: 505 });
  // 第三个宝箱后选择云路，最短的一块平台只有 264。
  if (index === 3) for (let i = 1; i < platforms.length; i++) platforms[i].x = platforms[i - 1].end + 184;
  const gate = platforms.at(-1).end + 440;
  const landing = { x: gate - 320, end: gate + 350, y: 505 };
  platforms.push(landing);
  const tile = options.boss ? { x: -600, end: 1700, y: 505 } : platforms[0];
  const hero = { x: 0, y: 505, dir: 1, on: tile };
  const events = [];
  const game = createBattle({
    island: Math.ceil(n / 3), stage, index, tier: n - 1, hero, platforms,
    road: { start: 0, tile, landing, gate }, ...options,
    emit: (type, data) => events.push({ type, ...data }),
  });
  const s = game.state();
  const scouts = s.monsters.filter(m => m.scout);
  return { ...game, s, scouts, hero, gate, events };
}

test('图鉴标出十二种能力最早出现的位置，读档只认可已经到达的路段', () => {
  const first = new Map();
  for (const { n, b } of routes) {
    const seen = [];
    for (let index = 0; index < 5; index++) {
      const plan = [...S.plan(n, index, !!b)];
      for (const gear of plan) {
        assert.ok(abilities.includes(gear));
        if (!b && !first.has(gear)) first.set(gear, [n, index + 1]);
      }
      seen.push(...plan);
      assert.deepEqual([...S.through(n, index, !!b)], seen);
    }
  }
  assert.equal(first.size, 12);
  assert.equal(S.list.length, 12);
  assert.equal(new Set(S.list.map(row => row.gear)).size, 12);
  for (const { gear, name, level, part } of S.list) {
    assert.deepEqual(first.get(gear), [level, part], name + ' 首次出现的位置应和提示一致');
  }
});

test('原来的中途平台各保留一只小怪，指定路段追加一到两只，不占用起点和终点', () => {
  for (const { n, b } of routes) for (let index = 0; index < 5; index++) {
    const note = (b ? '进阶 ×' + b : '主线 ' + n) + ' 第 ' + (index + 1) + ' 段';
    const extra = (b || n >= 19) && (index === 2 || index === 4);
    const count = n === 1 && index < 2 ? 0 : extra ? 2 : 1;
    const plan = [...S.plan(n, index, !!b)];
    assert.equal(plan.length, count, note);
    assert.equal(new Set(plan).size, count, note);
    const { s, scouts, gate } = roadFight(n, index, { advanced: !!b });
    const base = n % 3 === 0 ? 3 : 2;
    assert.equal(s.monsters.length, base + count, note);
    assert.equal(new Set(s.monsters.map(m => m.id)).size, base + count, note);
    assert.deepEqual(Array.from(scouts, m => m.gear), plan, note);
    for (const m of scouts) {
      assert.ok(m.id >= base && m.tile.x > 0 && m.tile.x < gate - 320, note);
      assert.ok(m.x >= m.tile.x + m.r && m.x <= m.tile.end - m.r, note);
      const other = s.monsters.find(o => o.id < base && o.tile === m.tile);
      assert.ok(other && m.left <= m.right && other.left <= other.right, note);
      assert.ok(Math.max(m.left - other.right, other.left - m.right) >= m.r + other.r, note);
    }
  }
});

test('训练、教学和首领战均不追加能力小怪', () => {
  for (const options of [{ training: true }, { tutorial: true }, { boss: true }, { boss: true, rehearsal: {} }]) {
    const w = roadFight(27, 2, options);
    assert.equal(w.scouts.length, 0);
    assert.equal(w.s.monsters.length, options.boss ? 1 : 3);
  }
});

// 按旧断点里已击败的编号去掉同台小怪，只留下要检查的这一只。
function singleScout({ level, part }, options) {
  const defeated = level % 3 === 0 ? [0, 1, 2] : [0, 1];
  const w = roadFight(level, part - 1, { defeated, ...options });
  assert.equal(w.s.monsters.length, 1);
  return w;
}

test('十二种能力小怪先预警再出招，站着会受伤，近战退开、远程起跳能躲过', () => {
  for (const entry of S.list) for (const dodge of [false, true]) {
    const { name, move } = entry;
    const ranged = move === 'shot';
    const w = singleScout(entry);
    const { hero, s } = w;
    const m = w.scouts[0];
    hero.on = m.tile;
    hero.x = m.x - (ranged ? 170 : 77);
    assert.ok(hero.x > m.tile.x, name);
    w.update(dt);
    assert.equal(m.phase, 'warn', name);
    assert.equal(w.events[0].type, 'warn', name);
    assert.equal(!!w.events[0].ranged, ranged, name);
    assert.ok(m.duration > .5, name);
    if (ranged) assert.equal(m.bolt.gravity, entry.gravity, name);
    let retreat = 0, jumped = false, attacked = false;
    for (let i = 0; i < 360; i++) {
      if (dodge && !ranged && (retreat || (m.phase === 'warn' && m.progress > .6))) {
        retreat = Math.min(398, retreat + 3100 * dt);
        hero.x = Math.max(m.tile.x + 18, hero.x - retreat * dt);
      }
      if (dodge && ranged && !jumped && s.shots.some(b => b.enemy)) {
        jumped = true;
        hero.dy = -624;
        hero.on = null;
      }
      if (!hero.on) {
        hero.dy += 1248 * dt;
        hero.y = Math.min(m.tile.y, hero.y + hero.dy * dt);
        if (hero.y === m.tile.y) hero.on = m.tile;
      }
      w.update(dt);
      if (m.phase === 'attack') attacked = true;
      if (!attacked || (move === 'dig' && m.phase === 'attack' && m.progress < .55)) {
        assert.equal(s.hp, 3, name + ' 预告和钻地时不能扣血');
      }
      if (m.phase === 'rest' && !s.shots.some(b => b.enemy)) break;
    }
    assert.ok(attacked, name);
    assert.equal(s.hp, dodge ? 3 : 2, name);
    assert.equal(w.events.filter(e => e.type === 'hurt').length, dodge ? 0 : 1, name);
    if (!dodge && entry.gear === 19) assert.ok(s.chill > 0, '冰星命中后有减速');
  }
});

test('十二种小怪都能手动打败，获得对应基础武器，旧存档的击败编号和地面拾取不变', () => {
  for (const entry of S.list) {
    const { gear, name, level, part } = entry;
    const index = part - 1;
    const picked = [2, -1, -1, -1, -1];
    const w = singleScout(entry, { picked });
    const defeated = w.save().defeated;
    const m = w.scouts[0];
    w.hero.x = m.x - 120;
    for (let i = 0; i < 360 && m.hp; i++) w.update(dt, true, false);
    assert.equal(m.hp, 0, name);
    assert.equal(w.events.filter(e => e.type === 'defeat').length, 1, name);
    assert.deepEqual(w.events.filter(e => e.type === 'loot').map(e => e.gear), [gear], name);
    assert.equal(w.s.gear, 0, '获得能力不打断手里的武器');
    assert.ok(w.s.available.includes(gear) && w.select(gear), name);
    const snapshot = w.save();
    assert.deepEqual([...snapshot.loot], [gear]);
    assert.deepEqual([...snapshot.picked], picked);
    assert.deepEqual([...snapshot.defeated], [...defeated, m.id]);
    const restored = roadFight(level, index, snapshot);
    assert.equal(restored.s.monsters.length, 0);
    assert.equal(restored.s.gear, gear);
    assert.equal(roadFight(level, 4, { ...snapshot, boss: true }).s.gear, gear);
    assert.equal(roadFight(level, index, { gear }).s.gear, 0, '临时武器不能带到新的一局');
  }
});

test('星光魔法清场也结算两只能力怪，复活、已购买武器不重复发放', () => {
  const plan = [...S.plan(27, 4, false)];
  const w = roadFight(27, 4);
  assert.ok(w.nova());
  assert.equal(w.nova(), false);
  const snapshot = w.save();
  assert.deepEqual([...snapshot.loot].sort(), plan.slice().sort());
  const retry = roadFight(27, 4, { ...snapshot, defeated: [] });
  assert.ok(retry.nova());
  assert.deepEqual([...retry.save().loot], [...snapshot.loot]);
  const owned = roadFight(27, 4, { owned: [0, plan[0]], gear: plan[0] });
  assert.ok(owned.nova());
  assert.deepEqual([...owned.save().loot], [plan[1]]);
  assert.equal(owned.s.gear, plan[0]);
});

test('主线和进阶共 185 段，增加小怪后自动前进仍能无伤清场', () => {
  for (const { n, b } of routes) {
    let combat = {};
    const trials = F.trials(n, b);
    for (let index = 0; index < 5; index++) {
      const w = roadFight(n, index, { ...combat, advanced: !!b, trialGear: trials[index], defeated: [] });
      while (w.hero.x < w.gate - 45) {
        w.hero.x += 398 * dt;
        w.update(dt, false, true);
      }
      assert.equal(w.s.hp, 3);
      assert.equal(w.s.monsters.length, 0, [n, b, index].join('-'));
      for (const m of w.scouts) assert.ok(w.s.available.includes(m.gear));
      combat = w.save();
    }
  }
});
