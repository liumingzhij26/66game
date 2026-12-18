// 星芽奇旅 · 新增小怪。以半径 40、脚下 y=40、面向左侧绘制，武器沿用工坊原画。
// 准备动作的最后一帧也是出手的第一帧。画笔不修改敌人坐标和战斗时钟。
(() => {
  'use strict';
  const { PI, sin, cos, min, max } = Math;
  const paths = new Map();
  const colors = {
    // 亮面、毛色、背光、描边、眼睛、领巾
    5:  ['#fff490','#ff9c28','#d7411a','#742432','#0db2aa','#228cce'],
    9:  ['#ffb434','#ff5430','#ac1235','#571932','#ff9a16','#0cbeb6'],
    13: ['#ffdc7a','#ce7235','#913b2c','#522233','#1dafcc','#0cb17e'],
    16: ['#fff562','#ff7f12','#cd1935','#8a2631','#33c49a','#d61341'],
    19: ['#ffffff','#c7fbff','#65a4f6','#183e8c','#309eff','#6c54df'],
    22: ['#a3ceff','#6754c4','#2b2867','#27184d','#f9c936','#ed3890'],
    25: ['#ffdf98','#cf8a50','#8d412c','#4c2440','#67db85','#fa413f'],
    28: ['#bdff7e','#1ce3ad','#0094af','#183b6c','#03b6a8','#ff7840'],
    31: ['#a487ae','#62436e','#392649','#341b40','#ffc338','#e45523'],
    34: ['#ddff81','#5cdd66','#068884','#154663','#7b58e5','#c92957'],
    37: ['#f595fc','#673aac','#252252','#29144b','#fc5b4b','#f25524'],
    39: ['#fff3fe','#dfb4ff','#9666ea','#54347e','#8e64e0','#656de7'],
  };
  const milk = '#fff8d7', cocoa = '#652037', black = '#2b1936', goldEdge = '#96411f';
  function draw(c, m, time, weapon, still) {
    const id = m.gear, palette = colors[id];
    if (!palette) return;
    const [light, mid, shadow, ink, iris, ribbon] = palette;
    const t = still ? 0 : time, p = m.progress || 0;
    const act = m.phase === 'attack', ready = m.phase === 'warn';
    const wind = still ? 0 : ready ? p*p*(3-2*p) : act ? max(0,1-4*p)**2 : 0;
    const hit = still || !act ? 0 : sin(PI*p) * (1.14 + .36*cos(PI*p));
    const step = !still && m.phase === 'patrol' ? sin(t*8+id) : 0;
    const beat = still ? 0 : sin(4*t+id);
    const fly = id === 28 || id === 39;
    const curl = id===34 ? .38*wind + .65*hit : 0;
    function grad(top, bottom, ...shades) {
      const g = c.createLinearGradient(-5,top,6,bottom);
      shades.forEach((k,i) => g.addColorStop(i/(shades.length-1),k));
      return g;
    }
    function path(d, fill, edge, width=2.5) {
      if (typeof Path2D === 'undefined') return;
      if (!paths.has(d)) paths.set(d, new Path2D(d));
      const q = paths.get(d);
      if (fill) { c.fillStyle=fill; c.fill(q); }
      if (edge) { c.strokeStyle=edge; c.lineWidth=width; c.stroke(q); }
    }
    const line = (d, stroke=ink, w) => path(d,null,stroke,w);
    function oval(x,y,w,h,fill,edge,width=2.5,angle=0) {
      c.beginPath();
      c.ellipse(x,y,w,h,angle,0,2*PI);
      c.fillStyle=fill; c.fill();
      if (edge) { c.strokeStyle=edge; c.lineWidth=width; c.stroke(); }
    }
    function at(x,y,angle,fn) {
      c.save(); c.translate(x,y); c.rotate(angle); fn(); c.restore();
    }
    const fleck = (x,y,r) => {
      at(x,y,0,()=>{
        c.scale(r/10,r/10);
        path('M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10','#fffbe0');
      });
    };
    const ruby = grad(-10,12,'#fff88b','#ff6744','#d01551');
    const gold = grad(-6,6,'#fffcc6','#ffce30','#f88612');
    const fur = grad(-37,21,light,mid,mid,shadow);
    const cap = grad(-41,-16,light,mid,shadow);
    const cream = grad(-12,20,'#fffff5',milk,'#ffbd78');
    const frost = grad(-30,17,'#fff','#ebffff','#a8dcff');
    const boots = grad(21,39,mid,shadow);
    function eye(x,y,scale) {
      at(x,y,0,()=>{
        c.scale(scale,scale);
        if ((id === 39 && !act && !ready) || (!still && !ready && !act && (t + id*.93)%4.6 > 4.49)) {
          line('M-6 0Q0 8 6 0',black,3.25);
          return;
        }
        oval(0,0,6.5,9,'#fff',black,2);
        oval(-1,.45,5.2,8.15,black);
        oval(-1,4,4,3.8,iris);
        oval(-2,1,3.9,5.4,'#200e29');
        oval(-3.2,-3.7,2.5,2.7,'white');
        oval(.7,3.8,1.3,1.2,'white');
      });
    }
    function face(y, muzzle, brows=false) {
      eye(-18,y,.9);
      eye(5,y,1.05);
      oval(-24,y+7,4.2,2.3,'#ff697e91');
      oval(14,y+7,5.2,2.55,'#ff697e91');
      if (ready || act || brows) {
        at(-18,y-11,ready ? .24 : 0,()=>line('M-5-2Q0-3 5 1',ink,2.7));
        at(5,y-12,ready ? -.24 : 0,()=>line('M-6 2Q1-3 6-2',ink,2.7));
      }
      at(-8,y+8,0,()=>{
        if (muzzle) {
          oval(0,1,11,7.7,id===39 ? frost : cream);
          path('M-4-2C-4-5 5-5 4-2Q0 5-4-2',black);
          oval(-1.1,-2.45,1.5,.7,'#fff9db');
        }
        if (act || id===9 || id===16) {
          path('M-4 3Q1 5 6 2Q2 14-4 3','#e8445b',cocoa,1.7);
        } else line('M-5 3Q-2 6 0 3Q2 6 5 2',cocoa,1.65);
      });
    }
    function ear(x,y,angle) {
      at(x,y,angle,()=>{
        oval(0,0,12.5,13,fur,ink);
        oval(-1,1,8,8.6,'#f07167',shadow,1.8);
        line('M-6 0Q0-5 2 2','#ffb37f',2);
      });
    }
    function pointed(x,rot) {
      at(x,-22,rot,()=>{
        path('M-12 5Q-12-15 0-25Q11-18 12 6Z',cap,ink);
        path('M-7 1Q-7-9 0-18Q6-12 7 1Z','#ff9b8a',shadow,1.6);
        path('M-6-5L1-1 5-6 4 3-6 3Z',milk);
      });
    }
    function spike(x,y,angle) {
      at(x,y,angle,()=>{
        path('M-10 5L-12-9 0-27 12-9 9 5Z',grad(-27,5,'#fff','#56e6ff','#6971ff'),ink,2);
        path('M0-25L-10-8-1-11 7-8Z','#fff');
        path('M0-22L0-10 9-8Z','#76a6ff');
        path('M0-9L-5 3 4 3Z','#bffffe');
      });
    }
    function flame(x,y,scale) {
      at(x,y,beat*.12,()=>{
        c.scale(scale,scale*(1+beat*.05));
        path('M-7 3Q-18-2-12-17L-9-13Q-2-18-3-30Q6-24 7-13L11-17Q17-3 7 3Z',
          grad(-30,5,'#ffe04c','#ff6125','#eb1434'),ink,2);
        path('M-5 2Q-6-5 1-15Q9-2 4 2','#fff387');
      });
    }
    function fan() {
      at(7,-42,2.4*t+hit*PI,()=>{
        for (let i=0;i<4;i++) {
          c.rotate(PI/2);
          path('M-2 0Q-13-5-5-15L6-9Z',i%2 ? '#47d8ec':'#ffde40',ink,1.85);
        }
        oval(0,0,4.3,4.3,ruby,ink,1.6);
      });
    }
    function tail() {
      switch (id) {
        case 5:
          path('M15 26Q29 31 40 21Q57 4 47-21Q41-9 25-6Q11-2 15 26',fur,ink);
          path('M47-18Q53-7 47 7L43 0 37 8 35-1 28-5Q42-10 47-18',cream);
          line('M24 23Q37 23 43 13','#ffce43',2);
          break;
        case 9:
          line('M18 23C46 31 58-13 38-6C24 2 41 13 42 4',ink,11);
          line('M18 23C46 31 58-13 38-6C24 2 41 13 42 4',mid,6.5);
          break;
        case 13:
          path('M13 20Q34 23 37 0Q48 21 21 30Z',fur,ink);
          break;
        case 16:
          path('M0 27Q32 26 39 1L42 3Q39 39 7 34Z',fur,ink);
          flame(39,4,.92);
          break;
        case 22:
          line('M12 25Q40 31 42-4Q42-17 35-16',ink,13);
          line('M12 25Q40 31 42-4Q42-17 35-16',mid,8);
          line('M42-5Q42-17 35-16','#dddeff',8);
          break;
        case 25:
          path('M12 27C30 41 54 24 50-5Q44-21 29-7Q14 4 12 27',fur,ink);
          path('M21 3L27-3 49 10 46 18ZM16 15L18 9 40 25 32 29Z','#583044');
          break;
        case 28:
          path('M7 16L48 3 41 15 52 14Q44 29 16 26Z',fur,ink);
          break;
        case 34:
          path('M-24-10L-29-36-11-30 0-52 10-37 36-43 31-26 51-24 39-5 52 5 36 12 43 26 16 30Z',
            grad(-52,28,light,mid,shadow),ink);
          path('M1-48L8-34 1-29ZM31-39L20-22 16-31ZM47-22L31-7 32-18ZM47 4L31 5 35-1Z','#f3ffba');
          break;
      }
    }
    function head() {
      switch(id) {
        case 5:
        case 22:
          pointed(-20,-.4+beat*.05); pointed(18,.5-beat*.08);
          path('M-30-1Q-31-33-2-32Q23-33 28-7L34-1 29 1 35 5Q23 24-7 19Q-28 18-34 4L-29 3-34-2Z',fur,ink);
          path('M-31 6Q-13 8-8-2Q1 7 30 4Q18 20-2 18Q-22 19-31 6Z',cream);
          if (id===5) {
            path('M-12-28Q-16-17-1-22Q-12-11-17-21Q-18-26-12-28Z',gold,goldEdge,1.1);
            fleck(-3,-26,4);
          } else {
            path('M-20-25L-16-16-14-29-8-18-5-29 1-16 5-29Q-7-34-20-25',shadow);
            line('M15 3L28 0M15 6L27 9',ink,1.5);
            oval(28,-23,4.5,5.5,'#ffcd26',goldEdge,1.6);
          }
          face(-6,true,id===5);
          break;
        case 9:
          ear(-28,-6,0); ear(26,-6,.1);
          path('M-28-5Q-30-26-14-30Q-19-36-11-41Q-7-33 1-38Q15-48 16-32Q31-31 27-7C30 28-32 29-28-5Z',fur,ink);
          path('M-21 0Q-31-29-8-20Q17-32 17-3Q30 8 12 16C-8 26-40 16-21 0Z',cream);
          line('M-8-30Q6-28 8-36','#ffbd48',3);
          face(-6,false,true);
          break;
        case 13:
          oval(-4,-6,28,26,fur,ink);
          path('M-19-23Q-43-21-36 3Q-32 9-27 0L-21-17Z',boots,ink);
          path('M14-16C13-32 37-26 35-3C33 17 15 11 14-16Z',boots,ink);
          path('M-31-12Q-36-32-10-35Q22-36 23-16Z',grad(-35,-11,'#7effee','#0996ba','#324e8a'),ink);
          path('M-10-34L-18-13-9-14-3-34','#fff08e');
          path('M-39-16Q-13-26 15-20Q26-17 20-12Q-2-15-36-10Q-43-9-39-16',mid,ink);
          oval(18,-15,8,8,gold,ink,2);
          fleck(18,-15,6);
          oval(-11,6,17,12,cream);
          face(-3,true);
          break;
        case 16:
          flame(14,-17,1.1); flame(27,-5,.85);
          path('M-31-4Q-25-33-4-31Q21-34 26-7Q35 13 10 17Q-29 22-36 9Q-40 1-31-4',fur,ink);
          path('M-35 5Q-16 10 19 5Q11 16-5 16Q-33 15-35 5Z',cream);
          face(-6,false,true);
          oval(-30,1,1,1.8,cocoa);
          oval(22,-7,3,4,'#f54032');
          break;
        case 19:
          spike(-17,-21,-.44); spike(15,-23,.38); spike(-1,-27,0);
          path('M-28-9C-29-29-15-29-7-27Q10-39 19-24Q35-21 28-3C47 25-49 32-28-9Z',frost,ink);
          face(-4,false);
          path('M-11 1Q-34 8-12 8Q-4 7-11 1Z','#ff883b',goldEdge,1.25);
          line('M-25-18L-15-15M0-15L13-22','#2f78c9',5);
          fleck(21,-10,6);
          break;
        case 25:
          ear(-21,-23,.2); ear(21,-23,-.3);
          oval(0,-4,30,25,fur,ink);
          path('M-29-10Q-26-21-8-12Q7-26 23-12C24 4 8 8-8 3Q-29 7-29-10Z','#4b2c3d');
          path('M-17-27Q-9-13-5-11Q-1-20 6-28Q-2-30-17-27Z',cream);
          oval(-8,9,18,10,cream);
          face(-5,true);
          break;
        case 28:
          line('M6-27L7-40',ink,4); fan();
          path('M-30-5Q-24-39 0-32Q20-32 29-6L34 3Q21 22-2 19Q-34 17-30-5',fur,ink);
          path('M-24-12C-24-22-7-18-7-13C3-27 16-19 14-2L23 2C12 28-46 18-24-12Z',frost);
          face(-6,false);
          path('M-7-1L-20 5-9 10 0 5Z',gold,goldEdge,1.8);
          break;
        case 31:
          oval(-2,-4,30,25,fur,ink);
          path('M-31-14Q-30-36-6-37Q21-37 27-14',grad(-37,-14,'#fff688','#ff981a','#b94713'),ink);
          line('M-16-30Q-23-26-21-21','#fff4b0',3);
          line('M-30-14L27-14',ink,9);
          line('M-30-14L27-14','#ffab15',4.5);
          oval(-8,-23,11,11,grad(-31,-13,'#e0fdff','#74e0f9','#436388'),ink);
          oval(-8,-23,7,7,'#fffdee',ink,1.45);
          face(-2,false);
          oval(-9,10,15,9,milk);
          oval(-12,5,7.5,5,ruby,cocoa,1.8);
          oval(-15,3,2.4,1.4,'#fff');
          break;
        case 34:
          path('M-26-13Q-18-36 4-28Q31-27 30-6Q22 27-13 18Q-35 15-26-13',fur,ink);
          path('M-28-5Q-28-26-9-15Q7-25 17-5Q29 14 1 18Q-45 21-28-5Z',cream,ink,1.5);
          face(-4,true);
          oval(20,-22,6,6,ruby,cocoa,1.8); oval(15,-28,5,5,ruby,cocoa,1.6);
          fleck(19,-24,4);
          break;
        case 37: {
          line('M8-24Q7-40 26-37',ink,6);
          line('M8-24Q7-40 26-37','#fcbf46',2.5);
          const glow = 8+beat*1.5+6*wind+4*hit;
          oval(26,-37,glow,glow,grad(-47,-27,'#fff58b','#ffb72a','#fd2455'),ink,1.5);
          fleck(26,-37,glow);
          oval(0,1,31,31,grad(-31,32,light,mid,shadow,'#180e36'),ink);
          path('M-24-12L-12-10-6-23 3-12 19-17 14-4 28 7 10 14 5 24-7 16-19 22-19 12-28 5-21-2Z',ruby,goldEdge,2);
          path('M-22-8L-7-5-5-15 2-6 14-11 9 0 20 6 5 10 2 17-8 12-15 16-15 9-24 5-17 0Z','#ffdb6b');
          face(0,false,true);
          oval(-12,-20,7,2,'#ffefffb8',null,0,-.5);
          break;
        }
        case 39:
          ear(-21,-19,0); ear(19,-20,0);
          oval(0,-4,28,25,fur,ink);
          path('M-25-7Q-20-22-9-12Q0-21 10-13Q20-5 13 6C0 19-29 14-25-7',frost);
          face(-5,false);
          path('M-15-2C-10 14-21 10-25 7Q-32 12-26 17Q-4 25-3 1',fur,ink,2);
          oval(-26,12,5,6,mid,ink,1.6);
          fleck(-7,-21,6);
          break;
      }
    }
    function coat() {
      // 脚的步幅跟随巡逻；蓄力时重心下降，前脚踏稳再挥动武器。
      for (const side of [-1,1]) {
        const lift = fly ? 4 : max(0,side*step*4)+curl*10;
        at(side*(13+wind*2)+step*side*3,33-lift,fly ? .36 : step*side*.13,()=>{
          oval(0,0,11,6.5,id===28 || id===37 ? gold : boots,ink);
          oval(-4,-1.5,3.7,1.4,'#ffffff82');
        });
      }
      if (id===37) return;
      oval(4,15,22,19,boots,ink);
      oval(-2,20,14,12,cream);
      if (id===39) {
        path('M-25 24C-42 11-45 38-29 35Q-17 43-7 35Q5 43 17 37Q39 42 37 28C46 6 24 1 19 16Q-8 7-25 24Z',frost,ink);
        oval(30,21,6,4,'#fff');
      } else {
        at(11,14,-.18*beat-wind*.23,()=>{
          path('M0-4Q19-17 33-7L27-1 32 6Q20 1 8 8L0 6Z',ribbon,ink,2);
          line('M5-1Q19-6 25-5','#ffffff8a',2);
        });
        if (id===28) {
          at(16,13,-.28-.49*cos(t*16),()=>{
            path('M-3 4Q10-17 32-19Q33-13 27-8Q32-10 33-4Q28 1 24 2Q30 7 20 11Q7 15-3 4Z',
              grad(-19,9,light,mid,shadow),ink);
            line('M8 2L21-5M13 4L19 2',milk,2);
          });
        } else {
          at(21-14*curl,16,-.55+step*.23+hit*.5,()=>{
            oval(0,3,8.5,11,boots,ink,2);
            oval(-1,7,7,6,cream,ink,2);
            if (id===31) {
              path('M-7 7L-6 16-2 10 1 18 3 10 9 14 6 6',frost,ink,1.6);
            }
          });
        }
        path('M-21 12Q-7 19 20 11L19 21Q1 29-19 22Z',ribbon,ink);
        oval(2,23,5.5,5.5,gold,goldEdge,1.6);
        fleck(2,22,4.5);
      }
    }
    function carry() {
      if (!weapon || weapon.complete === false) return;
      let tx = -28-wind*3-hit*4, ty = 20+step*2-wind*4;
      // 掌心是旋转中心，握点依照原画中的剑柄、扳机和锤柄分别校准。
      const hold = (x,y,size,angle,ax,ay) => at(x,y,angle,()=>{
        c.scale(-1,1);
        c.drawImage(weapon,(ax-.5)*size,(ay-.5)*size,size,size);
      });
      const grip = id === 5 || id === 9 || id === 31 || id === 13;
      if (id===9) {
        // 起跳后才把锤子举过头顶，锤面在落地的一拍砸到脚边。
        const high = !still && act ? sin(PI*min(1,p/.55)) : 0;
        tx -= 4 + high*5;
        ty -= 27*high;
      } else if (id===13) {
        tx += 3*hit; ty += 6;
      } else if (!grip) {
        tx = -32+curl*17;
        ty = 18+step*1.5-wind*5;
      }
      if (id!==37) {
        c.beginPath();
        c.moveTo(-15,20);
        c.quadraticCurveTo(-20,24,tx,ty);
        c.strokeStyle=ink; c.lineWidth=13; c.stroke();
        c.strokeStyle=mid; c.lineWidth=8.5; c.stroke();
      }
      if (grip) {
        const tilt = .05*beat;
        switch(id) {
          case 5: hold(tx,ty,51,.1+tilt+.36*wind-.92*hit,.23,-.24); break;
          case 9: {
            const slam = !still && act ? sin(PI*max(0,p-.27)/.73) : 0;
            hold(tx,ty,53,-.05+tilt+.14*wind-.98*slam,.24,-.3);
            break;
          }
          case 13: hold(tx,ty,56,-.18+tilt+.2*hit,.12,-.23); break;
          case 31: hold(tx,ty,51,-.76+tilt-.4*wind+.74*hit,.22,-.22); break;
        }
        oval(tx,ty,7.7,7.3,cream,ink);
        at(tx,ty,0,()=>line('M-2 2L-1 6',shadow,1.3));
      } else {
        if (id !== 37) oval(tx,ty,8.5,6.5,id===39 ? frost : cream,ink);
        const spin = id===19 || id===22 || id===28;
        const angle = spin ? .4*beat+hit*PI : .08*beat;
        hold(-45-3*hit,2+beat*2-7*wind,41+6*wind,angle,0,0);
        if (!still && beat>.18) fleck(-49,-15,beat*6);
      }
    }
    c.save();
    c.scale(m.r/40,m.r/40);
    c.lineJoin='round';
    c.lineCap='round';
    if (id===31 && act && p<.58 && m.tile) {
      c.beginPath();
      c.rect(-105,-100,210,100+(m.tile.y-m.y)*40/m.r);
      c.clip();
    }
    at(20,16,.12*beat-.15*hit,()=>{
      c.translate(-20,-16);
      tail();
    });
    coat();
    // 头和躯干有独立关节。前摇稍看向武器，攻击时头部晚半拍跟进。
    const look = id===28 ? -.35*wind-.14*hit : id===34 ? -.5*curl : .055*wind-.08*hit;
    at(3*wind-3*hit,.9*beat+3.1*wind-1.8*hit+9*curl,.025*beat+look,head);
    carry();
    c.restore();
  }
  // 图鉴缩略图、初遇提示和本关手记共用头像，按物种缓存。
  const faces = new Map();
  const species = new Map(window.SproutScouts.list.map(m => [m.id,m.gear]));
  function icon(kind) {
    if (!species.has(kind)) return;
    if (!faces.has(kind)) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 172;
      const ctx = canvas.getContext('2d');
      ctx.translate(78,99);
      draw(ctx,{gear:species.get(kind),r:67,phase:'patrol'},0,null,true);
      faces.set(kind,canvas.toDataURL());
    }
    return faces.get(kind);
  }
  window.ScoutArt = { draw, icon };
})();
