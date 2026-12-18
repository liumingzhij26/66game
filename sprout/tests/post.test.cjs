// node --test sprout/tests/post.test.cjs
'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../study.js');
global.window=global;
require('../post.js');
const Post=global.SproutPost;
const dates=(n,start='2026-12-29')=>Array.from({length:n},(_,i)=>{
  const day=new Date(start+'T12:00:00');
  day.setDate(day.getDate()+i);
  return StudyTime.day(day);
});

test('跨月、跨年连盖，闰日有效，漏一天保留已经获得的称号',()=>{
  const p=Post.clean();
  for(const [i,day] of dates(7).entries()) {
    Post.today(p,day,[],'');
    assert.ok(Post.mark(p,day,'adventure'));
    assert.equal(Post.mark(p,day,'adventure'),false);
    assert.equal(Post.mark(p,day,'fake'),false);
    assert.equal(p.stamps.length,i);
    Post.mark(p,day,'math');
    assert.equal(Post.mark(p,day,'math'),false);
    assert.equal(p.stamps.length,i+1);
    assert.deepEqual(Post.streak(p,day),{now:i+1,best:i+1,title:i===6?'七星领航员':i>=2?'许愿小邮差':''});
  }
  assert.equal(Post.streak(p,'2027-01-05').now,7);
  assert.deepEqual(Post.streak(p,'2027-01-06'),{now:0,best:7,title:'七星领航员'});
  assert.equal(Post.today(p,'2026-12-29',[],'').count,2);
  const leap=Post.clean({stamps:['2028-03-01','2028-02-29','2027-02-29','2028-02-28','2028-02-28',null]});
  assert.equal(Post.streak(leap,'2028-03-01').now,3);
});

test('每天固定心愿，避免选择已穿的变身。轮换覆盖 36 把试招武器',()=>{
  const p=Post.clean();
  const weapons=new Set(), forms=[{id:'ice'},{id:'thunder'}];
  for(const day of dates(54)) {
    const plan=Post.today(p,day,forms,'ice');
    assert.deepEqual(Post.today(p,day,forms,'thunder'),plan);
    if(plan.form) assert.equal(plan.form.id,'thunder');
    else weapons.add(plan.weapon);
    assert.equal(Post.mark(p,'1970-01-01','math'),false);
  }
  assert.deepEqual([...weapons].sort((a,b)=>a-b),Array.from({length:36},(_,i)=>i+5));
});

test('旧档按首次独立答对迁移，新档保留明确的三选一门槛和一次金星',()=>{
  const rows={'3x4':{first:1},'7x9':{first:0},'0x0':{first:6}};
  assert.deepEqual(Post.clean(null,rows).ready,['3x4']);
  const p=Post.clean({ready:[],shiny:['3x4','3x4']},rows);
  assert.equal(Post.earn(p,'3x4'),false);
  Post.unlock(p,'3x4');
  Post.unlock(p,'3x4');
  assert.equal(Post.earn(p,'3x4'),true);
  const copy=Post.clean(p,rows);
  assert.equal(Post.earn(copy,'3x4'),false);
  assert.deepEqual(copy.shiny,['3x4']);
});
test('护眼按今天的累计活动毫秒提醒，跨日重算，错误的选项按关闭处理',()=>{
  for (const alarm of [0,15,20,30,31,'15',-1]) {
    const p=Post.clean({alarm});
    const active=[15,20,30].includes(alarm), t=active?alarm*60000:86400000;
    assert.equal(Post.shouldRest(p,'2026-12-31',t-1),false);
    assert.equal(Post.shouldRest(p,'2026-12-31',t),active);
    p.rested='2026-12-31';
    assert.equal(Post.shouldRest(Post.clean(p),p.rested,86400000),false);
    assert.equal(Post.shouldRest(p,'2027-01-01',0),false);
    assert.equal(Post.shouldRest(p,'2027-01-01',t),active);
  }
});
