// 试炼场特效。场地、预警、命中共用战斗给出的落点，暂停时不使用墙上时钟。
window.ChiefFX = (() => {
  'use strict';
  const {PI, cos, sin, min, max, abs} = Math;
  const tau = PI * 2;
  const clamp = x => max(0,min(1,x));
  const colors = window.SproutChiefs.color;
  const themes = {
    ape:'#cdff93', grove:'#7dffed', lynx:'#ffb1ef', yak:'#c7f6ff', shell:'#ffcd83', boar:'#ff9239',
    sphinx:'#ffc657', jelly:'#f095ff', comet:'#71eeff',
  };
  function court(c, chief, t, camera, width, lift) {
    const color = themes[chief];
    const final = chief === 'comet' || chief === 'sphinx' || chief === 'jelly';
    c.save();
    c.translate(camera,0);
    const sky = c.createLinearGradient(0,-lift,0,505);
    sky.addColorStop(0,final ? '#160e5c82' : '#22327721');
    sky.addColorStop(.74,color + (final ? '47' : '28'));
    sky.addColorStop(1,color+'05');
    c.fillStyle = sky;
    c.fillRect(0,-lift,width,506+lift);
    if (final) {
      // 星辉城堡的星盘。每场点亮一圈，保留角色正下方的暗色对比。
      const rings = chief === 'sphinx' ? 1 : chief === 'jelly' ? 2 : 3;
      c.save();
      c.translate(width*.5,270);
      c.rotate(t*.055);
      for (let k=0;k<rings;k++) {
        const r = 174+26*k;
        c.rotate(t*(k===1 ? -.12 : .005));
        c.lineWidth = k ? 2 : 4;
        c.strokeStyle = color+'8c';
        c.beginPath(); c.arc(0,0,r,0,tau); c.stroke();
        for (let i=0;i<24;i++) {
          c.rotate(PI/12);
          c.fillStyle = i%3 ? color+'97' : '#fffad5d9';
          c.beginPath();
          const s = i%3 ? 3 : 9;
          c.moveTo(-s*.62,r); c.lineTo(0,r-s*1.7); c.lineTo(s*.62,r); c.lineTo(0,r+s*1.7);
          c.fill();
        }
      }
      c.restore();
    }
    for (let i=0;i<26;i++) {
      const up = chief === 'boar' || chief === 'grove' || final;
      const x = width*((i*.617+t*.008)%1), y = ((i*107+t*(23+i%8))%470);
      c.save();
      c.translate(x,up ? 495-y : y);
      c.rotate(t*.72+i);
      c.fillStyle = color+'bb';
      if (chief === 'grove') {
        c.strokeStyle = '#e4fff6ac'; c.lineWidth = 2;
        c.beginPath(); c.arc(0,0,4+i%6,0,tau); c.stroke();
      } else if (chief === 'ape') {
        c.beginPath(); c.ellipse(0,0,7,3,0,0,tau); c.fill();
      } else if (chief === 'yak') {
        for (let j=0;j<3;j++) { c.rotate(PI/3); c.fillRect(-1,-5,2,10); }
      } else {
        c.fillRect(-2,-4,4,8);
        if (final) c.fillRect(-4,-1,8,2);
      }
      c.restore();
    }
    c.restore();
  }
  function create({c, ellipse, ray, halo, diamond, text, reduced}) {
    function path(d,fill,stroke,width=2) {
      const p = new Path2D(d);
      if (fill) { c.fillStyle=fill; c.fill(p); }
      if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(p); }
    }
    function missile(b,t) {
      const skill = b.source.skill;
      c.save();
      c.lineJoin='round';
      c.rotate(Math.atan2(b.vy,b.vx));
      if (skill === 'knife') {
        path('M-12 -6 Q8 -12 32 0 Q4 12 -12 6Z','#edfdff','#4e244a',3);
        path('M-12 0 L26 0 Q2 8 -12 6Z','#6bc4fe');
        ray(-12,0,16,PI,'#64154c',10);
        ray(-13,0,14,PI,'#ff4984',5);
        ray(-11,-10,20,PI/2,'#ffbb25',6);
        diamond(-12,0,6,'#fffdb7');
      } else if (skill === 'meteor' || skill === 'shards') {
        const col = colors(skill);
        path('M-42 0L-11 -18 2 -11 26 0 2 11 -11 18Z',col,'#312877',4);
        path('M-42 0L-11 -18 2 -11 26 0 -5 -4Z','#fff');
        path('M-35 0L-11 15 25 0 -4 6Z','#5144c5');
        diamond(-4,0,13,'#fffdf3');
      } else {
        c.rotate(t*6);
        if (skill === 'coconut') {
          ellipse(0,0,22,21,'#ad5b21','#61203c',4);
          ellipse(-4,-4,16,14,'#ec963a');
          for (const x of [-8,0,8]) ellipse(x, x ? -6 : 4,3,4,'#60242a');
          path('M0-20Q-18-21-18-31Q-4-33 0-20Q2-35 14-32Q13-22 0-20Z','#99ef40','#136231',3);
          diamond(14,-14,10,'#ffef52');
        } else {
          path('M-22 -6L-7 -23 13 -18 24 3 9 21 -13 18Z','#6b7491','#362942',4);
          path('M-20 -6L-7 -21 12 -17 5 -4Z','#ced7da');
          path('M-20 -4L5 -2 8 17 -11 15Z','#859caa');
          path('M-9 -17L-2 -10 -7 -3 2 6',null,'#465275',3);
        }
      }
      c.restore();
    }
    function trap(x,y,amount) {
      c.save();
      c.translate(x,y);
      c.scale(1,amount);
      c.lineJoin='round';
      ellipse(0,-5,70,12,'#f6b23e80','#783130',6);
      for(let i=-2;i<=2;i++){
        const px = i*32;
        ray(px,0,111,-PI/2,'#61273d',10);
        ray(px,0,111,-PI/2,'#ffca4f',5);
      }
      path('M-72 -109 Q-46 -157 0 -149 Q46 -157 72 -109Z','#ff922c','#88243b',5);
      ellipse(0,-108,72,10,'#ffe363','#ba4627',4);
      ellipse(0,-154,11,11,null,'#ffe070',7);
      diamond(0,-127,15,'#fff6b3');
      c.restore();
    }
    function held(hero,seconds) {
      c.save();
      c.globalAlpha *= min(1,seconds*9);
      trap(hero.x,hero.y,1);
      text('跳或打！',hero.x,hero.y-190,29,'#fffdd1','#984223');
      c.restore();
    }
    // 震波的外缘等于伤害半径。蓄力只标位置，锁定后才出招。
    function zone(m) {
      const {skill,span} = m, y = m.tile.y;
      const active = m.phase === 'attack';
      const age = active ? m.progress*m.duration : 0;
      const hue = colors(skill);
      const progress = active ? 1 : m.progress;
      const impact = clamp((age-.31)/.09)*clamp((.72-age)/.19);
      c.save();
      c.translate(m.aimX,y);
      c.globalAlpha *= clamp((.72-age)/.12);
      ellipse(0,0,span,16,'#ff55478d','#fff9e2',6);
      ellipse(0,0,span,16,null,'#d02230',3);
      ellipse(0,0,span*progress,13*progress,'#ff9926b3','#ffe874',3);
      if (skill === 'cage') {
        if (active) trap(0,-210*(1-clamp(age/.39)**3),1);
      } else if (impact) {
        halo(0,-30,143*impact,hue);
        if (skill === 'pulse' || skill === 'roar' || skill === 'nova') {
          for (let k=0;k<3;k++) {
            const r = span*(1-k*.23)*impact;
            ellipse(0,-k*22,r,r*.36,hue+'65','#fff8ce',6);
            ellipse(0,-k*22,r-3,r*.36,null,hue,3);
          }
        } else for (let i=-2;i<=2;i++) {
          c.save();
          c.translate(i*span*.38,0);
          const pulse = skill === 'twin' ? clamp((age-(i>0?.365:.30))/.09)*clamp((.72-age)/.16) : impact;
          c.scale(span/100,pulse*(1-abs(i)*.14));
          if (skill === 'root') {
            path('M-19 0Q-27-43 0-60Q16-75-2-112Q38-84 17-51Q4-35 17 0Z','#b6662e','#612739',4);
            path('M-10 -2Q-22-43 0-55Q19-74 5-91',null,'#ffbd64',5);
            path('M4-67Q-21-66-26-89Q-4-90 4-67Q24-94 35-75Q31-58 4-67','#a7ec3c','#3b782c',3);
          } else {
            path('M-25 0L-15-50 0-111 20-47 24 0Z',hue,'#fff7cd',4);
            path('M-17-2L0-105 0-10Z','#ffffd9');
            path('M0-95L17-48 18-7 5-22Z',skill==='pillar'?'#507ce8':'#f47924');
          }
          c.restore();
        }
        for (let i=-3;i<=3;i++) diamond(i*span*.34,-(75+21*cos(i*5))*impact,8*impact,'#fff')
      }
      c.restore();
    }
    function attack(m) {
      const age = m.phase === 'attack' ? m.progress*m.duration : 0;
      if (m.move==='quake') return zone(m);
      const y = m.tile.y, color = colors(m.skill);
      c.save();
      if (m.move !== 'throw') {
        const size = m.move==='dive' ? 75 : 96;
        c.globalAlpha *= clamp(1-(age-.48)/.18);
        ellipse(m.aimX,y,size,12,'#fc542373','#fff4c4',4);
        ellipse(m.aimX,y,size,12,null,'#d83b37',2);
        if (m.phase === 'warn' && m.move === 'charge') {
          for (let k=1;k<=4;k++) {
            const x = m.x+(m.aimX-m.x)*k/5;
            c.globalAlpha = .42+.54*m.progress;
            for (const a of [-.72,.72]) ray(x,y-20,15,a+(m.dir===1?PI:0),'#fff2a8',6);
          }
        }
      }
      if (age>.38 && m.move==='throw') {
        const f = clamp((age-.38)/.32);
        c.globalAlpha *= 1-f*f;
        for (const x of m.landingXs) {
          const width = m.skill === 'coconut' ? 82 : 46;
          ellipse(x,y-7,width,14,color+'78','#fff4aa',4);
          halo(x,y-35,width*(1+.6*f),color);
          for (let j=0;j<7;j++) {
            const a = PI*(1.1+j/7);
            diamond(x+cos(a)*width*f,y-14+sin(a)*width*f,12*(1-f),j%2?color:'#fffbe6',a);
          }
        }
      }
      c.restore();
    }
    return { missile, attack, held };
  }
  return { court, create };
})();
