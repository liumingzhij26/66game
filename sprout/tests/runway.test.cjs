// 彩虹门的画面、触屏命中区、物理和战斗使用同一台模拟帧时钟。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const js = ['tween', 'feel', 'battle', 'gateart', 'field'].map(f =>
  fs.readFileSync(require.resolve('../' + f + '.js'), 'utf8')).join('\n');

const slot = (extra = {}) => ({
  seconds: 4, slow: false, style: 'rainbow', options: [24, 28], correct: 0, ...extra,
});
function scene(slots, extra = {}, width = 874, height = 358) {
  const noop = () => {};
  const gradient = () => ({ addColorStop: noop });
  const opaque = obj => new Proxy(obj, { get: (t, k) => t[k] || noop });
  const ctx = opaque({ createLinearGradient: gradient, createRadialGradient: gradient });
  const canvas = { getContext: () => ctx, clientWidth: width, clientHeight: height };
  const state = { gates: [], forks: [], changes: [], stars: [], hurt: 0, lost: 0, time: 0 };
  const callbacks = new Map();
  let id = 0;
  const host = {
    window: { addEventListener: noop, removeEventListener: noop,
      SproutMotion: { draw: noop }, Charms: { createPainter: () => opaque({}) } },
    devicePixelRatio: 1, document: { createElement: () => canvas },
    requestAnimationFrame: f => { callbacks.set(++id, f); return id; },
    cancelAnimationFrame: n => callbacks.delete(n),
  };
  vm.runInNewContext(js, host);
  const w = host.window;
  const battle = w.createBattle;
  w.createBattle = options => {
    state.hero = options.hero;
    state.road = options.road;
    state.battle = battle(options);
    return state.battle;
  };
  w.SproutGateArt.draw = (_, make) => { state.scene = make; };
  w.SproutGateArt.front = noop;
  const game = w.createField(canvas, {
    island: 1, stage: 1, fx: 0, combat: { hp: 3 }, assets: opaque({}),
    rainbows: slots, scroll: noop, sound: noop,
    pickup: n => state.stars.push(n),
    gate: (i, lane) => {
      state.gates.push({ index: i, lane, y: state.hero.y, time: state.time });
      if (slots[i] && i < 4) {
        if (slots[i].correct === lane) game.rainbowBoost(true);
        game.advance('', false, { hp: 3 });
      }
    },
    onFork: index => { state.forks.push(index); state.enter = state.time; },
    forkTargets: rects => { state.rects = rects; },
    laneChange: i => state.changes.push(i),
    combatChange: type => { if (type === 'hurt') state.hurt++; },
    fallen: () => state.lost++,
    ...extra,
  });
  function tick(ms = 100) {
    assert.ok(callbacks.size <= 1);
    state.time += ms;
    const next = callbacks.values().next().value;
    callbacks.clear();
    next?.(state.time);
  }
  function until(ok, limit = 200) {
    for (let i = 0; i < limit && !ok(state); i++) tick();
    assert.ok(ok(state), '超出预期时间 ' + JSON.stringify({ forks: state.forks, gates: state.gates, lost: state.lost }));
  }
  return { ...game, state, tick, until };
}

test('27 关彩虹路线保留 25 颗星和 5 个题位，自动跑不代答，选上下门均能汇合', () => {
  for (let n = 1; n <= 27; n++) {
    const stage = (n - 1) % 3 + 1;
    const island = Math.ceil(n / 3);
    const first = stage === 2 ? 0 : 1;
    const slots = [null, null, null, slot({ special: 'cannon', correct: n % 2 }), null];
    slots[first] = slot({ seconds: 6, slow: Boolean(n % 2) });
    const g = scene(slots, { island, stage });
    const s = g.state;
    g.key('auto', true);
    for (let i = 0; i < 5; i++) {
      const route = i === 3 ? (n % 2 ? 'wing' : 'magnet') : '';
      if (i && !slots[i-1]) g.advance(route, false, { hp: 3 }, route);
      g.key('auto', true);
      if (slots[i]) {
        g.until(t => t.forks.includes(i));
        assert.equal(g.pickLane(i === 3 ? n % 2 : 1), true);
      }
      g.until(t => t.gates.length > i);
      const got = s.gates[i];
      assert.equal(got.index, i);
      assert.equal(got.lane, !slots[i] ? undefined : i === 3 ? n % 2 : 1);
      if (slots[i]) assert.equal(got.y, got.lane === 0 ? 315 : 495);
    }
    assert.equal(s.lost, 0);
    assert.equal(s.hurt, 0);
    assert.deepEqual(s.stars.sort((a,b)=>a-b), Array.from({length:25}, (_,i) => i), '第 ' + n + ' 关');
    g.destroy();
  }
});

test('窄屏和横屏的点击区域始终对准门框，等待和确认期间不扣血、无敌弹', () => {
  for (const [w,h] of [[320,568],[568,320],[874,358],[1280,720]]) {
    const g = scene([slot({ seconds: 7, slow: true })], {}, w, h);
    g.key('auto', true);
    g.until(t => t.forks.length);
    const s = g.state;
    assert.equal(s.battle.state().shots.length, 0);
    assert.equal(g.targets(), 0);
    const x = s.hero.x;
    g.forkHold(true);
    for (let i = 0; i < 130; ++i) g.tick();
    assert.equal(s.hero.x, x);
    assert.equal(g.pickLane(1), false);
    assert.equal(s.gates.length, 0);
    g.forkHold(false);
    for (let i = 0; i < 80; ++i) {
      g.tick();
      const {x, camera, tw, th, lift, y} = s.scene;
      s.rects.forEach((r,j) => {
        assert.ok(r.x >= r.w/2 && r.x + r.w/2 <= 1 && r.y >= r.h/2 && r.y + r.h/2 <= 1);
        assert.ok(Math.abs(r.x * tw + camera - x) < 0.01);
        assert.ok(Math.abs(r.y * th - lift + (j ? 75 : 255) - y) < 0.01);
      });
    }
    assert.equal(s.gates.length, 0);
    g.guideLane();
    assert.equal(g.pickLane(1), false);
    g.until(t => t.gates.length);
    assert.equal(s.gates[0].lane, 0);
    assert.equal(s.hurt, 0);
    g.destroy();
  }
});

test('长按、连续跳、自动前进与等待都不能代选，暂停时不能选门，主动点门后可改选', () => {
  const g = scene([slot()]);
  g.key('auto', true);
  g.until(t => t.hero.x >= t.road.landing.x);
  g.key('jump', true);
  g.until(t => t.forks.length);
  assert.deepEqual(g.state.changes, []);
  for (let i = 0; i < 350; ++i) {
    g.key('jump', i % 2 === 0);
    g.key('right', i % 4 === 0);
    g.tick();
  }
  assert.equal(g.state.hero.dx, 0);
  assert.ok(g.state.hero.x < g.state.road.gate);
  assert.equal(g.pickLane(-1), false);
  assert.deepEqual(g.state.changes, []);
  assert.deepEqual(g.state.gates, []);
  g.pause(true);
  assert.equal(g.pickLane(0), false);
  g.pause(false);
  assert.equal(g.pickLane(0), true);
  g.tick();
  assert.equal(g.pickLane(1), true);
  assert.deepEqual(g.state.changes, [0,1]);
  g.until(t => t.gates.length);
  assert.equal(g.state.gates[0].lane, 1);
  assert.equal(g.state.gates[0].y, 495);
  assert.equal(g.state.hurt, 0);
  g.destroy();
});

test('读到旧版最后一步的落脚点，仍须在桥前作答', () => {
  let g = scene([slot()]);
  g.key('auto', true);
  g.until(t => t.forks.length);
  const position = { ...g.position(), x:g.state.road.gate - 46 };
  g.destroy();
  g = scene([slot()], {position});
  g.key('auto', true);
  g.until(t => t.forks.length);
  for (let i = 0; i < 250; ++i) g.tick();
  assert.deepEqual(g.state.gates, []);
  assert.ok(g.state.hero.x < position.x);
  assert.equal(g.pickLane(0), true);
  g.until(t => t.gates.length);
  assert.equal(g.state.gates[0].lane, 0);
  g.destroy();
});

test('岔路中途恢复保留地形，已引路时走正确门，领取一次护盾后挡伤', () => {
  const slots = [slot()];
  let g = scene(slots);
  g.key('auto', true);
  g.until(t => t.forks.length);
  g.tick(); g.tick();
  const position = g.position();
  g.destroy();
  slots[0].guide = true;
  g = scene(slots, { position });
  g.until(t => t.gates.length);
  assert.equal(g.state.gates[0].lane, 0);
  const {battle, hero} = g.state;
  assert.equal(battle.save().rainShield, true);
  const m = battle.state().monsters[0];
  hero.y = m.tile.y;
  hero.x = m.x;
  for (let i = 0; i < 1200 && battle.state().shield; i++) battle.update(1/120, false, false);
  assert.equal(battle.state().shield, false);
  assert.equal(battle.save().rainShield, undefined);
  assert.equal(battle.save().hp, 3);
  g.destroy();
});

test('彩虹破盾只在首次有效反击触发一次，不会越过首领最后一击', () => {
  for (const hp of [3, 5]) {
    const hits = [];
    let spent = 0;
    const g = scene([], {boss:true, island: hp === 3 ? 1 : 9, rainStrike:true, remaining:hp,
      bossCue(){}, bossHit: n => hits.push(n), won: () => null, strikeSpent: () => spent++ });
    g.key('auto',true);
    g.until(() => hits.at(-1) === 0, 500);
    assert.equal(spent, 1);
    assert.deepEqual(hits, hp === 3 ? [1,0] : [3,2,1,0]);
    g.destroy();
  }
});
