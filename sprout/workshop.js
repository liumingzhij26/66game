// 工坊与冒险共用同一个战斗引擎。试招拥有独立场景，不接入奖励和存档。
(() => {
  'use strict';
  const F = window.SproutForge;
  const { items, rank } = window.Charms;
  const melee = window.createBattle.melee;
  const range = id => melee(id) ? '近战' : '远程';
  // 手机上的轻微滑动有时只产生 touchend，没有 click。只接管这两个标签的单指点按，
  // 抬手时仍走原来的按钮逻辑，鼠标、键盘和辅助设备继续使用原生 click。
  function bindTabs(tabs) {
    let press;
    function clear() {
      press?.button.classList.remove('touched');
      press = null;
    }
    function matches(touch) {
      return press && touch?.identifier === press.id &&
        Math.hypot(touch.clientX - press.x, touch.clientY - press.y) <= 20;
    }
    tabs.addEventListener('touchstart', e => {
      clear();
      const button = e.target.closest('button');
      if (!button || e.touches.length !== 1 || !e.cancelable) return;
      e.preventDefault(); // 禁止浏览器在面板更新后再补发一次点击。
      const t = e.touches[0];
      press = { button, id:t.identifier, x:t.clientX, y:t.clientY };
      button.classList.add('touched');
    }, {passive:false});
    tabs.addEventListener('touchmove', e => {
      if (e.touches.length !== 1 || !matches(e.touches[0])) clear();
    }, {passive:true});
    tabs.addEventListener('touchcancel', clear);
    tabs.addEventListener('touchend', e => {
      const t = e.changedTouches[0];
      const button = press?.button;
      const hit = !e.touches.length && matches(t) &&
        document.elementFromPoint(t.clientX,t.clientY)?.closest('button') === button;
      clear();
      if (hit) button.click();
    });
  }
  function create({ modal, art, svg, btn, picture, sound, day, trialAnswer, trialWin }) {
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
      if (arg === 'trial') {
        if (battle) return;
        const session = F.beginTrial(data, selected, day);
        if (!session) return;
        cancelAnimationFrame(frame);
        window.SproutTrials.open({
          session, id:selected, reduced:data.reduced, modal, art, svg, sound, trialAnswer, trialWin,
          back() {
            draw(session.won);
            document.querySelector('.forge-trial, .forge-step[aria-pressed=true]')?.focus({preventScroll:true});
          },
        });
        return;
      }
      if (arg === 'try') {
        const canvas = document.querySelector('.forge-stage canvas');
        if (canvas) return stopDemo(canvas);
        demo();
        return;
      }
      if (arg === 'classic' || arg === 'new') {
        if (classic === (arg === 'classic')) return;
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
        'forge-tile', range(id) + '，' + title + '，已获得 ' + got + ' 种形态' + (lit ? '，已装备' : ''),
        'aria-pressed="' + ids.includes(selected) + '" style="--tint:' + items[id].color + '"');
    }
    // 只调整武器架的位置，路线、装备编号与进化顺序保持不变。
    function rack(close) {
      const title = close ? '近战 · 靠近打' : '远程 · 站远打';
      const lines = F.routes.filter(line => !!melee(line.ids[0]) === close);
      return '<div class="forge-rack' + (close ? ' close-range' : '') + '" role="group" aria-label="' + title + '">' +
        '<div class="forge-heading">' + title + '</div><div class="forge-grid">' + lines.map(tower).join('') + '</div></div>';
    }
    function classicRow(it, id) {
      const use = usable(id), cost = F.price(data.owned, id), active = current() === id;
      const detail = range(id) + (use ? ' · ' + (owned(id) ? rank(tier, id) + ' 阶' : '本关拾取') : '');
      const button = btn((use ? 'equip:' : 'buy:') + id,
        use ? (active ? svg('check') + '已装备' : '装备') : battle ? svg('lock') : art('gold') + cost,
        'forge-price' + (active ? ' worn' : ''), use ? '装备' + it.name : '购买' + it.name + '，' + cost + '金币',
        use ? 'aria-pressed="' + active + '"' : battle || data.gold < cost ? 'disabled' : '');
      return '<div class="forge-old">' + btn('forge:' + id,
        art(it.icon) + '<span>' + it.name + ' <small>' + detail + '</small></span>', 'forge-look',
        '查看' + it.name + '，' + detail, 'aria-pressed="' + (selected === id) + '"') + button + '</div>';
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
      const trial = !battle && F.canTrain(data, id);
      const offer = trial && F.trialOffer(data, id, day());
      const caption = acquired ? (item.stage ? '进化成功' : '获得新武器') : current() === id ? '已装备'
        : owned(id) ? '已获得' : usable(id) ? '本关拾取' : !price && price !== null ? '首件免费'
          : classic ? '经典武器' : item.stage ? '第 ' + (item.stage + 1) + ' 形态' : '基础形态';
      const helper = battle ? '本关拾取的武器，通关前都能用' : classic ? '点击武器看招式，点金币购买'
        : offer ? (offer.cost ? '试炼可用半价勋章，连对 3 题免费' : '试炼里可以用今日勋章免费进化')
        : trial ? '试炼连对 3 题，免费进化！'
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
            ${classic ? '<div class="forge-grid classics">' + items.slice(0, 5).map(classicRow).join('') + '</div>'
              : '<div class="forge-racks">' + rack(true) + rack(false) + '</div>'}
            <div class="forge-count"><span>${art('bag')} ${classic ? data.owned.length - got + ' / 5' : got + ' / ' + F.items.length}</span>${helper}</div>
          </div>
          <div class="forge-side${acquired ? ' forged' : ''}" style="--tint:${item.color}">
            <div class="forge-stage">
              ${art('night', 'forge-sky')}<div class="forge-beams"></div>
              <div class="forge-ring"></div>
              ${art(item.icon, 'forge-feature', item.name)}
              <b role="status">${caption}</b>
            </div>
            <div class="forge-desc"><span class="forge-range${melee(id) ? ' close-range' : ''}">${range(id)}</span><strong>${item.name}</strong><p>${item.tip}</p></div>
            <div class="forge-path">${line ? path(line) : '<span>第 ' + (tier + 1) + ' 级 · 出招间隔缩短 ' + tier + '%</span>'}</div>
            <div class="forge-choices${trial ? ' with-trial' : ''}">${btn('forge:try', svg('play') + '试招', 'forge-test', '免费试招')}
              ${trial ? btn('forge:trial',F.trialTitle(id),'forge-trial',F.trialTitle(id) + '，连对三题免费进化') : ''}
              ${option(id, line)}</div>
          </div>
        </div>`;
      modal(battle ? '武器库' : '武器商店', html, () => { cancelAnimationFrame(frame); back(); }, 'forge', 'armory');
      bindTabs(document.querySelector('.forge-tabs'));
    }
    // 试招结束时不要替换整张面板，否则刚按下的标签会在抬手之前消失。
    function stopDemo(canvas) {
      if (!canvas.isConnected) return;
      cancelAnimationFrame(frame);
      canvas.parentElement.classList.remove('demonstrating');
      canvas.remove();
      const button = document.querySelector('.forge-test');
      button.innerHTML = svg('play') + '试招';
      button.setAttribute('aria-label', '免费试招');
    }
    async function demo() {
      const stage = document.querySelector('.forge-stage');
      if (!stage) return;
      const id = selected, reduced = data.reduced, close = !!melee(id);
      const canvas = document.createElement('canvas');
      canvas.width = 960;
      canvas.height = 440;
      canvas.setAttribute('aria-label', items[id].name + '试招');
      stage.append(canvas);
      const button = document.querySelector('.forge-test');
      button.innerHTML = svg('back') + '收起';
      button.setAttribute('aria-label', '收起试招');
      const artSet = {};
      const keys = ['kididle', 'actstep1', 'actstep2', 'actstep4', 'actcast', 'star', 'heart', 'hedgehog', 'hedgehog2', 'squirrel', 'squirrel2',
        'gear' + id, 'gear3', 'gear4', 'owl', 'owl2'];
      if (close) keys.push('actstep3', 'actstep5', 'actstep6');
      try {
        await Promise.all(keys.map(async k => { artSet[k === 'kididle' ? 'idle' : k] = await picture(k); }));
      } catch {
        stopDemo(canvas);
        return;
      }
      if (!canvas.isConnected) return;
      stage.classList.add('demonstrating');
      const ctx = canvas.getContext('2d'), paint = window.Charms.createPainter(ctx, artSet, reduced);
      const tile = { x: 0, end: 760, y: 265 };
      const hero = { x: close ? 22 : 99, y: tile.y, dx: 0, dy: 0, stride: 0, bounce: 0, on: tile, dir: 1 };
      // 炸弹试招留一只远处的靶子，能看出单次爆炸和飞去下一只的区别。
      const posts = close ? [152, 230] : id >= 25 && id <= 27 ? [248, 386, 656] : [296, 446, 574];
      let previous = 0, time = 0, hitStop = 0;
      const game = window.createBattle({
        island: 1, stage: 1, hero, hp: 2, gear: id, owned: [id], picked: [id], training: true,
        platforms: posts.map(x => ({ x, end: x + (close ? 90 : 120), y: tile.y })),
        road: { tile, start: 0, landing: { x: 800 }, gate: 945 },
        emit(type, e) {
          paint.event(type, e);
          if (type === 'cast') sound.play('cast' + id, e);
          if (type === 'rangedHit') sound.play('rangedHit' + e.gear, e);
          if (type === 'contact') {
            sound.play('contact' + e.gear);
            if (!reduced) hitStop = e.hitStop;
          }
          if (type === 'burst' || type === 'sleep') sound.play(type === 'sleep' ? 'heal' : 'burst');
        },
      });
      // 木桩多接几次招。冰冻和回旋不能在第一个接触点就消失。
      for (const target of game.state().monsters) target.hp = target.maxHp = close ? 8 : 5;
      // 近战先走到小怪跟前。打完一只再前进，演示跟冒险使用一样的攻击距离。
      function approach(dt) {
        const { monsters, melee: swing } = game.state();
        const gap = monsters.length ? monsters[0].x - hero.x - 96 : 0;
        const step = swing ? 0 : Math.min(270 * dt, Math.max(0, gap));
        hero.dx = step / dt;
        hero.x += step;
        hero.stride += step * .021;
        return gap <= 6;
      }
      function animate(now) {
        if (!canvas.isConnected) return;
        const dt = previous && !document.hidden ? Math.min((now - previous) / 1000, 0.05) : 0;
        previous = now;
        time += dt;
        for (let t = 0; t < dt; t += 1 / 90) {
          const step = Math.min(1 / 90, dt - t);
          if (hitStop > 1e-8) {
            hitStop -= step;
            continue;
          }
          paint.tick(step);
          const inReach = !close || approach(step);
          game.update(step, inReach && time > 0.35 && time < 3.45 && game.state().monsters.length > 0, false);
        }
        const state = game.state();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (close) ctx.setTransform(1.5, 0, 0, 1.5, 195, -65);
        else ctx.setTransform(1.2, 0, 0, 1.2, 12, 0);
        paint.world(state, time, 0, 800);
        const pose = { ...hero, dir:state.melee?.dir ?? state.kick?.dir ?? hero.dir };
        window.SproutMotion.draw(ctx, artSet, pose, { time, kid: true, reduced, gear:id, strideDir:hero.dir,
          attack:state.cast / .24, cast:state.cast, kick:state.kick, melee:state.melee });
        paint.front(state, time, hero, false);
        if (time < 4.2) frame = requestAnimationFrame(animate);
        else stopDemo(canvas);
      }
      frame = requestAnimationFrame(animate);
    }
    return { open, select, refresh };
  }
  window.SproutWorkshop = { create };
})();
