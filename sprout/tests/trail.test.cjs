'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
global.window = global;
for (const file of ['lessons','study','odyssey','trail']) require('../' + file + '.js');
const T = StarTrail;
const q = Lessons.make(4,6,'calc');
const before = '2025-02-01', after = '2025-02-02';
const fresh = () => ({trail:T.blank(),recalls:{}});

test('追踪口诀可以找到 45 道固定题，复习位不会挤掉这些题', () => {
  for (let a=1; a<=9; ++a) for (let b=a; b<=9; ++b) {
    const id=T.key({a:b,b:a});
    const {n,idx}=T.route(id);
    assert.equal(Lessons.plan(Math.ceil(n/3),(n-1)%3+1,['1x2'])[idx].key,id);
  }
  for (const k of ['6x4','9x19','0x1','1x0','10x9']) assert.equal(T.route(k),null);
});

test('旧数据没有额外推算，纯求助与真的答错分开，连续几天改对会更新日期', () => {
  const d=fresh(), facts={'4x6':{miss:3}};
  assert.deepEqual(T.clean(undefined,facts),T.blank());
  T.publish(d,q,false,{assisted:true});
  T.publish(d,q,false,{assisted:true,missed:true});
  assert.equal(d.trail.helpOnly['4x6'],1);
  for (const day of [before,after]) {
    T.note(d.trail,q,'attempt',day);
    T.note(d.trail,q,'solo',day);
    assert.equal(d.trail.log['4x6'].correct,day);
  }
  assert.deepEqual(T.clean(d.trail,facts),d.trail);
});

test('看过算式或路过当天不插旗，不产生额外一次提交', () => {
  for (const event of ['skip','view','help','attempt',null]) {
    const d=fresh();
    T.assist(d.trail,{size:4,count:6},4,true,before);
    SproutReview.record(d.recalls,q,false,before,{missed:true});
    if(event) T.note(d.trail,q,event);
    assert.equal(d.recalls['4x6'].day,before);
    assert.equal(T.publish(d,q,true,{}), !event);
    assert.equal(!!d.trail.bridges['4x6'].flag,!event);
    assert.equal(!!d.recalls['4x6'].retained,!event);
  }
});

test('进阶 9 × 19 单独记录，清理不合法的桥和同日旗', () => {
  const t=T.blank(), problem={a:9,b:19};
  T.assist(t,{size:9,count:19},9,true,before);
  t.bridges['9x19'].flag=before;
  t.bridges['9x9']=t.bridges['9x19'];
  t.bridges['9x20']={size:9,count:20,island:9,day:before};
  const cleaned=T.clean(t,{});
  assert.deepEqual(Object.keys(cleaned.bridges),['9x19']);
  assert.equal(cleaned.bridges['9x19'].flag,'');
  T.note(cleaned,problem,'solo',after);
  assert.equal(cleaned.log['9x19'].retained,after);
  assert.equal(cleaned.log['9x9'],undefined);
});
