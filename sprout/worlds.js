// 星芽奇旅 2.0 · 九座浮岛。天空、地标、近景与飘落物跟随不同的镜头速度。
// 只在进入本岛时绘制需要的渐变和插画，运动层复用少量离屏画布。
(() => {
  'use strict';
  const { PI, sin, cos, max, min, floor } = Math;
  const turn = PI * 2;
  const wrap = (x, span) => ((x % span) + span) % span;
  const clamp = (x, a, b) => min(b, max(a, x));
  const skies = ['ffd', 'fdn', 'ffd', 'fdn', 'fdn', 'fdn', 'fdn', 'nnn', 'fdn'];
  function sky(island, stage, arena) {
    const key = arena ? 'n' : skies[island - 1][stage - 1];
    return { f: 'field', d: 'dusk', n: 'night' }[key];
  }
  // 天空色、雾色、飘落物颜色。
  const palette = [
    ['#239cf4', '#d9ffff', '#b8df60'],
    ['#f592b7', '#ffedeb', '#ff8fb6'],
    ['#0087ed', '#acefff', '#d5fbff'],
    ['#31a6cf', '#a3fff7', '#5ef8ef'],
    ['#d96650', '#ffe0ac', '#ff713d'],
    ['#133e65', '#61e5be', '#dafe77'],
    ['#293a90', '#d7fdff', '#ffffff'],
    ['#100f48', '#893fc9', '#ffc6fc'],
    ['#7552c0', '#ffdd95', '#fff394'],
  ];
  function create({ ctx, art, island, stage, arena, reduced }) {
    const [zenith, fog, petal] = palette[island - 1];
    const dark = sky(island, stage, arena) === 'night';
    const cache = new Map();
    let c = ctx;
    function gradient(g, colors) {
      colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
      return g;
    }
    const vertical = (y, h, ...colors) => gradient(c.createLinearGradient(0, y, 0, y + h), colors);
    const across = (x, w, ...colors) => gradient(c.createLinearGradient(x, 0, x + w, 0), colors);
    function disc(x, y, r, fill, ry = r, a = 0) {
      c.beginPath();
      c.ellipse(x, y, r, ry, a, 0, turn);
      c.fillStyle = fill;
      c.fill();
    }
    function glow(x, y, r, hue) {
      disc(x, y, r, gradient(c.createRadialGradient(x, y, 0, x, y, r), [hue, hue.slice(0, 7) + '00']));
    }
    function path(d, fill, stroke, width = 1.8) {
      const p = new Path2D(d);
      if (fill) {
        c.fillStyle = fill;
        c.fill(p);
      }
      if (stroke) {
        c.lineWidth = width;
        c.strokeStyle = stroke;
        c.stroke(p);
      }
    }
    function box(x, y, w, h, color) {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    }
    function paint(key, w, h, make, ratio = 1.45) {
      if (!cache.has(key)) {
        const image = document.createElement('canvas');
        image.width = Math.ceil(w * ratio);
        image.height = Math.ceil(h * ratio);
        const outer = c;
        c = image.getContext('2d');
        c.scale(image.width / w, image.height / h);
        c.lineCap = c.lineJoin = 'round';
        make();
        c = outer;
        cache.set(key, image);
      }
      return cache.get(key);
    }
    function stamp(img, x, y, w, h, opacity = 1, angle = 0) {
      c.save();
      c.globalAlpha *= opacity;
      if (angle) {
        c.translate(x, y);
        c.rotate(angle);
        x = y = 0;
      }
      c.drawImage(img, x - w * 0.5, y - h * 0.5, w, h);
      c.restore();
    }
    function spark(x, y, r, color) {
      c.beginPath();
      c.moveTo(x, y - r);
      c.quadraticCurveTo(x, y, x + r * 0.72, y);
      c.quadraticCurveTo(x, y, x, y + r);
      c.quadraticCurveTo(x, y, x - r * 0.72, y);
      c.quadraticCurveTo(x, y, x, y - r);
      c.fillStyle = color;
      c.fill();
    }
    // 插画以 1 个场景单位为基准，竖屏沿用较大的天空，不拉长角色。
    let W, H, T, V, ground, scale, crest;
    function at(fraction, depth, margin = 130, speed = 0) {
      return wrap(fraction * W - V * depth + T * speed + margin, W + margin * 2) - margin;
    }
    function landmark() {
      const size = clamp(W * 0.138, 105, 186) * (arena ? 0.76 : 1);
      const x = at(arena ? 0.864 : 0.789, 0.117, 138);
      const y = crest * 0.905 + sin(T * 0.86) * 7;
      stamp(art.isle, x, y, size, size, arena ? 0.57 : 0.89);
      if (island === 4) waterfall(x, y + size * 0.427, size * 0.206, H - y);
      if (island === 3 && dark) {
        const d = cos(T) * size * 0.86;
        c.beginPath();
        c.moveTo(x, y - size * 0.38);
        c.lineTo(x + d, y - size * 0.56);
        c.lineTo(x + d, y - size * 0.32);
        c.fillStyle = '#ffffb26e';
        c.fill();
      }
    }
    function atmosphere() {
      // 不直接换色地面，保留地标的暖光和云端的手绘笔触。
      const night = dark || island === 6;
      const twilight = island === 8 ? ['#372668ee', '#103f80ed', '#773f91de'][stage - 1] : null;
      const middle = twilight || (night ? zenith + '57' : fog + '38');
      const top = zenith + (island === 8 ? 'da' : night ? '70' : stage === 1 ? '40' : '23');
      const lower = night ? '#46217c66' : fog + '36';
      const wash = paint(
        'wash',
        4,
        256,
        () => {
          box(0, 0, 4, 256, vertical(0, 256, top, middle, lower, '#00000000'));
          if (!night && stage === 1) box(0, 0, 4, 160, vertical(0, 160, '#ffffff00', '#ffdf8c36', '#ffe59800'));
          if (!night && stage === 2) box(0, 0, 4, 148, vertical(0, 148, '#237bcc52', '#00ffe300'));
          if (arena) box(0, 0, 4, 256, vertical(0, 256, '#13185266', '#18224d44', '#27104000'));
        },
        1,
      );
      c.drawImage(wash, 0, 0, W, H);
      if (dark || island >= 7) {
        const count = floor(W / 25) + 8;
        for (let i = 0; i < count; i++) {
          const x = wrap(i * 201.35 - V * 0.024, W),
            y = (i * 71.5 + 11) % (ground * 0.85);
          const a = 0.62 + 0.3 * sin(T * 2.1 + i * 11.7);
          c.globalAlpha = a;
          if (i % 6 === 0) spark(x, y, 5 + (i % 5), '#fffddd');
          else disc(x, y, i % 3 === 0 ? 2.2 : 1.35, '#fffbf8');
        }
        c.globalAlpha = 1;
      }
      if (sky(island, stage, arena) !== 'field' || island === 6 || island === 7) return;
      const light = paint(
        'light',
        280,
        280,
        () => {
          glow(140, 140, 140, '#fff4a9a3');
          glow(140, 140, 67, '#fff5b49d');
          disc(140, 140, 34, '#fffcdced');
        },
        1,
      );
      const width = clamp(W * 0.25, 170, 320);
      stamp(
        light,
        W * 0.54 - sin(V * 0.0006) * W * 0.045,
        crest * (stage === 2 ? 0.56 : 0.76),
        width,
        width,
        0.82,
      );
    }
    function flock() {
      const x = at(0.6, 0.136, 180, -32),
        y = crest - 0.025 * H + sin(T * 0.73) * 22;
      c.save();
      c.translate(x, y);
      c.scale(scale, scale);
      for (let i = 0; i < 5; i++) {
        const wing = sin(T * 4.7 + i * 0.89) * 9 - 3;
        const s = 1 - i * 0.085;
        c.save();
        c.translate(i * 28, i * (i % 2 ? 10 : -9));
        c.scale(s, s);
        c.beginPath();
        c.moveTo(-14, wing);
        c.quadraticCurveTo(-5, wing * 0.8, 0, 2);
        c.quadraticCurveTo(6, wing * 0.86, 15, wing);
        c.lineWidth = 4.5;
        c.strokeStyle = '#2b5f885c';
        c.stroke();
        c.lineWidth = 2.8;
        c.strokeStyle = '#fffdf2';
        c.stroke();
        c.restore();
      }
      c.restore();
    }
    function prairie() {
      const balloon = paint('balloon', 146, 206, () => {
        const cord = '#95514a';
        path('M53 137L62 173M93 137L84 173M66 145L70 173M79 145L76 173', null, cord, 2);
        path('M57 169H89L85 187Q73 196 61 187Z', across(57, 32, '#c66b32', '#ffd26c', '#ad713e'), cord);
        path('M57 171H89M60 181H86', null, '#935039', 2.5);
        path(
          'M58 148C50 128 8 99 9 66C8 -16 137 -16 137 66C137 104 97 124 88 148Z',
          vertical(8, 140, '#ffb65f', '#fc6957', '#af395d'),
          '#aa4b53',
          2,
        );
        path(
          'M61 147C40 117 -9 27 65 7C24 34 58 119 68 147ZM85 147C106 117 155 27 81 7C122 34 88 119 78 147Z',
          vertical(8, 139, '#fffde1', '#fff0bc', '#fab366'),
        );
        path('M14 84Q26 103 42 94Q51 108 73 98Q95 108 104 94Q120 103 132 84', null, '#ffe89b', 4);
        [42, 73, 104].forEach((x, i) => disc(x, i === 1 ? 99 : 95, 5, '#ffd35d'));
        glow(49, 35, 51, '#fffaf18e');
        path('M57 147H89', null, '#fdb339', 6);
        spark(73, 64, 20, '#fff4ad');
      });
      stamp(
        balloon,
        at(0.37, 0.18, 94, 12),
        crest * 0.89 + 13 * cos(T * 0.8),
        110 * scale,
        155 * scale,
        0.94,
        sin(T * 0.65) * 0.055,
      );
      stamp(balloon, at(0.459, 0.088, 60, 6), crest * 0.98 + 9 * sin(T * 0.63), 52 * scale, 74 * scale, 0.69);
      if (stage > 1)
        stamp(balloon, at(0.865, 0.146, 96, 19), crest * 0.82 + 8 * cos(T * 0.75), 75 * scale, 106 * scale, 0.87);
      const mill = paint('mill', 222, 250, () => {
        path('M73 91H149L168 232H55Z', across(53, 117, '#e3af7e', '#fffade', '#e0ad81'), '#a57c59', 3);
        path(
          'M54 95L99 36Q110 28 123 36L169 95Q111 106 54 95Z',
          vertical(34, 68, '#ffbd68', '#da5041', '#af3832'),
          '#965549',
          3,
        );
        path('M68 81Q112 86 153 81M80 64Q112 70 140 64', null, '#ffd57982', 4);
        for (const y of [125, 176]) {
          path('M96 ' + (y + 26) + 'v-20a15 15 0 0 1 30 0v20z', '#5998ba', '#b98d5d', 5);
          box(109, y - 7, 4, 34, '#ffe9aa');
          box(98, y + 11, 26, 4, '#ffe9aa');
        }
        for (let i = 0; i < 14; i++) disc(12 + i * 15, 227 + sin(i) * 10, 12, i % 2 ? '#5cae83' : '#87c684');
      });
      const sails = paint('sails', 198, 198, () => {
        c.translate(99, 99);
        for (let i = 0; i < 4; i++) {
          path('M0 0V-89', null, '#995139', 7);
          path('M2 -25L22 -25L25 -91L2 -91Z', vertical(-91, 66, '#fff8c8', '#f9c677'), '#a6634e', 3);
          for (let j = 0; j < 3; j++) box(3, -43 - 17 * j, 20, 2, '#bc7b4f');
          c.rotate(PI / 2);
        }
        disc(0, 0, 14, '#945342');
        disc(0, 0, 10, '#edab48');
        disc(-2, -3, 5, '#fff291');
      });
      const x = at(0.136, 0.281, 160),
        y = ground - 192 * scale;
      stamp(mill, x, y + 41 * scale, 224 * scale, 250 * scale, 0.65);
      stamp(sails, x, y, 206 * scale, 206 * scale, 0.76, T * 0.62 + 0.59);
      flock();
    }
    function blossoms() {
      const rainbow = paint(
        'rainbow',
        920,
        478,
        () => {
          const colors = ['#ff707d', '#ffb252', '#fff27c', '#9deb9b', '#71e9ff', '#778dfa', '#ddabff'];
          colors.forEach((col, i) => {
            c.beginPath();
            c.arc(460, 470, 446 - 11 * i, PI, turn);
            c.lineWidth = 12;
            c.strokeStyle = col;
            c.stroke();
          });
          c.globalCompositeOperation = 'destination-in';
          box(0, 0, 920, 478, vertical(0, 478, '#ffffffdb', '#ffffffbf', '#ffffff00'));
        },
        1,
      );
      const span = clamp(W * 0.845, 580, 1330);
      stamp(rainbow, W * 0.52 - sin(V * 0.0012) * W * 0.11, crest + 79 * scale, span, span * 0.42, 0.78);
      const canopy = paint('canopy', 388, 380, () => {
        path(
          'M77 380C107 300 121 230 69 128Q126 137 139 205Q160 125 238 102C175 171 147 245 157 380Z',
          across(60, 154, '#794764', '#a26168', '#794764'),
        );
        path('M136 247Q218 150 299 169M121 215Q110 76 63 71', null, '#93556d', 19);
        for (let j = 0; j < 34; j++) {
          const x = 181 + sin(j * 8.1) * 124,
            y = 105 + cos(j * 4.96) * 53;
          const r = 38 + (j % 11);
          disc(x, y, r, '#c5648e', r * 0.86);
          disc(x - 2, y - 8, r, vertical(y - r, r * 1.65, '#ffeddf', '#ffacc2', '#e678a7'), r * 0.85);
          for (let i = 0; i < 24; i++) {
            const a = j + i * 1.87,
              d = (r * (i + 1)) / 24;
            disc(x + cos(a) * d, y - 11 + sin(a) * d * 0.74, 2.9 + (i % 4), i % 2 ? '#ffdbcd9e' : '#fff4ef95');
          }
        }
      });
      const x = at(0.121, 0.408, 231);
      stamp(canopy, x, ground - 112 * scale, 336 * scale, 330 * scale, 0.63);
      stamp(canopy, at(0.92, 0.245, 160), ground - 96 * scale, 255 * scale, 248 * scale, 0.56);
      for (let i = 0; i < 5; i++) {
        const x = at(0.22 + i * 0.17, 0.248, 42, 8) + sin(T * 1.3 + i) * 18;
        const y = crest + sin(T * 2 + i * 3.94) * 38 + 49 * cos(i * 8.36) + 24;
        const size = scale * (5 + 4 * (0.5 + 0.5 * sin(T * 10 + i)));
        disc(x - size, y, size, '#f16096', 11 * scale, 0.5);
        disc(x + size, y, size, '#ffc769', 11 * scale, -0.5);
        disc(x, y + 4, 2, '#944671', 7);
      }
    }
    function ocean() {
      const horizon = ground - 141 * scale;
      const water = paint(
        'water',
        4,
        256,
        () => {
          const colors = dark
            ? ['#302c9800', '#477bc9', '#1f57a7', '#312173']
            : stage === 3
              ? ['#658fc500', '#527bba', '#625ab5', '#9665b8']
              : ['#6df5ff00', '#47dfec', '#1992c3', '#1466b4'];
          box(0, 0, 4, 256, vertical(0, 230, ...colors));
        },
        1,
      );
      c.drawImage(water, 0, horizon - 70, W, H - horizon + 72);
      const x = at(0.365, 0.17, 230, 36);
      const phase = wrap(T + 0.95, 6.8);
      // 鲸鱼从波峰跃起，再潜回水面。相同的轨迹适配竖屏和宽屏。
      const seaY = horizon - 17 * scale;
      for (let layer = 0; layer < 3; layer++) {
        const depth = layer * 0.142 + 0.11;
        const y = seaY + layer * 33 * scale;
        const drift = V * depth + T * (22 + layer * 10);
        const waveWidth = (98 + layer * 72) * scale;
        const tide = 3 + layer * 1.5;
        c.beginPath();
        for (let i = -1; i < W / waveWidth + 2; i++) {
          const left = waveWidth * i - wrap(drift, waveWidth);
          if (i === -1) c.moveTo(left, y);
          c.quadraticCurveTo(left + waveWidth * 0.25, y - tide, left + waveWidth * 0.5, y);
          c.quadraticCurveTo(left + waveWidth * 0.75, y + tide, left + waveWidth, y);
        }
        c.strokeStyle = layer === 0 ? '#ddffff65' : '#d4f7ff75';
        c.lineWidth = layer + 1;
        c.stroke();
        c.lineTo(W, H);
        c.lineTo(0, H);
        c.closePath();
        c.fillStyle = dark ? '#3d95ca35' : '#54d7fa28';
        c.fill();
      }
      if (phase < 2.88) {
        const p = phase / 2.88;
        const whale = paint('whale', 320, 190, () => {
          path(
            'M97 88C126 54 171 25 216 30C292 36 330 110 283 141Q245 179 159 146Q113 127 73 74C55 73 26 64 13 34Q53 26 69 49Q71 20 106 13Q116 42 90 64Z',
            vertical(27, 121, '#50d8ef', '#347fc2', '#24569d'),
            '#2966a1',
            3,
          );
          path('M129 117Q199 148 287 116Q261 177 165 145Z', '#d8fcff');
          path('M214 116Q182 164 135 146Q146 119 176 109', vertical(107, 48, '#56cceb', '#3188c4'));
          disc(257, 84, 7, '#1f3c65');
          disc(259, 83, 2.6, '#fff');
          disc(242, 98, 12, '#ffb4c2', 5);
          path('M248 114Q268 127 294 109', null, '#225987', 3);
          path('M164 59Q197 32 236 47', null, '#bffaff', 8);
          [128, 105, 152].forEach((u, i) => disc(u, 81 + i * 4, 6 - i, '#b6f2ffbd'));
        });
        const y = seaY + 72 * scale - sin(p * PI) * 170 * scale;
        c.save();
        c.beginPath();
        c.rect(0, 0, W, seaY + 4);
        c.clip();
        stamp(whale, x, y, 250 * scale, 148 * scale, 0.91, p * 1.68 - 0.84);
        c.restore();
        for (let i = 0; i < 28; i++) {
          const bounce = sin(p * PI);
          const dx = (((i * 57) % 246) - 123) * scale * bounce;
          const dy = bounce * ((11 * i) % 58) * scale;
          disc(x + dx, seaY - dy, scale * (3 + cos(i) * 2), '#e6ffffc4');
        }
        if (p > 0.23 && p < 0.76) {
          const amount = sin(((p - 0.23) / 0.53) * PI);
          for (let j = -2; j <= 2; j++) {
            c.beginPath();
            c.moveTo(x + 39 * scale, y - 47 * scale);
            c.quadraticCurveTo(
              x + 38 * scale,
              y - 132 * amount * scale - 33 * scale,
              x + (39 + j * 20) * scale,
              y - (65 + amount * 35 + sin(j) * 20) * scale,
            );
            c.strokeStyle = '#e4fdffdb';
            c.lineWidth = 4 * scale;
            c.stroke();
          }
        }
      }
      if (stage === 2) {
        const sx = at(0.65, 0.15, 110, -17),
          y = seaY + 9 * scale + sin(T * 2.6) * 3;
        c.save();
        c.translate(sx, y);
        c.rotate(cos(T * 1.9) * 0.062);
        c.scale(scale, scale);
        path('M-59 -9H53L38 7H-36Z', '#e27141', '#ffd989', 2);
        path('M-9 -16L-8 -98L42 -16Z', '#fffae4', '#ffd792', 3);
        path('M-15 -77L-16 -17L-56 -17Z', '#ffe2b1', '#fff6cd', 2);
        path('M-8 -92L-35 -84L-8 -80Z', '#ff7771');
        c.restore();
      }
      for (let i = 0; i < 63; i++) {
        const xx = wrap(i * 153.09 - V * 0.28 + sin(T * 0.9 + i) * 18, W + 96) - 48;
        const yy = horizon + wrap(i * 81.56, H - horizon);
        disc(xx, yy, scale * (16 + 9 * cos(i + T)), i % 3 === 1 ? '#fff5aa89' : '#ceffffbb', 1.6 * scale);
      }
      flock();
    }
    function waterfall(x, y, w, h) {
      const foam = paint(
        'foam',
        120,
        364,
        () => {
          box(
            5,
            0,
            110,
            364,
            across(
              5,
              110,
              '#dcffff31',
              '#c6fcffdb',
              '#3ac7f393',
              '#b5fcff99',
              '#53e3ff98',
              '#e7fffef0',
              '#5ac8f644',
            ),
          );
          for (let i = 0; i < 12; i++) box(9 + 8 * i, 0, (i % 3) + 1, 364, '#f3ffff73');
          c.globalCompositeOperation = 'destination-in';
          box(0, 0, 120, 364, vertical(0, 364, '#ffffffef', '#ffffffce', '#ffffff82', '#ffffff00'));
        },
        1,
      );
      stamp(foam, x, y + h * 0.5, w, h, 0.91);
      for (let j = 0; j < 10; j++) {
        const f = wrap(T * 0.62 + j * 0.29, 1);
        disc(x + w * (sin(j * 21) * 0.39), y + f * h, 1.8, '#d4ffff9b', max(1, h * 0.073 * (1 - f)));
      }
    }
    function gem(x, y, size, angle, alpha) {
      const glass = paint('glass', 116, 168, () => {
        const violet = island === 8;
        path(
          'M58 4L109 62L50 159L8 58Z',
          vertical(6, 150, violet ? '#fcafec' : '#7dffff', violet ? '#965ffe' : '#1aa9f8'),
          '#edffff',
          3,
        );
        path('M58 4L63 87L8 58Z', '#ffffffab');
        path('M63 87L109 62L50 159Z', violet ? '#691ec790' : '#2183e5b8');
        path('M63 87L58 4L109 62Z', violet ? '#dc7cf1' : '#42f7f6');
        path('M8 58L63 87L109 62M58 4L63 87L50 159', null, '#fffef6b3', 2.5);
        spark(33, 51, 23, '#ffffff');
      });
      stamp(glass, x, y, size, size * 1.45, alpha, angle);
    }
    function falls() {
      const cliff = paint('cliff', 180, 270, () => {
        path(
          'M18 63L56 25L124 23L170 82L125 192L110 139L73 245L44 185Z',
          vertical(40, 185, '#367d85', '#227393', '#63bfbe50'),
        );
        path('M48 88L91 65L73 189ZM127 72L162 86L128 168Z', '#9ce0d652');
        for (let j = 0; j < 30; j++) {
          const a = j * 2.52,
            f = 1 - j / 36;
          const x = 90 + cos(a) * 69 * f,
            y = 51 + sin(a) * 36 * f;
          disc(x, y, 19, vertical(y - 18, 35, '#c3f191', '#47cdb6', '#269387'), 15);
        }
      });
      for (let i = 0; i < 2; i++) {
        const s = (i ? 0.82 : 1.1) * scale,
          x = at(i ? 0.94 : 0.17, i ? 0.22 : 0.315, 148),
          y = crest + 25 - sin(T * 0.75 + i) * 8;
        stamp(cliff, x, y + 61 * s, 180 * s, 270 * s, 0.81);
        waterfall(x - 4 * s, y - 16 * s, 59 * s, H - y);
      }
      for (let i = 0; i < 7; i++) {
        const x = at(0.34 + 0.19 * i, 0.19 + 0.02 * (i % 3), 45);
        gem(
          x,
          crest * 0.76 + (i % 3) * 40 + sin(T * 1.5 + i) * 15,
          (32 + (i % 3) * 9) * scale,
          sin(i + T * 0.65) * 0.29,
          0.75,
        );
      }
    }
    function autumn() {
      const ship = paint('ship', 328, 188, () => {
        path('M109 90L133 148H238L263 87M188 94V145', null, '#724963', 4);
        path(
          'M123 136L249 126Q232 177 170 171Q120 166 123 136Z',
          vertical(127, 44, '#cb8c47', '#81475a'),
          '#ffd87a',
          4,
        );
        for (let j = 0; j < 5; j++) disc(142 + j * 18, 149 - j, 5, '#fff9b2');
        path('M76 58L33 20L6 27L21 74L7 122L39 125L94 81Z', vertical(18, 109, '#e65537', '#a33457'), '#ffc25f', 5);
        path(
          'M24 70Q132 -21 253 27Q380 77 252 123Q125 156 24 70Z',
          vertical(15, 116, '#ffefa8', '#ffbd50', '#ff7749', '#a83d5b'),
          '#934348',
          3,
        );
        path('M29 70Q184 9 311 69Q173 42 29 70ZM29 71Q151 120 307 77Q172 142 29 71Z', '#fff5c6be');
        path('M95 32Q43 65 88 108M217 18Q162 44 214 131M250 29Q202 69 250 122', null, '#d05136', 7);
        spark(135, 71, 26, '#fff2a8');
        spark(169, 70, 12, '#ffe994');
        glow(152, 42, 76, '#fff6a76b');
      });
      const s = 0.81 * scale,
        x = at(0.345, 0.22, 180, 21),
        y = crest * 0.97 + sin(T * 0.62) * 16;
      stamp(ship, x, y, 328 * s, 188 * s, 0.89, sin(T * 0.42) * 0.055);
      disc(x - 76 * s, y + 47 * s, 4 * s, '#fbe5ab', s * (6 + 23 * (1 + cos(T * 19)) * 0.5));
      flock();
    }
    function forest() {
      const cap = paint('mushroom', 346, 374, () => {
        glow(169, 139, 164, '#00e5df70');
        path(
          'M114 364Q184 252 144 123L205 123Q185 264 242 363Z',
          across(127, 96, '#318a8e', '#faffd4', '#9bdfbb', '#288eb4'),
        );
        disc(174, 153, 137, '#89c5c3', 35);
        disc(174, 144, 139, '#c3faaa', 37);
        for (let i = 0; i < 15; i++) {
          c.beginPath();
          c.moveTo(174, 133);
          c.lineTo(52 + i * 17, 154 + sin((i / 14) * PI) * 21);
          c.lineWidth = 3;
          c.strokeStyle = '#459a9287';
          c.stroke();
        }
        path(
          'M25 148C30 92 121 10 171 16Q258 18 321 141Q339 173 267 155Q170 134 65 159Q29 175 25 148Z',
          vertical(11, 155, '#ffb454', '#ff6558', '#b73878', '#622e79'),
          '#ffc780',
          3,
        );
        for (const [x, y, r] of [
          [115, 58, 19],
          [187, 43, 22],
          [167, 98, 14],
          [233, 88, 23],
          [282, 130, 11],
          [77, 111, 17],
        ]) {
          disc(x, y, r, '#ffda85', r * 0.67, (x - 184) / 205);
          glow(x, y, r * 1.7, '#ffffaf9d');
        }
        glow(153, 185, 89, '#faff88c9');
      });
      for (let i = 0; i < 5; i++) {
        const near = i % 2 === 0,
          s = scale * (near ? 0.68 : 0.36) * (1.12 + 0.29 * sin(i * 9));
        const x = at(i === 0 ? 0.2 : i * 0.2 + 0.026, near ? 0.298 : 0.149, 144);
        stamp(cap, x, ground - 139 * s, 346 * s, 374 * s, near ? 0.86 : 0.59, ((i % 3) - 1) * 0.13);
      }
      const light = paint(
        'firefly',
        50,
        50,
        () => {
          glow(25, 25, 24, '#ebff529b');
          disc(25, 25, 4, '#fffed6');
        },
        1,
      );
      for (let i = 0; i < 47; i++) {
        const x = wrap(i * 234 + cos(i + T * 0.66) * 32 - V * 0.27, W + 60) - 30;
        const y = ((i * 46.27) % (ground * 0.85)) + ground * 0.1 + sin(i + T) * 21;
        stamp(light, x, y, 41, 41, 0.62 + 0.36 * sin(i * 2 + T * 2));
      }
    }
    function ice() {
      // 宽光带只烘焙一次，天空中漂移两条相位不同的极光。
      const aurora = paint(
        'aurora',
        1280,
        303,
        () => {
          for (let i = 0; i < 1280; i += 3) {
            const wave = sin((i * turn) / 640),
              tooth = sin((i * turn) / 40) * 12;
            const end = 215 + wave * 54 + sin((i * turn * 3) / 1280) * 19;
            const h = 123 + sin(i * 0.029) * 15 + cos(i * 0.0036) * 48 + tooth;
            c.globalAlpha = 0.76 + sin(i * 4.23) * 0.16;
            const blue = floor(242 + 11 * cos((i * turn) / 640));
            const red = floor(116 - 49 * wave),
              green = floor(209 + 43 * wave);
            const a = '#' + [red, green, blue].map((x) => x.toString(16)).join('');
            box(i, end - h, 4, h, vertical(end - h, h, a + '00', a + '3a', a + '86', a + 'ef', a + '00'));
          }
        },
        1,
      );
      const offset = wrap(-V * 0.069 + T * 11, W);
      for (let i = -1; i <= 0; i++) {
        stamp(aurora, offset + W * (i + 0.5), crest * 0.64 + sin(T * 0.38) * 14, W + 2, crest * 1.28, 0.92);
      }
      const peaks = paint('mountain', 550, 250, () => {
        path('M0 245L163 61L213 110L302 11L534 245Z', vertical(22, 220, '#4b76c5', '#b6ceff', '#a5d8ff00'));
        path(
          'M56 185L163 61L211 111L168 92L140 130L148 99ZM190 146L302 11L421 130L354 81L366 117L304 61L267 124L269 86Z',
          '#f2fcff',
        );
        path('M163 61L142 155L116 178L134 118ZM302 11L323 112L267 203L284 131Z', '#f6fffcac');
      });
      for (let i = 0; i < 4; i++) {
        const x = at(0.1 + i * 0.35, 0.126, 341);
        stamp(peaks, x, ground - 71 * scale + 42 * cos(i), 623 * scale, 293 * scale, 0.81);
      }
    }
    function lunar() {
      const planet = paint('planet', 438, 269, () => {
        glow(217, 132, 132, '#ac88ffb5');
        const disk = gradient(c.createRadialGradient(190, 86, 0, 224, 134, 106), [
          '#fffbd5',
          '#fdc8c6',
          '#d490f9',
          '#7f53c7',
          '#43218c',
        ]);
        c.save();
        c.translate(218, 136);
        c.rotate(-0.32);
        c.beginPath();
        c.ellipse(0, 0, 207, 41, 0, 0, turn);
        c.lineWidth = 13;
        c.strokeStyle = '#f2bfff9c';
        c.stroke();
        c.restore();
        disc(222, 132, 95, disk);
        c.save();
        c.clip();
        path(
          'M114 87Q225 125 314 55L327 86Q245 159 102 111ZM132 69Q251 93 288 49L288 59Q211 99 132 75Z',
          '#fffca96d',
        );
        c.restore();
        c.save();
        c.translate(218, 136);
        c.rotate(-0.32);
        for (const [rx, ry, w, color] of [
          [207, 41, 13, '#fbd2ff'],
          [186, 34, 3, '#fab3e5'],
          [213, 49, 3, '#fff2bc'],
        ]) {
          c.beginPath();
          c.ellipse(0, 0, rx, ry, 0, 0, PI);
          c.lineWidth = w;
          c.strokeStyle = color;
          c.stroke();
        }
        c.restore();
        glow(160, 72, 28, '#ffffccf2');
        spark(160, 72, 22, '#fff');
      });
      const s = scale * 0.94;
      stamp(
        planet,
        W * 0.342 - sin(V * 0.00082) * W * 0.05,
        crest * 0.9 + sin(T * 0.33) * 8,
        378 * s,
        230 * s,
        0.97,
      );
      const ship = paint('shuttle', 174, 123, () => {
        path('M4 29Q67 20 82 42V78Q60 108 8 103L32 63Z', '#de567b', '#8b496d', 3);
        path(
          'M25 51Q110 1 163 65Q111 124 25 75Z',
          vertical(35, 62, '#fffefa', '#ffdcca', '#b8ade3'),
          '#665078',
          3,
        );
        path('M114 33Q139 36 163 65Q139 85 113 89Q138 52 114 33Z', '#ff795e');
        disc(92, 60, 22, '#f8a549');
        disc(92, 60, 16, '#227abb');
        disc(87, 55, 7, '#74f6ff');
        path('M12 71L55 59L57 69L16 83Z', '#f8755e');
      });
      const x = at(0.53, 0.16, 148, 68),
        y = crest * (0.72 + 0.14 * sin(T * 0.81));
      const tail = scale * (52 + 10 * cos(T * 28));
      disc(x - 39 * scale - 0.73 * tail, y, tail, '#93fbff84', 7 * scale);
      disc(x - 39 * scale - 0.39 * tail, y, tail * 0.58, '#fffcba', 4 * scale);
      stamp(ship, x, y, 104 * scale, 74 * scale, 0.95);
      for (let i = 0; i < 6; i++) {
        gem(
          at(0.09 + i * 0.215, 0.21, 43, -6),
          ground - 157 * scale + sin(T * 0.76 + i) * 29,
          (29 + (i % 3) * 13) * scale,
          i + T * 0.385,
          0.65,
        );
      }
      meteors();
    }
    function meteors() {
      for (let i = 0; i < 4; i++) {
        const f = wrap(T * 0.42 + i * 0.743, 1);
        if (f > 0.48) continue;
        const x = W * wrap(0.67 - i * 0.53, 1) + (f - 0.24) * 550;
        const y = crest * 0.1 + f * 323;
        const white = '#fff2cb';
        c.save();
        c.translate(x, y);
        c.rotate(0.525);
        c.globalAlpha *= sin((f / 0.48) * PI);
        box(-120, -1.7, 120, 3.4, across(-120, 120, '#fff3d600', white));
        disc(0, 0, 4, white);
        c.restore();
      }
    }
    function palace() {
      const tower = paint('tower', 165, 296, () => {
        path('M30 282L44 125H126L142 282Z', across(36, 100, '#bc72a5', '#ffe2c2', '#f6bcaa', '#a170ab'));
        for (let i = 0; i < 3; i++) {
          const x = 53 + i * 31;
          path('M' + x + ' 200v-29a8 8 0 0 1 16 0v29Z', '#654a9c', '#f9c879', 3);
        }
        path(
          'M22 131Q61 104 84 31Q104 103 151 131Q81 142 22 131Z',
          across(30, 122, '#824696', '#bb6596', '#73409b'),
          '#fbd263',
          4,
        );
        path('M41 114Q83 130 133 113M59 91Q83 103 111 91M84 47V12', null, '#ffc85f', 3);
        path('M86 11Q99 2 140 17L87 32Z', '#e45963');
        glow(84, 47, 32, '#ffee6eae');
        spark(84, 47, 15, '#fff2a1');
      });
      for (let i = 0; i < 4; i++) {
        const s = scale * (i % 2 ? 0.74 : 1.2);
        stamp(tower, at(i * 0.218 + 0.19, 0.18, 139), ground - 119 * s, 165 * s, 296 * s, 0.65);
      }
      meteors();
      const wing = paint('dragonWing', 130, 97, () => {
        path('M100 91Q85 32 6 5Q23 36 12 58Q39 52 47 75Q68 58 100 91Z', '#743f8e', '#ffc88d', 2.5);
        path('M100 91Q70 52 12 58M100 91L47 75', null, '#b27b9c', 2);
      });
      const dragon = paint('skyDragon', 252, 109, () => {
        path(
          'M3 71Q48 85 68 72Q112 30 142 45Q183 62 194 35L178 18L204 27L213 14L223 35L246 44L244 53L221 56Q199 57 191 72Q167 97 114 79Q70 119 3 71Z',
          vertical(17, 75, '#88518e', '#592d7f', '#754480'),
          '#ffc084',
          2.4,
        );
        path('M163 82L185 96L168 94L145 82M100 72L88 100L63 100L74 94L79 73', '#64327b');
        disc(218, 41, 3, '#ffec86');
      });
      const s = scale * 0.72;
      const x = at(0.335, 0.126, 171, 49),
        y = crest * 0.82 + sin(T * 1.84) * 16;
      const flap = cos(T * 3.66);
      stamp(wing, x - 5 * s, y - s * (42 + 12 * flap), 128 * s, (85 + 24 * flap) * s, 0.91, flap * 0.27 + 0.15);
      stamp(dragon, x, y, 252 * s, 109 * s, 0.92);
      stamp(wing, x - 17 * s, y - s * (35 + 20 * flap), 128 * s, (86 + 38 * flap) * s, 0.95, flap * 0.2 - 0.15);
      if (stage === 3 || arena) {
        const glow = clamp((cos(T * 0.98 + 0.8) - 0.95) * 13, 0, 1);
        if (glow > 0) {
          c.save();
          c.translate(W * 0.82, 0);
          c.scale(scale, crest / 208);
          c.globalAlpha *= glow;
          path('M0 0L-53 71L-25 68L-101 202L-72 86L-103 92Z', '#fff4b9', '#fcaafc', 3);
          c.restore();
        }
      }
    }
    // 只在屏幕下沿放少量近景。掠过镜头时始终低于平台和怪物。
    function foreground() {
      const leaves = [1, 2, 4, 5, 6].includes(island);
      const ice = island === 7 || island === 8;
      const foreground = paint(
        'foreground',
        264,
        146,
        () => {
          if (leaves) {
            const leafColors = ['#228875', '#ca658d', null, '#1a8eaf', '#c3592a', '#17625c'];
            const greens = leafColors[island - 1];
            const tips = ['#bce95a', '#ffb6c4', null, '#5ff9cd', '#ffcb4d', '#43cd93'];
            for (let i = 0; i < 22; i++) {
              const x = i * 9 + 40,
                y = 140 - Math.sin((i / 21) * PI) * 43;
              c.save();
              c.translate(x, y);
              c.rotate(sin(i * 4.4) * 0.86);
              const length = 61 + cos(i * 3.7) * 25;
              disc(0, 0, 16 + (i % 4) * 2, vertical(-length, length, tips[island - 1], greens), length);
              box(-1, -length * 0.8, 2, length, greens + '5b');
              c.restore();
            }
            for (let i = 0; i < 11; i++) {
              const x = 123 + cos(i * 12.21) * 81,
                y = 59 + sin(i * 12.82) * 29;
              disc(x, y, 7 + (i % 3), '#fff9cbdc');
              disc(x - 2, y - 2, 4, i % 2 ? '#ff9458' : '#fffcae');
            }
          } else if (ice) {
            for (let i = 0; i < 9; i++) {
              const x = 20 + i * 28,
                y = 89 + sin(i * 8.58) * 31;
              const tilt = i % 2 ? 12 : -10;
              const color = island === 7 ? '#70d2ff' : '#a270fa';
              const roof = 148 - y;
              path(
                'M' +
                  (x - 22) +
                  ' 147L' +
                  (x - 18) +
                  ' ' +
                  (roof + 20) +
                  'L' +
                  (x + tilt) +
                  ' ' +
                  (roof - 17) +
                  'L' +
                  (x + 18) +
                  ' ' +
                  (roof + 20) +
                  'L' +
                  (x + 22) +
                  ' 147Z',
                vertical(roof - 17, y + 16, '#dcffff', color, '#385bb1'),
              );
              path(
                'M' +
                  (x + tilt) +
                  ' ' +
                  (roof - 17) +
                  'L' +
                  x +
                  ' ' +
                  (roof + 26) +
                  'L' +
                  (x - 18) +
                  ' ' +
                  (roof + 20) +
                  'Z',
                '#f1ffff87',
              );
            }
          } else {
            for (let i = 0; i < 24; i++) {
              const x = 46 + i * 7.2,
                y = 119 - 47 * sin((i / 24) * PI) + sin(i) * 16;
              const r = 21 + (i % 6) * 3;
              disc(x, y, r, vertical(y - r, r * 2, '#ffffff', '#c1e7fc', '#9aaae7'));
            }
          }
        },
        1,
      );
      const count = clamp(floor(W / 420), 2, 5);
      for (let i = 0; i < count; i++) {
        const size = 0.72 + sin(i * 18) * 0.15;
        const x = at(0.17 + i / count, 1.04, 180);
        stamp(foreground, x, H + 12, size * 290, size * 162, 0.63, sin(T * 0.6 + i) * 0.057);
      }
    }
    function arenaLight() {
      // 让首领周围保持深色，柔和的侧光只在两边缓慢游动。
      const beam = paint(
        'beams',
        310,
        450,
        () => {
          for (let j = 0; j < 3; j++) {
            const fade = vertical(0, 450, fog + '7d', fog + '23', fog + '00');
            const x = 142 + 51 * j;
            path('M' + x + ' 0L' + (x + 25) + ' 0L' + (x - 91) + ' 450L' + (x - 140) + ' 450Z', fade);
          }
        },
        1,
      );
      const w = clamp(W * 0.34, 241, 445);
      const theta = sin(T * 0.34) * 0.09;
      for (let j = 0; j < 2; j++) {
        c.save();
        c.translate(j ? W : 0, 0);
        c.scale(j ? -1 : 1, 1);
        stamp(beam, w * 0.49, ground * 0.42, w, ground * 1.2, 0.68, theta);
        c.restore();
      }
    }
    const landscapes = [prairie, blossoms, ocean, falls, autumn, forest, ice, lunar, palace];
    function back(time, camera, tw, th, lift) {
      W = tw;
      H = th;
      T = reduced ? 0 : time;
      const start = arena ? tw * 0.5 - 200 : clamp(0.235 * tw, 133, 365);
      V = (camera + start) * (reduced ? 0.32 : 1);
      scale = clamp(W / 1170, 0.61, 1.13);
      ground = 505 + lift;
      crest = th * 0.254;
      c.save();
      c.translate(camera, -lift);
      c.lineCap = 'round';
      c.lineJoin = 'round';
      atmosphere();
      if (arena) c.globalAlpha = 0.68;
      landscapes[island - 1]();
      if (arena) c.globalAlpha = 1;
      landmark();
      if (arena) arenaLight();
      // 地平线薄雾降低背景反差，让跳跃提示和星星始终清楚。
      const haze = paint(
        'mist',
        4,
        180,
        () => {
          box(0, 0, 4, 180, vertical(0, 180, fog + '00', fog + (arena ? '20' : '4c'), fog + '00'));
        },
        1,
      );
      c.drawImage(haze, 0, ground - 302, W, 442);
      c.restore();
    }
    function front(time, camera, tw, th, lift) {
      c.save();
      c.translate(camera, -lift);
      if (!arena && !reduced) foreground();
      const leaf = island === 1 || island === 2 || island === 5,
        snow = island === 7;
      const count = floor(clamp((W * H) / 52000, 14, 28) * (snow ? 2.46 : leaf ? 1.46 : 1) * (arena ? 0.5 : 1));
      const maple =
        island === 5
          ? paint('maple', 40, 40, () => {
              path(
                'M20 39L17 32L4 29L8 26L1 18L10 18L11 11L16 17L15 6L18 9L21 1L24 10L27 8L26 18L33 12L32 19L39 18L33 26L37 27L23 33L22 39Z',
                vertical(0, 34, '#ffd469', '#ff893b', '#e64732'),
              );
            })
          : null;
      const speed = snow ? 68 + stage * 27 : leaf ? 51 : 22;
      for (let i = 0; i < count; i++) {
        const near = i % 4 === 0,
          depth = near ? 1.16 : 0.41 + (i % 3) * 0.12;
        const x =
          wrap(i * 317.18 - V * depth - T * (speed * 0.62 + ((3 * i) % 8)) + 18 * sin(i + T * 1.4), tw + 80) - 40;
        const y = wrap(i * 139.2 + T * (speed + (i % 8) * 2.1) + 17 * cos(i + T), th + 76) - 38;
        const size = (near ? 8.6 : 4.7) * scale * (1 + (i % 7) * 0.11);
        const center = y > ground - 298 && y < ground + 45;
        c.globalAlpha = (center ? 0.33 : 0.75) * (arena ? 0.6 : 1) * (0.8 + 0.19 * cos(i + T * 1.4));
        if (maple) stamp(maple, x, y, size * 2.6, size * 2.6, 0.99, i + T * 1.6);
        else if (leaf) {
          disc(x, y, size * 1.15, petal, size * 0.6, T + i);
          disc(x + 1, y - 1, size * 0.94, island === 2 ? '#fff2eead' : '#d9fc5c94', size * 0.41, T + i);
        } else if (snow) disc(x, y, size * 0.46, '#ffffff', size * 0.58, -0.15);
        else if (island === 3 || island === 4) {
          disc(x, y, size, '#cbffff6a');
          c.strokeStyle = '#d9ffff';
          c.lineWidth = 1.5;
          c.stroke();
          disc(x - size * 0.2, y - size * 0.52, size * 0.24, '#fff');
        } else spark(x, y, size, petal);
      }
      c.restore();
    }
    function destroy() {
      // 一场结束就交还贴图内存，避免在移动浏览器中积攒多场离屏绘图缓冲。
      for (const texture of cache.values()) texture.width = texture.height = 0;
      cache.clear();
    }
    return { back, front, destroy };
  }
  window.SproutWorlds = Object.freeze({ create, sky });
})();
