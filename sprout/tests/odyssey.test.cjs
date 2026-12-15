'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
global.window = global;
require('../study.js');
require('../lessons.js');
require('../odyssey.js');
const R = SproutReview, q = Lessons.make(3,4,'story');
const start = '2026-12-31', next = '2027-01-01', later = '2027-01-02';

test('同日答对不能替代隔日独立回忆，隔日首次失误可以隔日再试', () => {
  const history = {};
  for (let i=0; i<4; i++) R.record(history, q, true, start);
  assert.deepEqual(R.due(history, start), []);
  assert.deepEqual(R.due(history, next), [q.key]);
  R.record(history, q, false, next);
  R.record(history, q, true, next);
  assert.equal(history[q.key].solo, true);
  assert.equal(history[q.key].trouble, true);
  assert.equal(history[q.key].retained, '');
  R.record(history, q, true, later);
  assert.equal(history[q.key].retained, later);
  assert.deepEqual(R.due(history, '2027-01-03'), []);
  R.record(history, q, false, later);
  assert.deepEqual(R.due(history, '2027-01-03'), [q.key]);
});

test('旧存档不猜测记忆表现，恢复时只保留有记录的有效口诀和本地日期', () => {
  const history = {}, facts = { '3x4': {total:1}, '1x2': {total:3} };
  R.record(history, q, true, start);
  assert.deepEqual(R.clean(null, facts), {});
  const copy = history[q.key];
  assert.deepEqual(R.clean({...history, '4x3':copy, '1x2':{...copy,day:'2026-11-31'}, '6x6':copy}, facts), history);
});

test('隔天挑战按到期数量取题，最多五句，手动加练不创建新口诀', () => {
  const history = {};
  for (let a=1;a<=8;a++) {
    R.record(history, Lessons.make(a,8), true,start);
    R.record(history, Lessons.make(8,a), true,start);
    const queue=R.warmup(history,next);
    assert.equal(queue.length,Math.min(a,5));
    assert.equal(new Set(queue.map(q=>q.key)).size,queue.length);
    assert.ok(queue.every(q=>q.kind!=='calc' && history[q.key]));
  }
  for (const [a,b] of [[5,3],[3,0]]) {
    const tasks=R.warmup(history,next);
    assert.equal(tasks.length,a);
    for (const q of tasks) R.record(history,q,true,next);
    assert.equal(R.due(history,next).length,b);
  }
  const bonus=R.warmup(history,next,true);
  assert.equal(bonus.length,1);
  assert.ok(history[bonus[0].key]);
  assert.deepEqual(R.due(history,later),[]);
});

test('算错、翻错位置和看提示三类记录按日归类，备份往返无损', () => {
  const history={}, facts={ [q.key]:{total:3} };
  R.record(history,q,false,start,{missed:true});
  R.record(history,q,false,start,{assisted:true});
  R.record(history,q,true,start,{turned:true});
  assert.equal(history[q.key].solo,true);
  for (const event of ['missed','assisted','turned'])assert.equal(history[q.key][event],true);
  assert.deepEqual(R.clean(history,facts),history);
  R.record(history,q,true,next,{turned:true});
  assert.equal(history[q.key].retained,next);
  assert.equal(history[q.key].missed,undefined);
  assert.equal(history[q.key].assisted,undefined);
});

test('错题用不同问法穿插在第 1 和 4 题，优先给三道熟悉的题', () => {
  const history = {}, facts = { '4x6':{first:1}, '2x8':{first:1}, '5x6':{first:1} };
  R.record(history, q, false, start);
  const set = R.practice(['3x4'], facts, history, next);
  assert.deepEqual(set.map(s=>s.key), ['3x4','4x6','2x8','3x4','5x6']);
  assert.notEqual(set[0].kind, q.kind);
  assert.notEqual(set[0].kind, set[3].kind);
  assert.deepEqual(R.practice([], facts, history, next), []);
  const two = R.practice(['3x4','1x1'], {}, history, next);
  assert.equal(two[2].key, '1x1');
  assert.equal(new Set(two.map(s=>s.key)).size, 4);
});

test('全部口诀隔日复习时，保留 45 句、星桥、六六星和后期题型', () => {
  const history = {}, covered = new Set();
  for (let a=1;a<=9;a++) for (let b=a;b<=9;b++)
    R.record(history, Lessons.make(a,b,'story'), true, start);
  R.record(history, q, false, start);
  assert.equal(R.due(history,next)[0], q.key);
  for (let island=1; island<=9; island++) {
    for (let stage=1; stage<=3; stage++) {
      const qs=R.campaign(island, stage, history, next, []);
      assert.equal(qs.length, 5);
      assert.equal(new Set(qs.map(s=>s.key)).size, 5);
      qs.forEach(s=>{
        assert.ok(s.options.includes(s.answer));
        assert.equal(s.difficulty, Math.floor((island-1)/3));
        covered.add(s.key);
      });
      if (stage===1) assert.equal(qs[0].kind,'array');
      if (stage===2) assert.deepEqual(qs.slice(2).map(s=>s.kind), ['memory','missing','story']);
      if (stage===3) assert.deepEqual(qs.map(s=>s.kind), ['pattern','calc','missing','calc','memory']);
      if (island===3 && stage===1) assert.deepEqual(qs.slice(3).map(s=>[s.kind,s.key]),[['array','3x4'],['calc','3x5']]);
      if (island===6 && stage===2) assert.equal(qs[0].key, '6x6');
    }
  }
  assert.equal(covered.size,45);
});
