// 小芽替孩子演示。整次观看（包括重播）只在按下「继续冒险」时结束。
(() => {
  'use strict';
  const icons = {
    skip: 'm4 6 7 6-7 6m9-12 7 6-7 6',
    replay: 'M4 5v6h6M4 11a8 8 0 1 1 2 7',
    continue: 'M4 12h16m-7-7 7 7-7 7',
    prev: 'm15 5-7 7 7 7',
    next: 'm9 5 7 7-7 7',
  };
  const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-linejoin="round" stroke-linecap="round" stroke-width="3"><path d="${icons[name]}"/></svg>`;

  // 刀口只能落在相邻两列之间。左右都可以凑十，整十的星阵也能自由分。
  function split(a, b, at) {
    const left = Math.max(1, Math.min(b - 1, Math.round(at)));
    const right = b - left;
    return { left, right, amber: a * left, mint: a * right, ten: left === 10 || right === 10 };
  }

  function open({ root, a, b, reduced, art, sound, speak, done, report, crossing, canBridge, autoBridge, pendingBridge, directCut = false, continueLabel = '继续冒险' }) {
    const extra = b - 10;
    const tens = a * 10, ones = a * extra, total = a * b;
    const expression = `${a} × ${b}`;
    const lab = document.createElement('section');
    lab.className = 'starlab';
    lab.tabIndex = -1;
    lab.setAttribute('aria-label', '小芽的星星演示');
    lab.classList.toggle('lab-still', !!reduced);
    lab.classList.toggle('lab-whole', !extra);
    lab.style.setProperty('--lab-star', `url("${art('star')}")`);
    lab.style.setProperty('--lab-rows', a);
    lab.style.setProperty('--lab-cols', b);

    // 每一列从头到尾都是同一批星星。拆开后移动整组，方便跟着看。
    const column = Array.from({ length: a }, (_, i) =>
      `<i class="lab-star" style="--row:${i}"></i>`).join('');
    function group(cls, n, start) {
      const columns = Array.from({ length: n }, (_, i) =>
        `<div class="lab-col" style="--col:${i + start};--order:${i}">${column}</div>`).join('');
      return `<div class="lab-group ${cls}">${columns}<span class="lab-label">${n} 列</span></div>`;
    }
    const guide = extra
      ? `<div class="lab-split"><span class="lab-amber">10 列</span> + <span class="lab-mint">${extra} 列</span></div>`
      : `<div class="lab-split"><span class="lab-amber">每列 ${a} 颗</span></div>`;
    const steps = extra ? `
      <div class="lab-line lab-amber"><span>10 列</span><b>${a} × 10 = ${tens}</b></div>
      <div class="lab-line lab-mint"><span>${extra} 列</span><b>${a} × ${extra} = ${ones}</b></div>
      <div class="lab-sum"><b class="lab-amber">${tens}</b> + <b class="lab-mint">${ones}</b> = ${total}</div>`
      : `<div class="lab-rows">${a} 行，每行 10 颗</div>
         <div class="lab-sum">${a} 个十是 ${total}</div>`;
    lab.innerHTML = `
      <img class="lab-sky" alt="">
      <div class="lab-lesson">
        <div class="lab-coach"><img alt=""><span role="status" aria-atomic="true"></span></div>
        <div class="lab-book">
          <div class="lab-board" role="img" aria-label="每列 ${a} 颗星，一共 ${b} 列">
            <div class="lab-grid">
              ${group('lab-ten', 10, 0)}${extra ? group('lab-rest', extra, 10) : ''}
              <span class="lab-all">${b} 列</span>
            </div>
          </div>
          <div class="lab-notes">
            <strong class="lab-product">${expression}</strong>
            <div class="lab-math">${guide}${steps}</div>
            <div class="lab-choices" role="group" aria-label="选一选"></div>
            <div class="lab-actions">
              <button type="button" data-lab="slice"><img alt="">我来切一刀</button>
              <button type="button" data-lab="try">我来试试</button>
              <button type="button" data-lab="watch">继续看演示</button>
              <button type="button" data-lab="skip">跳到结果 ${icon('skip')}</button>
              <button type="button" data-lab="replay" title="重播" aria-label="重播">${icon('replay')}</button>
              <button type="button" data-lab="continue"><span></span> ${icon('continue')}</button>
            </div>
          </div>
        </div>
      </div>`;
    const find = selector => lab.querySelector(selector);
    find('.lab-sky').src = art('field');
    find('.lab-coach img').src = art('fly');
    find('[data-lab="slice"] img').src = art('gear5');
    find('[data-lab="continue"] span').textContent = continueLabel;
    root.append(lab);
    const phases = [
      ['intro', `每列 ${a} 颗星，排成 ${b} 列。`],
      ['tens', extra ? `先看 10 列，有 ${tens} 颗。` : '横着看，每行正好 10 颗！'],
    ];
    if (extra) phases.push(['ones', `剩下 ${extra} 列，有 ${ones} 颗。`]);
    phases.push(['result', extra ? `${tens} 加 ${ones}，一共 ${total} 颗星！` : `${a} 个十，就是 ${total} 颗星！`]);
    const last = phases.length - 1;
    let timer, closed = false, paused = false, step = 0, solved = false, tried = false, crossingNow = false;
    function bridge(spec) {
      clearTimeout(timer);
      crossingNow = true;
      crossing(spec, () => {
        crossingNow = false;
        if (!closed) show(last);
      });
    }
    // 切到后台就停在当前步骤。回到游戏后重新给足这一段的观看时间。
    // 自愿挑战复用同一星阵，选错可直接回到演示。无倒计时，不另发星星。
    const guessing = () => lab.dataset.phase === 'try';
    function tell(message) {
      find('.lab-coach span').textContent = message;
      speak?.(message);
    }
    // 在结果页临时接管星阵，退出时把原来的列放回演示。探索不判题、不收费。
    let cutter, latest, previous;
    function explore() {
      lab.dataset.phase = 'slice';
      const board = find('.lab-board'), grid = find('.lab-grid');
      const columns = [...grid.querySelectorAll('.lab-col')];
      const track = document.createElement('div');
      track.className = 'lab-track';
      track.innerHTML = `
        <span class="lab-bracket left"></span><span class="lab-bracket right"></span>
        <div class="lab-saber"><i></i><b></b></div>
        <div class="lab-lens" aria-hidden="true"></div>`;
      track.prepend(...columns);
      grid.append(track);
      board.setAttribute('role', 'slider');
      board.setAttribute('aria-label', '光剑切开星阵，左右移动，回车切一刀');
      board.setAttribute('aria-valuemin', '1');
      board.setAttribute('aria-valuemax', b - 1);
      board.tabIndex = 0;
      const panel = document.createElement('div');
      panel.className = 'lab-notes lab-slice-ui';
      panel.innerHTML = `
        <strong class="lab-cut-product"></strong>
        <div class="lab-aim">
          <div class="lab-split"><span class="lab-amber"></span> + <span class="lab-mint"></span></div>
          <div class="lab-actions lab-move">
            <button type="button" data-lab="prev" aria-label="向左移一列">${icon('prev')}</button>
            <button type="button" data-lab="cut">切一刀</button>
            <button type="button" data-lab="next" aria-label="向右移一列">${icon('next')}</button>
          </div>
        </div>
        <div class="lab-math">
          <div class="lab-line lab-amber"><span></span><b></b></div>
          <div class="lab-line lab-mint"><span></span><b></b></div>
          <div class="lab-compare" aria-live="polite" aria-atomic="true">
            <div class="lab-last"></div><div class="lab-sum"></div>
          </div>
        </div>
        <div class="lab-actions">
          <button type="button" data-lab="again">${icon('replay')}再切一次</button>
          <button type="button" data-lab="back">${directCut ? continueLabel : '回到结果'} ${icon('continue')}</button>
        </div>`;
      find('.lab-book').append(panel);
      const here = s => panel.querySelector(s);
      let cursor = latest?.left || Math.floor(b / 2), finger;
      const ready = () => !paused && !closed && !document.hidden && !lab.inert;
      function aim(x) {
        const { left, right } = split(a, b, x);
        if (left === cursor && lab.dataset.cut === 'aim') return;
        cursor = left;
        lab.dataset.cut = 'aim';
        track.style.setProperty('--edge', (left / b * 100) + '%');
        columns.forEach((col, i) => col.classList.toggle('lab-blue', i >= left));
        board.setAttribute('aria-valuenow', left);
        board.setAttribute('aria-valuetext', `每列 ${a} 颗，左边 ${left} 列，右边 ${right} 列`);
        find('.lab-bracket.left').textContent = here('.lab-split .lab-amber').textContent = left + ' 列';
        find('.lab-bracket.right').textContent = here('.lab-split .lab-mint').textContent = right + ' 列';
        find('.lab-lens').textContent = left + ' 列 | ' + right + ' 列';
        here('.lab-cut-product').textContent = expression + (solved ? ' = ' + total : '');
        here('[data-lab="prev"]').disabled = left === 1;
        here('[data-lab="next"]').disabled = right === 1;
        find('.lab-coach span').textContent = `每列 ${a} 颗。点一条缝，或竖着划一刀！`;
      }
      function cut() {
        if (!ready() || lab.dataset.cut !== 'aim') return;
        if (!solved) { solved = true; report?.('view'); }
        if (latest && latest.left !== cursor) previous = latest;
        latest = split(a,b,cursor);
        const { left, right, amber, mint, ten } = latest;
        lab.dataset.cut = 'done';
        here('.lab-cut-product').innerHTML = `${expression} = ${a} × (<b class="lab-amber">${left}</b> + <b class="lab-mint">${right}</b>)`;
        here('.lab-amber.lab-line span').textContent = left + ' 列';
        here('.lab-mint.lab-line span').textContent = right + ' 列';
        here('.lab-amber.lab-line b').textContent = `${a} × ${left} = ${amber}`;
        here('.lab-mint.lab-line b').textContent = `${a} × ${right} = ${mint}`;
        const sum = part => `<b class="lab-amber">${part.amber}</b> + <b class="lab-mint">${part.mint}</b> = <b>${total}</b>`;
        here('.lab-sum').innerHTML = sum(latest);
        if (previous) {
          panel.classList.add('lab-twice');
          here('.lab-last').innerHTML = sum(previous);
          here('.lab-last').setAttribute('aria-label', '上次 ' + here('.lab-last').textContent);
          here('.lab-sum').setAttribute('aria-label', '这次 ' + here('.lab-sum').textContent);
        }
        board.focus({ preventScroll:true });
        sound?.(ten ? 'starlight' : 'discover');
        const message = ten ? `凑十最省力！${a} 个十是 ${tens}！`
          : left === right ? `平分啦！还是 ${total} 颗！` : `怎么切，都是 ${total} 颗！`;
        tell(message);
      }
      function point(event) {
        const rect = track.getBoundingClientRect();
        aim((event.clientX - rect.left) / rect.width * b);
      }
      function start(event) {
        if (!ready() || !event.isPrimary || event.button !== 0 || finger != null) return;
        event.preventDefault();
        finger = event.pointerId;
        lab.classList.add('lab-dragging');
        board.setPointerCapture(finger);
        board.focus({ preventScroll:true });
        point(event);
      }
      function move(event) {
        if (finger === event.pointerId && ready()) point(event);
      }
      function finish(event) {
        if (finger !== event.pointerId) return;
        cancelDrag();
        if (event.type === 'pointerup' && ready()) {
          point(event);
          cut();
        }
      }
      function cancelDrag() {
        finger = null;
        lab.classList.remove('lab-dragging');
      }
      function key(event) {
        if (!ready() || event.altKey || event.metaKey || event.ctrlKey) return;
        const k = event.key;
        if (k === 'Escape') {
          if (!event.repeat) action('back');
        } else if (k === 'ArrowLeft' || k === 'ArrowRight') aim(cursor + (k === 'ArrowLeft' ? -1 : 1));
        else if (k === 'Home' || k === 'End') aim(k === 'Home' ? 1 : b - 1);
        else if (event.target === board && (k === ' ' || k === 'Enter')) {
          if (!event.repeat) action(lab.dataset.cut === 'done' ? 'again' : 'cut');
        } else return;
        event.preventDefault();
        event.stopPropagation();
      }
      function action(name) {
        if (name === 'back') {
          if (directCut) { destroy(); done(solved); return; }
          cutter.destroy();
          cutter = null;
          show(last);
          find('[data-lab="slice"]').focus({preventScroll:true});
        } else if (name === 'again') {
          aim(cursor);
          board.focus({preventScroll:true});
        } else if (name === 'cut') cut();
        else if (name === 'prev' || name === 'next') aim(cursor + (name === 'next' ? 1 : -1));
      }
      board.addEventListener('pointerdown', start);
      board.addEventListener('pointermove', move);
      for (const name of ['pointerup','pointercancel','lostpointercapture']) board.addEventListener(name, finish);
      lab.addEventListener('keydown', key);
      aim(cursor);
      board.focus({preventScroll:true});
      speak?.(find('.lab-coach span').textContent);
      return {
        action,
        cancel: cancelDrag,
        destroy() {
          cancelDrag();
          board.removeEventListener('pointerdown', start);
          board.removeEventListener('pointermove', move);
          for (const name of ['pointerup','pointercancel','lostpointercapture']) board.removeEventListener(name, finish);
          lab.removeEventListener('keydown', key);
          for (const name of ['tabindex','aria-valuemin','aria-valuemax','aria-valuenow','aria-valuetext'])
            board.removeAttribute(name);
          board.setAttribute('role','img');
          board.setAttribute('aria-label', `每列 ${a} 颗星，一共 ${b} 列`);
          columns.forEach(col => col.classList.remove('lab-blue'));
          find('.lab-ten').prepend(...columns.slice(0,10));
          find('.lab-rest')?.prepend(...columns.slice(10));
          panel.remove();
          track.remove();
          delete lab.dataset.cut;
        }
      };
    }
    function challenge() {
      clearTimeout(timer);
      lab.dataset.phase = 'try';
      const offsets = b === 10 ? [1, 2] : b === 19 ? [-1, -2] : [-1, 1];
      const options = offsets.map(offset => a * (b + offset));
      if (Math.random() < .5) options.reverse();
      options.splice(Math.floor(Math.random() * 3), 0, total);
      find('.lab-choices').innerHTML = options.map(n =>
        '<button type="button" data-lab="pick" value="' + n + '">' + n + '</button>').join('');
      find('.lab-product').textContent = expression + ' = ?';
      questionLabel();
      tell('每列 ' + a + ' 颗，' + b + ' 列一共多少颗？');
      find('[data-lab="pick"]').focus({ preventScroll: true });
    }
    function questionLabel() {
      const button = find('.pet-call');
      if (button && button.title !== '免费重看') {
        const label = guessing() ? '灵宠帮忙' : '换个解法';
        button.querySelector('b').textContent = label;
        button.title = label + '，免费讲解';
        button.setAttribute('aria-label', button.title);
      }
    }
    function presence() {
      clearTimeout(timer);
      cutter?.cancel();
      if (!paused && !crossingNow && !cutter && !document.hidden && step !== last && !guessing()) show(step);
    }
    function show(index, correct = false) {
      clearTimeout(timer);
      if (closed) return;
      step = index;
      const [phase, line] = phases[index];
      const message = correct ? '答对啦！' + line : line;
      const final = index === last;
      if (final && !solved) {
        solved = true;
        if (!correct) report?.('view');
      }
      const focused = lab.contains(document.activeElement);
      find('.lab-fix')?.remove();
      lab.dataset.phase = phase;
      find('[data-lab="try"]').textContent = final ? '答题' : '我来试试';
      questionLabel();
      find('.lab-coach span').textContent = message;
      find('.lab-product').textContent = final ? `${expression} = ${total}` : expression;
      if (focused) find(final ? '[data-lab="continue"]' : '[data-lab="skip"]').focus({ preventScroll: true });
      if (document.hidden) return;
      if (!final) timer = setTimeout(() => show(index + 1), speak ? 3200 : 2200);
      if (index) sound?.(final ? 'starlight' : 'star');
      speak?.(message);
    }
    function destroy() {
      closed = true;
      clearTimeout(timer);
      cutter?.destroy();
      lab.removeEventListener('click', click);
      document.removeEventListener('visibilitychange', presence);
      lab.remove();
    }
    function click(event) {
      event.stopPropagation();
      const action = event.target.closest('[data-lab]')?.dataset.lab;
      if (closed || paused || crossingNow || !action) return;
      if (cutter) return cutter.action(action);
      if (action === 'slice' && lab.dataset.phase === 'result') {
        cutter = explore();
        return;
      }
      if (action === 'try' && !guessing()) return challenge();
      if (guessing()) {
        if (action === 'watch') return show(0);
        if (action !== 'pick') return;
        const button = event.target.closest('[data-lab]');
        const choice = Number(button.value);
        if (choice === total) {
          report?.(solved ? 'help' : tried ? 'correct' : 'solo');
          return show(last, true);
        }
        tried = true;
        report?.('attempt');
        button.disabled = true;
        sound?.('retry');
        const difference = Math.abs(total - choice) / a;
        tell((choice < total ? '少了 ' : '多了 ') + difference + ' 列，每列 ' + a + ' 颗。');
        const spec = canBridge?.() && window.StarRescue.plan(a,b,choice);
        if (spec) {
          if (autoBridge) return bridge(spec);
          const fix = document.createElement('button');
          fix.className = 'lab-fix';
          fix.textContent = '帮小龙' + (choice > total ? '收回一列' : '补上一列');
          fix.onclick = () => bridge(spec);
          find('.lab-fix')?.remove();
          find('.lab-board').append(fix);
        }
        return;
      }
      if (lab.dataset.phase !== 'result') {
        if (action === 'skip') show(last);
      } else if (action === 'replay') show(0);
      else if (action === 'continue') {
        destroy();
        done();
      }
    }
    document.addEventListener('visibilitychange', presence);
    lab.addEventListener('click', click);
    if (directCut) cutter = explore();
    else {
      show(0);
      find('[data-lab="skip"]').focus({ preventScroll: true });
    }
    if (pendingBridge) bridge(pendingBridge);
    return {
      destroy,
      pause(value) {
        paused = value;
        if (paused) clearTimeout(timer);
        else if (!closed && !guessing() && !cutter) show(step);
      },
      complete() {
        if (closed) return;
        destroy();
        done();
      },
    };
  }
  window.SproutStarLab = { open, split };
})();
