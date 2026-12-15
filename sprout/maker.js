// 亲子造桥只保存桥的样子。每轮的题面、试答和出题人都留在当前页面。
(() => {
  'use strict';
  const scenes = ['field', 'dusk', 'night'];
  const skies = ['晴空', '晚霞', '星夜'];
  const modes = ['猜总数', '猜每块', '猜几块'];
  const source = name => window.sproutArt?.[name] || 'assets/' + name + '.webp';
  const art = (name, cls = '') => '<img class="' + cls + '" src="' + source(name) + '" alt="" draggable="false">';
  const button = (id, text, cls = '', attrs = '') =>
    '<button type="button" data-mk="' + id + '" class="mk-key ' + cls + '" ' + attrs + '>' + text + '</button>';
  const times = (n, fn) => Array.from({length:n}, (_, i) => fn(i)).join('');

  function mount(root, { draft, saveDraft, exit, reduced = false, muted = false, mute, speak, tick, touch } = {}) {
    const value = (key, min, max, fallback) => {
      const v = draft?.[key];
      return Number.isInteger(v) && v >= min && v <= max ? v : fallback;
    };
    const plan = {
      count: value('count', 1, 9, 4), size: value('size', 1, 9, 3),
      scene: value('scene', 0, 2, 0), mode: value('mode', 0, 2, 0),
    };
    const q = selector => root.querySelector(selector);
    const play = name => window.SproutSound.play(name);
    const names = ['六六', '爸爸'];
    let author = 0, phase = 'build', input = '', retry = false, position = 10;
    const answer = () => [plan.count * plan.size, plan.size, plan.count][plan.mode];
    function question() {
      const {count, size, mode} = plan;
      return [
        count + ' 块桥板，每块放 ' + size + ' 颗星，一共几颗？',
        count * size + ' 颗星平分到 ' + count + ' 块桥板，每块几颗？',
        count * size + ' 颗星，每块放 ' + size + ' 颗，能铺几块？',
      ][mode];
    }
    function formula(hide = false) {
      const {size, count, mode} = plan;
      const parts = [size * count, size, count];
      if (hide) parts[mode] = '<b class="mk-input" aria-live="polite">?</b>';
      return parts[1] + ' × ' + parts[2] + (hide ? ' <span class="mk-sign">=</span> ' : ' = ') + parts[0];
    }
    function stepper(key, label) {
      const val = plan[key];
      const change = (step, symbol, disabled) => button(key + step, symbol, 'mk-adjust',
        'aria-label="' + (step === '+' ? '增加' : '减少') + label + '"' + (disabled ? ' disabled' : ''));
      return '<div class="mk-step"><span>' + label + '</span>' + change('-', '−', val === 1) +
        '<b aria-live="polite">' + val + '</b>' + change('+', '＋', val === 9) + '</div>';
    }
    function editor() {
      return '<div class="mk-console"><div class="mk-tuners">' +
        stepper('count', '桥板数') + stepper('size', '每块星数') +
        button('sky', art(scenes[plan.scene]) + skies[plan.scene] + ' ↻', 'mk-sky-pick', 'aria-label="换风景"') +
        '</div><div class="mk-options"><div class="mk-modes" role="group" aria-label="选择出题方式">' +
        modes.map((s, i) => button('mode' + i, s, '', 'aria-pressed="' + (i === plan.mode) + '"')).join('') +
        '</div>' + button('send', '考考' + names[1 - author] + ' ›', 'mk-gold') + '</div></div>';
    }
    function bridge() {
      const {count, size} = plan;
      const values = times(count, i => {
        const n = (i + 1) * size;
        const stars = times(size, () => '<i></i>');
        return '<button type="button" data-mk="plank' + i + '" class="mk-plank" aria-label="跳到第 ' + (i + 1) +
          ' 块，共 ' + n + ' 颗星"><span>' + stars + '</span><b>' + n + '</b></button>';
      });
      const cols = size === 4 ? 2 : Math.min(3, size);
      return '<div class="mk-track" style="--cols:' + cols + ';--num:' + count + '">' + values + '</div>';
    }
    function keypad() {
      return '<div class="mk-console mk-console-solve"><p class="mk-call" role="status">点数字，再点「过桥」。</p>' +
        '<div class="mk-pad">' + times(10, i => button('n' + ((i + 1) % 10), String((i + 1) % 10))) +
        button('erase', '退格') + button('submit', '过桥', 'mk-gold') + '</div></div>';
    }
    // 错后复现刚才的铺法。展示七颗星时，桥面会分成 3、3、1 和一个空位。
    function tryBridge(n) {
      const {count,size,mode} = plan;
      const columns = mode === 2 ? n : count;
      const slots = mode === 1 ? n : size;
      const available = mode === 0 ? n : size * count;
      let planks = '';
      for (let i = 0; i < columns; i++) {
        const lit = Math.max(0,Math.min(slots,available - i * slots));
        const fill = mode === 0 && available === i*slots + lit && lit < slots;
        const stars = times(slots, j => '<i class="' + (j < lit ? 'lit' : 'empty') + '"></i>');
        planks += button('fill','<span>' + stars + '</span><b>' + lit + '</b>',
          'mk-plank' + (fill ? ' next-star' : ''), 'aria-label="第 ' + (i+1) + ' 块，铺了 ' + lit + ' 颗' +
          (fill ? '，点一下添一颗"' : '" disabled'));
      }
      const target = q('.mk-mystery,.mk-trial');
      target.outerHTML = '<div class="mk-track mk-trial" style="--cols:' +
        (slots === 4 ? 2 : Math.min(slots,3)) + ';--num:' + columns + '">' + planks + '</div>';
    }
    function playfield() {
      const won = phase === 'won', asking = phase === 'answer';
      const caption = won ? names[1 - author] + '答对啦！小芽过桥了！' : asking ? question().replace('，', '，<br>') :
        '点桥板，带小芽跳过去！';
      const html = '<div class="mk-speech"><p>' + caption + '</p><strong>' + formula(asking) + '</strong></div>' +
        '<div class="mk-side mk-left">' + art('meadow') + '</div><div class="mk-side mk-right">' + art('meadow') + '</div>' +
        art(won ? 'kidjump' : 'kididle', 'mk-kid') + '<div class="mk-bunny">' + art('idle') + '</div>' +
        (asking ? '<div class="mk-mystery">' + art('cloud') + '<b>?</b></div>' : bridge());
      if (asking) return html + keypad();
      if (!won) return html + editor();
      return html + '<div class="mk-complete"><p>' + plan.count + ' 块，每块 ' + plan.size +
        ' 颗，正好 ' + plan.size * plan.count + ' 颗！</p><div>' +
        button('again', '再搭一座') + button('swap', '换' + names[1 - author] + '出题') +
        button('reverse', '反过来考', 'mk-gold') + '</div></div>';
    }
    function handoff() {
      return '<div class="mk-handoff">' + art('chest') + '<h2>把屏幕交给' + names[1 - author] + '</h2>' +
        '<p>' + names[author] + '的题目藏在宝箱里啦！</p>' +
        button('ready', '我是' + names[1 - author] + '，打开宝箱', 'mk-gold') +
        button('edit', '再改一改', 'mk-revise') + '</div>';
    }
    function show(next = phase) {
      tick?.();
      const focused = document.activeElement?.dataset.mk;
      const keep = phase === next;
      phase = next;
      position = 10;
      root.dataset.phase = phase;
      touch?.();
      const title = ['build', 'pass'].includes(phase) ? names[author] + '造星桥' : names[1 - author] + '来挑战';
      // 交接时撤下整座桥和算式，答题时仅出现题目中已知的两个数。
      q('.mk-heading').textContent = title;
      q('.mk-wall').src = source(scenes[plan.scene]);
      q('.mk-stage').innerHTML = phase === 'pass' ? handoff() : playfield();
      const target = keep && focused && q('[data-mk="' + focused + '"]');
      if (target && !target.disabled) target.focus({preventScroll:true});
      else root.focus({preventScroll:true});
      if (phase === 'answer') {
        input = '';
        retry = false;
        speak?.(question());
      }
    }
    function change(id) {
      if (id === 'sky') plan.scene = (plan.scene + 1) % 3;
      else if (id.startsWith('mode')) plan.mode = +id.slice(-1);
      else {
        const key = id.slice(0, -1);
        plan[key] = Math.min(9, Math.max(1, plan[key] + (id.endsWith('+') ? 1 : -1)));
      }
      saveDraft?.({...plan});
      play('star');
      show();
    }
    function hop(i) {
      const end = i === plan.count ? 81 : 18 + 64 * (i + 0.5) / plan.count;
      const bunny = q('.mk-bunny');
      const picture = q('.mk-bunny img');
      const from = position;
      position = end;
      bunny.getAnimations().forEach(a => a.cancel());
      bunny.style.left = end + '%';
      if (reduced) return;
      const stops = [];
      const step = 64 / plan.count;
      for (let x = 18 + 0.5 * step; x < 82; x += step) {
        if (x > Math.min(from, end) && x < Math.max(from, end)) stops.push(x);
      }
      if (from > end) stops.reverse();
      const points = [from, ...stops, end];
      const frames = [];
      picture.src = source('jump');
      for (let k = 1; k < points.length; k++) {
        for (let j = 0; j < 12; j++) {
          const t = j / 12;
          frames.push({ left: (points[k - 1] * (1 - t) + points[k] * t) + '%',
            transform: 'translate(-50%,' + (-128 * t * (1 - t)) + '%)' });
        }
      }
      frames.push({left:end + '%',transform:'translateX(-50%)'});
      const animation = bunny.animate(frames, {duration: Math.min(1780, (points.length - 1) * 255)});
      animation.onfinish = () => { if (phase !== 'won') picture.src = source('idle'); };
    }
    function reveal() {
      show('won');
      play('win');
      speak?.(formula());
      hop(plan.count);
      if (reduced) return;
      const ribbons = document.createElement('div');
      ribbons.className = 'mk-confetti';
      ribbons.innerHTML = times(20, i => '<i style="left:' + (2 + i * 5) + '%;animation-delay:' + (i * 7 % 17) * 0.04 + 's"></i>');
      q('.mk-stage').append(ribbons);
    }
    function explain(n) {
      const { count, size, mode } = plan;
      const total = count * size;
      if (mode === 0) {
        if (n > total) return '桥铺满啦，多了 ' + (n - total) + ' 颗。减去多的试试！';
        const whole = Math.floor(n / size);
        return '铺满 ' + whole + ' 块' + (n%size ? '，还有 ' + n%size + ' 颗' : '') + '。点金边的桥板添星星！';
      }
      const trial = n * (mode === 1 ? count : size);
      return (mode === 1 ? '每块放 ' + n + ' 颗' : '铺 ' + n + ' 块') + '要 ' + trial + ' 颗，' +
        (trial > total ? '缺 ' : '还剩 ') + Math.abs(total - trial) + ' 颗。';
    }
    function attempt(id) {
      const call = q('.mk-call');
      if (id === 'fill') {
        const n = Number(input) + 1;
        input = String(n);
        q('.mk-input').textContent = input;
        retry = false;
        tryBridge(n);
        play('star');
        q('.mk-sign').textContent = n === answer() ? '=' : '≠';
        call.textContent = n === answer() ? '正好铺满啦，点「过桥」试一试！' : '现在有 ' + n + ' 颗，点金边的桥板继续添。';
        return;
      }
      if (id === 'submit') {
        if (!input) {
          call.textContent = '先点数字，写下答案。';
          return;
        }
        if (+input === answer()) return reveal();
        tryBridge(+input);
        q('.mk-sign').textContent = '≠';
        retry = true;
        call.textContent = explain(+input);
        play('retry');
        speak?.(call.textContent);
        return;
      }
      if (id === 'erase') {
        input = input.slice(0, -1);
        call.textContent = '点数字，再点「过桥」。';
      }
      else {
        const digit = id.slice(1);
        if (retry || plan.mode !== 0 || input.length === 2) input = '';
        if (!input && digit === '0') {
          call.textContent = '从 1 开始选吧。';
        } else {
          input += digit;
          call.textContent = plan.mode ? '选好了就点「过桥」。' : '可以输入一位或两位数。';
        }
      }
      retry = false;
      if (q('.mk-trial')) q('.mk-trial').outerHTML = '<div class="mk-mystery">' + art('cloud') + '<b>?</b></div>';
      q('.mk-sign').textContent = '=';
      q('.mk-input').textContent = input || '?';
      play('click');
    }
    function press(id) {
      if (id === 'exit') return exit();
      if (id === 'mute') {
        muted = !muted;
        mute?.(muted);
        q('[data-mk="mute"]').textContent = muted ? '已静音' : '声音开';
        return;
      }
      if ((phase === 'build' || phase === 'won') && id.startsWith('plank')) {
        const i = +id.slice(5);
        play('jump');
        hop(i);
        q('.mk-speech strong').textContent = plan.size + ' × ' + (i + 1) + ' = ' + plan.size * (i + 1);
        q('.mk-speech p').textContent = '前 ' + (i + 1) + ' 块，一共 ' + plan.size * (i + 1) + ' 颗星。';
      } else if (phase === 'build' && id === 'send') {
        play('flip');
        show('pass');
      } else if (phase === 'build') change(id);
      else if (phase === 'pass') {
        play('click');
        show(id === 'ready' ? 'answer' : 'build');
      } else if (phase === 'answer') attempt(id);
      else if (phase === 'won') {
        if (id === 'swap' || id === 'reverse') author = 1 - author;
        play('click');
        if (id === 'reverse') {
          plan.mode = [2,0,1][plan.mode];
          saveDraft?.({...plan});
          return show('pass');
        }
        show('build');
      }
    }
    root.tabIndex = -1;
    root.style.setProperty('--mk-star', 'url("' + source('star') + '")');
    root.innerHTML = art('field', 'mk-wall') + '<header class="mk-header">' + button('exit', '‹ 返回') +
      '<h1 class="mk-heading"></h1>' + button('mute', muted ? '已静音' : '声音开') +
      '</header><div class="mk-stage"></div>';
    root.addEventListener('click', event => {
      const target = event.target.closest('[data-mk]');
      if (target && !target.disabled) press(target.dataset.mk);
    });
    root.addEventListener('keydown', event => {
      if (phase !== 'answer' || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const key = event.key;
      if (/^[0-9]$/.test(key)) press('n' + key);
      else if (key === 'Backspace' || key === 'Delete') press('erase');
      else if (key === 'Enter' && (!event.target.closest('button') || event.target.closest('.mk-pad'))) press('submit');
      else return;
      event.preventDefault();
    });
    show();
  }
  window.BridgeMaker = { mount };
})();
