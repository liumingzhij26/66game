// 远程手势、弹道和接触点。只读战斗时钟与世界坐标，暂停、顿帧和换装不会错拍。
(() => {
  'use strict';
  const { PI, abs, sin, cos, atan2, min, max, hypot } = Math;
  const tau = 2 * PI;
  const white = '#fffef0', gold = '#ffda4d', mint = '#7cffe5', pink = '#ff77bc';
  const relay = ['#ff7065', '#68ecff', '#76ff98'];

  window.SproutRangeFX = ({ c, items, reduced, stamp, ellipse, halo, ray, diamond, text, arc, icon, glove }) => {
    // 双枪的两道弹光各有自己的颜色；回旋飞星返程时变绿。
    function hue(b) {
      if (b.gear === 2 && b.returning) return mint;
      if (b.gear === 14 && b.index) return pink;
      return items[b.gear].color;
    }
    function glint(x, y, size, color, a = 0) {
      diamond(x, y, size, color, a);
      diamond(x, y, size * .61, white, a);
    }
    function ticks(r, a, n) {
      for (let i = 0; i < n; i++) {
        const t = a + i * tau / n;
        ray(r * cos(t), r * sin(t), r * (i % 3 ? .12 : .27), t, i % 3 ? white : gold, 3);
      }
    }
    function gun(id, kick, flash, color, second) {
      // 星豆枪向上弹，双枪交错开火，光枪沿炮身向后坐。
      c.save();
      c.translate(12, id === 14 ? -10 : -3);
      if (id === 14) {
        // 两把枪同时出弹，分别绕握把回弹。上方红枪的归位比下方稍迟。
        for (const side of [-1, 1]) {
          const recoil = side > 0 ? kick : second;
          c.save();
          c.translate(-8 * recoil, -2 * recoil);
          c.rotate(-recoil * (side > 0 ? .095 : .17));
          if (flash) glint(29, side > 0 ? 6 : -21, 16 * flash, side > 0 ? pink : gold);
          c.scale(side, 1);
          c.beginPath();
          c.rect(-42, side > 0 ? -3 : -42, 84, side > 0 ? 45 : 39);
          c.clip();
          c.rotate(.25);
          icon(id, 0, 0, 78);
          c.restore();
        }
      } else {
        c.translate(-(id === 15 ? 10 : 6) * kick, -kick);
        c.rotate(-kick * (id === 15 ? .05 : .24));
        c.save();
        c.rotate(.38);
        icon(id, 0, 0, 70);
        c.restore();
        if (flash) {
          if (id === 15) ellipse(33, -6, 7, 27 * flash, null, mint, 4);
          glint(30, -6, (id === 15 ? 31 : 18) * flash, color);
        }
      }
      c.restore();
      c.translate(0, 6);
      c.scale(.85, .85);
      glove();
    }
    function hand(s, hero) {
      const k = s.kick;
      if (!k || k.gear !== s.gear || s.hurt > .28 * .28) return;
      const id = k.gear, color = items[id].color;
      const pose = window.SproutMotion.attackPose({ hero, kick:k, cast:s.cast, gear:id, reduced });
      if (!pose || k.age >= k.duration) return;
      // 后坐跟着这一发的时间，落地、停跑都不会把动作跳回起点。
      const push = reduced ? 0 : sin(PI * min(1, k.age / .16));
      const recoil = duration => {
        if (reduced) return 0;
        const p = min(1, k.age / duration);
        // 很快推回，越过平衡点一点再收住。
        return k.force * sin(p * 2 * PI) * (1 - p) ** 2 * 1.62;
      };
      const kick = recoil(id === 13 ? .10 : .145);
      const flash = reduced ? 0 : max(0, 1 - k.age / .095);
      const aim = atan2(sin(k.angle), k.dir * cos(k.angle));
      c.save();
      c.translate(hero.x, hero.y);
      c.scale(k.dir, 1);
      c.translate(pose.handX, pose.handY);
      const open = pose.open;
      c.globalAlpha *= open;
      c.rotate(aim + (reduced ? 0 : .38 * (1 - open)));
      if (!reduced && k.age < .13) {
        c.save();
        c.globalAlpha *= 1 - k.age / .13;
        halo(10, 0, 24 + flash * 19, color);
        c.restore();
      }
      if (id >= 13 && id <= 15) {
        gun(id, kick, flash, color, id === 14 ? recoil(.19) : 0);
      } else if (id === 0) {
        c.rotate(.63 - kick * .43 + push * .32);
        icon(id, 9, -18, 71);
        if (flash) glint(24, -34, 23 * flash, gold);
        c.scale(.8, .8);
        glove();
      } else if (id === 2 || (id >= 25 && id <= 27)) {
        // 飞星甩腕向前，炸弹脱手后只留下扬起的引线火星。
        if (!reduced) {
          c.rotate((id === 2 ? -.95 : .72) * push);
          const span = (id === 2 ? 2.6 : 1.6) * (.3 + .7 * push);
          arc(23, -1.4, span, color + 'a0', 9);
          arc(23, -1.4, span, white, 3);
        }
        if (id === 26) for (let j = 0; j < 3; j++) glint(10 + 6 * j, -18 + 11 * j, 10, relay[j]);
        else if (id === 27) ellipse(18, 0, 8, 17, null, color, 4);
        else glint(24, 0, 11 + flash * 9, color, push);
      } else {
        c.translate(19 - 6 * kick, -4);
        if (!reduced) {
          if (id === 18) {
            if (flash) for (let i = -1; i <= 1; i++)
              ray(12, i * 4, 32 * flash, .34 * i, i ? '#ff7b2c' : gold, 8 * Math.sqrt(flash));
          } else if (id === 17 || id === 3) {
            for (let j = 0; j < 4; j++) glint(11 * j, -15 - j * kick * 8, 9 * flash, gold);
          } else if (id === 4) {
            ellipse(0, 0, 16 + 8 * push, 16 + 8 * push, null, white, 3);
          } else if (id === 16) {
            for (let j = 0; j < 3; j++) diamond(j * 10, -push * (j + 2) * 6, 7, gold);
          } else if (id === 19) ticks(15, push, 6);
          else if (id === 20) petals(10 + 9 * push, 5, color);
          else if (id === 21) ellipse(0, 0, 30, 10, null, white, 3, -.42 * push);
          else if (id === 37) stamp('star', 0, 0, 30 + 9 * push);
          else if (id === 38) ticks(24, push * .3, 12);
          else if (id === 39) ellipse(3, 0, 30, 26, '#fff4', white, 3);
          else arc(27, -1 + 3 * push, id === 40 ? PI : 1.9, white, 3);
        }
        // 火球、冰星这类魔法离手后只留一颗小光点，避免看成两枚。
        if (id === 17 || id === 40) icon(id, 0, 0, 42 + flash * 6);
        else glint(0, 0, 12 + flash * 11, color, push);
      }
      c.restore();
    }

    // 枪管从掌心再伸出约 40 像素。枪口只负责起始闪光和尾迹，弹头始终沿实际弹道飞行。
    function muzzle(b) {
      const aim = atan2(b.vy, b.vx), twin = b.gear === 14;
      const x = twin ? 40 : 41, y = twin ? (b.index ? -4 : -31) : -9;
      return {
        x: b.originX + b.dir * 21 + cos(aim) * x - b.dir * sin(aim) * y,
        y: b.originY + 7 + sin(aim) * x + b.dir * cos(aim) * y,
      };
    }
    // 尾巴沿真实轨迹逐段收细，弹跳与急转弯处不再画穿地面的直线。
    function trail(b, color, muzzlePoint) {
      const points = b.trail;
      if (!points?.length) return;
      const id = b.gear, n = points.length;
      if (id === 25 || id === 26 || id === 39 || id === 4) {
        c.save();
        for (let i = 0; i < n; i += 2) {
          const f = (i + 1) / n, r = 2 + b.r * f * .31;
          const fill = id === 26 ? relay[(i / 2) % 3] : id === 25 ? '#ffe2bf' : white;
          c.globalAlpha = .15 + .6 * f;
          ellipse(points[i].x - b.x, points[i].y - b.y, r, r, fill, color, 1.6);
        }
        c.restore();
        return;
      }
      const w = b.r * (id === 3 || id === 18 || id === 21 || b.charged ? .74 : .48);
      const dx = -sin(b.angle) * w, dy = cos(b.angle) * w;
      const tail = muzzlePoint || points[0];
      const x = tail.x - b.x, y = tail.y - b.y;
      const fill = c.createLinearGradient(x, y, 0, 0);
      fill.addColorStop(0, color + '18');
      fill.addColorStop(.68, color + 'cd');
      fill.addColorStop(1, white);
      c.beginPath();
      c.moveTo(x, y);
      for (let i = 1; i < n && !muzzlePoint; i++) {
        const p = points[i];
        c.lineTo(p.x - b.x + dx * i / n, p.y - b.y + dy * i / n);
      }
      c.lineTo(dx, dy);
      c.lineTo(-dx, -dy);
      for (let i = n - 1; i > 0 && !muzzlePoint; i--) {
        const p = points[i];
        c.lineTo(p.x - b.x - dx * i / n, p.y - b.y - dy * i / n);
      }
      c.fillStyle = fill;
      c.fill();
      if (id === 0 || id === 21 || id >= 37)
        for (let i = 2; i < n; i += 3)
          diamond(points[i].x - b.x, points[i].y - b.y + (i % 2 ? 1 : -1) * w, 3 + 5 * i / n, white);
    }
    function beam(b, color, tip) {
      const dx = tip.x - b.x, dy = tip.y - b.y;
      // 限制光束的长度，连发时仍能读清前后两枪。
      const len = min(reduced ? 78 : 186, hypot(dx, dy));
      c.rotate(atan2(dy, dx));
      ray(0, 0, len, 0, '#4531aaac', 20);
      ray(0, 0, len, 0, color, 12);
      ray(0, 0, len, 0, white, 5);
      if (!reduced && len > 54) {
        ellipse(len * .4, 0, 5, 16, null, '#d8c3ff', 3, .2);
        diamond(len * .7, -9, 8, gold);
      }
      glint(0, 0, b.r * 1.45, color);
    }
    function flame(b, t) {
      const len = min(b.r * (2.77 + sin(21 * t) * .23), b.age * 631);
      c.save();
      c.scale(len, b.r);
      c.beginPath();
      c.moveTo(0, -.92);
      c.quadraticCurveTo(-.46, -1.12, -.76, -.58);
      c.lineTo(-.52, -.54);
      c.quadraticCurveTo(-.68, -.18, -1, -.25);
      c.quadraticCurveTo(-.83, .3, -.5, .38);
      c.lineTo(-.77, .6);
      c.quadraticCurveTo(-.46, 1, 0, .93);
      const fill = c.createLinearGradient(-1, 0, 0, 0);
      fill.addColorStop(0, '#ff461fe0');
      fill.addColorStop(.55, '#ff9922');
      fill.addColorStop(1, '#fff6a6');
      c.fillStyle = fill;
      c.fill();
      c.restore();
    }
    function magma(r, t) {
      c.rotate(t * 7);
      ellipse(0, 0, r, r, '#ed4919', '#ffca47', 3);
      c.save();
      c.scale(r, r);
      c.beginPath();
      c.moveTo(-.14, -.95);
      c.lineTo(.66, -.7);
      c.lineTo(.89, -.29);
      c.lineTo(.56, -.43);
      c.lineTo(.12, -.19);
      c.lineTo(-.03, -.44);
      c.closePath();
      c.moveTo(-.95, -.15);
      c.lineTo(-.69, -.73);
      c.lineTo(-.38, -.9);
      c.lineTo(-.23, -.32);
      c.lineTo(-.48, -.15);
      c.lineTo(-.3, .43);
      c.lineTo(-.78, .49);
      c.closePath();
      c.moveTo(.13, .23);
      c.lineTo(.5, -.16);
      c.lineTo(.95, .06);
      c.lineTo(.62, .74);
      c.lineTo(-.09, .91);
      c.closePath();
      c.fillStyle = '#572044';
      c.fill();
      c.restore();
      glint(-.15 * r, 0, r * .56, gold, .34);
      diamond(.78 * r, -.19 * r, .25 * r, gold);
    }
    function projectile(b) {
      const { gear: id, r } = b, color = hue(b);
      const t = reduced ? 0 : b.age, a = b.angle;
      c.save();
      const tip = id >= 13 && id <= 15 ? muzzle(b) : null;
      if (tip && b.distance < 59 && b.span > 124) {
        // 弹头在枪膛内的前几帧由枪口闪光代替。
        c.restore();
        return;
      }
      if (id === 15) {
        beam(b, color, tip);
        c.restore();
        return;
      }
      if (!reduced) {
        trail(b, color, tip && b.distance < 149 ? tip : null);
        halo(0, 0, min(82, r * (b.charged ? 2.6 : 1.82)), color);
      }
      c.rotate(a);
      if (cos(a) < 0) c.scale(1, -1);
      if (id === 0) {
        if (b.charged) {
          arc(1.14 * r, -t * 7, 4, white, 3);
          diamond(-r, -r * .67, 10, white);
        }
        c.rotate(t * 6);
        stamp('star', 0, 0, 2.24 * r);
      } else if (id === 2) {
        c.rotate(t * (b.returning ? -18 : 18));
        for (let i = 0; i < 2; i++) {
          arc(1.14 * r, i * PI, 2.33, color, 5);
          arc(1.14 * r, i * PI, 1.62, white, 2);
        }
        icon(id, 0, 0, 2.2 * r);
      } else if (id === 3) {
        if (!reduced) flame(b, t);
        c.rotate(1.21);
        icon(id, 0, 0, 2.18 * r);
      } else if (id === 4) {
        c.rotate(6 * t);
        ellipse(0, 0, r, r, '#defaff', white, 4);
        icon(id, 0, 0, 1.87 * r);
        for (let j = 0; j < 3; j++) {
          ellipse(r, 0, r * .14, r * .2, white);
          c.rotate(tau / 3);
        }
      } else if (id === 13) {
        const length = b.volley % 3 === 0 ? 1.78 : 1.29;
        ellipse(0, 0, r * length, .87 * r, color, '#2557b6', 3);
        ellipse(1, -2, r * length * .71, .44 * r, white);
        if (b.volley % 3 === 0) glint(-r, -5, r, gold);
      } else if (id === 14) {
        c.scale(1.85, 1);
        glint(0, 0, r * 1.32, color);
        diamond(-r, 0, r * .56, white);
      } else if (id === 16) {
        c.rotate(-1.22 + .36 * sin(t * 16));
        icon(id, 0, 0, r * 2.38);
        glint(-r * .55, -r, 6, gold);
      } else if (id === 17) {
        if (!reduced) flame(b, t);
        magma(r, t);
      } else if (id === 18) {
        if (!reduced) flame(b, t);
        icon(id, 0, 0, 2.34 * r);
      } else if (id === 19 || id === 20 || id === 21) {
        if (id === 21) {
          for (let j = -1; j <= 1; j++)
            ellipse(-r * .26, r * .55 * j, 1.32 * r, r * .43, null, j ? '#c3faff' : '#cdacff', 4, -.2 + .12 * sin(t * 16));
        }
        c.rotate(t * (id === 20 ? -10 : 5));
        if (id === 20) petals(r * .83, 7, color);
        if (id === 19) glint(0, -r, .58 * r, white);
        icon(id, 0, 0, (id === 19 ? 2.49 : 2.05) * r);
      } else if (id === 25 || id === 26) {
        c.rotate(id === 25 ? 6 * t : .23 * sin(18 * t));
        icon(id, 0, 0, r * 2.45);
        glint(r * .79, -r * .91, 9 + 3 * sin(t * 40), gold);
      } else if (id === 27) {
        ray(-.5 * r, 0, r * 1.51, PI, '#ff8135', r * .58);
        ray(-.5 * r, 0, r * 1.28, PI, white, r * .31);
        arc(r * 1.2, -.9, 1.8, gold, 4);
        icon(id, 0, 0, r * 2.34);
      } else if (id === 37) {
        const glow = .1 * sin(t * 24);
        ellipse(0, 0, r * (1.21 + glow), r * (1.21 + glow), null, white, 3);
        c.rotate(t * 4);
        icon(id, 0, 0, 2.3 * r);
      } else if (id === 38) {
        ticks(1.08 * r, t * 3, 12);
        c.rotate(t * (3 + t * 5));
        icon(id, 0, 0, r * 2.12);
      } else if (id === 39) {
        c.rotate(-atan2(sin(a), abs(cos(a))) + .18 * sin(t * 8));
        ellipse(0, 0, r, r, '#ffd6f0ab', white, 3);
        icon(id, 0, 0, r * 1.86);
        ellipse(-r * .58, -r * .59, 6, 3, white, null, 0, -.7);
      } else if (id === 40) {
        c.rotate(t * 1.8);
        crescent(r, '#8655e8');
        diamond(r * .42, 0, r * .55, white);
      }
      c.restore();
    }
    function petals(distance, size, color) {
      c.save();
      for (let i = 0; i < 6; i++) {
        ellipse(distance, 0, size * 1.6, size * .74, color, white, 2);
        c.rotate(PI / 3);
      }
      c.restore();
    }
    function crescent(r, edge) {
      c.beginPath();
      c.arc(0, 0, r, .66, tau - .66);
      c.bezierCurveTo(-.46 * r, -r * .68, -.46 * r, r * .68, .79 * r, .61 * r);
      c.closePath();
      c.fillStyle = gold;
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = edge;
      c.stroke();
      arc(.78 * r, 3, 1.45, white, 2.5);
    }
    // 岩浆和小火苗的碎屑向上飞。其余的碎光沿弹头入射方向展开。
    function hit(a, f, color) {
      const id = a.gear, strong = a.heavy || a.charged;
      c.translate(a.x, a.y);
      if (reduced) {
        icon(id, 0, 0, strong ? 38 : 31);
        return;
      }
      const r = strong ? 36 : 25;
      const d = r * (.47 + 1.2 * f), size = r * (1 - .82 * f);
      halo(0, 0, r * (1.55 - f), color);
      if (id === 16 || id === 17) {
        const count = id === 17 ? 5 : 3;
        for (let i = 0; i < count; i++) {
          const x = i - (count - 1) / 2;
          const y = -d * (1.5 - .32 * abs(x)) + 45 * f * f;
          if (id === 17) ellipse(x * d * .56, y, size * .34, size * .49, '#e54920', gold, 3, .25 * x);
          else icon(id, x * d * .64, y, size * 1.06);
        }
      } else if (id === 39) {
        for (let i = 0; i < 4; i++) {
          const x = d * cos(1.9 * i), y = d * sin(1.9 * i) - f * 29;
          ellipse(x, y, size * .47, size * .47, '#ffc1d592', white, 2);
        }
        text('z', 7 + d * .24, -34 * f, 24, white, '#9d549e');
      } else if (id === 40) {
        crescent(d * .69, '#8765ef');
        for (let i = -1; i <= 1; i++) glint(d * .8, i * d * .56, size * .54, color);
      } else {
        c.rotate(a.angle);
        if (id === 0 || id === 37) {
          const n = id === 37 ? 8 : 5;
          for (let i = 0; i < n; i++) {
            c.rotate(tau / n);
            if (id === 37) ray(d, 0, size * .84, 0, i % 2 ? white : gold, 5);
            else stamp('star', d, 0, size * .79);
          }
          if (id === 37) stamp('star', 0, 0, size * 1.36);
        } else if (id === 2) {
          for (let i = 0; i < 3; i++) {
            const t = i * tau / 3 + 3.4 * f;
            arc(d, t, 1.5, a.returning ? mint : color, 8);
            arc(d, t, .94, white, 3);
          }
        } else if (id === 3 || id === 25 || id === 26) {
          const n = id === 26 ? 3 : 7;
          for (let i = 0; i < n; i++) {
            c.rotate(tau / n);
            if (id === 3) {
              ray(d * .62, 0, size, 0, '#fb532c', 12);
              ray(d * .62, 0, .81 * size, 0, gold, 6);
            } else if (id === 25) {
              ellipse(d, 0, size * .57, size * .53, '#ffc344', white, 4);
            } else {
              ellipse(d, 0, size * .87, size * .87, relay[i], white, 3);
              diamond(d, 0, size * .62, white);
            }
          }
        } else if (id === 4 || id === 19) {
          for (let j = 0; j < 6; j++) {
            c.rotate(PI / 3);
            if (id === 4) ellipse(d, 0, .41 * size, .41 * size, white, color, 3);
            else {
              ray(.41 * d, 0, size, 0, '#4eaaff', 5);
              glint(d, 0, size * .69, white);
            }
          }
        } else if (id === 13) {
          for (let j = -1; j <= 1; j++) {
            const t = j * .78;
            ray(d * cos(t), d * sin(t), size * .71, t, '#478cef', 6);
            ray(d * cos(t), d * sin(t), size * .65, t, white, 3);
          }
        } else if (id === 14 || id === 18) {
          const n = id === 14 ? 2 : 3;
          for (let j = 0; j < n; j++) {
            const t = id === 14 ? (j ? -.83 : .83) : -.93;
            const x = (n === 3 ? 15 * (j - 1) : 0) - cos(t) * d;
            const y = -sin(t) * d;
            ray(x, y, d * 2, t, j && n === 2 ? pink : color, 10);
            ray(x, y, d * 2, t, white, 4);
          }
        } else if (id === 15) {
          ellipse(0, 0, .37 * d, d, null, color, 5);
          ray(-d * .66, 0, d * 2.25, 0, '#a88bff', 10);
          ray(-d * .66, 0, d * 2.25, 0, white, 4);
        } else if (id === 20) {
          c.rotate(f * 1.24);
          petals(d * .86, .52 * size, color);
        } else if (id === 21) {
          for (let j = -1; j <= 1; j++)
            ellipse(0, j * d * .54, d * 1.25, d * .47, null, j ? white : '#b490ff', 4, -.3);
        } else if (id === 27) {
          for (let j = 0; j < 4; j++) {
            c.rotate(PI / 2);
            arc(d, -.53, 1.06, '#ff6934', 5);
            ray(d * .69, 0, 19, 0, white, 4);
          }
        } else if (id === 38) {
          ticks(d, .44 * f, 12);
          ray(0, 0, d * .8, -PI / 2 + 3.6 * f, white, 4);
          ray(0, 0, d * .6, .8, gold, 4);
        }
      }
      if (id !== 37) glint(0, 0, size, color, .33);
    }

    // 同编号的分裂小怪只让击中的一只受力。先压紧再回弹，首领的形变减半。
    function recoil(m, events) {
      for (let i = events.length - 1; i >= 0; i--) {
        const e = events[i];
        if (e.type !== 'rangedHit' || e.id !== m.id || e.age > .125) continue;
        if (abs(e.x - m.x) > m.r + 52 || abs(e.y - m.y) > m.r + 42) continue;
        const f = min(1, e.age / (e.heavy || e.charged ? .125 : .103));
        const spring = cos(f * 4.9) * (1 - f) * (m.boss ? .5 : 1);
        const squash = spring * (e.heavy || e.charged ? .25 : .16);
        c.translate(7 * spring * cos(e.angle), 5 * spring * sin(e.angle));
        c.rotate(e.angle);
        c.scale(1 - squash, 1 + squash * .6);
        c.rotate(-e.angle);
        return true;
      }
      return false;
    }
    return { hand, projectile, hit, recoil };
  };
})();
