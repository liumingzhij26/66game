// node --test sprout/tests/assist.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const source = ['tween', 'feel', 'battle', 'field']
  .map((name) => readFileSync(require.resolve('../' + name + '.js'), 'utf8'))
  .join('\n');

// 只替换画笔与时钟，按实际物理帧驱动一小段正式关卡。
function setup(opts = {}) {
  const noop = () => {};
  const gradient = () => ({ addColorStop: noop });
  const ctx = new Proxy(
    { createLinearGradient: gradient, createRadialGradient: gradient },
    { get: (t, k) => t[k] || noop },
  );
  const canvas = { getContext: () => ctx, clientWidth: opts.width || 874, clientHeight: opts.height || 358 };
  let frame,
    now = 0,
    hero,
    fight;
  const window = {
    addEventListener: noop,
    removeEventListener: noop,
    SproutMotion: { draw: noop },
    Charms: { createPainter: () => new Proxy({}, { get: () => noop }) },
  };
  vm.runInNewContext(source, {
    window,
    devicePixelRatio: 1,
    document: { createElement: () => canvas },
    requestAnimationFrame(f) {
      frame = f;
      return 1;
    },
    cancelAnimationFrame() {
      frame = null;
    },
  });
  const create = window.createBattle;
  window.createBattle = (options) => {
    hero = options.hero;
    fight = create(options);
    return fight;
  };
  const sounds = [],
    jumps = [],
    gates = [];
  const controls = { large: true, autoAttack: false, ...opts.controls };
  const field = window.createField(canvas, {
    assets: new Proxy({}, { get: () => ({ width: 64, height: 64 }) }),
    island: 1,
    stage: 1,
    reduced: true,
    combat: { hp: 3 },
    scroll: noop,
    pickup: noop,
    gate: (i) => gates.push(i),
    sound: (s) => sounds.push(s),
    onJump: (held) => jumps.push(held),
    ...opts,
    controls,
  });
  frame(0);
  const run = (milliseconds) => {
    const end = now + milliseconds;
    while (frame && now < end) {
      const f = frame;
      frame = null;
      now = Math.min(end, now + 25);
      f(now);
    }
  };
  const tap = () => {
    field.key('jump', true);
    field.key('jump', false);
  };
  return { field, controls, hero, fight, sounds, jumps, gates, run, tap };
}

test('普通角色在两种按键模式都能空中连跳且不会飞出画面，停按后落回平台', () => {
  for (const large of [true, false]) {
    const { field, hero, run, tap, jumps } = setup({ controls: { large } });
    for (let i = 0; i < 12; i++) {
      tap();
      for (let n = 0; n < 32; n++) {
        run(10);
        assert.ok(!hero.on && hero.y >= 242);
      }
    }
    assert.equal(jumps.length, 12);
    run(1400);
    assert.ok(hero.on);
    assert.equal(hero.jumps, 0);
    field.destroy();
  }
});

test('按住跳跃只在缺口补跳，松开后仍会落下，实地可正常停稳', () => {
  const { field, hero, run, jumps, sounds } = setup({ combat: { hp:3, defeated:[0,1,2] } });
  field.key('jump', true);
  run(2500);
  assert.equal(jumps.length, 1);
  assert.ok(hero.on);
  field.key('right', true);
  run(1080);
  field.key('right', false);
  run(4200);
  assert.ok(hero.x > 320 && hero.x < 426 && !hero.on);
  assert.ok(jumps.length >= 4);
  assert.ok(!sounds.includes('fall'));
  field.key('jump', false);
  run(1800);
  assert.ok(sounds.includes('fall'));
  field.destroy();
});

test('大按键延长离地容错，超过窗口仍可用二段跳自救', () => {
  for (const [large, delay, expected] of [
    [true, 160, 'jump'],
    [false, 160, 'spring'],
    [true, 200, 'spring'],
  ]) {
    const { field, hero, run, sounds, tap } = setup({ controls: { large } });
    field.key('right', true);
    for (let i = 0; hero.on && i < 150; i++) run(10);
    assert.equal(hero.on, null);
    run(delay);
    tap();
    run(16);
    assert.equal(sounds.at(-1), expected);
    assert.equal(hero.jumps, expected === 'jump' ? 1 : 2);
    field.destroy();
  }
});

test('早按 140ms 后落地完整起跳一次，保留二段跳和长按滑翔', () => {
  const { field, run, hero, sounds, jumps, tap } = setup();
  tap();
  run(860);
  assert.ok(hero.dy > 0 && !hero.on);
  field.key('jump', true);
  run(80);
  assert.deepEqual(jumps, [false]);
  assert.ok(hero.dy > 0 && !hero.flying);
  run(110);
  assert.deepEqual(sounds, ['jump', 'jump']);
  assert.equal(hero.jumps, 1);
  run(540);
  assert.equal(hero.flying, true);
  field.key('jump', false);
  tap();
  run(30);
  assert.equal(hero.jumps, 2);
  assert.equal(sounds.at(-1), 'spring');
  field.destroy();
});

test('滑到跳键就松手，落地时仍识别这次跳攻，下一跳不沿用连招', () => {
  const { field, run, jumps, tap } = setup({ training: true });
  tap();
  run(900);
  field.key('attack', true);
  tap();
  field.key('attack', false);
  run(1300);
  tap();
  run(20);
  assert.deepEqual(jumps, [false, true, false]);
  field.destroy();
});

test('脚下无平台立即二段跳，暂停会清空预输入', () => {
  const w = setup({ position: { island: 1, stage: 1, index: 0, tile: 0, x: 80 } });
  w.field.key('right', true);
  w.tap();
  w.run(870);
  assert.ok(w.hero.x > 320 && w.hero.x < 426);
  w.tap();
  w.run(20);
  assert.equal(w.hero.jumps, 2);
  w.field.destroy();
  const p = setup();
  p.tap();
  p.run(910);
  p.tap();
  p.run(15);
  p.field.pause(true);
  p.field.pause(false);
  p.run(300);
  assert.ok(p.hero.on);
  assert.deepEqual(p.jumps, [false]);
  p.field.destroy();
});

test('辅助攻击开关即时生效，仅在看得见且靠近小怪时出手，仍需自己移动', () => {
  const { field, run, controls, hero, fight, sounds } = setup({ controls: { autoAttack: true } });
  const casts = () => sounds.filter((s) => s.startsWith('cast')).length;
  run(1000);
  assert.equal(hero.x, 0);
  assert.equal(casts(), 0);
  controls.autoAttack = false;
  field.key('right', true);
  run(800);
  field.key('right', false);
  run(250);
  assert.equal(casts(), 0);
  // 沟对面挥不到。靠近后才能触发近战辅助，缩壳时仍等它露头。
  controls.autoAttack = true;
  run(70);
  assert.equal(casts(), 0);
  const x = hero.x = fight.state().monsters[0].x - 85;
  hero.y = fight.state().monsters[0].tile.y;
  hero.on = fight.state().monsters[0].tile;
  const target = fight.state().monsters[0];
  target.armored = true;
  run(30);
  assert.equal(casts(), 0);
  target.armored = false;
  run(1000);
  assert.equal(hero.x, x);
  assert.deepEqual([...fight.save().defeated], [0]);
  assert.equal(casts(), 1);
  run(2000);
  assert.equal(casts(), 1);
  field.destroy();
});

test('背后视野外的近处小怪不触发自动攻击，手动攻击仍可触发', () => {
  const { field, run, sounds } = setup({
    controls: { autoAttack: true },
    position: { island: 1, stage: 1, index: 0, tile: 1, x: 768 },
    defeated: [1],
    width: 320,
    height: 568,
  });
  run(300);
  assert.ok(!sounds.some((s) => s.startsWith('cast')));
  field.key('attack', true);
  run(30);
  assert.ok(sounds.some((s) => s.startsWith('cast')));
  field.destroy();
});

test('自动攻击不带自动前进的免伤，不代替首领跳跃和反击', () => {
  const w = setup({ controls: { autoAttack: true }, boss: true });
  w.run(9000);
  assert.equal(w.fight.state().monsters[0].hp, 3);
  assert.deepEqual(w.jumps, []);
  assert.ok(w.fight.state().hp < 3);
  assert.ok(!w.sounds.some((s) => s.startsWith('cast')));
  w.field.destroy();
});

test('练习时云朵兜底不误报起跳，受击不扣心，连发中起跳可打怪并到达宝箱', () => {
  const { field, hero, run, fight, jumps, gates, tap, sounds } = setup({ training: true });
  field.key('right', true);
  run(2100);
  field.key('right', false);
  assert.ok(hero.on?.rescue);
  assert.deepEqual(jumps, []);
  tap();
  run(12000);
  assert.ok(sounds.includes('hurt'));
  assert.equal(fight.state().hp, 3);
  assert.deepEqual(jumps, [false]);
  field.key('attack', true);
  tap();
  run(1500);
  assert.deepEqual(jumps, [false, true]);
  assert.ok(fight.save().defeated.includes(0));
  field.key('attack', false);
  for (let i = 0; i < 3 && !gates.length; i++) {
    field.key('right', true);
    run(2400);
    field.key('right', false);
    if (hero.on?.rescue) {
      tap();
      run(1500);
    }
  }
  assert.deepEqual(gates, [0]);
  field.destroy();
});
