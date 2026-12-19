// 百变魔法数：九九表里 5 个藏着两种不同排法的积（12、16、18、24、36）。
(() => {
  'use strict';
  const list = Object.freeze([
    { n: 12, pairs: [[2, 6], [3, 4]], tip: '2 排 6 颗变成 3 排 4 颗，总数还是 12 颗！' },
    { n: 16, pairs: [[2, 8], [4, 4]], tip: '每排少一半、排数翻一倍，还是 16 颗！' },
    { n: 18, pairs: [[2, 9], [3, 6]], tip: '2 × 9 和 3 × 6 都能摆出 18 颗星！' },
    { n: 24, pairs: [[3, 8], [4, 6]], tip: '3 × 8 和 4 × 6 是一对百变双生花！' },
    { n: 36, pairs: [[4, 9], [6, 6]], tip: '4 × 9 和六六三十六，都是 36 颗星！' },
  ]);

  const get = n => list.find(item => item.n === n) || null;
  const all = () => list;
  const key = (a, b) => Math.min(a, b) + 'x' + Math.max(a, b);

  function partner(a, b) {
    const item = get(a * b);
    if (!item) return null;
    const current = key(a, b);
    return item.pairs.find(([x, y]) => key(x, y) !== current) || null;
  }

  // 把 n 颗星映射到居中网格的百分比坐标，变形时每一颗星都能丝滑滑到新位置。
  function coords(n, rows, cols) {
    if (rows * cols !== n) throw new RangeError('行列乘积必须等于总数');
    const stepX = 78 / Math.max(cols, 1);
    const stepY = 76 / Math.max(rows, 1);
    const gap = Math.min(stepX, stepY, 15.5);
    const startX = 50 - ((cols - 1) * gap) / 2;
    const startY = 50 - ((rows - 1) * gap) / 2;
    return Array.from({ length: n }, (_, i) => ({
      x: +(startX + (i % cols) * gap).toFixed(2),
      y: +(startY + Math.floor(i / cols) * gap).toFixed(2),
    }));
  }

  function progress(builds = {}) {
    let lit = 0;
    const done = {};
    for (const item of list) {
      const found = Array.isArray(builds[item.n]) ? builds[item.n] : [];
      const ok = item.pairs.every(([a, b]) => found.includes(key(a, b)));
      done[item.n] = ok;
      if (ok) lit++;
    }
    return { lit, total: list.length, mastered: lit === list.length, done };
  }

  function open(startNum, { data, modal, art, svg, sound, speak, back, goWorkshop }) {
    let item = get(startNum) || list[0];
    let form = 0;

    function render() {
      const stat = progress(data.builds);
      const [r, c] = item.pairs[form];
      const [r2, c2] = item.pairs[1 - form];
      const pts = coords(item.n, r, c);
      const rhyme = window.Lessons.rhyme(r, c);
      const nav = list.map(m =>
        `<button type="button" class="mn-pill${m.n === item.n ? ' active' : ''}${stat.done[m.n] ? ' lit' : ''}" data-mn-num="${m.n}" aria-pressed="${m.n === item.n}">${stat.done[m.n] ? art('star') : ''}${m.n}</button>`
      ).join('');
      const stars = pts.map((p, i) =>
        `<span class="mn-star" style="left:${p.x}%;top:${p.y}%" data-i="${i}">${art('star')}</span>`
      ).join('');

      modal('百变魔法数', `<div class="mn-view${data.reduced ? ' mn-still' : ''}">
        <div class="mn-nav" role="tablist" aria-label="选择百变魔法数">${nav}</div>
        <div class="mn-stage" role="img" aria-label="${item.n} 颗星排成 ${r} 排，每排 ${c} 颗">
          ${stars}
          <div class="mn-tag">${r} × ${c} = ${item.n}</div>
        </div>
        <div class="mn-eq" role="status">
          <strong>${r} × ${c} = ${item.n} · ${rhyme}</strong>
          <p>${item.tip}</p>
        </div>
        <div class="mn-actions">
          <button type="button" class="btn gold" data-mn="morph">${svg('swap')} 魔法变形 → ${r2} × ${c2}</button>
          ${goWorkshop ? `<button type="button" class="btn small blue" data-mn="workshop">去星星工坊摆一摆</button>` : ''}
        </div>
        <div class="mn-foot">工坊已集齐百变徽章：<b>${stat.lit} / ${stat.total}</b>${stat.mastered ? ' · 🏅 百变魔术师！' : ''}</div>
      </div>`, back, 'magicnums', 'magicnums');

      const sheet = document.querySelector('.sheet.magicnums');
      function updatePositions() {
        const [rows, cols] = item.pairs[form];
        const [orows, ocols] = item.pairs[1 - form];
        const nextPts = coords(item.n, rows, cols);
        const nodes = sheet.querySelectorAll('.mn-star');
        nodes.forEach((el, i) => {
          el.style.left = nextPts[i].x + '%';
          el.style.top = nextPts[i].y + '%';
        });
        const newRhyme = window.Lessons.rhyme(rows, cols);
        sheet.querySelector('.mn-stage').setAttribute('aria-label', `${item.n} 颗星排成 ${rows} 排，每排 ${cols} 颗`);
        sheet.querySelector('.mn-tag').textContent = `${rows} × ${cols} = ${item.n}`;
        sheet.querySelector('.mn-eq strong').textContent = `${rows} × ${cols} = ${item.n} · ${newRhyme}`;
        sheet.querySelector('[data-mn="morph"]').innerHTML = `${svg('swap')} 魔法变形 → ${orows} × ${ocols}`;
        speak?.(`${newRhyme}！`);
      }

      sheet.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b || !sheet.contains(b)) return;
        if (b.dataset.mnNum) {
          item = get(Number(b.dataset.mnNum)) || item;
          form = 0;
          sound('flip');
          render();
          speak?.(window.Lessons.rhyme(item.pairs[0][0], item.pairs[0][1]));
        } else if (b.dataset.mn === 'morph') {
          form = 1 - form;
          sound('starlight');
          updatePositions();
        } else if (b.dataset.mn === 'workshop') {
          goWorkshop?.(item.n);
        }
      });
    }

    render();
    speak?.(window.Lessons.rhyme(item.pairs[0][0], item.pairs[0][1]));
  }

  window.SproutMagicNums = Object.freeze({ all, get, partner, coords, progress, open });
})();
