// 彩虹门的坐标均相对门口地面，和实际的两条跑道、可点击范围共用一个锚点。
// 固定的门框只绘制一次。数字、选中光效和灵宠单独画，避免复用到上题的内容。
(() => {
  'use strict';
  const { PI, sin, cos, min, max } = Math;
  const turn = PI * 2;
  const ink = '#20345c', bronze = '#8e4216', white = '#fffef3';
  const rainbow = ['#fe5184', '#ff9329', '#ffe642', '#5ce699', '#24cfff', '#9473f9'];
  const cache = new Map();
  const limit = n => max(0, min(1, n));
  const ease = f => f * f * (3 - 2 * f);
  const cloudLift = s => ease((s.cloud || 0) * (1 - limit(s.after / .47)));
  // 角色与坐骑共用这个系数，入场时升起，出门后在下一次起跳之前落地。
  const riding = s => s.reduced ? Number(s.after < 0) : ease(limit(s.age * 4) * (1 - limit(s.after * 5)));
  const cy = lane => lane ? -75 : -255;

  function gradient(g, ...colors) {
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  const tint = (c, y, h, ...colors) => gradient(c.createLinearGradient(0, y, 0, y + h), ...colors);
  const gold = (c, y, h) => tint(c, y, h, white, '#fff47d', '#ffbb13', '#ec7412', '#ffc531');
  function shape(c, d, fill, line, width = 2) {
    const p = typeof d === 'string' ? new Path2D(d) : d;
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (line) {
      c.lineWidth = width;
      c.strokeStyle = line;
      c.stroke(p);
    }
  }
  function oval(c, x, y, rx, ry, fill, line, width) {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, 0, 0, turn);
    shape(c, p, fill, line, width);
  }
  function glow(c, x, y, w, color) {
    oval(c, x, y, w, w, gradient(c.createRadialGradient(x, y, 0, x, y, w), color, color.slice(0, 7) + '00'));
  }
  function glint(c, x, y, size, color = white) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    shape(c, 'M0-1 Q.1-.08 .78 0 Q.1 .08 0 1 Q-.1 .08 -.78 0 Q-.1-.08 0-1', color);
    c.restore();
  }
  function image(c, source, x, y, width, flip = false) {
    if (!source?.width) return;
    const h = width * source.height / source.width;
    c.save();
    c.translate(x, y);
    if (flip) c.scale(-1, 1);
    c.drawImage(source, -width / 2, -h / 2, width, h);
    c.restore();
  }
  function mirror(c, fn) {
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      fn();
      c.restore();
    }
  }

  function wings(c, dragon) {
    const fill = dragon ? gold(c, -55, 72) : tint(c, -55, 72, white, white, '#c6f8ff', '#74c5ff');
    mirror(c, () => {
      if (dragon) {
        shape(c, 'M75-27 Q95-61 134-52 Q110-38 126-15 Q104-17 106 6 Q91-1 82 19Z', fill, '#88222b', 4);
        shape(c, 'M72-23 Q101-70 140-53 Q108-50 82 0Z', tint(c, -58, 60, '#ffb642', '#ff3920', '#ac174d'), '#8e232a', 3);
        shape(c, 'M83-20 Q93-29 120-49 M99-34 L123-16 M93-27 L105 4', null, '#cc4221', 3);
        shape(c, 'M96-44 Q114-57 132-54', null, '#ffe69b', 3);
      } else {
        shape(c, 'M62-19 Q97-26 113-43 Q131-60 124-35 Q121-25 111-19 Q123-20 118-8 Q115 2 101 5 Q111 8 102 16 Q91 24 74 20Z', fill, '#4577ae', 3);
        shape(c, 'M82 2 Q107-8 115-21 M80 13 Q95 12 103 5', null, '#90d8ed', 4);
      }
    });
  }
  function frame(c, style, lane, art) {
    const key = style + lane;
    if (!cache.has(key)) {
      const paper = document.createElement('canvas');
      paper.width = 580;
      paper.height = 360;
      const g = paper.getContext('2d');
      g.setTransform(2, 0, 0, 2, 290, 180);
      g.lineJoin = g.lineCap = 'round';
      const rail = style === 'rail', dragon = style === 'dragon', cloud = style === 'cloud';
      const gem = lane ? '#b884ff' : '#56faff';
      const arch = new Path2D();
      if (dragon) arch.ellipse(0, 4, 79, 65, 0, 0, turn);
      else {
        arch.moveTo(-78, 62);
        arch.lineTo(-78, -3);
        arch.bezierCurveTo(-78, -86, 78, -86, 78, -3);
        arch.lineTo(78, 62);
      }
      if (dragon || cloud) wings(g, dragon);
      // 深色宝石内衬，让明暗不同的天空下数字都足够醒目。
      const windowFill = lane
        ? tint(g, -45, 108, '#322269', '#7341c7', '#b463f6', '#ff94e8')
        : tint(g, -45, 108, '#133978', '#116ace', '#12b6ea', '#8effef');
      shape(g, arch, windowFill, white, 28);
      shape(g, arch, null, dragon ? '#a52838' : rail ? '#663425' : ink, 23);
      if (rail || dragon || cloud) {
        shape(g, arch, null, dragon ? gold(g, -60, 94) :
          rail ? tint(g, -72, 116, '#fff7d1', '#df893b', '#8b4426') :
            tint(g, -73, 136, white, '#defcff', '#73d1ff', '#f5ffff'), 17);
        shape(g, arch, null, dragon ? '#ff7d19' : rail ? '#804129' : '#84baf5', 7);
        shape(g, arch, null, rail ? '#dc7a36' : white, 3);
      } else {
        // 六条同心彩虹，沿着门拱延伸到两边门柱。
        for (let i = 0; i < rainbow.length; i++) {
          g.save();
          const offset = i * 3.1 - 7.75;
          g.scale(1 - offset / 78, 1 - offset / 64);
          shape(g, arch, null, rainbow[i], 4.6);
          g.restore();
        }
        shape(g, 'M-76-28 Q-64-54-27-62', null, '#ffffffb3', 3);
      }
      mirror(g, () => {
        // 门楣镶片和立柱。
        if (!dragon) {
          shape(g, 'M67 12 L89 12 L91 58 L65 58Z', gradient(g.createLinearGradient(65, 0, 91, 0),
            '#925223', '#f5a51a', '#fffb90', '#ffa11c', '#a04016'), bronze, 2.4);
          shape(g, 'M73 18 L82 18 L82 56 L73 56Z', lane ? '#b087fc' : '#4ce1f7', '#8a5733', 2);
          shape(g, 'M62-1 Q77-11 94-1 L90 13 L66 13Z M65 47 L91 47 L95 61 L61 61Z', gold(g, 0, 16), bronze, 2.6);
          shape(g, 'M78-8 L87 1 L78 12 L69 1Z', gem, '#b77120', 2);
          glint(g, 76, 0, 4);
        }
        if (rail) {
          for (const [x, y] of [[73,-26],[53,-48],[29,-61]]) {
            oval(g, x, y, 5.6, 5.6, gold(g, y-5, 10), bronze);
            oval(g, x-1, y-2, 2, 1.4, white);
          }
        }
        if (dragon) {
          shape(g, 'M37-57 Q75-44 75-76 Q94-37 56-37Z', gold(g, -74, 38), bronze, 3);
          shape(g, 'M77-9 L89 7 L77 24 L66 7Z', gem, bronze, 3);
        }
      });
      if (cloud) {
        shape(g, 'M-90 70 C-125 69-117 36-92 41 Q-84 25-68 42 Q-51 35-39 51 H38 Q51 35 68 42 Q84 25 92 41 C117 36 125 69 90 70 Q0 87-90 70Z',
          tint(g, 41, 40, white, white, '#6dd2ff'), '#5696bc', 2.5);
      }
      if (!dragon) {
        shape(g, 'M-91 56 Q0 48 91 56 L98 70 Q0 81-98 70Z', gold(g, 52, 23), bronze, 3);
        shape(g, 'M-81 59 Q0 54 81 59', null, white, 3);
        shape(g, 'M-85 69 Q0 75 85 69', null, '#ffdb4a', 2);
      }
      // 顶部标志与数字分离。
      shape(g, 'M-28-67 Q0-50 28-67 L17-48 Q0-38-17-48Z', gold(g, -68, 24), bronze, 2.4);
      image(g, rail ? art.gem : art.star, 0, -61, rail ? 36 : 46);
      glint(g, -10, -70, 7);
      cache.set(key, paper);
    }
    c.drawImage(cache.get(key), -145, -90, 290, 180);
  }

  // 门前可选上、下道，穿门后上道在下一段起跳区之前并回地面。
  const upper = x => -180 * ease(limit((x + 370) / 250)) * (1 - ease(limit((x - 25) / 165)));
  function road(c, s, lane, t) {
    const rail = s.style === 'rail', active = lane === s.lane || (s.guide && s.correct === lane);
    const y = x => lane ? 0 : upper(x);
    const route = new Path2D();
    for (let x = -390; x <= 215; x += 5) {
      if (x === -390) route.moveTo(x, y(x));
      else route.lineTo(x, y(x));
    }
    c.save();
    c.globalAlpha *= active ? 1 : 0.8;
    const trace = (base, width, offset = 0) => {
      const colors = [base + '00', base, base, base, base + '00'];
      c.save();
      c.translate(0, offset);
      shape(c, route, null, gradient(c.createLinearGradient(-390, 0, 230, 0), ...colors), width);
      c.restore();
    };
    if (rail) {
      for (let x = -340; x < 184; x += 24) {
        c.save();
        c.translate(x, y(x) + 8);
        c.rotate(Math.atan2(y(x + 4) - y(x - 4), 8));
        shape(c, 'M-5-12H5V14H-5Z', '#e79048', '#663d30');
        c.restore();
      }
      trace('#643732', 9, 14);
      trace('#feb55e', 4, 14);
      trace(ink, 11);
      trace('#bde0ef', 6);
    } else {
      trace(s.style === 'dragon' ? '#b878fc' : '#2abcf6', 32, 5);
      if (s.style === 'rainbow') {
        rainbow.forEach((color, i) => trace(color, 5.5, i * 4.3 - 5));
      } else {
        trace(lane ? '#d1a8ff' : '#89fbff', 18, 6);
        trace(white, 5, 2);
        if (s.style === 'cloud') {
          for (let x = -245; x <= 175; x += 85) image(c, s.art.cloud, x, y(x) + 20, 96);
        }
      }
    }
    trace(active ? '#fff27f' : white, active ? 8 : 3, -5);
    for (let j = 0; j < 4; j++) {
      const x = -286 + (j * 42 + t * 54) % 168;
      c.save();
      c.translate(x, y(x) - 28);
      c.rotate(Math.atan2(y(x + 4) - y(x - 4), 8));
      c.globalAlpha *= limit((x + 286) / 40) * limit((-118 - x) / 40);
      if (active) {
        // 两条路都可走，只有主动选中的那条留下金色爪印。
        c.translate(0, j % 2 ? 6 : -5);
        oval(c, -4, 0, 9, 11, '#ffdc47', '#743c1b', 3);
        for (const y of [-10, 0, 10]) oval(c, y ? 6 : 10, y, 5, 4.7, '#fff584', '#743c1b', 2.5);
      } else {
        shape(c, 'M-5-9L5 0L-5 9', null, lane ? '#653591' : '#0b6c9e', 11);
        shape(c, 'M-5-9L5 0L-5 9', null, white, 6);
      }
      c.restore();
    }
    c.restore();
  }

  // 同时提示两扇门的触点，避免通过动效暗示正确答案。
  function tapCue(c, t) {
    const beat = (1 + cos(5 * t)) / 2;
    c.save();
    c.translate(-101, 7);
    oval(c, 0, 0, 15 + beat * 8, 15 + beat * 8, '#4abaff85', white, 3);
    c.translate(-10 + 10 * beat, 4);
    c.rotate(-.22);
    shape(c, 'M-49-9Q-39-19-31-14L-21-7L-5-7C5-7 5 6-5 6H-21Q-18 10-22 15Q-20 22-26 24Q-29 32-43 29Q-57 28-57 17V-1Z',
      tint(c, -12, 44, white, white, '#97d9ff'), '#12467b', 4);
    shape(c, 'M-22 6H-30M-22 15H-30', null, '#699cc6', 2.5);
    shape(c, 'M-65-8H-52V25H-65Z', gold(c, -8, 32), bronze, 3);
    c.restore();
  }

  function gate(c, s, lane, t) {
    const selected = s.lane === lane;
    const correct = s.correct === lane;
    const highlighted = s.after >= 0 ? s.lane >= 0 && correct : s.guide ? correct : selected;
    c.save();
    c.translate(0, cy(lane));
    if (!s.reduced && highlighted) {
      const zoom = 1.045 + 0.022 * sin(t * 6);
      c.scale(zoom, zoom);
    }
    if (s.after >= 0 && !highlighted) c.globalAlpha *= 0.45;
    glow(c, 0, 1, highlighted ? 179 : 137, highlighted ? '#fff591' : '#d5ffffe0');
    if (highlighted) {
      oval(c, 0, 4, 105, 86, '#fff88772', '#ffcf26', 6);
      oval(c, 0, 4, 101, 83, null, white, 4);
    }
    frame(c, s.style, lane, s.art);
    const value = String(s.options[lane]);
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.font = '900 ' + (value.length === 3 ? 66 : 85) + 'px Yuan, sans-serif';
    c.strokeStyle = '#152758';
    c.lineWidth = 12;
    c.strokeText(value, 0, 9, 115);
    c.strokeText(value, 0, 5, 115);
    c.lineWidth = 3;
    c.strokeStyle = white;
    c.strokeText(value, 0, 5, 115);
    c.fillStyle = highlighted ? tint(c, -26, 60, white, '#ffed5d', '#ffa92b') : white;
    c.fillText(value, 0, 5, 115);
    if (s.teaching && s.lane < 0 && s.remaining > 360) tapCue(c, t);
    if (highlighted) {
      // 开门前的标记只表示孩子的选择，不提前判断对错。
      const x = 112 + sin(t * 6) * 4;
      c.save();
      c.translate(x, 0);
      shape(c, 'M-15 0L6-17L6-9H21V9H6V17Z', gold(c, -16, 32), bronze, 4);
      c.restore();
    }
    for (let i = 0; i < 8; i++) {
      const a = i * turn / 8 + t * 0.45;
      const scale = 6 + 5 * sin(4 * t + 3 * i);
      glint(c, cos(a) * 103, sin(a) * 81, scale * (highlighted ? 1.5 : 1), highlighted ? '#fff892' : white);
    }
    c.restore();
  }

  // 未作答的第三条路线。云朵载着六六从两个数字之间经过，不能在下门留下选中光圈。
  // 人物、宠物和云共用同一变换，窄屏时也不移动车道上的触摸目标。
  function passenger(c, s) {
    const f = cloudLift(s);
    const ride = s.style === 'dragon' ? riding(s) * (1 - f) : 0;
    const {x, y} = s.hero;
    c.translate(x, y + (s.y - 119 - y) * f - 33 * ride);
    c.scale(1 - f * .32, 1 - f * .32);
    c.translate(-x, -y);
  }

  function cloudRide(c, s, t) {
    const f = cloudLift(s);
    if (!f) return;
    c.save();
    passenger(c, s);
    c.translate(s.hero.x, s.hero.y);
    c.globalAlpha *= f;
    for (let i = 0; i < 3; i++) {
      const u = (i / 3 + t * .9) % 1;
      oval(c, -68 - 129 * u, 14 + 4 * sin(i * 7 + t), 21 * (1-u), 10 * (1-u), '#e4fcff');
    }
    shape(c, 'M-74 21Q-99-1-61 1Q-53-17-28-7Q-17-15 6-7Q33-19 48-5Q78-11 80 9Q83 35 46 30Q32 43 8 33Q-12 41-34 31Q-65 36-74 21Z',
      tint(c, -7, 46, white, '#e1fbff', '#75c6ff'), '#2b79b6', 4);
    shape(c, 'M-66 14Q-54 24-43 19M45 18Q60 20 67 10', null, white, 5);
    c.restore();
  }

  function guide(c, s, t) {
    if (!s.guide || s.after >= 0) return;
    const pet = s.pet || s.art.prince;
    const start = s.hero.x - s.x - 80;
    const height = s.hero.y - s.y - 76;
    const end = cy(s.correct);
    const f = s.reduced ? 1 : ease(limit((s.guideTime || 0) / 0.68));
    // 避免遮住数字。飞到正确门前，星光从角色脚下连向它。
    const x = start + (-134 - start) * f;
    const y = height + (end - height) * f - 260 * f * (1 - f) + sin(5 * t) * 6;
    for (let i = 0; i < 16; i++) {
      const u = (i + (t * 9) % 1) / 16;
      const px = start + u * (x - start);
      const py = height + u * (y - height) - 136 * u * (1 - u);
      glow(c, px, py, 12, '#fff258');
      glint(c, px, py, 5 + u * 6);
    }
    glow(c, x, y, 73, '#ffed63');
    image(c, pet, x, y, 80, pet !== s.art.prince && pet !== s.art.princeWink);
  }

  // 弹射炮、护盾怪或首领出现在两道门合流处。窄屏时收至门框右侧。
  function challenge(c, s, t) {
    if (!s.special) return;
    const correct = s.after >= 0 && s.lane === s.correct;
    const hit = correct ? s.reduced ? 1 : limit((s.after - 0.12) * 2.1) : 0;
    if (hit === 1) return;
    const space = s.camera + s.tw - s.x;
    const scale = min(1, max(0.53, (space - 96) / 154));
    const x = min(212, space - scale * 71);
    const y = -165 + sin(t * 3.4) * 6;
    c.save();
    c.globalAlpha *= 1 - hit;
    if (correct && !s.reduced) {
      // 穿过正确的门之后，一束星光从该门打中护盾或点亮炮口。
      const beam = limit(s.after / 0.12);
      const target = new Path2D();
      target.moveTo(0, cy(s.correct));
      target.lineTo(x * beam, cy(s.correct) + (y - cy(s.correct)) * beam);
      shape(c, target, null, '#ffda41ba', 29);
      shape(c, target, null, '#ffffd2', 9);
      if (hit) glow(c, x, y, 138, '#fffaae');
    }
    c.translate(x, y - hit * 72);
    c.scale(scale, scale);
    if (s.special === 'cannon') {
      c.rotate(0.84 - hit * 0.26);
      glow(c, 0, -8, 93, '#fffd8c');
      const enamel = gradient(c.createLinearGradient(-38, 0, 38, 0), '#8d1e48', '#ff8881', '#fa343c', '#971734');
      shape(c, 'M-34-49H34L42 6 A42 42 0 0 1-42 6Z', enamel, ink, 4);
      shape(c, 'M-40-54H40V-31H-40Z', gold(c, -54, 24), bronze, 3);
      oval(c, 0, -54, 40, 13, '#ffeb76', bronze, 3);
      oval(c, 0, -54, 29, 8, hit ? '#fffabf' : '#282044');
      image(c, s.art.star, 0, 0, 46);
      if (hit) glow(c, 0, -60, 88 + 76 * hit, '#ffffed');
    } else {
      const boss = s.special === 'boss';
      const source = boss ? s.art[s.bossId] || s.art.rex : s.art.bee;
      c.rotate(hit * .45);
      image(c, source, 0, -31, boss ? 129 : 94);
      c.translate(-3, 39);
      if (hit) {
        for (let k = 0; k < 8; k++) {
          const a = k * turn / 8;
          const d = 25 + hit * 92;
          glint(c, d * cos(a), sin(a) * d, 18, k % 2 ? '#78faff' : '#fffe9a');
        }
        c.globalAlpha *= 1 - hit;
      }
      const shield = 'M-59-25 Q-24-26 0-42 Q24-26 59-25 Q63 31 0 54 Q-63 31-59-25Z';
      shape(c, shield, tint(c, -24, 70, '#333490', '#1949a0', '#0abad2'), bronze, 13);
      shape(c, shield, null, gold(c, -40, 98), 8);
      shape(c, shield, null, '#fff098', 2);
      c.textAlign = 'center';
      c.fillStyle = white;
      c.font = '900 33px Yuan, sans-serif';
      c.fillText(s.equation || '?', 0, 13, 98);
    }
    c.restore();
  }

  function vehicle(c, s, t) {
    if (s.style !== 'rail' && s.style !== 'dragon') return;
    const rise = riding(s);
    if (!rise) return;
    c.save();
    c.globalAlpha *= rise * (1 - cloudLift(s));
    c.translate(s.hero.x, s.hero.y);
    if (s.style === 'dragon') {
      // 沿用伙伴插画，角色位于龙背上。飞行时留一小串火星。
      c.translate(0, -33 * rise);
      for (let k = 0; k < 6; k++) {
        const f = (k / 6 + t * 1.3) % 1;
        glint(c, -42 - f * 67, 16 + 8 * sin(t * 6 + k), 14 * (1 - f), '#fff468');
      }
      image(c, s.art.dragon, 24, 6 + 4 * sin(t * 7), 122, true);
    } else {
      for (const x of [-31, 31]) {
        oval(c, x, 3, 11, 11, '#343e5e', ink, 3);
        oval(c, x, 3, 6, 6, '#efae37');
      }
      shape(c, 'M-58-33H58L46-1H-46Z', tint(c, -33, 32, '#77361d', '#ef8132', '#ad4621'), '#593027', 3);
      shape(c, 'M-62-40H62V-29H-62Z', tint(c, -40, 11, white, '#adc7dd', '#7282af'), ink, 3);
      for (const x of [-41, 41]) oval(c, x, -16, 4, 4, '#ffe691', bronze);
      image(c, s.art.star, 0, -20, 34);
    }
    c.restore();
  }

  function draw(c, s) {
    c.save();
    c.translate(s.x, s.y);
    c.lineJoin = c.lineCap = 'round';
    // 按钮从第一帧就能点；确认带路时场景会停留在该帧，门牌必须已经清晰可见。
    c.globalAlpha *= s.reduced ? Number(s.after < .75) : 1 - limit((s.after - .4) * 2);
    const t = s.reduced ? 0 : s.time;
    road(c, s, 1, t);
    road(c, s, 0, t);
    gate(c, s, 0, t);
    gate(c, s, 1, t);
    // 竖屏时护盾紧贴翼尖，最后画以保持算式完整。
    challenge(c, s, t);
    guide(c, s, t);
    c.restore();
    cloudRide(c, s, t);
  }

  function front(c, s) {
    c.save();
    c.lineJoin = c.lineCap = 'round';
    vehicle(c, s, s.reduced ? 0 : s.time);
    c.restore();
  }

  window.SproutGateArt = { draw, front, passenger, upper, riding };
})();
