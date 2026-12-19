// 九岛跨天连续剧（第 2～9 岛）。主线点亮机关记下日期，隔天来信收到后续互动，不写入九九表错题本。
(() => {
  'use strict';
  const episodes = [
    null,
    null, // 第 1 岛保留原本的果园野餐（post.orchard）
    {
      island: 2, title: '小蜜蜂来借花酿蜜', invite: '昨天的 8 朵花招来小蜜蜂啦！',
      cta: '分花酿蜜', icon: 'bee', item: '朵花', unit: '罐', kind: 'flower',
      total: 8, per: 4, answer: 2, choices: [1, 2, 3, 4],
      prompt: '8 朵花，每罐放 4 朵酿花蜜，能装满几罐？',
      win: '每罐 4 朵，正好装满 2 罐！8 ÷ 4 = 2',
      thanks: '小蜜蜂嗡嗡说「花蜜真甜，谢谢六六！」',
    },
    {
      island: 3, title: '星桥河变宽啦', invite: '昨天搭的 12 颗星桥，今天河宽了！',
      cta: '加长星桥', icon: 'isle3', item: '颗星', unit: '块', kind: 'star',
      total: 18, per: 3, answer: 6, choices: [4, 5, 6, 7],
      prompt: '每块桥板 3 颗星，一共 18 颗星，可以铺几块桥板？',
      win: '每块 3 颗，18 颗正好铺 6 块！18 ÷ 3 = 6',
      thanks: '小芽跳过去说「比昨天多铺了两块，稳稳的！」',
    },
    {
      island: 4, title: '溪流花束送朋友', invite: '昨天浇开的 20 朵花，绑成花束啦！',
      cta: '送花束', icon: 'isle4', item: '朵花', unit: '束', kind: 'flower',
      total: 20, per: 4, answer: 5, choices: [3, 4, 5, 6],
      prompt: '20 朵花，每 4 朵扎成 1 束，能扎成几束送给朋友？',
      win: '每束 4 朵，正好扎成 5 束！20 ÷ 4 = 5',
      thanks: '五位小伙伴举着花束说「谢谢六六！」',
    },
    {
      island: 5, title: '糖果列车到集市', invite: '25 颗糖少了 1 节车厢，还剩 20 颗！',
      cta: '装糖果车', icon: 'isle5', item: '颗糖', unit: '节', kind: 'candy',
      total: 20, per: 5, answer: 4, choices: [2, 3, 4, 5],
      prompt: '剩下 20 颗糖，每节车厢装 5 颗，正好装满几节车厢？',
      win: '每节 5 颗，正好装满 4 节！20 ÷ 5 = 4',
      thanks: '呜呜——糖果列车满载出发啦！',
    },
    {
      island: 6, title: '六六星的新队形', invite: '36 颗六六星想换个新队形！',
      cta: '排新队形', icon: 'isle6', item: '颗星', unit: '排', kind: 'star',
      total: 36, per: 9, answer: 4, choices: [3, 4, 5, 6],
      prompt: '36 颗星，除了 6 × 6，如果每排摆 9 颗，要摆几排？',
      win: '每排 9 颗摆 4 排，4 × 9 = 36！同样是 36 颗星！',
      thanks: '六六星眨眨眼说「原来 36 还有另一种排法！」',
    },
    {
      island: 7, title: '冰湖补冰砖', invite: '极光冰湖还有 21 块冰砖要铺路！',
      cta: '铺冰砖', icon: 'isle7', item: '块冰砖', unit: '排', kind: 'ice',
      total: 21, per: 7, answer: 3, choices: [2, 3, 4, 5],
      prompt: '21 块冰砖，每排铺 7 块，还能铺出几排？',
      win: '每排 7 块，21 块正好铺 3 排！21 ÷ 7 = 3',
      thanks: '冰面亮晶晶的，伙伴们滑冰滑得好开心！',
    },
    {
      island: 8, title: '宝石换小矿车', invite: '24 颗月光宝石今天换小车运！',
      cta: '装小矿车', icon: 'isle8', item: '颗宝石', unit: '车', kind: 'gem',
      total: 24, per: 6, answer: 4, choices: [3, 4, 5, 6],
      prompt: '24 颗宝石，昨天每车装 8 颗装了 3 车；今天每车装 6 颗，要装几车？',
      win: '每车 6 颗装 4 车，24 ÷ 6 = 4！和 3 × 8 一样多！',
      thanks: '小矿车叮叮当当，四车刚刚好！',
    },
    {
      island: 9, title: '城堡点亮晚安灯', invite: '星辉城堡昨晚亮了 45 盏灯！',
      cta: '数晚安灯', icon: 'isle9', item: '盏灯', unit: '层', kind: 'bulb',
      total: 45, per: 9, answer: 5, choices: [4, 5, 6, 7],
      prompt: '每层有 9 盏晚安灯，亮了 45 盏，一共亮了几层？',
      win: '每层 9 盏，亮了 5 层！45 ÷ 9 = 5',
      thanks: '星辉城堡向六六道晚安啦！',
    },
  ];

  const get = island => episodes[island] || null;
  const list = () => episodes.filter(Boolean);

  function validDay(d) {
    return typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && StudyTime.day(d + 'T12:00:00') === d;
  }

  function clean(raw) {
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    const out = [];
    for (const item of raw) {
      const ep = get(item?.island);
      if (!ep || seen.has(ep.island) || !validDay(item?.day)) continue;
      seen.add(ep.island);
      const pet = typeof item.pet === 'string' && /^[a-z]{1,20}$/.test(item.pet) ? item.pet : '';
      const done = validDay(item.done) && item.done > item.day ? item.done : '';
      const pick = Number.isInteger(item.pick) && ep.choices.includes(item.pick) && item.pick !== ep.answer ? item.pick : 0;
      out.push({ island: ep.island, day: item.day, pet, pick: done ? ep.answer : pick, done });
    }
    return out.sort((a, b) => a.island - b.island);
  }

  function unlock(sagas, island, day, pet) {
    if (!get(island) || !validDay(day) || sagas.some(s => s.island === island)) return false;
    const cleanPet = typeof pet === 'string' && /^[a-z]{1,20}$/.test(pet) ? pet : '';
    sagas.push({ island, day, pet: cleanPet, pick: 0, done: '' });
    sagas.sort((a, b) => a.island - b.island);
    return true;
  }

  function waiting(sagas, day) {
    if (!Array.isArray(sagas) || !validDay(day)) return null;
    return sagas.find(s => !s.done && day > s.day) || null;
  }

  function answer(sagas, island, day, n) {
    const ep = get(island);
    const entry = sagas.find(s => s.island === island && !s.done && day > s.day);
    if (!ep || !entry || !ep.choices.includes(n)) return false;
    entry.pick = n;
    if (n === ep.answer) entry.done = day;
    return true;
  }

  function token(kind, art) {
    if (kind === 'flower') return '<i class="saga-dot saga-flower"></i>';
    if (kind === 'candy') return '<i class="saga-dot saga-candy"></i>';
    if (kind === 'ice') return '<i class="saga-dot saga-ice"></i>';
    if (kind === 'gem') return art('gem', 'saga-img');
    if (kind === 'bulb') return art('bulb', 'saga-img');
    return art('star', 'saga-img');
  }

  function render(entry, partner, { art, btn }) {
    const ep = get(entry.island);
    const pick = entry.pick || 0;
    const done = pick === ep.answer;
    const used = pick * ep.per;
    const diff = ep.total - used;
    const over = diff < 0;
    const groupsToShow = Math.max(pick, 1);
    const icon = token(ep.kind, art);
    let remaining = ep.total;
    const trays = pick ? Array.from({ length: groupsToShow }, (_, i) => {
      const filled = Math.max(0, Math.min(ep.per, remaining));
      remaining -= filled;
      const missing = ep.per - filled;
      return `<div class="saga-group${missing ? ' saga-short' : ''}" aria-label="第 ${i + 1} ${ep.unit}，${filled} ${ep.item}${missing ? '，差 ' + missing : ''}">
        <span>${icon.repeat(filled)}${'<i class="saga-gap" aria-hidden="true"></i>'.repeat(missing)}</span>
        <b>${missing ? '差 ' + missing : filled}</b>
      </div>`;
    }).join('') : `<div class="saga-pile">${icon.repeat(Math.min(ep.total, 24))}${ep.total > 24 ? '<em>共 ' + ep.total + ' ' + ep.item + '</em>' : ''}</div>`;

    const clue = done ? ep.win
      : over ? `${pick} ${ep.unit}要 ${used} ${ep.item}，还差 ${-diff} ${ep.item}，试试少 1 ${ep.unit}！`
      : pick ? `${pick} ${ep.unit}用了 ${used} ${ep.item}，还剩 ${diff} ${ep.item}，再加一${ep.unit}？`
      : ep.prompt;

    const host = partner
      ? `<img class="saga-host" src="${partner.src}" alt="${partner.name}">`
      : art(ep.icon, 'saga-host');

    const keys = ep.choices.map(n => btn('sagaPick:' + ep.island + '-' + n, n + ' ' + ep.unit,
      'btn saga-num', n + ' ' + ep.unit, 'aria-pressed="' + (n === pick) + '"')).join('');

    const nextStep = over ? Math.max(ep.choices[0], pick - 1)
      : pick ? Math.min(ep.choices[ep.choices.length - 1], pick + 1) : ep.choices[0];
    const stepLabel = over ? `减少 1 ${ep.unit}` : pick ? `再添 1 ${ep.unit}` : `先试 ${nextStep} ${ep.unit}`;

    return `<div class="saga-view${done ? ' saga-done' : ''}" data-island="${ep.island}">
      <div class="saga-top">
        ${host}
        <div class="saga-ask">
          <b>第 ${ep.island} 岛后续 · ${ep.title}</b>
          <p>${ep.prompt}</p>
        </div>
      </div>
      <div class="saga-board" style="--cols:${Math.min(groupsToShow, 6)}">${trays}</div>
      <div class="saga-clue${over ? ' is-over' : ''}" role="status">${clue}</div>
      ${done
        ? `<div class="saga-win"><strong>${ep.thanks}</strong>${btn('backMail', '回到来信', 'btn gold')}</div>`
        : `<div class="saga-controls"><div class="saga-keys">${keys}</div>${btn('sagaPick:' + ep.island + '-' + nextStep, stepLabel, 'btn blue saga-step')}</div>`}
    </div>`;
  }

  window.SproutSaga = Object.freeze({ get, list, clean, unlock, waiting, answer, render });
})();
