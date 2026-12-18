// 敌人骨架。关节用原画的像素坐标，锚在身体上，碰撞和提示始终取 battle 的原始位置。
(() => {
  'use strict';
  const { min, max, abs, PI, sin } = Math;
  const ease = x => {
    const u = min(1, max(0, x));
    return u * u * (3 - 2 * u);
  };
  // 每块由关节位置、轮廓和关节下被遮挡的颜色组成。背后的翅膀和尾巴先画。
  const bones = {
    rex: {
      tail: [
        311,
        259,
        'M304 216 Q355 242 358 205 L390 184 H415 V350 H328 L299 318 Q328 272 304 216Z',
        '#812024',
        'M298 208 Q348 275 288 316Z',
      ],
      hand: [
        198,
        211,
        'M141 261 C122 237 136 206 171 211 C179 186 209 183 217 205 Q225 245 190 252 L167 259 L159 268 L146 254 L142 261Z',
        '#f5b67a',
        'M128 224 Q153 210 195 183 L220 245 L166 268 L132 256Z',
      ],
      head: [
        171,
        145,
        'M0 0 H208 L194 50 L174 78 Q224 100 238 158 L172 190 Q90 226 0 195Z',
        '#c04126',
        'M57 200 Q85 149 177 65 Q256 119 235 191 L150 231 L72 232Z',
      ],
      jaw: [
        171,
        151,
        'M5 177 L33 195 Q37 154 45 152 L76 166 Q81 187 96 190 L104 153 L115 158 L119 153 L127 158 L133 149 L145 151 C166 130 180 125 191 141 C202 198 77 236 10 198Z',
        '#60212b',
        'M30 161 Q86 137 179 141 Q151 209 34 192Z',
      ],
    },
    // 寒冰天凤沿用原来的角色标识。两翼分别绕肩膀转动，左侧手掌和袖子始终在羽翼前方。
    drake: {
      farWing: [
        97,
        162,
        'M0 0H76L87 111L91 117L99 124Q98 124 101 132L104 138L100 148L108 168L82 175L78 178Q75 173 59 171L53 165Q48 165 52 175L40 178Q32 183 45 187Q55 195 68 191L58 207L47 214L32 212L0 227Z',
        null,
        'M81 114Q104 129 112 170L88 188L54 209L60 175L84 163Z',
      ],
      wing: [
        243,
        177,
        'M281 0H420V193H380L349 200L338 209L332 215L331 230L310 233L309 244L290 245L261 224Q246 214 238 194L224 173Q243 174 251 161L264 150L274 135Z',
        null,
        'M263 141L280 161L282 204L256 209L233 194L217 169Z',
      ],
      tail: [
        244,
        326,
        'M241 314Q279 321 306 298L303 242L311 232L331 229L342 205L357 199L420 195V394H307L276 377L247 345L246 336Z',
        null,
        'M234 316L271 322L276 350L243 339Z',
      ],
    },
    griffin: {
      wing: [
        211,
        186,
        'M187 120 L201 94 L217 0 H425 V195 L312 236 L301 224 L305 246 Q250 250 224 222 L179 195 Q225 180 185 118Z',
        '#3e235f',
        'M184 204 Q228 154 251 192 L303 245 Q259 244 184 204Z',
      ],
      tail: [
        386,
        294,
        'M313 257 L344 212 L369 204 L425 190 V310 L404 319 Q375 280 313 272Z',
        '#a04719',
        'M356 282 L394 296 L388 318Z',
      ],
      head: [
        142,
        154,
        'M0 0 H215 L182 118 L199 140 L205 165 L182 196 Q131 192 123 217 L83 248 L57 245 L0 209Z',
        '#b07343',
        'M58 217 Q63 136 167 154 L175 207 L68 257Z',
      ],
      jaw: [95, 165, 'M35 161 Q58 157 106 163 Q95 185 39 183Z', '#75251b', 'M40 162 L104 157 L89 175Z'],
    },
    bee: {
      wing: [
        162,
        147,
        'M124 100 L116 0 H317 V170 L260 182 L216 155 L154 155Z',
        '#673021',
        'M134 105 L206 143 L237 181 L152 164Z',
      ],
    },
    dragon: {
      wing: [
        166,
        148,
        'M149 156 Q190 119 185 60 L215 17 H312 V104 L211 159Z',
        '#952035',
        'M142 153 L178 129 L171 163Z',
      ],
    },
    owl: {
      wing: [174, 151, 'M158 150 Q182 124 217 76 L286 24 V208 L204 191Z', '#532862', 'M132 159 L201 115 L201 210Z'],
    },
    owl2: {
      wing: [
        151,
        190,
        'M128 176 L185 57 L224 0 H286 V171 L204 188 L164 210Z',
        '#422355',
        'M109 188 L181 113 L170 204Z',
      ],
    },
    squirrel: {
      tail: [
        176,
        211,
        'M137 64 L167 0 H292 V269 H159 Q181 216 151 181 L183 182 L176 155 L208 145 L158 136 L143 140Z',
        '#6c3121',
        'M127 94 Q206 133 159 234 L134 217Z',
      ],
    },
    crab: {
      hand: [
        71,
        128,
        'M0 0 H133 L128 73 L96 83 L87 104 L59 130 L66 144 L33 150 L0 146Z',
        '#aa3519',
        'M44 113 L58 106 L83 149 L71 159Z',
      ],
      claw: [
        262,
        128,
        'M171 0 H312 V132 L265 143 L239 122 L240 114 L205 97 L194 74Z',
        '#aa3519',
        'M231 148 L251 107 L288 116 L252 143Z',
      ],
    },
    mushroom: {
      sprout: [
        210,
        64,
        'M161 0 H299 V50 L218 65 L203 64 L203 48 L154 37Z',
        '#744319',
        'M202 52 L220 54 L219 69 L201 66Z',
      ],
    },
    snowman: {
      hand: [
        171,
        214,
        'M148 241 Q135 213 167 202 Q207 202 204 242 Q176 275 148 241Z',
        '#c0dcff',
        'M145 211 L186 194 L204 226 L203 255 L142 259Z',
      ],
    },
    robot: {
      hand: [232, 214, 'M213 237 Q215 186 264 191 L312 187 V296 L257 274Z', '#0b3676', 'M196 227 L239 185 L242 245Z'],
    },
    ghost: {
      hand: [
        139,
        225,
        'M92 238 Q94 205 133 217 Q163 241 130 264 Q92 264 92 238Z',
        '#eabfff',
        'M84 259 L88 200 L143 218 L153 274Z',
      ],
    },
  };
  const layers = new WeakMap();
  function separate(image, def) {
    if (layers.has(image)) return layers.get(image);
    const parts = {};
    function sameSize() {
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      return canvas.getContext('2d');
    }
    const body = sameSize();
    body.drawImage(image, 0, 0);
    for (const [name, [x, y, d, tint, patch]] of Object.entries(def)) {
      const source = name === 'jaw' ? parts.head.ctx : body;
      const ctx = sameSize(),
        path = new Path2D(d);
      ctx.clip(path);
      ctx.drawImage(source.canvas, 0, 0);
      parts[name] = { x, y, ctx };
      source.save();
      source.globalCompositeOperation = 'destination-out';
      source.fill(path);
      // 关节内侧的衬色只覆盖原有轮廓，张嘴、举爪、拍翅时不露底。
      source.restore();
      if (tint) {
        source.save();
        source.globalCompositeOperation = 'destination-over';
        source.fillStyle = tint;
        source.fill(new Path2D(patch));
        source.restore();
      } else {
        // 凤凰的羽根有多层渐变。只在所有关节背后垫上原画，拍翼时不盖住羽毛。
        const backing = parts.backing ||= sameSize();
        backing.save();
        backing.clip(new Path2D(patch));
        backing.drawImage(image, 0, 0);
        backing.restore();
      }
    }
    parts.body = body.canvas;
    layers.set(image, parts);
    return parts;
  }
  function pose(m, time) {
    const { phase, kind, move, progress: p = 0, duration, boss, id = 0 } = m;
    const attack = phase === 'attack',
      ready = phase === 'warn';
    const age = p * (duration || 1),
      dive = attack && !m.bolt && (boss ? move === 'dive' : m.flying && kind !== 'dragon');
    const throwShot = boss ? move === 'throw' : !!m.bolt;
    const charge = boss && move === 'charge';
    const quake = boss && move === 'quake';
    const leap = kind === 'frog' || kind === 'mushroom';
    const wind = ready ? ease(p) : attack ? 1 - ease(age / (throwShot ? 0.11 : quake ? 0.29 : 0.16)) : 0;
    const hit = attack ? ease(age / (throwShot ? 0.064 : 0.15)) * ease((1 - p) * 4) : 0;
    const slam = quake && attack ? ease((age - 0.15) / 0.15) * (1 - ease((age - 0.33) / 0.26)) : 0;
    const beat = attack && leap ? abs(sin(p * PI * (kind === 'frog' ? 2 : 1))) : 0;
    const idle = phase === 'patrol' ? sin(time * (kind === 'crab' ? 19 : 6) + id) : 0;
    const kneel = ready || attack ? 0 : phase === 'rest' ? sin(PI * min(1, age / 0.21)) : 0;
    const recoil = phase === 'recoil' ? 1 - ease(p) : 0;
    const hop = !boss && !m.flying ? abs(idle) * 4 : 0;
    const breath = sin(time * 3.5 + id);
    // 两次蛙跃、机器人的三步与各自真实落点同拍。俯冲在触底前收翅，回位时重新展开。
    const step = kind === 'robot' ? 0.14 * sin(6 * PI * p) : kind === 'frog' ? -0.17 * sin(4 * PI * p) : 0;
    const lean =
      (dive ? -0.38 * sin(2 * PI * p) : charge ? -0.16 * hit : (0.075 + step) * hit) +
      0.13 * wind * (throwShot ? 1 : 0.52) -
      0.12 * slam +
      0.16 * recoil +
      0.038 * idle;
    const crouch =
      wind * (leap ? 0.19 : throwShot ? 0.05 : 0.095) +
      0.085 * kneel +
      0.12 * slam -
      (leap ? 0.12 * beat : 0.017 * breath) -
      (charge ? 0.055 * hit : 0);
    return {
      wind,
      hit,
      slam,
      hop,
      lean,
      crouch,
      breath,
      jaw: throwShot ? min(1, 0.48 * wind + hit * (1 - ease((age - 0.1) / 0.22))) : 0,
      paw: quake ? wind - 0.32 * slam : 0.42 * wind - 0.52 * hit,
      wing:
        sin(time * (kind === 'bee' ? 28 : boss ? 6 : 11) + id) * (0.13 + 0.035 * wind) +
        (dive ? 0.19 * hit : 0) -
        0.11 * wind,
      tail: 0.09 * sin(time * 4.7 + id) + 0.07 * wind - 0.08 * hit,
    };
  }

  function draw(c, image, key, a, w, h) {
    const scale = min(w / image.width, h / image.height);
    c.translate((-image.width * scale) / 2, (-image.height * scale) / 2);
    c.scale(scale, scale);
    if (!bones[key] || typeof Path2D === 'undefined' || typeof document === 'undefined') {
      c.drawImage(image, 0, 0);
      return;
    }
    const rig = separate(image, bones[key]);
    function at(x, y, angle) {
      c.translate(x, y);
      c.rotate(angle);
      c.translate(-x, -y);
    }
    function part(bone, angle) {
      if (!bone) return;
      c.save();
      at(bone.x, bone.y, angle);
      c.drawImage(bone.ctx.canvas, 0, 0);
      c.restore();
    }
    if (rig.backing) c.drawImage(rig.backing.canvas, 0, 0);
    part(rig.tail, a.tail);
    if (rig.farWing) {
      part(rig.farWing, -0.61 * a.wing);
      part(rig.wing, 0.77 * a.wing);
    } else part(rig.wing, a.wing);
    c.drawImage(rig.body, 0, 0);
    part(rig.sprout, 0.18 * a.breath - 0.4 * a.wind);
    part(rig.hand, (key === 'rex' ? 0.38 : 0.3) * a.paw - 0.09 * a.breath);
    part(rig.claw, -0.53 * a.paw + 0.14 * a.breath);
    if (rig.head) {
      const { x, y } = rig.head;
      at(x, y, 0.055 * a.wind - 0.072 * a.slam + 0.094 * a.jaw + 0.017 * a.breath);
      c.drawImage(rig.head.ctx.canvas, 0, 0);
      part(rig.jaw, -0.18 * a.jaw);
    }
  }
  window.SproutActors = { pose, draw };
})();
