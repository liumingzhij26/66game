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
