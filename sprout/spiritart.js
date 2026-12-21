// 小龙王子。头、爪子和表情分开画，方便在跟随和讲题时切换动作。
(() => {
  'use strict';
  const poses = new Map();
  const ink = '#571d2c', sienna = '#a13a20', ochre = '#c15e22', navy = '#18265e', white = '#fffef1';
  const defs = Object.entries({
    scales: ['r', 'fff499 ffc031 ff8022 ef4921 b01b2c'],
    cheek: ['r', 'ffffe0 fff4b2 ffcb75 eb8844'],
    horn: ['v', 'ffffff fff7cc ffda8d ee9552 b85023'],
    gold: ['v', 'ffffd8 fff865 ffc219 f7800c ffc134'],
    tangerine: ['v', 'ffef87 ffb72a ff8720 ef4618 bc1931'],
    crest: ['v', 'ffc32c ff7531 d52724 88142b'],
    wing: ['v', 'ffef77 ffb528 f97826 c4321c'],
    ruby: ['r', 'ffc29c fe694b dc222e 881031'],
    paw: ['r', 'fff198 ffb637 ff8726 ec481e bd1c28'],
    scarf: ['v', '98f6ff 1eb9ff 1374f7 2442c1 501873'],
    satin: ['r', 'ceffff 2ce9ff 1773fd 3d22a5'],
    forest: ['v', 'f5ff99 9fee38 11ca80 007578'],
    gem: ['r', 'dffffb 08ebe0 0982e0 231479'],
    eye: ['v', '17152d 201431 332240 007c94 43ffd1'],
    tongue: ['v', 'ff9d89 ff4053 d50c4b'],
  }).map(([id, [type, palette]]) => {
    const tag = type === 'r' ? 'radialGradient' : 'linearGradient';
    const attrs = type === 'r' ? 'cx="44%" cy="24%" r="78%"' : 'x2=".08" y2="1"';
    const stops = palette.split(' ').map((c, i, a) =>
      '<stop offset="' + i / (a.length - 1) + '" stop-color="#' + c + '"/>').join('');
    return '<' + tag + ' id="' + id + '" ' + attrs + '>' + stops + '</' + tag + '>';
  }).join('');

  function portrait(pose, parts) {
    let art = '';
    const wink = pose === 'wink', happy = pose === 'happy', think = pose === 'think';
    // 陪伴动作复用原画。嘴和眼睑交给舞台按声音幅度和眨眼进度绘制。
    const wave = pose === 'wave', acting = wave || pose === 'talk' || pose === 'lids';
    const paint = (fill) => !fill ? 'none' : fill.startsWith('#') ? fill : 'url(#' + fill + ')';
    function shape(element, fill, edge, width = 4.2) {
      art += element + ' fill="' + paint(fill) + '"' +
        (edge ? ' stroke="' + edge + '" stroke-width="' + width + '"' : '') + '/>';
    }
    const p = (d, fill, edge, width) => shape('<path d="' + d + '"', fill, edge, width);
    const line = (d, edge = ink, width = 2.6) => p(d, null, edge, width);
    const oval = (x, y, rx, ry, fill, edge, width) =>
      shape('<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '"', fill, edge, width);
    const dot = (x, y, r, fill, edge, width) => oval(x, y, r, r, fill, edge, width);
    function group(transform, draw) {
      art += '<g transform="' + transform + '">';
      draw();
      art += '</g>';
    }
    function star(x, y, angle, s) {
      group('translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + s + ')', () => {
        p('M-4-22Q0-29 4-22L10-11 24-8Q30-7 25-1L17 7 18 20Q18 26 12 23L0 16-12 23Q-18 26-18 20L-17 7-25-1Q-30-7-24-8L-10-11Z', 'gold', ink, 3.7);
        p('M0-21V1L-8-9ZM0 1L21-5 12 6ZM0 1L0 13-14 20Z', '#fffad1');
        p('M0 1L14 19 0 13ZM0 1L-14 5-22-5Z', '#d234244d');
        p('M0-8Q0-1 8 0Q0 1 0 8Q0 1-8 0Q0-1 0-8', white);
      });
    }

    function tail() {
      p('M129 223C69 265 70 206 39 190Q36 215 49 239Q78 298 143 274Z', 'tangerine', ink);
      p('M46 217Q76 285 125 250L134 268Q66 292 46 217Z', 'horn', sienna, 2.3);
      line('M76 252L70 260M94 258L91 271', '#dc883f', 2.4);
      p('M73 232Q79 214 91 213L95 238Z', 'crest', ink, 3);
      star(37, 190, -21, 1.03);
      dot(55, 226, 3, '#fff4b4');
      dot(63, 232, 2, '#fff4b4');
    }

    function farWing() {
      p('M220 214Q259 155 305 156Q292 168 296 190Q276 185 266 209L252 236Z', 'wing', ink);
      line('M293 163L245 205M286 185L260 207', '#ae321f', 3);
    }
    function nearWing() {
      p('M120 224Q94 185 63 201Q71 176 43 169Q49 147 13 119Q81 98 129 173Z', 'wing', ink);
      p('M26 121Q78 110 102 157Q70 136 26 121Z', '#fff79b');
      p('M23 123Q70 145 48 165Q70 168 68 193Q84 179 104 198Q89 164 23 123Z', '#ffc630');
      p('M111 195C102 162 56 142 29 125C96 125 114 166 127 180L134 161C113 127 70 94 13 119C34 130 40 151 43 169Q50 148 38 136Q77 153 111 195Z', 'crest', ink, 3.4);
      p('M18 118Q68 103 102 142Q67 111 18 118Z', '#ffec73');
      line('M65 149Q80 174 64 199', '#ac381e', 3.4);
      star(62, 153, 8, .49);
    }

    function scarfEnds() {
      p('M146 179C79 168 106 217 63 211Q89 231 109 218Q104 241 78 238C138 262 109 206 151 209Z', 'scarf', navy);
      p('M89 215Q107 212 119 186Q119 204 89 215ZM101 239Q121 226 118 216Q127 232 101 239Z', '#79edff');
      line('M83 208Q87 216 94 219M103 233L110 244', '#ffe972', 4.2);
    }

    function backPaw() {
      group(happy || wink || wave ? 'rotate(9 235 229)' : 'rotate(36 235 229)', () => {
        p('M213 213Q239 218 254 190Q251 173 263 176Q269 162 279 172Q296 172 286 198Q273 237 230 250Z', 'paw', ink);
        line('M263 176L264 183M279 172L277 180', sienna, 2.4);
        oval(268, 198, 12, 10, 'ruby', sienna, 2.1);
        dot(265, 195, 3, '#ffb790');
        dot(258, 187, 3.1, '#d94732');
        dot(269, 182, 3.4, '#d94732');
        dot(281, 185, 3.2, '#d94732');
      });
    }

    function body() {
      p('M132 159Q92 204 105 256C117 305 245 297 250 247Q257 202 214 158Z', 'scales', ink);
      p('M173 192C151 212 146 255 163 279Q215 299 241 263Q261 227 216 187Z', 'cheek', sienna, 2.8);
      line('M160 222Q207 239 239 217M156 249Q211 267 243 242', '#e68c45', 2.7);
      p('M108 238Q120 270 147 268Q124 281 114 260Z', '#ff9a3f');
    }

    function foot(x, y, a) {
      group('translate(' + x + ' ' + y + ') rotate(' + a + ')', () => {
        p('M-6-13Q-25-7-21 22Q-17 48 24 39Q47 36 37 15Q34 4 21 4Q20-7 12-9Q3-16-6-13Z', 'paw', ink);
        p('M-15 25Q7 38 27 25L31 34Q-1 49-15 25Z', '#ed541f');
        p('M-12 1Q1-10 13 4Q2 0-12 8', '#ffef96');
        for (let i = 2; i >= 0; i--) {
          group('translate(' + (i * 13 - 2) + ' ' + (i === 2 ? -4 : 0) + ')', () => {
            p('M-5 34Q-7 21 3 22Q12 22 14 37Q3 44-5 34Z', 'horn', ink, 2.7);
            line('M0 29Q2 25 6 27', white, 1.7);
          });
        }
      });
    }

    function scarf() {
      p('M123 153Q155 169 232 162Q252 165 251 187Q250 205 213 216Q151 221 124 191Q113 176 123 153Z', 'scarf', navy);
      p('M126 176Q154 198 227 186Q224 194 156 195Q198 213 242 187Q222 213 171 209Q136 198 126 176Z', '#148ff8');
      line('M139 190Q174 220 234 199', '#6aeaff', 3);
      line('M225 190Q244 185 247 177', '#73fcff', 3.4);
      star(204, 207, 3, .65);
      dot(204, 207, 7, 'gem', navy, 1.5);
      dot(202, 204, 2.8, white);
    }

    function nearPaw(raised) {
      if (raised) {
        p('M144 240Q118 259 93 230Q75 209 79 183Q80 175 88 176Q93 163 103 171Q118 168 119 190Q128 184 132 193L129 208Q146 208 147 225', 'paw', ink);
        line('M88 176L91 185M103 171L105 180', sienna, 2.7);
        oval(105, 207, 13, 11, 'ruby', sienna, 2);
        oval(101, 204, 5, 3, '#ffb59c');
        dot(89, 194, 4, '#d94732');
        dot(100, 188, 4, '#d94732');
        dot(113, 190, 4, '#d94732');
        line('M121 236Q112 234 107 227', '#ffcf4a', 3);
        return;
      }
      group(think ? 'translate(142 223) rotate(3) scale(1.1)' :
        happy ? 'translate(132 216) rotate(-114)' : 'translate(135 216) rotate(84)', () => {
        p('M-12-12Q-1-32 18-26Q22-47 33-37Q40-51 50-39Q64-37 53-14Q35 17 3 13Q-12 13-12-12', 'paw', ink);
        line('M33-37L32-29M50-39L46-30', sienna, 2.3);
        p('M-7-13Q2-27 19-22Q8-22-7-13M22-31Q23-37 29-35Q25-34 22-31', '#fff495');
        dot(36, -20, 4, '#ffcc55');
        dot(28, -15, 3, '#ffcc55');
      });
    }

    function crown() {
      p('M192 40C165 40 153 27 151 9Q175 6 189 26Q199 5 227 6Q222 35 196 37Z', 'forest', navy, 3.7);
      line('M165 19Q179 23 191 38Q197 24 214 16', '#046e6b', 3);
      p('M160 14Q177 14 182 23Q172 17 160 18ZM200 23Q205 11 220 11Q206 15 200 23', white);
      p('M158 59L146 27 178 41 193 23 210 42 234 28 226 64Q196 77 158 59Z', 'gold', ink);
      p('M156 38L165 55 177 51ZM185 40L194 30 203 43Z', '#fffbbe');
      line('M161 56Q189 66 225 58', ochre, 3);
      dot(149, 28, 5.5, 'gold', ink, 2.5);
      dot(233, 28, 5.5, 'gold', ink, 2.5);
      dot(193, 52, 13, 'gold', sienna, 2.2);
      dot(193, 52, 9, 'gem', navy, 1.7);
      dot(190, 48, 3.4, white);
    }

    function horns() {
      p('M236 67Q263 62 272 25Q313 67 266 99Z', 'horn', ink);
      p('M269 90Q284 72 278 40Q296 71 269 90', '#ffe79f');
      line('M274 45Q269 62 255 69', white, 4);
      p('M126 82Q72 87 77 20Q96 51 133 48Z', 'horn', ink);
      p('M84 36Q96 55 121 54L109 64Q92 58 84 36', white);
      line('M96 71Q100 58 110 51M121 53Q111 65 109 77', '#d6813f', 2.2);
    }

    function eye(x, y, far) {
      group('translate(' + x + ' ' + y + ') rotate(' + (far ? -5 : 6) + ') scale(' + (far ? '.78 .89' : '1') + ')', () => {
        if (happy || (wink && far)) {
          p('M-27 6Q-4-39 22-3Q26 6 18 6Q0-12-21 10Q-28 14-27 6', ink);
          line('M-17 11Q-6 7 5 9', '#ffe488', 2.7);
          return;
        }
        oval(0, 0, 26, 31, '#fff7df', ink, 3.2);
        p('M-26 1Q-22-26-2-25Q16-23 22-8Q-6-22-26 1', '#e3bfd3');
        const dx = think ? 0 : 4;
        group('translate(' + dx + ' ' + (think ? -4 : 1) + ')', () => {
          oval(0, 0, 21, 27, 'eye', '#321828', 2);
          oval(1, -3, 15, 19, '#160f29');
          p('M-17 10Q1 28 17 9Q5 34-17 10Z', '#a9ffee');
          oval(-7, -11, 8, 9, white);
          dot(10, -5, 4.3, white);
          dot(-11, 8, 2.4, '#a2f8ff');
          p('M6 9Q6 15 12 15Q6 15 6 22Q6 15 0 15Q6 15 6 9', white);
        });
        p('M-33-20Q-22-19-15-30Q13-46 27-9Q11-33-13-24L-23-15Z', ink);
        line('M-8 34L6 34', '#ffbc4c', 2.6);
      });
    }

    function head() {
      horns();
      p('M97 116L62 122Q77 106 74 89L54 66Q84 57 117 81Z', 'crest', ink);
      p('M83 112Q89 97 71 75Q90 74 101 90Z', '#ffb53e');
      p('M89 111C81 45 151 33 198 43Q263 36 277 105Q289 129 270 151Q252 192 177 193C134 195 86 176 80 147L67 142 87 133 64 113Z', 'scales', ink);
      p('M101 94Q120 53 166 57Q121 62 101 94M103 129Q85 104 104 83Q91 104 103 129Z', '#fff697');
      p('M73 117L99 119Q87 91 111 73Q87 121 133 150Q111 149 97 138L77 142 96 147Q99 157 123 171Q94 163 82 146L74 142 94 135Z', '#f25625');
      p('M220 50Q254 60 261 82Q241 62 220 62Z', '#ffef77');
      p('M129 70Q137 66 145 70Q140 78 131 80ZM111 80L120 72 126 81 116 89Z', '#f88925');
      if (!parts) crown();
      p('M184 95Q200 77 206 67Q225 75 221 94Q208 107 184 95Z', 'horn', sienna, 3.3);
      p('M192 92Q201 81 206 73Q209 84 206 89Z', white);
      line(think ? 'M128 83Q145 66 160 77' : 'M132 85Q145 75 155 82', sienna, 5.2);
      line(think ? 'M233 81Q247 72 258 86' : 'M235 77Q246 70 256 80', sienna, 4.7);
      if (pose !== 'lids') {
        eye(151, 119, false);
        eye(247, 111, true);
      }
      oval(114, 145, 15, 9, '#ff6660');
      oval(110, 142, 6, 3, '#ffa57e');
      dot(124, 138, 3, '#ffdda1');
      p('M130 161Q168 159 184 139C203 115 240 135 260 126C288 114 305 155 265 175C226 195 156 205 124 172Q120 163 130 161Z', 'cheek', sienna, 2.9);
      p('M131 169Q158 185 205 183Q264 175 287 151Q277 180 211 188Q155 192 131 169', '#ffd983');
      p('M186 143Q200 127 226 134Q202 135 186 143M253 132Q275 122 283 138Q269 129 253 132', white);
      p('M203 144Q205 135 215 146Q206 150 203 144M255 141Q261 130 266 138Q265 144 255 141Z', '#8f3624');
      if (think) {
        line('M200 167Q216 161 225 166Q229 168 235 163', ink, 4);
      } else if (!acting) {
        p('M175 157Q213 166 260 150Q239 181 213 181Q187 181 175 157Z', '#70162a', ink, 3.7);
        p('M193 172Q215 159 237 172Q214 186 193 172Z', 'tongue');
        p('M183 159L191 170Q195 171 197 161ZM236 157L244 165 250 154Z', 'horn', ink, 2.3);
        line('M170 156Q204 169 264 149', ink, 3.4);
      }
      line('M125 173Q164 204 244 184Q280 174 287 153', ink, 3.4);
    }

    // 头像仍按原来的顺序叠画。舞台则把同一套矢量部件排进一张图，保留关节后面的完整轮廓。
    let x = 0, y = 0, width = parts ? 560 : 320, height = parts ? 0 : 320;
    function part(name, draw, left, top, w, h) {
      if (!parts) return draw();
      if (x + w > width) { x = 0; y = height; }
      parts[name] = [x, y, left, top, w, h];
      group('translate(' + (x-left) + ' ' + (y-top) + ')', draw);
      x += w;
      height = Math.max(height, y + h);
    }
    part('tail', tail, 4, 154, 144, 136);
    part('farWing', farWing, 214, 150, 96, 94);
    part('nearWing', nearWing, 8, 92, 132, 138);
    part('ends', scarfEnds, 58, 170, 98, 84);
    part('farPaw', backPaw, 192, 154, 120, 124);
    part('body', body, 96, 150, 162, 148);
    part('left', () => group('translate(10 4)', () => foot(112, 258, -7)), 88, 242, 86, 74);
    part('right', () => foot(207, 256, 8), 174, 234, 80, 78);
    part('scarf', scarf, 112, 148, 146, 82);
    part('head', () => group(think ? 'translate(0 4) rotate(-6 190 178)' : wink ? 'rotate(4 190 178)' : 'rotate(0)', head), 48, 14, 248, 188);
    part('paw', () => nearPaw(wink || wave), 112, 196, 90, 88);
    if (parts) {
      part('wave', () => nearPaw(true), 72, 162, 82, 92);
      part('crown', crown, 140, 0, 104, 78);
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + width*1.5 + '" height="' + height*1.5 + '" viewBox="0 0 ' + width + ' ' + height + '" ' +
      'stroke-linejoin="round" stroke-linecap="round"><defs>' + defs + '</defs>' + art + '</svg>';
  }

  function prince(pose) {
    if (!['happy', 'wink', 'think', 'talk', 'wave', 'lids'].includes(pose)) pose = 'idle';
    if (!poses.has(pose)) poses.set(pose, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(portrait(pose)));
    return poses.get(pose);
  }
  let atlas;
  function princeParts() {
    if (!atlas) {
      const slots = {};
      const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(portrait('talk',slots));
      atlas = {src, slots};
    }
    return atlas;
  }
  window.SpiritArt = { prince, princeParts };
})();
