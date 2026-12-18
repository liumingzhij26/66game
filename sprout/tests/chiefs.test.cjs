// node --test sprout/tests/chiefs.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const env = { window: {} };
for (const file of ['chiefs', 'battle']) {
  vm.runInNewContext(readFileSync(require.resolve('../' + file + '.js'), 'utf8'), env);
}
const { createBattle, SproutChiefs } = env.window;
const dt = 1 / 120;
const lineup = [
  ['ape'], ['grove'], ['lynx'],
  [null, 'yak'], [null, 'shell'], [null, 'boar'],
  ['ape', 'lynx', 'yak'], ['grove', 'shell', 'boar'], ['sphinx', 'jelly', 'comet'],
];

function arena(island, wave, options = {}) {
  const floor = { x: -600, end: 1700, y: 505 };
  const hero = { x: 0, y: floor.y, dir: 1, on: floor };
  const events = [];
  const game = createBattle({
    island, stage: 3, wave, boss: true, hero, platforms: [floor],
    road: { start: 0, gate: 660, tile: floor, landing: floor },
    ...options,
    emit(type, e) { events.push({ type, ...e }); },
  });
  const state = game.state();
  const m = state.monsters[0];
  const step = (attack = false, auto = false) => game.update(dt, attack, auto);
  function until(done, frames = 600) {
    for (let i = 0; i < frames && !done(); i++) step();
    assert.ok(done(), m.chief + ' 未到达预期状态，当前为 ' + m.phase);
  }
  return { m, state, hero, step, until, events };
}

test('九岛试炼按次序登场，初探、寻宝和星狮王国仍用原来的首领', () => {
  for (const [i, row] of lineup.entries()) {
    for (const [wave, id] of row.entries()) {
      const island = i + 1;
      assert.equal(arena(island, wave).m.chief ?? null, id);
      for (const stage of [1, 2]) assert.equal(arena(island, wave, { stage }).m.chief, undefined);
    }
  }
  for (const [wave, royal] of ['cub', 'king'].entries()) {
    const { m } = arena(9, wave, { royal, advanced: true });
    assert.equal(m.royal, royal);
    assert.equal(m.chief, undefined);
  }
});

test('新首领自动实战覆盖全部招式，半血换招，第二拍与提示一致，终结动画保留身份', () => {
  for (const [i, row] of lineup.entries()) {
    for (const [wave, id] of row.entries()) {
      if (!id) continue;
      const { m, step, events } = arena(i + 1, wave);
      assert.equal(m.cue, 'guard', id + ' 开场要等首领出招');
      for (let frame = 0; frame < 3600 && m.hp; frame++) step(false, true);
      const jumps = events.filter(e => e.type === 'cue' && e.cue === 'jump');
      assert.ok(events.indexOf(jumps[0]) < events.findIndex(e => e.type === 'hit'));
      assert.deepEqual(new Set(jumps.map(e => e.skill)), new Set(SproutChiefs.sets[id]), id);
      for (const [index, e] of jumps.entries()) {
        assert.equal(SproutChiefs.identify(id, e.move), e.skill);
        if (e.combo === 1) {
          assert.equal(jumps[index + 1].combo, 2);
          assert.equal(jumps[index + 1].skill, e.nextSkill);
        }
        const low = e.monsterHp * 2 <= m.maxHp;
        if (id === 'yak') assert.equal(e.skill, low ? 'pillar' : 'hammer');
        if (id === 'boar') assert.equal(e.skill, low ? 'rush' : 'twin');
      }
      const defeats = events.filter(e => e.type === 'defeat');
      assert.equal(defeats.length, 1, id);
      assert.equal(defeats[0].actor.chief, id);
      assert.equal(events.filter(e => e.type === 'hit').length, Math.ceil((i + 1) / 3) + 2);
    }
  }
});

test('看提示轻点起跳，站在场地两端或延迟近 400 毫秒仍可无伤通过全部新首领', () => {
  for (const [i, row] of lineup.entries()) {
    for (const [wave, id] of row.entries()) {
      if (!id) continue;
      for (const [x, delay] of [[-116, 0], [0, 24], [660, 47]]) {
        const { m, hero, step, state } = arena(i + 1, wave);
        hero.x = x;
        let last, vy = 0, wait = -1;
        for (let frame = 0; frame < 3600 && state.hp && m.hp; frame++) {
          if (m.cue === 'jump' && last !== 'jump') wait = delay;
          if (wait >= 0 && wait-- === 0) vy = -624;
          vy += 1248 * dt;
          hero.y = Math.min(m.tile.y, hero.y + vy * dt);
          hero.on = hero.y === m.tile.y ? m.tile : null;
          last = m.cue;
          step(true);
        }
        assert.deepEqual([m.hp, state.hp], [0, 3], id + '，起跳延迟 ' + delay + ' 帧');
      }
    }
  }
});

test('投石、椰子、飞刀、晶刺和落星锁定后不追人，飞刀扇射，落星垂直降下', () => {
  for (const [island, wave, remaining, skill, targets] of [
    [1, 0, 3, 'stone', [210]],
    [2, 0, 2, 'coconut', [210]],
    [3, 0, 2, 'knife', [210, 103, 317]],
    [9, 1, 4, 'shards', [210, 80, 340]],
    [9, 2, 5, 'meteor', [210, 80, 340]],
  ]) {
    const { m, state, hero, until } = arena(island, wave, { remaining });
    hero.x = 210;
    until(() => m.cue === 'jump');
    assert.equal(m.skill, skill);
    assert.deepEqual([...m.landingXs], targets);
    hero.x = 500;
    until(() => state.shots.length);
    assert.deepEqual(Array.from(state.shots, b => b.landingX), targets);
    if (skill === 'meteor') assert.ok(state.shots.every(b => !b.vx && b.vy > 0));
    until(() => m.phase === 'rest');
    assert.equal(state.hp, 3);
  }
});

test('爆炸椰子和震地招式只在地面预告范围内扣心，双锤同时覆盖的中央也只扣一次', () => {
  for (const [island, wave, remaining, skill, radius] of [
    [2, 0, 3, 'root', 82], [2, 0, 2, 'coconut', 82],
    [4, 1, 2, 'pillar', 122], [6, 1, 4, 'twin', 112],
  ]) {
    for (const dx of [-radius - 1, 1 - radius, 0, radius - 1, radius + 1]) {
      const { m, state, hero, until } = arena(island, wave, { remaining });
      hero.x = 210;
      until(() => m.cue === 'jump');
      assert.equal(m.skill, skill);
      hero.x += dx;
      until(() => m.phase === 'rest');
      assert.equal(state.hp, Math.abs(dx) < radius ? 2 : 3, skill + ' 偏移 ' + dx);
    }
  }
});

test('落笼只扣一心，能攻击、跳跃或等待脱困，护盾挡住时不会被困', () => {
  for (const method of ['attack', 'jump', 'wait', 'shield']) {
    const { m, state, hero, until, step } = arena(5, 1, { remaining: 3, form: method === 'shield' ? 'knight' : '' });
    until(() => state.invincible > 0);
    assert.equal(m.skill, 'cage');
    if (method === 'shield') {
      assert.deepEqual([state.hp, state.cage], [3, 0]);
      continue;
    }
    assert.ok(state.cage > 0);
    if (method === 'jump') hero.on = null;
    if (method === 'wait') until(() => !state.cage, 120);
    else step(method === 'attack');
    assert.deepEqual([state.hp, state.cage], [2, 0]);
  }
});

test('终章第二场的最后一心用晶刺接脉冲，陪练能从落败记录重演两拍', () => {
  // 利剑挡住晶刺，但无法替代锤子打碎脉冲。
  const { events, state, step } = arena(9, 1, { remaining: 1, hp: 1, gear: 5, owned: [0, 5] });
  for (let frame = 0; frame < 900 && state.hp; frame++) step(true);
  assert.ok(events.some(e => e.type === 'parry' && e.countered === 'reflect'));
  const { previous, move, combo } = events.find(e => e.type === 'death');
  assert.deepEqual([previous, move, combo], ['throw', 'quake', 2]);
  const replay = arena(9, 1, { rehearsal: { previous, move, combo } });
  replay.until(() => replay.events.some(e => e.type === 'demonstrated'), 900);
  const cues = replay.events.filter(e => e.cue === 'jump');
  assert.deepEqual(cues.map(e => e.skill), ['shards', 'pulse']);
  assert.equal(replay.state.hp, 3);
  assert.equal(replay.events.some(e => e.type === 'defeat'), false);
});
