// 星芽奇旅 · 横版世界。物理坐标以角色脚底中心为准，与屏幕尺寸无关。
(() => {
  'use strict';

  const PI = Math.PI,
    TAU = PI * 2,
    { min, max, sin, cos, abs } = Math;
  const clamp = (x, lo, hi) => max(lo, min(x, hi));
  const approach = (x, to, step) => x + clamp(to - x, -step, step);
  const step = 1 / 120;
  const gateReach = 45;
  const runway = 1280;
  // 停在两条桥面分开的地方之前，选完门仍留有完整的变道距离。
  const bridgeWait = 460;
  const biomes = [
    // 草坪色、飘落物、迎风旗
    ['transparent', '#c1ec52', '#19b897'],
    ['#ff7eaffb', '#ff8dab', '#ec6382'],
    ['#ffd780a5', '#fffde9', '#ee7650'],
    ['#16cbb766', '#7efcfa', '#249dd6'],
    ['#ff842cc7', '#ff9936', '#dd5d1e'],
    ['#0ac69e80', '#b9ff94', '#0e9e7c'],
    ['#b2e4ffef', '#ffffff', '#58a5ea'],
    ['#9761f8ed', '#ffbbfa', '#9359cc'],
    ['#ffdb55bd', '#fff89d', '#ed931e'],
  ];
  const trails = ['', '#ff91b2', '#6feaff', '#ff9942', '#ce94ff'];
  const rainbow = ['#ff6683', '#ffa12c', '#ffed4e', '#8cf366', '#3ae7ff', '#b68dff'];

  // Gate positions and star ids are deterministic so that a saved run can be resumed.
  function landscape(island, stage, advanced, rainbows) {
    const platforms = [],
      sections = [];
    const add = (x, y, kind, bob = 0) => {
      const tile = { x, y, kind, end: x, base: y, bob };
      platforms.push(tile);
      return tile;
    };
    const profiles = [
      [0, -40, 14, -26, 0],
      [0, 28, -44, -72, -10],
      [0, -66, 4, -48, 24],
      [0, -38, -70, -10, 0],
      [0, 20, -22, 32, -35],
      [0, -16, 25, -42, 18],
    ];
    let x = 0,
      tile = add(-500, 505, 'meadow');
    for (let s = 0; s < 5; s++) {
      const seed = island * 31 + stage * 11 + s * 13 + (advanced ? 17 : 0);
      const profile = profiles[(island + s * 2 + stage * 3 + (advanced ? 5 : 2)) % profiles.length];
      const section = { start: x, tile, stars: [] };
      const count = stage === 3 ? 4 : 3;
      const place = (px, py, ground) =>
        section.stars.push({
          x: px,
          y: py,
          ground,
          id: 5 * s + section.stars.length,
        });
      place(x + 143, -80, tile);
      for (let j = 0; j < count; j++) {
        const pattern = (seed + j * 7) % 5;
        const edge = x + (j ? 448 + pattern * 19 : 286 + pattern * 14);
        const gap = 90 + pattern * 10 + 8 * stage;
        tile.end = edge;
        place(edge + 76, -220, tile);
        const last = j + 1 === count;
        const cloud = !last && (pattern === 1 || pattern === 4 || (stage > 1 && pattern === 0));
        tile = add(
          edge + gap,
          505 + profile[j + 1],
          cloud ? 'cloud' : (pattern + s) % 2 ? 'meadow' : 'ground',
          cloud && (island > 1 || stage > 1) ? 12 + stage * 2 : 0,
        );
        if (j === 0 && count === 3) place(edge + 340, -80, tile);
        x = edge;
      }
      x += 440;
      // 在原宝箱的落脚平台上延长安全跑道。平台编号、星星编号和前面的跳跃区不变。
      if (rainbows?.[s]) {
        section.forkStart = x - gateReach;
        tile.base = tile.y = 495;
        tile.runway = true;
        x += runway;
      }
      section.gate = x;
      section.landing = tile;
      sections.push(section);
    }
    tile.end = x + 650;
    return { platforms, sections, end: x };
  }

  function tinted(image, color) {
    if (color === 'transparent') return image;
    const layer = document.createElement('canvas');
    layer.width = image.width;
    layer.height = image.height;
    const c = layer.getContext('2d');
    c.drawImage(image, 0, 0);
    // Tint the top, preserving the painted highlights and texture.
    c.globalCompositeOperation = 'color';
    const g = c.createLinearGradient(0, 0, 0, layer.height * 0.72);
    g.addColorStop(0, color);
    g.addColorStop(0.63, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = g;
    c.fillRect(0, 0, layer.width, layer.height);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(image, 0, 0);
    if (color === biomes[6][0]) {
      c.globalCompositeOperation = 'source-atop';
      const snow = c.createLinearGradient(0, 0, 0, layer.height * 0.65);
      snow.addColorStop(0, '#fffef8b3');
      snow.addColorStop(0.58, '#fffef89f');
      snow.addColorStop(1, '#fffef800');
      c.fillStyle = snow;
      c.fillRect(0, 0, layer.width, layer.height);
    }
    return layer;
  }

  function createField(canvas, cfg) {
    const ctx = canvas.getContext('2d');
    const { island, stage, assets: art, reduced, fx } = cfg;
    const feel = window.SproutFeel;
    const starTrail = feel.follower(reduced), petTrail = feel.follower(reduced);
    const arena = !!cfg.boss;
    const rehearsal = arena && cfg.rehearsal;
    let brushed = false;
    const floor = { x: -600, end: 1700, y: 505, base: 505, kind: 'meadow' };
    const { platforms, sections, end } = arena
      ? {
          platforms: [floor],
          sections: [{ start: 0, tile: floor, landing: floor, gate: 660, stars: [] }],
          end: 660,
        }
      : landscape(island, stage, cfg.advanced, cfg.rainbows);
    const [tint, mote, accent] = biomes[island - 1];
    const ambience = window.SproutWorlds?.create({ ctx, art, island, stage, arena, reduced });
    const turf = {
      ground: tinted(art.ground, tint),
      meadow: tinted(art.meadow, tint),
      cloud: art.cloud,
    };
    const taken = new Set(cfg.collected || []);
    const particles = [],
      ribbon = [];
    const pausedKeys = () => ({ left: false, right: false, jump: false, attack: false, auto: false });
    let index = arena ? 0 : cfg.start || 0,
      road = sections[index];
    let fork = null, departure = null, rush = 0, grantShield = false;
    // 第三个宝箱给出的路只改变后面这段。保留平台编号，读档后可还原同一条路和落脚点。
    function chooseRoute(route) {
      if (arena || index !== 3 || !['wing', 'magnet'].includes(route)) return;
      const middle = platforms.slice(platforms.indexOf(road.tile) + 1, platforms.indexOf(road.landing));
      const high = route === 'wing';
      for (let i = 0; i < middle.length; i++) {
        const platform = middle[i];
        const prev = middle[i - 1] || road.tile;
        platform.kind = high ? 'cloud' : 'meadow';
        platform.bob = 0;
        platform.x = prev.end + (high ? 184 : 104);
        platform.base = platform.y = high ? 505 - (i % 2 ? 90 : 53) : 505;
      }
      if (high) {
        // 星星排在跨过云间长沟时的跳跃弧线上。
        const ledges = [road.tile, ...middle];
        road.stars.forEach((star, i) => {
          if (!i) return;
          const low = ledges.length === 3 && i === 2;
          const tile = ledges[i - (ledges.length === 3 && i > 2 ? 2 : 1)];
          Object.assign(star, { ground: tile, x: low ? tile.end - 154 : tile.end + 78, y: low ? -80 : -218 });
        });
      } else {
        // 花园里有一簇星星，经过时会一起飞到身边。
        const cluster = middle[0];
        road.stars.forEach((star, i) => {
          if (!i) return;
          Object.assign(
            star,
            i === 4
              ? { ground: road.landing, x: road.landing.x + 104, y: -92 }
              : { ground: cluster, x: cluster.x + 42 + i * 65, y: i === 2 ? -192 : -122 },
          );
        });
      }
    }
    chooseRoute(cfg.route);
    // 救援云不加入常规地形数组，存档里的平台编号和普通路线完全一致。
    const lessons =
      !arena && (cfg.tutorial || cfg.training) && !index && island === 1 && stage === 1
        ? platforms.slice(0, platforms.indexOf(road.landing)).map((left, i) => {
            const right = platforms[i + 1];
            return {
              rescue: true,
              left,
              right,
              x: left.end - 24,
              end: right.x + 24,
              center: (left.end + right.x) / 2,
              y: max(left.y, right.y) + 71,
            };
          })
        : [];
    let lesson = '',
      rescuedAt = 0;
    let power = cfg.power || '',
      keys = pausedKeys();
    let running = true,
      pending = !!cfg.atGate,
      paused = false,
      frame = 0;
    // Only restore a foothold in this exact stretch. Platform height is re-evaluated
    // by the live simulation, so moving clouds and screen rotation stay safe.
    function restoreTile(saved) {
      if (
        !saved ||
        saved.island !== island ||
        saved.stage !== stage ||
        saved.index !== index ||
        !Number.isInteger(saved.tile) ||
        !Number.isFinite(saved.x)
      )
        return null;
      const tile = platforms[saved.tile];
      if (
        !tile ||
        saved.x < max(road.start - 116, tile.x) ||
        saved.x >= road.gate - gateReach ||
        saved.x > tile.end
      )
        return null;
      return tile;
    }
    function safeX(tile, x) {
      return clamp(
        Math.round(x),
        max(road.start - 116, tile.x + 28),
        min(tile.end - 28, road.gate - gateReach - (road.forkStart ? bridgeWait : 1)),
      );
    }
    const restored = !pending && restoreTile(cfg.position);
    const spawn = pending ? road.landing : restored || road.tile;
    const spawnX = pending ? road.gate - gateReach : restored ? safeX(spawn, cfg.position.x) : road.start;
    let lastFloor = spawn,
      lastX = spawnX;
    function position() {
      return { island, stage, index, tile: platforms.indexOf(lastFloor), x: safeX(lastFloor, lastX) };
    }
    let tw = 0,
      th = 0,
      zoom = 1,
      lift = 0,
      focus = spawnX,
      camera = 0;
    let t = 0,
      magnetStart = null,
      last = null,
      elapsed = 0,
      prevScroll = -1;
    let target = null,
      jumpTimer = 0,
      attackAtPress = false,
      hold = 0,
      coyote = 0,
      attackBuffer = 0;
    let fxTimer = 0,
      dustTimer = 0,
      sparkleTimer = 0;
    const hero = {
      x: spawnX,
      y: spawn.y,
      dx: 0,
      dy: 0,
      dir: 1,
      stride: 0,
      jumps: 0,
      on: spawn,
      flying: false,
      bounce: 0,
      turn: 0,
      landSpeed: 0,
    };
    const allMagic = () => cfg.form === 'super' || cfg.form === 'rainbow';
    const magnet = () => rush > 0 || power === 'magnet' || power === 'rainbow' || allMagic();
    const hasWings = () => cfg.form === 'angel' || allMagic();
    const wing = () => power === 'wing' || power === 'rainbow' || hasWings();
    let lost = '',
      fadeTime = 0,
      equipment = cfg.combat,
      winning = arena && cfg.remaining === 0 ? 0.6 : 0;
    const painter = cfg.combat && window.Charms.createPainter(ctx, art, reduced);
    let battle = null;
    // 震动只作用于场景。操作键、题牌、物理坐标不受影响，连击取最强的一次。
    let hitStop = 0, shake = 0, impulseX = 0, impulseY = 0;
    // 从亮起跳跃提示到露出反击机会，共用一个场景时钟，整组连招只进出一次慢动作。
    // 敌我运动、护佑、冷却一起放慢，暂停与答题计时仍用真实时间。
    let dodging = false;
    const slowing = () => !!(arena && !rehearsal && cfg.slow && dodging && !keys.auto && !lost && !winning);
    function showSpeed() {
      if (arena && !rehearsal) cfg.speedHUD?.(!!cfg.slow && !keys.auto, slowing());
    }
    function slowMotion(value) {
      cfg.slow = !!value;
      showSpeed();
    }
    function setBattle() {
      if (!equipment) return;
      dodging = false;
      showSpeed();
      painter.reset();
      hitStop = shake = 0;
      battle = window.createBattle({
        ...equipment,
        island,
        stage,
        platforms,
        index,
        hero,
        road,
        controls: cfg.controls,
        training: cfg.training,
        tier: cfg.tier,
        owned: cfg.owned,
        trialGear: cfg.trials?.[index],
        bladePair: cfg.bladePair?.(),
        form: cfg.form || '',
        aid: cfg.aid || 0,
        ward: cfg.ward || 0,
        rainStrike: cfg.rainStrike,
        myFinish: cfg.myFinish,
        strikeSpent(doubled) {
          cfg.rainStrike = false;
          cfg.strikeSpent?.(doubled);
        },
        visible: (x) => x > camera + 24 && x < camera + tw - 36,
        tutorial: lessons.length > 0 && index === 0,
        boss: arena,
        advanced: cfg.advanced,
        royal: cfg.royal,
        rehearsal,
        remaining: cfg.remaining,
        wave: cfg.wave,
        emit(type, event) {
          if (lost) return;
          if (type === 'cue') {
            if (event.cue === 'jump') dodging = true;
            if (event.cue === 'open') {
              dodging = false;
              if (cfg.bridgeLight) {
                cfg.bridgeLight = false;
                cfg.lightSpent?.();
              }
            }
            showSpeed();
            cfg.bossCue?.(event);
            if (event.cue === 'jump') {
              if ((keys.auto || rehearsal?.watch) && hero.on) jump(true);
              else cfg.sound('dodge');
            } else if (event.cue === 'open' && !rehearsal) cfg.sound('counter');
            return;
          }
          if (type === 'death') return lose('hurt', event);
          if (type === 'impact') {
            cfg.sound('chiefImpact', event);
            if (!reduced && !shake && (event.move === 'quake' || event.skill === 'coconut')) {
              impulseX = 0;
              impulseY = 3.1;
              shake = .125;
            }
            return;
          }
          if (type === 'touch') {
            brushed = true;
            cfg.sound('retry');
            return;
          }
          if (type === 'demonstrated') {
            pause(true);
            rehearsal.finish(!brushed);
            return;
          }
          painter.event(type, event);
          if (type === 'rangedHit') {
            cfg.sound('rangedHit' + event.gear, event);
            // 远射不暂停跑跳。只有画面里真正落下的重弹让镜头轻震。
            if (event.heavy && !reduced && shake === 0 && event.x >= camera && event.x <= camera + tw) {
              impulseX = -cos(event.angle) * 2.6;
              impulseY = 2.2 + 1.6 * abs(sin(event.angle));
              shake = .125;
            }
            return;
          }
          if (type === 'contact') {
            cfg.sound('contact' + event.gear);
            if (!reduced) {
              const light = ['vortex','spike','drill'].includes(event.style);
              const strength = event.heavy ? 6 : light ? 1.8 : 3.3;
              hitStop = max(hitStop, event.hitStop);
              impulseX = -event.dir * strength * (event.heavy ? .48 : 1);
              impulseY = strength * (event.heavy ? 1 : .34);
              shake = .125;
            }
            return;
          }
          // 大范围魔法可能在窄屏或出门恢复镜头时先命中屏外小怪。
          // 按原来的槽位补登记一次，图鉴仍会按关卡和路段去重。
          if (!arena && type === 'defeat' && !battle.state().monsters.some(m => m.id === event.id && m.logged))
            cfg.spotted?.(event.kind, event.id);
          if (arena && type === 'hit' && event.monsterHp > 0) cfg.bossHit(event.monsterHp);
          if (arena && type === 'defeat') {
            // The following wave accepts an attack that is still held down.
            target = null;
            jumpTimer = 0;
            winning = step;
            cfg.sound(reduced ? 'bossCoins' : 'finishHit');
            cfg.bossHit(0);
            return;
          }
          const cue = {
            pickup: 'equip',
            loot: 'spark',
            switch: 'swap',
            cast: 'cast' + event.gear,
            hit: event.ranged || window.createBattle.melee?.(event.gear) ? '' : 'hit',
            hurt: 'hurt',
            defeat: 'poof',
            warn: 'danger',
            block: 'guarded',
            chain: 'spark',
            parry: 'spark',
            nova: 'starlight',
            sleep: 'heal',
            burst: event.doubled ? 'bossDouble' : 'burst',
          }[type];
          if (cue) cfg.sound(cue, event);
          if (['pickup', 'switch', 'defeat', 'hurt', 'block', 'sleep', 'burst'].includes(type)) {
            cfg.combatChange?.(type, battle.save(), event);
          }
        },
      });
      if (arena && !winning) cfg.bossCue?.(battle.state().monsters[0]);
    }
    function lose(reason, detail) {
      if (lost || pending || paused) return;
      lost = reason;
      clearControls();
      hero.dx = 0;
      hero.flying = false;
      cfg.sound(reason === 'fall' ? 'fall' : 'lost');
      burst(hero.x, hero.y - 52, 21, 'glint', '#ffcb72');
      cfg.fallen?.(reason, detail);
    }
    function cycle() {
      if (!battle || !running || pending || paused || lost || winning) return false;
      if (battle.state().available.length < 2) return false;
      battle.cycle();
      return true;
    }
    function equip(gear) {
      if (!battle || !running || pending || lost) return;
      battle.select(gear);
    }
    function dress(form, companion = cfg.companion, hat = cfg.hat, aid = cfg.aid) {
      cfg.form = form;
      cfg.companion = companion;
      cfg.hat = hat;
      cfg.aid = aid;
      battle?.setAid?.(aid);
      battle?.setForm?.(form);
      if (!reduced) burst(hero.x, hero.y - 64, 22, 'glint', '#fff29b');
      if (paused) draw();
    }
    function starMagic() {
      if (lost || winning || pending || !battle) return false;
      if (arena) {
        // 星光护佑只保护玩家，首领的命中次数保持不变。
        const state = battle.state();
        state.hp = min(3, state.hp + 1);
        state.invincible = max(state.invincible, 5);
        cfg.ward = 5;
        cfg.combatChange?.('ward', battle.save(), {});
      } else {
        for (const m of battle.state().monsters) cfg.spotted?.(m.kind, m.id);
        battle.nova();
      }
      burst(hero.x, hero.y - 84, 48, 'glint', '#fffad3');
      return true;
    }
    setBattle();
    function nextBoss() {
      const next = cfg.won();
      if (!running || !next) return;
      Object.assign(cfg, next);
      equipment = next.combat;
      Object.assign(hero, { x: 0, y: floor.y, on: floor, dir: 1, dx: 0, dy: 0, flying: false, jumps: 0,
        landSpeed: 0, turn: 0, bounce: 0 });
      const heldAttack = keys.attack;
      clearControls();
      keys.attack = heldAttack;
      keys.auto = next.auto;
      winning = 0;
      setBattle();
      burst(hero.x, hero.y - 68, 24, 'glint', '#a6ffff');
    }

    function posCamera() {
      if (arena) {
        // 竖屏也要看得见两侧的预告圈，每侧留出 130 的间距和 46 的半径。
        const center = clamp((focus + 370) * 0.5, 200, 430);
        camera = clamp(center - tw * 0.5, focus + 202 - tw, focus - 202);
      } else {
        const normal = focus - clamp(0.235 * tw, 133, 365);
        const scene = fork || departure;
        if (!scene) camera = normal;
        else {
          // 最后几步镜头停在岔口，角色跑向门。通过后平滑归位，触屏按钮不会追着手指跑。
          const blend = fork ? 0 : clamp(scene.after / 0.82, 0, 1);
          camera = normal - max(0, normal - (scene.x - tw * 0.68)) * (1 - blend * blend * (3 - 2 * blend));
        }
      }
    }
    function resize() {
      if (!running) return;
      const w = canvas.clientWidth || window.innerWidth,
        h = canvas.clientHeight || window.innerHeight;
      const density = min(devicePixelRatio || 1, 2.25, 3500 / max(w, h));
      canvas.width = Math.round(w * density);
      canvas.height = Math.round(h * density);
      zoom = min(canvas.width / (arena ? 804 : 550), canvas.height / 720);
      tw = canvas.width / zoom;
      th = canvas.height / zoom;
      lift = 0.6 * (th - 720);
      posCamera();
      draw();
    }

    function burst(x, y, n, kind, color) {
      if (reduced && kind !== 'glint') return;
      for (let j = 0; j < (reduced ? 2 : n); j++) {
        const angle = Math.random() * TAU;
        const kick = (n > 1 ? 95 : 21) * (0.4 + Math.random() * 1.5);
        const life = 0.34 + Math.random() * 0.29;
        particles.push({
          x,
          y,
          dx: cos(angle) * kick,
          dy: sin(angle) * kick - 48,
          age: 0,
          life,
          size: 5 + Math.random() * 7,
          angle,
          kind,
          color,
        });
      }
    }
    function jump(assisted = false) {
      const liftOff = !!hero.on || coyote > 0;
      // 空中点几次都可以。接近上沿或刚起跳时，交给输入缓冲等到能再起跳的一帧。
      if (!liftOff && (hero.y < 252 || hero.dy < -512)) return;
      hero.jumps = liftOff ? 1 : hero.jumps + 1;
      hero.on = null;
      hero.flying = false;
      hero.dy = liftOff ? -624 : -554;
      // 滑到跳键就松手也算连招，尤其是提前按键、实际起跳要等落地的情况。
      const combo = keys.attack || (jumpTimer > 0 && attackAtPress);
      jumpTimer = coyote = 0;
      hold = assisted ? 0 : 0.2;
      cfg.onJump?.(combo);
      burst(hero.x, hero.y - 4, 7, liftOff ? 'puff' : 'glint', '#fff8ae');
      cfg.sound(liftOff ? 'jump' : 'spring');
    }

    function queueJump() {
      jumpTimer = cfg.controls?.large ? 0.15 : 0.135;
      attackAtPress = keys.attack;
    }
    // 快落地时，提前按键应在落地后完整起跳。脚下是沟则立刻接着跳。
    function landingSoon(gravity, to, accel) {
      if (!cfg.controls?.large || hero.on || hero.dy <= 0 || coyote > 0) return false;
      const { x, y, dx, dy } = hero;
      return platforms.some(tile => {
        const gap = tile.y - y;
        if (gap < 0 || gap > jumpTimer * (dy + gravity * (jumpTimer + step) / 2)) return false;
        const time = (Math.sqrt(dy * dy + 2 * gravity * gap) - dy) / gravity;
        const accelerating = min(time, abs(to - dx) / accel);
        const landingX = x + to * time + (dx - to) * accelerating / 2;
        return landingX >= tile.x - 6 && landingX <= tile.end + 6;
      });
    }

    function coach() {
      if (!lessons.length) return;
      let next = '';
      if (!index && !keys.auto && !pending && !lost) {
        const tile = hero.on || lastFloor;
        if (tile.rescue) next = 'rescue';
        else if (tile !== road.landing && tile.end - hero.x < 184) next = 'jump';
        else if (tile === road.tile) next = 'right';
        else if (battle?.state().monsters.some((m) => m.tile === tile)) next = 'attack';
        else next = 'go';
      }
      if (next === lesson) return;
      lesson = next;
      cfg.coach?.(next);
    }

    // 发现新伙伴时，等六六站稳，优先让出画面给动作提示和宝箱。
    let lastSafe;
    function updateSafeSpot() {
      if (!cfg.safeSpot || arena) return;
      const state = battle?.state();
      const safe = !!(
        hero.on && !hero.on.rescue && !lesson && !paused && !pending && !lost && !fork && !departure &&
        hero.x > hero.on.x + 42 && hero.x < hero.on.end - 108 && hero.x < road.gate - gateReach - 110 &&
        !state?.hurt && !state?.shots.some((shot) => shot.enemy) &&
        !state?.monsters.some((m) => m.phase === 'warn' || m.phase === 'attack')
      );
      if (safe === lastSafe) return;
      lastSafe = safe;
      cfg.safeSpot(safe);
    }

    function catchOnCloud() {
      if (!lessons.length || index) return false;
      const cloud = lessons.reduce((a, b) => (abs(a.center - hero.x) < abs(b.center - hero.x) ? a : b));
      if (hero.y < cloud.y) return false;
      rescuedAt = t;
      target = null;
      Object.assign(hero, { on: cloud, x: cloud.center, y: cloud.y, dx: 0, dy: 0, jumps: 0, flying: false });
      cfg.sound('spring');
      burst(cloud.center, cloud.y, 11, 'glint', '#fff29e');
      return true;
    }

    // 岔道从原来的宝箱位置开始，重新打开时也回到这条线，给足看题时间。
    // 跑道只接收进入后的主动选择，跨沟时一直按着的跳跃键不会代替孩子答题。
    function beginFork() {
      const slot = cfg.rainbows[index];
      fork = {
        slot, x: road.gate - gateReach, y: road.landing.y,
        lane: -1, age: 0, after: -1, guideTime: 0, rise: 0, settle: 0, held: false,
      };
      lastFloor = road.landing;
      lastX = road.forkStart;
      target = null;
      coyote = jumpTimer = 0;
      hero.dir = 1;
      hero.flying = false;
      // 不击杀残留怪，不触发金币、经验或击败记录。
      if (battle) {
        const s = battle.state();
        s.shots.length = s.monsters.length = 0;
        s.chill = s.cast = s.hurt = s.invincible = 0;
        s.melee = s.kick = null;
        hitStop = shake = 0;
        painter.reset();
      }
      cfg.onFork?.(index);
      if (slot.guide) guideLane();
    }
    function forkHold(hold) {
      if (!fork) return;
      fork.held = !!hold;
      if (fork.held) fork.age = max(fork.age, 0.3);
    }
    function pickLane(lane) {
      if (!fork || !running || paused || fork.held || (lane !== 0 && lane !== 1)) return false;
      if (fork.slot.guide && lane !== fork.slot.correct) return false;
      if (fork.lane !== lane) {
        fork.lane = lane;
        fork.settle = 0.3;
        cfg.laneChange?.(lane);
      }
      return true;
    }
    function guideLane() {
      if (!fork || !running || paused) return false;
      fork.held = false;
      fork.slot.guide = true;
      pickLane(fork.slot.correct);
      fork.settle = reduced ? 0.32 : 0.9;
      return true;
    }
    function rainbowBoost(shield) {
      rush = 3;
      grantShield = !!shield;
      for (let i = 0; i < rainbow.length; i++) burst(hero.x, hero.y - 70, 7, 'glint', rainbow[i]);
      if (!reduced) for (let i = 0; i < 5; i++) {
        particles.push({
          kind: 'star', x: hero.x + 128 + i * 68, y: hero.y - 82 - 59 * sin(i * PI / 4),
          age: 0, life: 0.45 + 0.15 * i,
        });
      }
    }
    function forkState(time) {
      const f = fork || departure;
      if (!f) return;
      // 远处的门先在前方预告。镜头赶上后，门牌和角色共同使用同一组世界坐标。
      const x = min(f.x, camera + tw * 0.68);
      if (fork && cfg.forkTargets && (f.width !== tw || f.height !== th)) {
        f.width = tw;
        f.height = th;
        // 包住左右翼尖、手势和门顶，两个热区在中线相接。最窄视口宽 550，右边仍有余量。
        cfg.forkTargets([255, 75].map(offset => ({
          x: (x - camera) / tw, y: (f.y - offset + lift) / th, w: 336 / tw, h: 180 / th,
        })));
      }
      return {
        ...f.slot, art, x, y: f.y, camera, tw, th, lift, time, reduced, hero,
        age: f.age, lane: f.lane, guideTime: f.guideTime, after: f.after,
      };
    }
    function stepFork(dt) {
      const f = fork, p = hero;
      f.age += dt;
      if (f.held) return;
      if (f.slot.guide) f.guideTime += dt;
      f.settle = max(0, f.settle - dt);
      // 跑到桥头平滑刹停，等明确选门。自动前进、飞行和反复跳跃都不算答案。
      const waiting = f.lane < 0;
      const end = waiting ? f.x - bridgeWait : f.x;
      const remaining = max(0, end - p.x);
      const pace = runway / f.slot.seconds * (f.slot.slow ? 0.7 : 1);
      const speed = waiting ? min(pace, Math.sqrt(2 * 1260 * remaining)) : min(846, 370 + remaining * 0.8);
      p.dx = min(approach(p.dx, speed, 1260 * dt), remaining / (f.settle + dt));
      p.x = min(end, p.x + p.dx * dt);
      p.stride += p.dx * dt * 0.021;
      f.rise = approach(f.rise, f.lane === 0 ? 1 : 0, dt / 0.28);
      const rel = p.x - min(f.x, camera + tw * 0.68);
      const upper = window.SproutGateArt?.upper?.(rel) ?? -180;
      const y = f.y + upper * f.rise * f.rise * (3 - 2 * f.rise);
      if (!p.on) {
        p.dy += dt * 1248;
        // 即便在抵达门口前刚好又跳起来，也让双脚顺着所选的路落稳。
        p.y = max(242, p.y + dt * p.dy, y - (f.x - p.x));
      }
      if (p.on || p.y >= y || f.x - p.x < 4) {
        p.on = road.landing;
        p.y = y;
        p.dy = p.jumps = 0;
      }
      trackHero(dt);
    }
    function passFork() {
      departure = fork;
      fork = null;
      departure.after = 0;
      const hit = departure.lane === departure.slot.correct;
      departure.cannon = hit && departure.slot.special === 'cannon';
      departure.duration = departure.cannon ? 1.16 : 0.49;
      cfg.gate(index, departure.lane);
    }
    // 两条路先合流到安全处再交回操作，弹射炮则直接送到第一个缺口对岸。
    function stepExit(dt) {
      const f = departure, p = hero;
      const progress = min(1, f.after / f.duration);
      const end = f.cannon ? platforms[platforms.indexOf(road.tile) + 1] : road.tile;
      const x = f.cannon ? end.x + 90 : f.x + 190;
      const high = f.lane === 0;
      p.dx = (x - f.x) / f.duration;
      p.x = f.x + (x - f.x) * progress;
      if (f.cannon) {
        const from = f.y - (high ? 180 : 0);
        const height = high ? 139 : 237;
        p.y = from + (end.y - from) * progress - 4 * height * progress * (1 - progress);
        p.dy = (end.y - from - 4 * height * (1 - progress * 2)) / f.duration;
        p.on = null;
      } else {
        p.stride += p.dx * dt * 0.021;
        p.y = f.y + (high ? window.SproutGateArt?.upper?.(p.x - f.x) || 0 : 0);
      }
      if (progress >= 1) {
        lastX = p.x;
        lastFloor = p.on = end;
        p.y = end.y;
        p.landSpeed = p.dy;
        p.dy = 0;
        p.bounce = 1;
      }
      trackHero(dt);
    }
    function stepHero(dt) {
      const p = hero;
      const chilled = p.on && !keys.auto && battle?.state().chill > 0;
      const speed = (rush > 0 ? 435 : power === 'rainbow' ? 398 : 335) * (chilled ? 0.7 : 1);
      p.idle =
        !arena && p.on && abs(p.dx) < 5 && !keys.attack && !keys.jump && !keys.auto ? (p.idle || 0) + dt : 0;
      const manual = Number(keys.right) - Number(keys.left);
      // 云托到岸边的高度后等孩子自己按跳，不用同时按两个键。
      if (p.on?.rescue) {
        const cloud = p.on;
        const rise = reduced ? 1 : min(1, (t - rescuedAt) / 0.55);
        p.y = cloud.y = max(cloud.left.y, cloud.right.y) + 71 - 61 * rise * (2 - rise);
        if (jumpTimer > 0 || keys.auto || target !== null || manual < 0) {
          if (!keys.auto && !manual && target === null) target = cloud.right.x + 120;
          jump(true);
          cloud.y = max(cloud.left.y, cloud.right.y) + 71;
        }
      }
      // 第一次教学可以先松开方向，再单手点跳跃。仍然允许自由控制方向。
      if (
        lessons.length &&
        !index &&
        jumpTimer > 0 &&
        p.on &&
        p.on.end - p.x < 184 &&
        !keys.auto &&
        !manual &&
        target === null
      ) {
        const gap = lessons.find((cloud) => cloud.left === p.on);
        if (gap) target = gap.right.x + 120;
      }
      const driving = (!arena && keys.auto) || target !== null;
      const goal = keys.auto && !arena ? road.gate : target;
      const dir = p.on?.rescue ? 0 : manual || (driving ? Math.sign(goal - p.x) : 0);
      const air = !p.on;
      const accel = air ? 1940 : 3100;
      let to = dir * speed;
      if (!manual && driving && !keys.auto) {
        to = dir * min(speed, abs(goal - p.x) * 9);
        if (abs(goal - p.x) < 3) {
          target = null;
          to = 0;
        }
      }
      if (p.on && !manual && driving && dir) {
        const near = dir > 0 ? p.on.end - p.x : p.x - p.on.x;
        const leave = dir > 0 ? goal > p.on.end : goal < p.on.x;
        if (leave && near < 58) jump(true);
      }
      // 月球的手动跳跃更轻，自动带路沿用已验证的落点。
      const gravity = island === 8 && !arena && !driving ? 1070 : 1248;
      const waitForGround = jumpTimer > 0 && landingSoon(gravity, to, accel);
      if (jumpTimer > 0) {
        if (!waitForGround) jump();
        jumpTimer = max(0, jumpTimer - dt);
      }
      if (p.on) {
        p.y = p.on.y;
        coyote = cfg.controls?.large ? 0.18 : 0.115;
      } else coyote = max(0, coyote - dt);
      p.dx = approach(p.dx, to, accel * dt);
      if (arena && p.on && battle?.state().cage && !keys.attack) p.dx = 0;
      if (dir && dir !== p.dir) {
        p.dir = dir;
        if (!reduced && p.on) p.turn = .12;
      }
      p.x = clamp(p.x + p.dx * dt, road.start - 116, road.gate);
      if (p.on && (p.x < p.on.x - 6 || p.x > p.on.end + 6)) {
        p.on = null;
        p.jumps = 1;
      }
      if (!p.on) {
        const y = p.y;
        p.flying = p.dy > 0 && keys.jump && hold <= 0 && !waitForGround;
        hold -= dt;
        p.dy = min(p.dy + dt * gravity, p.flying ? (wing() ? 84 : 182) : 980);
        p.y += p.dy * dt;
        if (p.y < 242) {
          p.y = 242;
          p.dy = max(0, p.dy);
        }
        if (p.dy >= 0) {
          const tile = platforms.find((b) => p.x >= b.x - 6 && p.x <= b.end + 6 && y <= b.y + 1.2 && p.y >= b.y);
          if (tile) {
            p.landSpeed = p.dy;
            p.on = tile;
            p.y = tile.y;
            p.bounce = 1;
            p.jumps = p.dy = 0;
            p.flying = false;
            if (!reduced) footfall(p, tile);
          } else if (p.flying && !arena && !keys.auto && p.y >= 520 &&
                     !platforms.some(b => p.x >= b.x - 6 && p.x <= b.end + 6 && p.y <= b.y)) {
            // 按住跳跃滑过缺口时，在低于常规草地后补跳。脚下有落点就正常降落。
            jump();
          } else if (p.y > 547 && catchOnCloud()) {
            p.bounce = 1;
          } else if (p.y > 644) {
            lose('fall');
            return;
          }
        }
      } else {
        p.stride += abs(p.dx) * dt * 0.021;
      }
      // Mid-jump saves resume from the last grounded position, not above a gap.
      if (p.on && !p.on.rescue) {
        lastFloor = p.on;
        lastX = p.x;
      }
      p.bounce = max(0, p.bounce - dt * 5);
      trackHero(dt);
    }
    function trackHero(dt) {
      focus += (hero.x - focus) * (1 - Math.exp(-dt * (reduced ? 42 : 11)));
      posCamera();
      const frac = arena ? 0.5 : clamp(focus / end, 0, 1);
      if (abs(frac - prevScroll) > 0.0001) {
        cfg.scroll(frac);
        prevScroll = frac;
      }
    }

    function stars() {
      for (const star of road.stars) {
        if (taken.has(star.id)) continue;
        const delta = hero.x - star.x,
          rise = hero.y - 72 - (star.ground.y + star.y);
        const reach = magnet() ? 270 : 76;
        if (Math.hypot(delta, rise) < reach) {
          taken.add(star.id);
          cfg.pickup(star.id);
          cfg.sound('star');
          burst(star.x, star.ground.y + star.y, 12, 'glint', '#ffe456');
          if (!reduced) {
            particles.push({ kind: 'star', x: star.x, y: star.ground.y + star.y, life: 0.28, age: 0 });
          }
        }
      }
      if (hero.x >= road.gate - gateReach) {
        if (road.forkStart && (!fork || fork.lane < 0)) return;
        pending = true;
        // A flying player can touch the chest before landing. Store the same
        // foothold used when restoring a pending question.
        lastFloor = road.landing;
        lastX = road.gate - gateReach;
        cfg.sound('portal');
        if (fork) passFork();
        else cfg.gate(index);
        // 自动开启的宝箱会同步进入下一段。保留孩子正按着的方向、跳跃和攻击。
        if (pending) {
          clearControls();
          hero.dx = 0;
        }
      }
    }

    function effects(dt) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const a = particles[i];
        a.age += dt;
        if (a.age >= a.life) {
          particles.splice(i, 1);
          continue;
        }
        if (a.kind === 'star') continue;
        a.x += a.dx * dt;
        a.y += a.dy * dt;
        if (a.kind !== 'puff') a.dy += dt * (a.kind === 'drop' ? 660 : 105);
        a.angle += dt * 3;
      }
      if (reduced) return;
      if ((fx === 5 || power === 'rainbow' || rush > 0) && t > fxTimer) {
        fxTimer = t + 0.014;
        ribbon.unshift({ x: hero.x - 12 * hero.dir, y: hero.y - 63 });
        if (ribbon.length > 29) ribbon.pop();
      }
      if (!rush && fx !== 5 && power !== 'rainbow') ribbon.length = 0;
      if (abs(hero.dx) > 22 && t > dustTimer) {
        dustTimer = t + 0.065;
        if (fx && fx < 5) {
          burst(
            hero.x - 40 * hero.dir,
            hero.y - 40 - Math.random() * 50,
            1,
            ['', 'leaf', 'bubble', 'leaf', 'glint'][fx],
            trails[fx],
          );
        }
        if (magnet()) burst(hero.x, hero.y - 74, 1, 'glint', '#affff2');
      }
      if (t > sparkleTimer && power) {
        sparkleTimer = t + 0.125;
        burst(hero.x + sin(t * 30) * 60, hero.y - 72 + cos(t * 51) * 66, 1, 'glint', '#ffdc52');
      }
    }

    function footfall(p, tile) {
      const strength = clamp(p.landSpeed / 730, .12, 1);
      const water = !arena && (island === 3 || island === 4) && tile.kind !== 'cloud';
      const count = Math.round(2 + strength * 5);
      if (!water) burst(p.x, p.y - 2, count, 'puff');
      else {
        for (let i = 0; i < count; i++) {
          const side = i % 2 ? -1 : 1;
          particles.push({ kind: 'drop', angle: side * .4, x:p.x + side * 12, y:p.y,
            dx:side * (64 + i * 15), dy:-(58 + 110 * strength) * (1 - i / count * .5),
            life:.29 + .12 * strength, age:0, size:3 + strength * 2 });
        }
      }
    }

    // Rendering helpers operate in world coordinates.
    function dot(x, y, r, color, ry = r, angle = 0) {
      ctx.beginPath();
      ctx.ellipse(x, y, r, ry, angle, 0, TAU);
      ctx.fillStyle = color;
      ctx.fill();
    }
    function glow(x, y, radius, color) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, color);
      g.addColorStop(1, color.slice(0, 7) + '00');
      dot(x, y, radius, g);
    }
    function glint(x, y, s, color) {
      ctx.beginPath();
      ctx.moveTo(x, y - s);
      ctx.quadraticCurveTo(x + s * 0.05, y, x + s * 0.77, y);
      ctx.quadraticCurveTo(x + 0.05 * s, y, x, y + s);
      ctx.quadraticCurveTo(x - s * 0.05, y, x - s * 0.77, y);
      ctx.quadraticCurveTo(x - s * 0.05, y, x, y - s);
      ctx.fillStyle = color;
      ctx.fill();
    }
    function icon(asset, x, y, w, h = w) {
      ctx.drawImage(asset, x - w * 0.5, y - h * 0.5, w, h);
    }
    function shadow(x, y, r, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;
      dot(x, y, r, '#3751373b', r * 0.24);
      dot(x, y, r * 0.75, '#34291e43', r * 0.16);
      ctx.restore();
    }
    function tileArt(b) {
      const w = b.end - b.x,
        cloud = b.kind === 'cloud';
      const h = cloud ? clamp(w * 0.19, 67, 110) : clamp(w * 0.232, 103, 184);
      const y = b.y - h * (cloud ? 0.12 : 0.32);
      // 给长跑道分段铺地，避免将草叶和花朵横向拉长。
      const count = b.runway ? 3 : 1;
      for (let i = 0; i < count; i++)
        ctx.drawImage(turf[b.kind], b.x + w * i / count - 9, y, w / count + 18, h);
      if (!arena && !reduced) feel.grass(ctx, b, hero, island, t);
    }
    function schoolClouds() {
      if (!lessons.length || index || keys.auto || pending || lost) return;
      for (const cloud of lessons) {
        if (cloud.end < camera || cloud.x > camera + tw) continue;
        const x = cloud.center,
          y = cloud.y;
        icon(art.cloud, x, y + 22, cloud.end - cloud.x, 55);
        for (const side of [-1, 1]) {
          dot(x + 13 * side, y + 20, 3, '#2c5896', 5);
          dot(x + 23 * side, y + 26, 5.6, '#ffabb7', 3);
        }
        ctx.beginPath();
        ctx.arc(x, y + 23, 5, 0, PI);
        ctx.strokeStyle = '#2c5896';
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }
      const riding = hero.on?.rescue;
      if (!riding && (hero.on !== road.tile || hero.x > 156)) return;
      const cloud = riding ? hero.on : lessons[0];
      const x0 = riding ? cloud.center + 32 : cloud.left.end - 53;
      const x1 = cloud.right.x + 118;
      const y0 = riding ? cloud.y - 110 : cloud.left.y;
      const y1 = cloud.right.y - 116;
      const path = (f) => y0 + (y1 - y0) * f - 360 * f * (1 - f);
      if (riding) {
        for (let k = 1; k < 9; k++) {
          const f = k / 9,
            x = x0 + (x1 - x0) * f;
          dot(x, path(f), 6.3, '#257593');
          dot(x, path(f), 4.3, '#fff693');
        }
      }
      const f = !riding ? 0 : reduced ? 0.55 : clamp((t - rescuedAt - 0.25) / 1.05, 0, 1);
      const bunny = riding ? cfg.bunnyJump : cfg.bunnyIdle;
      if (bunny) icon(bunny, x0 + (x1 - x0) * f, path(f) - 47, (98 * bunny.width) / bunny.height, 98);
    }

    function scenery(time) {
      // One distant, slowly drifting landmark per island.
      const span = tw + 760;
      const islandX = camera + ((((tw * 0.81 + 380 - camera * 0.17) % span) + span) % span) - 380;
      const width = clamp(tw * 0.16, 140, 237);
      const topY = th * 0.29 - lift;
      ctx.save();
      const haze = ctx.createLinearGradient(0, 180 - lift, 0, th - lift);
      haze.addColorStop(0, '#dcfbff00');
      haze.addColorStop(0.44, '#d7faff45');
      haze.addColorStop(1, '#fef3ff00');
      ctx.fillStyle = haze;
      ctx.fillRect(camera, -lift, tw, th);
      ctx.globalAlpha = 0.81;
      icon(art.isle, islandX, topY + sin(time * 1.1) * 6, width, width);
      ctx.globalAlpha = 0.55;
      icon(art.cloud, islandX - width * 0.29, topY + width * 0.27, width * 0.52, width * 0.13);
      ctx.restore();
      for (let j = 0; j < 30; j++) {
        const x = (((j * 317 - camera * 0.47 - time * 26 + 20000) % (tw + 54)) + tw + 54) % (tw + 54);
        const y = (j * 139 + time * (22 + (j % 8)) + sin(j + time) * 22) % th;
        ctx.globalAlpha = 0.52 + sin(j * 17 + time * 3) * 0.3;
        if (j % 3 || island > 6) glint(camera + x, y - lift, 4 + (j % 7), j % 2 ? '#fffceb' : mote);
        else dot(camera + x, y - lift, 6, mote, 2.9, j + time * 2);
      }
      ctx.globalAlpha = 1;
    }
    function sign(x, y, time) {
      ctx.save();
      ctx.translate(x, y);
      const scale = clamp(tw / 940, 0.56, 1);
      ctx.scale(scale, scale);
      shadow(0, 0, 33, 0.7);
      ctx.rotate(-0.075);
      ctx.fillStyle = '#8a4f2e';
      ctx.fillRect(-8, -103, 16, 105);
      ctx.fillStyle = '#c5813b';
      ctx.fillRect(-5, -100, 7, 99);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (!index) {
        ctx.beginPath();
        ctx.moveTo(-43, -106);
        ctx.lineTo(26, -106);
        ctx.lineTo(54, -79);
        ctx.lineTo(26, -52);
        ctx.lineTo(-43, -52);
        ctx.closePath();
        const wood = ctx.createLinearGradient(0, -107, 0, -51);
        wood.addColorStop(0, '#ffed91');
        wood.addColorStop(0.15, '#eba153');
        wood.addColorStop(1, '#bd6e2a');
        ctx.fillStyle = wood;
        ctx.fill();
        ctx.strokeStyle = '#8a4a2e';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-17, -79);
        ctx.lineTo(27, -79);
        ctx.moveTo(13, -93);
        ctx.lineTo(27, -79);
        ctx.lineTo(13, -65);
        ctx.strokeStyle = '#fff7db';
        ctx.lineWidth = 8;
        ctx.stroke();
        dot(-33, -79, 3, '#874726');
      } else {
        dot(0, -110, 11, '#ffce32');
        const flutter = sin(time * 6) * 4;
        ctx.beginPath();
        ctx.moveTo(0, -96);
        ctx.bezierCurveTo(28, -106, 37, -86, 75, -96 + flutter);
        ctx.lineTo(59, -74 + flutter);
        ctx.lineTo(75, -51 + flutter);
        ctx.bezierCurveTo(39, -42, 23, -61, 0, -51);
        ctx.closePath();
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.strokeStyle = '#fff2d9';
        ctx.lineWidth = 3;
        ctx.stroke();
        icon(art.star, 27, -74, 27);
      }
      ctx.restore();
    }
    function treasure(x, y, time) {
      const cy = y - 56;
      shadow(x, y, 76, 1);
      glow(x, cy, 135, '#fff591');
      ctx.save();
      ctx.translate(x, cy);
      ctx.rotate(time * 0.36);
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-12, -119);
        ctx.lineTo(12, -119);
        ctx.fillStyle = '#fff9a24a';
        ctx.fill();
        ctx.rotate(TAU / 12);
      }
      ctx.restore();
      feel.chest(ctx, art.chest, x, cy - 2, x - hero.x, reduced);
      const bounce = sin(time * 3.2) * 6;
      ctx.save();
      ctx.translate(x, y - 173 + bounce);
      ctx.lineJoin = 'round';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#99611b';
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, TAU);
      ctx.stroke();
      dot(0, 0, 29, '#fff9df');
      dot(0, 0, 25, '#ffcb31');
      ctx.fillStyle = '#874918';
      ctx.font = '900 40px sans-serif';
      ctx.textAlign = 'center';
      if (cfg.advanced) icon(art[['heart', 'heart', 'book', 'heart', 'crown'][index]], 0, 0, 41, 41);
      else ctx.fillText('?', 0, 14);
      ctx.restore();
      glint(x - 65, y - 99 + bounce, 13, '#fff');
      glint(x + 74, y - 60 - bounce, 10, '#fffbd3');
    }
    function gems(time) {
      for (const star of road.stars) {
        if (taken.has(star.id) || star.x > camera + tw + 68 || star.x < camera - 68) continue;
        const phase = time * 3.6 + star.id * 1.5;
        const x = star.x,
          y = star.ground.y + star.y + sin(phase) * 5;
        const s = 54 + 2 * sin(phase * 0.6);
        glow(x, y, 49, '#fff180dd');
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(0.09 * cos(phase * 0.51));
        icon(art.star, 0, 0, s, s * 0.95);
        ctx.restore();
        glint(x - 21, y - 19, 6 + 4 * cos(phase), '#fffdec');
        glint(x + 24, y + 14, 4 - 3 * cos(phase), '#fff8cc');
      }
    }

    function costume(time) {
      const p = hero;
      if (ribbon.length > 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let j = 0; j < rainbow.length; j++) {
          ctx.strokeStyle = rainbow[j];
          const k = j * 6 - 15;
          for (let i = 1; i < ribbon.length; i++) {
            ctx.globalAlpha = 0.82 * (1 - i / ribbon.length);
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(ribbon[i - 1].x, ribbon[i - 1].y + k);
            ctx.lineTo(ribbon[i].x, ribbon[i].y + k);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
      if (!power) return;
      glow(p.x, p.y - 66, 116, power === 'wing' ? '#fff7a1dc' : '#61fff8e0');
      if (wing() && !hasWings()) {
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(p.x + side * 23, p.y - 58);
          ctx.scale(side, 1);
          ctx.rotate(-0.18 - 0.22 * sin(time * (p.on ? 6 : 12)));
          for (let j = 0; j < 3; j++) {
            ctx.beginPath();
            ctx.moveTo(0, 0);
            const w = 75 - j * 10,
              h = -45 + j * 23;
            ctx.quadraticCurveTo(17, h - 3, w, h);
            ctx.quadraticCurveTo(w - 6, h + 34, 10, 13);
            ctx.fillStyle = j ? '#effaff' : '#fffef3';
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.strokeStyle = j === 0 ? '#ffd375' : '#9cdadc';
            ctx.stroke();
          }
          ctx.restore();
        }
      }
      if (magnet()) {
        ctx.save();
        ctx.translate(p.x, p.y - 71);
        ctx.strokeStyle = '#b2fff7c9';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 86, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = '#ffffffd9';
        ctx.beginPath();
        ctx.arc(0, 0, 82, 3.42, 4.24);
        ctx.stroke();
        for (let j = 0; j < 3; j++) {
          const angle = time * 2 + (j * TAU) / 3;
          icon(art.gem, cos(angle) * 86, sin(angle) * 86, 19);
        }
        ctx.restore();
      }
    }

    function player(time, battleState) {
      const p = hero;
      if (cfg.buddy && !lost) {
        const { x, y, tilt } = starTrail(time, p, camera, tw, -lift, th - lift, 101, cfg.companion ? 161 : 118, fork || departure);
        glow(x, y, 39, '#ffff8fb8');
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(tilt);
        for (const side of [-1, 1]) {
          dot(side * 23, -5, 14, '#fff7c4', 6.7, -side * (0.4 + 0.38 * sin(time * 10)));
          dot(side * 20, 2, 10, '#fffdfa', 5, -side * 0.22);
        }
        if (cfg.buddyRank >= 2) {
          ctx.strokeStyle = '#fff49c';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, 0, 32, 26, time * 1.7, 0, TAU);
          ctx.stroke();
          for (const side of [-1, 1]) glint(side * 32 * cos(time * 2), side * 32 * sin(time * 2), 7, '#fffcc7');
        }
        icon(art.star, 0, 0, 45, 44);
        if (cfg.buddyRank >= 3) icon(art.crown, 0, -26, 32, 29);
        const eyeHeight = time % 3.26 > 3.1 ? 0.55 : 3.3;
        for (const side of [-1, 1]) {
          dot(2 + side * 6, 1, 1.95, '#6a350c', eyeHeight);
          dot(2 + side * 9, 5, 3.2, '#ff9d65', 1.7);
        }
        ctx.beginPath();
        ctx.arc(2, 4, 2.2, 0, PI);
        ctx.strokeStyle = '#a44b17';
        ctx.lineWidth = 1.65;
        ctx.stroke();
        ctx.restore();
      }
      const ground = p.on || platforms.find((b) => p.x >= b.x && p.x <= b.end && p.y <= b.y);
      if (ground) shadow(p.x, ground.y + 1, 51, clamp(1 - (ground.y - p.y) / 300, 0.2, 0.94));
      if (!lost) costume(time);
      ctx.save();
      if (!reduced && !lost && battleState?.invincible > 0 && !battleState.hurt) {
        ctx.globalAlpha = 0.75 + 0.2 * cos(t * 16);
      }
      const melee = lost ? null : battleState?.melee, kick = lost ? null : battleState?.kick;
      const poseHero = (melee || kick || battleState?.cast > 0) && !lost
        ? { ...p, dir: melee?.dir ?? kick?.dir ?? battleState.dir } : p;
      window.SproutMotion.draw(ctx, art, poseHero, {
        time,
        reduced,
        custom: cfg.custom,
        kid: cfg.kid,
        form: cfg.form || '',
        hat: cfg.hat,
        shield: battleState?.shield,
        cheering: !!winning && (reduced || winning >= .18),
        cheerAge: max(0, winning - .18),
        cheerDuration: .55,
        arena,
        wing: wing(),
        melee,
        kick,
        cast: lost ? 0 : battleState?.cast || 0,
        strideDir: p.dir,
        attack: lost ? 0 : min(1, (battleState?.cast || 0) / 0.24),
        hurt: min(1, (battleState?.hurt || 0) / 0.28),
        fall: min(1, fadeTime / 0.65),
        gear: battleState?.gear || 0,
      });
      ctx.restore();
      if (cfg.companion && art[cfg.companion] && !lost && !fork?.slot.guide) {
        // 围巾会随着动作向后扬起。把伙伴留在独立的侧翼，窄屏或靠边时换到空旷的一侧。
        const gap = cfg.buddy ? 160 : cfg.kid && !cfg.custom ? 142 : 119;
        const { x, y, side, tilt } = petTrail(time, p, camera, tw, -lift, th - lift, gap, 58, fork || departure);
        const prince = cfg.companion === 'prince';
        const size = prince ? 78 : cfg.companion === 'jr' ? 76 : ['rex','drake','griffin','king','cub'].includes(cfg.companion) ? 69 : 53;
        const friend = cfg.friend?.pose(cfg.companion,(x-camera)/tw,(y+lift)/th,size/tw);
        // 跟着第一枚金币起跳，借用每只伙伴自己的欢呼动作，不触发对白或打断点读。
        const victory = reduced ? 0 : clamp((winning - .31) / .49, 0, 1);
        const joy = sin(PI * victory);
        const hop = victory ? 0 : !reduced && friend?.age < .42 ? sin(friend.age/.42*PI) : 0;
        const running = !reduced && !winning && Math.abs(p.dx) > 20;
        const jrBounce = !reduced && cfg.companion === 'jr' ? Math.abs(sin(time * (running ? 8.2 : 5.2))) * (running ? 8 : 3) : 0;
        ctx.save();
        glow(x, y, 40, cfg.companion === 'jr' ? '#ffcf7099' : '#fef6aa99');
        if (!reduced && cfg.companion === 'jr') {
          for (let k = 0; k < 2; k++) {
            const phase = (time * 2.4 + k * .5) % 1;
            const sx = x - side * (22 + phase * 26);
            const sy = y + 8 - phase * 18 + sin(phase * 8 + k) * 4;
            ctx.globalAlpha = (1 - phase) * .72;
            ctx.fillStyle = k ? '#ffe66d' : '#ff6f3c';
            ctx.beginPath();
            ctx.arc(sx, sy, 5.2 * (1 - phase * .5), 0, TAU);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        ctx.translate(x,y - 15*hop - jrBounce - 29*joy);
        ctx.rotate(tilt + hop*.08 + (!reduced && cfg.companion === 'jr' ? sin(time * (running ? 8.2 : 5.2)) * .055 + (running ? side * .06 : 0) : 0));
        ctx.scale(prince ? -side : side,1);
        if (victory) {
          ctx.scale(1 + .09 * joy, 1 + .09 * joy);
          glint(-size * .6, -size * .28 - joy * 11, 12 * joy, '#fff6ab');
          glint(size * .58, -joy * 14, 9 * joy, '#fff');
        }
        const image = art[cfg.companion];
        if (friend && window.SproutPetFace) {
          const pose = victory ? { ...friend, mood:'cheer', action:'cheer', age:1.4 * victory, mouth:.56 * joy, accent:joy } : friend;
          window.SproutPetFace.draw(ctx,image,cfg.companion,size,
            {...pose,time,running,reduced});
          if (friend.bonded) {
            for (let i=0; i<3; i++) {
              const angle = time*1.55 + i*TAU/3;
              glint(cos(angle)*size*.64, sin(angle)*size*.48, 5 + sin(angle*2), '#ffffbc');
            }
          }
        } else icon(image,0,0,size,size*image.height/image.width);
        icon(art.heart || art.star,-3,-size*.55 - 8*hop,18+10*hop,18+10*hop);
        ctx.restore();
      } else cfg.friend?.hide();
    }

    function paintEffects() {
      for (const a of particles) {
        const f = a.age / a.life;
        ctx.globalAlpha = 1 - f * f;
        if (a.kind === 'star') {
          const u = TWEEN.Easing.Quadratic.InOut(f);
          icon(art.star, a.x + (hero.x - a.x) * u, a.y + (hero.y - 72 - a.y) * u - 34 * sin(f * PI), 39 * (1 - u));
        } else if (a.kind === 'drop') {
          dot(a.x, a.y, a.size * .73, '#7deafa', a.size * 1.35, a.angle);
          dot(a.x - 1, a.y - 1, 1.6, '#fff');
        } else if (a.kind === 'bubble') {
          dot(a.x, a.y, a.size, '#61d6fc7c');
          ctx.strokeStyle = '#dcfcff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          dot(a.x - 3, a.y - 3, a.size * 0.21, '#fff');
        } else if (a.kind === 'leaf') {
          dot(a.x, a.y, a.size, a.color, a.size * 0.54, a.angle);
        } else if (a.kind === 'puff') {
          dot(a.x, a.y, a.size * (1 + f), '#fffef4ac');
        } else {
          glint(a.x, a.y, a.size * (1.4 - f), a.color);
          glint(a.x, a.y, a.size * 0.5, '#fff');
        }
      }
      ctx.globalAlpha = 1;
    }

    // 晴空海岸的最后一段可以远眺刚铺好的四块星桥。蓝白浮雕固定在桥面上，
    // 不使用路上会晃动的金色星星，也不加入可采集物或碰撞列表。
    function distantBridge(time) {
      const progress = clamp((focus - road.start) / (road.gate - road.start), 0, 1);
      const wide = tw >= 1000;
      const x = camera + tw * (wide ? 0.36 - 0.06 * progress : 0.59 - 0.23 * progress);
      const y = (wide ? 135 : 178) - lift * 0.54 + 4 * sin(time);
      ctx.save();
      ctx.translate(x, y);
      if (wide && tw < 1360) ctx.scale(0.84, 0.84);
      ctx.globalAlpha = 0.88;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        icon(art.cloud, 159 * side, 26, 108, 32);
        ctx.strokeStyle = '#236e96';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(140 * side, 24);
        ctx.lineTo(140 * side, -33);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(140 * side, -32);
        ctx.lineTo(169 * side, -25);
        ctx.lineTo(140 * side, -15);
        ctx.fillStyle = '#ff754e';
        ctx.fill();
        dot(140 * side, -34, 5, '#fff7bc');
      }
      ctx.beginPath();
      ctx.moveTo(-140, -14);
      ctx.quadraticCurveTo(0, 19, 140, -14);
      ctx.strokeStyle = '#226b89';
      ctx.lineWidth = 3;
      ctx.stroke();
      for (const c of [-102, -34, 34, 102]) {
        const top = abs(c) > 50 ? 1 : 9;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(c - 32, top, 64, 26, 7);
        else ctx.rect(c - 32, top, 64, 26);
        ctx.fillStyle = '#277fa2';
        ctx.strokeStyle = '#e5ffff';
        ctx.lineWidth = 2;
        ctx.fill();
        ctx.stroke();
        for (const offset of [-19, 0, 19]) {
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const angle = (i * TAU) / 10 - PI / 2;
            const r = i % 2 ? 4.4 : 8.8;
            ctx.lineTo(c + offset + r * cos(angle), top + 13 + r * sin(angle));
          }
          ctx.fillStyle = '#e9ffff';
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 三颗新星追随第一招的锁定点。暂停时静止，首领收招后永久熄灭。
    function bridgeBeam(time) {
      const leader = battle?.state().monsters[0];
      if (!leader) return;
      const x = leader.aimX ?? hero.x;
      const y = floor.y;
      const ready = leader.phase !== 'patrol';
      const locked = leader.cue === 'jump' || leader.phase === 'attack';
      ctx.save();
      if (ready) {
        const size = 91 + sin(time * 12) * 4;
        ctx.fillStyle = locked ? '#ff81284d' : '#ffe0704d';
        ctx.strokeStyle = locked ? '#ffad23' : '#fff195';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.ellipse(x, y + 2, size, 17, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      }
      for (let i = 0; i < 3; i++) {
        const f = reduced || ready ? 1 : clamp(leader.progress * 1.25 - i * 0.115, 0, 1);
        const endX = x + (i - 1) * 86;
        const startX = x - 160 + i * 58;
        const endY = y + (i === 1 ? 23 : -14);
        const px = startX + (endX - startX) * f;
        const py = endY - (1 - f * f) * 244 - 53 * sin(PI * f) + 3 * sin(9 * time + i * PI);
        glow(px, py, 52, '#fffcaada');
        icon(art.star, px, py, i === 1 ? 33 : 39);
        if (f < 1) glint(px - 10, py - 26, 10, '#fffec1');
      }
      ctx.restore();
    }
    function draw() {
      if (!running) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(zoom, 0, 0, zoom, -camera * zoom, lift * zoom);
      const time = reduced ? 0 : t;
      if (ambience) ambience.back(time, camera, tw, th, lift);
      else scenery(time);
      if (!arena && !cfg.advanced && cfg.repaired?.()) {
        window.SproutBreeze.landmark(ctx, island, camera, tw, time, stage, index, cfg.lastPath?.());
      }
      if (shake > 0) {
        const power = (shake / .125) ** 2 * cos((.125 - shake) * 106);
        ctx.translate(impulseX * power, impulseY * power);
      }
      if (!arena && island === 3 && stage === 1 && index === 4) distantBridge(time);
      if (arena) {
        if (cfg.royal) window.SproutRoyals.court(ctx, cfg.royal, time, camera, tw, lift);
        const chief = battle?.state().monsters[0]?.chief;
        if (chief) window.ChiefFX.court(ctx, chief, time, camera, tw, lift);
        for (let i = -2; i <= 3; i++) {
          const x = i * 496;
          tileArt({ x, end: x + 500, kind: i % 2 ? 'ground' : 'meadow', y: 505 });
        }
      } else
        for (const b of platforms) {
          if (b.end >= camera - 10 && b.x < camera + tw + 10) tileArt(b);
        }
      if (!arena && road.start - 70 > camera) sign(road.start - clamp(0.154 * tw, 94, 138), road.tile.y, time);
      if (!arena && !road.forkStart && road.gate <= camera + tw + 130) treasure(road.gate, road.landing.y, time);
      schoolClouds();
      gems(time);
      const state = battle?.state();
      const visible = state && (window.createBattle.pose?.(state, winning, reduced) || state);
      if (winning) painter?.ending?.(time);
      else if (state) painter.world(state, time, camera, tw, platforms);
      if (arena && cfg.bridgeLight && !winning && !lost) bridgeBeam(time);
      const scene = forkState(time);
      if (scene) {
        window.SproutGateArt?.draw(ctx, scene);
        ctx.save();
        window.SproutGateArt?.passenger?.(ctx, scene);
      }
      player(time, visible);
      if (scene) ctx.restore();
      if (scene) window.SproutGateArt?.front(ctx, scene);
      if (visible) painter.front(visible, time, hero, lost);
      paintEffects();
      ambience?.front(time, camera, tw, th, lift);
    }

    function animate(now) {
      frame = 0;
      if (!running || pending || paused) return;
      const lastHit = arena && keys.auto && cfg.myFinish?.() && battle?.state().monsters[0]?.cue === 'open';
      const rate = lastHit ? 0.4 : rehearsal?.watch ? 0.5 : slowing() ? 0.75 : 1;
      if (last !== null) elapsed += clamp((now - last) / 1000, 0, 0.12) * rate;
      last = now;
      while (elapsed >= step && running && !paused && !pending) {
        elapsed -= step;
        shake = max(0, shake - step);
        // 临时停住攻防双方，动作输入仍然由正常的按键缓冲接收。
        if (hitStop > 1e-8) {
          hitStop = max(0, hitStop - step);
          continue;
        }
        t += step;
        hero.turn = max(0, hero.turn - step);
        if (winning) {
          const coinsAt = window.Charms.coinsAt;
          if (!reduced && winning < coinsAt && winning + step >= coinsAt) cfg.sound('bossCoins');
          winning += step;
          // 胜负已定，停下战斗判定。空中取胜时先落回地面，避免庆祝时浮在半空。
          if (!hero.on) {
            hero.dy = max(0, hero.dy) + 2800 * step;
            hero.y = min(floor.y, hero.y + hero.dy * step);
            if (hero.y >= floor.y) {
              hero.on = floor;
              hero.dy = 0;
              hero.flying = false;
            }
          }
          painter.tick(step);
          effects(step);
          if (winning >= (reduced ? 0.23 : 0.83)) {
            nextBoss();
          }
          continue;
        }
        if (lost) {
          fadeTime += step;
          if (!reduced && lost === 'fall') hero.y += (480 + fadeTime * 880) * step;
          effects(step);
          if (fadeTime >= (reduced ? 0.18 : 0.68)) {
            paused = true;
            cfg.gameOver?.(lost);
          }
          continue;
        }
        // 选错门的提示仍在桥头。光点归位前不推进下一段的敌人、飞弹和角色。
        const repair = departure?.slot.repair;
        if (repair) {
          repair.time -= step;
          if (repair.time > 0) continue;
          repair.end();
        }
        for (const tile of platforms) {
          if (tile.bob && !reduced) tile.y = tile.base + tile.bob * sin(t * 1.65 + tile.x);
        }
        rush = max(0, rush - step);
        if (departure) {
          departure.after += step;
          if (departure.after >= 1.5) departure = null;
        }
        if (fork) stepFork(step);
        else if (departure && departure.after - step < departure.duration) stepExit(step);
        else stepHero(step);
        if (lost) continue;
        if (!fork && hero.x >= road.forkStart) beginFork();
        if (battle && !fork) {
          if (cfg.form === 'rainbow' && cfg.drain?.(step)) dress('');
          if (arena && cfg.ward > 0) {
            cfg.ward = max(0, cfg.ward - step);
            cfg.protection?.(cfg.ward);
          }
          if (!arena && cfg.spotted) {
            for (const m of battle.state().monsters)
              if (!m.logged && (m.phase !== 'patrol' || m.x < camera + tw - 16)) {
                m.logged = true;
                cfg.spotted(m.kind, m.id);
              }
          }
          painter.tick(step);
          battle.update(step, keys.attack || attackBuffer > 0, keys.auto);
          attackBuffer = max(0, attackBuffer - step);
          if (lost) continue;
        }
        effects(step);
        if (!arena) stars();
      }
      coach();
      if (magnetStart !== null && !pending && !lost && !paused) {
        const passed = t - magnetStart;
        if (passed >= 1) cfg.giftStep?.(passed < 2.1 ? 'magic' : 'door');
        if (passed >= 2.1) magnetStart = null;
      }
      updateSafeSpot();
      draw();
      if (running && !paused && !pending && !frame) frame = requestAnimationFrame(animate);
    }
    function clearControls() {
      keys = pausedKeys();
      target = null;
      jumpTimer = attackBuffer = 0;
    }
    function sync() {
      last = null;
      elapsed = 0;
      if (!running || paused || pending) {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
      } else if (!frame) frame = requestAnimationFrame(animate);
    }
    function pause(value) {
      paused = !!value;
      if (paused) clearControls();
      updateSafeSpot();
      sync();
    }
    function key(code, down) {
      if (!running || paused || pending || lost || (winning && code !== 'attack') || !(code in keys)) return;
      if (down && (code === 'left' || code === 'right' || code === 'auto')) target = null;
      if (code === 'attack' && down && !keys.attack) attackBuffer = 0.07;
      if (code === 'jump' && down && !keys.jump && !fork) queueJump();
      keys[code] = !!down;
      if (code === 'auto') showSpeed();
    }
    function walkTo(fraction) {
      if (!running || paused || pending || lost || winning || fork) return;
      const x = clamp(camera + tw * fraction, road.start - 104, road.gate);
      if (abs(hero.x - x) < 53) {
        queueJump();
        return;
      }
      const b = x > hero.x ? platforms.find((b) => b.end >= x) : [...platforms].reverse().find((b) => b.x <= x);
      if (b) target = clamp(x, b.x + 35, b.end - 35);
    }
    function advance(nextPower, buddy = cfg.buddy, nextEquipment, route, buddyRank = cfg.buddyRank) {
      if (!running || !pending || index === 4) return;
      pending = false;
      road = sections[++index];
      magnetStart = cfg.giftStep && index === 1 ? t : null;
      chooseRoute(route);
      lastFloor = road.tile;
      lastX = road.start;
      power = nextPower || '';
      cfg.buddy = buddy;
      cfg.buddyRank = buddyRank;
      if (nextEquipment) equipment = nextEquipment;
      if (equipment && grantShield) equipment = { ...equipment, rainShield: true };
      grantShield = false;
      setBattle();
      if (departure?.slot.repair && battle) {
        const s = battle.state();
        s.invincible = max(s.invincible, departure.duration + .4);
      }
      if (departure?.cannon) {
        if (battle) {
          const s = battle.state();
          s.invincible = max(s.invincible, departure.duration + 0.75);
          if (s.pickup) s.pickup.cannon = true;
        }
        cfg.sound('spring');
      }
      hero.dir = 1;
      ribbon.length = 0;
      burst(hero.x, hero.y - 66, 36, 'glint', '#fff280');
      cfg.sound('transform');
      sync();
    }
    function destroy() {
      if (!running) return;
      running = false;
      sync();
      observer?.disconnect();
      ambience?.destroy?.();
      window.removeEventListener('resize', resize);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    observer?.observe(canvas);
    window.addEventListener('resize', resize);
    resize();
    cfg.scroll(clamp(spawnX / end, 0, 1));
    sync();
    const arenaArt = arena ? { assets: art, kid: cfg.kid, custom: cfg.custom } : null;
    return {
      key,
      walkTo,
      pause,
      pickLane,
      guideLane,
      forkHold,
      rainbowBoost,
      advance,
      position,
      cycle,
      equip,
      destroy,
      arenaArt,
      dress,
      slowMotion,
      starMagic,
      targets: () => battle?.state().monsters.length,
    };
  }
  window.createField = createField;
})();
