// node --test sprout/tests/hero-motion.test.cjs
// 抓住实际角色画笔的骨架数据，不修改游戏或靠屏幕像素判定动作。
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { readFileSync } = require('node:fs');
const host = { window: {} };
vm.runInNewContext(readFileSync(require.resolve('../motion.js'),'utf8'), host);
const renderer = host.window.SproutMotion;
const art = Object.fromEntries([...renderer.assets,'idle','jump','fly','run']
  .map(key => [key, {key, width:350, height:420}]));
const kick = Object.freeze({ gear:14, age:.07, hold:.26, duration:.37, angle:0, force:.64 });
const hammer = Object.freeze({ gear:12, kind:'hammer', age:.08, beats:[.15], duration:.41 });

function draw(state = {}, options = {}) {
  const p = Object.freeze({ x:0, y:505, on:true, dx:335, dy:0, dir:1, stride:0, ...state });
  let view;
  const ctx = { save(){}, restore(){}, translate(){}, scale(){}, rotate(){} };
  host.window.SproutTransform = { draw: (c, opt) => { view = opt; } };
  renderer.draw(ctx, art, p, { time:0, kid:true, ...options });
  return view;
}

test('奔跑时脚底跟地面锁定；跑射、挥锤、倒退攻击不会重置步幅', () => {
  for (const options of [{}, {kick}, {melee:hammer}]) {
    const x = [0, 10, 24, 36, 42].map(dx => {
      const { near } = draw({stride: dx * .021}, options).limbs;
      assert.ok(Math.abs(near.y + 16) < 1e-6);
      return near.x + dx;
    });
    assert.ok(x.every(n => Math.abs(n - 21) < 1e-6));
    assert.ok(draw({stride:70*.021},options).limbs.near.y < -30);
  }
  const back = draw({dir:-1}, {kick, strideDir:1}).limbs;
  assert.equal(back.heading,-1);
  assert.equal(back.pivot,1);
  assert.ok(back.strike.open > 0);
});

test('空中出手随上升收膝、下落伸脚；轻落与重落分开且可被续跳打断', () => {
  for (const options of [{ kick }, { melee:hammer }]) {
    const airborne = dy => draw({on:false, dy, jumps:1, bounce:.8}, options).limbs;
    const top = airborne(0), descent = airborne(600);
    assert.ok(top.far.y + 18 < descent.far.y);
    assert.equal(top.bend,0);
    const light = draw({bounce:.78,landSpeed:160},options).limbs;
    const heavy = draw({bounce:.78,landSpeed:740},options).limbs;
    assert.ok(heavy.bend > light.bend + 7);
    assert.equal(heavy.near.y, light.near.y);
    for (const pose of [top, descent, heavy]) {
      assert.ok(pose.strike.open > 0);
      assert.ok([pose.hipX, pose.hipY, pose.lean, pose.strike.handX, pose.strike.handY].every(Number.isFinite));
    }
  }
});

test('转身先用支撑脚刹住，按攻击立即转向；自定义和减弱动态效果不拆图', () => {
  const reverse = { dir:-1, dx:246, turn:.1 };
  assert.equal(draw(reverse).limbs.pivot,-1);
  assert.equal(draw({...reverse, turn:.04}).limbs.pivot,1);
  assert.equal(draw(reverse,{kick}).limbs.pivot,1);
  for (const options of [{ reduced:true },{ kid:false },{ custom:art.idle },{ hurt:.9 },{ cheering:true }]) {
    assert.equal(draw(reverse,{ ...options, kick }).limbs,null);
  }
});

test('首领倒下后六六蹬地、挥拳、收臂和落地，暂停不推进动作', () => {
  const frame = (cheerAge, options) => draw({dx:0}, {cheering:true, cheerAge, cheerDuration:.55, ...options});
  assert.equal(frame(0).pose, 'actland');
  assert.equal(frame(.26).pose, 'jump');
  assert.ok(frame(.09).pump > frame(.26).pump);
  assert.ok(frame(.26).pump < frame(.5).pump);
  assert.equal(frame(.26).pump, frame(.26, {time:73}).pump);
  assert.equal(frame(.55).pose, 'actland');
  for (const options of [{reduced:true}, {kid:false}, {custom:art.idle}])
    assert.equal(frame(.26, options).pump, 0);
});
