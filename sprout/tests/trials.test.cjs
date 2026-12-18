'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
global.window = global;
require('../lessons.js');
require('../forge.js');
const F = window.SproutForge;
const today = '2026-12-18';
const day = () => today;
const correct = (t, q = t.question) => t.answer(q, q.options.indexOf(q.answer));

test('12 条路线、24 次进化都支持连中三题，前三题不重复，不花金币，不消耗勋章', () => {
  const data = { owned:[0], levels:{}, gold:0, trialDay:today };
  for (let n = 1; n <= 27; n++) data.levels[n] = 1;
  let total = 0;
  for (const {ids} of F.routes) {
    const [base, ...next] = ids;
    data.owned.push(base);
    assert.equal(F.beginTrial(data,base,day),null);
    for (const id of next) {
      assert.equal(F.canTrain(data,id), true);
      const t = F.beginTrial(data,id,day);
      assert.match(F.trialTitle(id),/试炼$/);
      assert.ok(t.island >= 1 && t.island <= 9);
      const seen = new Set();
      for (let i = 0; i < 3; i++) {
        const q = t.question;
        assert.equal(q.a,t.island);
        assert.equal(new Set(q.options).size,3);
        seen.add(q.key);
        assert.equal(correct(t),true);
        assert.equal(t.streak,i+1);
        assert.equal(t.won,i===2);
        assert.equal(data.owned.includes(id),i===2);
        assert.equal(correct(t,q),null,'重复点击无效');
      }
      assert.equal(seen.size,3);
      assert.equal(t.question,null);
      assert.equal(t.redeem(t.offer),false);
      assert.equal(F.buy(data,id),false);
      assert.equal(F.canTrain(data,id),false);
      total++;
    }
  }
  assert.equal(total,24);
  assert.equal(data.gold,0);
  assert.equal(data.trialUsed,undefined);
});

test('试炼按已解锁的岛出题，答错后重新抽三题，不出现刚刚公布答案的那一题', () => {
  const data = {owned:[0,37],levels:{},gold:52};
  for (let n = 0; n <= 27; n++) {
    if (n) data.levels[n] = 1;
    const t = F.beginTrial(data,38,day);
    assert.equal(t.island,Math.min(6,1+Math.floor(n/3)));
    assert.equal(correct(t),true);
    assert.equal(correct(t),true);
    const q = t.question;
    assert.equal(t.answer(q,q.options.findIndex(v=>v!==q.answer)),false);
    assert.equal(t.streak,0);
    assert.equal(t.won,false);
    assert.equal(correct(t,q),null);
    assert.notEqual(q.key,t.question.key);
  }
  assert.deepEqual(data.owned,[0,37]);
  assert.equal(data.gold,52);
});

test('前置必须永久拥有，临时拾取、越级、错序存档、恶意参数都不能解锁', () => {
  const data = {owned:[0,6],gear:6,picked:[5,6],gold:999,trialDay:today};
  for (const id of [0,2,5,7,8,41,-1,NaN,'7',null]) assert.equal(F.beginTrial(data,id,day),null);
  data.owned = [0,5];
  const t = F.beginTrial(data,6,day);
  for (const answer of [-1,3,1.25,undefined,'2',NaN]) assert.equal(t.answer(t.question,answer),null);
  assert.equal(t.answer({...t.question},0),null);
  assert.equal(t.streak,0);
  assert.equal(F.buy(data,6),true);
  assert.equal(t.redeem(t.offer),false);
  assert.equal(correct(t),null);
  assert.deepEqual(data.owned,[0,5,6]);
  assert.equal(data.gold,979);
});

test('使用勋章前重新核对本地日期和前置，一天只能兑换一次，未兑换仍可三连中', () => {
  const data = {owned:[0,5,9],trialDay:today,trialUsed:'',gold:12};
  let current = today;
  const a = F.beginTrial(data,6,()=>current), b = F.beginTrial(data,10,day);
  const first = a.offer, second = b.offer;
  assert.equal(first.cost,0);
  current = '2026-12-19';
  assert.equal(a.redeem(first),false);
  assert.equal(data.trialUsed,'');
  current = today;
  assert.equal(a.redeem(first),true);
  assert.equal(data.trialUsed,today);
  assert.equal(a.redeem(first),false);
  assert.equal(b.offer,null);
  assert.equal(b.redeem(second),false);
  for (let i = 0; i < 3; i++) assert.ok(correct(b));
  assert.deepEqual(data.owned,[0,5,9,6,10]);
  assert.equal(data.gold,12);
});

test('半价按当前形态计价，余额不足、报价变化或重复确认不扣金币和勋章', () => {
  for (const id of [6,7,8]) {
    const data = {owned:[0,5,6,7].filter(i=>i<id),trialHalf:today,trialUsed:'',gold:0};
    const t = F.beginTrial(data,id,day);
    const original = F.price(data.owned,id), amount = original/2;
    assert.equal(t.offer.original,original);
    assert.equal(t.offer.cost,amount);
    assert.equal(t.offer.enough,false);
    assert.equal(t.redeem(t.offer),false);
    assert.equal(data.trialUsed,'');
    assert.equal(data.gold,0);
    data.gold = amount;
    assert.equal(t.offer.enough,true);
    const quote = t.offer;
    assert.equal(t.redeem({...quote,cost:0}),false);
    assert.equal(t.redeem({...quote,today:'2026-12-17'}),false);
    assert.equal(data.gold,amount);
    assert.equal(t.redeem(quote),true);
    assert.equal(t.redeem(quote),false);
    assert.equal(data.trialUsed,today);
    assert.equal(data.gold,0);
    assert.equal(data.owned.at(-1),id);
  }
});

test('优先练薄弱和少见口诀，求助记录不当错题，重试不重复刚答过的题', () => {
  const data = {owned:[0,5],levels:{},facts:{},trail:{helpOnly:{'1x2':1}}};
  for (const b of [1,2,3,4,5,6,7]) data.facts['1x'+b]={total:b+3,miss:1,streak:2};
  data.facts['1x2'].streak=0;
  data.facts['1x6'].streak=1;
  const t=F.beginTrial(data,6,day);
  const seen=[];
  for (let i=0;i<3;i++) {
    const q=t.question;
    seen.push(q.b);
    if(i<2) correct(t);
    else assert.equal(t.answer(q,q.options.findIndex(v=>v!==q.answer)),false);
  }
  assert.deepEqual(seen.sort(),[6,8,9]);
  for (let i=0;i<3;i++) {
    assert.ok(!seen.includes(t.question.b));
    correct(t);
  }
});
