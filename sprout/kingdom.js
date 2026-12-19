// 星狮王国只借用九岛的地形和战斗节奏，不写入九九表的答题、错题或星章。
window.SproutKingdom = (() => {
  'use strict';
  const routes = [
    [2, 2, '晨风丘陵'], [5, 3, '花雨小径'], [8, 4, '潮汐码头'],
    [10, 5, '流光溪谷'], [14, 6, '晚霞集市'], [17, 2, '蘑菇灯林'],
    [20, 7, '极光雪原'], [23, 8, '繁星矿脉'], [26, 9, '金色城门'], [27, 9, '日耀王座'],
  ].map(([n, a, title], i) => ({ n, a, title, b: 10 + i, island: Math.ceil(n / 3) }));
  const valid = (x, min, max) => Number.isInteger(x) && x >= min && x <= max;
  const route = b => valid(b, 10, 19) ? routes[b - 10] : null;
  const mainLevels = Array.from({ length: 27 }, (_, i) => i + 1);
  const completed = levels => mainLevels.filter(n => valid(levels?.[n], 1, 3)).length;
  const unlocked = levels => completed(levels) === mainLevels.length;
  const blank = () => ({ cleared: 0, seen: [], companion: false, princePaid: 0 });
  const code = (a, b) => b * 10 + a;
  const validCode = key => valid(key, 101, 199) && key % 10 !== 0;
  function clean(raw, levels) {
    if (!unlocked(levels) || !raw) return blank();
    const cleared = valid(raw.cleared, 0, 10) ? raw.cleared : 0;
    const seen = Array.isArray(raw.seen) ? [...new Set(raw.seen.filter(validCode))] : [];
    // 只有当前最新一关可能已击败王子、尚未击败狮王。
    const princePaid = valid(raw.princePaid, 16, 19) && raw.princePaid === cleared + 10 ? raw.princePaid : 0;
    return { cleared, seen, companion: cleared === 10 && raw.companion === true, princePaid };
  }
  const next = k => Math.min(19, k.cleared + 10);
  const available = (data, b) => unlocked(data.levels) && !!route(b) && b <= next(data.kingdom);
  const waves = b => b < 16 ? 1 : 2;
  const royal = cp => !cp?.chapter ? '' : cp.chapter < 13 || (cp.chapter >= 16 && !cp.wave) ? 'cub' : 'king';
  const name = role => role === 'cub' ? '小星王子' : '日耀狮王';
  const icon = (role, cls = 'icon') => '<img class="' + cls + '" src="' + window.SproutRoyals.icon(role) +
    '" alt="' + name(role) + '" draggable="false">';
  const cleared = (k, b) => b < k.cleared + 10;
  function reward(k, b, wave) {
    if (cleared(k, b) || (!wave && k.princePaid === b)) return 5;
    if (!wave && waves(b) === 2) k.princePaid = b;
    if (wave && k.princePaid === b) k.princePaid = 0;
    return 30 + 5 * Math.floor((b - 10) / 3);
  }
  function factor(k, b) {
    const start = route(b).a;
    // 先展示推荐例子，重玩优先补没看过的组合。
    for (let j = 0; j < 9; j++) {
      const a = (start - 1 + (start === 9 ? 9 - j : j)) % 9 + 1;
      if (!k.seen.includes(code(a, b))) return a;
    }
    return start;
  }
  function record(k, a, b) {
    const id = code(a, b);
    if (valid(a, 1, 9) && route(b) && !k.seen.includes(id)) k.seen.push(id);
  }

  // 星路只放十个可点的岛，徽章、连线和锁的位置均跟随同一组坐标。
  // 上下两排至少隔开 46%，给岛名和手指留出空隙。
  const points = [[10,29],[30,21],[50,29],[70,20],[90,29],[90,75],[70,81],[50,75],[30,80],[10,75]];
  function chart(data, selected, ui) {
    const { art, btn, svg, header, dust } = ui;
    const k = data.kingdom, cp = data.voyage;
    const preview = !unlocked(data.levels);
    const line = points.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ');
    const stops = routes.map(({ b, title, island }, i) => {
      const [x, y] = points[i], lock = preview || b > next(k), done = cleared(k, b);
      const state = lock ? '未解锁' : cp?.chapter === b ? '继续' : done ? '已通关' : '出发';
      const badge = lock ? svg('lock') : cp?.chapter === b ? svg('play') : done ? svg('check') : art('star');
      return btn('selectStar:' + b, art(i === 9 ? 'crown' : 'isle' + island, 'orbit-isle') +
        (window.StarTrail?.stamp(data.trail,b,true) || '') + '<span>× ' + b + '</span><i>' + badge + '</i>', 'orbit-stop' + (lock ? ' sealed' : done ? ' lit' : ''),
        (preview ? '预览' : '') + title + ' × ' + b + '，' + state, 'style="left:' + x + '%;top:' + y + '%" aria-pressed="' +
        (selected === b) + '" aria-disabled="' + (lock && !preview) + '"');
    }).join('');
    const cinema = preview ? '<span class="kingdom-seal">' + svg('lock') + '未解锁</span>' :
      btn('screening', art('book') + '乘法放映室', 'btn cinema-link');
    const goal = preview ? '<span>点点小岛，看看谁在守关！</span>' :
      k.cleared === 10 ? btn('lionPet', icon('cub') + (k.companion ? '让王子休息' : '带上王子'),
      'btn pet-link', '', 'aria-pressed="' + k.companion + '"') : '<span>全部通关，和小星王子做伙伴！</span>';
    return art('night', 'sky') + dust(50) + header('星狮王国', 'map', cinema) +
      '<div class="orbit-layout' + (preview ? ' orbit-preview' : '') + '"><section class="orbit-board">' +
      '<div class="orbit-status"><b>9 × 19　进阶篇</b><span>' + art('crown') +
      (preview ? '地图预览' : k.cleared + ' / 10') + '</span></div><div class="orbit-track">' +
      '<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="' + line +
      '"/><path d="' + line + '" pathLength="100" stroke-dasharray=".65 1.5"/></svg>' +
      stops + '</div><div class="orbit-goal">' + goal + '</div></section>' +
      '<section class="orbit-detail" aria-live="polite">' + detail(data, selected, ui) + '</section></div>';
  }
  function detail(data, b, { art, btn, svg }) {
    const track = route(b), k = data.kingdom;
    const pair = waves(b) === 2;
    const role = royal({ chapter: b });
    const portrait = '<div class="orbit-portrait' + (pair ? ' duo' : '') + '">' + icon(pair ? 'king' : role, 'sun-lion') +
      (pair ? icon('cub', 'little-lion') : '') + '<b>' + (pair ? '星狮父子接力' : name(role)) +
      '</b></div><div class="orbit-trip"><h2>' + track.title + '</h2>';
    const count = completed(data.levels), total = mainLevels.length;
    if (count < total) {
      const canVanguard = window.SproutPlacement?.vanguardUnlocked(data.levels) && b <= 14;
      const trialBtn = canVanguard
        ? btn('vanguard:' + b, art('gear5') + '先遣光剑切 ×' + b, 'btn gold orbit-go', '提前用光剑切开 ' + track.a + ' 乘 ' + b)
        : '';
      return portrait + '<p>' + art('star') + '乘法星阵　' + track.a + ' × ' + b + '</p>' +
        '<div class="orbit-unlock"><span>九九冒险 <b>' + count + ' / ' + total + ' 关</b></span>' +
        '<progress aria-label="九九冒险通关进度" max="' + total + '" value="' + count + '"></progress>' +
        '<strong>' + (canVanguard ? '已解锁星狮先遣体验！过全 27 关开启完整冒险' : '再过 ' + (total - count) + ' 关就能解锁！') + '</strong></div>' +
        trialBtn + '</div>';
    }
    const current = data.voyage?.chapter === b;
    const go = current ? '继续冒险' : cleared(k, b) ? '再闯一次' : '出发';
    const a = current ? data.voyage.factor : factor(k, b);
    const bridge = current ? !!data.voyage.rain?.slots[3] && data.voyage.idx <= 3 : data.rainbow;
    const hint = current && data.voyage.boss ? '继续第 ' + (data.voyage.wave + 1) + ' 战' :
      bridge ? '可以看演示过桥' : current && data.voyage.watched ? '星阵已经点亮' : '跟小芽一起看星阵';
    return portrait + '<p>' + art('star') + '看动画　' + a +
      ' × ' + b + '</p><small>' + hint + '</small>' +
      btn('voyage:' + b, svg('play') + go, 'btn gold orbit-go') + '</div>';
  }

  // 九十个例子均可在放映室自由回看，不影响关卡、星星和金币。
  function library(k, b, { art, btn, header, dust, svg }, slicing = false) {
    const buttons = routes.map(({ b: number }) => btn('reel:' + number, '×' + number,
      'reel-tab', '', 'aria-pressed="' + (b === number) + '"')).join('');
    const films = Array.from({ length: 9 }, (_, j) => {
      const a = j + 1, id = code(a, b), seen = k.seen.includes(id);
      return btn((slicing ? 'cutFilm:' : 'watch:') + id, art(seen ? 'star' : 'gem') + '<b>' + a + ' × ' + b + '</b>',
        'film-btn' + (seen ? ' seen' : ''), (slicing ? '切开 ' : '播放 ') + a + ' 乘 ' + b + (seen ? '，已看过' : ''));
    }).join('');
    return art('night', 'sky') + dust(35) + header('乘法放映室', 'kingdom', '<span class="film-count">' +
      art('star') + k.seen.length + ' / 90</span>') + '<section class="film-room">' +
      '<div class="reel-tabs">' + buttons + '</div><div class="film-body"><div class="film-host">' +
      art('jump', 'film-rabbit') + '<div class="film-mode" role="group" aria-label="选择玩法">' +
      btn('filmMode:' + b, svg('play') + '看动画', 'film-play', '', 'aria-pressed="' + !slicing + '"') +
      btn('cutMode:' + b, art('gear5') + '我来切', 'film-cut', '', 'aria-pressed="' + slicing + '"') +
      '</div></div><div class="film-grid" aria-label="' + (slicing ? '选择星阵切一刀' : '选择乘法动画') + '">' +
      films + '</div></div></section>';
  }
  return { routes, route, unlocked, blank, clean, code, validCode, next, available, waves, royal, name, icon,
    cleared, reward, factor, record, chart, detail, library };
})();
