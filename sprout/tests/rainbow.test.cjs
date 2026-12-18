// node --test sprout/tests/rainbow.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const game = vm.createContext({});
game.window = game;
for (const file of ['lessons','machines','rainbow','pethelp']) {
  vm.runInContext(readFileSync(require.resolve('../' + file + '.js'),'utf8'),game);
}
const R = game.SproutRainbow;
const blank = () => ({ rainbow:true, gateChain:0, stars:12, best:0, facts:{}, petLessons:[] });
function start(n) {
  return {
    n, idx:0, qs:game.Lessons.plan(Math.ceil(n/3),(n-1)%3+1), paid:[0,0,0,0,0],
    first:0, streak:0, assists:[], wrong:[], earned:0,
  };
}
function check(slot,q) {
  assert.equal(slot.options[slot.correct], q.answer);
  assert.notEqual(slot.options[0],slot.options[1]);
  const max = q.kind === 'missing' ? 9 : q.kind === 'advanced' ? 171 : 81;
  assert.ok(slot.options.every(n => Number.isInteger(n) && n > 0 && n <= max));
}
test('原地补星区分总数和组数，多一组与每组多一颗分别修正', () => {
  const shape = (a,b,choice,kind='calc') => ({...R.repair({a,b,kind},choice)});
  assert.deepEqual(shape(1,7,4),{rows:1,cols:7,fromRows:1,fromCols:4});
  assert.deepEqual(shape(4,5,24),{rows:4,cols:5,fromRows:4,fromCols:6});
  assert.deepEqual(shape(4,5,25),{rows:4,cols:5,fromRows:5,fromCols:5});
  assert.deepEqual(shape(8,9,8,'missing'),{rows:8,cols:9,fromRows:8,fromCols:8});
  assert.equal(R.repair({a:7,b:14,kind:'advanced'},91),null);
  assert.equal(R.repair({a:4,b:5,kind:'calc'},20),null);
  assert.equal(R.repair({a:4,b:5,kind:'calc'},23),null);
});
test('27 关保留原口诀、机关、星桥、第三段选路和结尾，门在每次进入新关时避免三次同边', () => {
  const data = blank();
  let count = 0, last = '';
  for (let n=1; n<=27; n++) {
    const run = start(n);
    const keys = run.qs.map(q=>q.key);
    R.prepare(run,data);
    assert.deepEqual(run.qs.map(q=>q.key),keys);
    run.rain.slots.forEach((slot,i)=>{
      if (!slot) return;
      assert.ok(![2,4].includes(i));
      assert.equal(game.Machines.match({...run,idx:i}),0);
      assert.ok(n !== 1 && !(n === 7 && i === 3) && !(n === 17 && i === 0));
      const q = run.qs[i];
      check(slot,q);
      assert.doesNotMatch(last + slot.correct,/000|111/);
      last = (last + slot.correct).slice(-2);
      count++;
    });
    assert.equal(data.gateSides,last);
  }
  assert.equal(count,50);
});
test('90 种星阵只在看完第 3 段之后提供一道必选的过桥题，重载后不洗牌', () => {
  const data = blank();
  for (let chapter=10; chapter<=19; chapter++) for (let factor=1; factor<=9; factor++) {
    const run = {...start(27),qs:[],chapter,factor};
    R.prepare(run,data);
    assert.equal(run.rain.slots.filter(Boolean).length,1);
    const gate = run.rain.slots[3];
    check(gate,R.question(run,3));
    assert.equal(gate.seconds,7);
    const backup = JSON.parse(JSON.stringify(run.rain));
    R.restore(run,backup,data);
    assert.equal(JSON.stringify(run.rain),JSON.stringify(backup));
    run.idx=3;
    const e=R.settle(run,data,gate.correct);
    assert.equal(e.win,true);
    assert.equal(run.first,0);
    assert.equal(run.rain.strike,true);
  }
  assert.equal(data.best,0);
});
test('连对跨关累积，重过同一扇门不会再发星，求助和无效输入不算独立作答', () => {
  const data=blank();
  for (let i=1;i<=5;i++) {
    const run=start(i+1);
    R.prepare(run,data);
    run.idx=1;
    const lane=run.rain.slots[1].correct;
    const e=R.settle(run,data,lane);
    assert.equal(e.combo,i);
    assert.equal(data.gateChain,i%5);
    assert.equal(data.stars,12+i*5);
    run.first=run.streak=0;
    const replay=R.settle(run,data,lane);
    assert.equal(replay.prize,0);
    assert.equal(data.gateChain,i%5);
    assert.equal(run.earned,5);
  }
  const run=start(2);
  R.prepare(run,data);
  run.idx=1;
  const before = JSON.stringify({run,data});
  for (const lane of [-1,undefined,null,'1',2,0.5]) {
    assert.equal(R.settle(run,data,lane),null);
    assert.equal(JSON.stringify({run,data}),before);
  }
  run.idx=3;
  const q=R.question(run,3);
  assert.ok(game.SproutPetHelp.unlock(data,q));
  run.rain.guides.push(3);
  R.restore(run,JSON.parse(JSON.stringify(run.rain)),data);
  assert.ok(game.SproutPetHelp.unlock(data,q));
  assert.equal(R.settle(run,data,run.rain.slots[3].correct).result,'help');
  assert.equal(run.first,0);
  assert.equal(run.earned,0);
  assert.equal(data.stars,34);
});
test('旧断点不改当前宝箱和已领取的题位，导入拒绝篡改的门牌', () => {
  const data=blank(),run=start(2);
  run.idx=1;run.atGate=true;
  const old=run.qs[1];
  R.prepare(run,data);
  assert.equal(run.rain.slots[1],null);
  assert.equal(run.atGate,true);
  assert.equal(run.qs[1],old);
  run.idx=3;
  R.prepare(run,data);
  assert.equal(run.atGate,false);
  const raw=JSON.parse(JSON.stringify(run.rain));
  const s=raw.slots[3];
  s.options[1-s.correct]=s.options[s.correct];
  assert.throws(()=>R.restore(run,raw,data));
  const legacy=start(2);
  R.prepare(legacy,{...data,rainbow:false});
  assert.equal(legacy.rain.slots.filter(Boolean).length,0);
});

test('旧档曾经路过的门重来仍能主动答题，领过星星再重跑时不会重复结算', () => {
  const run=start(2), data=blank();
  R.prepare(run,data);
  run.idx=1;
  const correct=run.rain.slots[1].correct;
  const raw=JSON.parse(JSON.stringify(run.rain));
  raw.results[1]='pass';
  R.restore(run,raw,data);
  const answer=R.settle(run,data,correct);
  assert.equal(answer.prize,5);
  assert.equal(run.first,1);
  assert.equal(run.rain.results[1],'hit');
  run.first=0;
  assert.equal(R.settle(run,data,correct).prize,0);
  assert.equal(data.gateChain,1);
});
