// 小芽替孩子演示。整次观看（包括重播）只在按下「继续冒险」时结束。
(() => {
  'use strict';
  const icons = {
    skip: 'm4 6 7 6-7 6m9-12 7 6-7 6',
    replay: 'M4 5v6h6M4 11a8 8 0 1 1 2 7',
    continue: 'M4 12h16m-7-7 7 7-7 7',
  };
  const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-linejoin="round" stroke-linecap="round" stroke-width="3"><path d="${icons[name]}"/></svg>`;

  function open({ root, a, b, reduced, art, sound, speak, done, report, crossing, canBridge, autoBridge, pendingBridge, continueLabel = '继续冒险' }) {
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
              <button type="button" data-lab="try">我来试试</button>
              <button type="button" data-lab="watch">继续看演示</button>
              <button type="button" data-lab="skip">跳到结果 ${icon('skip')}</button>
              <button type="button" data-lab="replay">${icon('replay')} 重播</button>
              <button type="button" data-lab="continue"><span></span> ${icon('continue')}</button>
            </div>
          </div>
        </div>
      </div>`;
    const find = selector => lab.querySelector(selector);
    find('.lab-sky').src = art('field');
    find('.lab-coach img').src = art('fly');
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
        const label = guessing() ? '灵宠作答' : '换个解法';
        button.querySelector('b').textContent = label;
        button.title = label + '，3 颗星';
        button.setAttribute('aria-label', button.title);
      }
    }
    function presence() {
      clearTimeout(timer);
      if (!paused && !crossingNow && !document.hidden && step !== last && !guessing()) show(step);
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
      lab.removeEventListener('click', click);
      document.removeEventListener('visibilitychange', presence);
      lab.remove();
    }
    function click(event) {
      event.stopPropagation();
      const action = event.target.closest('[data-lab]')?.dataset.lab;
      if (closed || paused || crossingNow || !action) return;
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
    show(0);
    find('[data-lab="skip"]').focus({ preventScroll: true });
    if (pendingBridge) bridge(pendingBridge);
    return {
      destroy,
      pause(value) {
        paused = value;
        if (paused) clearTimeout(timer);
        else if (!closed && !guessing()) show(step);
      },
      complete() {
        if (closed) return;
        destroy();
        done();
      },
    };
  }
  window.SproutStarLab = { open };
})();
