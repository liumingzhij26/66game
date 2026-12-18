'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
global.window = global;
require('../kingdom.js');
const K = window.SproutKingdom;
const levels = Object.fromEntries(Array.from({length:27},(_,i) => [i+1,1]));

test('主线按 27 个真实关卡解锁，少过一关、多一个无关字段均不能跳关', () => {
  const k = K.blank();
  const data = { levels, kingdom:k };
  assert.ok(K.available(data, 10));
  for (const invalid of [0, 9, 11, 19, 20, '10', 10.5]) assert.equal(K.available(data, invalid), false);
  for (const value of [0, undefined, '3', 4, NaN]) {
    const missing = {...levels, 15:value, other:3};
    assert.equal(K.unlocked(missing), false);
    assert.deepEqual(K.clean({cleared:10,seen:[199],companion:true},missing), K.blank());
  }
  for (let b=10; b<=19; b++) {
    assert.ok(K.available(data,b));
    assert.equal(K.available(data,b+1),false);
    k.cleared++;
  }
  assert.equal(K.next(k),19);
});

test('演示全覆盖 1～9 乘 10～19，全看完之前重玩不抽相同乘法', () => {
  const k = K.blank();
  for (let b=10;b<=19;b++) {
    const column=new Set();
    for (let j=1;j<=9;j++) {
      const a=K.factor(k,b);
      assert.ok(a>=1 && a<=9 && a*b<=171);
      assert.equal(column.has(a),false);
      column.add(a);
      K.record(k,a,b);
      K.record(k,a,b);
    }
    assert.equal(K.factor(k,b),K.route(b).a);
  }
  assert.equal(k.seen.length,90);
  assert.deepEqual(K.clean({...k,seen:k.seen.concat([101,190,100,200,9,15.2,'199'])},levels),k);
});

test('双首领分波记账，换关和导入不能重发王子的首胜奖励', () => {
  for (let b=16;b<=19;b++) {
    const k={...K.blank(),cleared:b-10};
    const value=b===19?45:40;
    assert.equal(K.reward(k,b,0),value);
    const restored=K.clean(JSON.parse(JSON.stringify(k)),levels);
    assert.equal(K.reward(restored,b-1,0),5);
    assert.equal(K.reward(restored,b,0),5);
    assert.equal(K.reward(restored,b,1),value);
    restored.cleared++;
    assert.equal(K.reward(restored,b,1),5);
    assert.equal(restored.princePaid,0);
  }
});

test('先遇王子，再遇狮王，后四关父子接力。伙伴只能在全通后装备', () => {
  let count=0;
  for(const {b} of K.routes) {
    assert.equal(K.royal({chapter:b,wave:0}), b<13||b>=16?'cub':'king');
    if(K.waves(b)===2) assert.equal(K.royal({chapter:b,wave:1}),'king');
    count+=K.waves(b);
  }
  assert.equal(count,14);
  assert.equal(K.royal({n:27,wave:1}),'');
  for(const cleared of [9,10,11,'10']) {
    assert.equal(K.clean({cleared,companion:true},levels).companion,cleared===10);
  }
});
