// 星桥救援。动手试排不写入口诀熟练度，独立试玩和游戏内用同一套规则。
(() => {
  'use strict';
  const tasks = [
    { count: 4, size: 3, start: 0, title: '帮小芽过河', ask: '每块桥板要 3 颗星，4 块要几颗？', choices: [7, 12, 9] },
    { count: 5, size: 3, start: 4, title: '河面变宽了', ask: '再加 1 块，每块还是 3 颗。现在一共要几颗？', choices: [15, 13, 18] },
    { count: 3, size: 5, start: 0, title: '换个搭法', ask: '把 15 颗星平分到 3 块桥板上，每块放几颗？' },
  ];
  const src = name => window.sproutArt?.[name] || 'assets/' + name + '.webp';
  const img = (name, cls = '') => '<img class="' + cls + '" src="' + src(name) + '" alt="" draggable="false">';
  function mount(root, { start = 0, exit, checkpoint, reduced = false, speak, mute, muted = false, mission, openMaker, tick, touch } = {}) {
    const sound = window.SproutSound;
    let stage = [0, 1, 2].includes(start) ? start : 0;
    let task, amount, solved, tries, order;
    root.classList.add('star-bridge');
    const el = selector => root.querySelector(selector);
    const action = (id, label, cls = '') =>
      '<button type="button" class="br-key ' + cls + '" data-bridge="' + id + '">' + label + '</button>';
    const mutedLabel = () => muted ? '已静音' : '声音开';
    const makerButton = action('maker', '造桥考爸爸', 'br-mini br-go');
    const left = openMaker ? makerButton : action(exit ? 'back' : 'reset', exit ? '‹ 返回' : '↻ 重来', 'br-mini');
    const volume = action('mute', mutedLabel(), 'br-mini');
    const right = openMaker ? '<div class="br-tools">' + action('reset', '↻ 重来', 'br-mini') + volume + '</div>' : volume;
    root.innerHTML = img('field', 'br-sky') +
      '<div class="br-scene"><div class="br-head">' +
      left + '<div class="br-route"></div>' + right +
      '</div><div class="br-task"></div>' +
      '<div class="br-bank br-west">' + img('meadow') + '</div><div class="br-bank br-east">' + img('meadow') + '</div>' +
      '<div class="br-boards"></div>' + img('kididle', 'br-kid') +
      '<div class="br-bunny">' + img('idle') + '</div>' +
      '<div class="br-deck"><div class="br-feedback" role="status"></div><div class="br-controls"></div></div></div>';
    const deck = el('.br-controls');
    const rabbit = el('.br-bunny');
    function notify(text) {
      el('.br-feedback').textContent = text;
    }
    function renderTiles() {
      const split = !task.choices;
      const plates = el('.br-boards');
      const max = split ? 5 : task.size;
      const boards = [];
      for (let i = 0; i < task.count; i++) {
        const n = split ? amount : Math.min(task.size, Math.max(0, amount - i * task.size));
        const on = n === max;
        const stars = Array.from({ length: max }, (_, j) => img('star', j < n ? 'lit' : '')).join('');
        const value = split ? (n || '?') : on ? (i + 1) * task.size : n ? amount : '?';
        const hint = solved ? '' : split ? '，每块加一颗' : '，数到这里';
        boards.push('<button type="button" class="br-plank ' + (on ? 'ready' : '') + '" data-bridge="tile' + i +
          '" aria-label="第 ' + (i + 1) + ' 块有 ' + n + ' 颗星' + hint + '"' +
          (solved || (split && on) ? ' disabled' : '') + '><span class="br-stars">' + stars +
          '</span><b>' + value + '</b></button>');
      }
      plates.classList.toggle('br-split', split);
      plates.innerHTML = boards.join('');
      if (!solved && !split) {
        const ready = Math.floor(amount / task.size);
        rabbit.style.left = (ready ? 19 + 62 * (ready - 0.5) / task.count : 10) + '%';
        if (!reduced && ready) rabbit.animate([
          { transform:'translate(-50%,0)' }, {transform:'translate(-50%,-24%)'}, {transform:'translate(-50%,0)'}
        ], {duration:280, easing:'ease-out'});
      }
      const message = solved ? (stage === 2 ? '5 组 3 颗和 3 组 5 颗，都是 15 颗！' :
        task.count + ' 块桥板，每块 ' + task.size + ' 颗，一共 ' + task.count * task.size + ' 颗！') : task.ask;
      el('.br-task').innerHTML = '<h1>' + (solved ? (stage === 2 ? '小芽到家啦！' : '桥接通啦！') : task.title) +
        '</h1><p>' + message.replace('，', '，<br>') + '</p>';
    }
    function begin() {
      tick?.();
      task = tasks[stage];
      amount = task.start * task.size;
      solved = false;
      tries = new Set();
      order = task.choices?.slice();
      if (mission) {
        order = mission.options;
        tries = new Set(mission.seen.map(i => order[i]));
        amount = mission.amount;
      } else if (order) {
        for (let i = order.length - 1; i > 0; --i) {
          const j = Math.floor(Math.random() * (i + 1));
          [order[i], order[j]] = [order[j], order[i]];
        }
      }
      rabbit.getAnimations().forEach(a => a.cancel());
      rabbit.style.left = '10%';
      root.classList.remove('br-crossed');
      el('.br-bunny img').src = src('idle');
      el('.br-kid').src = src('kididle');
      el('.br-route').innerHTML = mission ? '星桥救援 <span>4 / 5</span>' : '星桥救援 <span>' + (stage + 1) + ' / 3</span>';
      el('.br-sky').src = src(['field', 'dusk', 'night'][stage]);
      root.dataset.stage = stage;
      renderTiles();
      if (order) {
        deck.innerHTML = order.map((n, i) => action('pick' + i, String(n), 'br-choice')).join('') +
          action('count', img('bulb') + '数一数', 'br-count');
        deck.querySelectorAll('.br-choice').forEach((button,i) => {
          button.dataset.key = i + 1;
          button.setAttribute('aria-label', button.textContent);
        });
        for (const n of tries) el('[data-bridge="pick' + order.indexOf(n) + '"]').disabled = true;
        notify(mission ? '直接选答案，或点桥板看提示。' :
          stage === 0 ? '点一点桥板，或直接选答案。' : '原来有 12 颗，再添一组。');
      } else {
        deck.innerHTML = action('less', '−', 'br-less') + action('more', '每块加 1 颗', 'br-add') +
          action('check', '过桥！', 'br-go');
        updateSplit();
      }
      speak?.(task.ask);
    }
    function updateSplit() {
      el('[data-bridge="less"]').disabled = !amount;
      el('[data-bridge="more"]').disabled = amount === task.size;
      const left = 15 - 3 * amount;
      notify(left ? '每块放了 ' + amount + ' 颗，还剩 ' + left + ' 颗。' : '星星分完了，试试过桥吧！');
      renderTiles();
    }
    function cross() {
      tick?.();
      solved = true;
      // 普通作答时，收起本轮求助按钮。已解锁的讲解可以免费回看。
      if (mission) el('.br-head .pet-call:not([data-known])')?.remove();
      amount = task.choices ? task.size * task.count : task.size;
      renderTiles();
      if (!mission) sound.play(stage === 2 ? 'win' : 'correct');
      el('.br-kid').src = src('kidjump');
      el('.br-bunny img').src = src('jump');
      // 每一段的落点是桥板中心，跳跃高度随抛物线变化，转屏后仍对齐桥面。
      const from = parseFloat(rabbit.style.left);
      const stops = [from, ...Array.from({ length: task.count }, (_, i) =>
          19 + 62 * (i + 0.5) / task.count).filter(x => x > from), 81];
      rabbit.style.left = '81%';
      root.classList.add('br-crossed');
      if (!reduced) {
        const frames = [];
        for (let j = 1; j < stops.length; j++) {
          for (let f = 0; f < 12; f++) {
            const t = f / 12;
            frames.push({
              left: (stops[j - 1] + t * (stops[j] - stops[j - 1])) + '%',
              transform: 'translate(-50%,' + (-4 * t * (1 - t) * 37) + '%)',
            });
          }
        }
        frames.push({ left: '81%', transform: 'translate(-50%,0)' });
        rabbit.animate(frames, { duration: (stops.length - 1) * 235, easing: 'linear' });
      }
      const equation = task.size + ' × ' + task.count + ' = ' + task.size * task.count;
      if (mission) {
        notify(equation + '　·　' + mission.prize());
        deck.innerHTML = '<button type="button" data-do="continue" class="br-key br-go">带 12 颗星去灯塔 ›</button>';
        return;
      }
      notify(equation);
      speak?.(equation);
      checkpoint?.((stage + 1) % tasks.length);
      deck.innerHTML = stage === 2
        ? action('reset', '再玩一次', 'br-go') + (exit ? action('back', '回练习场') : '')
        : action('next', '下一座桥 ›', 'br-go');
    }
    function pick(n) {
      const target = task.size * task.count;
      if (mission) mission.choose(order.indexOf(n), Math.min(n, target));
      if (n === target) return cross();
      amount = Math.min(n, target);
      tries.add(n);
      el('[data-bridge="pick' + order.indexOf(n) + '"]').disabled = true;
      renderTiles();
      notify((stage === 0 ? {
        7: '7 颗只够铺 2 块，还剩 1 颗。每块都要 3 颗哦！',
        9: '只够铺 3 块。再添一组 3 颗吧！',
      } : {
        13: '新桥板只分到 1 颗，还差 2 颗。',
        18: '多带了 1 组。把最后 3 颗拿掉试试。',
      })[n] || (n > target ? '多了 ' + (n - target) + ' 颗，再数数看！' : '还有桥板没铺满，再试一次！'));
      sound.play('retry');
    }
    function setMuted(value) {
      muted = value;
      el('[data-bridge="mute"]').textContent = mutedLabel();
    }
    function press(id) {
      if (id === 'maker') return openMaker?.();
      if (id === 'mute') {
        setMuted(!muted);
        mute?.(muted);
        return;
      }
      if (id === 'back') return exit?.();
      if (id === 'reset' || (solved && id === 'next')) {
        stage = id === 'reset' ? 0 : stage + 1;
        checkpoint?.(stage);
        sound.play('click');
        begin();
        return;
      }
      if (solved) return;
      if (id.startsWith('tile')) {
        if (!order) return press('more');
        const index = Number(id.slice(4));
        amount = (index + 1) * task.size;
        mission?.count(amount);
        renderTiles();
        notify((index + 1) + ' 组，每组 ' + task.size + ' 颗，合起来是 ' + amount + ' 颗。');
        sound.play('star');
      } else if (id.startsWith('pick') && order) {
        const n = order[Number(id.slice(-1))];
        if (n && !tries.has(n)) pick(n);
      } else if (id === 'count' && order) {
        const total = task.count * task.size;
        if (amount >= total) amount = 0;
        const before = amount;
        amount = (Math.floor(amount / task.size) + 1) * task.size;
        mission?.count(amount);
        renderTiles();
        notify(before + ' + ' + (amount - before) + ' = ' + amount +
          (amount === total ? '，桥铺满啦！选出总数。' : '，继续数一数。'));
        sound.play('star');
      } else if (!order && ['more', 'less'].includes(id)) {
        amount = Math.max(0, Math.min(task.size, amount + (id === 'more' ? 1 : -1)));
        updateSplit();
        sound.play(id === 'more' ? 'star' : 'back');
      } else if (!order && id === 'check') {
        if (amount === task.size) return cross();
        notify('还剩 ' + (15 - 3 * amount) + ' 颗，每块再放 1 颗试试！');
        sound.play('hint');
      }
    }
    // 桥板之间的窄缝也归最近的桥板，避免鼠标按在边界没有反应。
    root.addEventListener('click', e => {
      if (!solved && e.target === el('.br-boards')) {
        const r = e.target.getBoundingClientRect();
        press('tile' + Math.max(0, Math.min(task.count - 1, Math.floor((e.clientX - r.left) * task.count / r.width))));
        return;
      }
      const button = e.target.closest('[data-bridge]');
      if (button && !button.disabled) press(button.dataset.bridge);
    });
    begin();
    if (mission?.solved) cross();
    touch?.();
    return {setMuted};
  }
  window.StarBridge = { mount };
})();
