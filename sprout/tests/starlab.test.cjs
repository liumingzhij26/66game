// node --test sprout/tests/starlab.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const env = {window:{}};
vm.runInNewContext(fs.readFileSync(require.resolve('../starlab.js'),'utf8'),env);
const {split} = env.window.SproutStarLab;

test('九十组星阵在每条列缝切开，左右星数之和不变，任意一侧凑十都能识别', () => {
  for (let a = 1; a <= 9; a++) for (let b = 10; b <= 19; b++) {
    for (let x = 1; x < b; x++) {
      const {left,right,amber,mint,ten} = split(a,b,x);
      assert.equal(left,x);
      assert.equal(right,b-x);
      assert.equal(amber,a*x);
      assert.equal(mint,a*(b-x));
      assert.equal(amber + mint,a*b);
      assert.equal(ten,x === 10 || b-x === 10);
    }
  }
});

test('手指落在星星上就吸附到最近的缝，划到边缘也不会切出零列', () => {
  for (const [x, expected] of [[-2,1],[0,1],[6.8,7],[10.3,10],[14,13],[20,13]]) {
    const result = split(7,14,x);
    assert.equal(result.left,expected);
    assert.equal(result.amber+result.mint,98);
  }
});
