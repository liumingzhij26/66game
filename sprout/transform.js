// Costumes track the hairline and clasp in each of the twelve hand-painted cels.
// No independent timers: animation, idle poses and victory jumps use the field clock.
(() => {
  'use strict';
  const { sin, cos, PI, max, min, abs } = Math;
  const whole = 2 * PI;
  // Centre of hairline, angle, and the little gold brooch. Units are field pixels.
  const rig = {
    actstep1: [14, -113, -0.02, 19, -66],
    actstep2: [14, -109, 0, 19, -62],
    actstep3: [10, -115, -0.02, 20, -69],
    actstep4: [11, -113, 0.01, 19, -67],
    actstep5: [14, -113, 0.01, 22, -67],
    actstep6: [11, -116, 0.02, 21, -69],
    actland: [20, -94, 0.04, 20, -46],
    actcast: [1, -116, -0.06, 10, -70],
    actouch: [-10, -113, -0.17, 14, -74],
    idle: [-5, -124, 0, 7, -79],
    jump: [0, -120, -0.07, 20, -74],
    fly: [6, -118, 0.06, 16, -72],
  };
  // Dark trim, cape hue, reflected colour, highlight and hair.
  const palette = {
    fire: ['#861846', '#f53722', '#ffa20c', '#fff58d', '#de3022'],
    ice: ['#244592', '#118ed9', '#72f4ff', '#f6ffff', '#4e9cdd'],
    thunder: ['#342263', '#652fc9', '#ffbf14', '#fffca4', '#ffad0b'],
    angel: ['#916237', '#fcab32', '#ffebac', '#fffffa', '#d4a372'],
    knight: ['#28336c', '#274695', '#74baea', '#eefbff', '#7087ae'],
    rainbow: ['#6a279e', '#cd36a2', '#fe8fda', '#fff6a6', '#c647da'],
    super: ['#77330e', '#be2439', '#ffc113', '#fffacf', '#ffb11c'],
  };
  const prism = ['#ff487e', '#ff9835', '#ffed45', '#36df9c', '#44caff', '#9959ed'];
  const cache = new WeakMap();
  const clamp = (x) => min(1, max(0, x));

  function ramp(c, x, y, y2, colors, x2 = x) {
    const grad = c.createLinearGradient(x, y, x2, y2);
    colors.forEach((v, i) => grad.addColorStop(i / (colors.length - 1), v));
    return grad;
  }
  function paint(c, fill, line, weight = 1.7) {
    if (line) {
      c.lineWidth = weight;
      c.strokeStyle = line;
      c.stroke();
    }
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
  }
  function oval(c, x, y, w, h, fill, line, weight = 1.7, angle = 0) {
    c.beginPath();
    c.ellipse(x, y, w, h, angle, 0, whole);
    paint(c, fill, line, weight);
  }
  function poly(c, points, fill, line, weight) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let j = 2; j < points.length; j += 2) c.lineTo(points[j], points[j + 1]);
    c.closePath();
    paint(c, fill, line, weight);
  }
  function star(c, x, y, r, fill = '#ffeb72', line, points = 5) {
    c.beginPath();
    for (let i = 0; i < 2 * points; i++) {
      const a = (i * PI) / points,
        b = i % 2 === 0 ? r : r * (points === 5 ? 0.53 : 0.28);
      c.lineTo(x + sin(a) * b, y - cos(a) * b);
    }
    c.closePath();
    paint(c, fill, line, 2);
  }
  function glow(c, x, y, r, col) {
    const halo = c.createRadialGradient(x, y, 0, x, y, r);
    halo.addColorStop(0, col + 'cc');
    halo.addColorStop(0.5, col + '62');
    halo.addColorStop(1, col + '00');
    oval(c, x, y, r, r, halo);
  }
  function jewel(c, x, y, r, P) {
    const [ink, deep, col, shine] = P;
    poly(c, [x - r * 0.79, y, x, y - r, x + r * 0.79, y, x, y + r], deep, ink, 3);
    poly(c, [x - r * 0.79, y, x, y - r, x + r * 0.79, y, x, y + r * 0.32], col);
    poly(c, [x - r * 0.79, y, x, y - r, x, y + r * 0.32], shine);
    poly(c, [x, y + r * 0.32, x + r * 0.79, y, x, y + r], col);
    oval(c, x + 0.7, y - r * 0.52, r * 0.16, r * 0.15, '#fff');
  }

  // Apply dyes to the original shading, retaining the ink, alpha, skin and gold piping.
  // One pass per cel and costume. Fallback for browsers restricting file:// canvas pixels.
  function dye(sprite, form, P) {
    let shelf = cache.get(sprite);
    if (!shelf) {
      shelf = new Map();
      cache.set(sprite, shelf);
    }
    if (shelf.has(form)) return shelf.get(form);
    const { width: w, height: h } = sprite;
    const cloth = document.createElement('canvas');
    cloth.width = w;
    cloth.height = h;
    const g = cloth.getContext('2d');
    g.drawImage(sprite, 0, 0);
    try {
      const pixels = g.getImageData(0, 0, w, h),
        buf = pixels.data;
      const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      const [ink, mid, edge, light, hair] = P.map(rgb);
      const cape =
        form === 'angel'
          ? [rgb('#7b66ab'), rgb('#f2dbff'), light]
          : form === 'super'
            ? [rgb('#2e145d'), rgb('#2140bf'), rgb('#6ee4ff')]
            : [ink, mid, edge];
      const rainbow = prism.map(rgb);
      for (let i = 0; i < buf.length; i += 4) {
        if (buf[i + 3] < 3) continue;
        const red = buf[i],
          green = buf[i + 1],
          blue = buf[i + 2],
          y = (i >> 2) / w / h;
        const value = (red * 2 + green * 5 + blue) / 8;
        const teal = green - red > 10 && blue > red + 5 && green > blue * 0.92 && y > 0.32;
        const shirt = blue > red + 9 && green > red - 8 && y > 0.38 && y < 0.78 && value > 85;
        if (teal || shirt) {
          const f = clamp((value - 10) / 160) * 2;
          let a = f < 1 ? cape[0] : cape[1],
            b = f < 1 ? cape[1] : cape[2],
            t = f < 1 ? f : f - 1;
          if (form === 'rainbow' && teal) {
            const stripe = clamp((y + (0.25 * ((i >> 2) % w)) / w - 0.45) * 3.8) * 4.999;
            a = rainbow[Math.floor(stripe)];
            b = rainbow[Math.floor(stripe) + 1];
            t = stripe % 1;
          }
          if (shirt) {
            a = mid;
            b = light;
            t = clamp((value - 130) / 125);
          }
          const tint = teal ? 0.91 : 0.61;
          for (let j = 0; j < 3; j++)
            buf[i + j] =
              buf[i + j] * (1 - tint) + tint * (a[j] + (b[j] - a[j]) * t) * clamp(value / (teal ? 74 : 148));
        } else if (y < 0.29 && value < 162 && red < green * 1.5 + 10) {
          const mix = clamp((0.29 - y) * 5) * 0.73;
          for (let j = 0; j < 3; j++) buf[i + j] += mix * hair[j] * clamp((value + 5) / 94);
        }
      }
      g.putImageData(pixels, 0, 0);
    } catch {
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = ramp(g, 0, 0, h, [P[4] + 'aa', '#00000000', '#00000000', P[1] + '59', '#00000000']);
      g.fillRect(0, 0, w, h);
    }
    // Keep at most two dyed variants of a cel in memory on smaller devices.
    if (shelf.size >= 2) shelf.delete(shelf.keys().next().value);
    shelf.set(form, cloth);
    return cloth;
  }

  function feather(c, x, y, width, height, fill, line) {
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(x + 8, y - 21, x + width * 0.7, y + height + 18, x + width, y + height);
    c.quadraticCurveTo(x + width - 1, y + height + 23, x + width - 22, y + height + 27);
    c.quadraticCurveTo(x + 3, y + 30, x, y);
    paint(c, fill, line, 2.8);
  }
  function wings(c, form, t, P, flight) {
    const royal = form === 'super',
      wing = royal ? ['#fff7c2', '#fff06a', '#fda61e'] : ['#fff', '#fff9f4', '#a9e6ff'];
    for (const side of [-1, 1]) {
      c.save();
      c.translate(side * 20, -68);
      c.scale(side, 1);
      c.rotate(-0.25 + sin(t * (flight ? 8 : 4) + 0.18) * (flight ? 0.32 : 0.17));
      for (let j = 3; j >= 0; j--) {
        const x = 78 - j * 9,
          y = -52 + j * 19;
        const paint = ramp(c, 5, y, 17, form === 'rainbow' ? [prism[j], prism[j + 2], '#fff7dd'] : wing, x);
        feather(c, 0, 0, x, y, paint, royal ? '#aa5a10' : form === 'rainbow' ? P[0] : '#578fc5');
      }
      c.scale(0.62, 0.62);
      for (let j = 0; j < 3; j++)
        feather(c, 0, 4, 64 - j * 5, -38 + j * 20, '#fff9d6', royal ? '#e88420' : '#82bedc');
      c.restore();
    }
  }

  function streamer(c, x, y, motion, t, P) {
    c.save();
    c.translate(x, y);
    c.scale(0.84 + motion * 0.08, 0.74);
    const flutter = sin(t * 5 + motion) * 6;
    c.rotate(0.12 + motion * 0.22);
    c.beginPath();
    c.moveTo(8, 0);
    c.bezierCurveTo(-37, -20, -53, 19 + flutter, -88 - motion * 16, 5 + flutter);
    c.lineTo(-79 - motion * 16, 15 + flutter);
    c.lineTo(-90 - motion * 16, 22 + flutter);
    c.bezierCurveTo(-50, 43 + flutter, -21, 0, 8, 12);
    c.closePath();
    paint(c, ramp(c, 0, -3, 30, [P[2], P[1], P[0]]), P[0], 2.9);
    c.beginPath();
    c.moveTo(4, 8);
    c.bezierCurveTo(-30, -9, -48, 29 + flutter, -82 - motion * 16, 17 + flutter);
    paint(c, null, '#ffdd67', 2.1);
    c.restore();
  }
  function flame(c, x, y, scale, flicker, P) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-20, -3, -11, -18, -21, -28);
    c.quadraticCurveTo(-13, -28, -9, -20);
    c.quadraticCurveTo(-4, -25, -7 + flicker * 3, -41);
    c.bezierCurveTo(1, -35, 12, -27, 10, -14);
    c.lineTo(15, -19);
    c.quadraticCurveTo(18, -2, 0, 0);
    paint(c, ramp(c, 0, 0, -40, [P[1], P[2], P[3]]), P[0], 3);
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(-9, -2, -7, -15);
    c.lineTo(-3, -10);
    c.quadraticCurveTo(1, -19, -1, -24);
    c.bezierCurveTo(11, -9, 8, -3, 0, 0);
    paint(c, P[3]);
    c.restore();
  }
  function bolt(c, x, y, scale, angle, P) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(scale, scale);
    poly(
      c,
      [-6, -20, 13, -21, 3, -4, 12, -6, -10, 20, -5, 3, -14, 5],
      ramp(c, 0, -20, 14, [P[3], P[2], '#ff7826']),
      P[0],
      3.5,
    );
    poly(c, [-6, -19, 7, -20, -3, -11, -10, -6], '#fff9b0');
    c.restore();
  }
  function band(c, P, gold) {
    c.beginPath();
    c.moveTo(-28, -10);
    c.quadraticCurveTo(-15, -20, 24, -17);
    c.lineTo(26, -9);
    c.quadraticCurveTo(-7, -6, -28, 0);
    c.closePath();
    paint(c, gold || P[1], P[0], 2.5);
    c.beginPath();
    c.moveTo(-27, -8);
    c.quadraticCurveTo(3, -16, 24, -15);
    paint(c, null, P[3], 1.7);
  }
  function crown(c, P, t) {
    const metal = ramp(c, 0, -48, -6, ['#fffed2', '#ffef80', '#f59905', '#fff77e', '#f4900e']);
    poly(c, [-22, -9, -32, -41, -12, -29, 3, -52, 16, -30, 31, -42, 23, -10], metal, P[0], 3.8);
    poly(c, [-21, -10, -25, -28, -12, -21, 3, -40, 16, -22, 25, -30, 22, -11], P[1], P[0], 1.7);
    for (const [x, y] of [
      [-32, -41],
      [3, -52],
      [31, -42],
    ])
      oval(c, x, y, 4, 4, metal, P[0], 2);
    band(c, P, metal);
    star(c, 4, -22, 17, '#ffe439', P[0]);
    star(c, 4, -23, 11, '#fffbd3');
    star(c, 4, -24, 7 + sin(t * 3), '#ff9631');
    for (const x of [-16, 20]) oval(c, x, -13, 3, 3, '#08cffa', P[0]);
  }
  function helmet(c, P) {
    c.beginPath();
    c.moveTo(-5, -16);
    c.bezierCurveTo(-56, -19, -62, -45, -36, -55);
    c.quadraticCurveTo(-30, -51, -22, -55);
    c.quadraticCurveTo(-44, -37, -6, -43);
    c.quadraticCurveTo(14, -34, -5, -16);
    paint(c, ramp(c, 0, -54, -20, ['#ffac59', '#ff4263', '#a41254']), '#73214c', 3);
    const steel = ramp(c, -34, -34, -2, [P[1], P[2], P[3], P[2], P[1]], 32);
    c.beginPath();
    c.moveTo(-34, 3);
    c.bezierCurveTo(-41, -47, 26, -51, 31, -8);
    c.quadraticCurveTo(11, -17, -13, -3);
    c.lineTo(-18, 13);
    c.lineTo(-31, 10);
    c.closePath();
    paint(c, steel, P[0], 3);
    poly(
      c,
      [-14, -10, -1, -35, 11, -36, 11, -16, 33, -11, 32, -6, 12, -8, 5, -2, -14, -4],
      ramp(c, 0, -32, -1, ['#ffd441', '#ffed8e', '#e5791b']),
      P[0],
      2.8,
    );
    jewel(c, 6, -14, 8, palette.fire);
    oval(c, -25, 0, 9, 9, steel, P[0], 2.6);
    oval(c, -25, 0, 4, 4, '#ffcf40', P[0]);
  }
  function trophy(c, hat, t) {
    if (hat === 'crown') {
      crown(c, ['#7d3e0f', '#6142b6', '#ffcd33', '#fffac3'], t);
      jewel(c, 4, -21, 6, palette.ice);
    } else if (hat === 'ring') {
      c.save();
      c.translate(-2, -36 + sin(t * 4) * 3);
      c.rotate(-0.26);
      glow(c, 0, 0, 34, '#c5feff');
      oval(c, 0, 0, 34, 8, null, '#274a95', 6);
      oval(c, 0, 0, 34, 8, null, '#60dcff', 4.4);
      oval(c, 0, -1, 34, 8, null, '#fffad1', 2);
      for (const side of [-1, 1]) {
        const px = side * 31 * cos(t * 0.88 + 0.66),
          py = side * 8 * sin(t * 0.88 + 0.66);
        star(c, px, py, side < 0 ? 7 : 11, '#ffe139', '#925123');
        star(c, px, py, side < 0 ? 3 : 6, '#fffada');
      }
      c.restore();
    } else if (hat === 'cap') {
      c.save();
      c.rotate(-0.09);
      oval(c, -2, -10, 35, 8, ramp(c, 0, -17, -2, ['#fa9531', '#fff2b8']), '#762840', 2.7);
      c.beginPath();
      c.moveTo(-40, -9);
      c.bezierCurveTo(-47, -53, 25, -56, 38, -16);
      c.quadraticCurveTo(39, -7, 30, -8);
      c.quadraticCurveTo(4, -12, -34, -5);
      c.quadraticCurveTo(-40, -5, -40, -9);
      paint(c, ramp(c, -12, -43, -7, ['#ffb554', '#ff5453', '#df245a', '#b91e65'], 5), '#812040', 3);
      for (const [x, y, r] of [
        [-28, -21, 3.7],
        [-8, -32, 4],
        [4, -21, 3],
        [23, -21, 5.8],
        [-16, -16, 6.7],
      ]) {
        oval(c, x, y, r, r * 0.78, '#fff0b1', null, 0, 0.19);
      }
      c.save();
      c.translate(-9, -41);
      c.rotate(0.2);
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        c.beginPath();
        c.moveTo(0, 4);
        c.quadraticCurveTo(2, -8, 17, -9);
        c.quadraticCurveTo(15, 4, 0, 4);
        paint(c, ramp(c, 0, -9, 4, ['#d8f458', '#58d457']), '#146448', 2.2);
        c.restore();
      }
      c.restore();
      star(c, -27, -5, 9, '#ffdd48', '#7d3424');
      star(c, -27, -6, 4, '#fffecb');
      c.restore();
    }
  }
  function headgear(c, form, t, P) {
    switch (form) {
      case 'fire':
        for (const i of [-1, 1]) flame(c, i * 16, -13, 0.78 + 0.13 * sin(t * 7 + i), sin(t * 6 + i), P);
        flame(c, 2, -16, 1.04 + 0.12 * sin(t * 6), cos(t * 7), P);
        band(c, P, '#ee5219');
        jewel(c, 8, -11, 12, P);
        break;
      case 'ice':
        for (const i of [-2, 2, -1, 1, 0]) {
          c.save();
          c.translate(1 + i * 10, -14);
          c.rotate(i * 0.39);
          const h = 14 - 2 * abs(i);
          jewel(c, 0, -h, h * 1.52, P);
          c.restore();
        }
        band(c, P);
        star(c, 7, -10, 13, P[3], P[0], 6);
        jewel(c, 7, -10, 6, P);
        break;
      case 'thunder':
        bolt(c, -25, -21, 1.12, -1, P);
        bolt(c, 17, -22, 0.92, 0.33, P);
        band(c, P);
        for (const side of [-1, 1]) {
          c.save();
          c.translate(side * 13 + 4, -12);
          c.rotate(-side * 0.2);
          oval(c, 0, 0, 13, 9, '#ffcc13', P[0], 4);
          oval(c, 0, 0, 10, 6, ramp(c, 0, -5, 5, ['#dffeff', '#3793ce', '#373082']), P[0], 1.6);
          oval(c, -4, -2, 4, 1.35, '#fff');
          c.restore();
        }
        bolt(c, 5, -8, 0.62, 0.12, P);
        break;
      case 'angel':
        c.save();
        c.translate(0, -38 + sin(t * 3) * 3);
        c.rotate(-0.12);
        glow(c, 0, 0, 37, '#fff0a9');
        oval(c, 0, 0, 27, 6, null, '#9c590f', 7);
        oval(c, 0, 0, 27, 6, null, '#ffca32', 5);
        oval(c, 0, -1, 27, 6, null, '#fffce5', 2.2);
        star(c, 23, -5, 7, '#fff');
        c.restore();
        c.save();
        c.translate(-17, -7);
        c.scale(-0.46, 0.46);
        feather(c, 0, 0, 66, -37, '#fffdf2', '#ac7227');
        feather(c, 0, 2, 63, -12, '#f9feff', '#ac7227');
        c.restore();
        star(c, -17, -7, 11, '#ffd23c', '#9c590f');
        star(c, -17, -7, 5, '#fff');
        break;
      case 'knight':
        helmet(c, P);
        break;
      case 'rainbow':
        c.save();
        c.translate(0, -4);
        for (let j = 0; j < 6; j++) {
          c.beginPath();
          c.arc(0, 0, 35 - j * 3, PI, whole);
          paint(c, null, prism[j], 4.2);
        }
        for (const x of [-27, 26]) {
          oval(c, x, -2, 10, 6, '#fff1ff', '#9349a8');
          oval(c, x - 4, -6, 7, 6, '#fff');
          star(c, x, -7, 8, '#ffde50', '#c56145');
        }
        c.restore();
        star(c, 0, -31, 13, '#fff488', '#a94b80');
        star(c, 0, -31, 8, '#fffafe');
        break;
      case 'super':
        crown(c, P, t);
        break;
    }
  }
  function clasp(c, x, y, P) {
    c.save();
    c.translate(x, y);
    const metal = ramp(c, 0, -10, 8, ['#fffacb', '#ffc319', '#ffe690', '#b85b0c']);
    poly(c, [-10, -6, 0, -10, 10, -6, 9, 4, 0, 11, -9, 4], metal, '#823b13', 1.9);
    poly(c, [-8, -5, 0, -8, 8, -5, 7, 3, 0, 8, -7, 3], P?.[0] || '#17585a');
    // Draw both sixes upright even when the hero faces left.
    if (c.getTransform?.()?.a < 0) c.scale(-1, 1);
    c.lineWidth = 1.65;
    c.strokeStyle = '#ffffd0';
    for (const u of [-3.2, 3.2]) {
      c.beginPath();
      c.moveTo(u + 1.3, -4);
      c.quadraticCurveTo(u - 2.6, -3, u - 2.1, 1.7);
      c.stroke();
      oval(c, u, 1.6, 2.13, 2.15, null, '#ffffd0', 1.6);
    }
    c.restore();
  }
  function buckler(c, x, y, P, shield, t) {
    c.save();
    c.translate(x - 1, y);
    c.rotate(-0.19 + 0.025 * sin(t * 4));
    if (shield) glow(c, 0, 0, 42, '#fff081');
    const trim = shield ? '#ffdf63' : P[2];
    const steel = ramp(c, -14, -16, 20, [P[3], P[2], P[3], P[1]], 16);
    poly(c, [-20, -12, 0, -20, 20, -12, 17, 8, 0, 22, -17, 8], steel, P[0], 3.7);
    poly(c, [-16, -10, 0, -15, 16, -10, 13, 6, 0, 17, -13, 6], ramp(c, 0, -13, 12, [P[1], P[2]]), trim, 2.9);
    star(c, 0, -1, 11, trim, P[0]);
    star(c, 0, -2, 6, P[3]);
    c.restore();
  }
  function idleFace(c, t, yawn) {
    // Follow the painted eyes. After a blink he takes a breath and yawns.
    const closed = yawn || t % 4.56 > 4.4;
    if (!closed) return;
    for (const [x, y, w] of [
      [-0.2, -111.4, 6.35],
      [15.7, -111.8, 3.62],
    ]) {
      oval(c, x, y, w, 5.4, ramp(c, 0, y - 5, y + 6, ['#ffc88f', '#ffcb99', '#ffc58e']));
      c.beginPath();
      c.moveTo(x - w * 0.78, y);
      c.quadraticCurveTo(x, y + 3, x + w * 0.8, y - 0.4);
      paint(c, null, '#482522', 1.48);
    }
    if (yawn) {
      oval(c, 9, -100.7, 7.15, 3.9, '#ffcc9b');
      oval(c, 9, -100.7, 3.62, 2 + yawn * 2.3, '#99333c', '#732b23', 1.4);
      oval(c, 9, -100 + yawn, 2.42, 1.25, '#ff8484');
      oval(c, -5, -106, 0.82, 1.34, '#faffff');
    }
  }
  function sit(c, draw, amount) {
    c.save();
    c.translate(-3 * amount, 26 * amount);
    // Cropping at the original waist lets the knees bend with their boots planted.
    c.beginPath();
    c.rect(-119, -197, 241, 161);
    c.clip();
    draw();
    c.restore();
    c.save();
    c.translate(-1, 0);
    for (const near of [false, true]) {
      const x = near ? -10 : 6,
        h = near ? 0 : -4;
      c.save();
      c.translate(x, h);
      const knee = 16 * amount,
        hip = -37 + 26 * amount,
        ankle = 28 * amount;
      c.beginPath();
      c.moveTo(-1, hip);
      c.lineTo(knee, -22);
      c.lineTo(ankle, -13);
      paint(c, null, '#291729', 20);
      paint(c, null, ramp(c, 0, -31, -4, ['#674245', '#302b37', '#191826']), 18);
      c.save();
      c.translate(ankle, 0);
      c.beginPath();
      c.moveTo(-7, -18);
      c.lineTo(6, -18);
      c.lineTo(7, -12);
      c.bezierCurveTo(22, -12, 21, -1, 14, -1);
      c.lineTo(-6, -1);
      c.closePath();
      paint(c, ramp(c, 0, -18, -1, ['#663118', '#be7840', '#70321d', '#30191d']), '#361c1b', 2.3);
      c.beginPath();
      c.moveTo(-6, -16);
      c.lineTo(6, -16);
      c.moveTo(-5, -2);
      c.lineTo(16, -2);
      c.moveTo(1, -13);
      c.lineTo(8, -10);
      c.moveTo(2, -10);
      c.lineTo(7, -13);
      paint(c, null, '#ffc66d', 1.4);
      c.restore();
      c.restore();
    }
    c.restore();
  }
  function drowsy(c, t) {
    for (let i = 0; i < 3; i++) {
      const f = (t * 0.39 + i / 3) % 1;
      c.save();
      c.translate(29 + 21 * f + sin(f * 5) * 6, -113 - 56 * f);
      c.rotate(0.24 * sin(f * 4));
      c.globalAlpha *= sin(f * PI);
      const z = 4 + 4 * f;
      c.beginPath();
      c.moveTo(-z, -z);
      c.lineTo(z, -z);
      c.lineTo(-z, z);
      c.lineTo(z, z);
      paint(c, null, '#2b3878', 5);
      paint(c, null, '#fff', 2.9);
      c.restore();
    }
  }
  function tricks(c, t, P, form) {
    for (let i = 0; i < 6; i++) {
      const age = (t * 0.7 + i / 6) % 1;
      const d = sin(PI * age),
        r = 3 + 5 * d;
      const x = (52 + i * 3 + (i % 2 ? 3 : -1) * sin(4 * age)) * (i % 2 === 0 ? 1 : -1);
      const y = -12 - age * 153;
      c.save();
      c.globalAlpha *= d;
      const bright = form === 'rainbow' ? prism[i] : P[2];
      if (form === 'ice' || form === 'knight') jewel(c, x, y, r * 0.79, P);
      else if (form === 'thunder' && i % 3 === 1) bolt(c, x, y, 0.37, age, P);
      else {
        star(c, x, y, r, bright, P[0] + '9e', 4);
        star(c, x, y, r * 0.61, P[3], null, 4);
      }
      c.restore();
    }
  }
  // 将原画中的外套、拳头和短靴按墨线单独取出。裁切只在首次使用时发生，
  // 不读像素，离线打开和阻止 canvas 读回的设备也能得到相同的关节。
  const parts = new WeakMap();
  function cut(sprite, x, y, width, height, outline, repair) {
    if (parts.has(sprite)) return parts.get(sprite);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const c = canvas.getContext('2d');
    c.save();
    c.translate(-x, -y);
    poly(c, outline);
    c.clip();
    c.drawImage(sprite, 0, 0);
    if (repair) repair(c, sprite);
    c.restore();
    parts.set(sprite, canvas);
    return canvas;
  }
  function jacket(sprite, jumping) {
    if (jumping) return cut(sprite, 0, 0, 383, 368, [
      0,0, 383,0, 383,289, 319,289, 272,295, 245,293, 234,328, 220,339,
      188,337, 176,326, 158,332, 136,363, 0,368,
    ]);
    return cut(sprite, 0, 0, 340, 297, [
      0,0, 340,0, 340,163, 300,168, 272,192, 272,209, 248,272, 238,285, 201,269, 181,296,
      142,296, 132,275, 100,283, 0,283,
    ], (g, art) => {
      // 原画中的左手移开后，沿用同一件披风内侧的颜色和明暗。
      poly(g, [89,239, 122,211, 140,199, 158,224, 137,243, 132,265, 88,268]);
      g.clip();
      g.drawImage(art, 67,211, 23,46, 87,198, 75,74);
    });
  }
  // 肘和膝采用两段等长的反向关节。动作拉长到极限后保持伸展，避免
  // 脚尖越过髋部时膝盖翻面，或收招时手腕离开武器。
  function joint(x, y, tx, ty, length, side) {
    const dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy);
    const bend = side * Math.sqrt(max(0, length * length - d * d / 4)) / max(9, d);
    return [x + dx / 2 + bend * dy, y + dy / 2 - bend * dx];
  }
  function leg(c, boot, hipX, hipY, foot, front) {
    const { x, y, tilt } = foot;
    const [kx, ky] = joint(hipX, hipY, x, y, 18, 1);
    const ink = '#231625';
    c.save();
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(hipX, hipY);
    c.lineTo(kx, ky);
    c.lineTo(x, y - 2);
    c.strokeStyle = ink;
    c.lineWidth = 21;
    c.stroke();
    c.strokeStyle = ramp(c, kx - 6, ky - 16, ky + 10, front
      ? ['#62434a','#392b36','#211d27'] : ['#392b34','#231b25','#171422'], kx + 5);
    c.lineWidth = 18;
    c.stroke();
    c.beginPath();
    c.moveTo(kx - 6, ky + 2);
    c.quadraticCurveTo(kx,ky - 4,kx + 7,ky - 4);
    c.quadraticCurveTo(kx - 1,ky - 1,kx - 6,ky + 2);
    paint(c, front ? '#986d664c' : '#64464c44');
    c.translate(x, y);
    c.rotate(tilt);
    oval(c, 0, -2, 7.5, 5, front ? '#f8ac6e' : '#ce7845', ink, 2.1);
    c.drawImage(boot, -11.2, -1.5, 27.5, 18.7);
    c.translate(0, -6);
    oval(c, 0, 0, 9.3, 3.2, front ? '#392831' : '#271d25', ink, 1.7, -.12);
    oval(c, -1, -.7, 5.5, .85, front ? '#66454b' : '#493139', null, 0, -.16);
    c.restore();
  }
  function arm(c, hand, x, y, tx, ty, near, P) {
    const [ex, ey] = joint(x, y, tx, ty, 17, -1);
    const sleeve = P ? [P[3], P[2], P[1]] : near
      ? ['#fffffb','#cdd9f5','#7179a9'] : ['#f1f4ff','#adbfdf','#5d5f8a'];
    const ink = '#281927';
    c.save();
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(ex, ey);
    c.lineTo(tx,ty);
    c.lineWidth = 13;
    c.strokeStyle = ink;
    c.stroke();
    c.lineWidth = 10;
    c.strokeStyle = ramp(c, ex-4, ey-4, ey+5, ['#ffe2ab','#ffbc83','#db7e53'],ex+2);
    c.stroke();
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(ey-y, ex-x));
    const d = Math.hypot(ey-y,ex-x);
    const cloth = ramp(c, 0,-7.7,7.5,sleeve);
    c.beginPath();
    c.moveTo(d-1,7);
    c.quadraticCurveTo(4,9,-1,6);
    c.bezierCurveTo(-6,3,-5,-5,0,-6);
    c.quadraticCurveTo(6,-9,d-1,-7);
    c.quadraticCurveTo(d+3,0,d-1,7);
    paint(c,cloth,ink,1.6);
    c.beginPath();
    c.moveTo(d-8,7);
    c.quadraticCurveTo(d-12,0,d-8,-7);
    c.quadraticCurveTo(d-2,-10,d+1,-7);
    c.quadraticCurveTo(d-3,0,d+1,7);
    c.quadraticCurveTo(d-3,9,d-8,7);
    paint(c,cloth,ink,1.4);
    c.beginPath();
    c.moveTo(d-5,-6);
    c.quadraticCurveTo(d-8,-4,d-6,1);
    paint(c,null,'#ffffff9c',1.3);
    c.restore();
    c.translate(tx,ty);
    c.rotate(Math.atan2(ty-ey,tx-ex)+.53);
    c.drawImage(hand,-8,-8.5,16.5,17);
    c.restore();
  }
  function articulated(c, sprite, opt, P) {
    const { near, far, hipX, hipY, lean, heading, strike, wave, open, bend } = opt.limbs;
    const boot = cut(opt.art.actstep2,145,344,88,61,
      [145,405, 145,348, 169,346, 218,346, 219,362, 233,362, 233,405]);
    c.save();
    c.scale(heading, 1);
    leg(c,boot,hipX*heading+5,hipY,far,false);
    leg(c,boot,hipX*heading-5,hipY,near,true);
    c.restore();
    const jumping = opt.pose === 'jump';
    const top = jacket(sprite,jumping);
    c.translate(hipX, hipY);
    c.rotate(lean);
    c.translate(0,44);
    if (jumping) {
      c.drawImage(top,opt.left,opt.top,top.width*.328,top.height*.328);
      return;
    }
    const fist = cut(opt.art.actstep4,283,177,48,50,
      [283,204, 286,177, 331,177, 331,227, 288,227]);
    // 反算前臂目标，让倾身、压膝和持械互相独立，武器握点固定在掌心。
    let hx = 26 + wave * 15, hy = -61 - 10 * wave + .42 * bend;
    if (strike) {
      const dx = strike.handX - hipX, dy = strike.handY - hipY;
      hx = dx * cos(lean) + dy * sin(lean);
      hy = dy * cos(lean) - dx * sin(lean) - 44;
    }
    arm(c,fist,17,-63,hx,hy,false,P);
    c.drawImage(top,opt.left,opt.top,top.width*.338,top.height*.338);
    arm(c,fist,-10,-65,-7 - wave * 25 - 10 * open,
      -48 + 9 * wave - 9 * wave * wave - 4 * open + bend * .5,true,P);
  }
  // 沿跳跃原画的袖口分开前臂，先绕肘挥拳，再用衣袖盖住接缝。
  function fistPump(c, sprite, { left, top, width, height, pump }) {
    c.save();
    c.translate(left, top);
    c.scale(width / 383, height / 452);
    c.save();
    c.translate(327, 146);
    c.rotate(pump);
    c.translate(-327, -146);
    oval(c, 327, 144, 17, 17, '#ffbb82', '#230f12', 4);
    poly(c, [309,47, 383,47, 383,151, 346,151, 309,133]);
    c.clip();
    c.drawImage(sprite, 0, 0);
    c.restore();
    poly(c, [309,47, 383,47, 383,163, 349,163, 337,150, 322,141, 309,136]);
    c.rect(0, 0, 383, 452);
    c.clip('evenodd');
    c.drawImage(sprite, 0, 0);
    c.restore();
  }
  function draw(c, opt) {
    let { sprite, left, top, width, height, pose } = opt;
    const { boy, p, form = '', shield = false, reduced = false, cheering = false, arena = false } = opt;
    const P = Object.hasOwn(palette, form) ? palette[form] : null,
      t = reduced ? 0 : opt.time || 0;
    const hat = ['ring', 'cap', 'crown'].includes(opt.hat) ? opt.hat : '';
    const speed = clamp(abs(p.dx || 0) / 335);
    const waiting =
      boy && !reduced && !arena && !cheering && pose === 'idle' && !opt.fall && !opt.hurt ? p.idle || 0 : 0;
    const seat = clamp((waiting - 13) * 3.2);
    const yawn = waiting > 6.4 && waiting < 8 ? sin(((waiting - 6.4) * PI) / 1.6) : 0;
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const [hx, hy, angle, cx, cy] = rig[pose] || rig.idle;
    if (P) {
      glow(c, 0, -82, 101, P[2]);
      if (['angel', 'rainbow', 'super'].includes(form)) {
        c.save();
        c.translate(0, seat * 26);
        wings(c, form, t, P, !p.on || opt.wing);
        c.restore();
      }
      tricks(c, t, P, form);
    }
    const body = () => {
      if (boy) {
        c.save();
        if (opt.limbs) {
          const { hipX, hipY, lean } = opt.limbs;
          c.translate(hipX, hipY);
          c.rotate(lean);
          c.translate(0, 44);
        }
        streamer(c, cx - 22, cy - 3, speed, t, P || ['#00484f', '#027668', '#2ad9bb']);
        c.restore();
        if (P) sprite = dye(sprite, form, P);
      }
      if (opt.limbs) articulated(c, sprite, opt, P);
      else if (opt.pump) fistPump(c, sprite, opt);
      else c.drawImage(sprite, left, top, width, height);
      if (boy) {
        if (waiting > 1) idleFace(c, waiting, seat > 0.85 ? 1 : yawn);
        clasp(c, cx, cy, P);
        if (P || hat) {
          c.save();
          c.translate(hx, hy);
          c.rotate(angle);
          if (hat) trophy(c, hat, t);
          else headgear(c, form, t, P);
          c.restore();
          if (form === 'knight') buckler(c, cx - 26, cy + 19, P, shield, t);
        }
      }
    };
    if (seat) sit(c, body, seat);
    else body();
    if (seat > 0.88) drowsy(c, t);
    if (!boy && hat) {
      c.save();
      c.translate(0, top + 4);
      c.scale(0.82, 0.82);
      trophy(c, hat, t);
      c.restore();
    }
    if (P) {
      if (!boy) {
        if (form === 'thunder') bolt(c, -36, -141, 0.63, -0.12, P);
        else if (form === 'fire') flame(c, -37, -135, 0.72, sin(t * 3), P);
        else jewel(c, -38, -133, 13, P);
      }
      if (shield) {
        c.beginPath();
        c.arc(0, -71, 72, -0.8, 0.66);
        paint(c, null, '#416bba7f', 5);
        paint(c, null, '#b7feff', 3);
        star(c, 69, -91, 7, '#fff8c9', null, 4);
      }
      if (opt.attack > 0.25) {
        const r = 6 + 11 * opt.attack;
        glow(c, 53, -79, r * 1.58, P[2]);
        star(c, 55, -79, r, P[3], null, 4);
      }
    }
    c.restore();
  }

  // A still rendering of the same rig is used for the collection thumbnails.
  let portrait;
  function preview(canvas, form, time = 0, hat = '') {
    if (!portrait)
      portrait = new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = window.sproutArt?.kididle || 'assets/kididle.webp';
      });
    return portrait.then((sprite) => {
      const c = canvas.getContext('2d'),
        w = canvas.width,
        h = canvas.height;
      const s = min(w / 215, h / 205);
      c.clearRect(0, 0, w, h);
      c.save();
      c.translate(w * 0.5, h * 0.5 + 92 * s);
      c.scale(s, s);
      draw(c, {
        pose: 'idle',
        boy: true,
        sprite,
        form,
        time,
        hat,
        shield: form === 'knight',
        left: -188 * 0.341,
        top: -448 * 0.341,
        width: sprite.width * 0.341,
        height: sprite.height * 0.341,
        p: { on: true, dx: 0, dir: 1 },
      });
      c.restore();
    });
  }
  window.SproutTransform = Object.freeze({ draw, preview });
})();
