// 灵宠讲题。先从当前题面生成步骤，再驱动同一组星星；翻牌顺序与机关选法沿用本题。
(() => {
  'use strict';
  const machines = [
    null,
    ['每架风车缺 1 片叶，4 架共缺几片？', '架', '片叶', 2],
    ['每篮放 2 朵花，4 篮共几朵？', '篮', '朵花', 2],
    ['桥上原有 12 颗星，再添 3 颗，共几颗？', '块', '颗星', 4, '每块桥板放 3 颗，正好再接 1 块。'],
    ['5 排花开了 3 排，浇完剩下的，共开几朵？', '排', '朵花', 3, '还有 2 排要浇水。每排开 4 朵花。'],
    ['5 盒糖，小芽拿 2 盒，两人一共有几颗？', '盒', '颗糖', 2, '小芽拿 2 盒，六六拿剩下的 3 盒。'],
    ['五排有 30 颗星，补上第六排，共几颗？', '排', '颗星', 5, '每排有 6 颗星，最后一排也要补 6 颗。'],
    ['每排 7 块冰砖，8 排一共几块？', '排', '块冰砖', 5],
    ['每辆矿车装 8 颗宝石，24 颗能装满几车？', '车', '颗宝石'],
    ['每层 9 盏灯，7 层关掉 2 层，还亮几盏？', '层', '盏灯'],
  ];
  const bridge = ['每块桥板要 3 颗星，4 块要几颗？', '块', '颗星', 2];
  const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');

  function plan(q, pet = {}) {
    const { a, b, kind, answer } = q;
    const total = a * b, advanced = kind === 'advanced';
    const machine = q.special === 'six' ? 6 : q.machine;
    const model = q.special === 'bridge' ? bridge : q.special === 'nova' ?
      [q.prompt, '排', '只小怪'] : q.orchard ? [q.prompt,'棵树','个桃子'] : machines[machine];
    // 生活题先还原原题中的量词、单位和已知数，例如“每盒有 3 块饼干”。
    const story = !model && kind === 'story' ? q.prompt : '';
    const [, noun, item] = story.match(/^每(.)有\s*\d+\s*([^，。]+)/) || [];
    const group = model?.[1] || noun || (advanced ? '列' : q.prompt?.startsWith('每排') ? '排' : '组');
    const things = model?.[2] || item || '颗星';
    const unit = things[0];
    const steps = [];
    const question = model?.[0] || (advanced ? '怎样更快地数完这些星星？' : q.prompt);
    const lesson = { question, group, size: a, cols: b, steps, title: a + ' × ' + b + ' = □', answer };
    const step = (say, math, view) => steps.push({ say, math, count: b, ...view });
    const product = (n) => a + ' × ' + n + ' = ' + a * n;
    const all = '一共有 ' + total + ' ' + things + '。';
    const split = (l, r) => l + ' ' + group + ' ＋ ' + r + ' ' + group;
    const first = '每' + group + '有 ' + a + ' ' + things + '。';

    if (kind === 'pattern' && !model) {
      // 第二项、第三项也可能留空。用相邻的两个已知项找公差，空在第一项时逆推。
      const seq = q.equation.split('，').map(s => s === '□' ? null : Number(s));
      const blank = seq.indexOf(null), i = blank < 2 ? 2 : 0;
      const x = seq[i], y = seq[i + 1], from = seq[blank ? blank - 1 : 1];
      const sign = (left, right) => left < right ? ' ＋ ' : ' − ';
      const verb = (left, right) => left < right ? '加' : '减';
      const slots = (n, prev, mark) => ({
        count: n / a, cut: Math.min(n, prev) / a, mark,
      });
      Object.assign(lesson, {
        seq, blank, title: '找规律', cols: Math.max(...seq, answer) / a,
      });
      step('先看挨在一起的 ' + x + ' 和 ' + y + '。', product(x / a), slots(x, x, [i, i + 1]));
      step('每次' + verb(x, y) + ' ' + a + '，正好相差一组。', x + sign(x, y) + a + ' = ' + y,
        slots(y, x, [i, i + 1]));
      step((blank ? '从 ' : '倒着找，从 ') + from + ' ' + verb(from, answer) + ' ' + a + '。',
        from + sign(from, answer) + a + ' = □', slots(from, from, [blank || 1, blank]));
      step('所以空格里填 ' + answer + '。', from + sign(from, answer) + a + ' = ' + answer,
        slots(answer, from, [blank]));
      return lesson;
    }

    if (kind === 'missing' || machine === 8) {
      if (machine === 8) lesson.cols++;
      lesson.title = a + ' × □ = ' + total;
      step('先数总数，有 ' + total + ' ' + things + '。', '一共 ' + total + ' ' + unit, { loose: true });
      step(first + '先圈出一' + group + '。', '每' + group + ' ' + a + ' ' + unit, { focus: [0, 1] });
      step('每次加 ' + a + '，数到 ' + total + ' 就停。', '每次加 ' + a, { sums: true });
      step((machine === 8 ? '空车不算。' : '') + '正好 ' + b + ' ' + group + '，方框里填 ' + b + '。',
        product(b), { sums: true });
      return lesson;
    }

    if (kind === 'memory') lesson.cards = q.options.slice();
    if (advanced && b >= 15) {
      const extra = 20 - b;
      lesson.cols = 20;
      step('每列 ' + a + ' 颗，离 20 列还差 ' + extra + ' 列。', b + ' ＋ ' + extra + ' = 20', { cut: b });
      step('先补到 20 列，每行有两个十。', product(20), { cut: b, count: 20, split: true });
      step('刚才多补了 ' + extra + ' 列，要拿走 ' + a * extra + ' 颗。', product(extra),
        { cut: b, count: 20, focus: [b, 20], split: true, subtract: true });
      step('从 ' + 20 * a + ' 里减去 ' + a * extra + '，剩下 ' + total + ' 颗。',
        20 * a + ' − ' + a * extra + ' = ' + total, { cut: b });
      return lesson;
    }

    const hidden = machine === 9 ? 2 : Number(story.match(/遮住\s*(\d+)/)?.[1]);
    const left = Number(story.match(/左边\s*(\d+)/)?.[1]);
    if (hidden) {
      const n = b + hidden, action = machine === 9 ? '关掉' : '遮住';
      lesson.cols = n;
      step(first + '原来有 ' + n + ' ' + group + '。', product(n), { count: n, cut: b });
      step(action + ' ' + hidden + ' ' + group + '，就是少了 ' + a * hidden + ' ' + unit + '。', product(hidden),
        { count: n, cut: b, focus: [b, n], split: true, subtract: true });
      step('还能看见 ' + b + ' ' + group + '。', n + ' − ' + hidden + ' = ' + b);
      step('剩下 ' + total + ' ' + things + '。', product(b));
      return lesson;
    }
    if (story.includes('每组 3 ')) {
      step(first + '每组有 3 ' + group + '。', '每组 3 ' + group, { focus: [0, 3], thirds: true });
      step('3 组一共是 9 ' + group + '。', '3 × 3 = 9', { thirds: true });
      step('每组有 ' + 3 * a + ' ' + things + '。', product(3), { focus: [0, 3], thirds: true });
      step('把三组加起来，' + all, product(b), { thirds: true });
      return lesson;
    }

    // 王子偏爱分成两半，龙王和狮王在大数时也可以从五组接着数。
    const half = Math.floor(b / 2);
    const base = advanced ? half : b > 5 ? (['rex', 'king'].includes(pet.id) ? 5 : half) : Math.ceil(b / 2);
    const l = (machine === 7 && q.move === 7 ? 7 : model?.[3]) || left || base, r = b - l;
    const pairs = split(l, r);
    const setup = left ? '左边 ' + l + ' ' + group + '，右边 ' + r + ' ' + group + '。' :
      advanced ? '把 ' + b + ' 列分成 ' + l + ' 列和 ' + r + ' 列。' :
      model?.[4] || first + '一共有 ' + b + ' ' + group + '。';
    if (lesson.cards) step('先看三张牌，记住数字的位置。', '记住左、中、右', { cards: 'show' });
    step(setup, r ? pairs : '只有 1 ' + group, { cut: l, split: !!left });
    if (left) step('左右合起来有 ' + b + ' ' + group + '。', l + ' ＋ ' + r + ' = ' + b, { cut: l, split: true });
    if (r) {
      step('先看 ' + l + ' ' + group + '，有 ' + a * l + ' ' + things + '。', product(l),
        { cut: l, focus: [0, l], split: true });
      step('另 ' + r + ' ' + group + '，有 ' + a * r + ' ' + things + '。', product(r),
        { cut: l, focus: [l, b], split: true });
    }
    step(!r ? first + '只有这一' + group + '。' : '合起来，' + all,
      r ? a * l + ' ＋ ' + a * r + ' = ' + total : product(1), { cut: l, split: !!r });
    if (lesson.cards) {
      const pos = lesson.cards.indexOf(answer);
      step(answer + ' 在' + ['左边', '中间', '右边'][pos] + '，翻开第 ' + (pos + 1) + ' 张牌。', product(b),
        { cards: 'reveal', cut: l, split: !!r });
    }
    return lesson;
  }

  const paths = {
    prev: 'm15 5-7 7 7 7', next: 'm9 5 7 7-7 7', pause: 'M8 5v14 M16 5v14',
    play: 'M7 4v16l12-8Z', replay: 'M4 5v6h6M4 11a8 8 0 1 1 2 7',
    skip: 'm4 6 7 6-7 6m9-12 7 6-7 6', continue: 'M4 12h16m-7-7 7 7-7 7',
  };
  const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" ' +
    'stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="' + paths[name] + '"/></svg>';
  const control = (name, text) => '<button type="button" data-spirit="' + name + '" aria-label="' + text + '">' +
    icon(name) + '<span>' + text + '</span></button>';

  function open({ root, q, pet, reduced, art, sound, speak, done, revealed, continueLabel = '继续冒险' }) {
    const { title, question, answer, steps, cols, size, group, cards, seq, blank } = plan(q, pet);
    const last = steps.length - 1;
    const lab = document.createElement('section');
    lab.className = 'spiritlab' + (reduced ? ' sp-still' : '');
    lab.setAttribute('aria-label', pet.name + '讲题');
    lab.setAttribute('role', 'dialog');
    lab.setAttribute('aria-modal', 'true');
    lab.dataset.kind = q.kind;
    lab.style.setProperty('--sp-star', 'url("' + art('star') + '")');
    lab.style.setProperty('--sp-cols', cols);
    lab.style.setProperty('--sp-size', size);
    const stars = times(size, () => '<i class="sp-star"></i>');
    const columns = times(cols, i => '<div class="sp-column" style="--sp-index:' + i + '">' +
      stars + '<small>' + (i + 1) * size + '</small></div>');
    lab.innerHTML = `
      <img class="sp-night" alt="">
      <div class="sp-lesson">
        <div class="sp-guide">
          <div class="sp-pet"><img alt=""><b></b></div>
          <div class="sp-message" role="status" aria-atomic="true"></div>
          <div class="sp-progress"><b></b><div>${times(steps.length, () => '<i></i>')}</div></div>
        </div>
        <div class="sp-book">
          <div class="sp-scene">
            <div class="sp-track" aria-hidden="true">${times((cards || seq || []).length, () => '<b></b>')}</div>
            <div class="sp-space" role="img">${columns}</div>
            <button type="button" data-spirit="count"><b></b><span>点我数一数</span></button>
          </div>
          <div class="sp-notes">
            <div class="sp-title"></div>
            <div class="sp-question"></div>
            <div class="sp-work"></div>
          </div>
        </div>
        <div class="sp-controls">
          ${control('prev', '上一步')}${control('pause', '暂停')}${control('next', '下一步')}
          ${control('replay', '重播')}${control('skip', '跳到结果')}${control('continue', '继续冒险')}
        </div>
      </div>`;
    const find = selector => lab.querySelector(selector);
    const btn = key => find('[data-spirit="' + key + '"]');
    const groups = [...lab.querySelectorAll('.sp-column')];
    const slots = [...lab.querySelectorAll('.sp-track b')];
    const dots = [...lab.querySelectorAll('.sp-progress i')];
    find('.sp-night').src = art('night');
    find('.sp-pet img').src = pet.src;
    find('.sp-pet b').textContent = pet.name;
    find('.sp-question').textContent = question;
    find('.sp-track').classList.toggle('sp-cards', !!cards);
    find('.sp-space').classList.toggle('sp-rows', group === '排' || group === '层');
    find('.sp-space').classList.toggle('sp-layers', group === '层');
    btn('continue').setAttribute('aria-label', continueLabel);
    btn('continue').querySelector('span').textContent = continueLabel;
    root.append(lab);

    let timer, index = 0, counted = 0, paused = false, closed = false;
    function draw() {
      const s = steps[index];
      const space = find('.sp-space');
      space.classList.toggle('sp-loose', !!s.loose && !counted);
      space.classList.toggle('sp-sums', !!s.sums);
      const n = counted || s.count;
      space.setAttribute('aria-label', (s.loose && !counted ? '一共 ' + n * size + ' 颗星' :
        n + ' ' + group + '，每' + group + ' ' + size + ' 颗星'));
      groups.forEach((el, i) => {
        const lit = !s.focus || (i >= s.focus[0] && i < s.focus[1]);
        const part = i >= s.cut || (s.thirds && i >= 3 && i < 6);
        el.classList.toggle('sp-split', (!!s.split && i === s.cut) || (!!s.thirds && (i === 3 || i === 6)));
        el.classList.toggle('sp-teal', !!part);
        el.classList.toggle('sp-leave', !!s.subtract && part);
        el.classList.toggle('sp-gone', i >= s.count);
        el.classList.toggle('sp-faint', counted ? i >= counted : !lit);
        el.classList.toggle('sp-light', counted ? i === counted - 1 : (s.sums || (!!s.focus && lit)));
      });
      const count = counted ? '数到第 ' + n + ' ' + group + '，共 ' + n * size + ' 颗星' :
        s.loose ? '一共 ' + n * size + ' 颗星' :
        s.thirds ? '3 组，每组 3 ' + group :
        s.split ? s.cut + ' ' + group + ' 和 ' + (n - s.cut) + ' ' + group :
        n + ' ' + group + '，每' + group + ' ' + size + ' 颗星';
      btn('count').querySelector('b').textContent = count;
      btn('count').querySelector('span').textContent = counted ? (counted === s.count ? '数完啦' : '接着数') : '点我数一数';
    }
    function schedule() {
      clearTimeout(timer);
      if (closed || document.hidden || index === last || paused) return;
      const length = steps[index].say.replace(/\s/g, '').length;
      timer = setTimeout(() => show(index + 1), Math.max(2850, length * (speak ? 245 : 135) + 600));
    }
    function playback(value) {
      paused = value;
      const label = value ? '播放' : '暂停';
      btn('pause').setAttribute('aria-label', label);
      btn('pause').innerHTML = icon(value ? 'play' : 'pause') + '<span>' + label + '</span>';
      lab.classList.toggle('sp-paused', value || document.hidden);
      schedule();
    }
    function show(to) {
      if (closed || to < 0 || to > last) return;
      const wasFocused = lab.contains(document.activeElement);
      index = to;
      counted = 0;
      const s = steps[index], final = index === last;
      lab.dataset.step = index;
      lab.dataset.phase = final ? 'result' : index ? 'work' : 'intro';
      if (pet.id === 'prince' && window.SpiritArt) {
        find('.sp-pet img').src = final ? window.SpiritArt.prince('happy') :
          index ? pet.src : window.SpiritArt.prince('think');
      }
      find('.sp-message').textContent = s.say;
      find('.sp-progress b').textContent = (index + 1) + ' / ' + steps.length;
      dots.forEach((el, i) => el.classList.toggle('sp-on', i <= index));
      const heading = find('.sp-title');
      heading.textContent = final ? '' : title;
      if (final) {
        const [before, after] = (seq ? '答案 □' : title).split('□');
        const result = document.createElement('mark');
        result.textContent = answer;
        heading.append(before, result, after);
        revealed?.();
      }
      const work = find('.sp-work');
      work.replaceChildren();
      const lines = steps.slice(0, index + 1).filter(line => !final || !line.math.includes('□'));
      for (const line of lines.slice(-3)) {
        const row = document.createElement('b');
        row.textContent = line.math;
        work.append(row);
      }
      slots.forEach((el, i) => {
        if (cards) {
          el.textContent = s.cards ? cards[i] : '?';
          el.dataset.place = i + 1;
        } else el.textContent = seq[i] ?? (final ? answer : '□');
        el.classList.toggle('sp-mark', !final && !!s.mark?.includes(i));
        el.classList.toggle('sp-correct', final && (cards ? cards[i] === answer : i === blank));
      });
      draw();
      btn('skip').hidden = final;
      btn('continue').hidden = !final;
      btn('prev').disabled = !index;
      btn('pause').disabled = btn('next').disabled = final;
      if (wasFocused && (final || document.activeElement?.disabled || document.activeElement?.hidden ||
          !lab.contains(document.activeElement))) btn(final ? 'continue' : 'next').focus({ preventScroll: true });
      schedule();
      if (document.hidden) return;
      if (index) sound?.(final ? 'starlight' : 'star');
      speak?.(s.say);
    }
    function presence() {
      lab.classList.toggle('sp-paused', paused || document.hidden);
      schedule();
    }
    function destroy() {
      closed = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', presence);
      lab.removeEventListener('click', click);
      lab.removeEventListener('keydown', key);
      lab.remove();
    }
    function click(e) {
      e.stopPropagation();
      const node = e.target.closest('[data-spirit]');
      if (!node || closed || node.disabled || node.hidden) return;
      const action = node.dataset.spirit;
      if (action === 'continue' && index === last) {
        destroy();
        done();
      } else if (action === 'replay') {
        playback(false);
        show(0);
      } else if (action === 'skip') show(last);
      else if (action === 'pause') playback(!paused);
      else if (action === 'count') {
        playback(true);
        counted = counted % steps[index].count + 1;
        draw();
        sound?.('star');
        speak?.(String(counted * size));
      } else if (action === 'prev' || action === 'next') {
        playback(true);
        show(index + (action === 'next' ? 1 : -1));
      }
    }
    function key(e) {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key) && !(e.repeat && ['Enter', ' '].includes(e.key))) return;
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) btn(e.key === 'ArrowLeft' ? 'prev' : 'next').click();
    }
    document.addEventListener('visibilitychange', presence);
    lab.addEventListener('click', click);
    lab.addEventListener('keydown', key);
    show(0);
    btn('pause').focus({ preventScroll: true });
    return { destroy };
  }

  window.SproutSpiritLab = Object.freeze({ open, plan });
})();
