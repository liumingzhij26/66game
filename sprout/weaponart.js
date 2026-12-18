// 星芽工坊的武器原画。使用 200 × 200 的画布，以正中为原点。
(() => {
  'use strict';
  const ink = '#41204f', bronze = '#8f381b', navy = '#203576', white = '#fffef4';
  const paints = {
    gold: 'fffed1 fff06b ffb321 e9710d ffdb45',
    brass: 'a44519 ffa116 fff9ae ffc31c ee801a 97351c',
    sun: 'fffffb fffc63 ffba07 ff6111 cd1443',
    rose: 'ffedce ff87af ff2b80 a50969 711555',
    ruby: 'ffdda4 ff754d f92b36 bb0736 7a0e31',
    fire: 'ffbd24 ff5317 f62120 b60d52',
    violet: 'ffe9ff d78dff 9950ff 5c19ad 32156c',
    dusk: 'bb9bff 6535bc 37207c 171445 633da5',
    mint: 'ffffeb 85ff9c 05d590 008984 025075',
    aqua: 'ffffff 7dfff8 0bcbdc 087cbe 293788',
    ice: 'ffffff c5ffff 71dcff 5691ff 4235b6',
    blue: 'd5ffff 4ecfff 0d87f9 2543c3 471589',
    silver: 'ffffff b9efff 729edc 32509c 9cc5ff',
    pearl: 'ffffff ffffe3 c9efff 9db3fd',
    candy: 'ffffea fff265 ff9a67 ff478f a335ed',
    cosmic: 'ffffea 8ffff3 1290fc 7637df ff6bd7',
    grape: '422371 9453ed efa8ff 8f35df 3b186b',
    ocean: '163268 008fc7 94ffff 19c8df 134695',
    ember: 'fffdee fffe70 ffab04 ff4110',
    cherry: 'fff6a6 ff6399 eb057a 790664',
    sapphire: 'e2fffe 00e8ff 176dfc 25107c',
    jade: 'faffef 45ffc5 07afa5 104485',
    plum: 'faecff ea9dff a030f0 461277',
  };
  const horizontal = ['brass', 'grape', 'ocean'];
  const radial = ['ember', 'cherry', 'sapphire', 'jade', 'plum'];
  const cache = new Map();

  function icon(id) {
    id = Number(id);
    if (!Number.isInteger(id) || id < 5 || id > 40) return '';
    if (!cache.has(id)) cache.set(id, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(paint(id)));
    return cache.get(id);
  }

  function paint(id) {
    let face = '', border = '', defs = '';
    const used = new Set();
    function color(name) {
      if (!paints[name]) return name || 'none';
      if (!used.has(name)) {
        used.add(name);
        const type = radial.includes(name) ? 'radialGradient' : 'linearGradient';
        const pos = type === 'radialGradient' ? 'cx="36%" cy="29%" r="72%"'
          : horizontal.includes(name) ? 'x2="1" y2="0"' : 'x2="0.12" y2="1"';
        const stops = paints[name].split(' ').map((c, i, a) =>
          '<stop offset="' + (100 * i / (a.length - 1)).toFixed(1) + '%" stop-color="#' + c + '"/>');
        defs += '<' + type + ' id="' + name + '" ' + pos + '>' + stops.join('') + '</' + type + '>';
      }
      return 'url(#' + name + ')';
    }

    // 先绘制所有外轮廓，再绘制彩色层，避免白边切断相接的零件。
    function shape(tag, fill, edge, weight = 3.5) {
      face += tag + ' fill="' + color(fill) + '"' +
        (edge ? ' stroke="' + color(edge) + '" stroke-width="' + weight + '"' : '') + '/>';
      if (edge && weight >= 3) border += tag + ' stroke-width="' + (weight + 4.4) + '"/>';
    }
    const path = (d, fill, edge, w = 3.5) => shape('<path d="' + d + '"', fill, edge, w);
    const line = (d, edge = white, w = 2) => path(d, null, edge, w);
    const oval = (x, y, rx, ry, fill, edge, w = 3.5) =>
      shape('<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '"', fill, edge, w);
    const dot = (x, y, r, fill, edge, w) => oval(x, y, r, r, fill, edge, w);
    const box = (x, y, w, h, r, fill, edge, weight) =>
      shape('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '"', fill, edge, weight);
    function at(x, y, angle, s, draw) {
      const tag = '<g transform="translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')">';
      face += tag;
      border += tag;
      draw();
      face += '</g>';
      border += '</g>';
    }
    function mirror(draw) {
      draw();
      at(0, 0, 0, '-1 1', draw);
    }
    function twinkle(x, y, size, fill = white, edge = null) {
      at(x, y, 0, size / 10, () =>
        path('M0-12Q1-2 10 0Q1 1 0 12Q-1 2-10 0Q-1-2 0-12', fill, edge, 1.8));
    }
    function star(x, y, r, fill = 'gold', edge = bronze, angle = 0) {
      at(x, y, angle, r / 20, () => {
        path('M0-20L6-8 19-6 10 4 12 17 0 11-12 17-10 4-19-6-6-8Z', fill, edge, 2.3);
        path('M0-18L0 0-5-7ZM0 0L17-5 9 3ZM0 0L0 10-10 15Z', '#fffac7');
        path('M0 0L10 15 0 10ZM0 0L-9 3-17-5Z', '#bd2a233b');
      });
    }
    function gem(x, y, r, fill) {
      at(x, y, 0, r / 20, () => {
        dot(0, 0, 20, 'gold', bronze, 2.4);
        dot(0, 0, 15, fill, ink, 1.8);
        oval(-5, -7, 5, 3.8, white);
        dot(2, -9, 1.8, white);
        line('M1 11Q8 11 11 4', '#ffffffa0', 2.4);
        twinkle(12, 4, 5);
      });
    }
    function wing(fill = 'pearl') {
      path('M0 0Q6-21 31-24Q52-27 63-43Q69-18 51-9Q56 0 41 7Q39 24 11 18Z', fill, ink);
      path('M3 4Q10-18 40-22Q19-16 10 6ZM20 5Q55-8 60-30Q62-9 20 5', white);
      line('M51-9Q43-3 30-1M41 7L27 10', '#4b4aa8', 2);
      path('M1 5Q7-9 24-10Q17-7 15-1Q24-4 30 1Q19 2 17 7L25 12Q6 10 4 17Z', 'gold', bronze, 2.2);
    }
    function grip(y, fill, stone) {
      box(-11, y, 22, 58, 9, fill, ink);
      for (let i = 0; i < 3; i++) {
        at(0, y + 13 + i * 11, -17, 1, () => box(-11, -3, 22, 6, 2, 'brass', bronze, 1.4));
      }
      box(-15, y + 44, 30, 11, 5, 'brass', bronze);
      gem(0, y + 56, 15, stone);
    }

    function sword(n) {
      const blade = ['aqua', 'ruby', 'cosmic', 'candy'][n];
      const stone = ['jade', 'cherry', 'sapphire', 'plum'][n];
      if (n === 2) {
        path('M-76-42C-63-92 37-102 70-26C47-48-25-82-76-42Z', 'gold', bronze);
        path('M76 38C60 89-40 102-69 26C-45 48 25 78 76 38Z', 'ice', navy);
        twinkle(-28, -73, 12);
      }
      at(0, 0, 45, 1, () => {
        if (n === 3) {
          mirror(() => at(38, -10, 7, .78, () => {
            path('M0-95L15-61 8 25 0 45-8 25-15-61Z', 'cosmic', ink, 4);
            path('M0-90L0 31-12-60Z', '#ecffffcc');
          }));
        }
        grip(36, n < 2 ? 'ocean' : 'grape', stone);
        at(0, 0, 0, n === 1 ? '1.54 1' : '1 1', () => {
          path('M0-123L23-81 21-10 28 5 14 40H-14L-28 5-21-10-23-81Z', 'silver', navy);
          path('M0-121L20-79 0-94-19-77-16-8-25 6-14 33-8 26Z', 'pearl');
          path('M0-107L16-76 13-9 21 5 10 32H-10L-21 5-13-9-16-76Z', blade, navy, 1.6);
          path('M0-105V31L-18 6-11-9-15-76Z', '#ffffff72');
          path('M0-105L-16-76 0-90 16-76ZM-15-72L-13-36 0-55V-75Z', '#ffffffbd');
          path('M0-57L6-32 0 9-6-32Z', n ? 'gold' : 'pearl', n ? bronze : navy, 1.2);
          line('M-19-69L-17-14M-23 5L-13 23');
        });
        mirror(() => {
          if (n === 3) {
            path('M8 42C28-18 65-31 73-24Q85 2 54 22Q85 57 42 61Q24 60 8 42Z', 'violet', ink);
            path('M20 33Q38-18 66-18Q74 3 20 33ZM22 38Q60 20 57 44Q54 56 22 38', 'rose', '#fff09b', 3);
            oval(55, -2, 6, 9, 'sapphire', white, 2);
            dot(47, 41, 4, white);
          } else if (n === 2) {
            at(18, 31, -4, .88, () => wing('ice'));
          } else {
            path(n === 1 ? 'M0 32L37 14 66-8 60 33 38 27 22 53 0 51Z'
              : 'M0 34L31 21 54 5Q56 36 35 39L29 34 18 50H0Z', 'gold', bronze);
            path('M18 33Q39 22 48 16Q43 28 18 33Z', white);
            if (n === 1) gem(44, 17, 10, 'cherry');
          }
        });
        star(0, 32, 33, 'gold', bronze);
        gem(0, 32, 19, stone);
        twinkle(-14, 20, 10);
        twinkle(16, -68, 12);
      });
    }

    function bolt(x, y, s) {
      at(x, y, 0, s, () => {
        path('M0-32L21-32 5-5H21L-14 36-6 7H-22Z', 'gold', bronze);
        path('M2-28H13L-8 2H-14Z', white);
      });
    }
    function hammer(n) {
      const fill = ['blue', 'rose', 'fire', 'violet'][n];
      const stone = ['sapphire', 'cherry', 'ember', 'plum'][n];
      if (n === 3) {
        bolt(-64, -16, .87);
        bolt(69, 49, .84);
      }
      at(-6, 4, 34, 1, () => {
        box(-12, -29, 24, 92, 9, 'brass', ink);
        grip(24, 'grape', stone);
        if (n === 1) {
          for (let i = 0; i < 3; i++) at(0, i * 12, -12, 1, () => box(-19, 0, 38, 10, 5, 'silver', navy, 2));
        }
        if (n === 2) {
          path('M-18-62L-15-83 0-96 15-83 18-62Z', 'gold', bronze);
          path('M-50-62L-46-74-37-86-25-62ZM25-62L37-86 46-74 50-62Z', 'silver', ink);
        }
        box(-68, -68, 136, 71, 18, fill, ink, 4);
        box(-58, -60, 116, 13, 6, '#ffffffa5');
        box(-60, -20, 120, 14, 5, '#2c0c5b45');
        mirror(() => {
          if (n === 1) {
            oval(54, -32, 25, 43, 'cherry', ink);
            oval(55, -55, 12, 7, '#fff8ee');
            line('M69-37Q69-14 57-6', '#ffbea4', 4);
          } else {
            box(50, -67, 24, 70, 8, 'silver', ink);
            box(42, -73, 21, 81, 7, 'gold', bronze);
            dot(53, -56, 6, fill, bronze, 1.8);
            dot(53, -9, 6, fill, bronze, 1.8);
            line('M48-43V-24', white, 3);
            if (n === 2) path('M32-48L24-35 37-29 30-12', null, '#fff294', 4);
          }
        });
        if (n === 3) {
          path('M0-63L38-75 30-28 19-6 0 4-19-6-30-28-38-75Z', 'gold', ink);
          mirror(() => {
            path('M0-42L30-57 24-29 8-21 0-30Z', 'dusk', ink, 2);
            path('M6-39L25-48 20-36 9-33Z', '#8cffff', white, 1.7);
          });
          bolt(-1, -59, .54);
          gem(0, -13, 9, 'sapphire');
        } else {
          star(0, -33, 39);
          gem(0, -32, 18, stone);
        }
        twinkle(-47, -60, 10);
      });
    }

    function gun(n) {
      function blaster(shell, jewel, laser) {
        path('M-13-7H20Q20 41-22 28', null, ink, 11);
        line('M-13-7H20Q20 41-22 28', '#ffda4f', 5);
        path('M-47 1L-10 10-28 61Q-35 71-61 62L-65 53Z', 'dusk', ink);
        line('M-48 24L-24 34M-52 37L-30 47', '#cf9cff', 4);
        at(-47, 57, 17, 1, () => box(-21, -7, 42, 15, 6, 'gold', bronze));
        if (laser) {
          path('M-55 0L-83-57-30-32 26-44 18-27Z', 'cosmic', navy);
          line('M-71-43L-52-22', white, 3);
          box(4, -28, 86, 26, 10, 'sapphire', navy);
          box(17, -24, 74, 11, 4, 'pearl');
          for (let x = 26; x <= 56; x += 15) box(x, -37, 9, 44, 4, 'brass', bronze, 2.4);
          twinkle(92, -16, 13, 'gold', bronze);
        } else {
          box(3, -33, 67, 33, 7, 'silver', navy);
          box(13, -26, 56, 11, 5, shell, navy, 1.8);
          box(-31, -55, 46, 22, 10, 'gold', bronze);
          oval(13, -44, 7, 11, jewel, ink, 2);
        }
        box(60, -39, 18, 48, 6, 'gold', bronze);
        oval(78, -15, 9, 22, 'dusk', ink);
        oval(80, -15, 6, 14, jewel, white, 1.8);
        path('M-70-38Q-46-45-6-40L25-34 15 0Q6 18-31 15L-72 2Z', shell, ink);
        path('M-70-12Q-21 7 15-10Q8 14-34 10L-68 0Z', '#32115552');
        path('M-63-35Q-25-40 9-32Q-34-32-61-23Z', white);
        box(-78, -40, 18, 44, 8, 'gold', bronze);
        gem(-24, -13, 24, jewel);
        star(-24, -13, 14, 'gold', bronze, 10);
        twinkle(-45, -27, 10);
      }
      if (n === 1) {
        at(-14, -40, -15, '-.72 .72', () => blaster('rose', 'plum'));
        at(8, 28, -14, .8, () => blaster('aqua', 'jade'));
      } else {
        at(n === 2 ? 6 : 1, -3, -22, .94, () => blaster(n ? 'dusk' : 'blue', n ? 'plum' : 'sapphire', n === 2));
      }
    }

    function flame(n) {
      path('M-26 72C-63 67-96 25-67-26Q-68-3-55 4C-62-50 2-47-7-89Q36-73 29-35Q48-47 44-64C83-36 55-12 72-4L79-19C100 55 45 86-26 72Z', 'fire', '#8a1632', 4);
      path('M-18 65Q-67 56-62 13Q-49 36-38 18C-48-16 12-21 4-66Q27-50 17-16Q43-17 48-38C50-10 80 25 47 52Z', 'sun');
      path('M-38-21Q-22-44-7-46Q-32-30-38-21ZM-66 32Q-69 17-76 12Q-75 31-66 32M53-36Q63-25 57-13Q57-30 53-36', white);
      if (n === 0) {
        path('M-15 63Q-49 41-30 8Q-24 25-10 20Q8 9 7-26Q25-10 21 19L39 9Q51 47 14 63Z', 'gold');
        path('M-6 54Q-19 43-12 29Q-10 35-6 35L7 13Q31 44 6 53Z', white);
        twinkle(-31, 4, 12);
      } else if (n === 1) {
        path('M-78 66L-47 29-35-7Q-10-21 26-11L48 34 80 67Q3 97-78 66Z', 'dusk', ink);
        path('M-78 64L-48 32-25 0-40 55-57 63-32 58-21 72ZM33 13L73 63 44 56Z', 'violet');
        path('M-43 8L-36-8Q-8-22 28-10L45 22 32 15 58 59 18 36 16 23-2 8-12 47-32 55-16 9Z', 'sun', '#97193b');
        oval(-4, -8, 29, 8, 'ember', '#a62c0c', 2);
        path('M-14-7Q-25-18-11-40L-7-23Q5-28 7-52Q28-31 11-7Z', 'gold');
        path('M-14-9Q-2-18 5-32Q9-16 5-9Z', white);
        dot(-36, -51, 7, 'ember', bronze);
        dot(32, -74, 5, 'gold', bronze);
      } else {
        path('M-32 66L-53 31-32 37-61-7-34-4-48-46-10-28 8-54 27-28 47-16 32-4 66 4Q79 36 38 34L11 31 39 47 60 44Q42 76-32 66Z', 'ruby', ink);
        path('M-24-10Q-62-30-56-67Q-40-36-6-38ZM13-35Q36-48 30-73Q57-52 42-24Z', 'gold', bronze);
        path('M-12-6L27-17Q19 4 5 6Z', white, ink, 2.4);
        oval(14, -6, 6, 9, 'jade', ink, 1.8);
        dot(16, -10, 2.6, white);
        path('M-36 12L8 16Q61 29 68 8Q72 38 15 29L8 33Q20 58 55 48Q30 77 0 52Z', 'gold', bronze, 2.4);
        path('M30 30L36 41 44 31Z', white, ink, 1.6);
        oval(54, 12, 5, 3, ink);
        gem(-25, 2, 12, 'ember');
      }
      twinkle(32, -32, 9);
    }

    function shard(x, y, angle, scale, fill = 'ice') {
      at(x, y, angle, scale, () => {
        path('M0-58L20-29 12 5 0 15-14 5-20-29Z', fill, navy);
        path('M0-55L4-21-17-28ZM4-21L0 13-11 4Z', '#ffffffc8');
        path('M4-21L18-27 11 4 0 12Z', '#3124ab67');
        line('M-17-28L4-21 18-28M4-21L0 11', '#ddffff', 1.8);
      });
    }
    function frost(n) {
      const body = ['ice', 'aqua', 'cosmic'][n];
      if (n !== 1) {
        for (let i = 0; i < 6; i++) {
          at(0, 0, i * 60 + 9, 1, () => {
            shard(0, -31, 0, 1, body);
            if (n === 2) shard(26, -44, 30, .65, 'violet');
          });
        }
      } else {
        for (let i = 0; i < 8; i++) {
          at(0, 0, 45 * i, 1, () => {
            path('M0-28Q-41-61-10-88Q-15-66 20-52L34-43 24-12Z', 'ice', navy);
            path('M-10-79Q-13-61 12-57Q-7-56-10-79', white);
          });
        }
      }
      dot(0, 0, [45, 61, 53][n], 'sapphire', navy);
      dot(0, 0, [39, 55, 47][n], body, '#d8ffff', 2);
      dot(0, 0, [34, 48, 43][n], 'sapphire', navy, 2);
      at(0, 0, -20, [1, 1.48, 1.26][n], () => {
        for (let i = 0; i < 6; i++) {
          at(0, 0, i * 60, 1, () => {
            line('M0 0V-30M-9-23L0-15 9-23', '#135998', 7);
            line('M0 0V-30M-9-23L0-15 9-23', white, 4.5);
          });
        }
        if (n === 2) gem(0, 0, 11, 'plum');
        else dot(0, 0, 9, white);
      });
      twinkle(-40, -38, 15);
      twinkle(55, 24, 10);
    }

    function ring(n) {
      function crescent(fill, jewel) {
        path('M56-72C-36-23-14 52 73 33C17 112-81 73-80 0Q-75-92 56-72Z', 'silver', navy, 4);
        path('M51-71Q-55-75-74-4Q-55-57 51-71Z', white);
        path('M50-69C-39-39-74 7-25 47Q8 73 69 36C-27 61-30-20 50-69Z', fill, ink, 2);
        path('M-44 28Q-72-15-6-48Q-61-15-44 28', '#f0ffffca');
        path('M8-42Q-24-36-38-10Q-28-20-18-13Q-15-22-4-24L-10-30Z', 'gold', bronze, 2);
        path('M6 46Q-3 31-29 23L-24 37-28 44 0 51Z', 'gold', bronze, 2);
        gem(-28, 0, 22, jewel);
        twinkle(-62, -22, 13);
        twinkle(10, 51, 7);
      }
      if (n === 0) {
        at(5, 5, -17, 1, () => crescent('mint', 'jade'));
      } else if (n === 1) {
        at(28, -28, 169, .75, () => crescent('violet', 'plum'));
        at(-28, 27, -11, .75, () => crescent('rose', 'cherry'));
      } else {
        for (let i = 0; i < 3; i++) at(0, 0, i * 120, 1, () => {
          path('M-27-7C-60-51-4-104 64-65L40-58 52-52Q-3-48 18 5Z', 'silver', navy);
          path('M-28-19C-46-67 9-87 60-65Q-8-79-28-19Z', white);
          path('M-23-11Q-26-69 37-55L23-48 31-46Q-4-33 4-6Z', 'dusk', navy, 2);
          path('M-20-9Q-14-50 25-51Q-1-47-11-9Z', 'aqua');
          dot(-16, -27, 3, 'gold', bronze, 1.5);
        });
        dot(0, 0, 31, 'gold', bronze);
        dot(0, 0, 25, 'dusk', navy, 2);
        star(0, 0, 21);
        twinkle(34, -73, 13);
        twinkle(-67, 16, 10);
      }
    }

    function bomb(n) {
      function sphere(body, guided) {
        path('M-5-35Q-2-80 35-65T63-81', null, ink, 11);
        line('M-5-35Q-2-80 35-65T63-81', '#ffbd38', 6);
        line('M4-60Q15-72 32-67', '#fffad4', 2.6);
        star(62, -77, 17, 'gold', bronze, -10);
        twinkle(63, -77, 11);
        box(-26, -55, 53, 31, 8, 'brass', bronze);
        box(-28, -57, 57, 10, 5, 'gold', bronze, 2);
        if (guided) mirror(() => {
          path('M35-8L91-45 92 12 73 38 36 38Z', 'ruby', ink);
          path('M50 4L83-29V-2L48 25Z', 'gold', bronze, 2);
          line('M73 23L85 12', white, 3);
        });
        dot(0, 23, 63, body, ink, 4);
        path('M-53 27Q-54-17-7-30Q-30-20-40 5Q-45 3-53 27Z', '#ffffffc0');
        oval(-27, -12, 12, 7, white);
        dot(-10, -20, 5, white);
        path('M-52 46Q7 99 56 39Q24 109-52 46Z', '#ffffff3b');
        if (guided) {
          dot(4, 24, 38, 'gold', bronze);
          dot(4, 24, 32, 'dusk', ink, 2);
          dot(4, 24, 20, 'cherry', white, 3);
          line('M4-7V12M4 36V55M-27 24H-8M16 24H35', '#fffbd7', 5);
          dot(4, 24, 5, white);
        } else {
          star(9, 28, 36, 'gold', bronze, -10);
          gem(10, 27, 13, n ? 'cherry' : 'plum');
        }
      }
      if (n === 1) {
        at(-45, -35, -30, .5, () => sphere('blue'));
        at(39, -34, -8, .53, () => sphere('mint'));
        at(-7, 31, 43, .71, () => sphere('ruby'));
      } else {
        at(n ? 0 : -8, n ? 4 : -4, n ? 0 : 6, n ? .96 : 1, () => sphere(n ? 'sapphire' : 'dusk', n));
      }
    }

    function wind(n) {
      const fill = ['mint', 'aqua', 'cosmic'][n];
      if (n === 1) {
        mirror(() => at(37, 14, -16, .99, () => wing()));
      }
      if (n === 2) {
        bolt(-57, 35, 1.04);
        bolt(54, 24, 1.12);
      }
      at(n ? 0 : -7, -1, 12, n === 1 ? .78 : 1, () => {
        path('M-37 10Q28 13 11 59Q6 77-27 88Q-6 68-20 40Z', fill, navy);
        path('M-13 34Q7 61-16 79Q15 64 2 35Z', white);
        path('M-29 27Q-58-10 16-24Q61-14 31 28Q14 48-19 45Q14 34 2 16Z', fill, navy);
        path('M-35 20Q-36 40 0 35Q43 31 54 9Q57 49 3 54Q-58 57-35 20Z', fill, navy);
        path('M-30 34Q-10 47 45 25Q-1 58-30 34Z', white);
        path('M-53-44Q-77-3-31 9Q37 23 77-13Q72 26 0 28Q-74 29-71-12Q-69-35-53-44Z', fill, navy);
        path('M-65-21Q-65 15 9 16Q-60 28-65-21', '#f6ffff');
        path('M-43-9C-66-64 38-78 39-52C81-50 65 25-19 9Q-40 4-43-9Z', n ? 'blue' : 'mint', navy);
        path('M-40-23C-14-54 53-43 20-24Q6-16-15-20Q8-9 35-25Q56-46 14-53Q-32-55-40-23Z', white);
        path('M-61-39C-68-89 43-96 74-59C121-4-26 21-44-13C-31-1 90-34 38-55Q-19-69-61-39Z', fill, navy);
        path('M-52-54Q-36-85 35-71Q-2-72-52-54ZM-13-5Q50-21 72-46Q67-11-13-5Z', white);
        twinkle(59, -45, 14);
        twinkle(-54, 5, 10);
        if (n === 2) bolt(8, -16, .97);
        if (n === 1) gem(0, -12, 20, 'jade');
      });
    }

    function drill(n) {
      function spiral() {
        path('M0-111Q33-53 52 16Q0 42-52 16Q-39-42 0-111Z', 'silver', ink);
        path('M0-106L-2 21-41 14Q-36-40 0-106Z', '#e2ffff');
        for (let i = 0; i < 4; i++) {
          const y = -68 + i * 26, r = 20 + i * 11;
          at(0, y, -12, r / 40 + ' ' + (i + 3) / 6, () => {
            path('M-41 1Q-29 10 38-12L42 4Q-1 22-48 18Z', i % 2 ? 'gold' : 'aqua', navy, 3);
            path('M-37 6Q-20 9 29-6Q-5 11-37 6Z', white);
          });
        }
        twinkle(-18, -50, 11);
      }
      at(0, 0, 45, 1, () => {
        if (n === 1) {
          box(-38, -43, 76, 121, 8, 'candy', ink);
          path('M-38-38L0-117 38-38 15-26 0-38-17-26Z', 'gold', bronze);
          path('M-14-90L0-117 14-90 0-83Z', 'violet', ink);
          path('M-37-38L-17-26V60H-37Z', 'ice', ink, 2);
          path('M15-26L37-38V60H15Z', 'mint', ink, 2);
          box(-40, 53, 80, 24, 6, 'silver', navy);
          box(-31, 74, 62, 16, 8, 'rose', ink);
          star(0, 11, 22);
          twinkle(-20, -34, 14);
        } else {
          box(-27, 9, 54, 79, 15, 'dusk', ink);
          box(-22, 73, 44, 21, 10, 'gold', bronze);
          box(-36, 30, 72, 35, 13, 'ruby', ink);
          if (n === 0) spiral();
          else mirror(() => at(30, 6, 4, .72, spiral));
          const r = n ? 68 : 53;
          box(-r, 19, r * 2, 20, 6, 'gold', bronze);
          gem(0, 37, 22, n ? 'cherry' : 'sapphire');
          mirror(() => dot(38, 29, 5, 'brass', bronze, 2));
        }
      });
    }

    function needle(n) {
      function pin(fill) {
        path('M0-111L14-3 24 15 10 42-10 42-24 15-14-3Z', 'silver', navy);
        path('M0-102L-12 3 0 25Z', white);
        path('M0-60L9-6 0 12-9-6Z', fill, navy, 1.5);
        box(-15, 31, 30, 21, 6, 'gold', bronze);
        shard(0, 39, 180, .9, fill);
        gem(0, 28, 16, 'plum');
        twinkle(-10, -30, 9);
      }
      at(0, 0, 45, 1, () => {
        if (n === 0) {
          mirror(() => at(41, -2, 10, .62, () => pin('rose')));
          pin('violet');
        } else if (n === 1) {
          path('M-34-45V22C-34 72 34 72 34 22V-45', null, ink, 37);
          line('M-34-45V22C-34 72 34 72 34 22V-45', 'ruby', 29);
          line('M-42-44V28Q-41 55-13 62', '#ffcd95', 5);
          mirror(() => {
            box(17, -59, 34, 32, 5, 'silver', navy);
            line('M23-51H40', white, 4);
          });
          at(0, -32, 0, .74, () => pin('mint'));
          gem(0, 59, 22, 'sapphire');
        } else {
          mirror(() => {
            shard(21, 24, 26, 1.55, 'violet');
            shard(22, 36, 63, 1.17, 'ice');
            shard(18, 46, 101, .94, 'rose');
          });
          pin('cosmic');
          star(0, 37, 35);
          gem(0, 37, 18, 'sapphire');
        }
      });
    }

    function burst(n) {
      path('M-87 16L-53-14-83-46-36-41-22-91 9-52 54-84 51-38 89-31 59 5 84 43 37 39 20 91-11 53-62 80-48 35Z',
        n ? 'violet' : 'ruby', ink, 4);
      path('M-65 11L-29-9-52-33-24-23-15-64 6-31 42-54 33-23 67-24 39 3 57 29 23 22 14 66-10 31-44 54-29 21Z',
        n ? 'ice' : 'gold', n ? navy : bronze, 2);
      if (n) {
        at(0, 0, 15, 1, () => {
          box(-12, -64, 24, 22, 6, 'gold', bronze);
          dot(0, 0, 50, 'gold', bronze);
          dot(0, 0, 41, 'dusk', ink, 2);
          for (let i = 0; i < 12; i++) at(0, 0, 30 * i, 1, () => line('M0-36V-30', 'white', 3));
          line('M0-22V0L20 9', white, 6);
          gem(0, 0, 9, 'cherry');
          twinkle(-35, -30, 15);
        });
      } else {
        dot(0, 0, 38, 'ember', bronze);
        star(0, 0, 29, 'gold', white, 14);
        twinkle(0, 0, 18);
        star(70, -60, 14);
        star(-80, 50, 10);
      }
    }

    function sleep(n) {
      if (n) {
        path('M0-91Q38-63 78-63Q94 52 0 91Q-94 52-78-63Q-38-63 0-91Z', 'gold', bronze);
        path('M0-78Q26-57 67-53Q79 37 0 78Q-79 37-67-53Q-26-57 0-78Z', 'cosmic', navy);
        path('M0-71Q29-48 60-48Q69 33 0 71Z', '#4352b5a8');
      }
      at(-4, 2, -14, n ? .76 : 1, () => {
        path('M-10-86C-110-58-97 63-5 74Q64 83 79 8C28 54-48-12-10-86Z', 'gold', bronze);
        path('M-22-72Q-57-39-52-10Q-65-39-22-72ZM-62 5Q-39 65 49 46Q-28 86-62 5', '#fffaac');
        line('M-53-9Q-43 4-31-9', ink, 5);
        oval(-51, 6, 10, 5, '#ff8670');
        path('M-8 57C-56 30-34-4-10 13C5-16 36 13-8 57Z', 'cherry', bronze);
        oval(-19, 17, 6, 4, white);
        star(42, -38, 29, n ? 'gold' : 'violet', n ? bronze : ink, 10);
        twinkle(65, -62, 11, 'gold', bronze);
        twinkle(9, -26, 9, 'ice', navy);
        twinkle(-37, -53, 12);
      });
    }

    const groups = [
      [39, sleep], [37, burst], [34, needle], [31, drill], [28, wind], [25, bomb],
      [22, ring], [19, frost], [16, flame], [13, gun], [9, hammer], [5, sword],
    ];
    const [first, draw] = groups.find(([start]) => start <= id);
    draw(id - first);
    return '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="-100 -100 200 200" ' +
      'stroke-linejoin="round" stroke-linecap="round"><defs>' + defs + '</defs>' +
      '<g fill="#fff" stroke="#fff">' + border + '</g>' + face + '</svg>';
  }
  window.WeaponArt = { icon };
})();
