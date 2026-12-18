// 六六的收藏册。一套导航，抽屉里只渲染当前选中的条目。
(() => {
  'use strict';
  const X = window.Expedition;
  const titles = ['变身衣橱', '怪物图鉴', '隐藏地图'];
  const pageSize = 12;
  // 点头像时只演示一次蓄力和出招。切页后旧画布会自动停下。
  function scoutPortrait(panel, gear, reduced) {
    const canvas = panel.querySelector('[data-scout]');
    const weapon = panel.querySelector('.scout-loot img');
    const c = canvas.getContext('2d');
    function draw() {
      const start = performance.now();
      const frame = now => {
        if (!canvas.isConnected) return;
        const t = Math.max(0,(now-start)/1000);
        const still = reduced || t >= 1.32;
        const phase = still ? 'patrol' : t < .64 ? 'warn' : 'attack';
        const progress = still ? 0 : phase === 'warn' ? t/.64 : (t-.64)/.68;
        c.clearRect(0,0,canvas.width,canvas.height);
        c.save();
        c.translate(199,168);
        window.ScoutArt.draw(c, { gear, r:96, phase, progress }, t, weapon, still);
        c.restore();
        if (!still) requestAnimationFrame(frame);
      };
      frame(start);
    }
    if (weapon.complete && weapon.naturalWidth) draw();
    else weapon.addEventListener('load',draw,{once:true});
  }
  const petName = (key) => ({ bee: '蜜糖小蜂', ghost: '星光幽灵', dragon: '红宝小龙' })[key];
  const reward = (key) => X.hats[key] || petName(key) || X.forms.find((f) => f.id === key).name;
  function open({ art, svg, modal, btn, e, levels, exit, save, enter, companion = () => e.pet, islands, sound, initial, character, reduced }) {
    const set = [X.forms, X.creatures, X.secrets];
    const forge = window.SproutForge;
    let tab = 0;
    let cursors = [
      Math.max(
        0,
        X.forms.findIndex((f) => f.id === (initial || e.form)),
      ),
      0,
      0,
    ];
    const known = Object.keys(e.seen);
    cursors[1] = Math.max(
      0,
      X.creatures.findIndex((c) => c.id === known.at(-1)),
    );
    cursors[2] = Math.max(
      0,
      X.secrets.findIndex((s) => s.id === Number(initial) || (e.gates[s.id] !== 3 && !initial)),
    );
    if (Number(initial)) tab = 2;
    if (initial === 'monsters') tab = 1;
    const canvas = (id, hat = '') =>
      '<canvas width="256" height="256" data-form="' + id + '" data-hat="' + hat + '"></canvas>';
    const render = () => {
      const total = X.secrets.filter((s) => e.gates[s.id] === 3).length;
      const root = document.querySelector('.atlas');
      if (!root) return;
      const panel = root.querySelector('.atlas-pages');
      const n = cursors[tab];
      const chosen = set[tab][n];
      const offset = tab === 1 ? Math.floor(n/pageSize)*pageSize : 0;
      const showScout = tab === 1 && chosen.gear != null && !!e.seen[chosen.id];
      const nav = titles
        .map(
          (title, i) =>
            '<button data-page="' +
            i +
            '" aria-pressed="' +
            (i === tab) +
            '">' +
            art(['crown', 'owl', 'map'][i]) +
            title +
            '</button>',
        )
        .join('');
      const stage = (title, tag, pic, body, call, color = '#469fe8') =>
        '<article class="atlas-focus" style="--theme:' +
        color +
        '"><div class="atlas-view">' +
        art(tab === 2 ? 'dusk' : 'night', 'atlas-bg') +
        '<div class="atlas-halo"></div>' +
        art('meadow', 'atlas-shelf') +
        '<div class="atlas-portrait">' +
        pic +
        '</div></div>' +
        '<div class="atlas-cap"><small>' +
        tag +
        '</small><h3>' +
        title +
        '</h3><p>' +
        body +
        '</p>' +
        call +
        '</div></article>';
      let content = '',
        heading = '',
        subtitle = '';
      const key = (text, id, active = false) =>
        '<button class="btn small ' + (active ? '' : 'gold') + '" data-use="' + id + '">' + text + '</button>';
      const locked = (text) => '<span class="atlas-lock">' + svg('lock') + text + '</span>';
      const openForm = (f) => X.unlocked(e, levels, f);
      const gateFound = (id) => Object.hasOwn(e.gates, id) || levels >= 3 * id - 2;
      if (tab === 0) {
        heading = '选一种能力出发';
        subtitle = X.forms.filter(openForm).length + ' / 7';
        const f = chosen,
          on = e.form === f.id;
        const also = X.secrets.find((s) => s.prize === f.id);
        const note = also ? ' 或第 ' + also.id + ' 岛秘境' : '';
        content = stage(
          f.name,
          openForm(f) ? (on ? '已穿戴' : '能力已解锁') : '变身预览',
          canvas(f.id, e.hat),
          f.tip + (character ? '' : ' 预览为六六，能力也能给当前角色使用。'),
          openForm(f) ? key(on ? '换回原装' : '我要变身', 'form', on) : locked('通过第 ' + f.level + ' 关' + note),
          f.color,
        );
      }
      if (tab === 1) {
        heading = known.length === X.creatures.length ? '全部点亮！' : known.length >= 12 ? '浮岛探险家' : '发现小怪';
        subtitle = known.length + ' / ' + X.creatures.length;
        const c = chosen, r = e.seen[c.id];
        if (showScout) {
          const weapon = forge.get(c.gear);
          const island = Math.ceil(c.level / 3);
          const location = island + '-' + ((c.level-1)%3+1) + ' · 第 ' + c.part + ' 段';
          content = stage(
            c.name,
            '遇见 ' + r.count + ' 次　' + location,
            '<canvas data-scout="' + c.gear + '" width="384" height="288" role="img" aria-label="' + c.name + '"></canvas>',
            c.tip,
            '<div class="scout-loot">' + art(weapon.icon) + '击败可试用 ' + weapon.name + '</div>',
            weapon.color,
          );
        } else content = stage(
          r ? c.name : '神秘小怪',
          r ? islands[r.island - 1] + ' · 遇见 ' + r.count + ' 次' : '尚未遇见',
          art(c.id, r ? '' : 'silhouette'),
          r ? c.tip : '在各座岛上探险，遇到它就会点亮。',
          r
            ? '<div class="atlas-rhyme">' +
                c.a +
                ' × ' +
                c.b +
                ' = ' +
                c.a * c.b +
                '　' +
                Lessons.rhyme(c.a, c.b) +
                '</div>'
            : locked('还有 ' + (X.creatures.length - known.length) + ' 种待发现'),
          '#119897',
        );
      }
      if (tab === 2) {
        heading = '找到会发光的小岛';
        subtitle = total + ' / 9';
        const s = chosen,
          k = s.prize,
          found = gateFound(s.id),
          complete = e.gates[s.id] === 3;
        const isPet = !!petName(k),
          isHat = !!X.hats[k];
        const wearing = isPet ? companion() === k : isHat ? e.hat === k : e.form === k;
        const pic = complete
          ? isPet
            ? art(k)
            : isHat
              ? canvas(e.form, k)
              : canvas(k, e.hat)
          : art('isle' + s.id);
        content = stage(
          s.name,
          '第 ' + s.id + ' 岛 · ' + islands[s.id - 1],
          pic,
          complete
            ? '已获得 ' + s.gold + ' 金币和' + reward(k) + '。'
            : found
              ? '完成三道机关，获得 ' + s.gold + ' 金币和' + reward(k) + '。'
              : '打开本岛第一个宝箱，在天空点发光的' + s.door + '。',
          complete
            ? '<div class="atlas-prize">' +
                key(wearing ? '收起' : isPet ? '带上伙伴' : isHat ? '戴上' : '变身', 'prize', wearing) +
                (enter ? key('重玩', 'travel', true) : '') +
                '</div>'
            : found
              ? enter ? key('进入秘境 · ' + (e.gates[s.id] || 0) + ' / 3', 'travel') : locked('回到首页后可挑战')
              : locked('第 ' + s.id + ' 岛探险时开启'),
          '#db842d',
        );
      }
      const paging = tab === 1 ? '<button class="monster-page" data-flip-monsters>' +
        (offset ? svg('back') + '上一页' : '新小怪' + svg('right')) + '</button>' : '';
      const entries = tab === 1 ? X.creatures.slice(offset,offset+pageSize) : set[tab];
      const tiles = entries.map((item,pos) => {
          const i = offset + pos;
          const seen = tab === 0 ? openForm(item) : tab === 1 ? !!e.seen[item.id] : gateFound(item.id);
          const hidden = tab === 1 && !seen;
          const face =
            tab === 0
              ? canvas(item.id)
              : art(tab === 1 ? item.id : 'isle' + item.id, hidden ? 'silhouette' : '');
          const text = tab === 0 ? item.name.slice(0, 2) : hidden ? '？' : item.name;
          const icon = !seen
            ? svg('lock')
            : (tab === 0 && e.form === item.id) || (tab === 2 && e.gates[item.id] === 3)
              ? svg('check')
              : '';
          return (
            '<button data-tile="' +
            i +
            '" class="' +
            (seen ? 'found' : 'mystery') +
            '" aria-pressed="' +
            (i === n) +
            '">' +
            face +
            '<span>' +
            text +
            '</span>' +
            (icon ? '<i>' + icon + '</i>' : '') +
            '</button>'
          );
        })
        .join('');
      panel.innerHTML =
        '<div class="atlas-tabs">' +
        nav +
        '</div><div class="atlas-spread' + (showScout ? ' scout-spread' : '') + '">' +
        content +
        '<div class="atlas-list"><div class="atlas-counter">' +
        heading +
        '<b>' +
        subtitle +
        '</b>' + paging + '</div><div class="atlas-tiles set' +
        tab +
        '">' +
        tiles +
        '</div></div></div>';
      if (showScout) scoutPortrait(panel,chosen.gear,reduced);
      panel
        .querySelectorAll('canvas[data-form]')
        .forEach((el) => window.SproutTransform.preview(el, el.dataset.form, 0, el.dataset.hat));
    };
    function mount() {
      modal('六六的冒险图鉴', '<div class="atlas-pages"></div>', exit, 'atlas', 'atlas');
      render();
      const root = document.querySelector('.atlas');
      root.addEventListener('click', (ev) => {
        const b = ev.target.closest('button');
        if (!b || b.dataset.do) return;
        if (b.hasAttribute('data-page')) tab = +b.dataset.page;
        else if (b.hasAttribute('data-flip-monsters')) cursors[1] = cursors[1] >= pageSize ? 0 : pageSize;
        else if (b.hasAttribute('data-tile')) cursors[tab] = +b.dataset.tile;
        else if (b.dataset.use === 'travel') {
          const id = cursors[2] + 1;
          return enter?.(id, mount);
        } else if (b.dataset.use) {
          const f = set[tab][cursors[tab]];
          const k = tab === 0 ? f.id : f.prize;
          const property = petName(k) ? 'pet' : X.hats[k] ? 'hat' : 'form';
          if ((tab === 0 && !X.unlocked(e, levels, f)) || (tab === 2 && e.gates[f.id] !== 3)) return;
          e[property] = (property === 'pet' ? companion() : e[property]) === k ? '' : k;
          save(property);
          sound.play('transform');
          render();
          return;
        }
        sound.play('flip');
        render();
      });
    }
    mount();
  }
  window.SproutAtlas = { open, reward };
})();
