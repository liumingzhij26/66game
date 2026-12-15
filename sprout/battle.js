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
  const spells = [
    // 星光连发、穿透风刃、回旋星、火球、冰球
    { speed: 865, r: 17, delay: 0.25, life: 0.74, power: 1 },
    { speed: 775, r: 35, delay: 0.44, life: 0.78, power: 2 },
    { speed: 830, r: 25, delay: 0.46, life: 1.95, power: 1 },
    { speed: 685, r: 27, delay: 0.55, life: 0.99, power: 2 },
    { speed: 765, r: 24, delay: 0.4, life: 0.9, power: 1 },
  ];

  function createBattle(options) {
    const { island, stage, index = 0, road, platforms, hero, emit = () => {}, boss = false, wave = 0 } = options;
    const level = (island - 1) * 3 + stage - 1;
    const rehearsal = boss && options.rehearsal;
    const difficulty = Math.floor(level / 9);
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
    const available = spells.map((_, i) => i).filter((i) => !i || owned.includes(i) || picked.includes(i));
    const defeated = [];
    const monsters = [];
    const shots = [];
    let slot = 0;
    const s = {
      gear: available.includes(options.gear) ? options.gear : 0,
      hp: Number.isInteger(options.hp) ? clamp(options.hp, 0, 3) : 3,
      available,
      monsters,
      shots,
      pickup: null,
      invincible: boss ? options.ward || 0 : hero.x > road.start + 125 ? 1.6 : 0,
      cast: 0,
      hurt: 0,
      chill: 0,
      shield: false,
      form: '',
      dir: hero.dir || 1,
    };
    let time = 0,
      learningUntil = 0,
      nextWarning = 0,
      shieldSpent = !!options.shieldSpent,
      cooldown = 0,
      auto = false,
      won = false;
    function setForm(id) {
      s.form = forms.has(id) && !rehearsal ? id : '';
      s.shield = !shieldSpent && enchanted(s.form, 'knight');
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
        gear: next,
      };
    }

    function spawn(tile) {
      const id = slot++;
      if (!boss && Array.isArray(options.defeated) && options.defeated.includes(id)) {
        defeated.push(id);
        return;
      }
      const kind = boss ? guardians[(level + wave) % 3] : kinds[(stage - 1 + index + id) % kinds.length];
      const elite = !boss && level >= 21 && index > 0 && id === (level + index) % (stage === 3 ? 3 : 2);
      const r = boss ? 86 : elite ? 46 : kind === 'bee' ? 31 : 38;
      const left = tile.x + r + 4;
      const right = min(tile.end - r - 4, road.gate - 154);
      // 试炼中相邻两只小怪靠近缺口，可用一发火球同时驱散。
      const perch =
        tile === schoolTile || (stage === 3 && id === 1) ? tile.end - 85 : tile.x + (id === 1 ? 127 : 84);
      const home = clamp(boss ? road.start + 370 : perch, left, right);
      const maxHp = boss ? 3 + difficulty : 2 + Math.floor(level / 4) + (elite ? 2 : 0);
      const hp = boss && Number.isInteger(options.remaining) ? clamp(options.remaining, 1, maxHp) : maxHp;
      const m = {
        id,
        kind,
        boss,
        elite,
        flying: !boss && flight.has(kind),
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
      m.y = restingY(m);
      if (m.swarm) formation(m);
      if (boss) {
        // 第一座岛允许先手。续玩已受伤的首领时不会再送一次先手。
        m.cue = !rehearsal && level < 3 && hp === maxHp ? 'open' : 'guard';
        m.turn = maxHp - hp;
        m.duration = m.cue === 'open' ? 1.28 : 0.65;
        m.combo = 0;
        m.landingXs = [];
      }
      monsters.push(m);
    }
    if (boss) {
      spawn(road.tile);
    } else {
      for (const tile of platforms) {
        if (tile.x > road.start && tile.x < road.landing.x) spawn(tile);
      }
    }

    function save() {
      return {
        gear: s.gear,
        hp: s.hp,
        defeated: [...defeated].sort((a, b) => a - b),
        picked: [...picked],
        ...(shieldSpent ? { shieldSpent: true } : {}),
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
      if (type === 'cue') {
        Object.assign(data, { cue: m.cue, phase: m.phase, combo: m.combo, move: m.move, nextMove: m.nextMove });
      }
      if (boss && type === 'death') Object.assign(data, { move: m.move, combo: m.combo });
      emit(type, data);
    }
    function select(gear) {
      if (won || !s.hp || s.gear === gear || !available.includes(gear)) return false;
      s.gear = gear;
      event('switch');
      return true;
    }
    function cycle() {
      return select(available[(available.indexOf(s.gear) + 1) % available.length]);
    }
    function collect() {
      const p = s.pickup;
      if (!p) return;
      p.y = (schoolTile || road.tile).y - 72 + sin(time * 3.4) * 7;
      if (schoolTile) {
        if (hero.on !== schoolTile) return;
        learningUntil = time + 2.25;
      } else if (hypot(p.x - hero.x, p.y - (hero.y - 66)) > 62) return;
      s.pickup = null;
      picked[index] = p.gear;
      if (!available.includes(p.gear)) {
        available.push(p.gear);
        available.sort((a, b) => a - b);
        // 保留已经在商店挑好的永久武器，按 K 可切到刚刚拾取的武器。
        if (!s.gear || !owned.includes(s.gear)) {
          s.gear = p.gear;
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
      return !boss && (hero.x < road.start + 124 || hero.x >= road.gate - 64);
    }
    function hurt(m) {
      if (auto || safe() || !s.hp || s.invincible > 0) return;
      if (rehearsal) {
        s.invincible = 1.55;
        s.hurt = 0.28;
        event('touch', null, m);
        return;
      }
      if (s.shield) {
        shieldSpent = true;
        s.shield = false;
        s.invincible = 1.55;
        event('block', null, m);
        return;
      }
      s.hp--;
      if (m.kind === 'snowman') s.chill = 0.48;
      s.invincible = 1.55;
      s.hurt = 0.28;
      event('hurt', null, m);
      if (!s.hp) event('death', null, m);
    }
    function restingY(m) {
      if (m.kind === 'griffin') return m.tile.y - 174 + 15 * sin(time * 3);
      if (m.kind === 'ghost') return m.tile.y - 85 + 15 * sin(time * 3);
      if (m.kind === 'bee') return m.tile.y - 144 + 21 * sin(time * 4.6 + m.id);
      if (m.kind === 'dragon') return m.tile.y - 96 + 9 * sin(time * 4);
      return m.tile.y - (m.kind === 'owl' ? 176 + 14 * cos(time * 3 + m.id) : m.r);
    }
    function phase(m, name, duration) {
      m.phase = name;
      m.progress = 0;
      m.duration = duration;
      m.x0 = m.x;
      m.y0 = m.y;
    }
    function acorn(m, landingX = m.aimX) {
      const x = m.x + m.dir * 19,
        y = m.y - 14;
      const flight = boss ? 0.45 : clamp(abs(m.aimX - x) / 350, 0.48, 1.2);
      const gravity = boss ? 180 : 460;
      shots.push({
        enemy: true,
        gear: -1,
        age: 0,
        x,
        y,
        r: m.boss ? 21 : 16,
        source: m,
        landingX,
        vx: (landingX - x) / (boss ? volleyHitTime : flight),
        vy: (m.aimY - y) / flight - gravity * flight * 0.5,
        gravity,
        life: flight + (boss ? 0.1 : 0.56),
      });
    }
    // 战斗判定、按钮提示和自动示范共用同一个信号。每一轮只有一个反击机会。
    function signal(m, cue) {
      m.cue = cue;
      event('cue', m, m);
    }
    // 橙圈、投掷轨迹和判定共用这一组落点。出现“跳”字后停止跟踪。
    function track(m) {
      m.aimX = hero.x;
      m.dir = hero.x < m.x ? -1 : 1;
      if (m.move === 'throw') {
        m.landingXs[0] = m.aimX;
        if (difficulty >= 1) m.landingXs[1] = m.aimX + m.dir * 130;
        if (difficulty === 2) m.landingXs[2] = m.aimX - m.dir * 130;
      }
    }
    function windUp(m, follow) {
      // 先用招牌动作，再逐渐学会换招。后半程残血时会连出两招。
      const moves = ['charge', 'throw', 'dive', 'quake'];
      const variety = level < 3 ? 1 : level < 9 ? 2 : 3;
      const base = guardians.indexOf(m.kind);
      const comboAt = difficulty + (level >= 24 && wave === 2 ? 1 : 0);
      m.combo = follow ? 2 : m.hp <= comboAt ? 1 : 0;
      if (rehearsal) {
        // 只复现失误的那一招。连招第二击有更短的蓄力时间，也要如实保留。
        m.move = rehearsal.move;
        m.combo = rehearsal.combo;
        follow = m.combo === 2;
      } else if (follow) {
        // 连招中途换难度或切换自动，也要兑现刚刚亮起的下一招。
        m.move = m.nextMove;
      } else {
        m.move = moves[(base + (m.turn++ % variety)) % 3];
      }
      // 中段狮鹫把最后一组连招留给双俯冲。后期沿用震地收尾，
      // 陪练只演示记录的那一击，不能把旧存档里的其他招式改成俯冲。
      m.twinDive = m.kind === 'griffin' && difficulty === 1 && m.combo > 0 && (!rehearsal || m.move === 'dive');
      if (m.twinDive) m.move = 'dive';
      m.nextMove = null;
      if (m.combo === 1 && !rehearsal) {
        if (m.twinDive) m.nextMove = 'dive';
        else if (difficulty < 2) m.nextMove = moves[(moves.indexOf(m.move) + 1) % 3];
        // 后九关的手动挑战模式，俯冲后要读三个落点。其他连招保持原来的节拍。
        else m.nextMove = !auto && aid < 0 && m.move === 'dive' ? 'throw' : 'quake';
      }
      m.landingXs.length = 0;
      track(m);
      m.aimY = m.tile.y - 61;
      phase(m, 'warn', warningTime(1.18 - 0.34 * pace - (follow ? 0.14 : 0)));
      signal(m, 'guard');
      event('warn', m, m);
    }
    function moveBoss(m, dt) {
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
        const readyY = m.tile.y - (m.move === 'dive' ? diveHeight : m.r);
        m.y = lerp(m.y0, readyY, smooth(p));
        if (p === 1) {
          phase(m, 'attack', m.move === 'dive' ? 0.82 : 0.72);
          for (const x of m.landingXs) acorn(m, x);
        }
      } else if (m.phase === 'attack') {
        const age = p * m.duration;
        if (age >= 0.17 && m.cue === 'jump') signal(m, 'guard');
        if (m.move === 'dive') {
          const depth = sin(PI * p);
          m.x = lerp(m.x0, m.aimX, depth);
          m.y = lerp(m.y0, m.aimY, depth * depth);
        } else if (m.move === 'charge') {
          const through = m.aimX + m.dir * 98;
          m.x = p < 0.6 ? lerp(m.x0, m.aimX, smooth(p / 0.6)) : lerp(m.aimX, through, smooth((p - 0.6) / 0.4));
        }
        if (age >= 0.4 && age <= 0.51 && m.move !== 'throw') {
          if (m.move === 'quake') {
            // 震地只影响红圈内、贴近地面的角色，也可以横向走出范围。
            if (abs(hero.x - m.aimX) < 96 && hero.y > m.tile.y - 90) hurt(m);
          } else if (touchesHero({ x: m.x, y: m.aimY + 9, r: 50 })) hurt(m);
        }
        if (p === 1) {
          const chaining = !rehearsal && m.combo === 1;
          phase(m, 'rest', chaining ? 0.42 : 1.65 - 0.3 * pace);
          signal(m, chaining ? 'guard' : 'open');
        }
      } else {
        // 回到原位后留出瞄准时间。命中则提早结束休息，开始下一轮。
        const back = smooth(min(1, (p * m.duration) / 0.42));
        m.x = lerp(m.x0, m.home, back);
        m.y = lerp(m.y0, bottom, back);
        if (rehearsal && back === 1) {
          won = true;
          event('demonstrated', m, m);
          return;
        }
        if (p === 1 || (m.cue === 'guard' && p * m.duration >= 0.62)) windUp(m, m.combo === 1);
      }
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
    function prepare(m) {
      const { kind } = m;
      m.dir = hero.x < m.x ? -1 : 1;
      m.aimX = hero.x;
      m.aimY = hero.y - 63;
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
      const sight = ranges[kind] + (scout ? (kind === 'squirrel' || kind === 'snowman' ? 148 : 99) : 0);
      const near =
        m.x - hero.x <= sight && hero.x - m.x <= 180 && (!scout || !options.visible || options.visible(m.x));
      if (kind === 'ghost') {
        // 看着幽灵，它会躲起来。背对时它悄悄靠近，但仍须预警才能撞人。
        m.shy = (m.x - hero.x) * hero.dir >= 0;
        if (safe() || abs(hero.x - m.x) > ranges.ghost) {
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
      if (time < nextWarning) return;
      if (
        level < 3 &&
        (shots.some((b) => b.enemy) ||
          monsters.some((other) => other.phase === 'attack' || other.phase === 'warn'))
      )
        return;
      prepare(m);
    }

    function windMonster(m, p, bottom) {
      const { kind } = m;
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
        squirrel: 0.26,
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
      if (kind === 'squirrel') acorn(m);
      else if (kind === 'owl' || kind === 'bee' || kind === 'ghost') m.aimY = m.tile.y - 62;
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
        case 'squirrel':
          contact = false;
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
    function target() {
      let best = Infinity,
        chosen = null;
      for (const m of monsters) {
        if (!m.hp) continue;
        const dx = m.x - hero.x;
        const behind = dx * hero.dir < 0;
        const distance = hypot(dx, m.y - hero.y + 68);
        if (!boss && distance > (auto ? 512 : behind ? 330 : level < 3 ? 597 : 350)) continue;
        const cost = distance + (behind && !auto && distance > 120 ? 190 : 0);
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
    function cast(mark) {
      const gear = s.gear,
        spell = spells[gear];
      const rank = max(0, Math.floor((tier - gear) / 5));
      s.cast = 0.24;
      s.dir = mark && hero.x !== mark.x ? Math.sign(mark.x - hero.x) : hero.dir;
      // 累积不足一帧的差值，确保按住攻击时每级的 1% 提升不会被取整吞掉。
      cooldown += auto ? 0.23 : spell.delay * (boss ? 1 : 1 - tier * 0.01);
      const ball = {
        enemy: false,
        age: 0,
        gear,
        form: s.form,
        r: spell.r,
        life: boss ? 2 : !auto && level >= 3 && !mark ? 297 / spell.speed : spell.life,
        x: hero.x + s.dir * 33,
        y: hero.y - 68,
        vx: spell.speed * s.dir,
        vy: 0,
        mark,
        hits: new Set(),
        turn: boss ? 1.4 : 0.67,
        returning: false,
        power: spell.power * (rank + 1),
      };
      if (mark) aim(ball, mark.x, mark.y, spell.speed);
      shots.push(ball);
      event('cast', ball);
    }
    function finishMonster(m, gear) {
      m.hp = 0;
      if (boss) won = true;
      // 两只小蘑菇共用原来的槽位，只有最后一只消失才登记一次。
      if (monsters.some((other) => other.id === m.id && other.hp > 0) || defeated.includes(m.id)) return;
      defeated.push(m.id);
      event('defeat', m, m, gear);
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
    function impact(m, ball, power = ball.power) {
      if (boss && m.cue !== 'open') return;
      if (m.armored && !auto) {
        m.flash = 0.125;
        event('shell', m, m);
        return;
      }
      const amount = boss ? 1 : auto ? max(power, Math.ceil(m.maxHp / 2)) : power;
      m.hp = max(0, m.hp - amount);
      m.flash = 0.125;
      if (boss) {
        signal(m, 'guard');
        event('hit', m, m, ball.gear);
      }
      if (m.hp === 0) {
        if (m.kind === 'mushroom' && !m.small) split(m);
        else finishMonster(m, ball.gear);
        return;
      }
      if (!boss) event('hit', m, m, ball.gear);
      if (ball.gear === 4 || (!boss && enchanted(ball.form, 'ice'))) {
        m.frozen = boss ? 0.28 : ball.gear === 4 ? 1.65 : 0.82;
        event('freeze', m, m, 4);
      }
    }
    function enchantedHit(m, ball) {
      const fire = ball.gear === 3 || (!boss && enchanted(ball.form, 'fire'));
      const chain = !boss && enchanted(ball.form, 'thunder');
      const touched = new Set([m]);
      if (fire) event('blast', m, m, 3);
      impact(m, ball);
      if (!fire && !chain) return;
      // 只波及命中前已在场的目标；刚分裂的小蘑菇有短暂落地时间。
      const candidates = monsters.filter((n) => n.hp && n !== m && !(n.small && time - n.born < 0.12));
      if (fire) {
        for (const near of candidates) {
          if (hypot(near.x - m.x, near.y - m.y) >= 327 + near.r) continue;
          impact(near, ball, ball.gear === 3 ? ball.power : Math.ceil(ball.power / 2));
          touched.add(near);
        }
      }
      if (chain) {
        let from = m;
        const beam = (a, b) => event('chain', a, b, ball.gear, { toX: b.x, toY: b.y });
        beam({ x: hero.x, y: hero.y - 70 }, from);
        for (let hop = 0; hop < 2; hop++) {
          let distance = 690,
            next = null;
          for (const n of candidates) {
            if (!n.hp || touched.has(n)) continue;
            const gap = hypot(n.x - from.x, n.y - from.y);
            if (gap < distance) {
              distance = gap;
              next = n;
            }
          }
          if (!next) break;
          beam(from, next);
          impact(next, ball, Math.ceil(ball.power * 0.7));
          touched.add(next);
          from = next;
        }
      }
    }
    function projectile(ball, dt) {
      ball.age += dt;
      if (ball.age >= ball.life) return false;
      if (ball.enemy) {
        ball.vy += dt * ball.gravity;
        ball.x += dt * ball.vx;
        ball.y += dt * ball.vy;
        if (boss) {
          // 到达橙圈后只向下落，避免惯性滑出预告范围还击中旁边的孩子。
          if (ball.age < volleyHitTime) return true;
          ball.x = ball.landingX;
          ball.vx = 0;
        }
        if (!touchesHero(ball)) return true;
        hurt(ball.source);
        return false;
      }
      const gear = ball.gear;
      if (gear === 2 && ball.age >= ball.turn) {
        if (!ball.returning) {
          ball.returning = true;
          if (!boss) ball.hits.clear();
        }
        if (hypot(ball.x - hero.x, ball.y - hero.y + 68) < 26) return false;
        aim(ball, hero.x, hero.y - 68, 995);
      } else if (ball.mark?.hp && !ball.hits.size) {
        aim(ball, ball.mark.x, ball.mark.y, spells[gear].speed);
      }
      ball.x += dt * ball.vx;
      ball.y += dt * ball.vy;
      for (const m of monsters) {
        if (!m.hp || ball.hits.has(m) || (m.small && time - m.born < 0.12)) continue;
        const overlaps = (obj) => hypot(ball.x - obj.x, ball.y - obj.y) <= ball.r + obj.r;
        if (!overlaps(m) && !m.swarm?.some(overlaps)) continue;
        enchantedHit(m, ball);
        if (gear !== 1 && gear !== 2) return false;
        ball.hits.add(m);
        if (gear === 2) ball.turn = min(ball.turn, ball.age + 0.15);
      }
      return true;
    }
    function update(dt, attack, automatic) {
      if (won || !s.hp || !(dt > 0)) return;
      auto = !rehearsal && !!automatic;
      time += dt;
      cooldown = cooldown > 0 ? cooldown - dt : 0;
      for (const key of ['invincible', 'hurt', 'cast', 'chill']) s[key] = max(0, s[key] - dt);
      collect();
      // 自动战斗也要等到护盾消失。手动按住时可以一直施法。
      if (!rehearsal && (attack || (auto && (!boss || monsters[0].cue === 'open'))) && cooldown <= 0) {
        const mark = target();
        if (mark || attack) cast(mark);
      }
      for (const m of monsters) {
        moveMonster(m, dt);
        if (!s.hp) return;
      }
      for (let i = shots.length - 1; i >= 0; i--) {
        if (!projectile(shots[i], dt)) shots.splice(i, 1);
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

  window.createBattle = createBattle;
})();
