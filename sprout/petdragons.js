// 两只龙共用关节坐标变换。小龙用原生矢量图层，龙王按原画的关节勾出轮廓。
(() => {
  'use strict';
  const {sin, cos, PI, max, min} = Math;
  const ease = x => .5 - .5*cos(PI * min(1,max(0,x)));
  const pulse = (age, start, peak, end) => ease((age-start)/(peak-start)) * ease((end-age)/(end-peak));
  function joint(c, x, y, angle, dx = 0, dy = 0, sx = 1, sy = 1) {
    c.save();
    c.translate(x+dx,y+dy);
    c.rotate(angle);
    c.scale(sx,sy);
    c.translate(-x,-y);
  }

  let atlas, texture;
  function prince(c, image, p, face) {
    const {src,slots} = window.SpiritArt.princeParts();
    if (!atlas) {
      atlas = new Image();
      atlas.src = src;
    }
    if (!atlas.complete || !atlas.naturalWidth) {
      c.drawImage(image,0,0,320,320);
      face();
      return;
    }
    // SVG 首次解码后只光栅化一次，后续只取每个部件所在的小块。
    if (!texture) {
      texture = document.createElement('canvas');
      texture.width = atlas.naturalWidth;
      texture.height = atlas.naturalHeight;
      texture.getContext('2d').drawImage(atlas,0,0);
    }
    function show(name) {
      const [x,y,left,top,w,h] = slots[name];
      c.drawImage(texture,1.5*x,1.5*y,1.5*w,1.5*h,left,top,w,h);
    }

    const {time:t,age,mood,action,accent,reduced,running} = p;
    const active = ease(age/.16) * ease((1.5-age)/.4);
    const pat = mood==='pat' ? active : 0;
    const horn = action==='pat2' ? pat : 0;
    const greet = mood==='greet' ? active : 0;
    const cheer = mood==='cheer' ? active : 0;
    const high = mood==='high' ? ease(age/.18) : action==='high' ? 1-ease(age/.4) : 0;
    const curious = mood==='talk' ? active : 0;
    // 连跳两下。落地先收腿，皇冠稍晚跟上，小翅膀在起跳前就开始拍动。
    const spring = reduced ? 0 : mood==='cheer' ? 1 : mood==='greet' ? .76 : 0;
    const hop = spring * (pulse(age,.14,.34,.55) + .56*pulse(age,.61,.78,.96));
    const dip = spring * (pulse(age,0,.12,.2) + .81*pulse(age,.48,.58,.69) + .55*pulse(age,.9,1.01,1.17));
    const phase = t*(running ? 9.6 : 5.3);
    const sway = sin(phase*.5), beat = sin(phase);
    const kick = running ? sin(phase) : max(0,sin(t*1.85))**8;
    const bow = pat*(1-horn);
    const tilt = .058*sway - .052*curious + .06*horn;
    const squash = .024*beat + .065*dip + .034*bow - .029*accent;
    const flutter = .18*sin(phase-.75) + (.08+.18*greet+.22*cheer)*sin(2*phase);
    c.save();
    c.translate(0,-22*hop);
    joint(c,168,276,tilt,4*beat,-3*accent,1+squash*.5,1-squash);

    joint(c,119,252,.25*sin(phase-.85)+.09*beat+.16*hop);
    show('tail');
    c.restore();
    joint(c,240,203,-flutter-.14*high);
    show('farWing');
    c.restore();
    joint(c,114,181,flutter+.16*high);
    show('nearWing');
    c.restore();
    joint(c,133,190,.22*sin(phase-1.6)+.3*hop+.18*accent);
    show('ends');
    c.restore();

    // 「两只爪子都给你」时同时翻开掌心。说话时用另一侧的爪子比划。
    joint(c,235,229,-.15+.22*sin(phase-.38)-.37*high-.35*greet-.28*accent-.26*curious,
      13*high,-2*high);
    show('farPaw');
    c.restore();
    show('body');
    show('scarf');
    joint(c,177,177,.076*sin(phase-.4)+.15*bow-.17*horn-.10*curious-.062*accent,
      3*sway,7*bow-3*horn+3*sin(phase-.4)-2*accent);
    show('head');
    face();
    joint(c,192,56,.048*sin(phase-1.7)+bow*(.24+.13*sin(age*13))-.16*horn+.11*dip,
      -5*bow,-4*hop-2*accent);
    show('crown');
    c.restore();
    c.restore();

    // 手腕翻面前先收肘。两种手型在竖起的中间姿势交接。
    const raise = max(high,greet,action==='high' ? cheer : 0);
    const fold = 1-Math.abs(2*raise-1);
    if (raise>.5) {
      joint(c,138,224,.12*sin(phase)+.28*greet*sin(age*15)+.31*high+.17*cheer+.85*fold,
        -5*high,-9*high-4*greet,1-.25*fold,1-.16*fold);
      show('wave');
    } else {
      joint(c,135,216,.19*sin(phase-.7)-.33*pat-.44*accent-.22*curious-1.55*fold,
        0,0,1-.25*fold,1-.16*fold);
      show('paw');
    }
    c.restore();
    c.restore();

    const right = max(0,kick)+.75*hop;
    const left = max(0,-kick)+.4*hop;
    joint(c,128,282,.18*left,0,-11*left);
    show('left');
    c.restore();
    joint(c,212,278,-.24*right,0,-12*right);
    show('right');
    c.restore();
    c.restore();
  }

  let rexParts;
  function rexRig(image) {
    if (rexParts) return rexParts;
    function part(x,y,w,h,mask,back) {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const b = canvas.getContext('2d');
      b.translate(-x,-y);
      const shade = (path,top,bottom,light,dark) => {
        const g = b.createLinearGradient(0,top,0,bottom);
        g.addColorStop(0,light);
        g.addColorStop(1,dark);
        b.fillStyle = g;
        b.fill(new Path2D(path));
      };
      back?.(shade,b);
      b.clip(new Path2D(mask));
      b.drawImage(image,0,0);
      return {canvas,x,y};
    }
    const paw = 'M132 247Q126 221 152 214L170 215Q175 188 196 191C222 192 223 227 207 239Q199 253 179 250L169 254L159 265L148 252L141 261Z';
    rexParts = {
      tail:part(253,178,151,157,
        'M306 216L319 207L351 190H408V335L307 323L299 312Q325 271 306 216Z',
        (shade,b)=>{
          shade('M255 225Q297 194 317 220L344 246L311 312L265 299Z',204,296,'#b92e27','#821c2d');
          shade('M257 307Q300 301 321 286L310 321Q282 331 257 326Z',299,323,'#b9766a','#9a5852');
          b.lineWidth = 4;
          b.strokeStyle = '#420e18';
          b.stroke(new Path2D('M257 326Q285 330 311 321'));
        }),
      farLeg:part(21,236,126,144,
        'M56 253C51 301 92 323 140 341L131 376H20V283L54 252Z',
        shade=>shade('M48 270Q64 222 111 253L137 344L60 325Q29 297 48 270',259,336,'#c32a24','#74152b')),
      farPaw:part(15,185,85,80,'M15 201L55 205L70 207L60 240L52 250L42 246L41 265L15 258Z',
        shade=>shade('M48 211Q67 182 93 211L73 239L49 240Z',202,244,'#bd3526','#6b1423')),
      body:part(51,30,294,322,
        'M72 211Q134 212 155 193C203 171 193 148 221 113L177 77L210 30H345V195L319 203L308 213Q259 188 221 221C168 273 167 320 210 337C156 364 45 315 58 249Z',
        (shade,b)=>{
          shade('M77 205Q138 113 184 75C268 112 329 209 300 279Q283 326 208 339L94 288Z',123,277,'#af222b','#991e24');
          shade('M69 226Q81 161 145 176L165 244L179 270Q210 299 228 335L182 338L59 263Z',184,311,'#9e4e2e','#b77866');
          // 抬手时露出肚皮的浅色横纹，沿中线镜像补出被前爪遮住的部分。
          b.save();
          b.clip(new Path2D('M120 208Q147 185 155 199L163 223L166 248L172 264Q153 277 123 265Z'));
          b.transform(-1,.33,0,1,2*128,-.33*128);
          b.drawImage(image,82,211,47,74,82,211,47,74);
          b.restore();
          b.clip(new Path2D('M0 0H420V420H0Z M128 247Q123 208 167 213C181 171 219 187 220 211Q223 252 175 254C159 258 172 273 144 266Q130 264 128 247Z'),'evenodd');
        }),
      leg:part(176,194,145,196,
        'M222 222C255 192 293 211 306 251Q321 283 296 314L320 343L314 391H183L200 352L214 338Q152 308 222 222Z',
        shade=>shade('M210 226Q270 179 302 238Q321 281 295 316L217 339Q155 299 210 226Z',225,336,'#e54423','#811628')),
      head:part(0,0,246,213,
        'M0 0H199V46L180 59L174 77Q221 88 240 132Q216 158 194 170C167 184 114 225 50 202L31 195L0 193Z'),
      paw:part(124,186,102,85,paw),
    };
    return rexParts;
  }

  function rex(c,image,p,face,element) {
    const parts=rexRig(image);
    const show=({canvas,x,y})=>c.drawImage(canvas,x,y);
    const {time:t,age,mood,action,accent,reduced,running} = p;
    const active = ease(age/.22)*ease((1.5-age)/.5);
    const pat = mood==='pat' ? active : 0;
    const tickle = action==='pat2' ? pat*sin(age*14) : 0;
    const high = mood==='high' ? ease(age/.27) : action==='high' ? 1-ease(age/.26) : 0;
    const salute = mood==='greet' ? active : 0;
    const curious = mood==='talk' ? active : 0;
    const cheer = mood==='cheer' ? active : 0;
    const beat = t*(running ? 6.6 : 3.07);
    const breathe = sin(beat), sway=sin(beat*.51);
    // 大脚先蓄力再落地。重量传到胸口、头部和尾巴的时刻各不相同。
    const stomp = reduced ? 0 : mood==='cheer' ? 1 : mood==='greet' ? .75 : 0;
    const step = stomp * pulse(age,0,.23,.47);
    const land = stomp * pulse(age,.39,.53,.88);
    const kick = running ? sin(beat) : max(0,sin(t*1.48))**12;
    const shift = 5*sway - 7*step + 2*tickle;
    const squash = .026*breathe + .067*land + .028*pat - .023*accent;
    const tilt = .027*sway-.048*step+.032*high+.034*tickle;

    joint(c,94,348,.08*min(kick,0),0,9*min(0,kick));
    show(parts.farLeg);
    c.restore();

    joint(c,181,312,tilt,shift,2*breathe+6*land,1+.62*squash,1-squash);
    joint(c,298,257,.26*sin(beat-1.35)+.12*salute+.22*land-.18*step+.13*tickle);
    show(parts.tail);
    c.restore();
    joint(c,74,210,.18*sin(beat-.35)+.3*salute-.26*high-.34*step);
    show(parts.farPaw);
    c.restore();
    show(parts.body);

    joint(c,157,166,.059*sin(beat-.53)-.1*pat+.061*tickle+.076*high+.1*salute+.073*accent-.072*curious,
      -4*sway-4*curious,4*breathe+5*pat+6*land-4*accent);
    show(parts.head);
    face();
    c.restore();
    c.restore();

    joint(c,251,322,-.11*step-.08*max(0,kick),-2*step+shift*.4,-20*step-7*max(0,kick));
    show(parts.leg);
    c.restore();
    joint(c,181,312,tilt,shift,2*breathe+6*land,1+.62*squash,1-squash);
    joint(c,200,213,.17*cos(beat-.42)+.75*high+.25*salute+.21*accent+.19*curious+.28*cheer,
      -4*high,2*breathe+2*high,1+.08*high,1+.08*high);
    show(parts.paw);
    if (mood==='high') element();
    c.restore();
    c.restore();
  }

  function draw(c,image,id,p,face,element) {
    if (id==='prince') prince(c,image,p,face);
    else rex(c,image,p,face,element);
  }
  window.SproutPetDragons = { draw };
})();
