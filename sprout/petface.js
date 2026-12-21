// 灵宠乐园和关卡共用的表情。原画坐标系内分开处理上颚、舌、牙齿与眼睑。
// 传入图像需为原始站姿，调用方负责镜像和屏幕位置。
(() => {
  'use strict';
  const clamp = x => Math.min(1, Math.max(0, x || 0));
  const tau = 2 * Math.PI;
  const ink = '#571d2c';
  function paint(c, shape, color, edge, width) {
    if (color) {
      c.fillStyle = color;
      c.fill(shape);
    }
    if (edge) {
      c.lineWidth = width;
      c.strokeStyle = edge;
      c.stroke(shape);
    }
  }
  function gradient(c, y, end, a, b) {
    const g = c.createLinearGradient(0, y, 0, end);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  }
  function tongue(c, jaw, x, y, r, edge) {
    paint(c, jaw, gradient(c, y - r, y, '#421024', '#a42b46'), edge, 2.7);
    c.save();
    c.clip(jaw);
    c.beginPath();
    c.ellipse(x, y + 2, r, .46 * r, 0, 0, tau);
    c.fillStyle = gradient(c, y - .46 * r, y, '#ffac8d', '#f04560');
    c.fill();
    c.restore();
  }
  function blush(c, x, y, radius) {
    const g = c.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, '#ff6e77e0');
    g.addColorStop(1, '#ff6e7700');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(x, y, radius, radius * .78, -.12, 0, tau);
    c.fill();
    c.strokeStyle = '#fff5ce';
    c.lineWidth = 2;
    c.beginPath();
    for (let i = -1; i <= 1; i++) {
      c.moveTo(x + 6 * i + 1, y - 2);
      c.lineTo(x + 6 * i - 1, y + 2);
    }
    c.stroke();
  }

  // 小龙王子有独立的抬爪和眼睑层，第一次画到时各解码一次。
  const layers = new Map();
  function layer(key, pet = 'prince') {
    const id = pet + ':' + key;
    if (!layers.has(id)) {
      const image = new Image();
      image.src = window.SpiritArt[pet](key);
      layers.set(id, image);
    }
    const image = layers.get(id);
    return image.complete && image.naturalWidth ? image : null;
  }
  function closeEye(c, lids, x, y, r, h, blink) {
    // 从上下两侧同时合拢。以原画无眼睛的图层作为眼皮，鼻尖和腮红不被涂掉。
    const gap = (1 - blink) * h;
    const top = y - gap, bottom = y + gap;
    const mask = new Path2D();
    mask.rect(x - r, y - h, 2 * r, 2 * h);
    mask.moveTo(x - r, top);
    mask.quadraticCurveTo(x, top - 20 * blink, x + r, top);
    mask.lineTo(x + r, bottom);
    mask.quadraticCurveTo(x, bottom - 20 * blink, x - r, bottom);
    mask.closePath();
    c.save();
    c.clip(mask, 'evenodd');
    c.drawImage(lids, 0, 0, 320, 320);
    c.restore();
    const w = r * .65;
    c.save();
    c.globalAlpha *= clamp(blink * 2);
    c.beginPath();
    c.moveTo(x - w, top - 6 * blink);
    c.quadraticCurveTo(x, top - 16 * blink, x + w, top - 6 * blink);
    c.lineWidth = 4 + 2 * blink;
    c.strokeStyle = ink;
    c.stroke();
    c.restore();
  }
  function princeFace(c, open, blink) {
    const lids = layer('lids');
    if (blink && lids) {
      closeEye(c, lids, 150, 128, 36, 48, blink);
      closeEye(c, lids, 247, 118, 28, 42, blink);
    }
    const y = 160 + 22 * open;
    if (open > .04) {
      const jaw = new Path2D(`M175 157 Q208 166 260 150 Q239 ${y} 213 ${y} Q187 ${y} 175 157Z`);
      tongue(c, jaw, 215, y, 24, ink);
      c.save();
      c.clip(jaw);
      paint(c, new Path2D('M183 159L191 170Q195 171 197 161ZM236 157L244 165 250 154Z'), '#ffefc8', ink, 2.2);
      c.restore();
    }
    paint(c, new Path2D('M170 156Q204 169 264 149'), null, ink, 3.7);
  }
  function starGlint(c, x, y, r, color) {
    c.save();
    c.translate(x, y);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, -r);
    c.quadraticCurveTo(r * .18, -r * .18, r, 0);
    c.quadraticCurveTo(r * .18, r * .18, 0, r);
    c.quadraticCurveTo(-r * .18, r * .18, -r, 0);
    c.quadraticCurveTo(-r * .18, -r * .18, 0, -r);
    c.fill();
    c.restore();
  }
  // 酷霸之子。沿原画轮廓取景，关节下方补上被挡住的部分。只在首次绘制时分层。
  let jrLayers;
  function jrRig(image) {
    if (jrLayers) return jrLayers;
    function part(x, y, w, h, mask, under) {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const c = canvas.getContext('2d');
      c.translate(-x, -y);
      const shade = (path, top, bottom, a, b) =>
        paint(c, new Path2D(path), gradient(c, top, bottom, a, b));
      under?.(shade,c);
      if (mask) {
        c.clip(new Path2D(mask));
        c.drawImage(image, 0, 0, 420, 420);
      }
      return {canvas,x,y};
    }

    const cuff = 'M210 159Q214 156 221 158Q221 153 227 151L230 145Q217 150 221 138Q227 126 236 130Q245 131 252 139Q267 134 280 141Q302 144 315 155Q336 166 334 192Q334 203 320 210C306 225 275 237 252 219Q232 199 220 188Q207 180 210 159Z';
    // 原画下巴和围巾的交界。从分界线下取一小段布纹，补到脖子后方。
    const seam = x => Math.round(265 - (x-110)*(.114+.00417*(x-110)));
    const lip = 'M69 193C92 203 133 198 166 180';
    jrLayers = {
      foot: part(115, 327, 130, 82, 'M112 363L151 359Q177 370 199 371L213 346L221 342L248 364V410H112Z',
        shade => shade('M134 367C156 341 200 319 222 345L235 367Q190 387 134 367',338,377,'#854307','#d2890a')),
      thigh: part(130, 284, 105, 90, 'M134 317L144 309L181 345Q200 353 220 342L226 352L203 372Q170 372 148 359L130 345Z',
        shade => shade('M138 326C148 289 220 292 224 324Q239 378 183 370Q131 365 138 326',298,371,'#834004','#d18b0b')),
      tail: part(221, 290, 105, 68, 'M241 338Q286 332 301 315L325 338V358H242Z',
        shade => shade('M229 319Q272 279 302 318L316 341L250 340Z',308,346,'#995211','#d38c18')),
      farArm: part(0, 184, 160, 127, 'M0 187L51 189Q74 197 83 224L92 232Q98 255 111 261L132 293L121 309H0Z',
        shade => shade('M72 238Q150 208 150 271Q142 304 103 304L71 282Z',235,301,'#77400e','#f5b42b')),
      torso: part(90, 79, 270, 277,
        'M110 265Q161 262 226 196Q243 212 252 219Q277 238 319 211L334 193L312 157L276 141L254 139Q231 118 216 145L216 117L226 80H355V211L343 224L321 220Q287 221 278 270Q280 301 306 310L302 316Q271 340 221 341L189 352L166 345L158 317Q130 297 110 261Z',
        (shade,c) => {
          shade('M188 126Q286 98 326 165Q354 219 300 260L190 212Z',125,224,'#69a739','#1f501b');
          shade('M186 149Q263 126 298 177Q314 208 285 256L193 212Z',140,222,'#f4eddf','#725043');
          shade('M195 170Q257 136 283 177L290 261L183 247Z',164,221,'#bd7124','#994c0e');
          shade('M120 222Q272 130 312 197Q341 223 306 281L307 306Q279 338 209 341L152 307Z',189,327,'#95500c','#e79d27');
          shade('M260 203C313 164 346 204 303 250L269 255Z',197,252,'#9d570b','#e69b16');
          // 围巾上沿藏在下巴后。低头时压住围巾，抬头时露出弧形的布边和图案。
          shade('M110 262C81 199 215 146 246 179Q277 211 258 252L149 290Z',193,263,'#66352d','#ad7554');
          c.save();
          c.clip(new Path2D('M110 262Q113 220 221 168L229 213Q199 276 127 286Z'));
          for (let x=110;x<226;x++) {
            const y = seam(x);
            c.drawImage(image,x,y,1,16,x,y-50,1,54);
          }
          c.restore();
          shade('M108 261Q99 211 231 164L249 214Q169 266 127 286Z',202,270,'#361910e8','#2e0f1d00');
        }),
      kick: part(268, 214, 152, 125, 'M282 254Q307 213 339 223L371 233H420V338H325Q295 313 290 285Z',
        shade => shade('M275 253C285 219 326 218 347 254L328 313Q268 321 275 253',228,311,'#f5b527','#c0720b')),
      hair: part(151, 8, 111, 86, 'M151 0H261V75L217 86L188 94Q172 86 161 85Z'),
      // 乳牙固定在上颚，下颚带着原画的舌头从嘴唇后面收起。
      cheek: part(69, 129, 170, 104, null, shade => {
        shade('M72 186Q78 229 120 228C164 226 210 215 228 188Q241 146 200 143L131 157Z',171,228,'#75330b','#f1ba6f');
        shade('M73 188Q88 231 123 226Q182 222 213 198L190 163Z',191,230,'#441700aa','#fede9144');
      }),
      jaw: part(64, 170, 162, 98, lip+'L203 175L221 198C204 217 184 225 161 245Q131 270 106 259Q95 255 91 242Q81 207 69 193Z'),
      head: part(25, 68, 212, 151, lip+'Q168 190 170 200Q207 219 226 192Q213 188 208 174L208 155L226 157L219 142L210 119L217 104L187 93Q165 82 157 85L151 70H24V172Z',
        shade => shade('M163 175Q202 114 232 165Q239 195 198 211L180 198Z',147,208,'#ffe9a0','#ac550e')),
      tooth: part(129, 184, 18, 20, 'M131 193L146 188Q141 212 131 193Z'),
      arm: part(204, 120, 144, 116, cuff,
        shade => shade('M257 169Q301 130 331 164Q352 198 314 217L282 217Z',154,222,'#ffdb56','#b6650a')),
    };
    return jrLayers;
  }
  function jr(c, image, open, blink, time, options) {
    const {mood, reduced, action, running} = options;
    const age = reduced ? .4 : options.age ?? .4;
    const accent = reduced ? 0 : clamp(options.accent);
    const rig = jrRig(image);
    const {sin, cos, PI} = Math;
    // 动作从按下那一刻起算。呼吸和摆尾连续，不随换句或语音停顿重新起拍。
    const ease = x => (1 - cos(PI * clamp(x))) / 2;
    const pulse = (start, peak, end) => ease((age-start)/(peak-start)) * ease((end-age)/(end-peak));
    const pat = mood === 'pat', high = mood === 'high', cheer = mood === 'cheer';
    const pose = reduced ? 1 : ease(age/.18) * (high ? 1 : ease((1.28-age)/.42));
    const proud = pat && action === 'pat2' ? pose : 0;
    const rub = pat ? pose - proud : 0;
    const clap = cheer && action === 'high' && !reduced ? 1-ease(age/.24) : 0;
    const reach = high ? pose : clap;
    const wave = mood === 'greet' ? pose : 0;
    const ask = mood === 'talk' ? pose : 0;
    const yay = cheer ? pose : 0;
    const beat = time * (running ? 8.2 : 4.45);
    const step = sin(beat), sway = sin(beat*.5);
    const swing = sin(beat - .65);
    const kick = Math.max(0, sin(time * 1.62)) ** 6;
    const nod = rub * sin(age * 10);
    const happy = rub + proud + yay;
    const spring = reduced ? 0 : cheer ? 1 : mood === 'greet' ? .58 : 0;
    const bend = spring * (pulse(0,.11,.23) + .78*pulse(.55,.68,.91));
    const air = clamp((age-.14)/.48);
    const hop = spring * 4 * air * (1-air);
    const shift = 8*sway + 5*step - 8*rub + 6*reach + 12*proud;
    const squat = 7*step + 4*sway + 14*rub + 5*nod + 15*bend - 6*hop - 6*proud - 5*accent;
    const tilt = .075*sway + .028*step - .095*rub + .092*proud + .08*reach + .04*ask;
    const turn = .033*swing + .038*proud - .058*rub + .036*accent;
    const hand = -.11 + .21*sin(beat-.28) + .18*accent + .55*reach + .35*yay +
      wave*(.27 + .22*sin(age*14)) - .28*proud - .16*rub;
    const far = .22*sin(beat-1.1) + .08*wave - .26*ask + .06*yay - .26*rub;
    const neck = .098*sin(beat-.7) - .16*rub + .115*nod + .13*proud + .095*accent -
      .11*ask + .06*wave + .12*hop;
    const leg = .17 + .33*cos(beat-.5) - .39*kick - .29*hop + .16*rub - .17*proud;
    function joint(x,y,angle,dx=0,dy=0,sx=1,sy=1) {
      c.save();
      c.translate(x+dx,y+dy);
      c.rotate(angle);
      c.scale(sx,sy);
      c.translate(-x,-y);
    }
    function show({canvas,x,y}) {
      c.drawImage(canvas,x,y);
    }

    // 脚掌踩稳云朵，膝盖吸收重心变化，起跳时脚才跟着离地。
    c.save();
    c.translate(0,-40*hop);
    show(rig.foot);
    joint(188,364,shift/74,0,0,1+squat*.004,1-squat/63);
    show(rig.thigh);
    c.restore();

    joint(194,316,tilt,shift,squat,1-turn*.7,1+turn);
    joint(255,326,.24*sin(beat*1.57)+.14*nod);
    show(rig.tail);
    c.restore();
    joint(121,260,far,-12*ask-16*wave,-9*wave);
    show(rig.farArm);
    c.restore();
    show(rig.torso);
    joint(292,267,leg,5*kick,-4*hop);
    show(rig.kick);
    c.restore();

    joint(182,188,neck,4*swing-4*ask,-5*swing-4*accent+5*rub);
    joint(173,84,-.26*sin(beat-1.6)-.72*neck+.20*nod);
    show(rig.hair);
    c.restore();
    // 说话时，整片下颚绕嘴角开合。停顿时只留一条笑缝。
    show(rig.cheek);
    // 把轻声和重读的差别放大。停顿时连笑脸也会合嘴。
    const aperture = clamp(1.22*open*open);
    const close = 1-aperture;
    joint(209,190,.29*close,0,-2*close,1,1-.54*close);
    c.globalAlpha *= 1 - ease((close-.82)/.18);
    show(rig.jaw);
    c.restore();
    show(rig.head);
    if (close > .64) {
      c.save();
      c.globalAlpha *= ease((close-.64)/.36);
      paint(c, new Path2D('M78 196Q119 205 166 181'),null,'#692909',2.6);
      c.restore();
    }
    show(rig.tooth);
    blink = Math.max(blink, happy);
    if (blink > .02) {
      c.save();
      c.beginPath();
      c.rect(134,111,22,19*blink);
      c.clip();
      paint(c,new Path2D('M136 120Q145 114 151 111Q158 131 138 130Z'),gradient(c,112,131,'#66cb28','#77bb1b'));
      c.restore();
      c.save();
      c.globalAlpha *= clamp((blink-.5)*2);
      paint(c,new Path2D('M137 124Q145 116 152 122'),null,'#213508',3);
      c.restore();
    }
    if (happy) {
      c.save();
      c.globalAlpha *= happy*.78;
      blush(c,184,158,16);
      blush(c,74,149,11);
      c.restore();
    }
    c.restore();

    joint(310,187,hand,6*reach,-9*reach,1+.09*reach,1+.09*reach);
    show(rig.arm);
    if (reach || yay) {
      c.globalAlpha *= Math.max(reach,yay);
      for (let i=0;i<3;i++) {
        const a = i*tau/3 + time*3.6;
        starGlint(c,235+cos(a)*39,157+sin(a)*34,8+sin(2*a)*2,i ? '#fff89e' : '#ffb339');
      }
    }
    c.restore();
    c.restore();
    c.restore();
  }

  // 龙王与狮鹫只有侧脸。每张图的眼窝和眼尾角度各不相同，裁剪范围不能碰到眉骨。
  const eyes = {
    rex: {
      width: 413, rim: 'M98 102Q119 96 146 86C154 118 117 141 98 102Z',
      lash: 'M103 112Q121 94 141 107', ink: '#441322', colors:['#fb7444','#b41d20'],
      top: 86, cheek: [149,126,18],
    },
    griffin: {
      width: 420, rim: 'M75 137Q94 130 117 124C117 149 86 165 75 137Z',
      lash: 'M79 143Q93 129 111 137', ink: '#4e1722', colors:['#fff9d5','#eba56b'],
      top: 123, cheek: [122,153,16],
    },
  };
  function eyelid(c, spec, blink) {
    if (!blink) return;
    const bottom = spec.top + 40;
    c.save();
    c.beginPath();
    c.rect(60, spec.top - 4, 104, 4 + 42 * blink);
    c.clip();
    paint(c, new Path2D(spec.rim), gradient(c, spec.top, bottom, ...spec.colors), null);
    c.restore();
    if (blink > .55) {
      c.save();
      c.globalAlpha *= clamp((blink - .55) / .37);
      paint(c, new Path2D(spec.lash), null, spec.ink, 4);
      c.restore();
    }
  }
  // 击掌前，在它伸出的爪子或翅尖上唤起对应的元素光。
  function element(c, id, time) {
    const ice = id === 'drake', fire = id === 'rex';
    c.save();
    if (fire) c.translate(147, 241);
    else if (ice) c.translate(57, 147 + 3 * Math.sin(4 * time));
    else c.translate(306, 112);
    const s = 1 + .09 * Math.sin(8 * time);
    c.scale(s, s);
    const g = c.createRadialGradient(0, 0, 5, 0, 0, 66);
    g.addColorStop(0, '#ffffec');
    g.addColorStop(1, ice ? '#09cdff00' : '#ff952300');
    c.fillStyle = g;
    c.fillRect(-66, -66, 132, 132);
    if (ice) {
      c.rotate(.2 * time);
      const flake = new Path2D('M0 0V30 M-9 17 L0 24 L9 17');
      for (let i = 0; i < 6; i++) {
        paint(c, flake, null, '#1876c9', 7);
        paint(c, flake, null, '#e7ffff', 4);
        c.rotate(tau / 6);
      }
    } else if (fire) {
      paint(c, new Path2D('M0 25 Q-31 20 -17 -9 L-11 2 Q0 -16 -4 -31 Q9 -26 11 -6 L17 -14 Q32 14 0 25'),
        gradient(c, -23, 18, '#ff6145', '#ffcb26'), '#ffed93', 2.5);
      paint(c, new Path2D('M0 24 Q-17 19 1 -8 Q17 18 0 24'), '#fff9b5');
    } else {
      c.rotate(.22 * time);
      paint(c, new Path2D('M0 -42 Q6 -5 29 0 Q6 5 0 42 Q-6 5 -29 0 Q-6 -5 0 -42Z'),
        '#ffffec', '#ffd459', 3);
    }
    c.restore();
  }
  // 天凤的脸呈四分之三侧面。两只眼睛分别沿发际和脸颊合拢，保留眉毛与耳坠。
  const phoenixEyes = [
    ['M119 121L123 122L122 117L125 119L126 115Q142 116 142 132Q142 145 128 142Q124 140 124 131Z',
      'M123 130Q131 121 140 131M125 128L122 126', 131, 115, 142],
    ['M159 141Q158 123 169 123Q177 122 182 125L187 124L185 128L190 128L188 132L192 132L190 136L192 140L187 142Q177 154 161 148Z',
      'M161 138Q171 126 185 137L189 135M183 135L187 132', 175, 122, 150],
  ];
  function phoenixFace(c, open, blink, mood) {
    if (blink > 0) {
      for (const [rim, lash, x, top, bottom] of phoenixEyes) {
        c.save();
        c.beginPath();
        const lid = top + (bottom - top + 1) * blink;
        c.moveTo(x - 20, top - 2);
        c.lineTo(x - 20, lid + 3);
        c.quadraticCurveTo(x, lid - 7 * (1 - blink), x + 20, lid + 3);
        c.lineTo(x + 20, top - 2);
        c.closePath();
        c.clip();
        paint(c, new Path2D(rim), gradient(c, top, bottom, '#ffcebd', '#ffe1cb'));
        c.restore();
        if (blink > .5) {
          c.save();
          c.globalAlpha *= clamp((blink - .5) * 2);
          paint(c, new Path2D(lash), null, '#542334', 2.1);
          c.restore();
        }
      }
    }
    if (mood === 'pat' || mood === 'cheer') {
      blush(c, 131, 144, 7);
      blush(c, 171, 152, 10);
    }
    if (open <= .04) return;
    // 上唇沿原画的微笑弧线，张口幅度限制在下巴以内。
    const y = 154 + 8 * open;
    const jaw = new Path2D(`M142 150.5Q147 154.6 154 152Q152 ${y} 147 ${y - .8}Q144 ${y - 1} 142 150.5Z`);
    paint(c, jaw, gradient(c, 151, y, '#701936', '#ba3452'), '#92263a', 1.15);
    c.save();
    c.clip(jaw);
    c.beginPath();
    c.ellipse(148, y + .4, 5.1, 4.2 * open, 0, 0, tau);
    c.fillStyle = '#ff8c91';
    c.fill();
    c.restore();
  }
  function guardianFace(c, image, id, open, blink, mood) {
    const spec = eyes[id];
    eyelid(c, spec, blink);
    if (mood === 'pat' || mood === 'cheer') blush(c, ...spec.cheek);
    if (open <= .04) return;
    if (id === 'rex') {
      const y = 164 + 34 * open;
      const jaw = new Path2D(`M40 152 Q60 160 69 164 L80 159 L104 158 Q115 146 126 150 L139 151 L150 141
        Q125 ${y - 4} 84 ${y} Q54 ${y + 1} 40 152Z`);
      tongue(c, jaw, 76, y, 30, spec.ink);
      // 两颗牙始终挂在上颚，用原画对应的区域压住口腔。
      c.save();
      c.clip(new Path2D('M77 158Q83 145 90 141Q101 143 108 157L99 187Q94 191 83 175ZM110 155Q116 146 128 148L122 164Q117 168 110 155Z'));
      c.drawImage(image, 0, 0);
      c.restore();
    } else {
      const y = 175 + 18 * open;
      // 狮鹫的上喙不动，下喙绕着嘴角张开。
      const jaw = new Path2D(`M41 169Q55 154 96 166 Q66 ${y} 52 ${y - 4}Z`);
      tongue(c, jaw, 56, y - 4, 16, spec.ink);
      paint(c, new Path2D(`M41 169 Q58 ${y + 3} 96 166 Q74 ${y + 12} 53 ${y} L41 169Z`),
        gradient(c, 166, y, '#ffd230', '#c95710'), '#7f320b', 2.4);
    }
  }
  function draw(c, image, id, size, options = {}) {
    if (!image?.width || !image.height || !(size > 0)) return;
    const {mouth = 0, blink, mood = 'idle', time = 0, reduced = false} = options;
    const t = reduced ? 0 : time;
    const closed = reduced ? 0 : clamp(blink ?? (1 - Math.abs(t % 3.74 - 3.3) * 10));
    const open = reduced ? 0 : clamp(mouth);
    const p = {
      time:t, age:reduced ? .55 : options.age ?? .4, mood, action:options.action,
      mouth:open, blink:closed, accent:reduced ? 0 : clamp(options.accent),
      running:!reduced && !!options.running, reduced,
    };
    const height = size * image.height / image.width;
    c.save();
    c.lineCap = c.lineJoin = 'round';
    if (id === 'king' || id === 'cub') {
      const k = 2.47 * size / 525;
      c.scale(k, k);
      c.imageSmoothingQuality = 'high';
      window.SproutRoyals.draw(c, id, t, 'friend', 0, {
        wind:0, hit:0, mouth:open, blink:closed,
        wave:mood === 'high', pet:p,
      });
    } else {
      c.translate(-size / 2, -height / 2);
      if (id === 'jr') {
        c.imageSmoothingQuality = 'high';
        c.scale(size / 420, size / 420);
        jr(c, image, open, closed, t, p);
      } else if (id === 'prince' || id === 'drake' || Object.prototype.hasOwnProperty.call(eyes,id)) {
        c.imageSmoothingQuality = 'high';
        const width = id === 'prince' ? 320 : id === 'drake' ? 420 : eyes[id].width;
        const k = size / width;
        c.scale(k, k);
        // 眼、嘴和掌心特效随各自的关节变换，不在舞台上固定坐标绘制。
        const art = id === 'prince' ? layer('talk') : image;
        if (art) {
          const body = id === 'prince' || id === 'rex' ? window.SproutPetDragons : window.SproutPetWings;
          const smile = mood === 'pat' || mood === 'cheer';
          if (smile) p.blink = reduced ? 1 : Math.max(closed,clamp(p.age*9)*clamp((1.25-p.age)*4));
          const face = () => {
            if (id === 'prince') princeFace(c,open,p.blink);
            else if (id === 'drake') phoenixFace(c,open,p.blink,mood);
            else guardianFace(c,art,id,open,p.blink,mood);
          };
          body.draw(c,art,id,p,face,()=>element(c,id,t));
        } else c.drawImage(image,0,0,width,width);
      } else c.drawImage(image, 0, 0, size, height);
    }
    c.restore();
  }
  window.SproutPetFace = { draw };
})();
