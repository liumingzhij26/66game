// node --test sprout/tests/spiritlab.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const host = { window: {} };
for (const file of ['lessons', 'machines', 'spiritlab']) {
  vm.runInNewContext(readFileSync(require.resolve('../' + file + '.js'), 'utf8'), host);
}
const { Lessons, Machines } = host;
const { plan } = host.window.SproutSpiritLab;

function validate(q, id = 'prince') {
  const original = JSON.stringify(q);
  const lesson = plan(q, { id });
  assert.equal(JSON.stringify(q), original);
  assert.equal(lesson.answer, q.answer);
  assert.equal(lesson.size, q.a);
  assert.equal(lesson.steps.at(-1).count * lesson.size, q.a * q.b);
  assert.ok(lesson.steps.length >= 2);
  assert.doesNotMatch(JSON.stringify(lesson), /undefined|NaN/);
  for (const step of lesson.steps) {
    assert.ok(step.count > 0 && step.count <= lesson.cols);
    assert.ok(step.say && step.math);
    if (step.focus) assert.ok(step.focus[0] < step.focus[1] && step.focus[1] <= step.count);
    const calc = step.math.match(/^(\d+) ([×＋−]) (\d+) = (\d+)$/);
    if (calc) {
      const [, l, op, r, result] = calc;
      const expected = op === '×' ? l * r : op === '＋' ? Number(l) + Number(r) : l - r;
      assert.equal(Number(result), expected, step.math);
    }
  }
  return lesson;
}

test('果园故事沿用九棵桃树的数量和单位',()=>{
  const q = {...Lessons.make(1,9,'story'), orchard:true, prompt:'每棵树结 1 个桃子，9 棵树一共几个？'};
  const lesson = validate(q,'rex');
  assert.match(lesson.steps[0].say,/9 棵树/);
  assert.match(lesson.steps.at(-1).say,/9 个桃子/);
});

test('六只灵宠都能分组讲解九九表，缺数题填组数，翻牌沿用原位置', () => {
  for (let a = 1; a <= 9; a++) {
    for (let b = 1; b <= 9; b++) {
      for (const id of ['prince', 'rex', 'drake', 'griffin', 'king', 'cub']) {
        for (const kind of ['calc', 'array', 'memory', 'missing']) {
          const q = Lessons.make(a, b, kind);
          const lesson = validate(q, id);
          const result = lesson.steps.at(-1);
          if (kind === 'missing') {
            assert.equal(lesson.title, a + ' × □ = ' + a * b);
            assert.ok(result.say.includes('填 ' + b));
          }
          if (kind === 'memory') {
            assert.deepEqual(lesson.cards, q.options);
            assert.equal(lesson.steps[0].cards, 'show');
            assert.equal(result.cards, 'reveal');
            assert.ok(result.say.includes('第 ' + (q.options.indexOf(q.answer) + 1) + ' 张'));
          }
        }
      }
    }
  }
});

test('正序、倒序、首格和中间留空都由相邻已知数推到空格，生活题保留量词和分组', () => {
  const positions = new Set();
  for (let a = 1; a <= 9; a++) {
    for (let b = 1; b <= 9; b++) {
      for (let level = 0; level < 3; level++) {
        const q = Lessons.make(a, b, 'pattern', 0, level);
        const pattern = validate(q);
        const { seq, blank } = pattern;
        positions.add(blank);
        assert.equal(seq[blank], null);
        const result = pattern.steps.at(-1).math;
        assert.ok(result.startsWith(seq[blank ? blank - 1 : 1] + ' '));
        assert.ok(result.endsWith('= ' + q.answer));
        for (let story = 0; story < 12; story++) {
          const task = Lessons.make(a, b, 'story', story, level);
          const lesson = validate(task);
          assert.equal(lesson.group, task.prompt[1]);
          assert.equal(lesson.question, task.prompt);
          if (level === 1 && b > 1) assert.equal(lesson.steps[0].cut, 1 + story % (b - 1));
          if (level === 2) {
            if (b === 9) assert.ok(lesson.steps.every(s => s.thirds));
            else assert.equal(lesson.cols, b + Math.min(9 - b, 1 + story % 3));
          }
        }
      }
    }
  }
  assert.equal(positions.size, 4);
});

test('进阶九十题都能讲解，乘 10～14 分两半，乘 15～19 补到 20 再减去多补的列', () => {
  for (let a = 1; a <= 9; a++) {
    for (let b = 10; b <= 19; b++) {
      const lesson = validate({ kind: 'advanced', a, b, answer: a * b });
      assert.equal(lesson.steps.length, 4);
      if (b < 15) assert.equal(lesson.steps[0].cut, Math.floor(b / 2));
      else {
        assert.equal(lesson.cols, 20);
        assert.deepEqual(Array.from(lesson.steps, s => s.count), [b, 20, 20, b]);
        assert.equal(lesson.steps.at(-1).math, a * 20 + ' − ' + a * (20 - b) + ' = ' + a * b);
      }
    }
  }
});

test('九座宝箱机关、星桥、星光魔法有对应的题面，冰湖沿用玩家选定的分段', () => {
  const groups = ['', '架', '篮', '块', '排', '盒', '排', '排', '车', '层'];
  for (const [n, idx] of [[1,3], [4,3], [7,4], [10,4], [13,4], [17,0], [20,2], [22,2], [25,4]]) {
    const qs = Lessons.plan(Math.ceil(n / 3), (n - 1) % 3 + 1);
    const machine = Machines.match({ n, qs, idx });
    assert.ok(machine);
    const task = { ...qs[idx], machine };
    const lesson = validate(task);
    assert.equal(lesson.group, groups[machine]);
    if (machine === 7) {
      for (const move of [5, 7]) assert.equal(validate({ ...task, move }).steps[1].cut, move);
    }
    if (machine === 8) assert.equal(lesson.cols, 4);
    if (machine === 9) assert.equal(lesson.steps[0].count, 7);
  }
  assert.equal(validate({ ...Lessons.make(3, 4), special: 'bridge' }).group, '块');
  assert.equal(validate({ ...Lessons.make(6, 6), special: 'six' }).steps[0].cut, 5);
  assert.ok(validate({ ...Lessons.make(6, 7), special: 'nova' }).steps.at(-1).say.includes('只小怪'));
});
