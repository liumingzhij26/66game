// Run with node --test sprout/tests/field.test.cjs. Physics uses a simulated frame clock.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const js = ['tween.js', 'feel.js', 'motion.js', 'field.js']
  .map((file) => readFileSync(join(__dirname, '..', file), 'utf8'))
  .join('\n');

function setup(opts, width = 1280, height = 720) {
  const noop = () => {};
  const gradient = () => ({ addColorStop: noop });
  const context = new Proxy(
    { createLinearGradient: gradient, createRadialGradient: gradient },
    {
      get(t, k) {
        return t[k] || noop;
      },
    },
  );
  const canvas = { getContext: () => context, clientWidth: width, clientHeight: height };
  const assets = new Proxy({}, { get: () => ({ width: 120, height: 140 }) });
  const frames = new Map();
  let n = 0,
    now = 0;
  const host = {
    window: { addEventListener: noop, removeEventListener: noop },
    devicePixelRatio: 1,
    requestAnimationFrame: (f) => {
      frames.set(++n, f);
      return n;
    },
    cancelAnimationFrame: (id) => frames.delete(id),
    document: { createElement: () => ({ ...canvas }) },
  };
  vm.runInNewContext(js, host);
  const result = { order: [], stars: [], tips: [], sounds: [], progress: 0, lost: [], over: [] };
  const engine = host.window.createField(canvas, {
    assets,
    start: 0,
    stage: 1,
    island: 1,
    fx: 0,
    reduced: false,
    fallen: (reason) => result.lost.push(reason),
    gameOver: (reason) => result.over.push(reason),
    sound: (s) => result.sounds.push(s),
    tip: (s) => result.tips.push(s),
    scroll: (s) => {
      assert.ok(s >= 0 && s <= 1);
      result.progress = s;
    },
    gate: (i) => result.order.push(i),
    pickup: (id) => result.stars.push(id),
    ...opts,
  });
  function run(count, ms = 100) {
    for (let k = 0; k < count; k++) {
      assert.ok(frames.size <= 1, 'Only one frame should be scheduled');
      const next = frames.values().next().value;
      if (!next) return k;
      frames.clear();
      next((now += ms));
    }
    return count;
  }
  return { ...engine, result, run, frames };
}

test('all 27 routes and 135 gates are reachable, and all 675 star ids can be collected', () => {
  for (let island = 1; island <= 9; island++) {
    for (let stage = 1; stage <= 3; stage++) {
      const world = setup({ island, stage, fx: (island + stage) % 6 });
      const powers = ['wing', 'rainbow', 'magnet', 'wing'];
      for (let i = 0; i < 5; i++) {
        if (i) world.advance(powers[i - 1]);
        world.key('auto', true);
        const dt = world.run(100);
        const note = 'island ' + island + ', stage ' + stage + ', gate ' + i;
        assert.ok(dt >= 35 && dt <= 75, note + ' duration in 100ms ticks was ' + dt);
        assert.deepEqual(
          world.result.order,
          Array.from({ length: i + 1 }, (_, j) => j),
          note,
        );
        assert.deepEqual(
          world.result.stars,
          Array.from({ length: 5 * (i + 1) }, (_, j) => j),
          note,
        );
        assert.equal(world.frames.size, 0, 'Waiting for the next answer must stop physics');
        world.pause(false);
        assert.equal(world.run(10), 0, 'Pause toggle cannot skip a gate');
      }
      world.destroy();
      world.destroy();
    }
  }
});

test('27 关按住方向和跳跃能跨过深沟，仍须在每个宝箱停下', () => {
  for (let island = 1; island <= 9; island++) for (let stage = 1; stage <= 3; stage++) {
    const world = setup({ island, stage, reduced: true, controls: { large: true } }, 874, 358);
    for (let i = 0; i < 5; i++) {
      if (i) world.advance('', false, null, i === 3 ? 'wing' : '');
      world.key('right', true);
      world.key('jump', true);
      world.run(95);
      const note = island + '-' + stage + ' 第 ' + (i + 1) + ' 个宝箱';
      assert.deepEqual(world.result.lost, [], note);
      assert.equal(world.result.order[i], i, note);
    }
    world.destroy();
  }
});

test('manual falls stop the run, double jump works and pause freezes all movement', () => {
  const w = setup();
  w.key('right', true);
  w.run(25, 16);
  w.key('jump', true);
  w.run(8, 16);
  w.key('jump', false);
  w.key('jump', true);
  w.run(10, 16);
  w.key('jump', false);
  assert.ok(w.result.sounds.includes('jump'));
  assert.ok(w.result.sounds.includes('spring'));
  w.pause(true);
  const fraction = w.result.progress;
  assert.equal(w.run(150), 0);
  assert.equal(fraction, w.result.progress);
  w.pause(false);
  w.key('right', true);
  w.run(100);
  assert.deepEqual(w.result.order, []);
  assert.deepEqual(w.result.lost, ['fall']);
  assert.deepEqual(w.result.over, ['fall']);
  w.destroy();
  assert.equal(w.frames.size, 0);
});

test('resume by chest, tap walking, reduced motion, destroy cleanup', () => {
  const w = setup({
    start: 3,
    collected: [15, 16, 17],
    reduced: true,
    power: 'wing',
    custom: { width: 300, height: 180 },
  });
  for (let i = 0; i < 5 && !w.result.order.length; i++) {
    w.walkTo(0.9);
    w.run(35);
  }
  assert.deepEqual(w.result.order, [3]);
  assert.ok(w.result.stars.every((id) => id >= 18));
  w.advance('magnet');
  w.key('auto', true);
  w.run(3);
  w.destroy();
  w.pause(false);
  assert.equal(w.run(50), 0);
});

test('restoring a pending chest stays paused until the existing question is answered', () => {
  for (let start = 0; start < 5; start++) {
    const w = setup({ start, atGate: true, island: 8, stage: 3 });
    assert.ok(w.result.progress > start / 5);
    w.key('auto', true);
    w.walkTo(0.9);
    w.pause(false);
    assert.equal(w.run(100), 0);
    assert.deepEqual(w.result.order, []);
    assert.deepEqual(w.result.stars, []);
    w.advance('rainbow');
    w.key('auto', true);
    w.run(100);
    if (start === 4) {
      assert.deepEqual(w.result.order, []);
    } else {
      assert.deepEqual(w.result.order, [start + 1]);
      assert.deepEqual(
        w.result.stars,
        Array.from({ length: 5 }, (_, j) => 5 * (start + 1) + j),
      );
    }
    w.destroy();
  }
});

const snapshot = (world) => JSON.parse(JSON.stringify(world.position()));

test('发现提示只在角色站稳时启用，教学、起跳、暂停和开宝箱期间关闭', () => {
  const updates = [];
  const safeSpot = (safe) => updates.push(safe);
  const w = setup({ safeSpot });
  w.run(10);
  assert.deepEqual(updates, [true]);
  w.key('jump', true);
  w.key('jump', false);
  w.run(3);
  assert.deepEqual(updates, [true, false]);
  w.run(17);
  assert.deepEqual(updates, [true, false, true]);
  w.pause(true);
  assert.equal(updates.at(-1), false);
  w.pause(false);
  w.key('auto', true);
  w.run(100);
  assert.equal(updates.at(-1), false);
  assert.deepEqual(w.result.order, [0]);
  w.destroy();
  updates.length = 0;
  const intro = setup({ tutorial: true, safeSpot });
  intro.run(4);
  assert.deepEqual(updates, [false]);
  intro.destroy();
});

test('新手在首个宝箱前能从每一朵救援云单键过沟，存档仍在实地，开箱后恢复掉崖', () => {
  for (const reduced of [false, true]) {
    const steps = [];
    const w = setup({ tutorial: true, reduced, coach: key => steps.push(key) }, 390, 844);
    w.run(2);
    assert.equal(steps.at(-1), 'right');
    for (let i = 0; i < 3; i++) {
      w.key('right', true);
      w.run(28);
      w.key('right', false);
      assert.equal(steps.at(-1), 'rescue');
      assert.equal(snapshot(w).tile, i);
      assert.deepEqual(w.result.lost, []);
      w.key('jump', true);
      w.key('jump', false);
      w.run(15);
      assert.equal(snapshot(w).tile, i + 1);
    }
    w.key('right', true);
    w.run(20);
    assert.deepEqual(w.result.order, [0]);
    w.advance('magnet');
    w.key('right', true);
    w.run(30);
    assert.deepEqual(w.result.lost, ['fall']);
    w.destroy();
  }
});

test('第一道沟前松开方向再点跳跃可过沟，自动前进不出现教学', () => {
  const steps = [];
  const w = setup({ tutorial: true, coach: key => steps.push(key) });
  w.key('right', true);
  w.run(8);
  w.key('right', false);
  w.run(4);
  assert.equal(steps.at(-1), 'jump');
  w.key('jump', true);
  w.key('jump', false);
  w.run(15);
  assert.equal(snapshot(w).tile, 1);
  assert.ok(!steps.includes('rescue'));
  w.destroy();
  const auto = setup({ tutorial: true, coach: key => assert.fail(key) });
  auto.key('auto', true);
  auto.run(100);
  assert.deepEqual(auto.result.order, [0]);
  assert.deepEqual(auto.result.stars, [0, 1, 2, 3, 4]);
  auto.destroy();
});

test('airborne, paused and falling players keep their last safe foothold', () => {
  const w = setup();
  w.key('right', true);
  w.run(32, 16);
  const ground = snapshot(w);
  assert.ok(ground.x > 100);
  w.key('jump', true);
  w.run(25, 16);
  assert.ok(w.result.sounds.includes('jump'));
  assert.deepEqual(snapshot(w), ground);
  w.pause(true);
  assert.deepEqual(snapshot(w), ground);
  const restored = setup({ position: ground }, 375, 812);
  assert.deepEqual(snapshot(restored), ground);
  restored.run(20);
  assert.equal(restored.result.tips.length, 0);
  assert.deepEqual(snapshot(restored), ground);
  w.destroy();
  restored.destroy();

  const lost = setup();
  lost.key('right', true);
  lost.run(112, 10);
  const edge = snapshot(lost);
  assert.equal(edge.tile, 0);
  assert.ok(edge.x > ground.x && edge.x < 314);
  lost.run(40, 10);
  lost.run(100, 10);
  assert.deepEqual(lost.result.lost, ['fall']);
  assert.deepEqual(lost.result.over, ['fall']);
  assert.deepEqual(snapshot(lost), edge);
  const recovered = setup({ position: edge, collected: lost.result.stars }, 812, 375);
  recovered.run(10);
  assert.deepEqual(snapshot(recovered), edge);
  recovered.key('auto', true);
  recovered.run(100);
  assert.deepEqual(recovered.result.order, [0]);
  assert.deepEqual(recovered.result.tips, []);
  assert.deepEqual([...lost.result.stars, ...recovered.result.stars], [0, 1, 2, 3, 4]);
  recovered.destroy();
  lost.destroy();
});

test('all stages can resume each section on an intermediate platform after a viewport change', () => {
  for (let island = 1; island <= 9; island++) {
    for (let stage = 1; stage <= 3; stage++) {
      for (let start = 0; start < 5; start++) {
        const power = ['', 'magnet', 'wing', 'rainbow', 'magnet'][start];
        const opts = { island, stage, start, power };
        const before = setup(opts, 390, 844);
        const first = snapshot(before);
        before.key('auto', true);
        before.run(24);
        const position = snapshot(before);
        const collected = [...before.result.stars];
        assert.ok(position.x > first.x && position.tile > first.tile);
        before.destroy();
        const after = setup({ ...opts, position, collected }, 1600, 720);
        assert.deepEqual(snapshot(after), position);
        after.run(10);
        assert.deepEqual(snapshot(after), position);
        after.key('auto', true);
        after.run(100);
        assert.deepEqual(after.result.order, [start]);
        assert.deepEqual(after.result.tips, []);
        assert.deepEqual(
          [...collected, ...after.result.stars],
          Array.from({ length: 5 }, (_, i) => 5 * start + i),
        );
        if (start < 4) {
          after.advance('rainbow');
          const fresh = snapshot(after);
          assert.equal(fresh.index, start + 1);
          assert.ok(fresh.x > position.x);
          const next = setup({ ...opts, start: start + 1, position });
          assert.deepEqual(snapshot(next), fresh, 'The previous section snapshot must be ignored');
          next.destroy();
        }
        after.destroy();
      }
    }
  }
});

test('untrusted coordinates cannot cross an unopened chest, spawn in a gap or skip an active puzzle', () => {
  const w = setup();
  w.key('auto', true);
  w.run(22);
  const saved = snapshot(w);
  w.run(100);
  w.advance('wing');
  const past = snapshot(w);
  w.destroy();
  const malformed = [
    null,
    'invalid',
    { ...saved, stage: 2 },
    { ...saved, island: 2 },
    { ...saved, index: 1 },
    { ...saved, tile: -1 },
    { ...saved, tile: 123456 },
    { ...saved, tile: 0.5 },
    { ...saved, x: '55' },
    { ...saved, x: 0 },
    { ...saved, x: Infinity },
    { ...saved, x: NaN },
    { ...saved, x: 360 },
    { ...saved, x: -1e10 },
    { ...saved, x: 1e10 },
    { ...past, index: 0 },
  ];
  for (const position of malformed) {
    const fresh = setup({ position });
    assert.equal(fresh.result.progress, 0);
    fresh.run(5);
    assert.deepEqual(fresh.result.order, []);
    fresh.destroy();
  }
  const locked = setup({ position: saved, atGate: true });
  assert.ok(locked.position().x > saved.x);
  locked.key('auto', true);
  assert.equal(locked.run(100), 0);
  assert.deepEqual(locked.result.order, []);
  locked.advance('magnet');
  assert.deepEqual(snapshot(locked), past);
  locked.destroy();
});

test('travelling over the gate in the air uses the pending chest and its next checkpoint', () => {
  const w = setup({ power: 'wing' });
  w.key('right', true);
  for (let i = 0; i < 50 && !w.result.order.length; i++) {
    w.key('jump', true);
    w.run(1, 100);
    w.key('jump', false);
    w.run(1, 100);
  }
  assert.deepEqual(w.result.order, [0]);
  const saved = snapshot(w);
  const restored = setup({ position: saved, atGate: true, power: 'wing' });
  assert.deepEqual(snapshot(restored), saved);
  restored.advance('rainbow');
  w.advance('rainbow');
  assert.deepEqual(snapshot(restored), snapshot(w));
  assert.equal(restored.position().index, 1);
  w.destroy();
  restored.destroy();
});

test('both route choices work on all 27 levels and keep the original five star IDs', () => {
  for(let island=1; island<=9; island++) for(let stage=1; stage<=3; stage++) {
    for (const route of ['magnet','wing']) {
      const w = setup({island,stage,start:3,route,power:route});
      w.key('auto',true);
      w.run(100);
      const note = island + '-' + stage + ' ' + route;
      assert.deepEqual(w.result.order,[3],note);
      assert.deepEqual(w.result.stars,[15,16,17,18,19],note);
      assert.deepEqual(w.result.lost,[],note);
      w.destroy();
    }
  }
});
