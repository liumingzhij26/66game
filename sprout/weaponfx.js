// 工坊武器沿用战斗场景的画笔和时钟。弹心、半径与飞行方向全部取自 battle.js。
(() => {
  'use strict';
  const { abs, min, max, sin, cos, PI, atan2, hypot } = Math;
  const tau = PI * 2;
  const paints = ['#ff7996', '#ffdc3e', '#5af9ce', '#5fc0ff', '#c887ff'];

  window.SproutWeaponFX = ({ c, art, items, reduced, stamp, ellipse, halo, ray, diamond, text }) => {
    function icon(id, x, y, size) {
      const key = items[id].icon;
      stamp(art[key] ? key : 'star', x, y, size);
    }
    function arc(r, angle, span, color, width) {
      c.beginPath();
      c.arc(0, 0, r, angle, angle + span);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.lineCap = 'round';
      c.stroke();
    }
    // 剑与弯刀的弧光围绕手腕展开。每拍交替上下挥，回手时不会在远处留下剑气。
    function sweep(m, pose, color) {
      const { swing, dir, dt } = pose;
      const r = m.reach - 59;
      if (!reduced) {
        c.save();
        c.scale(1, dir);
        const at = swing * dir;
        const span = min(1.62, max(0, at + 1.15));
        c.globalAlpha *= 1 - min(1, max(0, dt - 0.045) / 0.078);
        c.beginPath();
        c.arc(0, 0, r * 0.94, at - span, at);
        c.lineTo(r * 0.61 * cos(at), r * 0.61 * sin(at));
        c.quadraticCurveTo(r * 0.98 * cos(at - span / 2), r * 0.98 * sin(at - span / 2),
          r * 0.94 * cos(at - span), r * 0.94 * sin(at - span));
        c.fillStyle = color + 'a5';
        c.fill();
        arc(r * 0.94, at - span, span, '#fffbdc', 3);
        arc(r * 0.65, at - span * 0.83, span * 0.82, color, 3);
        if (m.gear === 8) {
          for (let i = 1; i <= 3; i++) {
            const a = at - span * i / 3;
            diamond(r * cos(a), r * sin(a), 9, '#fff3a1', a);
          }
        }
        c.restore();
      }
      c.rotate(swing);
      if (m.kind === 'sword') {
        // 原画以 45° 放置，柄心在图标原点左下 46 个设计单位处。
        c.rotate(PI / 4);
        const size = r * 1.08;
        icon(m.gear, size * 0.23, -size * 0.23, size);
      } else if (m.gear === 1) {
        c.rotate(PI * 0.72);
        icon(1, -r * 0.23, -r * 0.31, r * 1.03);
      } else {
        ray(0, 0, r * 0.53, 0, '#68374a', 10);
        ray(0, 0, r * 0.53, 0, '#ffcc51', 6);
        c.translate(r * 0.42, 0);
        c.rotate(m.gear === 22 ? PI + 0.3 : reduced ? 0 : m.age * 18);
        icon(m.gear, 0, 0, r * 1.23);
      }
    }

    function hammer(m, pose, color) {
      const { swing, dt, weight } = pose;
      const size = 96 + (m.reach - 110) * 0.75;
      if (!reduced && weight > 0.02) {
        const span = min(1.58, 1.96 * weight);
        arc(size * 0.58, swing - span, span, color + '99', 13);
        arc(size * 0.64, swing - span * 0.78, span * 0.78, '#fff8bd', 4);
      }
      c.rotate(swing);
      if (m.gear === 12 && !reduced && abs(dt) < 0.085) {
        for (let i = -1; i <= 1; i++) {
          const y = i * 23;
          ray(53, y, 17, 0.55, '#d7fdff', 4);
          ray(67, y + 9, 18, -0.77, '#ffec80', 4);
        }
      }
      // 反解原画锤柄的 34° 斜角，支点始终落在掌心。
      c.rotate(56 * PI / 180);
      icon(m.gear, size * 0.19, -size * 0.26, size);
    }

    function drill(m, pose, color) {
      const size = (m.reach - 60) * (m.gear === 33 ? 1.32 : 1.08);
      c.rotate(m.tilt ?? .12);
      c.save();
      c.rotate(PI / 4);
      icon(m.gear, size * 0.24, -size * 0.24, size);
      c.restore();
      if (reduced) return;
      for (let i = 0; i < 3; i++) {
        const turn = (m.age * 5 + i / 3) % 1;
        const r = size * (0.34 - 0.15 * turn);
        const x = size * (0.22 + turn * 0.51);
        ellipse(x, 0, r * 0.35, r, null, color + 'af', 3, 0.16);
        diamond(x, r * sin(turn * tau), 6 + pose.weight * 4, '#fffdeb');
      }
    }

    // 环身招式跟随六六，只在腰部和两侧画亮线，脸和落脚处留白。
    function surround(m, pose, color) {
      const r = m.reach * (0.62 + 0.38 * pose.weight);
      const time = reduced ? 0 : m.age;
      if (m.kind === 'vortex') {
        for (let i = 0; i < 3; i++) {
          const angle = time * 19 + i * 2.1;
          const w = r * (0.55 + 0.19 * i), h = 12 + 3 * i, y = -25 - 17 * i;
          ellipse(0, y, w, h, color + '16', color + 'bb', 6, -0.04);
          ellipse(0, y + 2, w, h, null, '#efffff', 2, -0.04);
          if (!reduced) diamond(w * cos(angle), y + h * sin(angle), 14, '#fff4a3');
        }
        icon(m.gear, r * 0.66, -71, 65);
      } else {
        const radius = max(56, r * 0.67);
        for (let side of [-1, 1]) {
          c.save();
          c.scale(side, 1);
          c.beginPath();
          c.ellipse(0, -62, radius, 45, 0, -0.8, 0.8);
          c.strokeStyle = color + 'cc';
          c.lineWidth = 4;
          c.stroke();
          for (let i = -2; i <= 2; i++) {
            const angle = i * 0.4;
            c.save();
            c.translate(radius * cos(angle), -62 + 45 * sin(angle));
            if (i === 0) {
              c.rotate(PI / 4);
              icon(m.gear, 0, 0, r * 0.56);
            } else {
              c.rotate(angle);
              const len = r * (abs(i) === 1 ? 0.27 : 0.2);
              c.beginPath();
              c.moveTo(-3, -7);
              c.lineTo(len, 0);
              c.lineTo(-3, 7);
              c.closePath();
              c.lineJoin = 'round';
              c.strokeStyle = '#473995';
              c.lineWidth = 4;
              c.stroke();
              c.fillStyle = color;
              c.fill();
              ray(0, -2, len * 0.64, 0.08, '#fff', 3);
            }
            c.restore();
          }
          c.restore();
        }
      }
    }

    function melee(m, hero) {
      const pose = window.SproutMotion.meleePose(m, reduced);
      const color = items[m.gear].color;
      c.save();
      c.translate(hero.x, hero.y);
      c.scale(m.dir, 1);
      c.translate(pose.x, pose.y);
      c.rotate(pose.angle);
      if (m.kind === 'vortex' || m.kind === 'spike') surround(m, pose, color);
      else {
        if (m.kind === 'crescent' && m.beat > 0 && !reduced) {
          // 弯刀回手能扫到身后，腰间的环弧指示回扫范围。
          c.beginPath();
          c.ellipse(12, -67, 93, 27, -0.16, -0.43, 3.59);
          c.strokeStyle = color + 'b3';
          c.lineWidth = 8;
          c.stroke();
          c.strokeStyle = '#fffad4';
          c.lineWidth = 2;
          c.stroke();
        }
        c.translate(54, -81);
        c.save();
        if (m.kind === 'hammer') hammer(m, pose, color);
        else if (m.kind === 'drill') drill(m, pose, color);
        else sweep(m, pose, color);
        c.restore();
        // 盖住施法时展开的手指，握紧武器的金边小手套放到柄前。
        ellipse(1, -2, 13, 11, '#99571d', '#572b27', 2, -0.5);
        ellipse(2, -4, 11, 9, '#ffcc58', '#ffe69f', 1.5, -0.5);
        ellipse(-4, -5, 5, 7, '#ffe789', '#b56322', 1.3, 0.68);
        ray(4, -8, 5, 0.9, '#b56322', 1.6);
        ray(0, -5, 6, 0.9, '#b56322', 1.6);
      }
      c.restore();
    }

    function hand(s, hero, t) {
      const moving = hero.on && abs(hero.dx) > 25;
      const phase = (1 - s.cast / 0.24) / (moving ? 0.46 : 0.82);
      if (!(phase < 1) || s.hurt > 0.28 * 0.28) return;
      const id = s.gear, color = items[id].color;
      const release = reduced ? 0 : sin(phase * PI);
      c.save();
      c.translate(hero.x, hero.y);
      c.scale(s.dir, 1);
      c.translate(5 * release, moving ? -6 * release : 0);
      if (!reduced && !hero.on) c.rotate(max(-0.11, min(0.11, (hero.dy || 0) * 0.00022)));
      c.translate(51, -79);
      if (!reduced) halo(5, 0, 32, color);
      if (id >= 13 && id <= 15) {
        c.rotate((id === 14 ? 0.23 : 0.46) - release * 0.1);
        icon(id, 9, -15, id === 14 ? 74 : 67);
        if (!reduced) diamond(34, id === 14 ? -15 : -29, 6 + release * 10, '#fffbc5');
      } else {
        c.translate(17, -5);
        if (!reduced) arc(30, t * 5, PI * 0.72, '#fffacd', 3);
        icon(id, 0, 0, 46 + release * 5);
      }
      c.restore();
    }
    // 朝向弹头的渐细尾迹。彩笔留下三色笔触，其余魔法用各自的光色。
    function trail(b, color) {
      const len = min(121, b.age * hypot(b.vx, b.vy)), w = min(22, b.r * 0.73);
      if (len < 2) return;
      if (b.gear === 32) {
        for (let j = -1; j <= 1; j++) ray(-len, 9 * j, len, 0, paints[j + 1] + 'da', 10);
      } else {
        const fill = c.createLinearGradient(-len, 0, 0, 0);
        fill.addColorStop(0, color + '00');
        fill.addColorStop(0.68, color + 'b0');
        fill.addColorStop(1, '#fffde6');
        c.beginPath();
        c.moveTo(0, -w);
        c.quadraticCurveTo(-len * 0.56, -w * 0.24, -len, 0);
        c.quadraticCurveTo(-len * 0.56, w * 0.24, 0, w);
        c.fillStyle = fill;
        c.fill();
      }
    }
    function laser(b, color) {
      // 光束从枪口射出。连发时每道光只留一小段，避免旧光束横跨整个屏幕。
      const dx = b.originX + Math.sign(b.vx) * 62 - b.x, dy = b.originY - 25 - b.y;
      const len = min(163, hypot(dx, dy));
      if (b.age < 0.033) return;
      c.rotate(atan2(dy, dx));
      ray(0, 0, len, 0, '#4531aa8a', 19);
      ray(0, 0, len, 0, color, 12);
      ray(0, 0, len, 0, '#efffff', 5);
      if (!reduced) for (let i = 65; i < len; i += 94)
        diamond(i, sin(i) * 11, 8, '#fff59f', i);
      diamond(0, 0, b.r * 1.3, '#ffffff');
    }
    function projectile(b, t) {
      const { gear: id, r } = b, color = items[id].color;
      const time = reduced ? 0 : t;
      if (id === 15) return laser(b, color);
      if (!reduced) halo(0, 0, min(73, r * 1.85), color);
      c.rotate(atan2(b.vy, b.vx));
      if (b.vx < 0) c.scale(1, -1);
      if (!reduced) trail(b, color);
      if (id <= 14) {
        ellipse(0, 0, 1.52 * r, r * 0.8, color, '#30338e', 3);
        ellipse(2, -1, r, r * 0.49, '#ffffeb');
        diamond(r, 0, r * 0.92, '#fffac4');
      } else if (id <= 18) {
        // 三道火舌长度不同，龙焰的头部始终朝向飞行方向。
        for (let i = -1; i <= 1; i++) {
          const len = r * (i ? 1.39 : 1.96) + 4 * sin(time * 18 + i);
          ellipse(-len * 0.5, i * r * 0.52, len * 0.72, r * 0.44, i ? '#ff782b' : '#ffda31', null, 0, -i * 0.18);
        }
        c.rotate(id === 16 ? -PI / 2 : 1.18);
        if (id === 16) icon(id, 0, 0, r * 2.25);
        else stamp('gear3', 0, 0, r * (id === 18 ? 1.78 : 2.16));
      } else if (id <= 21) {
        c.rotate(time * 3);
        icon(id, 0, 0, r * 2.35);
        if (id === 21) for (let j = 0; j < 5; j++) {
          diamond(r * 1.09, 0, 7, '#edffff');
          c.rotate(tau / 5);
        }
      } else if (id <= 27) {
        c.rotate(0.15 * sin(time * 12));
        icon(id, 0, 0, 2.23 * r);
        if (id === 27) arc(1.2 * r, -0.8, 1.6, '#fffbc4', 4);
      } else if (id <= 38) {
        arc(r * 1.16, time * 6, 4.38, '#fffec5', 3);
        icon(id, 0, 0, 2.27 * r);
      } else {
        ellipse(0, 0, r, r, '#ddd8ffad', '#fff', 3);
        icon(id, 0, 0, r * 1.82);
        ellipse(-r * 0.61, -r * 0.61, 6, 3, '#fff', null, 0, -0.7);
      }
    }

    // 范围和时间均由事件决定。尽量让波纹保持透明，以免挡住脚下的路。
    function wave(a) {
      const { gear: id, radius } = a, color = items[id].color;
      const u = a.age / a.life;
      const f = reduced ? 1 : 1 - (1 - u) ** 3;
      const r = radius * f;
      const burst = a.type === 'burst';
      c.save();
      c.translate(a.x, a.y);
      c.globalAlpha = min(0.83, 1.6 * (1 - u));
      ellipse(0, 0, r, r, color + '18', color, burst ? 12 : 8);
      ellipse(0, 0, r, r, null, '#fffcda', 3);
      if (id === 11 || id === 12) {
        // 锤子落地扬起一排碎石，雷光与闪电链共用命中点。
        ellipse(0, 36, r, 17 * f, color + '45', '#fff9c1', 4);
        for (let i = -4; i <= 4; i++) {
          const dy = sin(u * PI) * (58 + 42 * cos(i * 4));
          diamond(i * r * 0.24, 34 - dy, 21 * (1 - u), '#fffaaf', i * f);
        }
      } else if (!reduced) {
        const count = burst ? 24 : 12;
        for (let i = 0; i < count; i++) {
          const angle = i * tau / count;
          const d = r * (0.69 + 0.21 * cos(i * 4.7));
          const x = d * cos(angle), y = d * sin(angle);
          const size = (1 - u * 0.65) * (i % 2 ? 11 : 21);
          if (burst) {
            if (id === 38) ray(r * 0.91 * cos(angle), r * 0.91 * sin(angle), r * (i % 2 ? 0.03 : 0.07), angle, '#fff9cb', 4);
            if (i % 3 === 0) stamp('star', x, y, size * 2.9);
            else diamond(x, y, size, '#fff9df', angle);
          } else if (id === 32) {
            ellipse(x, y, size * 1.4, size * 0.85, paints[i % paints.length], '#fffbde', 2, angle);
          } else if (id >= 25 && id <= 27) {
            ellipse(x, y, size, size, '#ffce4a', '#fff9ca', 3);
            diamond(x, y, size * 0.8, '#fff', angle);
          } else if (id >= 19) {
            diamond(x, y, size * 1.5, '#fff', angle);
            diamond(x, y, size, '#78daff', angle);
          } else {
            const lift = id === 17 ? 64 * sin(PI * u) : 0;
            ray(x, y - lift, size * 1.8, angle, '#ff7b24', size);
            ray(x, y - lift, size * 1.5, angle, '#fff497', size * 0.52);
          }
        }
      } else if (burst) icon(id, 0, -93, 55);
      c.restore();
    }

    // 盾和时钟跟随角色，不依赖正在使用的武器，换装后也能看清剩余效果。
    function status(s, hero, t) {
      if (!s.dreamShield && !s.slow) return;
      c.save();
      c.translate(hero.x, hero.y - 72);
      if (s.dreamShield) {
        ellipse(0, 0, 77, 78, '#b8adff16', '#9070f6aa', 7);
        ellipse(0, 0, 77, 78, null, '#fffbee', 3);
        arc(70, -2.53, 0.45, '#c8ffff', 5);
        for (let i = 0; i < 4; i++) {
          const a = i * PI / 2 + 0.6 + (reduced ? 0 : t * 0.74);
          diamond(77 * cos(a), 77 * sin(a), 11, '#ffef7f', a);
        }
      }
      if (s.slow > 0) {
        c.translate(-81 * (hero.dir || 1), -15);
        ellipse(0, 0, 20, 20, '#302361', '#f3eeff', 4);
        arc(16, -PI / 2, tau * s.slow / 3, '#abffff', 5);
        ray(0, 0, 10, -PI / 2, '#fff', 3);
        ray(0, 0, 8, 0.32, '#ffdf6c', 4);
      }
      c.restore();
    }
    function sleep(a, hero, f) {
      const x = hero.x - (hero.dir || 1) * 64;
      const y = hero.y - 111 - (reduced ? 28 : f * 34);
      if (a.heal) {
        text('♥', x, y, 35, '#ff658c', '#fff');
        text('+1', x + 33, y, 29, '#fff', '#ab2a65');
      } else icon(a.gear, x, y, 46);
      if (!reduced) text('z', x - 23, y - 21, 20, '#fff', '#6653ad');
    }
    return { hand, melee, projectile, wave, status, sleep };
  };
})();
