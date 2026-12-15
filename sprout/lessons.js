// 每一座岛练一个数的 1～9 倍。交换因数后的两道题共用一句口诀。
(() => {
  'use strict';

  const digits = '零一二三四五六七八九';
  const factors = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const products = new Set(factors.flatMap((a) => factors.map((b) => a * b)));
  const stories = [
    ['篮', '颗草莓', '颗'],
    ['盒', '块饼干', '块'],
    ['束', '朵花', '朵'],
    ['串', '颗葡萄', '颗'],
    ['盘', '个桃子', '个'],
    ['袋', '粒种子', '粒'],
    ['包', '颗糖', '颗'],
    ['排', '棵小树', '棵'],
    ['车', '个南瓜', '个'],
    ['本', '张贴纸', '张'],
    ['罐', '颗星星', '颗'],
    ['排', '盏灯', '盏'],
  ];

  function check(a, b) {
    if (!factors.includes(a) || !factors.includes(b)) {
      throw new RangeError('两个数都要是 1 到 9 的整数');
    }
  }

  function key(a, b) {
    check(a, b);
    return Math.min(a, b) + 'x' + Math.max(a, b);
  }

  function rhyme(a, b) {
    check(a, b);
    const product = a * b;
    const pair = digits[Math.min(a, b)] + digits[Math.max(a, b)];
    if (product < 10) return pair + '得' + digits[product];
    if (product === 10) return pair + '一十';
    const tens = product < 20 ? '' : digits[Math.floor(product / 10)];
    return pair + tens + '十' + (product % 10 ? digits[product % 10] : '');
  }

  // 始终复制后再打乱，保留复习列表中家长或程序给出的优先顺序。
  function shuffle(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; --i) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function optionsFor(a, b, kind, shown, difficulty) {
    const missing = kind === 'missing';
    const answer = missing ? b : a * b;
    // 典型错误包括多算或少算一组、把乘法当加法、抄错个位。
    const near = missing
      ? [b - 1, b + 1, b - 2, b + 2, a]
      : [answer - a, answer + a, answer - b, answer + b, answer - 1, answer + 1, a + b];
    const choices = new Set([answer]);
    const add = (value) => {
      if (
        choices.size < 3 &&
        (missing ? factors.includes(value) : products.has(value)) &&
        !shown.includes(value)
      ) {
        choices.add(value);
      }
    };
    // 中段优先考相邻口诀。后段会混入个位相同的积，提醒孩子看完整的数字。
    if (difficulty === 2 && !missing) {
      const sameEnd = shuffle([answer - 10, answer + 10]).find((n) => products.has(n) && !shown.includes(n));
      if (sameEnd) add(sameEnd);
    }
    if (difficulty) {
      const stride = missing ? 1 : a;
      // 邻近的两个错项也可能在同一边，避免总能靠选中间数猜对。
      for (const sign of shuffle([-1, 1])) {
        add(answer + sign * stride);
        if (choices.size > 1) break;
      }
      const common = missing ? factors : [...products];
      const close = common.filter((n) => n !== answer && !shown.includes(n));
      close.sort((x, y) => Math.abs(x - answer) - Math.abs(y - answer));
      shuffle(close.slice(0, 4)).forEach(add);
    }
    shuffle(near).forEach(add);
    // 如 □，2，3，4 这类数列，最近的几个数都已经写在题面上。
    for (let offset = 1; choices.size < 3; offset++) {
      add(answer - offset);
      add(answer + offset);
    }
    return shuffle(choices);
  }

  function groupingHint(size, groups) {
    if (groups === 1) return '只有 1 组，看看这一组有几个。';
    if (size === 1) return '每组只有 1 个，有几组就有几个。';
    if (groups === 2) return `把两个 ${size} 加起来试试。`;
    if (groups === 4 || groups === 8) {
      const half = groups / 2;
      return `${half} 组有 ${size * half} 个，试试把两个 ${size * half} 加起来。`;
    }
    if (groups === 7) return `分成 5 组和 2 组，算算 ${5 * size} 加 ${2 * size}。`;
    if (groups === 9) return `分成 5 组和 4 组，算算 ${5 * size} 加 ${4 * size}。`;
    return `${groups - 1} 组有 ${size * (groups - 1)} 个，再加 ${size} 个。`;
  }

  // 用原来的故事编号和难度即可还原同一道题，读档时不再随机选分组方法。
  function story(q) {
    const { a, b, storyId, answer, difficulty } = q;
    const [group, item, unit] = stories[storyId];
    const each = `每${group}有 ${a} ${item}。`;
    let work;
    if (difficulty === 2 && b === 9) {
      q.prompt = `${each}有 3 组，每组 3 ${group}，一共几${unit}？`;
      q.hint = `先算 3 组共有几${group}，再想每${group}有几${unit}。`;
      work = '3 × 3';
    } else if (difficulty === 2) {
      const hidden = Math.min(9 - b, 1 + (storyId % 3));
      const total = b + hidden;
      q.prompt = `${each}共 ${total} ${group}，遮住 ${hidden} ${group}，还能看见几${unit}？`;
      q.hint = `先算看得见的有几${group}，再乘 ${a}。`;
      work = `${total} − ${hidden}`;
    } else if (difficulty === 1 && b > 1) {
      const left = 1 + (storyId % (b - 1));
      q.prompt = `${each}左边 ${left} ${group}，右边 ${b - left} ${group}，一共几${unit}？`;
      q.hint = `先算左右一共有几${group}，再乘 ${a}。`;
      work = `${left} + ${b - left}`;
    } else {
      q.prompt = `每${group}有 ${a} ${item}，${b} ${group}一共几${unit}？`;
    }
    q.explain = work
      ? `${work} = ${b}（${group}），${a} × ${b} = ${answer}（${unit}）。`
      : `${b} ${group}一共有 ${answer} ${item}。`;
  }

  function make(a, b, kind = 'calc', storyId, difficulty = 0) {
    if (![0, 1, 2].includes(difficulty)) throw new RangeError('未知的题目难度');
    const id = key(a, b);
    const product = a * b;
    const shown = [];
    const q = {
      a,
      b,
      key: id,
      kind,
      groups: b,
      size: a,
      difficulty,
      prompt: '算一算，选出答案。',
      equation: `${a} × ${b} = □`,
      answer: product,
      hint: groupingHint(a, b),
      explain: b === 1 ? `只有 1 组，就是 ${a} 个。` : `${b} 个 ${a} 合起来是 ${product}。`,
    };
    switch (kind) {
      case 'array':
        q.prompt = `每组 ${a} 个，${b} 组一共几个？`;
        if (b > 1 && b <= 5) q.explain = `${Array(b).fill(a).join(' + ')} = ${product}`;
        break;
      case 'story': {
        // 只保存题材编号。读档时用本地模板还原原题和解释。
        q.storyId =
          Number.isInteger(storyId) && storyId >= 0 && storyId < stories.length
            ? storyId
            : Math.floor(Math.random() * stories.length);
        story(q);
        break;
      }
      case 'calc':
        break;
      case 'missing':
        q.prompt = `每组 ${a} 个，几组能凑到 ${product} 个？`;
        q.equation = `${a} × □ = ${product}`;
        q.answer = b;
        q.hint = `从 0 开始，每次加 ${a}，加几次能到 ${product}？`;
        q.explain = `${a} × ${b} = ${product}，正好 ${b} 组。`;
        break;
      case 'pattern': {
        // 先顺着数，再补中间的数，最后倒着数。四项都取本行的 1～9 倍。
        const start = Math.max(1, Math.min(6, b - (difficulty ? 1 + ((a + b) % 2) : 3)));
        const multipliers = [start, start + 1, start + 2, start + 3];
        const descending = difficulty === 2;
        if (descending) multipliers.reverse();
        const sequence = multipliers.map((i) => {
          if (i === b) return '□';
          shown.push(i * a);
          return i * a;
        });
        q.prompt = '找规律，方框里填几？';
        q.equation = sequence.join('，');
        q.hint = sequence.indexOf('□') < 2 ? '看看最后两个数相差多少。' : '看看前两个数相差多少。';
        q.explain = `每次${descending ? '减' : '加'} ${a}，空格里填 ${product}。`;
        break;
      }
      case 'memory':
        q.prompt = '记住数字的位置，找出答案。';
        break;
      default:
        throw new RangeError('未知的题型');
    }
    q.options = optionsFor(a, b, kind, shown, difficulty);
    return q;
  }

  function plan(island, stage, weakKeys = []) {
    if (!factors.includes(island) || ![1, 2, 3].includes(stage)) {
      throw new RangeError('请选择第 1～9 岛的第 1～3 关');
    }
    const difficulty = Math.floor((island - 1) / 3);
    const ask = (a, b, kind) => make(a, b, kind, undefined, difficulty);
    if (stage === 1) {
      const introductions = [
        ['array', 'story', 'calc', 'array', 'calc'],
        ['array', 'calc', 'story', 'missing', 'calc'],
        ['array', 'calc', 'missing', 'pattern', 'story'],
      ];
      return introductions[difficulty].map((kind, i) => ask(island, i + 1, kind));
    }

    // 先安排复习位，再用本岛尚未出现的口诀补齐。第 2 关的 6～9 倍是必学内容。
    const used = new Set(stage === 2 ? [6, 7, 8, 9].map((b) => key(island, b)) : []);
    const queue = [];
    for (const id of Array.isArray(weakKeys) ? weakKeys : []) {
      if (typeof id !== 'string' || !/^[1-9]x[1-9]$/.test(id)) continue;
      const [x, y] = id.split('x').map(Number);
      const a = x === island || y === island ? island : Math.min(x, y);
      const b = a === x ? y : x;
      if (a > island || used.has(key(a, b))) continue;
      used.add(key(a, b));
      queue.push([a, b]);
      if (queue.length === stage - 1) break;
    }
    const fresh = shuffle(factors.filter((b) => !used.has(key(island, b))));
    // 后段试炼优先抽 6～9 倍，同时让错题保持原来的复习位置。
    if (stage === 3 && difficulty === 2) fresh.sort((x, y) => Number(x >= 6) - Number(y >= 6));
    const next = (kind) => ask(island, fresh.pop(), kind);
    const review = (kind) => (queue.length ? ask(...queue.shift(), kind) : next(kind));
    if (stage === 2) {
      return [
        ask(island, 6, ['array', 'calc', 'missing'][difficulty]),
        ask(island, 7, difficulty ? 'pattern' : 'calc'),
        ask(island, 8, 'memory'),
        review('missing'),
        ask(island, 9, 'story'),
      ];
    }
    // 先为压轴翻牌留一道题，避免大数都被前面的题抽走。
    const memory = next('memory');
    return [next('pattern'), review('calc'), next('missing'), review('story'), memory];
  }

  globalThis.Lessons = Object.freeze({ key, rhyme, make, plan });
})();
