// 星芽奇旅 · 每两个宝箱之间是一场独立的小冒险。角色脚底坐标归场景管理，
// 这里仅更新小怪、魔法和碰撞，不改变角色速度或落点。时间单位为秒。
(() => {
  'use strict';

  const { abs, min, max, hypot, sin, cos, PI } = Math;
  const clamp = (v, a, b) => max(a, min(v, b));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const validGear = (i) => Number.isInteger(i) && i >= 0 && i < spells.length;
  // 同一条路使用固定名单，重开时槽位和已击败的编号不会变化。
  const habitats = [
    ['hedgehog', 'squirrel', 'owl'],
    ['bee', 'squirrel', 'frog', 'bee', 'hedgehog'],
    ['turtle', 'crab', 'owl', 'squirrel'],
    ['frog', 'bee', 'turtle', 'squirrel'],
    ['squirrel', 'bee', 'crab', 'turtle', 'frog'],
    ['mushroom', 'bee', 'frog', 'owl'],
    ['snowman', 'owl', 'snowman', 'ghost', 'crab', 'bee'],
    ['ghost', 'robot', 'dragon', 'turtle', 'owl', 'mushroom'],
    ['robot', 'dragon', 'turtle', 'ghost', 'frog', 'bee'],
  ];
  const flight = new Set(['owl', 'bee', 'ghost', 'dragon']);
  const shooters = new Set(['bee', 'frog', 'owl', 'crab', 'mushroom', 'snowman', 'dragon', 'robot']);
  const ranges = {
    hedgehog: 277,
    squirrel: 390,
    owl: 336,
    turtle: 266,
    frog: 283,
    bee: 328,
    ghost: 370,
    mushroom: 267,
    crab: 300,
    snowman: 358,
    dragon: 318,
    robot: 260,
  };
  const forms = new Set(['fire', 'ice', 'thunder', 'angel', 'knight', 'rainbow', 'super']);
  const enchanted = (id, power) => id === power || id === 'rainbow' || id === 'super';
  const guardians = ['rex', 'drake', 'griffin'];
  const volleyHitTime = 0.39;
  // 每组从低阶到高阶。平铺后的下标是存档中的装备编号，原有五件各自独立。
  // 近战没有弹速和弹道。reach 从角色中心量起，beats 是每一拍生效的秒数。
  // 同一个动作配置也交给画笔、试招场和辅助攻击，挥空只播动作。
  const close = (kind, reach, duration, beats, delay, power, extras) =>
    ({ kind, reach, duration, beats, delay, power, ...extras });
  const melee = gear => spells[gear]?.kind || '';
  // 弹道名决定实际飞行路径，force 只给持武器的手做后坐，不推走角色。
  const shot = (style, force, params) => ({ style, force, ...params });
  const spells = [
    [shot('star', 0.55, { speed: 865, r: 17, delay: 0.25, life: 0.74, power: 1 })],
    [close('crescent', 146, .26, [.08], .37, 2)],
    [shot('orbit', 0.72, { speed: 830, r: 25, delay: 0.46, life: 1.95, power: 1, turn: 0.67 })],
    [shot('meteor', 1.1, { speed: 685, r: 27, delay: 0.55, life: 0.99, power: 2, blast: 327, heavy: true })],
    [shot('snowball', 0.74, { speed: 765, r: 24, delay: 0.4, life: 0.9, power: 1, freeze: 1.65 })],
    [ // 5–8 利剑，快速上挑、大剑横扫、二连与三连
      close('sword', 124, .23, [.065], .32, 2),
      close('sword', 154, .29, [.11], .41, 3),
      close('sword', 130, .30, [.06, .18], .42, 2),
      close('sword', 142, .34, [.055, .155, .255], .47, 2),
    ],
    [ // 9–12 锤子，起手慢，第一拍就有较强的击退
      close('hammer', 110, .37, [.16], .55, 4),
      close('hammer', 114, .42, [.14, .30], .59, 3),
      close('hammer', 126, .40, [.18], .57, 6, { blast: 106 }),
      close('hammer', 132, .42, [.18], .58, 7, { blast: 118, chain: true }),
    ],
    [ // 13–15 探险枪
      shot('pea', 0.34, { speed: 1110, r: 14, delay: 0.15, power: 1 }),
      shot('twin', 0.64, { speed: 1200, r: 14, delay: 0.22, power: 1, count: 2 }),
      shot('beam', 1.05, { speed: 1830, r: 19, delay: 0.13, power: 1, pierce: true }),
    ],
    [ // 16–18 烈火
      shot('ember', 0.52, { speed: 845, r: 21, delay: 0.41, power: 2, blast: 180 }),
      shot('volcano', 1.38, { speed: 780, r: 29, delay: 0.47, power: 3, blast: 300, heavy: true }),
      shot('breath', 1.02, { speed: 925, r: 24, delay: 0.41, power: 1, blast: 340, count: 3 }),
    ],
    [ // 19–21 冰冻
      shot('shard', 0.48, { speed: 875, r: 21, delay: 0.29, power: 1, freeze: 1, pierce: true }),
      shot('bloom', 0.68, { speed: 835, r: 25, delay: 0.41, power: 2, freeze: 1.6, blast: 155 }),
      shot('blizzard', 0.9, { speed: 920, r: 33, delay: 0.36, power: 2, freeze: 2, blast: 300, pierce: true }),
    ],
    [ // 22–24 弯刀，贴身回旋
      close('crescent', 124, .32, [.07, .22], .45, 2),
      close('crescent', 130, .37, [.055, .17, .285], .51, 2),
      close('crescent', 150, .36, [.05, .16, .27], .50, 2),
    ],
    [ // 25–27 炸弹，连爆可以跨过第一圈爆风
      shot('bounce', 1.01, { speed: 690, r: 25, delay: 0.49, power: 3, blast: 250, heavy: true }),
      shot('relay', 1.13, { speed: 745, r: 26, delay: 0.48, power: 3, blast: 285, relay: true, heavy: true }),
      shot('seeker', 0.85, { speed: 805, r: 27, delay: 0.46, power: 3, blast: 325, relay: true, seek: 580, heavy: true }),
    ],
    [ // 28–30 龙卷风，跟着角色扫过两侧
      close('vortex', 111, .33, [.05, .20], .46, 2),
      close('vortex', 124, .37, [.045, .16, .275], .51, 2),
      close('vortex', 143, .43, [.04, .14, .24, .34], .60, 2),
    ],
    [ // 31–33 钻头在手中连续向前钻
      close('drill', 120, .27, [.05, .16], .38, 2),
      close('drill', 128, .33, [.05, .15, .25], .46, 2, { blast: 76 }),
      close('drill', 141, .36, [.04, .12, .20, .28], .50, 2),
    ],
    [ // 34–36 针刺，向身体四周伸出
      close('spike', 106, .24, [.06], .34, 3),
      close('spike', 119, .30, [.05, .19], .42, 2),
      close('spike', 135, .36, [.05, .16, .27], .5, 2),
    ],
    [ // 37–38 爆裂
      shot('nova', 0.84, { speed: 875, r: 22, delay: 0.24, power: 1, burst: true }),
      shot('clock', 0.7, { speed: 930, r: 23, delay: 0.22, power: 1, burst: true, slow: 3 }),
    ],
    [ // 39–40 睡觉
      shot('cloud', 0.32, { speed: 820, r: 22, delay: 0.25, power: 1, sleep: true }),
      shot('moon', 0.47, { speed: 860, r: 26, delay: 0.23, power: 1, sleep: true, shield: true }),
    ],
  ].flatMap((line, route) => line.map((spell) => ({ life: 1, ...spell, route })));

  // 装备编号与路线编号分开。示范、按键提示与实际判定用同一条规则。
  function defense(gear, move) {
    if (move === 'throw' && spells[gear]?.route === 5) return 'reflect';
    if (move === 'quake' && spells[gear]?.route === 6) return 'smash';
    return '';
  }

  // 预备和收招只供画面读取，不参与碰撞、选敌、冷却或存档。
  // 最后一击只演完当前一拍；即使手握连斩武器，也不会空放下一拍。
  function pose(s, winning, reduced) {
    if (!winning) return s.windup ? { ...s, melee: s.windup } : s;
    const end = s.follow;
    if (!end || reduced || winning >= .18) return end ? { ...s, follow: null } : s;
    const fade = 1 - smooth(clamp((winning - .045) / .135, 0, 1));
    const hand = end.melee || end.kick;
    const age = min(end.limit, hand.age + winning);
    const finish = { ...hand, age, fade };
    return { ...s, dir: hand.dir, cast: max(0, end.cast - winning),
      melee: end.melee ? finish : null, kick: end.kick ? finish : null };
  }

  function createBattle(options) {
    const { island, stage, index = 0, road, platforms, hero, emit = () => {}, boss = false, wave = 0 } = options;
    const level = (island - 1) * 3 + stage - 1;
    const rehearsal = boss && options.rehearsal;
    const chiefs = window.SproutChiefs;
    const chief = boss && chiefs?.at(level + 1, wave, options.royal || options.advanced);
    // 只读已经完成的口诀。练习场、工坊和首领招式演示不使用冒险彩蛋。
    const live = !rehearsal && !options.training;
    const pair = options.bladePair;
    const bladePair = live && Array.isArray(pair) && pair.length === 2 &&
      pair.every(n => Number.isInteger(n) && n >= 1 && n <= 19) && min(...pair) <= 9 ? [...pair] : null;
    const difficulty = Math.floor(level / 9);
    const advanced = options.advanced && !boss && !options.tutorial && !options.training;
    const scouts = window.SproutScouts;
    const visible = (x) => !options.visible || options.visible(x);
    const kinds = habitats[island - 1];
    let aid = 0;
    function setAid(value) {
      aid = [-1, 1, 2].includes(value) ? value : 0;
    }
    setAid(options.aid);
    // 第一关第一次试跳，先在对岸落稳，再拿到第一件道具。
    const schoolTile = options.tutorial && !boss && !level && !index ? platforms[1] : null;
    // 关卡越靠后，准备时间和反击时间越短。同一关中后出场的首领略快。
    const pace = (level + wave) / 28;
    const tier = Number.isInteger(options.tier) ? clamp(options.tier, 0, 27) : 0;
    // 拾取栏按路段编号存放，-1 表示尚未拾取。只在当前关有效。
    const picked = Array.from({ length: 5 }, (_, i) =>
      (boss || i <= index) && validGear(options.picked?.[i]) ? options.picked[i] : -1,
    );
    const owned = Array.isArray(options.owned) ? options.owned : [];
    // 地面宝物和小怪掉落分开保存。掉落只带到本关首领，不替换本段的地面试用武器。
    const loot = Array.isArray(options.loot) ? [...new Set(options.loot.filter(id => scouts?.get(id)))] : [];
    const available = spells.map((_, i) => i).filter((i) => !i || owned.includes(i) || picked.includes(i) || loot.includes(i));
    const defeated = [];
    const monsters = [];
    const shots = [];
    let slot = 0;
    const s = {
      gear: available.includes(options.gear) ? options.gear : 0,
      newGear: loot.includes(options.newGear) && options.gear !== options.newGear ? options.newGear : null,
      hp: Number.isInteger(options.hp) ? clamp(options.hp, 0, 3) : 3,
      available,
      monsters,
      shots,
      melee: null,
      kick: null,
      windup: null,
      follow: null,
      swap: null,
      pickup: null,
      invincible: boss ? options.ward || 0 : hero.x > road.start + 125 ? 1.6 : 0,
      cast: 0,
      hurt: 0,
      chill: 0,
      cage: 0,
      slow: 0,
      shield: false,
      rainShield: !boss && !rehearsal && options.rainShield === true,
      dreamShield: options.sleepSpent === true && options.dreamShield === true && !rehearsal,
      form: '',
      dir: hero.dir || 1,
    };
    let time = 0,
      rainStrike = boss && !rehearsal && options.rainStrike === true,
      learningUntil = 0,
      nextBlade = 0,
      nextWarning = 0,
      shieldSpent = !!options.shieldSpent,
      burstSpent = options.burstSpent === true,
      burstBonus = live && options.burstBonus === true,
      sleepSpent = options.sleepSpent === true,
      cooldown = 0,
      volley = 0,
      rhythm = 0,
      counterInput = 0,
      auto = false,
      finishArmed = false,
      heldLast = false,
      won = false;
    // 小芽继续躲招。只在最后一次真正的反击窗口接收新的按键，挡掉早先的飞弹和连击。
    const waitingForChild = m => boss && auto && m?.hp === 1 && options.myFinish?.();
    function setForm(id) {
      s.form = forms.has(id) && !rehearsal ? id : '';
      s.shield = s.rainShield || s.dreamShield || (!shieldSpent && enchanted(s.form, 'knight'));
    }
    setForm(options.form);
    function warningTime(seconds) {
      return seconds + (auto || rehearsal ? 0 : aid < 0 ? -0.095 : aid * 0.22);
    }

    if (!boss && picked[index] < 0) {
      // 每关轮换两种试用武器，长期使用则可到商店购买。
      const trials = [1 + (level % 4), 1 + ((level + 1) % 4)];
      const drop = trials[index % 2];
      const next = index === 0 && available.includes(drop) && !available.includes(trials[1]) ? trials[1] : drop;
      s.pickup = {
        x: schoolTile
          ? schoolTile.x + 120
          : min(road.tile.end - 45, road.start + 230 + (index ? ((level + index) % 3) * 7 : 0)),
        y: (schoolTile || road.tile).y - 72,
        r: 34,
        gear: validGear(options.trialGear) ? options.trialGear : next,
      };
    }

    function spawn(tile, scout, partner) {
      const id = slot++;
      if (!boss && Array.isArray(options.defeated) && options.defeated.includes(id)) {
        defeated.push(id);
        return;
      }
      const kind = scout ? scout.id : boss ? guardians[(level + wave) % 3] : kinds[(stage - 1 + index + id) % kinds.length];
      const elite = !boss && !scout && level >= 21 && index > 0 && id === (level + index) % (stage === 3 ? 3 : 2);
      const r = boss ? 86 : elite ? 46 : scout ? 34 : kind === 'bee' ? 31 : 38;
      let left = tile.x + r + 4;
      let right = min(tile.end - r - 4, road.gate - 154);
      // 试炼中相邻两只小怪靠近缺口，可用一发火球同时驱散。
      let perch =
        tile === schoolTile || (stage === 3 && id === 1) ? tile.end - 85 : tile.x + (id === 1 ? 127 : 84);
      if (scout) {
        // 同台分开巡逻。云路最窄的平台只有 264，不能让两只小怪叠在一起。
        const middle = (tile.x + tile.end) / 2;
        const onLeft = stage === 3 && partner === 1;
        const other = monsters.find(m => m.id === partner);
        perch = onLeft ? tile.x + 63 : tile.end - 63;
        if (onLeft) right = middle - r - 7;
        else left = middle + r + 7;
        if (other) {
          if (onLeft) other.left = middle + other.r + 7;
          else other.right = middle - other.r - 7;
          other.x = other.home = clamp(other.home, other.left, other.right);
        }
      }
      const home = clamp(boss ? road.start + 370 : perch, left, right);
      const maxHp = boss ? 3 + difficulty : scout ? 1 + difficulty + (advanced ? 1 : 0) :
        2 + Math.floor(level / 4) + (elite ? 2 : 0);
      const hp = boss && Number.isInteger(options.remaining) ? clamp(options.remaining, 1, maxHp) : maxHp;
      const m = {
        id,
        kind,
        boss,
        elite,
        ...(scout ? {scout,gear:scout.gear} : {}),
        flying: scout ? scout.flying : !boss && flight.has(kind),
        r,
        left,
        right,
        home,
        tile,
        maxHp,
        hp,
        x: home,
        y: 0,
        dir: -1,
        phase: 'patrol',
        progress: 0,
        flash: 0,
        frozen: 0,
      };
      if (kind === 'robot') {
        const delta = stage + 1;
        m.sequence = [delta, delta * 2, delta * 3];
        m.beat = 0;
      }
      if (kind === 'bee') m.swarm = [{}, {}];
      if (chief) {
        m.chief = chief;
        m.flying = chief === 'comet' || chief === 'jelly';
      }
      m.y = restingY(m);
      if (m.swarm) formation(m);
      if (boss) {
        if (options.royal === 'cub' || options.royal === 'king') m.royal = options.royal;
        // 第一座岛前两关允许先手。试炼首领会先亮出自己的招式。
        m.cue = !rehearsal && !chief && level < 3 && hp === maxHp ? 'open' : 'guard';
        m.turn = maxHp - hp;
        // 出场台词和招式分开。复活先站稳，陪练仍直接进入读招。
        m.duration = m.cue === 'open' ? 1.28 : chief && !rehearsal ? 1.55 : 0.65;
        m.combo = 0;
        m.landingXs = [];
      }
      monsters.push(m);
    }
    if (boss) {
      spawn(road.tile);
    } else {
      const ledges = platforms.filter(tile => tile.x > road.start && tile.x < road.landing.x);
      for (const tile of ledges) spawn(tile);
      // 先排完原来的编号，再追加小怪。读旧断点时不会把已击败的怪换成另一种。
      if (scouts && live && !options.tutorial && ledges.length) {
        scouts.plan(level+1, index, advanced).forEach((gear,i) => {
          const partner = (level+index+i) % ledges.length;
          spawn(ledges[partner], scouts.get(gear), partner);
        });
      }
    }

    function save() {
      return {
        gear: s.gear,
        hp: s.hp,
        defeated: [...defeated].sort((a, b) => a - b),
        picked: [...picked],
        ...(loot.length ? {loot:[...loot]} : {}),
        ...(s.newGear != null ? {newGear:s.newGear} : {}),
        ...(shieldSpent ? { shieldSpent: true } : {}),
        ...(burstSpent ? { burstSpent: true } : {}),
        ...(burstBonus ? { burstBonus: true } : {}),
        ...(sleepSpent ? { sleepSpent: true } : {}),
        ...(s.dreamShield ? { dreamShield: true } : {}),
        ...(s.rainShield ? { rainShield: true } : {}),
      };
    }
    function event(type, source, m, gear = s.gear, extra) {
      const data = {
        x: source ? source.x : hero.x,
        y: source ? source.y : hero.y - 68,
        hp: s.hp,
        gear,
      };
      if (m)
        Object.assign(data, {
          kind: m.kind,
          id: m.id,
          boss: m.boss,
          elite: m.elite,
          monsterHp: m.hp,
          maxHp: m.maxHp,
        });
      if (extra) Object.assign(data, extra);
      // 试招和实战共用终结帧。只传绘制属性，避免画笔反查已经移除或共用槽位的小怪。
      if (type === 'defeat') {
        const { kind, id, dir, r, royal, boss, phase, progress, duration, move, flying, armored } = m;
        data.actor = { kind, id, dir, r, royal, boss, phase, progress, duration, move, flying, armored, bolt: !!m.bolt };
        if (m.chief) Object.assign(data.actor, { chief, skill:m.skill, hp:m.hp, maxHp:m.maxHp });
        if (m.scout) data.actor.gear = m.gear;
        data.ground = m.tile.y;
      }
      if (type === 'cue') {
        Object.assign(data, { cue: m.cue, phase: m.phase, combo: m.combo, move: m.move,
          nextMove: m.nextMove, countered: m.countered });
        if (m.chief) Object.assign(data, { chief, skill:m.skill, nextSkill:m.nextSkill });
      }
      if (boss && type === 'death') {
        Object.assign(data, { move: m.move, combo: m.combo });
        if (m.combo === 2) data.previous = m.previous;
      }
      emit(type, data);
    }
    function equip(gear) {
      // 收起手里的近战武器，已离手的远程弹体保持原有轨迹。
      s.cast = rhythm = 0;
      s.melee = s.kick = s.windup = null;
      counterInput = 0;
      s.gear = gear;
      s.newGear = null;
      s.swap = { age: 0, duration: .3, gear };
    }
    function select(gear) {
      if (won || !s.hp || s.gear === gear || !available.includes(gear)) return false;
      equip(gear);
      event('switch');
      return true;
    }
    function cycle() {
      if (s.newGear != null) return select(s.newGear);
      // 快捷切换只取每条路线的最后一件，武器库仍可用 select 指定任一旧形态。
      const best = available.filter((id, i) => spells[id].route !== spells[available[i + 1]]?.route);
      const current = best.findIndex((id) => id >= s.gear);
      return select(best[(current + 1) % best.length]);
    }
    function collect() {
      const p = s.pickup;
      if (!p) return;
      p.y = (schoolTile || road.tile).y - 72 + sin(time * 3.4) * 7;
      if (schoolTile) {
        if (hero.on !== schoolTile) return;
        learningUntil = time + 2.25;
      } else if (p.cannon) {
        // 弹射时会飞过武器上方，经过它时也能带走这一段的试用武器。
        if (hero.x < p.x) return;
      } else if (hypot(p.x - hero.x, p.y - (hero.y - 66)) > 62) return;
      s.pickup = null;
      picked[index] = p.gear;
      if (!available.includes(p.gear)) {
        available.push(p.gear);
        available.sort((a, b) => a - b);
        // 保留已经在商店挑好的永久武器，按 K 可切到刚刚拾取的武器。
        if (!s.gear || (!owned.includes(s.gear) && !loot.includes(s.gear))) {
          equip(p.gear);
          cooldown = 0;
        }
      }
      event('pickup', p, null, p.gear);
    }

    // 以较小的胶囊体代表身体，披风和发尖擦过敌人也算成功闪避。
    function touchesHero(obj) {
      const dy = max(0, abs(obj.y - hero.y + 65) - 27);
      return hypot(obj.x - hero.x, dy) < obj.r + 25;
    }
    function safe() {
      if (
        schoolTile &&
        (hero.x < (s.pickup ? schoolTile.end : schoolTile.x) || hero.on?.rescue || time < learningUntil)
      )
        return true;
      return !boss && (hero.x < road.start + 124 || hero.x >= road.gate - 64 || hero.x >= road.forkStart);
    }
    function hurt(m) {
      if (auto || safe() || !s.hp || s.invincible > 0) return;
      if (rehearsal || (!boss && options.training)) {
        s.invincible = 1.55;
        s.hurt = 0.28;
        if (rehearsal) rehearsal.missed?.(m.move, m.combo);
        event(rehearsal ? 'touch' : 'hurt', null, m);
        return;
      }
      if (s.shield) {
        // 先用彩虹护盾，再用深眠和骑士护盾，切换变身不会补发。
        if (s.rainShield) s.rainShield = false;
        else if (s.dreamShield) s.dreamShield = false;
        else shieldSpent = true;
        setForm(s.form);
        s.invincible = 1.55;
        event('block', null, m);
        return;
      }
      s.hp--;
      if (m.skill === 'cage' && s.hp > 0) s.cage = .58;
      if (m.kind === 'snowman' || m.gear === 19) s.chill = 0.48;
      s.invincible = 1.55;
      s.hurt = 0.28;
      event('hurt', null, m);
      if (!s.hp) event('death', null, m);
    }
    function restingY(m) {
      if (m.chief) return m.tile.y - (m.flying ? 138 + 10 * sin(time * 3) : m.r);
      if (m.scout && m.flying) return m.tile.y - 110 + 11 * sin(time * 3 + m.id);
      if (m.kind === 'griffin' && !m.royal) return m.tile.y - 174 + 15 * sin(time * 3);
      if (m.kind === 'ghost') return m.tile.y - 85 + 15 * sin(time * 3);
      if (m.kind === 'bee') return m.tile.y - 144 + 21 * sin(time * 4.6 + m.id);
      if (m.kind === 'dragon') return m.tile.y - 96 + 9 * sin(time * 4);
      return m.tile.y - (m.kind === 'owl' ? 176 + 14 * cos(time * 3 + m.id) : m.r);
    }
    function phase(m, name, duration) {
      if (name === 'rest' && m.bolt) m.bolt = null;
      m.phase = name;
      m.progress = 0;
      m.duration = duration;
      m.x0 = m.x;
      m.y0 = m.y;
    }
    function bossThrow(m, landingX) {
      const x = m.x + m.dir * 19,
        y = m.y - 14;
      const flight = 0.45;
      const gravity = 180;
      const ball = {
        enemy: true,
        gear: -1,
        age: 0,
        x,
        y,
        r: 21,
        source: m,
        landingX,
        vx: (landingX - x) / volleyHitTime,
        vy: (m.aimY - y) / flight - gravity * flight * 0.5,
        gravity,
        life: flight + 0.1,
      };
      if (m.skill) chiefs.launch(m, ball, volleyHitTime);
      shots.push(ball);
    }
    // 战斗判定、按钮提示和自动示范共用同一个信号。每一轮只有一个反击机会。
    function signal(m, cue) {
      m.cue = cue;
      if (cue === 'open' && melee(s.gear)) {
        // 反击提示一亮就能接一记新招，上一拍的防御不自动算成攻击。
        cooldown = s.cast = 0;
        s.melee = null;
      }
      if (cue !== 'open') {
        counterInput = 0;
        s.windup = null;
      }
      event('cue', m, m);
    }
    // 橙圈、投掷轨迹和判定共用这一组落点。出现“跳”字后停止跟踪。
    function track(m) {
      m.aimX = hero.x;
      m.dir = hero.x < m.x ? -1 : 1;
      if (m.move === 'throw') {
        if (m.skill) return chiefs.aim(m, difficulty);
        m.landingXs[0] = m.aimX;
        if (difficulty >= 1) m.landingXs[1] = m.aimX + m.dir * 130;
        if (difficulty === 2) m.landingXs[2] = m.aimX - m.dir * 130;
      }
    }
    function windUp(m, follow) {
      // 先用招牌动作，再逐渐学会换招。后半程残血时会连出两招。
      const moves = ['charge', 'throw', 'dive', 'quake'];
      const variety = level < 3 ? 1 : level < 9 ? 2 : 3;
      const base = m.royal === 'cub' ? 2 : m.royal === 'king' ? 1 : guardians.indexOf(m.kind);
      const comboAt = m.royal === 'cub' ? min(1, difficulty) : difficulty + (level >= 24 && wave === 2 ? 1 : 0);
      m.previous = follow ? m.move : null;
      m.counterGear = null;
      m.countered = '';
      m.combo = follow ? 2 : m.hp <= comboAt ? 1 : 0;
      if (m.chief) chiefs.windUp(m, follow, rehearsal);
      else ordinaryMove(m, follow, moves, variety, base);
      m.landingXs.length = 0;
      track(m);
      m.aimY = m.tile.y - 61;
      phase(m, 'warn', warningTime(1.18 - 0.34 * pace - (follow ? 0.14 : 0)));
      signal(m, 'guard');
      event('warn', m, m);
    }
    function ordinaryMove(m, follow, moves, variety, base) {
      if (rehearsal) {
        // 若倒在第二击，先还原第一击与落地间隔。旧存档没有前招，仍可单练。
        const lead = !follow && rehearsal.combo === 2 && rehearsal.previous;
        m.move = lead || rehearsal.move;
        m.combo = lead ? 1 : rehearsal.combo;
        follow = m.combo === 2;
      } else if (follow) {
        // 连招中途换难度或切换自动，也要兑现刚刚亮起的下一招。
        m.move = m.nextMove;
      } else if (m.royal === 'king' && level === 26 && m.hp === 1) {
        // 最后一颗心固定为投掷接震地，续玩和更换难度都能预判。
        m.move = 'throw';
      } else {
        m.move = moves[(base + (m.turn++ % variety)) % 3];
      }
      // 王子和中段狮鹫最后一颗心用双俯冲。陪练只演示记录的那一击。
      const dives = m.royal ? m.royal === 'cub' : m.kind === 'griffin' && difficulty === 1;
      m.twinDive = dives && m.combo > 0 && (!rehearsal || m.move === 'dive');
      if (m.twinDive) m.move = 'dive';
      m.nextMove = null;
      if (m.combo === 1 && rehearsal?.previous) m.nextMove = rehearsal.move;
      else if (m.combo === 1 && !rehearsal) {
        if (m.twinDive) m.nextMove = 'dive';
        else if (difficulty < 2) m.nextMove = moves[(moves.indexOf(m.move) + 1) % 3];
        // 后九关的手动挑战模式，俯冲后要读三个落点。其他连招保持原来的节拍。
        else m.nextMove = !auto && aid < 0 && m.move === 'dive' ? 'throw' : 'quake';
      }
    }
    // 和起跳共用读招时机。先存下这一次操作，等飞弹接近、震波冒头再播放反制。
    // 一招只处理一次。仅清掉本次危险，首领血量仍只在原本的反击窗口结算。
    function armDefense(m) {
      if (m.counterGear != null || !defense(s.gear, m.move)) return;
      // 判定比飞弹落点提前少许结束，避免已经受伤后再弹回同一拨飞弹。
      const incoming = m.phase === 'attack' && m.progress * m.duration < volleyHitTime - 0.03;
      if (m.cue === 'jump' || incoming) m.counterGear = s.gear;
    }
    function defend(m) {
      m.countered = defense(m.counterGear, m.move);
      s.cast = 0.24;
      s.dir = m.x < hero.x ? -1 : 1;
      if (m.counterGear === s.gear) {
        const spell = spells[s.gear];
        s.melee = { ...spell, gear:s.gear, dir:s.dir, age:spell.beats[0], defense:true };
      }
      if (m.countered === 'reflect') {
        for (const b of shots) {
          if (!b.enemy || b.source !== m) continue;
          // 保留原来的飞弹外观，沿弧线送回首领的盾上，不再与六六碰撞。
          Object.assign(b, {
            enemy: false, reflected: true, gear: m.counterGear, x0: b.x, y0: b.y, age: 0, life: 0.3,
          });
        }
      }
      event('parry', { x: m.aimX, y: m.tile.y - 66 }, m, m.counterGear, { countered: m.countered });
      signal(m, 'guard');
    }
    // 近战反击时首领失去平衡，靠近刚才的落点，等六六亲手出招。
    // 只记一次位置，躲开后不会追人。始终使用实际坐标判断能否碰到。
    function openStance(m, x, y, dt) {
      if (!m.stance && !m.closing && (m.cue !== 'open' || !melee(s.gear) || rehearsal)) return;
      if (m.cue === 'open' && melee(s.gear) && !rehearsal) {
        if (!m.stance) {
          const side = x < hero.x ? -1 : 1;
          m.stance = { x: hero.x + side * 134, y: m.tile.y - 92 };
        }
        m.x = m.stance.x;
        m.y = m.stance.y;
      } else m.stance = null;
      const distance = hypot(m.x - x, m.y - y);
      m.closing = distance > 1050 * dt;
      if (m.closing) {
        const p = 1050 * dt / distance;
        m.x = lerp(x, m.x, p);
        m.y = lerp(y, m.y, p);
      }
      m.dir = hero.x < m.x ? -1 : 1;
    }
    function moveBoss(m, dt) {
      const oldX = m.x, oldY = m.y;
      m.progress = min(1, m.progress + dt / m.duration);
      const p = m.progress,
        bottom = restingY(m);
      if (m.phase === 'patrol') {
        m.x = m.home + 26 * sin(p * PI);
        m.y = bottom;
        m.dir = hero.x < m.x ? -1 : 1;
        if (p === 1) windUp(m, false);
      } else if (m.phase === 'warn') {
        // 发出跳跃信号后锁定目标。近身和远处的危险时刻一致，轻点一次就能越过。
        if (m.cue !== 'jump') {
          track(m);
          if ((1 - p) * m.duration <= 0.22) signal(m, 'jump');
        }
        const diveHeight = m.twinDive && m.combo === 2 ? 218 : 195;
        const readyY = m.tile.y - (m.move === 'dive' ? diveHeight : m.flying ? 138 : m.r);
        m.y = lerp(m.y0, readyY, smooth(p));
        if (p === 1) {
          phase(m, 'attack', m.move === 'dive' ? 0.82 : 0.72);
          for (const x of m.landingXs) bossThrow(m, x);
        }
      } else if (m.phase === 'attack') {
        const age = p * m.duration;
        if (age >= 0.17 && m.cue === 'jump') signal(m, 'guard');
        if (age >= 0.3 && m.counterGear != null && !m.countered) defend(m);
        if (m.move === 'dive') {
          const depth = sin(PI * p) ** (m.skill === 'pounce' ? 1.7 : m.skill === 'eclipse' ? 2 : 1);
          m.x = lerp(m.x0, m.aimX, depth);
          m.y = lerp(m.y0, m.aimY, depth * depth);
        } else if (m.move === 'charge') {
          const through = m.aimX + m.dir * (m.skill === 'rush' ? 178 : 98);
          const approach = m.skill === 'rush' ? max(0,(p - .16) / .44) : p / .6;
          m.x = p < 0.6 ? lerp(m.x0, m.aimX, smooth(approach)) : lerp(m.aimX, through, smooth((p - 0.6) / 0.4));
          if (m.skill === 'roll') m.y = bottom - 27 * abs(sin(p * 3 * PI));
        } else if (m.skill === 'stomp') {
          m.y = bottom - 68 * sin(PI * min(1,age / .39));
        }
        if (m.skill && !m.countered && age >= volleyHitTime && age - dt < volleyHitTime)
          event('impact', {x:m.aimX, y:m.tile.y}, m, -1, { skill:m.skill, move:m.move });
        if (age >= 0.4 && age <= 0.51 && m.move !== 'throw') {
          if (m.move === 'quake') {
            // 震地只影响红圈内、贴近地面的角色，也可以横向走出范围。
            const dx = hero.x - m.aimX;
            const inside = m.skill === 'twin' ? abs(dx - (age < .45 ? -48 : 48)) < 64 : abs(dx) < (m.span || 96);
            if (!m.countered && inside && hero.y > m.tile.y - 90) hurt(m);
          } else if (touchesHero({ x: m.x, y: m.aimY + 9, r: 50 })) hurt(m);
        }
        if (p === 1) {
          const chaining = m.combo === 1 && m.nextMove;
          phase(m, 'rest', chaining ? 0.42 : 1.65 - 0.3 * pace);
          signal(m, chaining ? 'guard' : 'open');
        }
      } else {
        // 回到原位后留出瞄准时间。命中则提早结束休息，开始下一轮。
        const back = smooth(min(1, (p * m.duration) / 0.42));
        m.x = lerp(m.x0, m.home, back);
        m.y = lerp(m.y0, bottom, back);
        if (rehearsal && !m.nextMove && back === 1) {
          won = true;
          event('demonstrated', m, m);
          return;
        }
        if (p === 1 || (m.cue === 'guard' && p * m.duration >= 0.62)) windUp(m, m.combo === 1);
      }
      openStance(m, oldX, oldY, dt);
    }
    // 蜂群共用一个槽位和血条，副蜂有各自的碰撞圆，跟着领头蜂收拢再散开。
    function formation(m) {
      const spread = m.phase === 'attack' ? 45 : 37;
      m.swarm.forEach((b, i) => {
        const side = i ? 1 : -1;
        b.x = m.x + side * spread + 7 * sin(time * 5);
        b.y = m.y - 23 + side * 9 * cos(time * 8);
        b.r = 17;
      });
    }
    // 只在蓄力前半段瞄准脚下的平台。预告和发射共用同一条抛物线，跳起不会把弹道带到空中。
    function aimBolt(m) {
      if (m.progress < 0.5) {
        const ground = Number.isFinite(hero.on?.y)
          ? hero.on
          : platforms.find((b) => hero.x >= b.x && hero.x <= b.end) || m.tile;
        m.aimX = hero.x;
        m.aimY = ground.y - 56;
        m.dir = hero.x < m.x ? -1 : 1;
      }
      const x = m.x + m.dir * min(m.r + 3, abs(m.aimX - m.x) * 0.4);
      const y = m.y + (m.flying ? 15 : -14);
      const speed = 395 + difficulty * 40 + (advanced ? 65 : 0);
      const flightTime = clamp(abs(m.aimX - x) / speed, 0.54, advanced ? 0.67 : 0.74);
      const life = flightTime * (m.gear === 13 ? .84 : m.gear === 39 ? 1.52 : m.gear === 25 ? 1.25 : 1);
      const gravity = m.scout?.gravity ?? (m.kind === 'squirrel' ? 360 : 150);
      m.bolt = {
        x, y, life, gravity, r: 17,
        vx: (m.aimX - x) / life,
        vy: (m.aimY - y) / life - gravity * life * 0.5,
      };
    }
    function prepare(m, ranged) {
      const { kind } = m;
      m.dir = hero.x < m.x ? -1 : 1;
      m.aimX = hero.x;
      m.aimY = hero.y - 63;
      if (ranged) {
        const acornDelay = island === 1 ? 0.66 : 0.75 - difficulty * 0.06;
        const delay = kind === 'squirrel' ? acornDelay : (advanced ? 0.83 : 1.03) - difficulty * 0.07;
        phase(m, 'warn', warningTime(delay));
        aimBolt(m);
        nextWarning = time + m.duration + (advanced ? 0.76 : 1.02);
        event('warn', m, m, s.gear, { ranged: true });
        return;
      }
      if (m.scout) {
        scouts.ready(m, hero);
        phase(m, 'warn', warningTime(.87 - difficulty * .065));
        nextWarning = time + m.duration + .68;
        event('warn', m, m);
        return;
      }
      if (kind === 'snowman') {
        // 冰面随云台上下移动，预告始终落在真实地面上。
        const tile = Number.isFinite(hero.on?.x)
          ? hero.on
          : platforms.find((b) => hero.x >= b.x && hero.x <= b.end) || m.tile;
        m.ice = { tile, x: clamp(hero.x, tile.x + 60, tile.end - 60), r: 75 };
      }
      if (kind === 'robot') m.beat = 0;
      if (kind === 'turtle') m.armored = true;
      const extra = kind === 'robot' || kind === 'snowman' ? 0.23 : kind === 'turtle' ? 0.16 : 0;
      phase(m, 'warn', warningTime(0.68 - 0.017 * island + extra));
      // 第一岛每次只让一只出手。之后缩短间隔，第二只也要先亮叹号。
      nextWarning = time + (level < 3 ? 1.5 : level < 9 ? 0.9 : level < 15 ? 0.72 : level < 21 ? 0.61 : 0.51);
      event('warn', m, m);
    }
    function patrol(m, dt, bottom) {
      const { kind } = m;
      const wave = time * (kind === 'crab' ? 3.5 : 1.9) + m.id * 3;
      m.y = bottom;
      m.progress = (1 + sin(wave)) * 0.5;
      m.dir = hero.x < m.x ? -1 : 1;
      // 第二岛开始，小怪先在画面内亮出意图，再进入玩家的锁定距离。
      // 沟对面的远程小怪能先出招，玩家仍可以在预警中把它打断。
      const scout = level >= 3 && !auto && kind !== 'ghost';
      const far = m.x - hero.x >= (advanced ? 175 : 250);
      const ranged = m.scout ? m.scout.move === 'shot' : kind === 'squirrel' ||
        (far && !m.small && kind !== 'ghost' && (advanced || (scout && shooters.has(kind))));
      const sight = m.scout ? (ranged ? (advanced ? 546 : 430) : 244) : max(
        ranges[kind] + (scout ? (kind === 'squirrel' || kind === 'snowman' ? 148 : 99) : 0),
        ranged && (advanced || scout) ? (advanced ? 620 : 472 + 35 * difficulty) : 0,
      );
      const near = m.x - hero.x <= sight && hero.x - m.x <= 180 && visible(m.x);
      if (kind === 'ghost') {
        // 看着幽灵，它会躲起来。背对时它悄悄靠近，但仍须预警才能撞人。
        m.shy = (m.x - hero.x) * hero.dir >= 0;
        if (safe() || !visible(m.x) || abs(hero.x - m.x) > ranges.ghost) {
          m.x = lerp(m.x, m.home, min(1, dt * 3));
          return;
        }
        if (m.shy) return;
        if (abs(hero.x - m.x) > 110) {
          m.x += m.dir * dt * 166;
          return;
        }
      } else {
        const stride = kind === 'crab' ? 99 : m.small ? 12 : 22;
        const advance = level >= 3 && near && !safe() ? clamp(hero.x - m.home, -68, 68) : 0;
        m.advance = lerp(m.advance || 0, advance, min(1, dt * 3));
        m.x = clamp(m.home + stride * sin(wave) + m.advance, m.left, m.right);
        if (!near || safe()) return;
      }
      if (time < nextWarning || !visible(m.x)) return;
      // 贴身时已来不及瞄准，不要闪一下叹号便取消，还占用下一只怪的出手机会。
      if (m.scout && ranged && hero.x >= m.x - 112) return;
      if (
        (level < 3 || ranged || m.scout) &&
        (shots.some((b) => b.enemy) ||
          monsters.some((other) => other.phase === 'attack' || other.phase === 'warn'))
      )
        return;
      prepare(m, ranged);
    }

    function windMonster(m, p, bottom) {
      const { kind } = m;
      if (m.scout && (safe() || !visible(m.x) || hero.x - m.x > 140)) return phase(m, 'rest', .58);
      if (m.bolt) {
        // 跑过发射点、退回安全区或转屏出画时取消，回到视野后要从头示警。
        if (safe() || !visible(m.x) || hero.x - m.x > 180 || (kind !== 'squirrel' && hero.x >= m.x - 112)) {
          phase(m, 'rest', 0.52);
          return;
        }
        m.y = m.flying ? lerp(m.y0, m.tile.y - 98, smooth(p)) : bottom;
        aimBolt(m);
        if (p === 1) {
          shots.push({ ...m.bolt, enemy: true, gear: -1, source: m, age: 0 });
          phase(m, 'attack', 0.26);
        }
        return;
      }
      if (m.scout) {
        m.y = bottom;
        // 前半拍瞄准，后半拍固定落点。孩子可以提前闪开。
        if (p < .5) {
          m.dir = hero.x < m.x ? -1 : 1;
          scouts.ready(m,hero);
        }
        if (p === 1) phase(m,'attack',m.scout.move === 'slash' ? .38 : m.scout.move === 'dig' ? .94 : .72);
        return;
      }
      if (kind === 'ghost' && (m.x - hero.x) * hero.dir >= 0) {
        m.shy = true;
        phase(m, 'patrol', 1);
        return;
      }
      if (p < 0.78 || island === 1) {
        m.dir = hero.x < m.x ? -1 : 1;
        m.aimX = hero.x;
        m.aimY = hero.y - 63;
      }
      m.y = bottom;
      if (kind === 'owl' || kind === 'bee') m.y -= p * 29;
      if (kind === 'dragon') m.y = lerp(m.y0, m.tile.y - 63, smooth(p));
      if (kind === 'robot') m.beat = min(2, Math.floor(p * 3));
      if (p < 1) return;
      m.armored = false;
      const duration = {
        hedgehog: 0.44,
        owl: 0.79,
        turtle: 0.63,
        frog: 1.04,
        bee: 0.86,
        ghost: 0.58,
        mushroom: 0.65,
        crab: 0.69,
        snowman: 1.5,
        dragon: 0.72,
        robot: 1.08,
      }[kind];
      phase(m, 'attack', duration);
      if (kind === 'owl' || kind === 'bee' || kind === 'ghost') m.aimY = m.tile.y - 62;
      else if (kind === 'dragon') {
        m.aimY = m.tile.y - 61;
        m.fire = 0;
        m.reach = m.elite ? 334 : 299;
      } else {
        const pass = kind === 'robot' ? 0 : 54;
        m.aimX = clamp(m.aimX + pass * m.dir, m.left, m.right);
      }
    }

    function strike(m, p) {
      const { kind, tile } = m;
      if (m.bolt) {
        if (p === 1) phase(m, 'rest', advanced ? 0.68 : 0.92);
        return;
      }
      if (m.scout) {
        if (scouts.strike(m,p) && touchesHero({x:m.x, y:m.y, r:lerp(m.r,m.area,m.pulse)})) hurt(m);
        if (p === 1) phase(m,'rest',.95);
        return;
      }
      const dive = sin(p * PI);
      const floor = tile.y - m.r;
      let contact = true;
      switch (kind) {
        case 'owl':
        case 'bee':
        case 'ghost':
          m.x = lerp(m.x0, m.aimX, dive);
          m.y = lerp(m.y0, m.aimY, dive * dive);
          if (m.swarm) formation(m);
          break;
        case 'frog':
          // 每拍一样长，先小跳再大跳。踏地前不改变方向。
          m.x = lerp(m.x0, m.aimX, p);
          m.y = floor - abs(sin(2 * PI * p)) * (p < 0.5 ? 62 : 136);
          break;
        case 'mushroom':
          m.x = lerp(m.x0, m.aimX, smooth(p));
          m.y = floor - dive * (m.small ? 72 : 104);
          break;
        case 'crab':
          m.x = lerp(m.x0, m.aimX, sin(p * PI));
          m.dir = (m.aimX >= m.x0 ? 1 : -1) * (p < 0.5 ? 1 : -1);
          break;
        case 'snowman': {
          const { tile: ground, x, r } = m.ice;
          if (abs(hero.x - x) <= r && hero.y > ground.y - 45 && hero.y < ground.y + 20) hurt(m);
          contact = false;
          break;
        }
        case 'dragon': {
          // 火焰先伸展后收短，危险边界和绘制使用同一个长度。
          m.fire = m.reach * clamp(min(p * 4, (1 - p) * 4), 0, 1);
          const ahead = (hero.x - m.x) * m.dir;
          if (ahead >= -20 && ahead < m.fire + 24 && abs(hero.y - 64 - m.y) < 61) hurt(m);
          contact = false;
          break;
        }
        case 'robot': {
          // 数字每增加一组，机器人就跳到下一个刻度。
          const step = p * 3;
          m.beat = min(2, Math.floor(step));
          const part = clamp((step - m.beat) / 0.73, 0, 1);
          const start = m.beat ? m.sequence[m.beat - 1] : 0;
          const number = lerp(start, m.sequence[m.beat], smooth(part));
          m.x = lerp(m.x0, m.aimX, number / m.sequence[2]);
          m.y = floor - 38 * sin(part * PI);
          break;
        }
        default:
          m.x = lerp(m.x0, m.aimX, smooth(p));
      }
      if (contact && (touchesHero(m) || m.swarm?.some(touchesHero))) hurt(m);
      if (p === 1) phase(m, 'rest', m.elite ? 0.61 : 0.92);
    }

    function moveMonster(m, dt) {
      m.flash = max(0, m.flash - dt);
      if (m.frozen > 0) {
        m.frozen = max(0, m.frozen - dt);
        return;
      }
      if (boss) return moveBoss(m, dt);
      const bottom = restingY(m);
      if (!m.flying) m.y = bottom;
      if (m.phase !== 'patrol') m.progress = min(1, m.progress + dt / m.duration);
      const p = m.progress;
      if (m.phase === 'patrol') patrol(m, dt, bottom);
      else if (m.phase === 'warn') windMonster(m, p, bottom);
      else if (m.phase === 'attack') strike(m, p);
      else if (m.phase === 'recoil') {
        m.x = lerp(m.x0, m.recoilX, 1 - (1 - p) ** 3);
        m.y = lerp(m.y0, bottom, p) - sin(PI * p) * m.recoilLift;
        if (p === 1) phase(m, 'rest', .38);
      }
      else {
        m.x = lerp(m.x0, m.home, smooth(p));
        m.y = lerp(m.y0, bottom, smooth(p)) - (m.small ? 44 * sin(p * PI) : 0);
        if (p === 1) {
          m.advance = 0;
          phase(m, 'patrol', 1);
        }
      }
      if (m.swarm && m.phase !== 'attack') formation(m);
    }
    // 优先选面前的小怪，身后近在咫尺时也会回头施法。
    function target(nearbyOnly = false) {
      const spell = spells[s.gear], seek = spell.seek;
      let best = Infinity,
        chosen = null;
      for (const m of monsters) {
        if (!m.hp) continue;
        const dx = m.x - hero.x;
        const behind = dx * hero.dir < 0;
        const distance = hypot(dx, m.y - hero.y + 68);
        if (nearbyOnly) {
          if (distance > 320 || !visible(m.x)) continue;
          if (m.armored || (m.small && time - m.born < 0.12)) continue;
        }
        // 只向能在起手后接触到的近敌转身，不会对着沟对面自动挥空。
        if (!boss && spell.kind) {
          const lead = behind ? 0 : (auto ? 400 : max(0, (hero.dx || 0) * hero.dir)) * spell.beats[0];
          if (distance > spell.reach + m.r + lead || !visible(m.x)) continue;
        }
        const range = auto ? 512 : behind ? 330 : level < 3 && !advanced ? 597 : 350;
        if (!boss && distance > range && !(seek && distance <= seek && visible(m.x))) continue;
        const cost = distance + (behind && !auto ? (distance > 120 ? 190 : spell.kind ? 32 : 0) : 0);
        if (cost < best) {
          best = cost;
          chosen = m;
        }
      }
      return chosen;
    }
    function aim(ball, x, y, speed) {
      const dx = x - ball.x,
        dy = y - ball.y;
      const scale = speed / max(0.01, hypot(dx, dy));
      ball.vx = dx * scale;
      ball.vy = dy * scale;
    }
    function swing(mark, spell) {
      const gear = s.gear;
      const facing = mark && mark.x !== hero.x ? Math.sign(mark.x - hero.x) : hero.dir;
      const rank = 1 + max(0, Math.floor((tier - (gear < 5 ? gear : 0)) / 5));
      s.dir = facing;
      s.cast = .24;
      s.melee = { ...spell, gear, dir:facing, form:s.form, age:0, power:spell.power * rank,
        focus:mark, beat:-1, hits:new Set(), guarded:boss && monsters[0].cue !== 'open',
        ready:s.windup?.ready || 0 };
      s.windup = null;
      cooldown += auto ? spell.duration : spell.delay * (boss ? 1 : 1 - tier * .01);
      event('cast', {x:hero.x + facing * 42, y:hero.y - 72}, null, gear, { count:spell.beats.length });
      // 回扫交给真实的第二拍。中途换装收刀时，不凭空补出结果。
      if (bladePair && gear >= 22 && gear <= 24 && !s.melee.guarded && time >= nextBlade) {
        const [a, b] = bladePair;
        nextBlade = time + 5;
        s.melee.reply = { y: hero.y, dir: facing, formula: b + '×' + a + '=' + a * b };
        event('blade', hero, null, gear, { formula: a + '×' + b, dir: facing, returning: false });
      }
    }
    function cast(mark) {
      s.swap = null;
      // 手动迎击时先瞄准飞来的敌弹。辅助攻击仍需有近处的小怪才能启动。
      const action = spells[s.gear];
      if (action.kind) return swing(mark, action);
      if (!boss && !auto) {
        mark = shots.find((b) => b.enemy && visible(b.x) && (hero.x - b.x) * b.vx >= 0) || mark;
      }
      const gear = s.gear, spell = action, count = spell.count || 1;
      const rank = 1 + max(0, Math.floor((tier - (gear < 5 ? gear : 0)) / 5));
      s.cast = 0.24;
      s.dir = mark && hero.x !== mark.x ? Math.sign(mark.x - hero.x) : hero.dir;
      volley = rhythm ? volley + 1 : 1;
      rhythm = max(.48, spell.delay + .22);
      const third = volley % 3 === 0;
      const star = spell.style === 'star' && third;
      const charged = star || (spell.burst && (!burstSpent || burstBonus)) ||
        !!(spell.sleep && !sleepSpent && (s.hp < 3 || spell.shield));
      // 星豆枪每三发歇一小拍，三发总时长与原连发一致。
      const delay = auto ? .23 : spell.delay * (boss ? 1 : 1 - tier * .01);
      const beat = spell.style === 'pea' ? (third ? 5 / 3 : 2 / 3) : 1;
      // 累积不足一帧的差值，确保按住攻击时每级的 1% 提升不会被取整吞掉。
      cooldown += delay * beat;
      // 探险枪的枪口比掌心高。横向仍从身体前缘开始判定，贴身的小怪也能打中。
      const x = hero.x + s.dir * 33, y = hero.y - (gear >= 13 && gear <= 15 ? 88 : 68);
      const life = boss ? 2 : !auto && (advanced || level >= 3) && !mark ? 297 / spell.speed : spell.life;
      const angle = mark ? Math.atan2(mark.y - y, mark.x - x) : s.dir > 0 ? 0 : PI;
      const force = star ? .96 : spell.force;
      // 连射时手臂保持瞄准，下一发只重置后坐。星豆枪第三发后的长拍也要接住。
      const hold = spell.style === 'pea' ? .29 : spell.delay <= .25 ? .26 : spell.heavy || charged ? .155 : .105;
      s.kick = { gear, dir:s.dir, age:0, angle, force, hold, duration:hold + .11 };
      for (let i = 0; i < count; i++) {
        // 齐射只分出一发正面迎击。其余光弹或龙焰保持原来的弹道，飞向发射者。
        const focus = mark?.enemy && i !== Math.floor(count / 2) ? mark.source : mark;
        const ball = {
          enemy: false,
          age: 0, gear, form:s.form, style:spell.style, angle, dir:s.dir,
          heavy:!!spell.heavy, charged, volley, index:i, trail:[],
          r: star ? 26 : spell.r,
          life, x, y, originX:x, originY:y, distance:0, lift:0,
          straight: !!focus?.enemy,
          vx: spell.speed * s.dir,
          vy: 0,
          mark:focus,
          hits: new Set(),
          turn: boss ? 1.4 : spell.turn,
          returning: false,
          power: (spell.power + (star ? 1 : 0)) * rank,
        };
        if (focus) aim(ball, focus.x, focus.y, spell.speed);
        shots.push(ball);
      }
      event('cast', { x, y }, null, gear, { count, volley, charged, angle, dir:s.dir, style:spell.style });
    }
    function finishMonster(m, gear, blow) {
      m.hp = 0;
      if (boss) {
        won = true;
        const a = s.melee;
        if (a) {
          const { gear, dir, age, beat, tilt, ready, defense } = a;
          const next = a.beats[beat + 1];
          const limit = next && beat >= 0 ? (a.beats[beat] + next) / 2 : a.duration;
          s.follow = { melee: { ...spells[gear], gear, dir, age, beat, tilt, ready, defense }, limit, cast: s.cast };
        } else if (s.kick) {
          s.follow = { kick: { ...s.kick }, limit: s.kick.duration, cast: s.cast };
        }
        s.melee = s.kick = s.swap = s.windup = null;
        s.cast = 0;
      }
      // 两只小蘑菇共用原来的槽位，只有最后一只消失才登记一次。
      if (monsters.some((other) => other.id === m.id && other.hp > 0) || defeated.includes(m.id)) return;
      defeated.push(m.id);
      // 先入袋后发事件，哪怕在击飞动画中退出也不会丢失。换武器由玩家决定。
      if (m.scout && !available.includes(m.gear)) {
        loot.push(m.gear);
        available.push(m.gear);
        available.sort((a,b)=>a-b);
        s.newGear = m.gear;
        event('loot', m, m, m.gear);
      }
      event('defeat', m, m, gear, (blow?.kind || blow?.style) && !boss ? {
        knock: blow.style ? blow.dir : Math.sign(m.x - hero.x) || blow.dir,
        heavy:blow.kind === 'hammer' || blow.heavy, size:m.r,
      } : null);
    }
    function split(m) {
      m.hp = 0;
      event('split', m, m);
      for (const side of [-1, 1]) {
        const r = 24,
          left = m.tile.x + r,
          right = m.tile.end - r;
        const center = clamp(m.x, left + 53, right - 53);
        const mini = {
          ...m,
          r,
          left,
          right,
          home: center + 53 * side,
          dir: side,
          small: true,
          elite: false,
          hp: 1,
          maxHp: 1,
          frozen: 0,
          flash: 0,
          born: time,
        };
        phase(mini, 'rest', 0.42);
        monsters.push(mini);
      }
    }
    function nova() {
      if (won || boss || !s.hp || !monsters.length) return false;
      event('nova');
      for (const m of monsters) if (m.hp) finishMonster(m, s.gear);
      monsters.length = shots.length = 0;
      return true;
    }
    function impact(m, ball, power) {
      if (waitingForChild(m) && (!finishArmed || m.cue !== 'open')) return;
      if (m.armored && !auto) {
        m.flash = 0.125;
        event('shell', m, m);
        return;
      }
      // 仅第一个有效反击窗口能触发，不会把最后一击一并跳过。
      const strike = rainStrike && m.hp >= 3;
      const amount = boss ? (strike ? 2 : 1) : auto ? max(power, Math.ceil(m.maxHp / 2)) : power;
      m.hp = max(0, m.hp - amount);
      m.flash = 0.125;
      if (boss) {
        if (rainStrike) {
          rainStrike = false;
          options.strikeSpent?.(strike);
          if (strike) event('burst', m, m, ball.gear, { radius: 245, doubled: true });
        }
        signal(m, 'guard');
        event('hit', m, m, ball.gear, { ranged: !!ball.style });
      }
      if (m.hp === 0) {
        if (m.kind === 'mushroom' && !m.small) split(m);
        else finishMonster(m, ball.gear, ball);
        return;
      }
      if (!boss) event('hit', m, m, ball.gear, { ranged: !!ball.style });
      if (ball.kind && !boss) {
        // 打断起手，沿原平台回弹，不能把小怪打进悬崖或传送到另一侧。
        const heavy = ball.kind === 'hammer';
        const pull = ball.kind === 'drill' || ball.kind === 'vortex';
        const dir = Math.sign(m.x - hero.x) || ball.dir;
        m.recoilX = clamp(m.x + dir * (heavy ? 49 : pull ? 6 : 16), min(m.left,m.x), max(m.right,m.x));
        m.recoilLift = heavy ? 18 : pull ? 3 : 7;
        m.bolt = null;
        phase(m, 'recoil', heavy ? .21 : .105);
      }
      const freeze = spells[ball.gear].freeze;
      if (boss ? ball.gear === 4 : freeze || enchanted(ball.form, 'ice')) {
        // 冰封会遮住瞄准线，解冻后必须重新蓄力。
        if (m.bolt && m.phase === 'warn') phase(m, 'rest', 0.42);
        m.frozen = boss ? 0.28 : max(m.frozen, freeze || 0.82);
        event('freeze', m, m, freeze ? ball.gear : 4);
      }
    }
    function vulnerable(m) {
      return m.hp && !(m.small && time - m.born < 0.12);
    }
    function nearest(from, excluded, distance, onScreen = false) {
      let next = null;
      for (const n of monsters) {
        if (!vulnerable(n) || excluded.has(n) || (onScreen && !visible(n.x))) continue;
        const gap = hypot(n.x - from.x, n.y - from.y);
        if (gap < distance) {
          distance = gap;
          next = n;
        }
      }
      return next;
    }
    // 爆裂两种形态共用次数，先用基础的一次。只在有效命中时扣除，先发出事件以便致命一击也能存档。
    function special(m, ball, spell) {
      if (m.armored && !auto) return false;
      if (spell.burst && (!burstSpent || burstBonus)) {
        const bonus = burstSpent;
        if (bonus) burstBonus = false;
        burstSpent = true;
        s.slow = boss ? 0 : spell.slow || 0;
        event('burst', m, m, ball.gear, { radius: 620, slow: s.slow, bonus });
        return true;
      }
      if (spell.sleep && !sleepSpent && (s.hp < 3 || spell.shield)) {
        sleepSpent = true;
        const heal = s.hp < 3 ? 1 : 0;
        s.hp += heal;
        if (spell.shield) s.shield = s.dreamShield = true;
        event('sleep', null, m, ball.gear, { heal, shield: s.dreamShield });
      }
      return false;
    }
    function enchantedHit(m, ball, body) {
      // 连发、穿透、范围技和回旋都走同一个反击窗口，首枚命中即关窗。
      if (boss && m.cue !== 'open') return;
      const spell = spells[ball.gear];
      if (m.armored && !auto) return impact(m, ball, ball.power);
      const wasSpent = sleepSpent;
      const burst = special(m, ball, spell);
      // 接触光贴在实际被碰到的一侧。擦过首领或击中副蜂时，光点不会跳到身体中央。
      const { dir, angle, style, volley, returning } = ball;
      const charged = burst || wasSpent !== sleepSpent || (style === 'star' && ball.charged);
      const dx = ball.x - body.x, dy = ball.y - body.y;
      const scale = min(1, body.r * .86 / max(.01, hypot(dx, dy)));
      const spot = { x:body.x + dx * scale, y:body.y + dy * scale };
      // 溅射共用这次爆风，避免人群里十几个声音叠起来。
      event('rangedHit', spot, m, ball.gear, { dir, angle, style, volley, returning, charged,
        heavy: !ball.link && (ball.heavy || (burst && !spell.slow)), link:!!ball.link });
      const power = ball.power * (burst ? 4 : 1);
      const nativeRadius = burst ? 620 : spell.blast || 0;
      const radius = max(nativeRadius, !boss && enchanted(ball.form, 'fire') ? 327 : 0);
      const chain = !boss && !ball.link && (spell.chain || enchanted(ball.form, 'thunder'));
      const blast = (at) => event('blast', at, at, spell.blast ? ball.gear : 3, { radius });
      if (radius && !burst) blast(m);
      impact(m, ball, power);
      if (boss || (!radius && !chain)) return;
      // 连爆、穿透和变身连锁共用命中记录，小蘑菇还没落地时不会被波及。
      const touched = ball.gear < 5 ? new Set() : ball.hits;
      touched.add(m);
      let relayTarget = null;
      if (radius) {
        for (const near of monsters) {
          if (!vulnerable(near) || touched.has(near)) continue;
          const edge = hypot(near.x - m.x, near.y - m.y) - near.r;
          if (edge >= radius) continue;
          impact(near, ball, nativeRadius && edge < nativeRadius ? power : Math.ceil(power / 2));
          touched.add(near);
        }
        // 接力弹从第一圈爆风飞向下一只小怪，和原弹共用命中记录。接力只跳一次。
        if (spell.relay && !ball.link) {
          const to = nearest(m, touched, 620);
          if (to) {
            relayTarget = to;
            shots.push({ ...ball, link:true, mark:to, x:m.x, y:m.y, originX:m.x, originY:m.y,
              age:0, life:.4, r:16, trail:[], lift:0, distance:0, straight:false,
              dir:Math.sign(to.x - m.x) || ball.dir, angle:Math.atan2(to.y - m.y, to.x - m.x) });
          }
        }
      }
      if (chain) {
        let from = m;
        // 雷电变身也要给接力弹留出目标，不能在弹体到达前抢走它的伤害。
        const skip = relayTarget ? new Set([...touched, relayTarget]) : touched;
        const beam = (a, b) => event('chain', a, b, ball.gear, { toX: b.x, toY: b.y });
        beam({ x: hero.x, y: hero.y - 70 }, from);
        for (let hop = 0; hop < 2; hop++) {
          const next = nearest(from, skip, 690);
          if (!next) break;
          beam(from, next);
          impact(next, ball, Math.ceil(ball.power * 0.7));
          skip.add(next);
          touched.add(next);
          from = next;
        }
      }
    }
    // 脚底坐标换成躯干中心。近战每帧跟手，按真实接触的那一拍结算。
    function touchesSwing(a, obj) {
      const dx = (obj.x - hero.x) * a.dir, dy = obj.y - hero.y + 72;
      const around = a.kind === 'spike' || a.kind === 'vortex';
      const back = around ? a.reach : a.kind === 'hammer' ? 42 : a.kind === 'crescent' && a.beat > 0 ? 82 : 8;
      const high = a.kind === 'drill' ? 67 + 50 * abs(a.tilt) : a.kind === 'hammer' ? 135 :
        a.kind === 'vortex' ? a.reach + 22 : min(a.reach, 109);
      return (dx / ((dx < 0 ? back : a.reach) + obj.r)) ** 2 + (dy / (high + obj.r)) ** 2 <= 1;
    }
    function contact(a, m, obj) {
      const dx = obj.x - hero.x, dy = obj.y - hero.y + 72;
      const scale = 1 - min(.5, obj.r * .65 / max(1,hypot(dx,dy)));
      const spot = {x:hero.x + dx * scale, y:hero.y - 72 + dy * scale};
      const heavy = a.kind === 'hammer';
      const light = ['drill','spike','vortex'].includes(a.kind);
      event('contact', spot, m, a.gear, {style:a.kind, dir:Math.sign(dx) || a.dir, heavy,
        hitStop:(heavy ? 7 : light ? 2 : 4) / 120});
      if (!boss && !a.splash && (a.blast || enchanted(a.form, 'fire'))) {
        // 地锤、彩墨和火焰变身的二次范围只覆盖身边，不能从一个平台传到下一座。
        const radius = a.blast || 90;
        a.splash = { ...spot, radius };
        event('blast', spot, m, a.blast ? a.gear : 16, {radius});
      }
      if (a.chain || (!boss && enchanted(a.form, 'thunder'))) {
        event('chain', {x:hero.x, y:hero.y-70}, m, a.gear, {toX:spot.x, toY:spot.y});
      }
    }
    function stepSwing(dt) {
      const a = s.melee;
      if (!a) return;
      a.age += dt;
      if (a.age >= a.duration) { s.melee = null; return; }
      if (a.defense || a.guarded) return;
      if (a.kind === 'drill') {
        // 钻头朝眼前的空中小怪抬起。判断高度随角度变化，仍然只在手边生效。
        const to = a.focus?.hp ? Math.atan2(a.focus.y - hero.y + 81, max(36,abs(a.focus.x - hero.x) - 54)) : 0;
        a.tilt = clamp(to,-1.16,.82);
      }
      if (a.age >= a.beats[a.beat+1]) {
        if (auto && !boss && a.focus?.hp) s.dir = a.dir = Math.sign(a.focus.x - hero.x) || a.dir;
        a.beat++;
        if (a.beat === 1 && a.reply) {
          event('blade', hero, null, a.gear, { ...a.reply, returning: true });
        }
        a.hits.clear();
        a.splash = null;
      }
      if (a.beat < 0 || a.age - a.beats[a.beat] > .10) return;
      // 挥击能挡下碰到的敌弹，不能隔空消掉远处的子弹或越过首领防御规则。
      if (!boss) for (let i=shots.length-1; i>=0; i--) {
        const b = shots[i];
        if (b.enemy && touchesSwing(a,b)) {
          shots.splice(i,1);
          event('parry', b, b.source, a.gear);
        }
      }
      for (const m of monsters) {
        if (!vulnerable(m) || a.hits.has(m) || (boss && m.cue !== 'open')) continue;
        const body = touchesSwing(a,m) ? m : m.swarm?.find(part => touchesSwing(a,part));
        if (!body) continue;
        a.hits.add(m);
        if (!m.armored || auto) contact(a,m,body);
        impact(m,a,a.power);
      }
      if (a.splash && !a.splash.used) {
        const point = a.splash;
        point.used = true;
        for (const m of monsters) {
          if (!vulnerable(m) || a.hits.has(m)) continue;
          if (hypot(m.x - hero.x,m.y - hero.y + 72) > a.reach + m.r ||
              hypot(m.x - point.x,m.y - point.y) > point.radius + m.r) continue;
          a.hits.add(m);
          if (!m.armored || auto) contact(a,m,m);
          impact(m,a,Math.ceil(a.power / 2));
        }
      }
    }
    // 将弹道高度叠在瞄准线上，下一帧先还原。按剩余距离收拢弧线，
    // 小怪移动、悬空或离得很近时都能落到真实目标，碰撞也用实际画出的坐标。
    function liftOf(b, p, span) {
      const arch = t => 4 * t * (1 - t);
      const scale = min(1, span / 310);
      switch (b.style) {
        case 'orbit': return -36 * scale * sin(PI * p);
        case 'meteor': return -63 * scale * arch(p);
        case 'snowball': return 24 * scale * arch(p);
        case 'twin': return (b.index ? 1 : -1) * 35 * scale * sin(2 * PI * p);
        case 'ember': return -14 * scale * sin(3 * PI * p);
        case 'volcano': return -139 * scale * arch(p);
        case 'breath': return (b.index - 1) * 74 * scale * sin(PI * p);
        case 'bloom': return 30 * scale * sin(3 * PI * p) * (1 - p);
        case 'bounce': return scale * (p < .56 ? -60 * arch(p / .56) : -28 * arch((p - .56) / .44));
        case 'relay': return -32 * scale * arch(p);
        case 'seeker': return -115 * scale * arch(p) * (1 - p);
        case 'cloud': return -47 * scale * sin(PI * p) ** 2;
        case 'moon': return -38 * scale * sin(2 * PI * p);
        default: return 0;
      }
    }
    function fly(ball, dt, spell) {
      const oldX = ball.x, oldY = ball.y;
      ball.trail.push({x:oldX, y:oldY});
      if (ball.trail.length > 10) ball.trail.shift();
      const home = spell.turn && ball.age >= ball.turn;
      if (home && !ball.returning) {
        ball.returning = true;
        if (!boss) ball.hits.clear();
        // 从飞星所在的高度折返，不跳到去程的瞄准线。
        ball.lift = 0;
      }
      ball.y -= ball.lift;
      let remaining;
      if (home) {
        if (hypot(ball.x - hero.x, ball.y - hero.y + 68) < 26) return false;
        aim(ball, hero.x, hero.y - 68, 995);
      } else if (ball.link || !ball.hits.size || spell.seek) {
        if (ball.link && (!ball.mark.hp || ball.hits.has(ball.mark))) return false;
        const locked = ball.mark?.hp || (ball.mark?.enemy && shots.includes(ball.mark));
        if (!locked || ball.hits.has(ball.mark)) {
          ball.mark = spell.seek && !boss ? nearest(ball, ball.hits, spell.seek, true) : null;
        }
        if (ball.mark) {
          const {x,y} = ball.mark;
          aim(ball, x, y, ball.link ? 2750 : spell.speed);
          remaining = hypot(x - ball.x, y - ball.y);
        }
      }
      // 时光环先蓄力再加速。迎击敌弹不绕弯，不受弹道和慢启动影响。
      const step = ball.style === 'clock' && !ball.straight
        ? dt * (.62 + min(.78, 3.9 * ball.age)) : dt;
      ball.x += step * ball.vx;
      ball.y += step * ball.vy;
      const span = remaining == null ? ball.span || min(520, ball.life * spell.speed) : ball.distance + remaining;
      ball.span = span;
      ball.distance += step * (ball.link ? 2750 : spell.speed);
      const p = min(1, ball.distance / max(1, span));
      if (ball.style === 'snowball') ball.r = 17 + 17 * p;
      if (ball.style === 'blizzard') ball.r = 22 + 24 * p;
      if (ball.style === 'nova') ball.r = 16 + 12 * sin(PI * p);
      ball.lift = home || ball.straight ? 0 : liftOf(ball, p, span);
      ball.y += ball.lift;
      ball.angle = Math.atan2(ball.y - oldY, ball.x - oldX);
      ball.dir = Math.sign(ball.vx) || ball.dir;
      if (ball.age === dt && s.kick?.gear === ball.gear && ball.index === (spell.count === 3 ? 1 : 0)
        && spell.count !== 2 && !ball.link) s.kick.angle = ball.angle;
      return true;
    }
    function projectile(ball, dt) {
      ball.age += dt;
      if (ball.age >= ball.life) return false;
      if (ball.reflected) {
        const p = ball.age / ball.life;
        const x = lerp(ball.x0, ball.source.x, p), y = lerp(ball.y0, ball.source.y, p) - 64 * sin(p * PI);
        ball.vx = (x - ball.x) / dt;
        ball.vy = (y - ball.y) / dt;
        ball.x = x;
        ball.y = y;
        return true;
      }
      if (ball.enemy) {
        ball.x += dt * ball.vx;
        ball.y += dt * (ball.vy + (boss ? 1 : 0.5) * dt * ball.gravity);
        ball.vy += dt * ball.gravity;
        if (boss) {
          // 到达橙圈后只向下落，避免惯性滑出预告范围还击中旁边的孩子。
          if (ball.age < volleyHitTime) return true;
          ball.x = ball.landingX;
          ball.vx = 0;
          if (ball.source.skill === 'coconut') {
            if (abs(hero.x - ball.x) < 82 && hero.y > ball.source.tile.y - 88) hurt(ball.source);
            return false;
          }
        } else {
          if (!ball.source.hp || !visible(ball.x)) return false;
          // 先判定对弹，贴身时也能救下这一颗心。击落后自己的魔法继续飞向发射者。
          const counter = shots.find((b) => !b.enemy && !b.link && hypot(b.x - ball.x, b.y - ball.y) <= b.r + ball.r + 8);
          if (counter) {
            counter.mark = ball.source;
            counter.lift = 0;
            counter.straight = true;
            event('parry', ball, ball.source, counter.gear);
            return false;
          }
        }
        if (!touchesHero(ball)) return true;
        hurt(ball.source);
        return false;
      }
      const spell = spells[ball.gear];
      if (!fly(ball, dt, spell)) return false;
      for (const m of monsters) {
        if (ball.link && ball.mark !== m) continue;
        if (!vulnerable(m) || ball.hits.has(m)) continue;
        const overlaps = (obj) => hypot(ball.x - obj.x, ball.y - obj.y) <= ball.r + obj.r;
        const body = overlaps(m) ? m : m.swarm?.find(overlaps);
        if (!body) continue;
        enchantedHit(m, ball, body);
        ball.hits.add(m);
        if (!spell.turn && !spell.pierce) return false;
        if (spell.turn) ball.turn = min(ball.turn, ball.age + 0.15);
      }
      return true;
    }
    function update(dt, attack, automatic) {
      if (won || !s.hp || !(dt > 0)) return;
      auto = !rehearsal && !!automatic;
      // 时间爆裂只放慢小怪、预警和敌弹。主角操作、施法与护佑照常计时。
      const enemyStep = dt - 0.65 * min(dt, s.slow);
      time += enemyStep;
      cooldown = cooldown > 0 ? cooldown - dt : 0;
      // 0.1 秒减去 12 个 1/120 秒仍会留下极小的正数，不应让三连射多等一帧。
      // 只消除浮点余差，升级带来的不足一帧的攻速加成仍会累积。
      if (abs(cooldown) < 1e-9) cooldown = 0;
      for (const key of ['invincible', 'hurt', 'cast', 'chill', 'slow']) s[key] = max(0, s[key] - dt);
      if (s.cage) s.cage = attack || auto || !hero.on ? 0 : max(0, s.cage - dt);
      rhythm = max(0, rhythm - dt);
      if (s.kick && (s.kick.age += dt) >= s.kick.duration) s.kick = null;
      if (s.swap && (s.swap.age += dt) >= s.swap.duration) s.swap = null;
      collect();
      // 辅助攻击只代按攻击键，沿用手动的伤害、冷却和碰撞。自动前进仍按原规则处理首领。
      const assist = !attack && !auto && !boss && options.controls?.autoAttack;
      const last = waitingForChild(monsters[0]);
      if (!last || monsters[0].cue !== 'open') finishArmed = false;
      else if (attack && !heldLast) finishArmed = true;
      heldLast = !!attack;
      if (last && !finishArmed) attack = false;
      const autoCast = auto && (!boss || (monsters[0].cue === 'open' && (!last || finishArmed)));
      if (boss && !auto && attack) armDefense(monsters[0]);
      // 首领前倾时记住孩子刚按下的攻击，等进入真实的触及范围再起手。
      const leader = boss && monsters[0], waiting = leader?.cue === 'open' && melee(s.gear);
      counterInput = waiting && attack ? .58 : max(0,counterInput-dt);
      const ready = !waiting || abs(leader.x - hero.x) < 168;
      // 孩子已经按了反击，但首领还在靠近。先举起武器，真正挥击仍由下方的距离判定触发。
      if (waiting && counterInput && !ready && !s.melee && !rehearsal) {
        s.swap = null;
        const wind = s.windup ??= { ...spells[s.gear], gear: s.gear, dir: Math.sign(leader.x - hero.x),
          waiting: true, age: 0, beat: -1 };
        wind.age += dt;
        wind.ready = smooth(min(1, wind.age / .10));
      } else if (!counterInput || !waiting) s.windup = null;
      if (!rehearsal && ready && (attack || assist || autoCast || counterInput) && cooldown <= 0) {
        const mark = target(assist);
        if (mark || attack) {
          cast(mark);
          counterInput = 0;
        }
      }
      stepSwing(dt);
      if (won) { monsters.length = shots.length = 0; return; }
      for (const m of monsters) {
        if (m.hp) moveMonster(m, enemyStep);
        if (!s.hp) return;
      }
      for (let i = shots.length - 1; i >= 0; i--) {
        if (!projectile(shots[i], shots[i].enemy ? enemyStep : dt)) shots.splice(i, 1);
        // 守卫退场时一起清掉还在飞的松果，不让同一帧既胜利又阵亡。
        if (won) {
          monsters.length = shots.length = 0;
          return;
        }
        if (!s.hp) return;
      }
      for (let i = monsters.length - 1; i >= 0; i--) {
        if (!monsters[i].hp) monsters.splice(i, 1);
      }
    }
    return { update, cycle, select, setForm, setAid, nova, state: () => s, save };
  }

  window.createBattle = Object.assign(createBattle, { defense, melee, pose });
})();
