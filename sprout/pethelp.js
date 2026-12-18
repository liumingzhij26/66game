// 完整教学免费。旧档 petLessons 沿用同一题只付一次的代答权，提示、讲解、重看都不能写入付费记录。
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
  // 只标本地当天、确实到达讲解结果页的九九口诀。普通提示和付费记录不能反推这个标记。
  function explained(raw, day) {
    return Object.fromEntries(Object.entries(raw || {}).filter(([k,d]) =>
      d === day && /^[1-9]x[1-9]$/.test(k) && k[0]<=k[2]));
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
    const canAnswer = !advanced && !q.replay;
    let confirming = false;
    function intro(confirm = false) {
      confirming = confirm;
      const enough = free || data.stars >= price;
      if (!confirming) hello?.(selected.id);
      const title = confirming ? '让伙伴代答？' : q.replay ? '再看一遍' : advanced ? '换个解法' : '请灵宠帮忙';
      const detail = confirming ? '我来替你答这道题，不计独立答对。' :
        q.replay ? '一起再看一遍，星星和成绩都不变。' :
        advanced ? '换个方法，一步步看懂怎么算。' :
        '我免费讲一遍，再由你来答！看过讲解就算一起完成。';
      const cost = free ? '已付过，这题代答也免费。' :
        enough ? '代答花 3 颗星，同一题只收一次。' : '代答还差 ' + (price-data.stars) + ' 颗星，可以免费听讲。';
      const pay = btn('yes',free ? '免费代答' : '确认代答 · '+art('star')+'3','btn small gold','',enough?'':'disabled');
      const request = canAnswer ? btn('askPay',free ? '免费代答' : '代答 '+art('star')+'3',
        'btn small','',enough?'':'disabled') : '';
      const teach = btn('teach',q.replay?'免费重看':'免费讲解','btn small gold');
      panel.innerHTML = `<div class="shade"><section class="sheet pet-confirm" role="dialog"
          aria-modal="true" aria-label="${title}" tabindex="-1">
        <h2>${title}</h2>
        <div class="pet-wallet">${art('star')} ${data.stars}</div>
        <div class="pet-chat">
          <img src="${selected.id === 'prince' ? window.SpiritArt.prince(confirming ? 'think' : 'happy') : selected.src}" alt="">
          <div><strong>${selected.name}</strong><p>${detail}</p></div>
        </div>
        ${!confirming && roster.length > 1 ? '<div class="pet-guests">' + roster.map(p =>
          '<button data-guest="' + p.id + '" aria-pressed="' + (p.id === selected.id) + '" aria-label="请' + p.name +
          '讲解"><img src="' + p.src + '" alt=""></button>').join('') + '</div>' : ''}
        ${canAnswer ? '<b>'+cost+'</b>' : ''}
        <div class="row">
          ${confirming ? btn('no','取消','btn small')+pay : request+btn('no','返回','btn small')+teach}
        </div>
      </section></div>`;
      panel.querySelector('.sheet').focus({ preventScroll: true });
    }
    panel.addEventListener('click', event => {
      event.stopPropagation();
      if (playing || closed) return;
      const b = event.target.closest('button');
      if (!b || b.disabled || !panel.contains(b)) return;
      if (b.dataset.guest) {
        selected = roster.find(p => p.id === b.dataset.guest) || selected;
        sound('swap');
        return intro();
      }
      const key = b.dataset.do;
      if (key === 'no') return confirming ? intro() : close();
      if (key === 'askPay' && canAnswer) return intro(true);
      if (key === 'yes' && confirming && canAnswer && unlock(data,q)) {
        playing = true;
        changed();
        return close(true);
      }
      if (key !== 'teach' || confirming) return;
      playing = true;
      quiet();
      // 在揭示第一步前写入求助，退出、刷新或手动报数都不能追补独立奖励。
      if (!q.replay) changed();
      begin();
      panel.replaceChildren();
      sound('discover');
      lab = window.SproutSpiritLab.open({
        root: panel, q, pet: selected, reduced: data.reduced, art: src, sound, speak,
        revealed() {
          if (q.kind==='advanced') return;
          const id = window.Lessons.key(q.a,q.b), day = StudyTime.day();
          if (data.petExplained[id] === day) return;
          data.petExplained[id] = day;
          changed();
        },
        done: () => close(), continueLabel: advanced || q.replay ? '看懂了' : '我来答',
      });
    });
    intro();
    return () => close();
  }
  window.SproutPetHelp = { clean, explained, knows, unlock, ask, price };
})();
