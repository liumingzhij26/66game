// 学过的题可反复看。用题目的数学内容记账，选项排列、灵宠、入口和暂停重试都不改变费用。
(() => {
  'use strict';
  const price = 3;
  const identity = q => [
    q.machine ? 'machine' + q.machine : q.special || q.kind, q.a, q.b,
    q.kind === 'story' ? q.storyId : 0, q.kind === 'story' || q.kind === 'pattern' ? q.difficulty : 0,
  ].join('.');
  const valid = /^(?:advanced|calc|array|missing|pattern|story|memory|six|bridge|machine[1-9]|nova)\.[1-9]\.(?:[1-9]|1\d)\.(?:\d|1[01])\.[0-2]$/;
  function clean(ids) {
    return [...new Set((Array.isArray(ids) ? ids : []).filter(id => typeof id === 'string' && valid.test(id)))];
  }
  const knows = (data, q) => data.petLessons.includes(identity(q));
  function unlock(data, q) {
    if (knows(data, q)) return true;
    const id = identity(q);
    if (!valid.test(id) || !Number.isSafeInteger(data.stars) || data.stars < price) return false;
    data.stars -= price;
    data.petLessons.push(id);
    return true;
  }
  function ask({ root, q, data, active, src, art, btn, svg, quiet, sound, speak, hello, changed, begin, finish }) {
    const roster = window.SproutSpirits.list(data, src).filter(p => p.open);
    let selected = roster.find(p => p.id === active) || roster[0];
    const advanced = q.kind === 'advanced' && !q.attempt, free = knows(data, q);
    const panel = document.createElement('div');
    panel.className = 'pet-overlay';
    root.appendChild(panel);
    let playing = false, closed = false, lab;
    function close(done = false) {
      if (closed) return;
      closed = true;
      lab?.destroy();
      quiet();
      panel.remove();
      finish(done);
    }
    function intro() {
      const canPlay = free || data.stars >= price;
      if (canPlay) hello?.(selected.id);
      const verdict = free ? '这道题学过了，可以免费重看。' :
        canPlay ? '本题花 3 颗星，之后重看免费。' : '还差 ' + (price - data.stars) + ' 颗星，先去收集吧！';
      const detail = q.replay ? '我们一起再看一遍，星星和成绩都不变。' : q.attempt ? '我来作答，再和你一起看看怎么算。' : advanced ? '我会换个方法，带你一步步看懂。' : '我会边讲边答，这题记为借助提示。';
      panel.innerHTML = `<div class="shade"><section class="sheet pet-confirm" role="dialog"
          aria-modal="true" aria-label="请灵宠帮忙" tabindex="-1">
        <h2>${q.replay ? '再看一遍' : advanced ? '换个解法' : '请灵宠帮忙'}</h2>
        <div class="pet-wallet">${art('star')} ${data.stars}</div>
        <div class="pet-chat">
          <img src="${selected.id === 'prince' ? window.SpiritArt.prince(canPlay ? 'happy' : 'think') : selected.src}" alt="">
          <div><strong>${selected.name}</strong><p>${detail}</p></div>
        </div>
        ${roster.length > 1 ? '<div class="pet-guests">' + roster.map(p =>
          '<button data-guest="' + p.id + '" aria-pressed="' + (p.id === selected.id) + '" aria-label="请' + p.name +
          '讲解"><img src="' + p.src + '" alt=""></button>').join('') + '</div>' : ''}
        <b>${verdict}</b>
        <div class="row">
          ${btn('no', advanced || q.replay ? '返回' : '自己试试', 'btn small')}
          ${btn('yes', free ? '免费重看' : art('star') + '3　请它讲解', 'btn small gold', '', canPlay ? '' : 'disabled')}
        </div>
      </section></div>`;
      panel.querySelector('.sheet').focus({ preventScroll: true });
    }
    panel.addEventListener('click', event => {
      event.stopPropagation();
      if (playing || closed) return;
      const b = event.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.guest) {
        selected = roster.find(p => p.id === b.dataset.guest) || selected;
        sound('swap');
        return intro();
      }
      if (b.dataset.do === 'no') return close();
      if (b.dataset.do !== 'yes' || !unlock(data, q)) return;
      playing = true;
      quiet();
      // 先保存费用和求助标记。即便中途刷新，也可以继续看并用同一套题目结算。
      changed();
      begin();
      panel.replaceChildren();
      sound('discover');
      lab = window.SproutSpiritLab.open({
        root: panel, q, pet: selected, reduced: data.reduced, art: src, sound, speak,
        done: () => close(true), continueLabel: advanced || q.replay ? '看懂了' : '让它作答',
      });
    });
    intro();
    return () => close();
  }
  window.SproutPetHelp = { clean, knows, unlock, ask, price };
})();
