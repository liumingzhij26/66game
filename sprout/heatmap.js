// 9×9 星空热力图：把 45 句口诀的真实掌握程度（未探索/需提示/独立选对/金星/极速神星）一屏可视化。
(() => {
  'use strict';
  const labels = Object.freeze(['未探索', '需提示', '独立选对', '金星掌握', '极速神星']);

  function tierOf(key, data) {
    const fast = data.rush?.fast?.[key];
    if (fast && fast <= (window.SproutRush?.FAST_LIMIT || 2200)) return 4;
    if (data.post?.shiny?.includes(key) || data.recalls?.[key]?.retained) return 3;
    const f = data.facts?.[key];
    if (f?.first > 0) return 2;
    if (f?.total > 0) return 1;
    return 0;
  }

  function stats(data) {
    const counts = [0, 0, 0, 0, 0];
    const grid = [];
    for (let a = 1; a <= 9; a++) {
      for (let b = a; b <= 9; b++) {
        const key = `${a}x${b}`;
        const tier = tierOf(key, data);
        counts[tier]++;
        grid.push({ a, b, key, product: a * b, tier, ms: data.rush?.fast?.[key] || 0 });
      }
    }
    const lit = counts[2] + counts[3] + counts[4];
    return { counts, grid, lit, total: 45, gold: counts[3] + counts[4], fast: counts[4] };
  }

  function render(data, { btn }) {
    const s = stats(data);
    const cells = [];
    for (let r = 1; r <= 9; r++) {
      for (let c = 1; c <= 9; c++) {
        if (c < r) {
          cells.push('<span class="hm-blank" aria-hidden="true"></span>');
        } else {
          const key = `${r}x${c}`;
          const tier = tierOf(key, data);
          const ms = data.rush?.fast?.[key];
          const title = `${r} × ${c} = ${r * c}（${labels[tier]}${ms ? ' · ' + (ms / 1000).toFixed(1) + '秒' : ''}）`;
          cells.push(btn(`heat:${r}-${c}`,
            `<b>${r * c}</b><small>${r}×${c}</small>${tier === 4 ? '<i>⚡</i>' : tier === 3 ? '<i>★</i>' : ''}`,
            `hm-cell hm-t${tier}`, title));
        }
      }
    }
    const legend = labels.map((name, i) => `<span class="hm-leg"><b class="hm-dot hm-t${i}"></b>${name}</span>`).join('');
    return `<div class="hm-wrap">
      <div class="hm-top">
        <div class="hm-summary">已点亮 <b>${s.lit}/45</b> · 金星 <b>${s.gold}</b> · ⚡极速 <b>${s.fast}</b></div>
        ${btn('rush', '⚡ 挑战极速塔刷神星', 'btn small gold')}
      </div>
      <div class="hm-grid" role="grid" aria-label="九九乘法星空热力图">${cells.join('')}</div>
      <div class="hm-legend">${legend}</div>
      <p class="hm-note">点任意一颗星就能跳回这句口诀看排法或专项练习！</p>
    </div>`;
  }

  window.SproutHeatmap = Object.freeze({ labels, tierOf, stats, render });
})();
