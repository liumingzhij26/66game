// 灵宠随关卡进度解锁，旧存档直接读取已有星章，不另存一份名单。
(() => {
  'use strict';
  function list(data, src) {
    const levels = data.levels || {};
    const cleared = data.kingdom?.cleared || 0;
    const guardian = (id, name, n) => ({
      id, name, src: src(id), open: levels[n] > 0, how: '通关第 ' + n + ' 关',
    });
    const royal = (id, name, n) => ({
      id, name, get src() { return window.SproutRoyals.icon(id); }, open: cleared >= n - 9, how: '通关进阶 ×' + n,
    });
    return [
      { id: 'prince', name: '小龙王子', src: window.SpiritArt.prince(), open: true, how: '初始免费' },
      guardian('rex', '熔岩龙王', 1),
      guardian('drake', '寒冰翼龙', 2),
      guardian('griffin', '金羽狮鹫', 3),
      royal('king', '日耀狮王', 13),
      royal('cub', '小星王子', 19),
    ];
  }

  function open(data, src, currentId, { modal, art, svg, back, choose }) {
    const pets = list(data, src);
    const active = pets.find(p => p.id === currentId && p.open);
    const featured = active || pets[0];
    const restTip = data.expedition?.pet ? '休息后换回原来的伙伴' : '随时可以再带上它';
    const portrait = (p, cls) => '<img src="' + p.src + '" alt="" class="' + cls + '" draggable="false">';
    const tiles = pets.map(p => {
      const here = p === active;
      const label = here ? '陪伴中' : p.open ? '带上我' : p.how;
      const badge = here ? svg('check') : p.open ? '' : svg('lock');
      return '<button type="button" class="spirit-tile" data-spirit="' + p.id + '" ' +
        (p.open ? 'aria-pressed="' + here + '"' : 'disabled') + (here ? ' disabled' : '') + '>' +
        portrait(p, 'spirit-face') + '<strong>' + p.name + '</strong>' +
        '<span>' + badge + label + '</span></button>';
    }).join('');
    const call = active
      ? '<button type="button" class="btn small" data-spirit="">让它休息</button>'
      : '<button type="button" class="btn small gold" data-join>带上它</button>';
    const html = `
      <div class="spirit-body">
        <section class="spirit-stage" aria-live="polite">
          ${art('night', 'spirit-sky')}
          <div class="spirit-scene">
            <div class="spirit-glow"></div>
            <i></i><i></i><i></i><i></i>
            ${art('cloud', 'spirit-cloud')}
            ${portrait(featured, 'spirit-star')}
          </div>
          <div class="spirit-caption">
            <b>${active ? '正在陪你冒险' : '初始免费'}</b>
            <h3>${featured.name}</h3>
            ${call}
            ${active ? '<small>' + restTip + '</small>' : ''}
          </div>
        </section>
        <section class="spirit-pack">
          <div class="spirit-heading">选一只陪你冒险 <span>已解锁 ${pets.filter(p => p.open).length} / ${pets.length}</span></div>
          <div class="spirit-tiles">${tiles}</div>
        </section>
      </div>
      <p class="spirit-note">花 <b>${art('star')} 3 颗星</b> 请灵宠讲解并答题。<span>同一题可以免费重播。</span></p>`;
    modal('灵宠乐园', html, back, 'spirits', 'spirits');
    document.querySelector('.sheet.spirits').addEventListener('click', event => {
      const button = event.target.closest('button[data-spirit],button[data-join]');
      if (!button || button.disabled) return;
      choose(button.dataset.spirit ?? featured.id);
    });
  }
  window.SproutSpirits = { list, open };
})();
