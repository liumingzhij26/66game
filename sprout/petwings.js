// 伙伴形态的寒冰天凤与金羽狮鹫。关节沿原画坐标取景，角色翻向及屏幕位置由场景决定。
(() => {
  'use strict';
  const {sin, cos, PI} = Math;
  const ease = x => (1 - cos(PI*Math.max(0,Math.min(1,x))))/2;
  const layers = new Map();

  // 只在第一次使用角色时取各部位的小图。为羽根、脖子和衣服补全被前景遮住的部分。
  function rig(image, id) {
    if (layers.has(id)) return layers.get(id);
    function cut(x, y, w, h, mask, under = []) {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const c = canvas.getContext('2d');
      c.translate(-x,-y);
      for (const [path,start,end,from,to,edge] of under) {
        const shape = new Path2D(path);
        const fill = c.createLinearGradient(0,start,0,end);
        fill.addColorStop(0,from);
        fill.addColorStop(1,to);
        c.fillStyle = fill;
        c.fill(shape);
        if (edge) {
          c.strokeStyle = edge;
          c.lineWidth = 2;
          c.stroke(shape);
        }
      }
      c.clip(new Path2D(mask));
      c.drawImage(image,0,0);
      return {canvas,x,y};
    }
    const parts = id === 'drake' ? phoenixLayers(cut) : griffinLayers(cut);
    layers.set(id,parts);
    return parts;
  }
  function phoenixLayers(cut) {
    return {
      left:cut(0,32,119,218,
        'M0 32H77L82 106Q96 116 99 139L103 155L112 168L99 184L81 175Q77 169 60 170L53 165Q48 166 52 175L39 179Q31 183 45 188Q53 194 64 192L54 209L40 215L32 223L25 227L0 224Z',[
          ['M43 165Q79 128 109 140L113 180Q82 202 48 206L58 188L42 189Z',147,201,'#73c4ff','#dcfbff'],
          ['M81 179Q51 182 28 226Q61 216 81 179Z',180,226,'#c1eaff','#4aa5fa','#133685'],
          ['M102 164Q80 161 50 184Q91 192 108 177Z',165,190,'#efffff','#94d3fa','#73a7df'],
          ['M111 178Q79 177 62 201Q93 201 116 181Z',176,201,'#f6ffff','#a7e0ff','#72a6e1'],
        ]),
      right:cut(216,28,194,224,
        'M283 28H410V191H376L341 206L330 216L331 230L309 233L308 243L284 245L261 222L240 196L227 174Q245 175 254 161L263 149L277 132Z',[
          ['M219 168Q251 122 269 151Q288 163 279 210L239 196Z',144,210,'#9ac3ff','#bfedff'],
        ]),
      plumes:cut(224,191,196,201,
        'M249 314Q279 321 302 297L303 252L316 237L333 232L343 209L358 205L420 195V394H302L280 355L251 331Z',[
          ['M227 309Q252 318 285 317L277 353L236 338Z',313,351,'#6fbdff','#1d47b8'],
        ]),
      dress:cut(0,102,301,318,
        'M41 225L52 217L60 208Q60 251 24 303L56 317L84 291L106 237L123 212Q136 211 137 195L123 184L106 180L116 163L108 151L119 145Q131 169 168 166L205 149L230 110L254 134Q269 160 243 179Q261 187 256 216L270 244L304 260L305 296L276 311L254 316L251 332L282 365V420H0V235Z',[
          ['M67 194Q111 115 174 125Q219 117 250 163L243 270L89 261Z',146,262,'#274fa2','#3d71cf'],
          ['M102 134Q82 161 67 192L95 215L119 172Z',140,201,'#f6ffff','#75bbed','#356baa'],
          ['M114 129Q98 154 112 163Q90 164 91 195Q101 183 113 181Q144 151 114 129Z',135,195,'#2568c1','#d8eeff','#14287c'],
          ['M118 188C55 188 27 239 33 299Q43 328 35 349Q67 318 82 306Q108 280 135 215Z',201,318,'#283f9a','#5eacf5','#11307b'],
          ['M78 196C66 258 36 244 43 307Q57 278 87 265Q116 240 132 210Z',192,304,'#416bbb','#c0f5ff','#14287c'],
          ['M102 220C86 267 53 280 55 318Q87 304 109 256Q91 271 81 274Z',219,311,'#0d3d99','#77e1ff','#112e8f'],
          ['M63 215Q73 247 49 262Q36 287 40 317Q50 302 53 287Q90 241 63 215Z',223,317,'#648dd7','#e4f5ff','#1b3981'],
          ['M97 252Q73 278 61 309Q91 291 97 252Z',253,309,'#689ae1','#ebf9ff'],
          ['M111 222Q100 254 76 275Q102 270 128 220Z',201,278,'#5885e4','#cdfaff'],
          ['M111 188Q127 164 151 173L156 192L124 210Z',172,209,'#edf5ff','#8daded'],
        ]),
      sleeve:cut(9,161,143,168,
        'M35 183L43 177L52 175Q47 168 53 165L70 171Q81 169 90 180Q117 178 133 192Q144 210 123 212L114 234Q106 257 95 277L83 288L81 285L68 311L65 298L46 323L49 299Q21 314 22 328L10 326L21 289L39 272Q35 243 51 226L58 215L64 192Q51 196 35 183Z'),
      head:cut(83,24,188,166,
        'M94 47L119 25L145 28L155 39L171 28L178 48L188 42L203 38L222 26H249V104L260 139L262 162Q240 139 234 145L241 158L222 156L233 166L212 161L204 156L202 184L192 181L186 164L174 163L151 167L132 161L129 174L122 176L118 162L108 167L101 154L105 139L99 140L97 135L107 122L98 122L85 110Z'),
      crest:cut(145,0,92,55,'M145 0H237V23L194 32L178 48L169 31L156 37L145 33Z'),
    };
  }
  function griffinLayers(cut) {
    return {
      wing:cut(171,35,249,219,
        'M190 121L209 69L223 35H420V200L334 213L326 233L305 228L303 244L242 241L223 224L204 209L183 200Q203 182 205 156Q200 138 190 142Z',[
          ['M184 197Q218 153 268 211L281 235Q242 232 199 212Z',169,235,'#1e1147','#452878'],
        ]),
      tail:cut(317,206,103,121,
        'M321 243L333 216L349 206H420V307L392 321Q371 299 344 281Z',[
          ['M373 303L385 288L399 309L381 326Z',301,317,'#b95214','#672310'],
        ]),
      body:cut(14,150,309,250,
        'M28 192L79 171Q104 185 140 173L162 183L179 200L160 228Q200 250 210 300L247 342L286 344L300 368L301 396H14Z',[
          ['M45 213Q75 152 164 157L181 215L149 260L49 247Z',168,240,'#9f512e','#ffe4b5'],
          ['M118 204Q224 165 311 283Q307 336 282 348Q237 356 199 318L129 297Z',233,349,'#381337','#752e10','#391011'],
          ['M220 286Q292 277 287 347Q251 346 220 286Z',291,349,'#57200c','#c87523'],
          ['M169 203Q227 179 289 256Q219 232 169 203Z',199,241,'#301052','#473494','#221039'],
          ['M179 202Q225 194 255 239Q224 226 179 202Z',205,238,'#211138','#422875','#211133'],
          ['M236 348Q245 286 270 299L286 350Z',299,348,'#733219','#b8581c'],
        ]),
      cape:cut(121,188,291,197,
        'M126 229Q126 215 136 210Q168 184 211 211L242 238Q279 246 305 243L332 275Q381 298 394 324L409 371L316 381L302 365L286 345Q238 352 221 332Q213 299 199 277Q183 267 171 288Q154 270 155 249Q126 257 126 229Z',[
          ['M187 218Q269 194 326 280L230 268Z',211,260,'#3c0c1e','#a80d1e','#310e19'],
        ]),
      head:cut(13,11,195,239,
        'M13 11H202L195 97L182 113L186 130L195 145L202 172L192 176L199 187L181 191L168 195L148 201L128 213L111 231L99 226L75 250L58 239L55 222L36 228L48 208L38 207L59 185L37 191L13 181Z'),
    };
  }
  function pivot(c,x,y,angle,dx=0,dy=0,sx=1,sy=1) {
    c.save();
    c.translate(x+dx,y+dy);
    c.rotate(angle);
    c.scale(sx,sy);
    c.translate(-x,-y);
  }
  function show(c,part) {
    c.drawImage(part.canvas,part.x,part.y);
  }
  function move(c,part,...joint) {
    pivot(c,...joint);
    show(c,part);
    c.restore();
  }
  function draw(c,image,id,p,face,element) {
    const parts = rig(image,id);
    const {mood,action,reduced} = p;
    const t = reduced ? 0 : p.time ?? 0;
    const age = reduced ? .42 : p.age ?? .42;
    const accent = reduced ? 0 : p.accent ?? 0;
    const pose = ease(age/.26)*ease((1.5-age)/.53);
    const pat = mood==='pat' ? pose : 0;
    const again = action==='pat2';
    const greet = mood==='greet' ? pose : 0;
    const cheer = mood==='cheer' ? pose : 0;
    const ask = mood==='talk' ? pose : 0;
    const clap = mood==='cheer' && action==='high' && !reduced;
    const reach = mood==='high' ? ease(age/.34) : clap ? 1-ease(age/.43) : 0;
    // 击掌后雪花和星光沿指尖或羽尖飞出，仍在翅膀的局部坐标内。
    function gift(dx,dy) {
      if (mood==='high') element();
      else if (clap && age<.84) {
        const u = ease(age/.84);
        c.globalAlpha *= 1-u;
        c.translate(dx*u,dy*u);
        element();
      }
    }

    if (id==='drake') {
      // 下拍时身体轻升，长尾慢半拍。摸头先低头，第二次贴向伸出的手掌。
      const beat = (p.running ? 5.8 : 3.3)*t;
      const drift = sin(beat*.52);
      const flap = .161*sin(beat)+.09*pat-.16*greet-.08*reach+.18*cheer*sin(age*7);
      const lift = -8*sin(beat-.9)-6*drift-11*greet-15*cheer+10*pat-4*accent;
      const tilt = .04*drift-.056*pat+.04*reach-.04*ask;
      pivot(c,169,275,tilt,5*drift,lift);
      move(c,parts.plumes,243,323,.15*sin(beat*.74-1.5)-.06*reach-.075*cheer);
      move(c,parts.left,98,161,-.82*flap);
      move(c,parts.right,244,177,flap);
      show(c,parts.dress);
      const hand = .06*sin(beat-.3)+.235*reach+.12*greet+.06*accent+.10*cheer;
      pivot(c,133,193,hand);
      show(c,parts.sleeve);
      c.translate(-10*reach,5*reach);
      gift(-36,-63);
      c.restore();
      const neck = .066*sin(beat*.57-.5)+pat*(again ? -.16 : .09)+.11*ask-.10*reach+.054*accent;
      pivot(c,162,162,neck,-2*reach,pat*6-3*accent);
      show(c,parts.head);
      move(c,parts.crest,169,38,.11*sin(beat-.8)-neck*.54);
      face();
      c.restore();
      c.restore();
    } else {
      // 狮鹫昂首迎风，羽尖先收后展。拍到翅膀时俯身蓄力再腾空，披风随风掀起。
      const beat = (p.running ? 8.1 : 3.7)*t;
      const breath = sin(t*2.67);
      const crest = Math.max(0,sin(t*1.55))**6;
      const bow = pat*(again ? .54 : 1);
      const flap = Math.max(-.32,.13*sin(beat)-.059*crest-.15*reach-.12*greet+.17*cheer*sin(age*10));
      const hop = reduced ? 0 : cheer*ease((age-.17)/.27)*ease((.94-age)/.46);
      const lean = -.025*breath-.045*bow+.035*greet+.028*reach;
      pivot(c,163,376,lean,0,-24*hop,1-.013*breath,1+.021*breath-.045*bow+.021*accent);
      move(c,parts.tail,383,310,.23*sin(beat*1.2)+.14*pat*sin(age*14));
      pivot(c,215,179,flap,0,0,1+.05*reach+.022*accent,1+.04*crest);
      show(c,parts.wing);
      gift(44,-43);
      c.restore();
      show(c,parts.body);
      const glance = action==='a' ? -.16*cheer : action==='b' ? .15*cheer : 0;
      const neck = .064*sin(beat-.55)-.143*bow+.12*greet+.085*accent-.10*ask+glance;
      pivot(c,132,186,neck,-3*bow,7*bow-4*accent);
      show(c,parts.head);
      face();
      c.restore();
      move(c,parts.cape,149,226,-.039+.036*sin(beat-.85)-.018*accent-.06*hop);
      c.restore();
    }
  }
  window.SproutPetWings = { draw };
})();
