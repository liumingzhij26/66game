// node --test sprout/tests/gates5.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const w = vm.createContext({});
w.window = w;
for (const file of ['lessons', 'machines', 'rainbow']) {
  vm.runInContext(readFileSync(require.resolve('../' + file + '.js'), 'utf8'), w);
}
const R = w.SproutRainbow;

function route(n, advanced = {}) {
  const run = {
    n, idx:0, qs:w.Lessons.plan(Math.ceil(n/3), (n-1)%3+1),
    first:0, streak:0, earned:0, assists:[], wrong:[], paid:[0,0,0,0,0], ...advanced,
  };
  const data = { rainbow:true, facts:{}, gateChain:0, gateLearned:false, stars:0, best:0 };
  R.prepare(run, data);
  run.idx = run.rain.slots.findIndex(Boolean);
  return {run, data, slot:run.rain.slots[run.idx]};
}

test('九座岛与进阶每一关都给出相邻组数的求积门，不改已有找因数题和旧门牌', () => {
  function check(run) {
    const i = R.places(run).reverse().find(i => R.question(run, i).kind !== 'missing');
    assert.ok(i != null, '没有可补桥的题位 ' + run.n);
    const q = R.question(run, i), slot = run.rain.slots[i];
    assert.equal(Math.abs(slot.options[0] - slot.options[1]), q.a);
    assert.equal(slot.options[slot.correct], q.a * q.b);
    if (!run.chapter && run.n > 18) assert.equal(run.qs[3].kind, 'missing');
  }
  for (let n = 2; n <= 27; n++) check(route(n).run);
  for (let chapter = 10; chapter <= 19; ++chapter) {
    for (let factor = 1; factor <= 9; ++factor) check(route(27, { chapter, factor }).run);
  }
  const { run, data } = route(2);
  const old = JSON.parse(JSON.stringify(run.rain));
  const q = run.qs[3], gate = old.slots[3];
  gate.options[1-gate.correct] = q.answer + (q.b <= 6 ? 3 : -3) * q.a;
  R.restore(run, old, data);
  assert.equal(JSON.stringify(run.rain), JSON.stringify(old));
});

test('首次路过或让灵宠代选保留教学，自己点门结束教学', () => {
  const {run, data, slot} = route(11);
  const pass = R.settle(run, data, -1);
  assert.equal(pass.choice, null);
  assert.equal(pass.result, 'pass');
  assert.equal(data.gateLearned, false);
  const hit = R.settle(run, data, slot.correct);
  assert.equal(hit.choice, slot.options[slot.correct]);
  assert.equal(hit.prize, 5);
  assert.equal(data.gateLearned, true);
  const pet = route(11);
  pet.run.rain.guides.push(pet.run.idx);
  const guide = R.settle(pet.run, pet.data, pet.slot.correct);
  assert.ok(guide.guided);
  assert.equal(guide.result, 'help');
  assert.equal(pet.data.gateLearned, false);
});

test('提示后选错仍是尝试，提示后选对才算借助完成，不能重复领取奖励', () => {
  for (const mode of [{}, {chapter:19, factor:9}]) {
    for (const right of [false,true]) {
      const {run, data, slot} = route(11, mode);
      run.rain.hints.push(run.idx);
      const lane = right ? slot.correct : 1 - slot.correct;
      const event = R.settle(run, data, lane);
      assert.ok(event.hinted);
      assert.equal(event.choice, slot.options[lane]);
      assert.equal(event.result, right ? 'help' : 'miss');
      if (!run.chapter) {
        assert.equal(run.assists.includes(run.idx), right);
        assert.equal(run.wrong.includes(run.idx), !right);
      }
      assert.equal(run.first, 0);
      assert.equal(event.prize, 0);
      assert.equal(R.settle(run, data, slot.correct).fresh, false);
      assert.equal(data.stars, 0);
    }
  }
});
