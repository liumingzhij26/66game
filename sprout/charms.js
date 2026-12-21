// 画面、特效和装备说明。碰撞范围、出招时机和伤害在 battle.js 里处理。
(() => {
  'use strict';
  const { PI, min, max, cos, sin, abs } = Math,
    tau = PI * 2;
  const coinsAt = .36;
  const classics = [
    ['星光魔杖', '连发星星，第三发是大星星', '#ffd44a'],
    ['翡翠风刃', '近战 · 贴身横扫前方小怪', '#35ecb7'],
    ['回旋飞星', '绕弯飞回来，来回能打两次', '#ed86ff'],
    ['烈焰火球', '抛出大火球，落下炸开一圈', '#ff8b2d'],
    ['冰晶球', '雪球越滚越大，撞上就冻住', '#56e2ff'],
  ].map(([name, tip, color], id) => ({ name, tip, color, icon: 'gear' + id }));
  const items = classics.concat(window.SproutForge?.items || []);
  const assets = [
    'hedgehog',
    'hedgehog2',
    'squirrel',
    'squirrel2',
    'owl',
    'owl2',
    'turtle',
    'frog',
    'bee',
    'ghost',
    'mushroom',
    'crab',
    'snowman',
    'dragon',
    'robot',
    'crown',
    'rex',
    'drake',
    'griffin',
    'gold',
    ...classics.map((i) => i.icon),
  ];
  const rank = (tier, id) => 1 + max(0, Math.floor((tier - (id < classics.length ? id : 0)) / 5));
  const glints = {
    fire: ['#fff36a', '#ff8f37'],
    ice: ['#bdffff', '#63e5ff'],
    thunder: ['#ffed5c', '#dfbdff'],
    rainbow: ['#ff6fba', '#ffe45e', '#59ffff'],
    super: ['#fffdda', '#ffbf34', '#fff95b'],
  };
  function createPainter(c, art, reduced) {
    const events = [];
    let left = -Infinity, right = Infinity;
    function stamp(name, x, y, w, h = w) {
      const a = art[name],
        scale = min(w / a.width, h / a.height);
      const sw = a.width * scale,
        sh = a.height * scale;
      c.drawImage(a, x - sw / 2, y - sh / 2, sw, sh);
    }
    function ellipse(x, y, r, h, fill, stroke, width = 2, angle = 0) {
      c.beginPath();
      c.ellipse(x, y, max(0.1, r), max(0.1, h), angle, 0, tau);
      if (fill) {
        c.fillStyle = fill;
        c.fill();
      }
      if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = width;
        c.stroke();
      }
    }
    function halo(x, y, r, color) {
      const fill = c.createRadialGradient(x, y, 1, x, y, r);
      fill.addColorStop(0, color + 'f4');
      fill.addColorStop(0.5, color + '7c');
      fill.addColorStop(1, color + '00');
      c.fillStyle = fill;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    function ray(x, y, r, angle, color, width) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + r * cos(angle), y + r * sin(angle));
      c.lineWidth = width;
      c.strokeStyle = color;
      c.lineCap = 'round';
      c.stroke();
    }
    function diamond(x, y, r, color, angle = 0) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.beginPath();
      c.moveTo(0, -r);
      c.lineTo(r * 0.23, -r * 0.22);
      c.lineTo(r * 0.8, 0);
      c.lineTo(r * 0.23, r * 0.22);
      c.lineTo(0, r);
      c.lineTo(-r * 0.23, r * 0.22);
      c.lineTo(-r * 0.8, 0);
      c.lineTo(-r * 0.23, -r * 0.22);
      c.closePath();
      c.fillStyle = color;
      c.fill();
      c.restore();
    }
    function text(value, x, y, size, color = '#fff8d3', stroke = '#81390c') {
      c.font = '900 ' + size + 'px Yuan, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      c.lineWidth = 0.21 * size;
      c.strokeStyle = stroke;
      c.strokeText(value, x, y);
      c.fillStyle = color;
      c.fillText(value, x, y);
    }
    const fx = window.SproutWeaponFX?.({ c, art, items, reduced, stamp, ellipse, halo, ray, diamond, text });
    const range = fx?.range;
    const chiefFX = window.ChiefFX?.create({ c, ellipse, ray, halo, diamond, text, reduced });
    function drop(p, t) {
      const { x, y, gear } = p,
        col = items[gear].color;
      ellipse(x, y + 69, 30, 6, '#1d485141');
      halo(x, y, 68, col);
      const shine = c.createLinearGradient(x - 24, y - 36, x + 13, y + 33);
      shine.addColorStop(0, '#fffffe');
      shine.addColorStop(0.5, '#fffae2');
      shine.addColorStop(1, col);
      ellipse(x, y, 36, 36, shine, '#ae6815', 6);
      ellipse(x, y, 36, 36, null, '#fff9cd', 3);
      c.save();
      c.translate(x, y);
      c.rotate(0.13 * sin(t * 3));
      stamp('gear' + gear, 0, -1, 59);
      c.restore();
      for (let i = 0; i < 4; i++) {
        let a = t * 1.8 + (i * PI) / 2;
        diamond(x + 43 * cos(a), y + 42 * sin(a), 6 + 3 * cos(t * 5 + i), '#ffffee', a);
      }
      // A bobbing down arrow leads into the pickup ring.
      const py = y - 66 + 5 * sin(t * 4);
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x - 10, py);
      c.lineTo(x, py + 9);
      c.lineTo(x + 10, py);
      c.lineWidth = 12;
      c.strokeStyle = '#b96912';
      c.stroke();
      c.lineWidth = 7;
      c.strokeStyle = '#fffcd2';
      c.stroke();
    }
    function quake(m) {
      const x = m.aimX,
        y = m.tile.y;
      const windup = m.phase === 'warn';
      const age = windup ? 0 : m.progress * m.duration;
      const flare = min(1, max(0, (age - 0.24) / 0.12)) * min(1, (0.72 - age) / 0.22);
      c.save();
      c.globalAlpha = min(1, (0.72 - age) / 0.12);
      ellipse(x, y, 98, 17, '#fc443a88', '#fffae1', 4);
      ellipse(x, y, 94, 14, null, '#d12532', 4);
      if (windup) ellipse(x, y, 92 * m.progress, 13 * m.progress, '#ff872299', '#ffe770', 3);
      if (flare > 0) {
        const hue = m.royal ? '#ffa222' : { rex: '#ff5924', drake: '#178dfa', griffin: '#f8a222' }[m.kind];
        halo(x, y - 44, 148 * flare, hue);
        for (let i = -2; i <= 2; i++) {
          const height = (115 - abs(i) * 17) * flare;
          c.beginPath();
          c.moveTo(x + i * 36 - 24, y);
          c.lineTo(x + i * 43, y - height);
          c.lineTo(x + i * 36 + 24, y);
          c.lineJoin = 'round';
          c.strokeStyle = '#fffce3';
          c.lineWidth = 6;
          c.stroke();
          c.fillStyle = hue;
          c.fill();
          diamond(x + i * 38, y - height * 0.34, height * 0.3, '#fffabd');
        }
      }
      c.restore();
    }
    // 危险区宽度对应冰球和角色碰撞半径之和。落点画在脚下，避免被披风遮住。
    function landingMarks(m) {
      const active = m.phase === 'attack';
      const age = active ? m.progress * m.duration : 0;
      if ((!active && m.phase !== 'warn') || age > 0.55) return;
      const locked = active || m.cue === 'jump';
      const y = m.tile.y + 5;
      const radius = m.skill === 'coconut' ? 82 : 46;
      c.save();
      c.lineCap = c.lineJoin = 'round';
      for (const x of m.landingXs) {
        ellipse(x, y, radius, 13, locked ? '#ff6c0bc9' : '#ff961a80', '#8f3008', 9);
        ellipse(x, y, radius, 13, null, '#fffce4', 6);
        ellipse(x, y, radius, 13, null, '#ff830d', 3);
        if (!locked) {
          ellipse(x, y, m.progress * (radius - 6), m.progress * 9, '#ff8806cc');
        } else {
          ellipse(x, y, 33, 7, '#ffd548', '#fff4aa', 3);
        }
        // 固定的小箭头在落点锁定时收拢。减少动效模式下只用颜色区分。
        const inset = reduced || locked ? 0 : (1 - m.progress) * 9;
        for (const dir of [-1, 1]) {
          const edge = x + (radius - 3 + inset) * dir;
          c.beginPath();
          c.moveTo(edge, y - 19 - inset);
          c.lineTo(edge - 9 * dir, y - 5 - inset);
          c.lineTo(edge - 18 * dir, y - 19 - inset);
          c.strokeStyle = '#8f3008';
          c.lineWidth = 9;
          c.stroke();
          c.strokeStyle = locked ? '#fff6a0' : '#fffdf6';
          c.lineWidth = 5;
          c.stroke();
        }
      }
      c.restore();
    }
    // 缩壳时用独立的宝石甲壳，金边和中心的绿宝石与小龟身上的花纹一致。
    function shell(r, p) {
      const rise = r * 0.44;
      c.save();
      c.translate(0, rise);
      ellipse(0, -3, r * 1.14, r * 0.79, '#006960', '#522a1d', 7);
      ellipse(0, -3, r, r * 0.68, '#17b59f', '#ffe583', 4);
      for (let i = 0; i < 6; i++) {
        const a = ((i + 0.5) * tau) / 6;
        const dx = cos(a) * r;
        const dy = sin(a) * r * 0.65;
        ray(dx * 0.46, dy * 0.46 - 3, r * 0.43, Math.atan2(dy, dx), '#ffd463', 3);
      }
      ellipse(0, r * 0.24, r * 1.14, r * 0.23, '#f4a836', '#7f461c', 3);
      ellipse(0, r * 0.17, r * 1.01, r * 0.1, '#fff598');
      diamond(0, -4, r * 0.58, '#7d4816');
      diamond(0, -4, r * 0.52, '#ffdb4d');
      diamond(0, -4, r * 0.34, '#00a897');
      diamond(-3, -10, r * 0.15, '#a1fffb');
      diamond(0.53 * r, -r * 0.5, 4 + p * 6, 'white');
      c.restore();
    }
    function icePatch(m, time) {
      const { tile, x, r } = m.ice,
        y = tile.y;
      const live = m.phase === 'attack';
      c.save();
      c.globalAlpha = live ? min(1, (1 - m.progress) * 6) : 0.85;
      ellipse(x, y + 3, r, 13, live ? '#2ebaff' : '#ffa324a8', '#255590', 7);
      ellipse(x, y, r, 13, null, '#fffce0', 4);
      if (live) {
        for (let i = -2; i <= 2; i++) {
          const height = 28 + 11 * cos(time * 6 + i * 3);
          const cx = x + i * 28;
          diamond(cx, y - height * 0.45, height * 0.63, '#d6ffff', i * 0.15);
          diamond(cx, y - height * 0.4, height * 0.48, '#63c6ff', i * 0.15);
          diamond(cx - 3, y - height, 6, '#fff');
        }
      } else {
        ellipse(x, y, r * m.progress, m.progress * 11, '#84fcff');
        for (const side of [-1, 1]) stamp('gear4', x + side * (r - 8), y - 21, 27);
      }
      c.restore();
    }
    function breath(m, t) {
      const x = m.x + m.dir * 29,
        y = m.y + 8;
      c.save();
      c.translate(x, y);
      c.scale(m.dir, 1);
      if (m.phase === 'warn') {
        const end = m.elite ? 305 : 270;
        for (let i = 0; i < 6; i++) {
          const start = i * (end / 6);
          ray(start, 0, 16, 0, '#a246249e', 7);
          ray(start, 0, 16, 0, '#fff391', 3);
        }
        stamp('gear3', 13, 0, 20 + m.progress * 27);
      } else {
        const len = max(2, m.fire - 29);
        // 火舌顺着喷吐方向向前传递，末端与碰撞判定一致。
        for (let i = 10; i >= 0; i--) {
          const f = i / 10;
          const cx = len * f;
          const cy = 5 * sin(19 * t - i * 0.9) - 8 * f;
          const size = (11 + 12 * f + sin(t * 25 + i) * 3) * min(1, len / 30);
          ellipse(cx, cy, size * 1.54, size, '#f1430ebd');
          ellipse(cx, cy + 1, size * 1.18, size * 0.78, '#ffa321');
          ellipse(cx, cy + 3, size, size * 0.45, '#fff793');
          if (i % 2) diamond(cx, cy - size - 9 - 8 * cos(i + t * 7), 5, '#ffffbc');
        }
      }
      c.restore();
    }
    function sequence(m) {
      const y = m.y + m.r + 22;
      for (let i = 0; i < 3; i++) {
        const x = m.x + (i - 1) * 40;
        const lit = i === m.beat;
        ellipse(x, y, lit ? 20 : 17, lit ? 20 : 17, lit ? '#ffbd12' : '#234d86', '#ffffed', 3);
        text(String(m.sequence[i]), x, y + 1, lit ? 24 : 20, '#fff', lit ? '#864715' : '#062951');
      }
    }
    function acorn(r, t) {
      c.rotate(t * 7);
      ellipse(0, 2, r * 0.73, r, '#e69226', '#773215', 3);
      ellipse(0, -r * 0.55, r * 0.93, r * 0.54, '#9c4f1b', '#702a0c', 3);
      ray(0, -r, 6, -1, '#713615', 4);
      ellipse(-r * 0.27, 3, 2.4, r * 0.34, '#ffef96');
    }
    // 小怪的远程攻击都有橙红外圈；中心用松果、冰晶、泡泡等图案区分。
    function bolt(kind, r, t, gear) {
      ellipse(0, 0, r + 2, r + 2, '#ff9c29', '#9e291b', 6);
      ellipse(0, 0, r + 2, r + 2, null, '#fff9c9', 3);
      if (gear != null) {
        ellipse(0,0,r,r,items[gear].color);
        if (gear === 13) {
          diamond(0,0,r*.96,'#075abe',t*4);
          diamond(0,0,r*.64,'white',t*4);
        } else {
          c.rotate(reduced ? 0 : gear === 19 ? t*4 : sin(t*5)*.28);
          stamp('gear' + gear,0,0,r*1.76);
        }
        return;
      }
      if (kind === 'squirrel') return acorn(r * 0.85, t);
      if (kind === 'dragon' || kind === 'snowman') {
        stamp(kind === 'dragon' ? 'gear3' : 'gear4', 0, 0, r * 1.8);
      } else if (kind === 'frog' || kind === 'crab' || kind === 'turtle') {
        ellipse(0, 0, r * 0.82, r * 0.82, '#15bed6', '#106080', 2);
        ellipse(-r * 0.35, -r * 0.3, r * 0.23, r * 0.15, '#fff', null, 0, -0.85);
        ellipse(r * 0.33, r * 0.32, r * 0.1, r * 0.1, '#caffff');
      } else {
        c.rotate(t * 3);
        diamond(0, 0, r, kind === 'bee' ? '#a55313' : '#b53045');
        diamond(0, 0, r * 0.67, '#ffffa8');
      }
    }
    function trajectory(m, t) {
      const { x, y, vx, vy, gravity, life, r } = m.bolt;
      const locked = m.progress >= 0.5;
      const steps = Math.ceil(Math.abs(m.aimX - x) / 26);
      for (let i = 1; i < steps; i++) {
        const sec = (i / steps) * life;
        const px = x + vx * sec,
          py = y + (vy + gravity * sec * 0.5) * sec;
        ellipse(px, py, 4, 4, locked ? '#ffe225' : '#fff7df', '#a53820', 3);
      }
      const floor = m.aimY + 56;
      ellipse(m.aimX, floor, 42, 10, locked ? '#ff6c1bd6' : '#ff893773', '#a33815', 7);
      ellipse(m.aimX, floor, 42, 10, null, '#fffad7', 3);
      c.save();
      c.translate(x, y);
      const scale = 0.52 + m.progress * 0.48;
      c.scale(scale, scale);
      bolt(m.kind, r, t, m.gear);
      c.restore();
    }
    // 出招前标出落点，出招时用与碰撞相同的伸展系数绘制武器范围。
    function scoutAttack(m,t) {
      const {x,y,phase,progress:p,area,scout:{move}} = m;
      const floor = m.tile.y, color = items[m.gear].color;
      if (phase === 'warn') {
        ellipse(m.aimX,floor,area,11,'#ed512f80','#8b281e',5);
        ellipse(m.aimX,floor,area,11,null,'#fff3bf',3);
        ellipse(m.aimX,floor,area*p,9,p<.5?'#ffe362a0':'#ff6c21dd');
        if (move === 'slam' || move === 'dig') {
          const h = floor - 34 - (reduced ? 0 : 5*sin(t*13));
          ray(m.aimX,h,12,PI*.78,'#fff1a1',6);
          ray(m.aimX,h,12,PI*.22,'#fff1a1',6);
        }
        return;
      }
      if (phase !== 'attack') return;
      const r = m.r + (area-m.r)*m.pulse;
      if (move === 'dig' && p < .55) {
        ellipse(x,floor,40,10,'#754029a3');
        for (let i=-2;i<=2;i++) {
          const u = (i*1.71+p*8+7)%1;
          ellipse(x+17*i,floor-1-19*sin(PI*u),7,5,'#e6ae55','#74441c',2,i);
        }
        return;
      }
      if (!m.pulse) return;
      halo(x,y,r*1.28,color);
      if (move === 'dive' || move === 'return') {
        for (let j=-1;j<=1;j++)
          ellipse(x,y+j*r*.48,r*(1-.15*j*j),r*.37,null,j ? color : '#fffecd',4,.27*sin(j+t*7));
      } else if (move === 'slash') {
        c.save();
        c.translate(x,y); c.scale(m.dir,1);
        c.beginPath(); c.arc(0,0,r+8,-1.5,1.35);
        c.strokeStyle = color; c.lineWidth = 12; c.stroke();
        c.strokeStyle = '#fffedf'; c.lineWidth = 5; c.stroke();
        c.restore();
      } else {
        ellipse(x,y,r,r,color+'56','#fff6b0',4);
        const points = move === 'spike' ? 14 : 8;
        for (let i=0; i<points; i++) {
          const a = i*tau/points + (move === 'burst' && !reduced ? p*2 : 0);
          diamond(x+r*.9*cos(a),y+r*.9*sin(a),r*.21,'#fff7c2',a+PI/2);
        }
      }
    }
    // 当前坐标已经在敌人身上。脚下着力，头、尾和手按同一招式的进度运动。
    function body(m, t, pose) {
      if (m.chief) {
        const mouth = m.hp > 0 ? window.SproutPetSound?.mouth(m.chief) : 0;
        window.SproutChiefs.draw(c, mouth ? { ...m, mouth } : m, t, reduced || m.frozen > 0);
        return;
      }
      const { kind, phase, progress: p, r, boss } = m;
      if (m.gear != null) {
        window.ScoutArt.draw(c,m,t,art['gear'+m.gear],reduced || m.frozen > 0);
        return;
      }
      const act = phase === 'attack';
      const key = act && !boss && art[kind + '2'] ? kind + '2' : kind;
      const airborne = m.flying || (boss && m.move === 'dive' && (phase === 'warn' || act));
      const w = r * 2.56,
        h = r * 2.26;
      const scale = min(w / art[key].width, h / art[key].height);
      const foot = airborne ? 0 : r + 6;
      c.save();
      if (pose) {
        const roll = !m.bolt && kind === 'hedgehog' && act;
        const angle = roll ? -p * tau * 2 : pose.lean;
        c.translate(0, foot);
        c.scale(1 + 0.47 * pose.crouch, 1 - pose.crouch);
        c.translate(0, -foot);
        c.rotate(angle);
      }
      if (m.armored) {
        // 叹号亮起便有护甲，头和脚在甲壳后缩回。收起动作不延迟护甲判定。
        const tuck = pose ? min(1, (p * m.duration) / 0.16) : 1;
        if (tuck < 1) {
          c.save();
          c.translate(0, tuck * r * 0.32);
          c.scale(1 - 0.36 * tuck, 1 - 0.42 * tuck);
          stamp(key, 0, foot - (art[key].height * scale) / 2, w, h);
          c.restore();
          c.translate(0, -r * 0.34 * (1 - tuck));
          c.scale(0.68 + 0.32 * tuck, 0.68 + 0.32 * tuck);
        }
        shell(r, p);
      } else if (boss && m.royal && window.SproutRoyals) {
        c.translate(0, airborne ? 0 : foot - h / 2);
        c.scale(w / 210, h / 194);
        window.SproutRoyals.draw(c, m.royal, pose ? t : 0, phase, p, pose);
      } else {
        // 原画的透明底边大小各不相同。俯冲中逐渐把支点从脚下移到胸前，再落回地面。
        const floor = kind === 'rex' ? 386 : art[key].height;
        const flight = boss && m.move === 'dive' ? (phase === 'warn' ? p : act ? 1 - p : 0) : 0;
        const y = m.flying ? 0 : (r + 6 - (floor - art[key].height / 2) * scale) * (1 - flight);
        c.translate(0, y);
        if (pose) window.SproutActors.draw(c, art[key], key, pose, w, h);
        else stamp(key, 0, 0, w, h);
      }
      c.restore();
    }
    function critter(m, time) {
      const { x, y, r, phase, kind, dir, progress: p, boss } = m;
      const airborne = m.flying || (boss && m.move === 'dive' && ['warn', 'attack'].includes(phase));
      const act = phase === 'attack',
        warn = phase === 'warn',
        cold = m.frozen > 0;
      const t = cold ? 0 : time;
      const side = r * 2.56;
      const pose = !cold && !reduced && window.SproutActors?.pose(m, t);
      const under = m.tile.y + 2;
      if ((act || warn) && !m.countered) {
        if (m.skill) chiefFX.attack(m);
        else if (m.move === 'quake') quake(m);
      }
      // 脚下两盏小灯标明连招进度。红色落点和伤害范围仍由同一套坐标决定。
      if (boss && m.combo && (warn || act) && !m.countered) {
        const y = m.tile.y + 37;
        for (let i = 1; i <= 2; i++) {
          const x = m.aimX + (i === 1 ? -21 : 21);
          const active = i === m.combo;
          ellipse(x, y, 17, 17, active ? '#ffca28' : '#204568', '#fff7d2', 3);
          text(i, x, y + 1, 23, active ? '#67320d' : '#fff', active ? '#ffe793' : '#173856');
        }
      }
      if (!m.bolt && kind === 'snowman' && !cold && (warn || act)) icePatch(m, t);
      if (!m.bolt && kind === 'dragon' && !cold && (warn || act)) breath(m, t);
      if (!airborne || abs(x - m.home) < 165) ellipse(x, under, r * 1.02, r * 0.218, '#35202040');
      if (m.swarm) {
        for (const b of m.swarm) {
          c.save();
          c.translate(b.x, b.y);
          c.scale(-dir, 1);
          if (pose) {
            c.rotate(0.09 * sin(t * 12 + b.x));
            window.SproutActors.draw(c, art.bee, 'bee', pose, b.r * 2.35, b.r * 2.35);
          } else stamp('bee', 0, 0, b.r * 2.35);
          c.restore();
        }
      }
      if (m.elite) halo(x, y, r * 1.95, '#ffd02d');
      if (m.scout && !m.bolt && !cold) scoutAttack(m,t);
      if (warn && !cold) {
        ellipse(x, under, r * 1.3, 12, '#fe53474f', '#ffedbc', 2);
        halo(x, y, side * 0.85, '#ff6927');
      }
      if (boss) halo(x, y, side * 0.84, m.combo && (warn || act) ? '#f94561' : '#f97729');
      const hop = pose ? pose.hop : 0;
      c.save();
      c.translate(x, y - hop);
      // 弹头挤压身体，脚底的影子、血条和预告线仍按真实坐标画。
      const struck = range && !reduced && m.flash > 0 && range.recoil(m, events);
      c.scale(-dir, 1);
      if (m.shy) c.globalAlpha = 0.48;
      if (m.flash > 0 && pose && !struck) {
        const force = sin((PI * m.flash) / 0.125);
        c.translate(7 * force, -3 * force);
        c.rotate(0.08 * force);
      }
      if (!cold && !reduced && !m.bolt && act && !['snowman', 'dragon', 'squirrel'].includes(kind)) {
        for (let i = 0; i < 3; i++)
          ray(0.7 * r, (i - 1) * 18, r * (0.85 + 0.48 * sin(i + 12 * t)), 0, '#fffbe6ae', i === 1 ? 7 : 4);
      }
      body(m, t, pose);
      if (pose && boss && !m.chief && m.move === 'throw' && warn) {
        const icy = !m.royal && kind === 'drake';
        // 天凤的冰球在伸出的手掌上方凝聚。
        const x = icy ? -0.83 * r : m.royal ? -51 : -63,
          y = icy ? -0.31 * r : kind === 'rex' && !m.royal ? -7 : 0;
        c.globalAlpha *= pose.wind;
        halo(x, y, 37, icy ? '#37c7ff' : '#ff932a');
        for (let i = 0; i < 5; i++) {
          const angle = 1.5 + i * 0.8,
            r = 15 + 38 * (1 - ((t * 1.8 + i * 0.23) % 1));
          diamond(x + r * cos(angle), y + 0.7 * r * sin(angle), 5 + (i % 3), icy ? '#ceffff' : '#fff5b0', angle);
        }
        diamond(x, y, 12 + 4 * sin(9 * t), '#fff8ec', t);
      }
      c.restore();
      if (m.bolt && warn && !cold) trajectory(m, t);
      if (m.shy) text('…', x, y - 49, 28, '#fff', '#592b89');
      if (!m.bolt && kind === 'robot' && (warn || act)) sequence(m);
      if (!m.bolt && kind === 'frog' && (warn || act)) {
        for (const side of [-1, 1]) {
          const lit = act && (p < 0.5 ? -1 : 1) === side;
          ellipse(x + side * 11, y + r + 17, lit ? 8 : 6, lit ? 8 : 6, lit ? '#ffd11a' : '#269c66', '#fff', 3);
        }
      }
      if (m.elite) stamp('crown', x - r * 0.78, y - r * 1.04 - hop, 38, 32);
      if (boss && m.cue !== 'open') {
        ellipse(x, y, r * 1.25, r * 1.25, '#88ceff22', '#278add', 9);
        ellipse(x, y, r * 1.25, r * 1.25, null, '#bafaff', 4);
        for (let j = 0; j < 4; j++)
          diamond(x + cos((j * PI) / 2 + t * 3) * r * 1.25, y + sin((j * PI) / 2 + t * 3) * r * 1.25, 9, '#ffffff');
      } else if (boss && pose && phase === 'rest' && p * m.duration < 0.16) {
        // 护盾在反击信号出现时立刻敞开。碎片只在原先盾圈外消散。
        const f = (p * m.duration) / 0.16;
        c.save();
        c.globalAlpha *= 1 - f;
        c.strokeStyle = '#c5fcff';
        c.lineWidth = 6;
        for (let j = 0; j < 8; j++) {
          const angle = (j * PI) / 4 + 0.05 * f;
          c.beginPath();
          c.arc(x, y, r * 1.25 + 25 * f, angle, angle + 0.28 * (1 - f));
          c.stroke();
        }
        c.restore();
      }
      if (m.flash > 0 && !struck) halo(x, y, r * 1.3, '#fffdef');
      if (cold) {
        c.save();
        c.translate(x, y);
        c.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * PI) / 3;
          c.lineTo(cos(a) * r * 1.5, sin(a) * r * 1.43);
        }
        c.closePath();
        c.fillStyle = '#71f7ff7d';
        c.fill();
        c.lineWidth = 4;
        c.strokeStyle = '#f0ffff';
        c.stroke();
        c.restore();
        diamond(x - r * 0.7, y - r * 0.9, 15, '#fff');
        stamp('gear4', x + r, y + r * 0.68, 32);
      }
      const top = y - r * (m.scout ? 1.65 : 1.24) - hop;
      const lifeY = top - 8;
      if (!boss && (m.hp < m.maxHp || m.elite)) {
        const w = m.elite ? 76 : 64;
        ray(x - w / 2, lifeY, w, 0, '#fff6ec', 13);
        ray(x - w / 2, lifeY, w, 0, '#683348', 10);
        ray(x - w / 2, lifeY, (w * m.hp) / m.maxHp, 0, m.elite ? '#ff9a22' : '#ff625e', 6);
      }
      if (warn && !cold) {
        const ay = lifeY - (m.hp < m.maxHp || m.elite || boss ? 32 : 17);
        if (boss) {
          const volley = !m.royal && m.kind === 'drake' ? '冰球' : '投掷';
          const label = m.skill ? window.SproutChiefs.label(m.skill) + (m.landingXs.length > 1 ? ' × ' + m.landingXs.length : '') : {
            charge: '冲撞',
            throw: volley + ' × ' + m.landingXs.length,
            dive: m.twinDive ? '双俯冲 ' + m.combo + '/2' : '俯冲',
            quake: '震地',
          }[m.move];
          const dx = label.length > 2 ? 96 : 59;
          text(label, x + (x + dx + 74 > right ? -dx : dx), ay, 26, m.twinDive ? '#fff185' : '#fff', '#a73324');
        }
        ellipse(x, ay, 18, 18, '#ff473a', '#fffbeb', 3);
        c.beginPath();
        c.arc(x, ay, 22, -PI / 2, -PI / 2 + tau * p);
        c.strokeStyle = '#ffdf31';
        c.lineWidth = 5;
        c.stroke();
        text('!', x, ay + 1, 28, '#fff', '#ca2f28');
      }
    }
    function shot(b, t) {
      c.save();
      c.translate(b.x, b.y);
      const lob = b.enemy || b.reflected;
      const special = lob && b.source.skill;
      const icy = lob && !special && !b.source.royal && b.source.kind === 'drake';
      const col = b.reflected ? '#4dffe0' : special ? window.SproutChiefs.color(special) : icy ? '#80eaff' : b.enemy ? '#ff7350' : items[b.gear].color,
        r = b.r;
      if (!reduced && (lob || !range)) {
        c.save();
        c.rotate(Math.atan2(b.vy, b.vx));
        const len = min(96, b.age * 780);
        for (let i = 1; i <= 6; i++) {
          c.globalAlpha = 0.55 - i * 0.079;
          ellipse((-i * len) / 6, 0, r * (1.12 - 0.09 * i), r * (1.02 - i * 0.13), col);
        }
        c.restore();
        halo(0, 0, r * 1.84, col);
      }
      if (b.reflected) ellipse(0, 0, r + 8, r + 8, '#92ffeb91', '#a9fff3', 5);
      if (special) chiefFX.missile(b,t);
      else if (icy) {
        ellipse(0, 0, r, r, '#edfdff', '#ff751a', 6);
        c.rotate(t * 5);
        stamp('gear4', 0, 0, 2 * r);
      } else if (lob) {
        if (b.source.royal) {
          c.rotate(t * 5);
          // 危险的日轮有橘红外圈和白尖芒，和沿途的金色收集星区分。
          for (let i = 0; i < 8; i++) {
            diamond(0, -r * .94, r * .53, '#fff8ae');
            c.rotate(PI / 4);
          }
          ellipse(0, 0, r, r, '#ed4522', '#fff3b2', 3);
          ellipse(0, 0, r * .71, r * .71, '#ffbf2b', '#b42124', 2);
          diamond(0, 0, r * .7, '#fffcde');
        } else if (b.source.boss) acorn(r, t);
        else bolt(b.source.kind, r, t, b.source.gear);
      } else {
        if (range) range.projectile(b);
        else stamp(b.gear ? 'gear' + b.gear : 'star', 0, 0, r * 2.28);
        const hues = glints[b.form];
        if (hues) {
          for (let j = 0; j < hues.length; j++) {
            const a = (reduced ? 0 : t * 8) + (j * tau) / hues.length;
            diamond(1.3 * r * cos(a), 1.3 * r * sin(a), r * 0.5, hues[j], a);
          }
        }
      }
      c.restore();
    }
    function event(type, e) {
      if (type === 'cast' && fx && (range || window.createBattle?.melee?.(e.gear))) return;
      if (type === 'hit' && ((e.ranged && range) || window.createBattle?.melee?.(e.gear))) return;
      const life = {
        switch: 0.36,
        cast: 0.16,
        pickup: 0.87,
        loot: 1.06,
        hit: 0.21,
        contact: e.heavy ? 0.2 : 0.15,
        rangedHit: range && (e.heavy || e.charged ? 0.28 : 0.19),
        defeat: e.boss && !reduced ? .77 : .56,
        blast: e.gear >= classics.length ? 0.42 : 0.33,
        burst: e.doubled ? .39 : .71,
        blade: 1.72,
        sleep: 1.05,
        hurt: 0.44,
        freeze: 0.37,
        block: 0.57,
        parry: 0.43,
        nova: 0.64,
        chain: 0.26,
        shell: 0.35,
        split: 0.38,
      }[type];
      if (
        life &&
        (!reduced || ['pickup', 'loot', 'hurt', 'defeat', 'freeze', 'block', 'parry', 'chain', 'shell', 'split', 'sleep', 'burst', 'blade', 'contact', 'rangedHit'].includes(type))
      ) {
        const effect = { ...e, age: 0, type, life };
        if (reduced) delete effect.actor;
        events.push(effect);
      }
    }
    function tick(dt) {
      for (let i = events.length - 1; i >= 0; i--) {
        if ((events[i].age += dt) > events[i].life) events.splice(i, 1);
      }
    }
    // 最后一击在接触点闪一下。双倍反击分两拍，光环散开后仍看得见下一招。
    function goldImpact(x, y, age, doubled) {
      if (reduced) {
        diamond(x - 53, y - 52, 18, '#ffdd50');
        diamond(x + 56, y - 65, 14, '#fff8a9');
        return;
      }
      c.save();
      c.translate(x, y);
      for (let i = 0; i < (doubled ? 2 : 1); i++) {
        const u = (age - .075 * i) / (doubled ? .31 : .18);
        if (u < 0 || u >= 1) continue;
        const f = 1 - (1 - u) ** 2, r = 24 + (doubled ? 121 : 89) * f;
        c.globalAlpha = 1 - u * u;
        ellipse(0, 0, r, r, null, '#ffb518', 10 - 8 * u);
        ellipse(0, 0, r - 3, r - 3, null, '#fff7bc', 5 - 4 * u);
        for (let j = 0; j < 10; j++) {
          const a = j * tau / 10 + i * .31 + .14;
          const d = r + (j % 2 ? 6 : 19) * f;
          ray(cos(a) * d, sin(a) * d, (1 - f) * 42 + 5, a, j % 2 ? '#ffcf28' : '#fff9c3', 6 - 4 * u);
        }
        const flash = max(0, 1 - u * 1.7);
        if (flash) {
          halo(0, 0, 95 * flash, '#ffca38');
          diamond(0, 0, 84 * flash, '#ffdf51', i * .55 - .25);
          diamond(0, 0, 64 * flash, '#fffde5', i * .55 + .31);
        }
      }
      c.restore();
    }
    // 星光和金币沿同一条退场轨迹接力，靠近屏幕边缘时缩短击飞距离。
    function launchX(e) {
      const dir = e.actor.dir;
      const space = dir < 0 ? right - e.x : e.x - left;
      return e.x - dir * min(104, max(0, space - 84));
    }
    function ending(time) {
      const e = events.find(a => a.boss && a.type === 'defeat' && a.actor);
      if (!e || e.age > .60) return;
      const { actor, age, x, y, ground } = e;
      const target = launchX(e);
      if (age < .38) {
        const press = min(1, age / .06) * (1 - min(1, max(0, age - .06) / .10));
        const u = max(0, min(1, (age - .06) / .29)), back = 1 - (1 - u) ** 2;
        const fade = max(0, (age - .245) / .135);
        const cx = x + (target - x) * back, cy = y - 68 * back - 31 * 4 * u * (1 - u);
        c.save();
        c.globalAlpha *= 1 - fade * fade;
        ellipse(cx, ground + 2, 86 * (1 - .36 * back) * (1 - fade), 14, '#35202040');
        c.translate(cx, cy + 13 * press);
        c.scale(-actor.dir, 1);
        c.rotate(.52 * back);
        const size = 1 - .9 * fade * fade;
        c.scale(size * (1 + .11 * press), size * (1 - .16 * press));
        body(actor, time, window.SproutActors?.pose(actor, time));
        c.restore();
        if (age < .18) goldImpact(x + actor.dir * 40, y + 5, age, false);
      }
      if (age <= .26) return;
      const f = (age - .26) / .34, flight = 1 - (1 - f) ** 2;
      const hue = actor.skill ? window.SproutChiefs.color(actor.skill) : actor.kind === 'drake' && !actor.royal ? '#85edff' : '#ffcd5c';
      c.save();
      c.translate(target, y - 68);
      c.globalAlpha *= min(1, 6 * f, 2 * (1 - f));
      halo(0, 0, 142, hue);
      for (let i = 0; i < 14; i++) {
        const a = i * tau / 14 + .16, d = (i % 2 ? 93 : 138) * flight;
        const dx = d * cos(a), dy = d * sin(a) + 59 * f * f - 22 * flight;
        const tint = i % 2 ? hue : '#fffbe1';
        ray(dx, dy, -26 * (1 - f), a, tint, 3);
        diamond(dx, dy, (i % 2 ? 11 : 21) * (1 - f * .65), tint, f * 2 + a);
      }
      diamond(0, 0, 74 * (1 - f), '#fffce6', f);
      c.restore();
    }
    function victoryCoins(e, u) {
      const x = reduced ? e.x : launchX(e), y = e.y - 68;
      const center = max(left + 151, min(right - 151, x));
      for (let i = -2; i <= 2; i++) {
        const start = abs(i) * .06;
        const travel = reduced ? .5 : (u - start) / (1 - start);
        if (travel <= 0) continue;
        const spread = 1 - (1 - travel) ** 2;
        const px = x + (center - x) * spread + i * (15 + 49 * spread);
        const py = y - (112 - abs(i) * 23) * 4 * travel * (1 - travel) + 81 * travel;
        const size = 44 * min(1, travel * 7) * (1 - .26 * travel);
        c.save();
        c.translate(px, py);
        c.rotate(i * .18);
        if (!reduced) c.scale(.42 + .58 * abs(cos(travel * tau + i * .25)), 1);
        stamp('gold', 0, 0, size);
        c.restore();
        diamond(px - size * .38, py - size * .4, size * .22, '#fffce1', travel * 3);
      }
    }
    function world(state, time, camera, tw) {
      left = camera;
      right = camera + tw;
      c.save();
      // 大范围冲击波在角色和落点预告后面，留出躲闪提示。
      if (fx) for (const a of events) if (a.radius && !a.doubled) fx.wave(a);
      // 最后一击先让小怪在原处吃力，随后翻身弹开化成星星。只留绘制数据，不再参与碰撞。
      if (!reduced) for (const a of events) if (a.knock && a.age < .27 && (art[a.kind] || a.actor?.gear != null)) {
        const p = a.age / .27;
        const lift = (a.heavy ? 86 : 53) * 4 * p * (1 - p);
        const size = a.size * (1 - p * p * .75);
        c.save();
        c.globalAlpha *= 1 - p * p;
        c.translate(a.x + a.knock * (a.heavy ? 112 : 73) * p, a.y - lift);
        c.rotate(a.knock * p * (a.heavy ? 3.3 : 1.85));
        c.scale(a.actor ? -a.actor.dir : a.knock, 0.8 + 0.24 * min(1, p * 7));
        if (a.actor) {
          c.scale(size / a.size, size / a.size);
          body(a.actor, time, window.SproutActors?.pose(a.actor, time));
        } else stamp(a.kind, 0, 0, size * 2.56, size * 2.26);
        c.restore();
      }
      if (state.pickup) drop(state.pickup, time);
      for (const m of state.monsters) if (m.x > camera - 130 && m.x < camera + tw + 130) critter(m, time);
      c.restore();
    }
    function lightning({ x, y, toX, toY, gear }) {
      if (window.createBattle?.melee?.(gear)) {
        // 近身雷光从武器一侧跳到命中点，避开角色的脸和胸徽。
        const dx = toX - x, dy = toY - y;
        const shift = min(0.63, 54 / max(1, Math.hypot(dx, dy)));
        x += dx * shift;
        y += dy * shift;
      }
      const steps = reduced ? 1 : Math.ceil(Math.hypot(toX - x, toY - y) / 30);
      c.beginPath();
      c.moveTo(x, y);
      for (let i = 1; i < steps; i++) {
        const f = i / steps;
        c.lineTo(x + f * (toX - x) + sin(i * 9) * 7, y + f * (toY - y) + (i % 2 ? 9 : -9));
      }
      c.lineTo(toX, toY);
      c.lineCap = c.lineJoin = 'round';
      for (const [hue, width] of [
        ['#7148eb99', 15],
        ['#7fdfff', 8],
        ['#ffffc4', 4],
      ]) {
        c.lineWidth = width;
        c.strokeStyle = hue;
        c.stroke();
      }
      diamond(toX, toY, 28, '#ffffc4');
    }
    // 接触帧直接亮起。停顿期间留下清晰的着力点，短光线随后向外散开。
    function contact(a, f, color) {
      const r = a.heavy ? 33 : 23;
      if (reduced) {
        diamond(a.x, a.y, 14, color);
        diamond(a.x, a.y, 9, '#fffef2');
        return;
      }
      c.translate(a.x, a.y);
      c.scale(a.dir || 1, 1);
      c.rotate(a.style === 'hammer' ? 0.68 : -0.24);
      halo(0, 0, r * 1.55, color);
      const count = a.heavy ? 7 : 5;
      for (let i = 0; i < count; i++) {
        const angle = i * tau / count;
        const d = r * (0.48 + f * 0.94), len = r * (1 - f) * (i % 2 ? 0.48 : 0.88);
        ray(d * cos(angle), d * sin(angle), len, angle, color, 6);
        ray(d * cos(angle), d * sin(angle), len, angle, '#fffbe8', 2.5);
      }
      diamond(0, 0, r * (1 - f), color, PI / 4);
      diamond(0, 0, r * (1 - f), '#fffef0');
    }
    // 两拍都留在画面里，让孩子能看到同一对因数换了位置。转身时不翻转文字。
    function blade(a, hero) {
      const back = a.returning;
      const side = hero.x - left < 260 ? 1 : right - hero.x < 260 ? -1 : a.dir;
      const enter = reduced ? 1 : 1 - (1 - min(1, a.age / .23)) ** 3;
      const tx = hero.x + side * (154 + (back ? 22 : -22) * (1 - enter));
      const x = max(left + 110, min(right - 110, tx));
      const y = max(172, min(258, a.y - 263)) + (back ? 45 : 0) + (1 - enter) * 15;
      c.globalAlpha = min(1, (a.life - a.age) / .35);
      text(a.formula, x, y, back ? 35 : 32, back ? '#fff3a1' : '#eaffff', back ? '#91420c' : '#035171');
    }
    function front(s, t, hero, lost) {
      if (lost) return;
      c.save();
      const leader = s.monsters[0];
      if (s.cage) chiefFX.held(hero,s.cage);
      if (leader?.boss && leader.move === 'throw' && !leader.countered) landingMarks(leader);
      if (leader?.boss && leader.cue === 'jump' && hero.on) {
        const defense = window.createBattle?.defense?.(s.gear, leader.move);
        const prompt = defense ? '跳或打！' : leader.combo === 2 ? '再跳！' : '跳！';
        text(prompt, hero.x + 9, hero.y - (s.form ? 208 : 168), 39, '#fff98b', '#9d3519');
      }
      if (hero.on && s.shots.some((b) => b.enemy && !b.source.boss)) {
        text('跳或打！', hero.x, hero.y - (s.form ? 194 : 156), 32, '#fff98b', '#9d3519');
      }
      if (s.chill > 0) {
        for (let i = -2; i <= 2; i++) {
          const x = hero.x + i * 19,
            y = hero.y - 10 + 6 * cos(i * 3);
          diamond(x, y, 17, '#fff');
          diamond(x, y, 12, '#56c8ff');
        }
      }
      const close = window.createBattle?.melee?.(s.gear);
      if (!range && !close && s.cast / 0.24 > (hero.on && abs(hero.dx) > 25 ? 0.54 : 0.18)) {
        let ax = hero.x + s.dir * 54,
          ay = hero.y - 79;
        const col = items[s.gear].color;
        halo(ax, ay, 33, col);
        diamond(ax, ay, 16, '#fffff1', t * 3);
      }
      if (fx) fx.status(s, hero, t);
      for (const b of s.shots) shot(b, t);
      if (fx && s.melee) {
        if (s.hurt <= 0.28 * 0.28) fx.melee(s.melee, hero);
      } else if (range && !close) range.hand(s, hero);
      for (const a of events) {
        if (a.doubled) {
          goldImpact(a.x, a.y, a.age, true);
          continue;
        }
        if (fx && a.radius) continue;
        if (a.type === 'blade' && (s.gear !== a.gear || leader?.cue === 'jump')) continue;
        const delay = a.boss && a.type === 'defeat' && !reduced ? coinsAt : 0;
        if (a.age < delay) continue;
        const u = (a.age - delay) / (a.life - delay),
          f = 1 - (1 - u) ** 2;
        const { x, y, type, gear } = a,
          col = type === 'hurt' ? '#ff6643' : items[gear].color;
        c.save();
        c.globalAlpha = min(1, 2 * (1 - u));
        if (type === 'blade') {
          blade(a, hero);
        } else if (type === 'loot') {
          const pull = reduced ? 0 : min(1,max(0,(u-.34)/.54)) ** 2;
          const px = max(left+85,min(right-85,x+(hero.x-x)*pull));
          const py = y+(hero.y-80-y)*pull-(reduced ? 90 : 119*sin(PI*min(1,u*1.14)));
          halo(px,py,54,col);
          ellipse(px,py,29,29,'#fffbda','#ffb120',4);
          stamp('gear'+gear,px,py,48);
          if (u < .72) text('＋'+items[gear].name,px,py-51,25,'#fffabc','#80410b');
        } else if (type === 'pickup' || type === 'switch') {
          const py = y - 96 - f * 33;
          if (type === 'pickup') text(items[gear].name, x, py, 26, '#fffad0', '#734213');
          ellipse(x, y, 40 + f * 54, 40 + f * 54, null, '#fff8c6', 4 * (1 - u));
        } else if (type === 'sleep' && fx) {
          fx.sleep(a, hero, f);
        } else if (type === 'hurt') {
          text('−1', x, y - 80 - f * 44, 36, '#fff8d8', '#bd3547');
        } else if (type === 'contact') {
          contact(a, f, col);
        } else if (type === 'rangedHit') {
          range.hit(a, f, col);
        } else if (type === 'freeze') {
          // 冻结本身已有冰壳，留出中心给飞来的弹头和接触点。
          const radius = reduced ? 59 : 39 + 22 * f;
          ellipse(x, y, radius, radius, null, '#d9fcff', 3);
          diamond(x + radius, y, 12, '#efffff');
          diamond(x - radius, y, 12, '#efffff');
        } else if (type === 'chain') {
          lightning(a);
        } else if (type === 'parry') {
          if (a.countered === 'smash') {
            const py = y + 62;
            ellipse(x, py, 72 + f * 54, 17, null, '#c7fffa', 6 * (1 - u));
            if (!reduced) for (let j = -3; j <= 3; j++) {
              const dy = (70 - abs(j) * 10) * 4 * u * (1 - u);
              diamond(x + j * (18 + 22 * f), py - dy, 14 * (1 - u), j % 2 ? '#fff39a' : '#a3fffa', j * f);
            }
          }
          ellipse(x, y, 18 + f * 44, 18 + f * 44, null, '#fff9aa', 7 * (1 - u));
          text(a.countered === 'smash' ? '震波碎啦！' : a.countered ? '弹回去！' : '击落！',
            x, y - (a.countered ? (s.form ? 142 : 102) : 36) - 28 * f, 28, '#fffac0', '#03668c');
        } else if (type === 'block' || type === 'shell') {
          const shield = type === 'block';
          const radius = (shield ? 72 : 34) + f * 35;
          ellipse(x, y, radius, radius, null, '#fffca9', 6 * (1 - u));
          text(shield ? '挡住啦！' : '缩壳', x, y - radius - 24, shield ? 30 : 24, '#fffed9', '#1c608d');
        } else if (type === 'nova') {
          const radius = 60 + f * 1010;
          ellipse(x, y, radius, radius, '#fff8bd1c', '#ffc244', 13);
          ellipse(x, y, radius - 3, radius - 3, null, '#ffffe8', 6);
          for (let i = 0; i < 32; i++) {
            const a = (tau * i) / 32 + u * 0.45;
            const d = radius * (1 - 0.12 * (1 + sin(i * 17)));
            stamp('star', x + cos(a) * d, y + sin(a) * d, 27 + (i % 3) * 8);
          }
        } else if (type === 'defeat' && a.boss) {
          victoryCoins(a, u);
        } else if (type === 'cast') {
          ellipse(x, y, 17 + 26 * f, 20 + 21 * f, null, '#fffad7', 4 * (1 - u));
        } else {
          const radius = type === 'blast' ? 223 : type === 'defeat' ? 103 : 54;
          if (type === 'blast') halo(x, y, 170 * f, '#ff8721');
          ellipse(x, y, radius * f * 0.87, radius * f * 0.87, null, col, (1 - u) * 10);
          for (let i = 0; i < 10; i++) {
            const angle = (i * tau) / 10 + f * 0.65,
              d = radius * f * (0.65 + 0.3 * sin(i * 42));
            const dx = x + d * cos(angle),
              dy = y + d * sin(angle) - 35 * f;
            if (type === 'defeat' && i % 2 === 0)
              stamp('star', dx, dy, 27 * (1 - u * 0.72));
            else diamond(dx, dy, 12 * (1 - u * 0.7), i % 2 ? '#fff' : col, angle);
          }
        }
        c.restore();
      }
      c.restore();
    }
    return {
      world,
      ending,
      front,
      event,
      tick,
      reset() {
        events.length = 0;
      },
    };
  }
  window.Charms = { items, rank, assets, coinsAt, createPainter };
})();
