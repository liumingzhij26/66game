// node --test sprout/tests/petface.test.cjs
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const sizes = { prince:[480,480], rex:[413,420], drake:[420,417], griffin:[420,400], king:[525,485], cub:[525,485] };

function studio() {
  let next = 0, depth = 0;
  const calls = [];
  const brush = recording => new Proxy({globalAlpha:1}, {
    get(obj, key) {
      if (key in obj) return obj[key];
      return (...values) => {
        if (key === 'save') depth++;
        if (key === 'restore') depth--;
        for (const v of values) if (typeof v === 'number') assert.ok(Number.isFinite(v), key);
        if (recording) calls.push([key, ...values.map(v => v?.uid ?? v?.path ?? v)]);
        if (key.endsWith('Gradient')) return {addColorStop() {}};
      };
    },
  });
  const host = {
    window:{},
    Image:class { uid = ++next; complete = true; naturalWidth = 480; },
    document:{createElement() { return {uid:++next, getContext:() => brush(false)}; }},
    Path2D:class {
      constructor(path) { this.path = path || ''; }
      rect() {} moveTo() {} quadraticCurveTo() {} lineTo() {} ellipse() {} closePath() {}
    },
  };
  for (const name of ['spiritart','royals','petface']) {
    vm.runInNewContext(readFileSync(require.resolve('../'+name+'.js'), 'utf8'), host);
  }
  function draw(id, pose) {
    const [width,height] = sizes[id];
    calls.length = 0;
    host.window.SproutPetFace.draw(brush(true), {uid:id,width,height}, id, 240, pose);
    assert.equal(depth, 0, '每一帧需恢复画布');
    assert.ok(calls.some(a => a[0] === 'drawImage'));
    return JSON.stringify(calls);
  }
  return {draw, count:() => next};
}

test('六位伙伴随语音张嘴、停顿闭嘴，摸头、眨眼与击掌各自响应', () => {
  const {draw} = studio();
  for (const id of Object.keys(sizes)) {
    const lips = [0,.25,.5,.75,1].map(mouth => draw(id,{mouth}));
    assert.equal(new Set(lips).size,5,id);
    assert.equal(draw(id,{mouth:0}),lips[0],id);
    assert.notEqual(draw(id,{blink:1}),lips[0],id);
    assert.equal(new Set(['idle','pat','high'].map(mood=>draw(id,{mood}))).size,3,id);
  }
});

test('减少动态时停止跟随响度与时间，反复切换伙伴复用口型和表情图层', () => {
  const {draw,count} = studio();
  for (const id of Object.keys(sizes)) {
    assert.equal(draw(id,{reduced:true}),draw(id,{time:3.3,mouth:1,reduced:true}),id);
  }
  function cycle() {
    for (const id of Object.keys(sizes)) {
      for (let i = 0; i < 9; i++) draw(id,{mood:i%2?'high':'talk',mouth:i/8,time:i*.4});
    }
  }
  cycle();
  const warm = count();
  cycle();
  assert.equal(count(),warm);
});
