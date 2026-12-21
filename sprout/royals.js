// 太阳狮王和小星狮王子。原画坐标从左上角起，脚底在 y = 194，默认朝左。
(() => {
  'use strict';
  const { sin, cos, PI, max, min } = Math;
  const ink = '#481931',
    umber = '#882e24',
    honey = '#c75819',
    white = '#fffef0';
  const gold = ['#ffffc2', '#ffdd49', '#ff9c0a', '#cb5016'];
  const fur = ['#fffca3', '#ffce40', '#ff9321', '#cf4d16'];
  const cream = ['#ffffff', '#fff5ca', '#ffcb7e', '#ee9054'];
  const fire = ['#fff481', '#ffab21', '#ff4a16', '#c71835', '#840f3a'];
  const ocean = ['#a1fff6', '#12e7de', '#0487bb', '#273071'];
  const layers = new Map(),
    icons = new Map();

  // 每个活动部件只绘制一次。战斗帧只需拼合各层，避免每帧重复计算渐变与曲线。
  function layer(id, paint, x, y, width, height, cub = false) {
    const key = id + (cub ? '-cub' : '');
    if (!layers.has(key)) {
      const canvas = document.createElement('canvas');
      canvas.width = width * 3;
      canvas.height = height * 3;
      const c = canvas.getContext('2d');
      c.scale(3, 3);
      c.translate(-x, -y);
      c.lineCap = c.lineJoin = 'round';
      paint(brush(c), cub);
      layers.set(key, canvas);
    }
    return layers.get(key);
  }

  function brush(c) {
    function path(d, fill, stroke, w = 2) {
      const p = typeof d === 'string' ? new Path2D(d) : d;
      if (fill) {
        c.fillStyle = fill;
        c.fill(p);
      }
      if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = w;
        c.stroke(p);
      }
    }
    function oval(x, y, rx, ry, fill, stroke, w, angle = 0) {
      const p = new Path2D();
      p.ellipse(x, y, rx, ry, angle, 0, 2 * PI);
      path(p, fill, stroke, w);
    }
    function stops(g, colors) {
      colors.forEach((a, i) => g.addColorStop(i / (colors.length - 1), a));
      return g;
    }
    const linear = (y, to, colors) => stops(c.createLinearGradient(0, y, 0, to), colors);
    const radial = (x, y, r, colors) => stops(c.createRadialGradient(x, y, 0, x, y, r), colors);
    function star(x, y, r, fill, stroke, w = 1.5, tilt = 0) {
      const p = new Path2D();
      for (let i = 0; i < 10; i++) {
        const d = i % 2 ? r * 0.55 : r,
          a = (i * PI) / 5 + tilt;
        p.lineTo(x + sin(a) * d, y - cos(a) * d);
      }
      p.closePath();
      path(p, fill, stroke, w);
      path(p, null, '#fff6ac40', w * 0.55);
    }
    function gleam(x, y, r, color = white) {
      c.save();
      c.translate(x, y);
      c.scale(r * 0.8, r);
      path('M0-1 Q.15-.1 1 0 Q.15.1 0 1 Q-.15.1-1 0 Q-.15-.1 0-1', color);
      c.restore();
    }
    function jewel(x, y, r, colors = ocean) {
      oval(x, y, r * 1.16, r * 1.24, linear(y - r, y + r, gold), umber, 1.3);
      oval(x, y, r * 0.84, r * 0.92, linear(y - r, y + r, [colors[2], colors[3], colors[2], colors[1]]), ink, 1);
      oval(x - r * 0.19, y - r * 0.39, r * 0.43, r * 0.25, colors[0], null, 0, -0.45);
      oval(x + r * 0.32, y + r * 0.3, r * 0.14, r * 0.14, white);
    }
    return { c, path, oval, linear, radial, star, gleam, jewel };
  }

  function tailStem({ path, linear }) {
    const stem = 'M153 124 C198 135 201 107 182 83';
    path(stem, null, ink, 13);
    path(stem, null, linear(84, 130, ['#ff9025', '#ffe971', '#ffb128', '#ee6114']), 8.5);
    path('M169 124 Q205 122 182 87', null, '#fff796', 1.9);
  }

  function tailTip({ path, linear, oval, star, gleam }, cub) {
    path(
      'M179 88 C166 80 166 69 171 60 Q173 65 177 65 Q174 50 189 35 Q187 45 195 52 L198 45 C211 66 206 85 188 89 Z',
      linear(38, 91, cub ? ['#ffffab', '#ffd235', '#ff7d19', '#b5341e'] : fire),
      ink,
      2.6,
    );
    path(
      'M184 84 Q177 73 181 65 Q180 72 185 74 Q195 63 186 48 Q205 59 194 78 L198 76 Q191 86 184 84',
      linear(51, 83, ['#fffb98', '#ffb51d', '#e34720']),
    );
    path('M177 61 Q177 52 187 42 Q180 55 180 61Z M195 57 Q204 63 200 72 Q200 64 195 57', '#fff8a1');
    oval(185, 88, 7, 3.6, linear(84, 93, gold), umber, 1, -0.45);
    if (cub) star(186, 69, 10, linear(58, 78, ['#fff', '#fff795', '#ffc120']), honey, 1.1, -0.2);
    gleam(184, 60, cub ? 4 : 6);
  }

  function tail(b, cub) {
    tailStem(b);
    tailTip(b, cub);
  }

  function trunk({ path, linear, radial }) {
    // 后方两只脚、胸毛和被披风盖住的后腿。
    path(
      'M35 119 Q29 136 31 162 C12 167 13 184 24 186 L50 186 Q60 185 59 176 L67 134 Z M116 139 L118 163 C104 166 102 182 114 182 L136 182 Q147 181 145 170 L150 143 Z',
      linear(137, 188, ['#822333', '#ce5519', '#ffb22a', '#de641b']),
      ink,
      2.8,
    );
    path(
      'M19 178 Q20 164 37 164 Q50 166 50 180 Q38 185 24 183 Q19 182 19 178 M108 175 Q113 165 127 167 L133 178 Q108 181 108 175',
      linear(164, 185, ['#f5841e', '#ffd468', '#ff9c1f']),
    );
    path('M30 168 Q23 172 26 184 M40 168 Q33 172 36 185 M117 169 Q112 173 114 179', null, umber, 1.6);
    path('M23 171 Q24 169 27 168 M32 169 Q34 167 36 167', null, '#ffe986', 1.7);
    path('M42 108 C90 77 154 75 172 115 C184 149 153 173 112 166 Q84 173 52 154Z', radial(128, 105, 69, fur), ink, 2.8);
    path(
      'M50 123 Q83 138 133 135 Q115 165 98 167 Q94 164 89 164 L86 170 Q65 165 56 152 L55 159 Q40 148 43 137 Z',
      linear(126, 171, cream),
      umber,
      1.4,
    );
    path(
      'M138 116 C125 131 127 150 144 161 Q125 167 133 183 Q136 188 156 188 C172 188 181 186 176 172 Q171 161 176 149 Q187 124 167 108',
      radial(152, 130, 53, fur),
      ink,
      2.6,
    );
    path('M144 161 Q159 163 160 154 Q153 159 139 151 Q129 141 136 124 Q123 149 144 161Z', '#bb441b');
    path('M131 142 Q151 132 177 151 L175 133 L132 119Z', '#ac372750');
    path('M132 178 C132 167 145 160 157 164 Q169 165 172 180 Q156 188 137 184 Z', linear(164, 188, cream));
    path('M143 169 Q138 176 141 185 M154 168 Q149 174 152 186', null, '#ae4219', 1.6);
    path('M144 171 Q146 168 149 169 M156 171 Q158 168 162 170', null, white, 1.8);
    path('M171 114 Q183 131 171 149 Q176 133 171 114', '#ffea68');
  }

  function cape({ path, linear, star, gleam }, cub) {
    const blue = cub
      ? ['#85faff', '#10cfea', '#0b83df', '#2339a1', '#20135e']
      : ['#8cfff1', '#0de1c7', '#078692', '#15517a', '#251449'];
    path(
      'M66 98 C109 77 152 75 174 106 Q182 119 200 122 Q193 128 179 134 Q183 143 192 146 C174 155 160 148 145 140 C110 128 94 160 61 139 Z',
      linear(84, 149, blue),
      ink,
      2.8,
    );
    path('M117 89 C169 81 158 112 193 122 Q174 123 158 109 Q131 93 117 89Z', linear(88, 125, blue));
    path('M126 118 Q157 142 181 143 Q158 136 149 121 Q167 134 177 129 Q160 128 151 116Z', '#23105a72');
    path(
      'M111 142 Q134 128 151 139 Q173 151 187 146 Q179 143 177 134 Q189 131 196 124 Q188 127 174 128 Q174 135 179 143 Q170 143 152 134 Q130 124 111 142Z',
      linear(126, 148, gold),
      umber,
      1,
    );
    path('M150 103 Q163 121 179 119 Q163 113 160 104Z', '#b4ffff8c');
    star(161, 122, 7.6, linear(115, 128, gold), umber, 0.8, 0.27);
    gleam(168, 117, 3);
  }

  function body(b, cub) {
    trunk(b);
    cape(b, cub);
  }

  function paw({ path, linear, radial, gleam }, cub) {
    path(
      'M87 131 Q80 147 81 165 C63 167 56 187 71 191 Q90 195 109 190 C120 186 113 174 113 165 L121 128 Z',
      radial(86, 174, 38, fur),
      ink,
      2.8,
    );
    path('M65 181 C70 167 82 167 90 169 Q104 167 110 181 Q110 190 99 190 Q62 194 65 181Z', linear(168, 192, cream));
    path('M78 173 Q71 180 74 189 M91 172 Q83 180 87 191 M100 171 Q110 176 109 187', null, '#a6461e', 1.6);
    path('M77 176 Q81 172 85 174 M89 177 Q94 172 98 175', null, white, 2);
    path('M79 147 Q95 155 116 148 L114 165 Q96 171 79 163Z', linear(148, 167, gold), umber, 1.8);
    path(
      'M80 152 Q95 159 115 153 L114 160 Q96 166 80 158Z',
      linear(154, 165, cub ? ['#29439e', '#08a8fa'] : ['#013768', '#0dcccd']),
    );
    gleam(97, 159, 5.6, '#ffe473');
    gleam(84, 151, 3);
  }

  // 和六六击掌时，前爪翻向镜头，露出爪心和护腕。
  function wave({ path, linear, radial, oval, gleam, star }, cub) {
    path('M87 146 Q102 144 115 125 L144 141 Q130 169 107 172 Q87 173 87 146',
      radial(111, 144, 28, fur), ink, 2.8);
    path('M103 134 Q120 129 125 110 C127 101 135 99 140 103 C143 92 157 91 160 102 C170 97 177 108 172 117 C185 117 179 132 167 139 Q149 151 130 151Z',
      radial(145, 116, 36, fur), ink, 2.6);
    const pads = linear(102, 135, ['#ffb993', '#f0564e', '#d52f4b']);
    oval(148, 128, 13, 10, pads, umber, 1.5, .5);
    for (const [x, y, a] of [[134, 111, .17], [151, 105, .4], [165, 113, .65], [170, 125, .92]]) {
      oval(x, y, 4.1, 6, pads, umber, 1.2, a);
      oval(x - 1, y - 2, 1.3, 1.9, '#ffd0ac', null, 0, a);
    }
    path('M104 128 Q124 132 138 152 L131 162 Q115 142 96 141Z', linear(125, 162, gold), umber, 1.8);
    path('M103 132 Q122 137 134 153 L132 157 Q118 140 100 138Z',
      linear(132, 155, cub ? ['#29439e', '#08a8fa'] : ['#013768', '#0dcccd']));
    star(117, 142, 7, linear(134, 149, gold), umber, 1);
    gleam(114, 138, 3);
  }

  function mane({ path, linear, radial, gleam, oval }) {
    path(
      'M8 76 Q2 62 10 43 Q10 51 15 53 Q17 31 47 19 L46 26 Q65 10 93 20 Q117 25 135 12 Q136 27 128 31 Q147 32 155 45 L148 47 Q167 57 169 81 Q158 74 153 75 Q155 95 176 106 Q169 113 155 112 Q155 122 167 130 Q153 138 132 130 Q129 141 141 149 Q120 153 107 144 Q98 159 74 166 L77 156 Q55 163 41 146 L42 151 Q16 141 17 122 Q9 126 3 121 Q12 114 10 103 Q4 97 3 90 L10 91 Q7 87 8 76Z',
      radial(79, 98, 90, ['#531134', '#831038', '#b61e2e', '#f85314', '#ffb12e']),
      ink,
      3,
    );
    // 独立的火焰状鬃束，前后两排弯向不同方向。
    path(
      'M90 30 Q116 34 133 17 Q130 42 99 51 Q123 26 152 44 L139 46 Q162 52 166 76 Q154 66 137 68 Q138 82 158 91 Q142 97 117 85 Z',
      linear(18, 94, fire),
      umber,
      1.2,
    );
    path(
      'M114 43 Q130 31 149 43 Q131 38 114 43 M135 48 Q153 50 163 70 Q145 51 135 48 M99 30 Q118 33 132 20 Q122 36 99 30',
      '#fff995',
    );
    path(
      'M119 92 Q135 75 124 57 Q144 62 148 82 Q150 97 172 106 Q159 113 141 103 Q145 120 163 130 Q144 135 128 120 Q126 138 138 148 Q108 149 105 126 Z',
      linear(68, 145, ['#ff8a12', '#fb4b0f', '#c21c30', '#860c3c']),
      '#8c1733',
      1.6,
    );
    path(
      'M135 79 Q148 104 167 106 Q142 108 135 79 M132 102 Q145 124 158 130 Q139 128 132 102 M119 116 Q124 141 134 146 Q116 142 119 116',
      '#ff9916',
    );
    path(
      'M131 55 Q151 57 161 71 Q152 65 143 67 Q151 78 149 80 Q143 65 131 55 M146 84 Q152 102 168 104 Q153 105 146 84 M146 118 Q153 128 161 129 Q152 130 146 118',
      '#ffd541',
    );
    path('M15 73 Q8 57 26 38 Q39 25 68 27 Q61 36 60 54 Q43 67 15 73 Z', linear(25, 72, fire));
    path('M11 69 Q8 56 11 50 Q11 63 21 70 M15 58 Q19 33 44 24 Q28 36 15 58', '#fff68a');
    path(
      'M24 61 Q13 66 8 77 Q5 86 16 96 L7 94 Q14 101 16 103 Q17 112 7 120 Q23 119 31 105 L27 125 Q17 129 39 145 L39 134 Q51 155 71 154 Q69 147 73 145 Q79 153 78 161 Q111 148 114 128 L123 133 Q124 126 120 115 Q136 120 142 116 Q129 112 129 94 Q143 98 148 92 Q130 82 133 61 Q108 38 59 42Z',
      linear(61, 157, ['#ff7d0a', '#ec4018', '#b71f2b', '#8b133a', '#631036']),
      '#7c1631',
      1.5,
    );
    path(
      'M15 103 Q17 112 9 119 Q17 118 22 111 M23 123 Q24 134 37 143 Q31 136 30 122 M44 137 Q53 151 64 151 Q56 146 54 140 M80 159 Q85 152 81 145 Q90 150 100 139 Q96 149 80 159 M122 116 Q119 137 101 142 Q110 136 113 118',
      '#ff691b',
    );
    path(
      'M73 109 Q70 135 83 146 Q60 140 45 111Z M109 72 Q128 84 138 113 Q119 110 108 95 Q115 111 103 128 Q94 142 75 145Z',
      '#661335',
    );
    path(
      'M126 66 Q136 88 146 92 Q136 92 132 87 Q135 98 140 101 Q125 93 126 66 M14 89 Q10 76 20 67 Q13 81 18 89 M91 142 Q104 138 112 120 Q111 134 91 142',
      linear(67, 143, ['#ffda40', '#ff9328', '#f45623']),
    );
    path('M101 136 Q114 132 118 117 Q118 138 101 136 M51 142 Q59 147 70 146 Q61 151 51 142', '#f23a1a');
    for (const [x, y, r] of [
      [144, 62, 7],
      [125, 121, 4],
      [22, 106, 4],
      [107, 35, 4],
      [156, 101, 3],
    ]) {
      gleam(x, y, r, '#fff184');
      oval(x + 5, y - 5, 1, 1, '#ffe171');
    }
  }

  function ear({ c, path, oval, linear, radial }, x, y, r, angle) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(r / 22, r / 22);
    oval(0, 0, 22, 23, radial(-7, -16, 40, fur), ink, 2.6);
    oval(0, 1, 15.7, 16.9, linear(-15, 18, ['#672137', '#af3731', '#ff8461', '#ffe78c']), umber, 1.5);
    path('M-16 -10 Q-7 -24 6 -18 Q-6 -19 -16 -10', '#fffee2');
    path('M-12 0 Q-8 -13 1 -13 Q9 -13 12 -5 Q4 -11 -3 -5 Q-7 -4 -12 0', '#752139');
    path('M-10 13 Q-8 6 2 3 L0 8 Q10 4 13 6 Q9 14 0 18 Z', linear(4, 18, cream));
    c.restore();
  }

  function crown({ c, path, oval, linear, gleam, jewel, star }, cub) {
    c.save();
    c.translate(cub ? 97 : 64, cub ? 35 : 33);
    c.rotate(cub ? 0.22 : -0.095);
    if (cub) c.scale(0.72, 0.82);
    path('M-28 -20 Q-18 -5 -7 -19 L0 -29 L9 -17 Q19 -3 30 -20 L24 4 Q1 0 -24 6Z', linear(-24, 4, gold), ink, 2.5);
    path(
      'M-23 -13 Q-14 -7 -8 -13 Q-6 -8 -11 -4 L-21 -1Z M10 -12 Q18 -6 25 -13 L21 -3 L12 -4Z',
      cub ? '#1c56ae' : '#ac1437',
    );
    path('M0 -27 L-8 -9 L-6 -3 L0 -13 L6 -3 L10 -10Z', '#fff581');
    path('M-24 1 Q-7 -8 25 -2 L24 5 Q2 1 -23 8 Z', linear(-2, 8, gold), umber, 1.5);
    path('M-21 2 Q-1 -4 22 0', null, '#fffdc8', 1.7);
    for (const x of [-28, 30]) {
      oval(x, -20, 3.5, 3.5, linear(-24, -17, gold), ink, 1.6);
      oval(x - 1, -21, 1.2, 1.2, white);
    }
    star(0, -6, 15, linear(-20, 9, gold), umber, 1.7);
    jewel(0, -6, 6.7, cub ? ['#ffe7ee', '#ff9268', '#f82e59', '#751644'] : ocean);
    for (const x of [-17, 17]) gleam(x, x < 0 ? 2 : 0.5, 3.2);
    gleam(-7, -12, 4.2);
    c.restore();
  }

  // 小狮子的披风围领，遮住胸前的接缝。
  function collar({ path, linear }) {
    path(
      'M31 113 Q71 151 133 106 Q152 138 103 151 Q75 164 41 147 Q24 140 31 113',
      linear(116, 155, ['#0fbbfc', '#2453ad', '#141863']),
      ink,
      2.6,
    );
    path(
      'M35 135 C55 149 98 150 132 128 Q114 149 78 151 Q52 152 35 135',
      linear(136, 155, ['#77fff4', '#12b9fc', '#2439af']),
    );
  }

  function face({ c, path, oval, linear, radial, star }, cub) {
    // 两张脸共用下颌弧线，小王子的眼距和脸颊更宽。
    c.save();
    if (cub) {
      c.translate(-9, -7);
      c.scale(1.22, 1.15);
    }
    path(
      'M24 78 C21 49 41 36 68 36 C89 36 112 50 113 73 Q115 80 123 82 Q121 86 117 87 Q126 94 129 94 Q128 101 120 102 L124 106 Q108 119 92 120 Q79 128 57 126 Q37 124 27 115 Q17 114 13 106 L16 104 Q10 101 12 95 Q18 96 21 91 L16 90 Q24 86 24 78 Z',
      radial(51, 57, 77, cub ? ['#fffebd', '#ffe266', '#ffac2f', '#da591a'] : fur),
      ink,
      2.5,
    );
    path(
      'M26 77 Q27 45 55 41 Q29 51 26 77 M117 84 Q108 81 108 73 Q108 56 95 48 Q109 55 112 73 Q112 80 117 84 M110 98 Q118 100 124 95 Q120 104 110 98',
      '#fff699',
    );
    path(
      'M18 98 Q26 103 38 101 L47 116 Q26 117 17 108 L22 106 Q17 104 16 102 Q24 105 28 103Z M74 106 Q88 105 98 97 Q104 103 119 100 L114 104 L120 106 Q101 120 81 118Z',
      linear(99, 121, cream),
    );
    path('M27 84 Q39 93 50 85 Q44 101 34 98 Q28 97 27 84 M65 82 Q77 96 97 79 Q98 94 87 96 Q76 98 65 82', '#df551957');
    oval(28, 97, 12, 8, radial(28, 97, 10, ['#fb6c61ac', '#fa645500']));
    oval(96, 96, 16, 10, radial(96, 96, 14, ['#ff6361cc', '#fa645500']));
    if (cub) {
      path(
        'M25 109 Q37 103 52 106 Q61 100 75 106 Q94 108 105 103 Q96 111 99 111 L92 114 Q86 124 63 125 Q40 124 34 117Z',
        linear(105, 126, cream),
      );
      path('M40 117 Q50 124 71 121 Q55 128 40 117 M85 112 Q87 111 91 110 L86 115Z', '#fffef2');
      star(99, 95, 5, '#fff3a2', null, 0, 0.28);
      star(27, 97, 3.5, '#fff3a2', null, 0, -0.31);
      oval(105, 92, 1.6, 1.6, white);
      oval(94, 99, 1, 1, white);
    } else {
      path(
        'M76 112 Q97 103 109 107 Q105 116 92 119 L100 120 Q86 132 71 132 L78 135 Q55 144 40 129 L41 132 Q28 127 27 115Z',
        linear(110, 134, cream),
        umber,
        1.4,
      );
      path('M35 120 Q53 138 74 127 Q57 142 35 120 M85 119 L97 114 Q93 119 85 119', '#fffeec');
    }
    path('M32 57 Q49 37 75 40 Q86 46 95 59 L85 57 L89 62 Q74 61 57 53 Q44 63 35 61 L37 58Z', '#bd551e59');
    if (cub) {
      path(
        'M22 51 Q26 42 39 38 Q29 28 37 18 Q39 27 52 28 Q62 29 69 18 Q70 24 69 27 Q91 23 100 35 L106 31 Q103 48 90 53 L92 57 Q78 56 68 47 Q62 61 44 59 Q51 54 50 48 Q33 57 22 51Z',
        linear(22, 60, ['#fff99b', '#ffcd34', '#ff8f1c', '#eb5318']),
        umber,
        2.3,
      );
      path(
        'M35 23 Q40 34 59 32 Q51 39 42 34 Q37 32 35 23 M27 50 Q37 39 48 40 Q36 42 27 50 M52 54 Q61 43 57 37 Q70 40 52 54',
        '#fff68f',
      );
      path('M63 33 Q67 48 80 50 Q77 49 74 39 Z', '#ffb716');
    } else {
      path(
        'M22 61 Q25 30 55 27 Q84 19 110 33 Q106 36 102 36 Q117 44 116 64 Q99 53 90 51 L96 59 Q72 56 64 44 Q51 55 39 53 L41 49 Q33 49 22 61Z',
        linear(28, 62, fire),
        umber,
        2.2,
      );
      path(
        'M26 54 Q33 36 54 36 Q36 40 26 54 M70 39 Q89 51 93 51 Q86 44 86 40 Q102 43 111 57 Q106 39 94 36Z',
        '#ffae20',
      );
      path('M40 48 Q54 43 58 38 M87 41 Q93 43 99 48', null, '#fff18e', 1.6);
    }
    c.restore();
  }

  function pendant({ star, linear, jewel, gleam }, cub) {
    const x = cub ? 65 : 72,
      y = cub ? 149 : 148;
    star(x, y, cub ? 13.8 : 15.5, linear(y - 14, y + 13, gold), ink, 2, -0.14);
    jewel(x, y, 6.9, cub ? ['#fff', '#70fcff', '#0780da', '#0a1d6f'] : ocean);
    gleam(x - 7, y - 5, 4);
  }

  function head(b, cub) {
    if (cub) {
      collar(b);
      ear(b, 32, 51, 22, -0.56);
      ear(b, 130, 45, 24, 0.52);
    } else {
      ear(b, 29, 51, 15, -0.56);
      ear(b, 110, 49, 18, 0.55);
    }
    face(b, cub);
    crown(b, cub);
    pendant(b, cub);
  }

  function eyes({ c, path, oval, linear, radial, gleam }, cub) {
    for (const near of [false, true]) {
      const x = near ? 81 : 38;
      c.save();
      c.translate(x, cub ? 79 : 78);
      c.scale((near ? 1 : 0.76) * (cub ? 1.08 : 1), cub ? 1.15 : 1);
      const eye = cub
        ? 'M-14 0 C-14 -18 10 -21 13 -4 Q15 3 11 8 C5 17 -14 17 -14 0Z'
        : near
          ? 'M-14 -3 Q-6 -4 14 -12 C15 -1 10 11 -3 11 Q-15 11 -14 -3Z'
          : 'M-12 -12 Q5 -5 13 -3 Q14 12 0 11 Q-13 10 -12 -12Z';
      path(eye, linear(-8, 10, ['#f0b073', '#fff6da', '#fff']), ink, 1.8);
      c.save();
      c.clip(new Path2D(eye));
      const iris = cub ? ['#0c1439', '#065591', '#13dbef', '#acffff'] : ['#37102a', '#9d3518', '#ff9813', '#fff18f'];
      const cx = near ? -3.9 : -1.8,
        cy = cub ? -0.6 : 1;
      oval(cx, cy, 10.5, 13, linear(-8, 12, iris), ink, 1.5);
      oval(cx - 0.4, cy - 1.8, 7.3, 10, radial(cx, cy + 5, 12, ['#46203b', '#170e23']));
      oval(cx + 1, cy + 8.8, 3.5, 1.3, iris[3], null, 0, -0.21);
      oval(cx - 2.2, cy - (cub ? 5 : 2), cub ? 3.3 : 2.5, cub ? 3.6 : 2.5, '#fff');
      oval(cx + 3, cy + 3, 1.4, 1.4, '#fff');
      if (cub) gleam(cx + 5, cy - 5, 2.7);
      c.restore();
      path(
        cub ? 'M-14 0 Q-14 -15 1 -15 Q12 -15 13 -4' : near ? 'M-15 -3 Q-10 -3 15 -13' : 'M-13 -13 Q5 -4 14 -3',
        null,
        ink,
        2.7,
      );
      c.restore();
    }
  }

  function brows({ path, linear }, cub, focused) {
    if (cub) {
      path(
        focused
          ? 'M27 57 Q32 61 43 63 Q49 65 46 70 Q30 66 27 57 M69 64 Q82 62 93 57 Q88 64 72 70 Q65 71 69 64'
          : 'M27 63 Q33 55 44 60 Q46 61 45 64 Q44 66 41 64 Q35 61 27 63 M69 63 Q82 53 92 62 Q80 60 73 66 Q71 67 69 66Z',
        '#84251c',
      );
    } else {
      path(
        'M25 54 Q28 59 42 63 Q52 65 50 73 Q46 73 37 69 Q22 64 25 54Z M63 71 Q61 65 76 63 Q91 61 98 54 Q102 60 92 65 L97 64 Q94 69 79 70 Q68 75 63 71Z',
        linear(54, 73, ['#fffdd0', '#fff5ac', '#f59022']),
        umber,
        1.8,
      );
      path('M28 59 L39 64 M70 67 Q90 64 95 59', null, white, 1.6);
    }
  }

  function muzzle({ c, path, oval, linear, radial }, cub, roar, opening) {
    c.save();
    if (cub) {
      c.translate(5, 7);
      c.scale(0.91, 0.91);
    }
    if (opening !== undefined) {
      // 上唇和鼻子保持原位。下颌张开时牙齿留在上方，舌尖随下颌移动。
      if (opening > 0) {
        const y = 109 + (cub ? 17 : 23) * opening;
        const jaw = new Path2D(`M37 106 Q43 ${y} 57 ${y} Q72 ${y} 78 104 Z`);
        path(jaw, linear(108, y, ['#2d1026', '#a8323e']), ink, 1.9);
        c.save();
        c.clip(jaw);
        oval(56, y + 3, 14, 10, linear(y - 7, y, ['#ffb69c', '#ff5c75']));
        path('M40 106 Q44 126 48 109 M64 109 Q68 126 74 106', white, ink, 1.1);
        c.restore();
      }
    } else if (roar || cub) {
      const jaw = roar
        ? cub
          ? 'M37 106 Q38 126 57 126 Q76 126 78 104Z'
          : 'M37 106 Q38 133 57 133 Q76 132 78 104Z'
        : 'M39 105 Q47 121 57 121 Q67 121 74 104Z';
      path(jaw, linear(108, 130, ['#2d1026', '#a8323e']), ink, 2.1);
      c.save();
      c.clip(new Path2D(jaw));
      oval(56, roar ? (cub ? 127 : 132) : 123, 14, roar ? 10 : 8, linear(115, 133, ['#ffb69c', '#ff5c75']));
      c.restore();
      path(
        roar ? 'M39 107 Q42 128 47 110 M64 110 Q68 129 75 106' : 'M41 107 Q44 118 48 109 M64 109 Q67 118 72 107',
        white,
        ink,
        1.1,
      );
    } else {
      path('M38 108 Q44 121 57 120 Q72 120 77 106Z', linear(106, 121, cream), umber, 1.4);
      path('M41 107 Q44 119 48 108 M65 109 Q69 121 74 106', white, ink, 1.2);
    }
    path(
      'M52 95 Q39 86 31 97 Q27 105 34 109 Q43 116 53 106 Q64 116 78 108 Q87 103 79 95 Q69 87 52 95Z',
      radial(50, 94, 33, ['#fff', '#fff8d7', '#ffdc91']),
      '#b85422',
      1.4,
    );
    path('M33 106 Q42 115 53 105 Q68 116 80 104 M53 105 L52 99', null, ink, 2.3);
    for (const [x, y] of [
      [36, 101],
      [42, 103],
      [38, 106],
      [64, 101],
      [71, 99],
      [70, 104],
    ])
      oval(x, y, 1.1, 1, '#b55928');
    path(
      'M43 91 Q51 88 60 91 Q64 93 60 97 Q53 104 49 101 Q39 96 43 91Z',
      linear(89, 101, ['#be6151', '#6b2737', '#251225']),
      ink,
      1.7,
    );
    oval(49, 92.5, 3.7, 1.2, '#ffc7a5', null, 0, -0.13);
    c.restore();
  }

  // 伙伴动作以脚底为基准。呼吸、摆尾一直延续，只有互动按这一句的起点计时。
  function friendMotion(cub, time, pet) {
    const { mood, action, reduced } = pet;
    const t = reduced ? 0 : time;
    const age = reduced ? .42 : pet.age ?? .42;
    const accent = reduced ? 0 : pet.accent || 0;
    const ease = x => .5 - .5 * cos(PI * max(0, min(1, x)));
    const pulse = (a, b, d) => ease((age - a) / (b - a)) * ease((d - age) / (d - b));
    const hold = ease(age / .24) * ease((1.5 - age) / .53);
    const rub = mood === 'pat' ? hold : 0;
    const tickle = action === 'pat2' ? rub : 0;
    const hello = mood === 'greet' ? hold : 0;
    const wonder = mood === 'talk' ? hold : 0;
    const cheer = mood === 'cheer' ? hold : 0;
    const clap = mood === 'cheer' && action === 'high';
    const reach = mood === 'high' ? ease(age / .34) : clap ? ease((.73 - age) / .46) : 0;
    const run = pet.running && !reduced ? sin(t * (cub ? 13 : 9)) : 0;
    const beat = t * (cub ? 5.2 : 2.55);
    const breath = sin(beat), sway = sin(beat * .53), lag = sin(beat - .95);
    const nod = pulse(.04, .38, .92);
    const paw = max(0, sin(t * 1.86)) ** 8;
    const flick = max(0, sin(t * 2.06)) ** 12;

    if (cub) {
      // 小王子先蹲再跳，落地后轻弹一次。摸第二次时两耳一前一后抖动。
      const spring = reduced ? 0 : mood === 'cheer' ? 1 : mood === 'greet' ? .72 : 0;
      const crouch = spring * (pulse(0, .13, .21) + .8 * pulse(.57, .68, .8));
      const jump = spring * (pulse(.17, .37, .61) + .37 * pulse(.73, .88, 1.06));
      const wiggle = sin(age * 13) * tickle;
      // 「尾巴转三圈」时摆动整根尾巴，星形尾尖稍慢半拍地跟上。
      const spin = action === 'b' && !reduced ? cheer : 0;
      const angle = age * 4 * PI;
      return {
        air: 11 * jump,
        chest: 3.9 * breath + 3 * run + 7 * crouch + 4 * rub - 3 * accent,
        lean: 4 * sway + 4 * rub + 4 * reach - 4 * wonder,
        nod: 2.1 * lag + 5 * rub - 2 * hello - 2.6 * accent,
        tilt: .083 * sway + .049 * lag + .19 * wonder - .16 * rub + .1 * wiggle + .11 * hello + .08 * accent,
        tail: .21 * sin(beat * 1.26) + .10 * sway + .2 * jump + .13 * run + .16 * spin * sin(angle),
        tip: -.23 * sin(beat * 1.26 - 1.1) - .18 * jump + .19 * wiggle - .29 * spin * cos(angle),
        cape: .084 * lag - .16 * jump - .09 * reach + .1 * run,
        ears: .38 * flick + .18 * wonder + .25 * jump + .25 * tickle,
        twitch: .09 * lag + .28 * wiggle + .13 * accent,
        crown: .08 * lag - .14 * jump + .12 * wiggle,
        lift: 7 * paw + 13 * max(0, run) + 9 * jump + 6 * wonder,
        reach, wave: .15 * sin(beat * 2.15) - .1 * accent,
        smile: max(rub, cheer * pulse(.05, .26, .87)),
        brow: -2 * wonder - 1.8 * accent,
      };
    }
    // 狮王踏稳前爪，行礼时压低头，昂首时鬃毛张开。第二次摸头会抖开鬃毛。
    const bow = nod * (hello + (action === 'a' ? cheer : 0));
    const shake = tickle * sin(age * 11);
    return {
      air: 0,
      chest: 3.2 * breath + 4.4 * bow + 1.8 * run - 3 * accent - 2 * reach,
      lean: 2.2 * sway - 4 * bow + 3 * reach + 3.8 * shake,
      nod: 1.5 * lag + 5 * bow + 5.2 * rub - 7 * tickle - 3 * accent - 2 * cheer,
      tilt: .038 * sway - .105 * bow - .105 * rub + .112 * tickle + .067 * shake + .08 * wonder + .056 * accent,
      mane: .026 * lag + .05 * accent + .082 * tickle + .034 * cheer,
      tail: .138 * sin(beat * .84) + .088 * flick + .067 * cheer,
      tip: .14 * sin(beat * 2.1 - .8) - .2 * flick + .1 * accent,
      cape: .067 * lag + .091 * bow - .067 * cheer + .061 * run,
      crown: .032 * lag - .073 * shake,
      lift: 4 * bow + 9 * max(0, run) + 4 * nod * wonder,
      reach, wave: .054 * sin(beat * 2.1) - .093 * accent,
      smile: max(rub, bow, cheer * pulse(.07, .28, .85)),
      brow: -2 * accent - 1.5 * hello,
    };
  }

  function draw(c, role, time = 0, phase = 'patrol', progress = 0, pose) {
    const cub = role === 'cub',
      t = time * (cub ? 1.24 : 1);
    const friend = phase === 'friend' && pose?.pet && friendMotion(cub, time, pose.pet);
    const wind = friend ? 0 : pose ? pose.wind : phase === 'warn' ? progress : 0;
    const strike = friend ? 0 : pose ? pose.hit : phase === 'attack' ? min(1, (1 - progress) * 4) : 0;
    const slam = pose?.slam || 0;
    const raise = pose?.paw || 0;
    const inhale = pose?.jaw || 0;
    const focused = wind + strike > 0.23;
    const breath = sin(t * 3.4),
      step = phase === 'patrol' ? sin(t * 6) : 0;
    function place(id, paint, x, y, w, h) {
      c.drawImage(layer(id, paint, x, y, w, h, cub), x, y, w, h);
    }
    function pivot(x, y, a, sx = 1, sy = sx) {
      c.translate(x, y);
      c.rotate(a);
      if (sx !== 1 || sy !== 1) c.scale(sx, sy);
      c.translate(-x, -y);
    }
    c.save();
    c.translate(-105, -97);
    if (friend) {
      const { air, chest, lean, lift, reach } = friend;
      c.translate(0, -air);
      c.save();
      c.translate(0, chest * .54);
      pivot(162, 124, friend.tail);
      place('stem', tailStem, 140, 74, 66, 66);
      pivot(185, 87, friend.tip);
      place('tip', tailTip, 161, 29, 52, 68);
      c.restore();
      // 披风和前爪分开运动。胸口起伏时以脚底为轴，不让后脚跟着滑动。
      c.save();
      pivot(103, 188, 0, 1 + chest * .002, 1 - chest / 100);
      place('trunk', trunk, 9, 72, 180, 121);
      pivot(98, 115, friend.cape);
      place('cape', cape, 53, 72, 152, 88);
      c.restore();
      if (reach < .5) {
        c.save();
        // 先抬起脚尖，再把前爪翻到正面。翻腕时让两个图层的掌心落在同一位置。
        const toe = lift * (1 - 2 * reach) + 30 * reach + 5 * sin(2 * PI * reach);
        c.translate(0, chest * .3 * reach - toe);
        pivot(103, 137, -2.44 * reach + lift * .022);
        place('paw', paw, 56, 124, 70, 71);
        c.restore();
      }
      if (cub) {
        c.save();
        c.translate(lean * .55, chest * .75);
        place('collar', collar, 22, 100, 124, 62);
        c.restore();
      }
      c.save();
      c.translate(lean, chest + friend.nod);
      pivot(74, 121, friend.tilt);
    } else {
      c.save();
      pivot(162, 124, 0.078 * sin(t * 3.6) + 0.08 * strike - 0.09 * wind + 0.17 * slam);
      place('tail', tail, 140, 30, 70, 110);
      c.restore();
      place('body', body, 9, 72, 196, 121);
      c.save();
      // 震地先抬爪，爪子触地与地面震波同时发生。轻快的王子步幅更大。
      c.translate(-13 * strike - 3 * step, -12 * (strike - slam) - (cub ? 8 : 4) * max(0, step) - 12 * raise);
      pivot(103, 137, 0.28 * (strike - slam) + 0.45 * raise);
      if (!pose?.wave) place('paw', paw, 56, 124, 70, 71);
      c.restore();
      c.translate(3 * wind - 4 * strike, 1.4 * breath + 4 * wind - strike - 6 * inhale);
      pivot(74, 121, -0.023 * breath - 0.056 * wind + 0.052 * strike + 0.11 * inhale - 0.1 * slam);
    }
    if (!cub) {
      c.save();
      pivot(78, 91, friend ? -.42 * friend.tilt : 0.034 * sin(t * 3.4 + 0.6));
      const puff = 1 + (friend ? friend.mane : 0.014 * sin(t * 4.5) + 0.033 * (wind + strike));
      c.translate(79, 90);
      c.scale(puff, puff);
      c.translate(-79, -90);
      place('mane', mane, -1, 8, 181, 162);
      c.restore();
    }
    if (friend) {
      if (cub) {
        c.save();
        pivot(42, 65, -friend.ears + friend.twitch, 1, 1 - .33 * friend.ears);
        place('earL', b => ear(b, 32, 51, 22, -.56), 4, 22, 58, 59);
        c.restore();
        c.save();
        pivot(116, 61, friend.ears + friend.twitch, 1, 1 - .33 * friend.ears);
        place('earR', b => ear(b, 130, 45, 24, .52), 99, 13, 62, 63);
        c.restore();
      } else {
        place('ears', b => {
          ear(b, 29, 51, 15, -.56);
          ear(b, 110, 49, 18, .55);
        }, 6, 23, 129, 55);
      }
      place('face', face, 0, 0, 153, 147);
      c.save();
      pivot(cub ? 97 : 64, 34, friend.crown);
      place('crown', crown, 25, -3, 108, 55);
      c.restore();
    } else place('head', head, 4, 0, 156, 164);
    c.save();
    if (cub) {
      c.translate(-9, -7);
      c.scale(1.22, 1.15);
    }
    const blink = friend ? 1 - max(pose.blink || 0, friend.smile)
      : pose?.blink !== undefined ? 1 - pose.blink
      : phase === 'attack' || phase === 'warn' ? 1 : min(1, Math.abs((t % 3.6) - 2.8) * 10);
    c.save();
    c.translate(0, 79);
    c.scale(1, 1 - 0.16 * wind - 0.07 * strike);
    c.translate(0, -79);
    if (blink < 1) {
      const top = 81 - blink * 23,
        bottom = 81 + blink * 20;
      const lids = new Path2D();
      for (const x of [38, 81]) {
        const r = x === 38 ? 11 : 15;
        lids.moveTo(x - r, top);
        lids.quadraticCurveTo(x, top - 6, x + r, top);
        lids.lineTo(x + r, bottom);
        lids.quadraticCurveTo(x, bottom - 6, x - r, bottom);
        lids.closePath();
        const lashes = new Path2D();
        lashes.moveTo(x - r, top);
        lashes.quadraticCurveTo(x, top - 6, x + r, top);
        c.lineCap = 'round';
        c.lineWidth = 3;
        c.strokeStyle = ink;
        c.stroke(lashes);
      }
      c.clip(lids);
    }
    if (blink > 0.15) place('eyes', eyes, 19, 57, 82, 43);
    c.restore();
    c.save();
    c.translate(0, friend ? friend.brow : 1.8 * (wind + strike));
    place(focused ? 'focus' : 'brows', (b, k) => brows(b, k, focused), 20, 50, 82, 26);
    c.restore();
    const roar = strike > 0.2 || inhale > 0.35;
    if (pose?.mouth !== undefined) {
      // 只缓存九张鼻口局部图，避免交谈时每帧重画整个头像。
      const frame = Math.round(8 * min(1, max(0, pose.mouth)));
      place('talk' + frame, (b, k) => muzzle(b, k, false, frame / 8), 24, 84, 64, 53);
    } else place(roar ? 'roar' : 'smile', (b, k) => muzzle(b, k, roar), 24, 84, 64, 53);
    c.restore();
    if (friend) {
      c.restore();
      c.save();
      c.translate(friend.lean * .65, friend.chest * .78 + (cub ? 0 : friend.nod * .7));
      pivot(70, 134, friend.tilt * .65 - friend.crown);
      place('pendant', pendant, 45, 127, 49, 43);
      c.restore();
    }
    if (friend ? friend.reach >= .5 : pose?.wave) {
      c.save();
      if (friend) {
        const extend = 2 * friend.reach - 1;
        c.translate(7 * extend - 3, friend.chest * .61 - 6 - 2 * extend);
        pivot(101, 146, .66 * (1 - extend) + friend.wave * extend, .87 + .21 * extend);
      } else pivot(97, 153, .11 * sin(t * 13));
      place('wave', wave, 84, 90, 100, 87);
      c.restore();
    }
    if (wind || strike) {
      const { gleam } = brush(c);
      const intensity = (wind + strike) * (0.7 + 0.3 * sin(t * 16));
      gleam(cub ? 92 : 57, 24, 10 * intensity);
      gleam(cub ? 72 : 79, 142, 9 * intensity);
      gleam(cub ? 143 : 147, 57, 8 * intensity);
    }
    c.restore();
  }

  function pennant({path, linear, star, jewel, oval}, cub) {
    const colors = cub ? ['#124c9d','#299adc','#2f53bd','#302573'] : ['#971434','#fd6546','#d01c3b','#7e1636'];
    path('M-46 0 H46 V163 L0 209 L-46 163Z', linear(0,203,colors), '#522654',4);
    path('M-42 3 H42 V161 L0 203 L-42 161Z',null,linear(0,200,gold),5);
    path('M-32 0 V139 L0 177 L32 139 V0', null, '#ffde838c',2);
    path('M-48 0 H48 V32 L0 55 L-48 32Z',linear(1,50,gold),ink,2);
    path('M-43 0 H43 V26 L0 45 L-43 26Z',linear(0,43,colors));
    path('M-58 1 H58 V11 H-58Z',linear(1,11,gold),ink,2);
    jewel(0,31,13,cub ? ocean : fire);
    const center = linear(60,143,gold);
    if (cub) star(0,104,32,center,'#7e492e',2);
    else {
      oval(0,104,19,19,center,umber,2);
      for (let i=0;i<8;i++) {
        const a = i * PI / 4;
        star(27 * sin(a),104 - 27 * cos(a),5,center,null);
      }
    }
    path('M-6 151 L0 142 L6 151 L0 161Z', center);
  }
  function court(c, role, time, camera, width, lift) {
    const cub = role === 'cub';
    const banner = layer('banner',pennant,-60,-2,120,215,cub);
    const scale = min(1.22,width/1280);
    // 旗帜挂在赛场的两侧，角色跳起和画面升高时稍有视差。
    for (const side of [-1,1]) {
      c.save();
      c.globalAlpha = .84;
      c.translate(camera + width * (.5 + side * .269), 8 - lift);
      c.scale(scale,scale);
      c.rotate(.046 * sin(time * 2.1 + side));
      c.drawImage(banner,-60,-20,120,215);
      c.restore();
    }
  }

  function icon(role) {
    if (!icons.has(role)) {
      const canvas = document.createElement('canvas');
      canvas.width = 525;
      canvas.height = 485;
      const c = canvas.getContext('2d');
      c.translate(canvas.width / 2, canvas.height / 2);
      c.scale(2.47, 2.47);
      draw(c, role);
      icons.set(role, canvas.toDataURL('image/png'));
    }
    return icons.get(role);
  }
  window.SproutRoyals = { draw, icon, court };
})();
