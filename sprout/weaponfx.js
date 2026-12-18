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
    // 掌心和施法帧采用 motion.js 中的出手时机。剑柄和锤柄绕手腕挥出。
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
      if (id <= 8) {
        const size = id === 6 ? 97 : 77;
        const sweep = reduced ? 0.4 : 1 - (1 - phase) ** 2;
        c.rotate(-0.49 + sweep * 1.58);
        if (!reduced) {
          arc(size * 0.87, -1.86, 0.93, color + '99', 10);
          arc(size * 0.87, -1.66, 0.76, '#fffad3', 4);
        }
        icon(id, size * 0.3, -size * 0.3, size);
      } else if (id <= 12) {
        // 锤子本身已经飞出，手中只留下投掷弧线。
        if (!reduced) arc(31, -1.8, 2.1, '#fff9ae', 4);
        diamond(1, 0, 12, '#fff9c6');
      } else if (id <= 15) {
        c.rotate((id === 14 ? 0.23 : 0.46) - release * 0.1);
        icon(id, 9, -15, id === 14 ? 74 : 67);
        if (!reduced) diamond(34, id === 14 ? -15 : -29, 6 + release * 10, '#fffbc5');
      } else if (id >= 31 && id <= 36) {
        c.rotate(0.61);
        icon(id, 15, -15, 64);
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
    function slash(id, r, color, time) {
      c.save();
      c.scale(r, r);
      // 蝶翼的上下两片翅瓣跟随同一束剑气。
      if (id === 8) {
        for (const side of [-1, 1]) {
          const a = side * (0.57 + 0.19 * sin(time * 14));
          ellipse(-0.25, side * 0.45, 0.69, 0.27, '#ed8affca', '#fff8ee', 0.055, a);
          ellipse(-0.34, side * 0.17, 0.43, 0.15, '#8f7df8', '#ffd2fa', 0.05, -a * 0.3);
          diamond(-0.5, side * 0.59, 0.15, '#fff690');
        }
      }
      const tip = id === 6 ? -0.79 : -0.54;
      const fill = c.createLinearGradient(-0.65, 0, 0.92, 0);
      fill.addColorStop(0, color + '66');
      fill.addColorStop(0.65, color);
      fill.addColorStop(1, '#ffffd7');
      c.beginPath();
      c.moveTo(tip, -1.12);
      c.bezierCurveTo(1.4, -0.97, 1.4, 0.97, tip, 1.12);
      c.quadraticCurveTo(id === 6 ? 1.02 : 1.31, 0, tip, -1.12);
      c.lineJoin = 'round';
      c.strokeStyle = '#27318c9e';
      c.lineWidth = 0.16;
      c.stroke();
      c.strokeStyle = '#fffce8';
      c.lineWidth = 0.072;
      c.stroke();
      c.fillStyle = fill;
      c.fill();
      if (id === 7) arc(0.9, -1.07, 2.14, '#ffe75c', 0.075);
      diamond(0.74, -0.18, 0.29, '#ffffed', 0.24);
      c.restore();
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
    function needle(id, r, color) {
      if (id === 35) {
        arc(r, 2.26, 1.76, '#fff9ae', 5);
        arc(r * 1.6, 2.48, 1.32, '#82f6ff', 4);
      }
      c.scale(r, r);
      c.beginPath();
      c.moveTo(-1.34, 0);
      c.lineTo(-0.49, -0.53);
      c.lineTo(1.67, 0);
      c.lineTo(-0.49, 0.53);
      c.closePath();
      c.fillStyle = color;
      c.lineJoin = 'round';
      c.strokeStyle = id === 36 ? '#532091' : '#103c7b';
      c.lineWidth = 0.32;
      c.stroke();
      c.fill();
      ray(-0.73, -0.14, 1.87, 0.05, '#fff', 0.18);
      diamond(-0.44, 0, 0.72, '#fffdd2');
    }
    function projectile(b, t) {
      const { gear: id, r } = b, color = items[id].color;
      const time = reduced ? 0 : t;
      if (id === 15) return laser(b, color);
      if (!reduced) halo(0, 0, min(73, r * 1.85), color);
      c.rotate(atan2(b.vy, b.vx));
      if (b.vx < 0) c.scale(1, -1);
      if (!reduced) trail(b, color);
      if (id <= 8) {
        slash(id, r, color, time);
      } else if (id <= 12) {
        c.rotate(time * (id === 10 ? 13 : 8));
        arc(r, -2.4, 1.85, '#ffe79e', 5);
        icon(id, 0, 0, 2.23 * r);
        if (id === 12) diamond(r * 0.8, -r * 0.58, 14, '#fff');
      } else if (id <= 14) {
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
      } else if (id <= 24) {
        c.rotate(time * (b.returning ? -11 : 11));
        arc(r * 1.14, 0, 2.57, '#fffce1', 3);
        arc(r * 1.14, PI, 2.57, b.returning ? '#ffe357' : '#fffce1', 3);
        icon(id, 0, 0, 2.2 * r);
      } else if (id <= 27) {
        c.rotate(0.15 * sin(time * 12));
        icon(id, 0, 0, 2.23 * r);
        if (id === 27) arc(1.2 * r, -0.8, 1.6, '#fffbc4', 4);
      } else if (id <= 30) {
        icon(id, 0, 0, 2.18 * r);
        for (let j = -1; j <= 1; j++) {
          const x = (0.86 - 0.2 * j) * r * cos(time * 10 + j * 2.4);
          ellipse(x, j * r * 0.54, 0.24 * r, 0.054 * r, '#ecffff', null, 0, -0.27);
        }
      } else if (id <= 33) {
        ellipse(-7, 0, r * 0.47, r, null, '#fffacd', 3, 0.2 * sin(time * 22));
        c.rotate(PI / 4);
        icon(id, 0, 0, 2.63 * r);
      } else if (id <= 36) {
        needle(id, r, color);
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
    return { hand, projectile, wave, status, sleep };
  };
})();
