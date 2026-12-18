'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
global.window = global;
require('../forge.js');
require('../pethelp.js');
require('../weaponart.js');
require('../spiritart.js');
require('../charms.js');
require('../lessons.js');
const F = window.SproutForge, H = window.SproutPetHelp;

test('旧装备、进化顺序和试用不互相占用编号', () => {
  const owned = [0, 2, 4];
  assert.deepEqual(F.inventory(owned), owned);
  assert.deepEqual(F.inventory([0, 1, 1, '4', 19, 21, 38, 41]), [0, 1, 19]);
  assert.deepEqual(F.inventory([7, 6, 5, 40, 39, 0]), [7, 6, 5, 40, 39, 0]);
  assert.deepEqual(F.routes.map(r => r.ids.length), [4,4,3,3,3,3,3,3,3,3,2,2]);
  const ids = F.routes.flatMap(r => r.ids);
  assert.deepEqual(ids, Array.from({length:36},(_,i)=>5+i));
  assert.equal(new Set(ids.map(i=>WeaponArt.icon(i))).size, 36);
  assert.equal(new Set(Charms.items.map(item=>item.name)).size, 41);
  assert.equal(new Set(['idle','wink','happy','think'].map(p=>SpiritArt.prince(p))).size, 4);
  const trials = Array.from({length:12},(_,i)=>F.trials(i+1));
  assert.deepEqual(new Set(trials.flat().filter(F.valid)), new Set(ids));
  assert.equal(trials[0][0], null);
  for (let b=10;b<=19;b++) assert.equal(F.trials(2,b).filter(F.valid).length, 3);
});

test('第一件任选免费，验证前置和余额，不能越级或重复扣款', () => {
  for (const { ids } of F.routes) {
    const data = { gold:0, owned:[0,2] };
    assert.equal(F.buy(data, ids[1]), false);
    assert.equal(F.buy(data, ids[0]), true);
    assert.equal(F.buy(data, ids[0]), false);
    for (const r of F.routes) assert.equal(F.buy(data, r.ids[0]), false);
    data.gold = 20;
    assert.equal(F.buy(data, ids[1]), true);
    assert.equal(data.gold, 0);
    assert.deepEqual(data.owned, [0,2,ids[0],ids[1]]);
  }
  const data = {gold:2000, owned:[0]};
  for (const id of [-1,0,1.5,NaN,'1',null,42,8,39.9]) assert.equal(F.buy(data,id), false);
  for (let i=1; i<=40; i++) assert.equal(F.buy(data,i), true);
  assert.equal(data.gold, 2000-720-870);
  assert.deepEqual(F.inventory(data.owned),data.owned);
});

test('补给只重置场景技能，保留装备、试用道具和生命', () => {
  const base = {gear:40, hp:2, picked:[2,40,-1,-1,-1]};
  const state = {...base, dreamShield:true, sleepSpent:true, burstSpent:true, shieldSpent:true};
  F.rearm(state);
  assert.deepEqual(state,base);
});

test('相同题面只收一次星星，星星不足不会取得代答权，九种机关均可求助', () => {
  const data = {stars:2, petLessons:[]};
  const q = Lessons.make(3,4,'story',2,1);
  assert.equal(H.unlock(data,q),false);
  assert.deepEqual(data,{stars:2,petLessons:[]});
  data.stars = 3;
  assert.equal(H.unlock(data,q),true);
  assert.equal(H.unlock(data,{...q,options:q.options.reverse()}),true);
  assert.equal(data.stars,0);
  assert.equal(data.petLessons.length,1);
  assert.equal(H.knows(data,{...q,storyId:1}),false);
  assert.deepEqual(H.clean([null,4,'<x>',...data.petLessons,...data.petLessons]),data.petLessons);
  for (let n=1;n<=9;n++) {
    const bag = {stars:3,petLessons:[]};
    assert.ok(H.unlock(bag,{...Lessons.make(n,3),machine:n}));
    assert.ok(H.unlock(bag,{...Lessons.make(n,3),machine:n,move:2}));
  }
  for (let a=1;a<=9;a++) for(let b=10;b<=19;b++) {
    const bag = {stars:3,petLessons:[]};
    assert.ok(H.unlock(bag,{kind:'advanced',a,b}));
    assert.ok(H.unlock(bag,{kind:'advanced',a,b,attempt:true}));
  }
});
