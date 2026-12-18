// node --test sprout/tests/plates.test.cjs
'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const env = {window:{}};
runInNewContext(readFileSync(require.resolve('../plates.js'), 'utf8'), env);
const {make,render} = env.window.SproutPlates;
const ui = {
  btn:(id,html,cls,label,extra='')=>'<button data-do="'+id+'" '+extra+'>'+html+'</button>',
  art:name=>name,
};

test('一共几颗桃子？相同数字的两种故事按实际盘数、总数和选项顺序判断', () => {
  for (let a=2;a<=5;a++) for (let b=2;b<=6;b++) {
    if (a===b) { assert.throws(()=>make(a,b,true)); continue; }
    for (const multiply of [true,false]) for (const flip of [true,false]) {
      const q=make(a,b,multiply,flip);
      assert.deepEqual([...q.counts],multiply ? Array(a).fill(b) : [a,b]);
      assert.equal(q.total,multiply ? a*b : a+b);
      assert.equal(q.options[q.answer],a+(multiply ? ' × ' : ' + ')+b);
      assert.equal(q.answer,Number(flip===multiply));
      const html=render(q,ui);
      assert.equal((html.match(/href="#plate-peach"/g)||[]).length,q.total);
      assert.equal((html.match(/href="#plate-bowl"/g)||[]).length,q.counts.length);
      assert.equal((html.match(/data-do="platePick:/g)||[]).length,2);
      assert.doesNotMatch(html,/plateNext|class="plate-result"/);
    }
  }
});

test('提示不公布答案，答错可以重试，选对后才公布算式和总数', () => {
  for (const multiply of [true,false]) {
    const q=make(3,4,multiply,true);
    assert.match(render(q,{...ui,assisted:true}),new RegExp(q.hint));
    const missed=render(q,{...ui,missed:true});
    assert.ok(missed.includes('platePick:'+(1-q.answer)+'" disabled'));
    assert.ok(!missed.includes('platePick:'+q.answer+'" disabled'));
    const done=render(q,{...ui,done:true});
    assert.ok(done.includes(multiply ? '3 × 4 = 12 个' : '3 + 4 = 7 个'));
    assert.match(done,/plateNext/);
    assert.doesNotMatch(done,/platePick|plateHint/);
  }
  for (const pair of [[0,4],[4,8],[1,3],[4,2.3],['3',4]]) assert.throws(()=>make(...pair,true));
});
