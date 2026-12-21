// 灵宠算错啦！六六当小老师：先找错修星阵，再告诉伙伴正确答案。教题记录独立于九九表成绩。
(() => {
  'use strict';
  const petIds = ['prince', 'jr', 'rex', 'drake', 'griffin', 'king', 'cub'];
  const titles = ['耐心小老师', '金牌小老师', '星光大导师'];
  const rank = n => !n ? 0 : n < 3 ? 1 : n < 6 ? 2 : 3;
  const starters = [[3, 4], [4, 6], [3, 5], [4, 7], [5, 6], [6, 7], [6, 8], [7, 8]];

  function clean(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    for (const id of petIds) {
      const n = raw[id];
      if (Number.isSafeInteger(n) && n >= 1 && n <= 999999) out[id] = n;
    }
    return out;
  }

  function parseKey(k) {
    if (typeof k !== 'string' || !/^[2-9]x[2-9]$/.test(k)) return null;
    const [a, b] = k.split('x').map(Number);
    return [a, b];
  }

  function pickFact(weakKeys = [], dueKeys = [], factKeys = [], exclude = '') {
    for (const pool of [weakKeys, dueKeys, factKeys]) {
      for (const k of pool) {
        if (k === exclude) continue;
        const pair = parseKey(k);
        if (pair) return pair;
      }
    }
    const choices = starters.filter(([a, b]) => `${Math.min(a, b)}x${Math.max(a, b)}` !== exclude);
    return choices[Math.floor(Math.random() * choices.length)] || [3, 4];
  }

  function modesFor(a, b) {
    const list = [];
    if (b >= 2) list.push('less');
    if (b <= 8) list.push('more');
    if (a !== b && a + b !== a * b) list.push('add');
    return list.length ? list : ['less'];
  }

  function make(a, b, chosenMode) {
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 2 || a > 9 || b < 2 || b > 9) {
      throw new RangeError('小老师题目需要 2～9 的因数');
    }
    const allowed = modesFor(a, b);
    const mode = allowed.includes(chosenMode) ? chosenMode : allowed[(a * 7 + b * 3) % allowed.length];
    const answer = a * b;
    const key = Math.min(a, b) + 'x' + Math.max(a, b);
    let wrongAnswer, petRows, fix, claim, explain;
    if (mode === 'less') {
      wrongAnswer = a * (b - 1);
      petRows = Array(b - 1).fill(a);
      fix = 'addRow';
      claim = `六六老师，${a} × ${b} 我算出来是 ${wrongAnswer}，你帮我看看对不对？`;
      explain = `${b - 1} 排有 ${wrongAnswer} 颗，补上漏掉的 1 排（${a} 颗），正好 ${answer} 颗！`;
    } else if (mode === 'more') {
      wrongAnswer = a * (b + 1);
      petRows = Array(b + 1).fill(a);
      fix = 'dropRow';
      claim = `六六老师，我觉得 ${a} × ${b} 等于 ${wrongAnswer}，你看我摆得满满的！`;
      explain = `${b + 1} 排多摆了 1 排，收回多出来的 ${a} 颗，剩下 ${answer} 颗！`;
    } else {
      wrongAnswer = a + b;
      petRows = [a, b];
      fix = 'equalRows';
      claim = `六六老师，${a} × ${b} 是不是把 ${a} 和 ${b} 加起来，等于 ${wrongAnswer} 呀？`;
      explain = `乘法要每排一样多！${b} 排、每排 ${a} 颗，一共是 ${answer} 颗，不是 ${a} + ${b}！`;
    }
    const set = new Set([answer, wrongAnswer]);
    for (const candidate of [answer + a, answer - a, answer + b, answer - b, answer + 2, answer - 2]) {
      if (set.size >= 3) break;
      if (candidate > 0 && candidate !== answer && candidate !== wrongAnswer) set.add(candidate);
    }
    const options = [...set].sort((x, y) => x - y);
    return { a, b, key, answer, mode, wrongAnswer, petRows, fix, claim, explain, options };
  }

  function flowerSvg() {
    return `<svg class="pc-flower" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="8" r="6" fill="#ff6b81"/><circle cx="24" cy="14" r="6" fill="#ff7f94"/>
      <circle cx="21" cy="23" r="6" fill="#ff6b81"/><circle cx="11" cy="23" r="6" fill="#ff7f94"/>
      <circle cx="8" cy="14" r="6" fill="#ff6b81"/><circle cx="16" cy="16" r="5" fill="#ffe156"/>
    </svg>`;
  }

  function badge(data, id) {
    const n = data.petTeach?.[id] || 0;
    const r = rank(n);
    if (!r) return '';
    return `<span class="pc-badge" role="img" aria-label="${titles[r - 1]}，教过 ${n} 次">${flowerSvg().repeat(r)}</span>`;
  }

  function open({ data, pet, fact, modal, art, svg, sound, speak, save, back, nextFact, tick }) {
    let q = make(fact[0], fact[1]);
    let phase = 'diagnose';
    let tip = '数一数伙伴摆了几排、每排几颗，帮它找出错在哪里！';

    function renderBoard() {
      const star = art('star', 'pc-star');
      if (phase !== 'diagnose') {
        return Array.from({ length: q.b }, (_, i) =>
          `<div class="pc-row pc-ok" style="--i:${i}">${star.repeat(q.a)}<b>${q.a}</b></div>`
        ).join('');
      }
      if (q.mode === 'less') {
        const rows = q.petRows.map((n, i) => `<div class="pc-row">${star.repeat(n)}<b>${n}</b></div>`).join('');
        const ghost = `<button type="button" class="pc-row pc-missing" data-pc-fix="addRow" aria-label="补上漏掉的一排">
          ${'<i class="pc-empty"></i>'.repeat(q.a)}<b>缺 1 排</b></button>`;
        return rows + ghost;
      }
      if (q.mode === 'more') {
        return q.petRows.map((n, i) => i === q.b
          ? `<button type="button" class="pc-row pc-extra" data-pc-fix="dropRow" aria-label="收回多出来的一排">${star.repeat(n)}<b>多 1 排</b></button>`
          : `<div class="pc-row">${star.repeat(n)}<b>${n}</b></div>`
        ).join('');
      }
      return q.petRows.map((n, i) =>
        `<div class="pc-row pc-uneven">${star.repeat(n)}<b>${n} 颗</b></div>`
      ).join('');
    }

    function draw() {
      const taught = data.petTeach?.[pet.id] || 0;
      const r = rank(taught);
      const rhyme = window.Lessons.rhyme(q.a, q.b);
      const bubble = phase === 'diagnose' ? q.claim
        : phase === 'answer' ? `哇！修好啦！${q.b} 排、每排 ${q.a} 颗，那 ${q.a} × ${q.b} 一共是多少呢？`
        : `原来是「${rhyme}」！谢谢六六老师，我彻底学会啦！`;

      const controls = phase === 'diagnose'
        ? `<div class="pc-fixes">
            <button type="button" class="btn small" data-pc-fix="addRow">少了一排，补上！</button>
            <button type="button" class="btn small" data-pc-fix="dropRow">多了一排，收回！</button>
            <button type="button" class="btn small" data-pc-fix="equalRows">每排不一样多，重摆！</button>
          </div>`
        : phase === 'answer'
          ? `<div class="pc-answers">${q.options.map(v =>
              `<button type="button" class="btn gold pc-num" data-pc-ans="${v}">${v}</button>`
            ).join('')}</div>`
          : `<div class="pc-reward">
              <div class="pc-medal">${flowerSvg().repeat(Math.max(1, r))}<span>${titles[Math.max(0, r - 1)]} · 已教 ${pet.name} ${taught} 次</span></div>
              <div class="row">
                <button type="button" class="btn small" data-pc="back">先回去</button>
                <button type="button" class="btn small gold" data-pc="next">再教一题${svg('right')}</button>
              </div>
            </div>`;

      modal('六六当小老师', `<div class="pc-room" data-phase="${phase}">
        <div class="pc-head">
          <div class="pc-pet"><img src="${pet.src}" alt="${pet.name}"><b>${pet.name}</b></div>
          <div class="pc-speech" role="status">
            <strong>${q.a} × ${q.b} = ${phase === 'done' ? q.answer : '?'}</strong>
            <p>${bubble}</p>
          </div>
        </div>
        <div class="pc-board" aria-label="伙伴摆的星星阵">${renderBoard()}</div>
        <div class="pc-tip" role="status">${tip}</div>
        ${controls}
      </div>`, back, 'petcoach', 'petcoach');

      const sheet = document.querySelector('.sheet.petcoach');
      sheet.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b || !sheet.contains(b)) return;
        tick?.();
        if (b.dataset.pcFix) {
          if (b.dataset.pcFix === q.fix) {
            phase = 'answer';
            tip = '太敏锐了！星阵已经摆对，告诉它正确答案吧！';
            sound('starlight');
            draw();
          } else {
            sound('retry');
            tip = q.mode === 'add' ? '仔细看每一排的星星数量，它们一样多吗？'
              : `再数数伙伴一共摆了几排，题目要的是 ${q.b} 排哦！`;
            sheet.querySelector('.pc-tip').textContent = tip;
          }
        } else if (b.dataset.pcAns) {
          const val = Number(b.dataset.pcAns);
          if (val === q.answer) {
            phase = 'done';
            data.petTeach[pet.id] = (data.petTeach[pet.id] || 0) + 1;
            save();
            tip = q.explain;
            sound('unlock');
            draw();
            // 重画面板会停止上一句。先切换画面，再让口诀或伙伴单独发声。
            if (data.read) speak?.(`答对啦！${rhyme}！`);
            else window.SproutCompanions?.play(data, pet.id, 'cheer');
          } else {
            sound('retry');
            tip = val === q.wrongAnswer
              ? `${val} 是伙伴刚才算错的数哦，再数数修好的 ${q.b} 排星星！`
              : `再数一数，${q.b} 排每排 ${q.a} 颗，一共几颗？`;
            sheet.querySelector('.pc-tip').textContent = tip;
          }
        } else if (b.dataset.pc === 'back') {
          back();
        } else if (b.dataset.pc === 'next') {
          const next = nextFact(q.key);
          q = make(next[0], next[1]);
          phase = 'diagnose';
          tip = '数一数伙伴摆了几排、每排几颗，帮它找出错在哪里！';
          sound('flip');
          draw();
        }
      });
    }

    draw();
    speak?.(q.claim);
  }

  window.SproutPetCoach = Object.freeze({ clean, rank, pickFact, make, badge, open, titles });
})();
