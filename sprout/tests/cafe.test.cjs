// node --test sprout/tests/cafe.test.cjs
'use strict';
const { readFileSync } = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const env = {window:{}};
require('node:vm').runInNewContext(readFileSync(require.resolve('../cafe.js'),'utf8'),env);
const c = env.window.SproutCafe;
const pets = ['prince','rex','drake','griffin','king','cub'].map(id => ({id,open:true}));
const json = x => JSON.parse(JSON.stringify(x));

test('食堂轮流分与直接作答每一餐都等分，初始只有王子也能玩',()=>{
  for (let turn=0; turn<10; turn++) for (const kind of ['candy','berry']) {
    const order = c.order(kind,'prince',pets.slice(0,1),3*turn);
    assert.deepEqual([...order.team],['prince']);
    const quick = json(order);
    if (!turn) assert.deepEqual([order.total,order.groups,order.each],[12,3,4]);
    assert.equal(c.deal(quick,1),false);
    assert.equal(quick.taken,kind==='candy'?order.groups:0);
    assert.ok(c.deal(quick,kind==='candy'?order.each:order.total));
    for (let i=0;i<(kind==='candy'?order.total:order.groups);i++) {
      assert.ok(c.deal(order));
      const pans = c.split(order);
      if (kind==='candy') assert.ok(Math.max(...pans)-Math.min(...pans)<=1);
      assert.equal(pans.reduce((a,b)=>a+b,0),order.taken);
    }
    assert.deepEqual(c.split(order),c.split(quick));
    assert.ok(c.split(order).every(n=>n===order.each));
    assert.equal(c.deal(order),false);
  }
});

test('只有最后确认才花星星，切换伙伴、余额不足、重复付款和过期餐单都安全',()=>{
  const data = {stars:2,cafe:c.clean(),gold:4};
  const o = c.order('candy','cub',pets,0);
  assert.equal(o.team[0],'cub');
  assert.equal(c.pay(data,o),false);
  c.deal(o,4);
  assert.equal(c.pay(data,o),false);
  assert.equal(data.stars,2);
  data.stars = 12;
  const stale = json(o);
  assert.ok(c.pay(data,o));
  assert.equal(c.pay(data,o),false);
  assert.equal(c.pay(data,stale),false);
  const recipe = {kind:'candy',groups:3,each:4};
  assert.deepEqual(json(data),{stars:9,gold:4,cafe:{spent:3,meals:{cub:1,prince:1,rex:1},
    last:{cub:recipe,prince:recipe,rex:recipe}}});
  assert.deepEqual(json(c.clean(data.cafe)),json(data.cafe));
  assert.deepEqual([0,1,2,3,5,6,7].map(c.rank),[0,1,1,2,2,3,3]);
});

test('旧档和异常餐费不改变已收集的星星',()=>{
  for (const raw of [null,{}, {spent:-3},{spent:1},{spent:3,meals:{rex:2}},
    {spent:3,meals:{rex:1,prince:1,cub:1,drake:1}},{spent:3,meals:{king:'1'}},{spent:9,meals:{rex:1}}]) {
    assert.deepEqual(json(c.clean(raw)),{spent:0,meals:{}});
  }
});

test('糖果不足不让付款，没分完可以接着分，旧档或异常记忆不虚构餐单',()=>{
  const tab = {spent:3,meals:{prince:1}};
  assert.deepEqual(json(c.clean(tab)),tab);
  assert.deepEqual(json(c.clean({...tab,last:{prince:{kind:'berry',groups:3,each:97}}})),tab);
  const o = c.order('candy','prince',pets,0);
  assert.equal(c.deal(o,5),false);
  assert.equal(o.shortage,1);
  assert.equal(c.pay({stars:3,cafe:c.clean()},o),false);
  c.deal(o);
  assert.equal(o.taken,0);
  assert.equal(c.deal(o,3),false);
  assert.deepEqual([...c.split(o)],[3,3,3]);
  c.deal(o);
  assert.deepEqual([...c.split(o)],[4,3,3]);
  c.deal(o);
  c.deal(o);
  assert.deepEqual([...c.split(o)],[4,4,4]);
});

test('大餐桌随岛屿解锁 4～9 组大口诀，小厨师分糖收下余数后才能开饭',()=>{
  const early = c.poolFor('big', 0);
  const late = c.poolFor('big', 6);
  assert.ok(late.length > early.length);
  assert.ok(late.some(([g, e]) => g === 8 && e === 9));

  const big = c.order('big', 'prince', pets, 0, 0, 6);
  assert.ok(big.groups >= 4);
  assert.ok(big.team.length <= 3);
  assert.ok(c.deal(big, big.total));
  const data = { stars: 9, cafe: c.clean() };
  assert.ok(c.pay(data, big));
  assert.deepEqual(json(c.clean(data.cafe)), json(data.cafe));

  const chef = c.order('chef', 'rex', pets, data.cafe.spent, 0, 3);
  assert.ok(chef.rem > 0 && chef.rem < chef.groups);
  assert.equal(chef.bag, chef.groups * chef.each + chef.rem);
  assert.equal(c.pocket(chef), false);
  assert.ok(c.deal(chef, chef.each));
  assert.equal(c.pay(data, chef), false);
  assert.ok(c.pocket(chef));
  assert.ok(c.pay(data, chef));
  assert.deepEqual(json(c.clean(data.cafe)), json(data.cafe));
});
