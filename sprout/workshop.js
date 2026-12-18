// 工坊与冒险共用同一个战斗引擎。试招拥有独立场景，不接入奖励和存档。
(() => {
  'use strict';
  const F = window.SproutForge;
  const { items, rank } = window.Charms;
  function create({ modal, art, svg, btn, picture, sound }) {
    let data, tier, battle, back, selected, classic, frame;
    const current = () => battle?.gear ?? data.gear;
    const owned = id => data.owned.includes(id);
    const usable = id => owned(id) || battle?.picked.includes(id);
    function featured(ids) {
      if (ids.includes(current())) return current();
      return ids.filter(usable).pop() ?? ids[0];
    }
    function open(opts) {
      ({ data, tier, battle, back } = opts);
      classic = !!battle && current() < 5;
      selected = classic || current() >= 5 ? current() : data.owned.filter(i => i >= 5).pop() ?? 5;
      draw();
    }
    function refresh(id, acquired, stats) {
      battle = stats;
      selected = id;
      classic = id < 5;
      draw(acquired);
    }
    function select(arg) {
      if (arg === 'try') {
        if (document.querySelector('.forge-stage canvas')) return draw();
        demo();
        return;
      }
      if (arg === 'classic' || arg === 'new') {
        classic = arg === 'classic';
        selected = classic ? (current() < 5 ? current() : 0) : current() >= 5 ? current() : 5;
      } else {
        const id = Number(arg);
        if (!F.valid(id)) return;
        selected = id;
        classic = id < 5;
      }
      draw();
    }
    function path({ ids }) {
      return ids.map((id, index) => {
        const picked = usable(id);
        const cls = 'forge-step' + (picked ? ' known' : '');
        return (index ? svg('right') : '') + btn('forge:' + id,
          art(items[id].icon) + '<i>' + svg(picked ? 'check' : 'lock') + '</i>',
          cls, items[id].name + (owned(id) ? '，已获得' : picked ? '，本关拾取' : '，查看进化'),
          'aria-pressed="' + (id === selected) + '"');
      }).join('');
    }
    function tower({ ids, title }) {
      const id = featured(ids);
      const got = ids.filter(owned).length;
      const lit = ids.includes(current());
      const badge = lit ? '<i>' + svg('check') + '</i>' : !owned(id) && usable(id) ? '<em>试用</em>' : '';
      const gems = ids.map(i => '<b' + (owned(i) ? ' class="lit"' : '') + '></b>').join('');
      return btn('forge:' + id, art(items[id].icon) + '<strong>' + title + '</strong><span>' + gems + '</span>' + badge,
        'forge-tile', title + '，已获得 ' + got + ' 种形态' + (lit ? '，已装备' : ''),
        'aria-pressed="' + ids.includes(selected) + '" style="--tint:' + items[id].color + '"');
    }
    function classicRow(it, id) {
      const use = usable(id), cost = F.price(data.owned, id), active = current() === id;
      const detail = use ? (owned(id) ? rank(tier, id) + ' 阶' : '本关拾取') : '';
      const button = btn((use ? 'equip:' : 'buy:') + id,
        use ? (active ? svg('check') + '已装备' : '装备') : battle ? svg('lock') : art('gold') + cost,
        'forge-price' + (active ? ' worn' : ''), use ? '装备' + it.name : '购买' + it.name + '，' + cost + '金币',
        use ? 'aria-pressed="' + active + '"' : battle || data.gold < cost ? 'disabled' : '');
      return '<div class="forge-old">' + btn('forge:' + id,
        art(it.icon) + '<span>' + it.name + ' <small>' + detail + '</small></span>', 'forge-look',
        '查看' + it.name, 'aria-pressed="' + (selected === id) + '"') + button + '</div>';
    }
    function option(id, line) {
      const cost = F.price(data.owned, id);
      const active = current() === id;
      const next = line && line.ids.find(n => !owned(n));
      if (usable(id)) {
        if (!active) return btn('equip:' + id, owned(id) ? '装备' : '本关装备', 'forge-buy', '装备' + items[id].name);
        if (!battle && next && next === id + 1)
          return btn('forge:' + next, '查看进化' + svg('right'), 'forge-buy', '查看进化为' + items[next].name);
        return '<span class="forge-equipped">' + svg('check') + (owned(id) ? '已装备' : '本关试用中') + '</span>';
      }
      if (battle) return '<span class="forge-equipped">回家可购买</span>';
      if (cost === null) return btn('forge:' + next, '先看' + items[next].name, 'forge-buy prev');
      const action = !cost ? '免费领取' : F.get(id)?.stage ? '进化' : '购买';
      return btn('buy:' + id, action + (cost ? art('gold') + cost : ''), 'forge-buy',
        (cost ? '花 ' + cost + ' 金币' : '') + action + '并装备' + items[id].name,
        data.gold < cost ? 'disabled' : '');
    }
    function draw(acquired = false) {
      cancelAnimationFrame(frame);
      const id = selected, item = items[id], line = classic ? null : F.routes[item.route];
      const got = data.owned.filter(i => i >= 5).length;
      const price = F.price(data.owned, id);
      const caption = acquired ? (item.stage ? '进化成功' : '获得新武器') : current() === id ? '已装备'
        : owned(id) ? '已获得' : usable(id) ? '本关拾取' : !price && price !== null ? '首件免费'
          : classic ? '经典武器' : item.stage ? '第 ' + (item.stage + 1) + ' 形态' : '基础形态';
      const helper = battle ? '本关拾取的武器，通关前都能用' : classic ? '点击武器看招式，点金币购买'
        : !got ? '第一件基础武器免费，任选一件！' : price > data.gold ? '还差 ' + (price - data.gold) + ' 金币，打败首领就能赚'
        : '点小图看进化，试招不花金币';
      const html = `
        <div class="forge-head">
          <div class="forge-tabs">
            ${btn('forge:new', art('gear5') + '进化工坊', '', '', 'aria-pressed="' + !classic + '"')}
            ${btn('forge:classic', art('gear0') + '经典武器', '', '', 'aria-pressed="' + classic + '"')}
          </div>
          <div class="forge-wallet">${art('gold')} ${data.gold}</div>
        </div>
        <div class="forge-main">
          <div class="forge-collection">
            <div class="forge-grid${classic ? ' classics' : ''}">
              ${classic ? items.slice(0, 5).map(classicRow).join('') : F.routes.map(tower).join('')}
            </div>
            <div class="forge-count"><span>${art('bag')} ${classic ? data.owned.length - got + ' / 5' : got + ' / ' + F.items.length}</span>${helper}</div>
          </div>
          <div class="forge-side${acquired ? ' forged' : ''}" style="--tint:${item.color}">
            <div class="forge-stage">
              ${art('night', 'forge-sky')}<div class="forge-beams"></div>
              <div class="forge-ring"></div>
              ${art(item.icon, 'forge-feature', item.name)}
              <b role="status">${caption}</b>
            </div>
            <div class="forge-desc"><strong>${item.name}</strong><p>${item.tip}</p></div>
            <div class="forge-path">${line ? path(line) : '<span>第 ' + (tier + 1) + ' 级 · 施法间隔缩短 ' + tier + '%</span>'}</div>
            <div class="forge-choices">${btn('forge:try', svg('play') + '试招', 'forge-test', '免费试招')}
              ${option(id, line)}</div>
          </div>
        </div>`;
      modal(battle ? '武器库' : '武器商店', html, () => { cancelAnimationFrame(frame); back(); }, 'forge', 'armory');
    }
    async function demo() {
      const stage = document.querySelector('.forge-stage');
      if (!stage) return;
      const id = selected, reduced = data.reduced;
      const canvas = document.createElement('canvas');
      canvas.width = 960;
      canvas.height = 440;
      canvas.setAttribute('aria-label', items[id].name + '试招');
      stage.append(canvas);
      const button = document.querySelector('.forge-test');
      button.innerHTML = svg('back') + '收起';
      button.setAttribute('aria-label', '收起试招');
      const artSet = {};
      const keys = ['kididle', 'actstep1', 'actcast', 'star', 'heart', 'hedgehog', 'hedgehog2', 'squirrel', 'squirrel2',
        'gear' + id, 'gear3', 'gear4', 'owl', 'owl2'];
      try {
        await Promise.all(keys.map(async k => { artSet[k === 'kididle' ? 'idle' : k] = await picture(k); }));
      } catch {
        if (canvas.isConnected) draw();
        return;
      }
      if (!canvas.isConnected) return;
      stage.classList.add('demonstrating');
      const ctx = canvas.getContext('2d'), paint = window.Charms.createPainter(ctx, artSet, reduced);
      const tile = { x: 0, end: 760, y: 265 };
      const hero = { x: 99, y: tile.y, dx: 0, dy: 0, stride: 0, bounce: 0, on: tile, dir: 1 };
      let previous = 0, time = 0;
      const game = window.createBattle({
        island: 1, stage: 1, hero, hp: 2, gear: id, owned: [id], picked: [id], training: true,
        platforms: [296, 446, 574].map(x => ({ x, end: x + 120, y: tile.y })),
        road: { tile, start: 0, landing: { x: 800 }, gate: 945 },
        emit(type, e) {
          paint.event(type, e);
          if (type === 'cast') sound.play('cast' + id);
          if (type === 'burst' || type === 'sleep') sound.play(type === 'sleep' ? 'heal' : 'burst');
        },
      });
      // 木桩多接几次招。冰冻和回旋不能在第一个接触点就消失。
      for (const target of game.state().monsters) target.hp = target.maxHp = 5;
      function animate(now) {
        if (!canvas.isConnected) return;
        const dt = previous && !document.hidden ? Math.min((now - previous) / 1000, 0.05) : 0;
        previous = now;
        time += dt;
        for (let t = 0; t < dt; t += 1 / 90) {
          const step = Math.min(1 / 90, dt - t);
          paint.tick(step);
          game.update(step, time > 0.35 && time < 3.45 && game.state().monsters.length > 0, false);
        }
        const state = game.state();
        ctx.setTransform(1.2, 0, 0, 1.2, 12, 0);
        ctx.clearRect(-10, 0, 800, 370);
        paint.world(state, time, 0, 800);
        window.SproutMotion.draw(ctx, artSet, hero, { time, kid: true, reduced, gear:id, attack:state.cast / 0.24 });
        paint.front(state, time, hero, false);
        if (time < 4.2) frame = requestAnimationFrame(animate);
        else draw();
      }
      frame = requestAnimationFrame(animate);
    }
    return { open, select, refresh };
  }
  window.SproutWorkshop = { create };
})();
