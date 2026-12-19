// 60 秒星光极速塔：自选连击斩怪竞速。独立计分与最快速度记录，不写入主线错题本。
(() => {
  'use strict';
  const modes = Object.freeze([
    { id: 'classic', name: '九九极速', desc: '2～9 全口诀连斩', badge: '⚡' },
    { id: 'hard', name: '6~9 魔鬼区', desc: '专攻最容易卡壳的大口诀', badge: '🔥' },
    { id: 'royal', name: '9×19 王者', desc: '两位数心算极限冲刺', badge: '👑' },
  ]);
  const monsters = ['hedgehog', 'squirrel', 'owl', 'turtle', 'frog', 'bee', 'crab', 'snowman', 'dragon', 'robot'];
  const FAST_LIMIT = 2200;

  function blank() {
    return { best: { classic: 0, hard: 0, royal: 0 }, combo: 0, fastestMs: 0, fast: {}, runs: 0 };
  }

  function clean(raw) {
    const out = blank();
    if (!raw || typeof raw !== 'object') return out;
    for (const m of modes) {
      const v = raw.best?.[m.id];
      if (Number.isSafeInteger(v) && v >= 0 && v <= 999) out.best[m.id] = v;
    }
    if (Number.isSafeInteger(raw.combo) && raw.combo >= 0 && raw.combo <= 999) out.combo = raw.combo;
    if (Number.isSafeInteger(raw.fastestMs) && raw.fastestMs >= 100 && raw.fastestMs <= 60000) out.fastestMs = raw.fastestMs;
    if (Number.isSafeInteger(raw.runs) && raw.runs >= 0 && raw.runs <= 99999) out.runs = raw.runs;
    if (raw.fast && typeof raw.fast === 'object') {
      for (const [k, ms] of Object.entries(raw.fast)) {
        if (/^[1-9]x[1-9]$/.test(k) && k[0] <= k[2] && Number.isSafeInteger(ms) && ms >= 100 && ms <= 60000) {
          out.fast[k] = ms;
        }
      }
    }
    return out;
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function nextQuestion(modeId = 'classic', lastKey = '') {
    let a, b;
    for (let tries = 0; tries < 8; tries++) {
      if (modeId === 'hard') {
        a = 6 + Math.floor(Math.random() * 4);
        b = 4 + Math.floor(Math.random() * 6);
      } else if (modeId === 'royal') {
        a = 2 + Math.floor(Math.random() * 8);
        b = 11 + Math.floor(Math.random() * 9);
      } else {
        a = 2 + Math.floor(Math.random() * 8);
        b = 2 + Math.floor(Math.random() * 8);
      }
      const k = a <= 9 && b <= 9 ? Math.min(a, b) + 'x' + Math.max(a, b) : `${a}x${b}`;
      if (k !== lastKey) break;
    }
    const answer = a * b;
    const key = a <= 9 && b <= 9 ? Math.min(a, b) + 'x' + Math.max(a, b) : `${a}x${b}`;
    const opts = new Set([answer]);
    const deltas = shuffle([a, -a, b, -b, 10, -10, a * 2, -a * 2, 2, -2]);
    for (const d of deltas) {
      if (opts.size >= 4) break;
      const v = answer + d;
      if (v > 0 && v !== answer) opts.add(v);
    }
    while (opts.size < 4) opts.add(answer + opts.size + 1);
    return {
      a, b, key, answer,
      options: shuffle([...opts]),
      monster: monsters[Math.floor(Math.random() * monsters.length)],
    };
  }

  function recordRun(rush, modeId, summary) {
    const prevBest = rush.best[modeId] || 0;
    const isRecord = summary.hits > prevBest;
    if (isRecord) rush.best[modeId] = summary.hits;
    if (summary.maxCombo > rush.combo) rush.combo = summary.maxCombo;
    if (summary.fastestMs > 0 && (!rush.fastestMs || summary.fastestMs < rush.fastestMs)) {
      rush.fastestMs = summary.fastestMs;
    }
    for (const [k, ms] of Object.entries(summary.fastHits || {})) {
      if (/^[1-9]x[1-9]$/.test(k) && ms <= FAST_LIMIT && (!rush.fast[k] || ms < rush.fast[k])) {
        rush.fast[k] = ms;
      }
    }
    rush.runs = (rush.runs || 0) + 1;
    return { prevBest, isRecord, delta: summary.hits - prevBest };
  }

  function open({ data, modal, art, svg, sound, speak, save, back, tick }) {
    let selected = 'classic';
    let timer = null;
    let state = null;

    function stopTimer() {
      if (timer) { clearInterval(timer); timer = null; }
    }

    function leave() {
      stopTimer();
      back();
    }

    function menu() {
      stopTimer();
      const r = data.rush;
      const cards = modes.map(m =>
        `<button type="button" class="rush-mode${selected === m.id ? ' active' : ''}" data-rush-mode="${m.id}" aria-pressed="${selected === m.id}">
          <span class="rush-ico">${m.badge}</span>
          <div><strong>${m.name}</strong><small>${m.desc}</small></div>
          <b>最高 ${r.best[m.id] || 0} 只</b>
        </button>`
      ).join('');
      const fastCount = Object.keys(r.fast || {}).length;
      modal('星光极速塔 · 60 秒连斩', `<div class="rush-lobby">
        <div class="rush-banner">${art('kidjump')}<div><strong>挑战昨天的自己！</strong><p>60 秒连斩小怪，2.2 秒内秒杀九九口诀可点亮热力图 ⚡ 极速神星！</p></div></div>
        <div class="rush-modes">${cards}</div>
        <div class="rush-stats">
          <span>最高连击 <b>${r.combo}</b></span>
          <span>最快单题 <b>${r.fastestMs ? (r.fastestMs / 1000).toFixed(2) + '秒' : '—'}</b></span>
          <span>极速神星 <b>${fastCount}/45</b></span>
        </div>
        <div class="row">
          <button type="button" class="btn small" data-rush="back">返回</button>
          <button type="button" class="btn gold" data-rush="go">${svg('play')} 开始 60 秒冲刺！</button>
        </div>
      </div>`, leave, 'rush-sheet', 'rush');

      const sheet = document.querySelector('.sheet.rush-sheet');
      sheet.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b || !sheet.contains(b)) return;
        if (b.dataset.rushMode) {
          selected = b.dataset.rushMode;
          sound('swap');
          menu();
        } else if (b.dataset.rush === 'go') {
          start();
        } else if (b.dataset.rush === 'back') {
          leave();
        }
      });
    }

    function start() {
      stopTimer();
      const firstQ = nextQuestion(selected);
      state = {
        mode: selected,
        leftMs: 60000,
        lastTick: performance.now(),
        qStart: performance.now(),
        q: firstQ,
        hits: 0,
        tries: 0,
        combo: 0,
        maxCombo: 0,
        fastestMs: 0,
        fastHits: {},
        flash: '',
        locked: false,
      };
      sound('discover');
      renderPlay();
      timer = setInterval(() => {
        if (!state || document.hidden) {
          if (state) state.lastTick = performance.now();
          return;
        }
        const now = performance.now();
        state.leftMs = Math.max(0, state.leftMs - (now - state.lastTick));
        state.lastTick = now;
        const bar = document.querySelector('.rush-time-fill');
        const label = document.querySelector('.rush-sec');
        if (bar) bar.style.width = (state.leftMs / 600) + '%';
        if (label) label.textContent = Math.ceil(state.leftMs / 1000) + 's';
        if (state.leftMs <= 0) finish();
      }, 100);
    }

    function finish() {
      stopTimer();
      const s = state;
      if (!s) return;
      state = null;
      const result = recordRun(data.rush, s.mode, s);
      save();
      sound(result.isRecord ? 'unlock' : 'correct');
      const acc = s.tries ? Math.round((s.hits / s.tries) * 100) : 0;
      const modeName = modes.find(m => m.id === s.mode)?.name || '极速塔';
      const ghost = result.isRecord
        ? `🏆 刷新纪录！比之前多斩 ${result.delta} 只！`
        : result.prevBest
          ? `距离自己的最高纪录（${result.prevBest} 只）还差 ${result.prevBest - s.hits} 只！`
          : '首战告捷！再来一局冲破纪录吧！';

      modal('今日极速战报', `<div class="rush-report">
        <div class="rush-crown">${art(result.isRecord ? 'cup' : 'star')}<strong>${modeName} · 击倒 ${s.hits} 只小怪！</strong></div>
        <div class="rush-ghost${result.isRecord ? ' win' : ''}">${ghost}</div>
        <div class="rush-metrics">
          <div><b>${s.maxCombo}</b><span>最高连击</span></div>
          <div><b>${s.fastestMs ? (s.fastestMs / 1000).toFixed(2) + 's' : '—'}</b><span>最快瞬杀</span></div>
          <div><b>${acc}%</b><span>准确率</span></div>
          <div><b>${Object.keys(s.fastHits).length}</b><span>本局极速星</span></div>
        </div>
        <div class="row">
          <button type="button" class="btn small" data-rush="menu">换模式</button>
          <button type="button" class="btn gold" data-rush="again">${svg('play')} 再冲 60 秒！</button>
        </div>
      </div>`, leave, 'rush-sheet', 'rush');

      speak?.(result.isRecord ? `太强了！打破纪录，击倒 ${s.hits} 只小怪！` : `干得漂亮！击倒 ${s.hits} 只小怪！`);
      const sheet = document.querySelector('.sheet.rush-sheet');
      sheet.addEventListener('click', e => {
        const b = e.target.closest('[data-rush]');
        if (!b) return;
        if (b.dataset.rush === 'again') start();
        else if (b.dataset.rush === 'menu') menu();
      });
    }

    function renderPlay() {
      const s = state;
      if (!s) return;
      const best = data.rush.best[s.mode] || 0;
      const fury = s.combo >= 10 ? '暴走星光 ⚡' : s.combo >= 5 ? '燃起来了 🔥' : '';
      modal('星光极速塔', `<div class="rush-arena${s.combo >= 10 ? ' rush-fury' : ''}">
        <div class="rush-hud">
          <div class="rush-score">击倒 <b>${s.hits}</b>${best ? `<small> / 纪录 ${best}</small>` : ''}</div>
          <div class="rush-combo">${s.combo >= 2 ? `COMBO ×${s.combo} ${fury}` : '连击蓄力中'}</div>
          <div class="rush-sec">${Math.ceil(s.leftMs / 1000)}s</div>
        </div>
        <div class="rush-time"><div class="rush-time-fill" style="width:${s.leftMs / 600}%"></div></div>
        <div class="rush-stage">
          <div class="rush-hero">${art('kidjump')}</div>
          <div class="rush-flash" role="status">${s.flash}</div>
          <div class="rush-foe">${art(s.q.monster)}<span>${s.q.a} × ${s.q.b}</span></div>
        </div>
        <div class="rush-opts">${s.q.options.map((v, i) =>
          `<button type="button" class="btn gold rush-opt" data-rush-ans="${v}"><small>${i + 1}</small>${v}</button>`
        ).join('')}</div>
      </div>`, leave, 'rush-sheet', 'rush');

      const sheet = document.querySelector('.sheet.rush-sheet');
      const answer = val => {
        if (!state || state.locked) return;
        tick?.();
        const elapsed = Math.max(100, Math.round(performance.now() - state.qStart));
        state.tries++;
        if (val === state.q.answer) {
          state.hits++;
          state.combo++;
          if (state.combo > state.maxCombo) state.maxCombo = state.combo;
          if (!state.fastestMs || elapsed < state.fastestMs) state.fastestMs = elapsed;
          const speedTag = elapsed <= FAST_LIMIT ? `⚡ ${(elapsed / 1000).toFixed(1)}s 瞬杀！` : '命中！';
          if (elapsed <= FAST_LIMIT && /^[1-9]x[1-9]$/.test(state.q.key)) {
            if (!state.fastHits[state.q.key] || elapsed < state.fastHits[state.q.key]) {
              state.fastHits[state.q.key] = elapsed;
            }
          }
          state.flash = state.combo >= 5 ? `${speedTag} COMBO ×${state.combo}` : speedTag;
          sound(elapsed <= FAST_LIMIT ? 'starlight' : 'correct');
          state.q = nextQuestion(state.mode, state.q.key);
          state.qStart = performance.now();
          renderPlay();
        } else {
          state.locked = true;
          state.combo = 0;
          state.flash = `${state.q.a} × ${state.q.b} = ${state.q.answer}`;
          sound('retry');
          const el = sheet.querySelector('.rush-flash');
          if (el) { el.textContent = state.flash; el.classList.add('miss'); }
          setTimeout(() => {
            if (!state) return;
            state.locked = false;
            state.q = nextQuestion(state.mode, state.q.key);
            state.qStart = performance.now();
            renderPlay();
          }, 420);
        }
      };

      sheet.addEventListener('click', e => {
        const b = e.target.closest('[data-rush-ans]');
        if (b) answer(Number(b.dataset.rushAns));
      });
      sheet.onkeydown = e => {
        if (!state || !['1', '2', '3', '4'].includes(e.key)) return;
        const idx = Number(e.key) - 1;
        if (state.q.options[idx] !== undefined) {
          e.preventDefault();
          answer(state.q.options[idx]);
        }
      };
      sheet.focus({ preventScroll: true });
    }

    menu();
  }

  window.SproutRush = Object.freeze({ modes, FAST_LIMIT, blank, clean, nextQuestion, recordRun, open });
})();
