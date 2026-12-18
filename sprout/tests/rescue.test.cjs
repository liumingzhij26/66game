// node --test sprout/tests/rescue.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const game = { window: {} };
vm.runInNewContext(readFileSync(require.resolve('../rescue.js'), 'utf8'), game);
const { plan } = game.window.StarRescue;

test('每列 1～9 颗、目标 1～19 列，只处理正好差一整列的选择', () => {
  for (let size = 1; size <= 9; size++) for (let count = 1; count <= 19; count++) {
    const answer = size * count;
    for (let choice = 0; choice <= 180; choice++) {
      const p = plan(size, count, choice);
      if (choice > 0 && Math.abs(answer - choice) === size) {
        assert.deepEqual({ ...p }, { size, count, choice });
      } else assert.equal(p, null);
    }
  }
});

test('无效档案、已知答案、差多列或交换因数产生的其他差值不能触发单列星桥', () => {
  for (const row of [[0, 6, 4], [-1, -5, 4], [10, 2, 10], [1, 0, 1], [9, 20, 171],
    [4, 6, 24], [4, 6, 16], [4, 6, 18], [4, 6, '20'], [2.5, 3, 5], [1, 1, 0],
    [9, 19, 153], [9, 19, NaN], [null, null, null], []]) assert.equal(plan(...row), null);
});
