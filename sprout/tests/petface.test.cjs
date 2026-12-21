// node --test sprout/tests/petface.test.cjs
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const sizes = { prince:[480,480], jr:[420,420], rex:[413,420], drake:[420,420], griffin:[420,400], king:[525,485], cub:[525,485] };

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
    Image:class { uid = ++next; complete = true; naturalWidth = 480; naturalHeight = 480; },
    document:{createElement() { return {uid:++next, getContext:() => brush(false)}; }},
    Path2D:class {
      constructor(path) { this.path = path || ''; }
      rect() {} moveTo() {} quadraticCurveTo() {} lineTo() {} ellipse() {} closePath() {}
    },
  };
  for (const name of ['spiritart','royals','petdragons','petwings','petface']) {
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

test('七位伙伴随语音张嘴、停顿闭嘴，摸头、眨眼与击掌各自响应', () => {
  const {draw} = studio();
  for (const id of Object.keys(sizes)) {
    const lips = [0,.25,.5,.75,1].map(mouth => draw(id,{mouth}));
    assert.equal(new Set(lips).size,5,id);
    assert.equal(draw(id,{mouth:0}),lips[0],id);
    assert.notEqual(draw(id,{blink:1}),lips[0],id);
    assert.equal(new Set(['idle','pat','high'].map(mood=>draw(id,{mood}))).size,3,id);
  }
});

test('酷霸之子踩稳支撑脚，能蹭手、挺胸、起跳和随重音抬肩', () => {
  const {draw} = studio();
  const pose = options => JSON.parse(draw('jr', options));
  const foot = calls => calls.slice(0, calls.findIndex(([op]) => op === 'drawImage')+1);
  const idle = pose({time:0});
  const sway = pose({time:.7});
  assert.deepEqual(foot(idle),foot(sway));
  assert.notDeepEqual(idle,sway);
  const cheer = age => pose({mood:'cheer',action:'high',age});
  assert.notDeepEqual(foot(cheer(.36)),foot(idle));
  assert.deepEqual(foot(cheer(.85)),foot(idle));
  assert.notDeepEqual(pose({mood:'pat',action:'pat'}),pose({mood:'pat',action:'pat2'}));
  assert.notDeepEqual(pose({mouth:.7}),pose({mouth:.7,accent:.8}));
  for (const mood of ['pat','high','cheer','talk']) {
    const still = pose({mood,reduced:true});
    assert.deepEqual(still,pose({mood,reduced:true,time:7.8,age:.2,mouth:.9,accent:.7}));
    assert.notDeepEqual(still,pose({mood:'idle',reduced:true}));
  }
});

test('龙、天凤、狮鹫和两只狮子的关节在静音时也会动，区分两次摸头、跟跑与重音', () => {
  const {draw} = studio();
  for (const id of ['prince','rex','drake','griffin','king','cub']) {
    // 排除脸部绘制、变换整个角色和眨眼，只看绘制首个图层之后的关节。
    const joints = pose => {
      const calls = JSON.parse(draw(id,{time:.71,age:.44,blink:0,...pose}));
      const first = calls.findIndex(([op])=>op==='drawImage');
      return calls.slice(first+1).filter(([op])=>op==='rotate' || op==='translate' || op==='scale');
    };
    const idle = joints({});
    assert.notDeepEqual(idle,joints({time:1.25}),id+' 待机');
    assert.notDeepEqual(idle,joints({running:true}),id+' 跟跑');
    assert.notDeepEqual(joints({mouth:.5}),joints({mouth:.5,accent:.8}),id+' 重音');
    assert.notDeepEqual(joints({mood:'pat',action:'pat'}),joints({mood:'pat',action:'pat2'}),id+' 摸头');
    assert.notDeepEqual(joints({mood:'high',action:'ready'}),joints({mood:'cheer',action:'high'}),id+' 击掌');
    for (const mood of ['greet','pat','cheer','high','talk']) {
      const pose = {mood,reduced:true};
      assert.equal(draw(id,pose),draw(id,{...pose,time:10,age:1.1,mouth:1,accent:1,running:true}),id+' 减少动态');
    }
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
