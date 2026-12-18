// 工坊武器沿用战斗场景的画笔和时钟。弹心、半径与飞行方向全部取自 battle.js。
(() => {
  'use strict';
  const { abs, min, max, sin, cos, PI } = Math;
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
      if (!reduced && !m.waiting) {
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
        c.rotate(m.gear === 22 ? PI + 0.3 : reduced || m.waiting ? 0 : m.age * 18);
        icon(m.gear, 0, 0, r * 1.23);
      }
    }

    function hammer(m, pose, color) {
      const { dt, weight } = pose;
      // 抬锤时让锤头的闪电纹远离额头，落锤时回到原本的命中角度。
      const swing = pose.swing + .085 * max(0, -pose.swing);
      const size = 96 + (m.reach - 110) * 0.75;
      if (!reduced && !m.waiting && weight > 0.02) {
        const span = min(1.58, 1.96 * weight);
        arc(size * 0.58, swing - span, span, color + '99', 13);
        arc(size * 0.64, swing - span * 0.78, span * 0.78, '#fff8bd', 4);
      }
      c.rotate(swing);
      if (m.gear === 12 && !reduced && !m.waiting && abs(dt) < 0.085) {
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
      if (reduced || m.waiting) return;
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

    function glove() {
      // 盖住施法时展开的手指，握紧武器的金边小手套放到柄前。
      ellipse(1, -2, 13, 11, '#99571d', '#572b27', 2, -0.5);
      ellipse(2, -4, 11, 9, '#ffcc58', '#ffe69f', 1.5, -0.5);
      ellipse(-4, -5, 5, 7, '#ffe789', '#b56322', 1.3, 0.68);
      ray(4, -8, 5, 0.9, '#b56322', 1.6);
      ray(0, -5, 6, 0.9, '#b56322', 1.6);
    }
    function melee(m, hero) {
      const pose = window.SproutMotion.attackPose({ hero, melee:m, gear:m.gear, reduced });
      if (!pose) return;
      const color = items[m.gear].color;
      c.save();
      c.translate(hero.x, hero.y);
      c.scale(m.dir, 1);
      c.globalAlpha *= pose.open;
      const radial = m.kind === 'vortex' || m.kind === 'spike';
      if (radial && !m.waiting) {
        c.translate(pose.x, pose.y);
        c.rotate(pose.angle);
        surround(m, pose, color);
      } else {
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
        // 跳起挥锤、落地收剑时，手套和握柄始终跟着角色当帧的掌心。
        c.translate(pose.handX, pose.handY);
        c.rotate(pose.angle);
        if (m.waiting && !reduced) halo(5, -3, 17 + m.ready * 13, color);
        c.save();
        if (radial) icon(m.gear, 12, -3, 42);
        else if (m.kind === 'hammer') hammer(m, pose, color);
        else if (m.kind === 'drill') drill(m, pose, color);
        else sweep(m, pose, color);
        c.restore();
        glove();
      }
      c.restore();
    }

    // 刚换上的武器从腰间掠到手边。出招可以立刻打断，旧弹体仍由原武器绘制。
    function swap(a, hero) {
      const p = min(1, a.age / a.duration);
      const rise = reduced ? 1 : 1 - (1 - min(1, p / .62)) ** 3;
      const color = items[a.gear].color;
      c.save();
      c.translate(hero.x + (hero.dir || 1) * (31 + 31 * rise), hero.y - 46 - 30 * rise);
      c.globalAlpha *= min(1, (1 - p) / .38);
      if (!reduced) {
        c.rotate((hero.dir || 1) * (rise - 1) * .8);
        halo(0, 0, 38, color);
        diamond(19, -21, 10 * sin(PI * p), '#fffce0');
      }
      icon(a.gear, 0, 0, 30 + 22 * rise);
      c.restore();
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
          } else if (id === 27) {
            arc(r * .83, angle + u, .22, '#fff189', 5);
          } else if (id === 25 || id === 26) {
            const tint = id === 25 ? '#ffce4a' : paints[i % 3];
            ellipse(x, y, size, size, tint, '#fff9ca', 3);
            diamond(x, y, size * 0.8, '#fff', angle);
          } else if (id === 20) {
            ellipse(x, y, size * 1.55, size * .61, '#c6edff', '#fff', 3, angle);
          } else if (id === 21) {
            diamond(x, y, size * 1.5, '#fff', angle);
            diamond(x, y, size, '#78daff', angle);
          } else if (id === 16) {
            ellipse(x, y, size * .64, size * .82, '#ff6f28', '#ffed7c', 3, angle);
          } else if (id === 18) {
            arc(d, angle + u, .36, '#ff7b24', size * .72);
            arc(d, angle + u, .27, '#fff697', size * .38);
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
      if (s.swap && !s.melee && !s.kick && !s.hurt) swap(s.swap, hero);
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
    const range = window.SproutRangeFX?.({ c, items, reduced, stamp, ellipse, halo, ray, diamond, text, arc, icon, glove });
    return { range, melee, wave, status, sleep };
  };
})();
