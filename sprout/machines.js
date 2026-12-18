// 九座浮岛的乘法机关。主线只替换对应的题面，出题、计分和续关仍由冒险统一处理。
(() => {
  'use strict';
  // 关卡、宝箱下标、每组、组数、名称。固定格以外的错题复习位不动。
  const map = [
    [1, 3, 1, 4, '风车修理铺'],
    [4, 3, 2, 4, '花篮成双'],
    [7, 4, 3, 5, '星桥选路'],
    [10, 4, 4, 5, '小芽浇花'],
    [13, 4, 5, 5, '糖果分家'],
    [17, 0, 6, 6, '六六星的约定'],
    [20, 2, 7, 8, '冰湖两条路'],
    [22, 2, 8, 3, '月光矿车'],
    [25, 4, 9, 5, '城堡晚安灯'],
  ];
  const names = Object.freeze(map.map((entry) => entry[4]));
  // 星桥重玩把“多一组”和“每组多一个”放在同一座桥上比较。
  const bridges = [
    { size: 3, count: 4, extra: 3, choices: [13, 15, 16] },
    { size: 3, count: 4, extra: 4, choices: [16, 15, 20] },
    { size: 6, count: 5, extra: 6, choices: [31, 35, 36] },
  ];
  const needs = { 3: 1, 4: 2, 5: 3, 6: 6, 9: 2 };
  function match(run) {
    if (!run?.n || run.boss) return 0;
    const q = run.qs?.[run.idx];
    return 1 + map.findIndex(([n, idx, a, b]) =>
      n === run.n && idx === run.idx && q?.a === a && q.b === b &&
      q.answer === (a === 8 ? b : a * b) &&
      (a === 7 ? q.kind === 'memory' : q.kind !== 'memory'));
  }
  function clean(raw) {
    if (!Number.isInteger(raw?.move) || raw.move < 0 || raw.move > 15) return;
    return { move: raw.move, hint: raw.hint === true };
  }
  const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
  const labelled = (classes, label, body) =>
    '<div class="' + classes + '" role="img" aria-label="' + label + '">' + body + '</div>';
  const key = (k) => k == null ? '' : ' data-mx-key="' + k + '"';
  const button = (id, text, k, cls = '', attr = '') =>
    '<button type="button" class="mx-button ' + cls + '" data-mx="' + id + '"' + key(k) + attr + '>' + text + '</button>';
  const moves = (pairs) => pairs.map(([value, title], i) => button('move:' + value, title, i)).join('');
  const flower = () => '<i class="mx-petal"></i>';

  // 每片蓝叶是刚装上的第四片。用位图保存六六亲手修好的风车。
  function millBoard(flags, done) {
    return {
      title: '每架风车补 1 片叶，4 架共补几片？',
      line: flags === 15 ? '风车转啦！数数刚装上的蓝叶。' : '点风车装上蓝叶，也可以直接选答案。',
      tip: '每架只缺 1 片，把 4 个 1 加起来。',
      board: '<div class="mx-mills">' + times(4, (i) => {
        const fixed = done || !!(flags & (1 << i));
        return '<button type="button" class="mx-mill' + (fixed ? ' mx-fitted' : '') +
          '" aria-label="第' + (i + 1) + '架风车，' + (fixed ? '叶片已装好' : '补一片叶') +
          '" data-mx="move:' + (flags | (1 << i)) + '"' + (fixed ? ' disabled' : '') +
          '><span class="mx-stand"></span><span class="mx-fan"><i></i><i></i><i></i><i></i></span></button>';
      }) + '</div>',
      win: '四架风车都转起来了！',
    };
  }
  function basketBoard(move, done) {
    const filled = done ? 3 : move;
    return {
      title: '4 只花篮，每篮放 2 朵花。一共几朵？',
      line: filled === 3 ? '左边 4 朵，右边也有 4 朵。' :
        filled ? '两篮有 4 朵。再装同样的两篮呢？' : '点花篮装花，也可以直接选答案。',
      tip: '2 朵，4 朵，6 朵……再加 2 朵。',
      board: '<div class="mx-pairs">' + times(2, (i) => {
        const full = !!(filled & (1 << i));
        return '<button class="mx-pair' + (full ? ' mx-full' : '') + '" type="button" data-mx="move:' + (filled | (1 << i)) +
          '" aria-label="' + (i ? '右边' : '左边') + (full ? '两篮各有两朵花' : '装满两篮花') + '"' + (full ? ' disabled' : '') +
          '>' + times(2, () => '<span class="mx-basket">' + flower() + flower() + '</span>') + '</button>';
      }) + '</div>',
      win: '两篮加两篮，4 ＋ 4 ＝ 8！',
    };
  }
  function bridgeBoard(move, art, step, done) {
    const { size, count, extra } = bridges[step];
    const target = extra === size ? 1 : 2;
    const pick = done ? target : move;
    const right = pick === target;
    const columns = count + Number(pick === 1);
    const height = size + Number(pick === 2);
    const left = extra - (pick === 1 ? size : count);
    let used = 0;
    const panels = times(columns, (i) => '<span class="mx-plank' + (i === count ? ' mx-fresh' : '') + '">' +
      times(height, (j) => {
        if (i < count && j < size) return art('star', 'mx-star');
        if (used === extra) return '<i class="mx-vacant"></i>';
        return '<span class="mx-spark" style="--i:' + used++ + '">' + art('star', 'mx-star') + '</span>';
      }) + '</span>');
    const start = size * count;
    const base = '原来有 ' + start + ' 颗，背包里有 ' + extra + ' 颗。';
    const more = left > 0;
    return {
      title: !pick ? base : right ? '刚好用完！桥上现在一共几颗星？' :
        more ? '背包还剩 ' + left + ' 颗星。' : '背包空了，桥上还缺星星。',
      line: !pick ? '每块 ' + size + ' 颗，共 ' + count + ' 块。怎么铺能刚好用完？' :
        right ? '原来 ' + start + ' 颗，又添了 ' + extra + ' 颗。点亮灯塔吧！' :
        more ? '新桥板满了，还剩 ' + left + ' 颗。试试另一种铺法！' :
          '还缺 ' + -left + ' 颗。看看桥上的空位，换条路试试！',
      tip: right ? start + ' 加 ' + extra + ' 是多少？' : '接一块要 ' + size + ' 颗，每块添一颗要 ' + count + ' 颗。',
      board: labelled('mx-bridge', '原来' + count + '块，每块' + size + '颗。' +
        (pick ? '添了' + used + '颗，' + (more ? '剩余' + left : '空位' + -left) + '颗' : '背包有' + extra + '颗'),
        '<div class="mx-deck" style="--rows:' + height + '">' + panels + '</div>'),
      choices: !right && moves([[1, '接 1 块桥板'], [2, '每块添 1 颗']]),
      win: ['多一块，多 3 颗。灯塔亮啦！', '每块多一颗，四块多 4 颗！', '你用 30 ＋ 6 搭出了六六三十六！'][step],
    };
  }
  function gardenBoard(move, done) {
    const n = done ? 2 : move;
    const grown = Math.min(5, 3 + n);
    return {
      title: n === 2 ? '每排开 4 朵花，5 排共几朵？' : '花圃有 5 排，已经开了 3 排。还要浇几排？',
      line: ['看看有几排小花苞还没开花。', '还有一排没有开花，再想一想。', '3 排有 12 朵，2 排有 8 朵。', '水多带了一壶！还有几排需要浇？'][n],
      tip: n === 2 ? '12 朵加 8 朵，一共几朵？' : '已经开了 3 排，5 排减去 3 排。',
      board: labelled('mx-garden', grown + '排花已开，每排4朵，余下' + (5 - grown) + '排花苞',
        times(5, (i) => '<span class="mx-bed' + (i >= grown ? ' mx-dry' : i >= 3 ? ' mx-wet' : '') + '">' +
          times(4, () => flower()) + '</span>')),
      choices: n !== 2 && moves([[1, '浇 1 排'], [3, '浇 3 排'], [2, '浇 2 排']]),
      win: '五排花开齐啦！12 ＋ 8 ＝ 20。',
    };
  }
  function candyBoard(move, done) {
    const n = done ? 3 : move;
    const mismatch = n ? 5 - (n + 2) : 0;
    const box = (i) => '<span class="mx-box' + (i < 2 ? ' mx-pink' : i < 2 + n ? ' mx-blue' : '') + '">' +
      times(5, () => '<i></i>') + '</span>';
    return {
      title: n === 3 ? '每盒 5 颗糖，两人一共有几颗？' : '一共 5 盒糖，小芽拿 2 盒。六六拿剩下几盒？',
      line: !n ? '红盒给小芽。帮六六拿走剩下的糖。' : mismatch > 0 ? '还有一盒没有人拿。' :
        mismatch < 0 ? '六六少了一盒，哪种分法刚刚好？' : '小芽拿了 10 颗，六六拿了 15 颗。',
      tip: n === 3 ? '两盒加三盒，算一算 10 加 15。' : '总共 5 盒，分出去 2 盒。',
      board: labelled('mx-candy', '小芽2盒，六六' + Math.min(3, n) + '盒，每盒5颗', times(5, box) +
        (mismatch < 0 ? '<span class="mx-box mx-empty">？</span>' : '')),
      choices: n !== 3 && moves([[3, '拿 3 盒'], [2, '拿 2 盒'], [4, '拿 4 盒']]),
      win: '两人一起分享，10 ＋ 15 ＝ 25！',
    };
  }
  function starsBoard(move, art, done) {
    const n = done ? 6 : move;
    const complete = n === 6;
    return {
      title: complete ? '六排星星，一共多少颗？' : '五排有 30 颗星。最后一排要补几颗？',
      line: !n ? '让每排星星一样多，唤醒六六星！' : complete ? '再添一排，就能从五六三十推出六六……' :
        n < 6 ? '最右边还少 1 颗星。' : '这排排满了，手上还多 1 颗星。',
      tip: complete ? '五六三十，再添 6 颗星。' : '一排排数一数，让第六排和第一排一样多。',
      board: labelled('mx-starry' + (complete ? ' filled' : ''), '五排各6颗，第六排点亮' + Math.min(n, 6) + '颗',
        '<div class="mx-square star-square">' + times(36, (i) =>
          art('star', i < 30 ? 'mx-old' : i < 30 + n ? 'mx-shine' : 'mx-off')) + '</div>' +
          (n > 6 ? art('star', 'mx-extra') : '')),
      choices: !complete && moves([[5, '补 5 颗'], [6, '补 6 颗'], [7, '补 7 颗']]),
      win: '五六三十，再添一排，30 ＋ 6 ＝ 36！',
    };
  }
  function iceBoard(move, hidden, faceUp, done) {
    const split = move === 7 ? 7 : 5;
    const title = !hidden ? '把 8 排冰砖分两段，记住数字再翻面。' :
      faceUp ? '牌翻开啦！每排 7 块，8 排一共几块？' : '每排 7 块冰砖，8 排一共几块？';
    const layout = '<div class="mx-floe">' + times(8, (i) =>
      '<span class="' + (i < split ? 'mx-blue' : 'mx-green') + '">' + '<i></i>'.repeat(7) + '</span>') + '</div>';
    const path = (n) => button('move:' + n, n + ' 排 ＋ ' + (8 - n) + ' 排', null,
      'mx-path', ' aria-pressed="' + (n === split) + '"' + (done ? ' disabled' : ''));
    return {
      title,
      line: hidden ? (split * 7) + ' ＋ ' + ((8 - split) * 7) + ' ＝ ？　两种铺法都能过湖。' :
        '试试两条路，再记住数字在哪里。',
      tip: '蓝色 ' + (split * 7) + ' 块，绿色 ' + ((8 - split) * 7) + ' 块。合起来是多少？',
      board: labelled('mx-lake', split + '排蓝砖，' + (8 - split) + '排绿砖，每排7块', layout) +
        '<div class="mx-paths">' + path(5) + path(7) + '</div>',
      win: '两条路，35 ＋ 21 和 49 ＋ 7 都是 56！',
    };
  }
  function mineBoard(move, art, done) {
    // 故意多停一辆空矿车，不能只数画面上的车数。
    const cars = [1, 2, 4, 8];
    let n = cars.filter(bit => move & bit).length;
    let filled = move;
    // 答对后只补空车，已经装好的车保持原位。
    if (done) for (const car of cars) {
      if (n === 3) break;
      if (!(filled & car)) {
        filled |= car;
        n++;
      }
    }
    const contents = times(4, (i) => {
      const load = !!(filled & (1 << i));
      const label = load ? '装满一车' : n === 3 ? '空车' : '装上八颗';
      return '<button type="button" class="mx-cart' + (load ? ' mx-loaded' : '') + '" data-mx="move:' + (filled | (1 << i)) +
        '" aria-label="第' + (i + 1) + '辆，' + label + '"' + (load || n === 3 ? ' disabled' : '') + '><span class="mx-ore">' + art('gem', 'mx-stone').repeat(8) +
        '</span><span class="mx-wagon"><i></i><i></i></span></button>';
    });
    return {
      title: '每辆矿车装 8 颗宝石，24 颗能装满几车？',
      line: !n ? '点矿车装宝石，或直接选出车数。' : n === 3 ? '24 颗运完了！看看一共装了几车。' :
        '已经装了 ' + n * 8 + ' 颗，还剩 ' + (24 - n * 8) + ' 颗。',
      tip: '每次运 8 颗。8、16、24，运了几次？',
      board: '<div class="mx-carts">' + contents + '</div>',
      win: '3 辆矿车都装满了，宝石到站啦！',
    };
  }
  function castleBoard(move, done) {
    const n = done ? 2 : move;
    const closed = n === 2 ? 18 : n ? 2 : 0;
    return {
      title: n === 2 ? '每层 9 盏灯。剩下 5 层还亮着几盏灯？' : '城堡有 7 层，最上面两层要睡了。怎么关灯？',
      line: n === 2 ? '原来 63 盏灯，关掉两层就是少了 18 盏。' :
        n ? '只关了两盏，其他窗户还亮着。' : '每层 9 盏灯，一次关掉两层。',
      tip: n === 2 ? '9 × 7 ＝ 63，63 减去 18。' : '看完整一排灯。两层有两排。',
      board: labelled('mx-castle', '城堡共7层，每层9盏灯，已熄灭' + closed + '盏', times(63, (i) =>
        '<i class="' + (i < closed ? 'mx-dark' : '') + '"></i>')),
      choices: n !== 2 && moves([[1, '关 2 盏'], [2, '关 2 层']]),
      win: '晚安，星辉城堡！63 − 18 ＝ 45。',
    };
  }
  const validSteps = [[], [], [1, 2, 3], [1, 2], [1, 2, 3], [2, 3, 4], [5, 6, 7], [5, 7], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], [1, 2]];

  // 只在九岛练习场生成临时题。主线沿用原题、选项顺序、已排除的错项和首答记录。
  function freeQuestion(id, round) {
    if (id === 3) {
      const { size, count, extra, choices } = bridges[round];
      const a = size + Number(extra === count);
      const b = count + Number(extra === size);
      return { a, b, answer: a * b, options: choices };
    }
    const [, , a, b] = map[id - 1];
    return Lessons.make(a, b, id === 8 ? 'missing' : 'calc', undefined, Math.floor((id - 1) / 3));
  }
  function mount(host, {
    run, puzzle, art, speak, exit, save, tick, sound, controls, prize,
    id = 3, round = 0, help,
  }) {
    const mission = !!run;
    if (mission) id = match(run);
    if (!Number.isInteger(id) || !names[id - 1]) throw Error('未知的乘法机关');
    if (id !== 3 || mission || ![0, 1, 2].includes(round)) round = 0;
    let state, q, seen, done, voice;
    const flipGame = mission && id === 7;
    const media = ['field', 'field', 'field', 'field', 'dusk', 'night', 'field', 'night', 'night'][id - 1];
    host.classList.add('machine-host');
    host.dataset.island = id;
    const play = (effect) => sound?.play(effect);
    function begin() {
      q = mission ? puzzle.q : freeQuestion(id, round);
      seen = mission ? puzzle.seen : [];
      done = mission && !!run.result;
      state = clean(run?.machine) || { move: 0, hint: false };
      if (id !== 1 && !validSteps[id].includes(state.move)) state.move = 0;
      // 兼容 2.0 在补完第六排或答错后退出的旧断点。
      if (!state.move && (seen.length || (id === 6 && run?.filled))) state.move = needs[id] || 0;
      render();
    }
    function store(helped) {
      if (!mission) return;
      run.machine = state;
      if (helped && !puzzle.assisted) {
        if (!run.assists.includes(run.idx)) run.assists.push(run.idx);
        puzzle.assisted = true;
      }
      save();
    }
    function scene() {
      const { move } = state;
      switch (id) {
        case 1: return millBoard(move, done);
        case 2: return basketBoard(move, done);
        case 3: return bridgeBoard(move, art, round, done);
        case 4: return gardenBoard(move, done);
        case 5: return candyBoard(move, done);
        case 6: return starsBoard(move, art, done);
        case 7: return iceBoard(move, !flipGame || puzzle.hidden, puzzle?.faceUp, done);
        case 8: return mineBoard(move, art, done);
        case 9: return castleBoard(move, done);
      }
    }
    function numbers() {
      const preview = flipGame && !puzzle.hidden;
      const hidden = flipGame && !preview && !run.faceUp;
      const cards = q.options.map((v, i) => {
        const wrong = seen.includes(i);
        const dataset = mission ? 'data-do="answer:' + i + '"' : 'data-mx="pick:' + i + '"';
        const label = hidden ? '第 ' + (i + 1) + ' 张牌' : '选择 ' + v;
        return '<button type="button" ' + dataset + key(i) + ' aria-label="' + label +
          '" class="mx-number choice' + (wrong ? ' tried' : '') + (hidden ? ' back' : '') +
          '"' + (preview || wrong ? ' disabled' : '') + '><small>' + (i + 1) + '</small><b>' +
          (hidden ? '?' : v) + '</b></button>';
      }).join('');
      return cards + (preview ? '<button type="button" class="mx-button mx-flip" data-do="flip">记好了，翻面</button>' :
        hidden ? '<button type="button" class="mx-button mx-flip" data-do="peek">再看一次</button>' : '');
    }
    function success() {
      if (mission) return controls();
      const advance = id === 3 && round < 2 ? button('next', round ? '试试 6 颗' : '换成 4 颗', 0) : '';
      return advance + button('again', '从头再玩', advance ? 1 : 0, 'mx-light') +
        (!advance ? button('back', '选机关', 1) : '');
    }
    function render() {
      const model = scene();
      const preview = flipGame && !puzzle.hidden;
      const title = done ? q.a + ' × ' + q.b + ' ＝ ' + (q.a * q.b) + '　' + Lessons.rhyme(q.a, q.b) : model.title;
      const counter = mission ? (run.idx + 1) + ' / 5' : id === 3 ? (round + 1) + ' / 3' : '练习';
      let line = model.line;
      if (done) {
        line = id === 6 && run?.waking ? '六六星醒啦！' + model.win :
          id === 3 && mission ? '灯塔亮啦！星光会照出首领的第一招。' : model.win;
      } else if (state.hint) line = model.tip;
      else if (seen.length) {
        const delta = q.options[seen.at(-1)] - q.answer;
        line = id === 3 ? '比桥上' + (delta > 0 ? '多' : '少') + '了 ' + Math.abs(delta) + ' 颗。' + model.tip :
          '再想一想。' + model.tip;
      }
      voice = title + '。' + line;
      const action = done ? success() : model.choices || numbers();
      const tools = button('back', '‹ 返回', null, 'mx-small') +
        '<strong>' + names[id - 1] + ' <span>' + counter + '</span></strong><div>' +
        (mission ? help?.() || '' : '') +
        (!done ? button('hint', art('bulb') + '提示', null, 'mx-small mx-tip') : '') +
        button('read', done ? '听口诀' : '听一听', null, 'mx-small') + '</div>';
      const prizeText = done && mission && prize ? '<span class="mx-prize">' + prize() + '</span>' : '';
      tick?.();
      host.dataset.active = String(!done);
      host.dataset.step = done ? 'won' : preview ? 'memory' : model.choices ? 'build' : 'solve';
      // 五组共 30 颗，求助时把已知的部分一起照亮，方便从 30 接着算。
      host.classList.toggle('mx-review-group', !done && (state.hint || seen.length > 0) &&
        (id === 6 || (id === 3 && round === 2)));
      host.innerHTML = '<div class="mx-header">' + tools + '</div><div class="mx-game ' + (done ? 'reward' : 'problem') + '">' +
        '<div class="mx-scene">' + art(media, 'mx-sky') + '<div class="mx-question">' + title + '</div>' +
        art('isle' + id, 'mx-isle') + art(done ? 'jump' : 'idle', 'mx-buddy') +
        art(done ? 'kidjump' : 'kididle', 'mx-kid') +
        '<div class="mx-display">' + model.board + '</div></div>' +
        '<div class="mx-feedback" role="status" aria-live="polite">' + line + prizeText + '</div>' +
        '<div class="mx-actions">' + action + '</div></div>';
      if (!done || !mission) speak?.(voice);
    }
    host.onclick = (event) => {
      const selected = event.target.closest('[data-mx]');
      if (!selected || selected.disabled || !host.contains(selected)) return;
      const [action, payload] = selected.dataset.mx.split(':');
      const value = Number(payload);
      if (action === 'back') return exit();
      if (action === 'read') return speak?.(voice, true);
      if (action === 'next' || action === 'again') {
        round = action === 'next' ? round + 1 : 0;
        play('click');
        return begin();
      }
      if (done) return;
      if (action === 'hint') {
        state.hint = true;
        store(true);
        play('hint');
      } else if (action === 'move') {
        const needed = id === 3 && round === 1 ? 2 : needs[id];
        const incorrect = !!needed && value !== needed;
        state.move = value;
        state.hint = false;
        store(incorrect);
        play(incorrect ? 'retry' : id === 7 ? 'swap' : 'star');
      } else if (action === 'pick' && !mission) {
        done = q.options[value] === q.answer;
        if (!done) seen.push(value);
        state.hint = false;
        play(done ? 'correct' : 'retry');
      } else return;
      render();
      // 键盘点击后保留焦点，避免重新从返回按钮开始逐个 Tab。
      if (event.detail === 0) {
        const again = host.querySelector('[data-mx="' + selected.dataset.mx + '"]:enabled');
        (again || host.querySelector('.mx-actions button:enabled'))?.focus({ preventScroll: true });
      }
    };
    begin();
  }
  globalThis.Machines = Object.freeze({ match, names, mount, clean });
})();
