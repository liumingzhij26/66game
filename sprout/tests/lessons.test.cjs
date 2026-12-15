'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../lessons.js');
const { key, rhyme, plan, make } = globalThis.Lessons;
const kinds = ['array', 'story', 'calc', 'missing', 'pattern', 'memory'];
const factors = Array.from({ length: 9 }, (_, i) => i + 1);
const products = new Set(factors.flatMap((a) => factors.map((b) => a * b)));

test('正反顺序都对应同一句标准口诀，含得字、一十、整十', () => {
  const table = [
    '一一得一',
    '一二得二 二二得四',
    '一三得三 二三得六 三三得九',
    '一四得四 二四得八 三四十二 四四十六',
    '一五得五 二五一十 三五十五 四五二十 五五二十五',
    '一六得六 二六十二 三六十八 四六二十四 五六三十 六六三十六',
    '一七得七 二七十四 三七二十一 四七二十八 五七三十五 六七四十二 七七四十九',
    '一八得八 二八十六 三八二十四 四八三十二 五八四十 六八四十八 七八五十六 八八六十四',
    '一九得九 二九十八 三九二十七 四九三十六 五九四十五 六九五十四 七九六十三 八九七十二 九九八十一',
  ];
  table.forEach((row, i) =>
    row.split(' ').forEach((expected, j) => {
      assert.equal(rhyme(j + 1, i + 1), expected);
      assert.equal(rhyme(i + 1, j + 1), expected);
      assert.equal(key(j + 1, i + 1), `${j + 1}x${i + 1}`);
      assert.equal(key(i + 1, j + 1), `${j + 1}x${i + 1}`);
    }),
  );
});

function verify(q) {
  const { a, b, kind, options, equation, answer, difficulty } = q;
  assert.ok(kinds.includes(kind));
  assert.equal(q.key, key(a, b));
  assert.equal(q.groups, b);
  assert.equal(q.size, a);
  for (const text of [q.prompt, q.hint, q.explain]) {
    assert.match(text, /[\u4e00-\u9fff]|\+/);
    assert.doesNotMatch(text, /undefined|NaN/);
    for (const n of text.match(/\d+/g) || []) assert.ok(n === '0' || products.has(Number(n)), text);
  }
  assert.equal(options.length, 3);
  assert.equal(new Set(options).size, 3);
  assert.ok(options.includes(answer));
  assert.ok(options.every((x) => Number.isInteger(x) && x >= 1 && x <= (kind === 'missing' ? 9 : 81)));
  assert.ok(options.every((x) => products.has(x)));
  assert.equal(answer, kind === 'missing' ? b : a * b);
  assert.equal(equation.split('□').length, 2);
  assert.ok(q.explain.includes(String(answer)));
  if (kind === 'pattern') {
    const terms = equation.replace('□', answer).split('，').map(Number);
    assert.equal(terms.length, 4);
    assert.ok(terms.every((x) => x >= 1 && x <= 81));
    const step = difficulty === 2 ? -a : a;
    for (let i = 1; i < terms.length; ++i) assert.equal(terms[i] - terms[i - 1], step);
    assert.ok(terms.every((n) => factors.includes(n / a)));
    const knownPair = q.hint.includes('最后')
      ? equation.split('，').slice(-2)
      : equation.split('，').slice(0, 2);
    assert.ok(!knownPair.includes('□'));
    assert.ok(q.explain.includes(step < 0 ? '减' : '加'));
    assert.deepEqual(
      options.filter((x) => terms.includes(x)),
      [answer],
    );
  } else {
    assert.equal(equation.replace('□', answer), `${a} × ${b} = ${a * b}`);
    if (kind === 'story' && difficulty > 0 && !(difficulty === 1 && b === 1)) {
      const values = q.prompt.match(/\d+/g).map(Number);
      assert.equal(values.length, 3);
      const [size, x, y] = values;
      assert.ok(values.every((n) => factors.includes(n)));
      assert.equal(size, a);
      const count = difficulty === 1 ? x + y : b === 9 ? x * y : x - y;
      assert.equal(count, b);
      const op = difficulty === 1 ? '+' : b === 9 ? '×' : '−';
      assert.ok(q.explain.includes(`${x} ${op} ${y} = ${count}`));
      assert.ok(q.explain.includes(`${a} × ${b} = ${answer}`));
    } else if (kind === 'story' || kind === 'array') {
      assert.deepEqual(q.prompt.match(/\d+/g).map(Number), [a, b]);
    }
  }
}

test('六种题型各自覆盖 81 道算式，题面、答案与选项一致', () => {
  for (const difficulty of [0, 1, 2])
    for (const kind of kinds) {
      for (const a of factors)
        for (const b of factors) {
          const q = make(a, b, kind, undefined, difficulty);
          assert.deepEqual([q.a, q.b, q.kind], [a, b, kind]);
          assert.equal(q.difficulty, difficulty);
          verify(q);
        }
    }
  assert.equal(make(7, 3).kind, 'calc');
});

test('各关按难度减少直接数星星，增加逆推、找规律、两步应用题，保留 18 道翻牌', () => {
  const counts = [];
  for (const difficulty of [0, 1, 2]) {
    const batch = [];
    for (let island = 1 + 3 * difficulty; island <= 3 + 3 * difficulty; island++) {
      for (const stage of [1, 2, 3]) {
        const qs = plan(island, stage);
        assert.ok(qs.every((q) => q.difficulty === difficulty));
        if (difficulty === 2 && stage === 3) {
          assert.equal(qs.filter((q) => q.b >= 6).length, 4);
          assert.equal(qs.at(-1).kind, 'memory');
          assert.ok(qs.at(-1).b >= 6);
        }
        batch.push(...qs);
      }
    }
    assert.equal(batch.length, 45);
    assert.equal(batch.filter((q) => q.kind === 'memory').length, 6);
    counts.push(
      batch.filter(
        (q) =>
          ['missing', 'pattern'].includes(q.kind) ||
          (q.kind === 'story' && (q.prompt.match(/\d+/g) || []).length === 3),
      ).length,
    );
  }
  assert.ok(counts[0] < counts[1] && counts[1] < counts[2]);
});

test('12 种题材可以按难度和编号恢复原题，包括单组、补差和 3 组各 3 份', () => {
  for (let storyId = 0; storyId < 12; storyId++) {
    for (const difficulty of [0, 1, 2])
      for (const b of factors) {
        const q = make(9, b, 'story', storyId, difficulty);
        verify(q);
        const restored = make(q.a, q.b, q.kind, q.storyId, q.difficulty);
        assert.deepEqual({ ...q, options: null }, { ...restored, options: null });
      }
  }
});

test('27 关每关 5 题，前两关覆盖每岛的所有倍数，困难复习不挤掉新题', () => {
  const allKeys = new Set();
  for (const weak of [[], ['1x3', '1x1', '9x9', '5x7', '4x4']]) {
    for (let island = 1; island <= 9; island++) {
      const covered = new Set();
      const seenKinds = new Set();
      for (let stage = 1; stage <= 3; stage++) {
        const questions = plan(island, stage, weak);
        assert.equal(questions.length, 5);
        assert.equal(new Set(questions.map((q) => q.key)).size, 5);
        assert.ok(questions.filter((q) => q.a !== island).length < stage);
        for (const q of questions) {
          verify(q);
          allKeys.add(q.key);
          seenKinds.add(q.kind);
          assert.ok(q.a <= island);
          if (q.a === island && stage < 3) covered.add(q.b);
        }
      }
      assert.equal(covered.size, 9);
      assert.equal(seenKinds.size, 6);
    }
  }
  assert.equal(allKeys.size, 45);
});

test('优先复习弱项，忽略重复、未学过和损坏的记录', () => {
  const weak = Object.freeze(['7x9', 'NaN', 42, '', '4x8', '8x4', '2x5', '5x2', '1x6']);
  const wave2 = plan(4, 2, weak);
  assert.equal(wave2[3].key, '2x5'); // 4×8 已经是本关新题
  const wave3 = plan(4, 3, weak);
  assert.deepEqual(
    wave3.filter((_, i) => i === 1 || i === 3).map((q) => q.key),
    ['4x8', '2x5'],
  );
  assert.equal(plan(4, 3, ['4x2'])[1].a, 4);
  assert.equal(plan(4, 3, null).length, 5);
});

test('随机数取边界值时小数列、最大乘积仍有三个可选答案', () => {
  const original = Math.random;
  try {
    for (const n of [0, 0.5, 1 - Number.EPSILON]) {
      Math.random = () => n;
      for (const kind of kinds)
        for (const pair of [
          [1, 1],
          [1, 2],
          [1, 9],
          [9, 9],
        ]) {
          verify(make(...pair, kind));
        }
    }
  } finally {
    Math.random = original;
  }
});

test('越界输入不会生成坏题', () => {
  for (const n of [0, 10, 1.5, '3', NaN, null]) {
    assert.throws(() => make(n, 3), RangeError);
    assert.throws(() => rhyme(3, n), RangeError);
    assert.throws(() => plan(n, 2), RangeError);
    assert.throws(() => plan(2, n), RangeError);
  }
  assert.throws(() => plan(1, 4), RangeError);
  assert.throws(() => make(1, 1, 'unknown'), RangeError);
  assert.throws(() => make(3, 4, 'story', 0, 3), RangeError);
});
