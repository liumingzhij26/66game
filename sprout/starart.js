// 星穹三连战。原点在首领中心，朝左。图层只在第一次遇到对应首领时绘制，
// 每帧只移动关节、触须和星环，不改动战斗判定或碰撞位置。
(() => {
  'use strict';
  const { PI, sin, cos, max } = Math;
  const ink = '#29194a', brown = '#602031', brass = '#a33a16', white = '#fffdf0';
  const gold = ['#fffed4','#fff35d','#ffbb18','#ec6713','#ad3019'];
  const fur = ['#fff6aa','#ffc94a','#ff9b25','#e65717'];
  const lagoon = ['#bdfffa','#18f4e3','#02accf','#1255a2','#18245a'];
  const pearl = ['#ffffff','#ebffff','#95e8ff','#5185e3'];
  const sky = ['#bcffff','#36f1ff','#1898fa','#3052ca','#2d156d'];
  const rose = ['#fff8ff','#ffa4f6','#f051bf','#9f29bb','#41238f'];

  function brush(c) {
    const stops = (g, colors) => {
      colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
      return g;
    };
    const grad = (y,z,p) => stops(c.createLinearGradient(0,y,0,z),p);
    const sun = (x,y,r,p) => stops(c.createRadialGradient(x,y,0,x,y,r),p);
    function path(d, fill, edge, size=2.8) {
      const q = typeof d === 'string' ? new Path2D(d) : d;
      if (fill) { c.fillStyle = fill; c.fill(q); }
      if (edge) { c.strokeStyle = edge; c.lineWidth = size; c.stroke(q); }
    }
    function oval(x,y,w,h,color,edge,size,angle=0) {
      const d = new Path2D();
      d.ellipse(x,y,w,h,angle,0,2*PI);
      path(d,color,edge,size);
    }
    function spark(x,y,r,color=white,border,turn=0) {
      const q = new Path2D();
      for (let i=0;i<8;i++) {
        const a = PI*i/4 + turn, size = i%2 ? r*.32 : r;
        q.lineTo(x+sin(a)*size, y-cos(a)*size);
      }
      q.closePath();
      path(q,color,border,1.2);
    }
    function gem(x,y,r,palette=lagoon) {
      oval(x,y,r*1.18,r*1.25,grad(y-r,y+r,gold),brass,1.6);
      oval(x,y,r*.93,r,grad(y-r,y+r,[palette[2],palette[4],palette[2],palette[1]]),ink,1.3);
      oval(x-r*.23,y-r*.46,r*.42,r*.22,white,null,0,-.42);
      spark(x+r*.28,y+r*.44,r*.28);
    }
    // 三分之四侧脸。两只眼睛分别缩放，眉骨始终压在瞳孔前。
    function eye(x,y,r,palette,tilt) {
      c.save(); c.translate(x,y); c.rotate(tilt); c.scale(r,r);
      oval(0,0,1,1.23,grad(-1,1,['#958fd3','#ffffff','#ffffff']),ink,.2);
      oval(-.18,.06,.73,1,grad(-.7,1,[ink,palette[3],palette[1]]),ink,.09);
      oval(-.22,-.13,.49,.72,'#190f35');
      oval(-.44,-.47,.27,.3,white);
      oval(.09,.3,.12,.12,white);
      c.restore();
    }
    return { c, grad, sun, path, oval, spark, gem, eye };
  }

  function layer(w,h,paint) {
    let image;
    return function stamp(c,x=0,y=0,angle=0,sx=1,sy=sx) {
      if (!image) {
        image = document.createElement('canvas');
        image.width = w*2;
        image.height = h*2;
        const paintCtx = image.getContext('2d');
        paintCtx.setTransform(2,0,0,2,w,h);
        paintCtx.lineJoin = paintCtx.lineCap = 'round';
        paint(brush(paintCtx));
      }
      c.save(); c.translate(x,y); c.rotate(angle); c.scale(sx,sy);
      c.drawImage(image,-w/2,-h/2,w,h);
      c.restore();
    };
  }

  const shimmer = layer(70,70,({oval,sun,spark}) => {
    oval(0,0,34,34,sun(0,0,34,['#ffffff','#fff78395','#80fcff00']));
    spark(0,0,16,'#ffffec');
    spark(0,0,9,'#ffffff',null,PI/4);
  });

  // 金砂狮卫。尾巴、步伐、头冠和近侧的盾牌各有独立的支点。
  const tail = layer(72,142,({path,grad,gem}) => {
    const s = 'M-25 62 Q17 64 16 28 T7 -21';
    path(s,null,brown,13);
    path(s,null,grad(-18,67,fur),8);
    path('M17 37 Q17 59 -14 60',null,'#ffeb72',2);
    path('M7 -12 Q-24 -24 -11 -47 L-8 -39 Q-5 -54 10 -66 Q8 -53 18 -48 L21 -55 Q31 -25 7 -12Z',grad(-66,-12,gold),brown);
    path('M8 -18 Q-2 -33 8 -51 Q8 -39 17 -37Z',grad(-52,-18,lagoon),brass,1.4);
    gem(7,-14,5);
  });
  const paw = layer(60,78,({path,grad,sun,oval}) => {
    path('M-18 -32 Q-26 -14 -17 11 Q-32 22 -24 33 Q-14 38 15 35 Q24 35 21 21 Q18 5 23 -22 L13 -34Z',sun(-6,-12,52,fur),brown);
    path('M-21 -10 L21 -16 L21 3 Q2 10 -20 7Z',grad(-14,8,lagoon),ink,1.7);
    path('M-19 4 Q0 5 20 -1 M-21 -9 L21 -15',null,'#ffdd55',2.8);
    path('M-24 23 Q-13 9 1 14 T18 32 Q-5 36 -23 32Z',grad(13,34,['#fffbe1','#ffdb90','#ed9122']));
    path('M-11 18 Q-17 24 -15 34 M0 18 Q-5 24 -4 35',null,brass,2);
    oval(-8,20,2.5,1.4,white);
  });
  const haunch = layer(174,114,({path,sun,grad,gem}) => {
    path('M-78 -19 Q-24 -53 42 -39 C86 -35 98 14 57 38 Q-36 70 -76 22Z',sun(41,-28,84,fur),brown);
    path('M-20 -11 Q12 -37 47 -19 Q22 -4 38 25 C54 47 24 47 1 48Z',grad(-20,45,['#fff7bc','#fe9327','#ae2c1d']));
    path('M-61 -29 C-3 -48 39 -53 68 -27 L42 -14 L25 24 L-32 29Z',grad(-43,32,lagoon),ink);
    path('M64 -27 L36 -17 L20 19 L-11 19',null,'#ffd258',4);
    gem(32,-13,8);
  });
  const mane = layer(162,164,({path,grad,sun,oval,gem,spark}) => {
    path('M-49 44 Q-75 35 -73 10 L-63 14 Q-82 -12 -63 -38 L-61 -27 Q-58 -54 -29 -62 L-34 -71 Q-18 -76 -3 -68 L8 -79 Q27 -68 31 -53 L37 -67 Q61 -55 61 -33 L71 -42 Q80 -16 66 -3 L77 -6 Q75 20 55 28 L68 32 Q59 53 27 53 L31 66 Q12 68 -5 76 L-18 61 L-26 70 Q-37 64 -49 44Z',sun(-20,-31,111,gold),brown,3.4);
    path('M34 -48 Q57 -32 46 -14 L65 -24 Q61 -1 45 1 L64 8 Q59 23 37 22 L50 34 Q31 41 17 36 L19 54 L-2 60 L-27 43Z',grad(-44,61,['#fff679','#fa9918','#b2301d','#8c2342']));
    path('M-58 -27 Q-46 -59 -18 -56 L-25 -66 Q-4 -64 2 -54 L9 -69 Q23 -55 27 -37 Q5 -56 -22 -44Z M40 -55 Q56 -44 54 -28 Q49 -43 40 -45Z M50 34 Q59 30 66 16 Q62 31 50 34', '#fff9ad');
    for (const [x,y] of [[-53,-29],[35,-36]]) {
      oval(x,y,16,17,grad(y-15,y+16,fur),brown);
      oval(x,y+2,10,10,grad(y-8,y+12,['#852345','#ff7572']),brown,1.6);
    }
    path('M-44 -24 C-26 -46 14 -48 31 -22 Q43 -6 36 13 L45 12 Q40 35 19 37 L26 43 L-12 58 L-42 39 L-60 33 L-53 26 Q-70 7 -44 -24Z',sun(-27,-17,75,fur),brown,2.4);
    path('M-51 8 Q-41 24 -12 18 Q10 19 33 7 L26 22 L39 20 Q32 35 7 35 L13 41 L-15 54 L-40 39 L-54 32Z',grad(12,56,['#fffad3','#ffe4a4','#e07b30']));
    path('M-59 -38 Q-34 -53 -18 -39 L-16 -59 L-4 -42 Q18 -59 45 -48 L23 -32 Q3 -31 -20 -18 Q-35 -28 -50 -25Z',grad(-52,-18,lagoon),ink,2.4);
    path('M-57 -38 L-34 -37 L-20 -23 L1 -36 L37 -46',null,'#fff8a0',2.8);
    gem(-19,-38,9);
    spark(-24,-45,5);
  });
  const lionFace = layer(120,82,({path,eye,grad,oval}) => {
    eye(-42,0,8.5,lagoon,-.13);
    eye(4,-2,11.4,lagoon,.12);
    path('M-56 -19 Q-39 -21 -30 -4 Q-44 -6 -56 -19 M-9 -4 Q7 -27 27 -19 Q14 -5 -9 -4Z',grad(-20,-4,['#ffec7a','#be4a21']),brown,2.3);
    path('M-52 14 Q-57 27 -43 30 Q-30 32 -25 26 Q-18 34 -4 30 Q12 22 -1 12 Q-13 5 -27 9 Q-44 7 -52 14Z',grad(8,31,['#ffffff','#fff5d6','#ffd285']),brass,1.6);
    path('M-36 12 Q-35 7 -26 7 Q-12 7 -17 13 L-26 20Z',grad(7,18,['#993355','#29183a']),brown,2);
    oval(-27,10,4,1.5,'#ffbdb3');
    path('M-26 19 L-26 26 M-39 24 Q-27 31 -26 25 Q-21 32 -8 23',null,brown,2);
    path('M-43 25 Q-40 37 -35 28 L-43 25 M-16 28 Q-13 42 -8 24Z',white,brown,1.5);
  });
  const maw = layer(48,34,({path,grad}) => {
    path('M-19 -11 Q-5 -21 17 -10 Q16 16 -1 15 Q-15 15 -19 -11Z','#491638',brown,2);
    path('M-13 5 Q-5 -4 10 6 Q-1 22 -13 5Z',grad(2,14,['#ff608c','#ec3749']));
  });
  const shield = layer(100,112,({path,grad,sun,gem,spark}) => {
    path('M-45 -24 L-39 -39 L-7 -52 L42 -33 L45 -20 Q48 23 -6 52 Q-51 25 -45 -24Z',grad(-50,51,gold),brown,3.4);
    path('M-37 -30 L-7 -42 L34 -28 Q39 16 -6 42 Q-38 15 -37 -30Z',sun(-16,-22,70,lagoon),brass,2);
    path('M-35 -29 L-7 -39 L-6 38 Q-34 17 -35 -29Z','#e0ffff55');
    path('M-6 -36 L0 -11 L25 -18 L9 -3 L20 11 L2 8 L-6 33 L-12 9 L-26 11 L-19 -4 L-31 -20 L-12 -12Z',grad(-35,31,gold),brass,1.8);
    gem(-6,-3,13);
    spark(-14,-12,7);
    path('M-41 -25 L-36 -36 L-8 -47 L36 -31 M-37 10 Q-29 28 -13 39',null,white,2.8);
    spark(31,-32,6);
  });
  function lion(c,a) {
    const {beat,t,wind,hit,step,m} = a;
    const roar = m.skill === 'roar', charge = roar ? 0 : hit, yell = roar ? hit : 0;
    // 自己在吼叫时优先保留战斗动作。说话时微抬嘴鼻，避开盾牌。
    const jaw = max(yell,.59*a.mouth);
    tail(c,64,6+3*beat,-.07+.13*sin(t*3)+.26*wind-.25*charge,.85);
    paw(c,-47,49-max(0,step)*9,-.13*step,.83);
    paw(c,33,46-max(0,step)*8,-.15*step,.86);
    haunch(c,8,21+beat*2);
    paw(c,65,48-max(0,-step)*11,-.18*step,.99);
    paw(c,4-10*charge,49-max(0,-step)*12,-.25*step);
    c.save();
    c.translate(-19+8*wind-6*charge,-23+2.8*beat+7*wind-7*hit);
    c.rotate(.09*wind+.18*yell-.1*charge);
    mane(c);
    if (jaw>.03) maw(c,-25,29,0,.92,.98*jaw);
    lionFace(c,0,-3-6*jaw);
    if (roar && wind) shimmer(c,-19,-38,t,wind);
    c.restore();
    c.save();
    c.translate(-53-15*charge+8*wind,45-18*wind-25*charge+2*yell+beat);
    c.rotate(-.18+.28*wind-.13*charge-.36*yell);
    shield(c,0,0,0,.78+.19*charge+.08*wind);
    if (!roar && wind) shimmer(c,-6,-3,t,wind);
    c.restore();
  }

  // 幻雾星母。伞盖下的每根星带绕各自的连接点摆动，投射前向外张开。
  const ribbon = layer(104,112,({path,grad,gem,spark}) => {
    path('M-43 -48 Q-48 -23 -27 -7 C-12 6 -34 47 -2 48 Q11 50 17 36 Q23 23 36 35 Q35 17 17 17 Q0 19 -5 34 C-27 28 20 -16 -7 -38 L-24 -50Z',grad(-45,48,['#28186e','#9941e6','#ffa4ff','#fd78d5','#7042fc']),ink);
    path('M-37 -28 Q-31 -16 -17 -9 C-2 0 -20 33 -5 35 Q4 36 9 24 Q16 18 27 22 Q19 22 15 26 Q6 44 -9 40 C-27 32 -10 5 -28 -11Z',grad(-28,39,['#e76bff','#b7ecff','#fff4ff']));
    path('M-8 -33 Q4 -14 -5 11 Q14 -11 -8 -33Z','#fff7fd');
    gem(34,34,5,rose);
    spark(-5,14,3);
  });
  const stinger = layer(66,112,({path,grad,spark,gem}) => {
    path('M-2 -53 Q-27 -28 -14 -5 Q-2 12 -4 30 L3 39 Q17 15 3 -9 L16 -47Z',grad(-51,36,['#392079','#9242e1','#f575e4','#ffe5ff']),ink,2.2);
    path('M-7 -39 Q-19 -14 -3 2 Q4 10 2 28',null,'#ffc6fc',2.8);
    path('M0 12 L12 28 L0 51 L-11 30Z',grad(15,48,rose),ink,2);
    path('M0 17 L-6 28 L0 45 L2 30Z','#fffae0');
    gem(0,12,4);
    spark(-3,25,5);
  });
  const jellySkirt = layer(174,84,({path,grad,oval,spark}) => {
    path('M-69 -25 Q-67 -8 -83 14 Q-77 26 -57 22 Q-40 42 -18 28 Q4 48 27 25 Q49 36 62 19 Q73 23 81 12 Q69 -5 68 -28Z',grad(-22,38,['#2e1a81','#7227bb','#e967f8','#fdcef9','#847ffa']),ink,3);
    path('M-79 11 Q-66 21 -55 9 Q-40 31 -19 15 Q2 35 23 13 Q42 26 57 6 Q65 13 77 8',null,'#ffd5ff',3);
    path('M-55 -11 L-66 14 L-51 2 L-42 16 L-38 -4 M26 -14 L39 17 L43 -7 L61 4 L55 -17', '#65179699');
    for (const [x,y] of [[-62,9],[-25,20],[10,22],[58,9]]) spark(x,y,4);
    oval(-4,9,37,7,'#3f218bdd');
  });
  const jellySmile = layer(68,98,({path}) => {
    path('M-29 39 Q-21 43 -16 38 Q-10 43 -2 36',null,'#ffdaff',2.7);
    path('M-29 40 L-23 46 L-21 41 L-27 39 M-10 40 L-6 45 L-3 38',white);
  });
  const jellyMouth = layer(36,32,({path,grad}) => {
    path('M-12 0 Q-7 2 0 -1 Q7 2 13 -2 Q10 12 0 13 Q-10 13 -12 0Z','#380b42','#ffb4f5',1.5);
    path('M-8 8 Q-2 3 8 8 Q0 16 -8 8Z',grad(5,13,['#ff5c96','#ffb8dc']));
  });
  const cap = layer(180,140,({path,grad,sun,oval,spark,gem,eye}) => {
    path('M-80 24 C-82 -29 -51 -67 -3 -66 C52 -66 81 -30 82 20 L70 33 L48 31 L22 46 L2 40 L-21 45 L-41 38 L-58 44Z',sun(-23,-36,97,['#ecdafa','#af71ff','#6340d1','#372485','#541577']),ink,3.5);
    path('M-74 15 C-81 -23 -37 -78 14 -57 Q-29 -56 -34 -15 Q-47 8 -74 15Z',grad(-56,14,['#fff8ff','#d3baff','#bb74ff','#b64eff']));
    path('M17 -60 Q56 -55 66 -14 L74 10 L58 15 Q56 -39 17 -60Z',grad(-51,16,['#ffdefa','#ee62e7','#a63adb']));
    path('M-52 -26 Q-32 -53 1 -54 Q-27 -42 -29 -5 Q-44 -1 -54 12 Q-63 -3 -52 -26Z','#f9eaff29');
    path('M-57 -27 Q-43 -51 -15 -56',null,'#fff5ff',5.6);
    oval(-62,-17,4,6,'#fffaff',null,0,.43);
    // 伞盖中的星图。
    path('M-70 2 L-45 -12 L-27 -8 L-17 -32 L1 -21 L24 -38 L56 -15 L68 -21',null,'#ffeef682',1.15);
    for (const [x,y,r] of [[-70,2,2],[-45,-12,4],[-27,-8,2],[-17,-32,3],[1,-21,5],[24,-38,6],[56,-15,5],[68,-21,2],[-35,-24,2],[29,-15,3],[20,-26,2],[8,-40,2],[45,-14,2]]) {
      spark(x,y,r,'#fffde0');
      oval(x,y,r*.44,r*.44,'#fffdf4');
    }
    path('M-64 15 Q-38 -14 -8 -3 Q43 -21 58 12 Q76 48 31 57 C-9 68 -66 62 -68 36Z',grad(-6,61,['#7164e6','#37227d','#291352','#7d30c3']),ink,2.8);
    path('M-58 38 Q-43 65 33 48 Q21 61 -11 58 Q-46 57 -58 38Z','#be66fb');
    eye(-43,26,9.5,rose,-.15);
    eye(7,25,12,rose,.1);
    path('M-60 11 Q-47 6 -31 18 Q-46 17 -60 11Z M-9 18 Q10 0 30 8 Q9 13 -9 18Z',grad(7,18,['#ffdbfd','#f48cfe']),ink,2.1);
    oval(-54,40,5.5,2.8,'#ff70b2');
    oval(26,37,8,3.5,'#ff70b2');
    path('M-85 18 Q-67 -9 -39 -1 Q-18 2 1 -6 Q49 -27 85 12 Q86 32 71 39 Q53 46 40 22 Q33 5 6 9 L-18 16 L-36 9 Q-56 6 -64 29 Q-78 44 -85 18Z',grad(-16,41,['#fff4ff','#ffbffa','#eb69ec','#8e35d2','#6525aa']),ink,2.6);
    path('M-79 19 Q-65 -4 -39 2 Q-14 7 15 -7 Q44 -16 68 4 M44 12 Q58 34 72 22',null,'#ffdafe',3.7);
    gem(-19,2,10,rose);
    spark(-18,2,6,'#fff8a5');
    spark(46,-7,6);
  });
  const tiara = layer(106,66,({path,grad,spark,gem}) => {
    path('M-39 -12 L-19 -5 L-11 -30 L7 -6 L30 -19 L20 10 Q-2 26 -30 14Z',grad(-24,17,gold),ink,2.6);
    path('M-32 9 Q-11 20 21 6 L20 15 Q-6 30 -31 17Z',grad(8,24,gold),brass,1.8);
    gem(-8,4,9,rose);
    spark(-14,-2,5);
    spark(-38,-13,6,'#ffeda1',brass);
    spark(31,-19,5,'#ffeda1',brass);
  });
  const rings = layer(208,80,({path,grad,spark}) => {
    path('M-74 -15 Q-110 -4 -85 6 Q-14 34 85 7 Q109 -3 65 -15 Q114 -12 95 10 C62 36 -72 35 -95 9 Q-110 -10 -74 -15Z',grad(-15,31,['#fff2bf','#e1ffff','#96f9ff','#fef5ff','#e794ff']),ink,1.7);
    spark(66,18,11,'#fffa98',brass);
    spark(66,18,7);
    spark(-74,14,5);
  });
  function jelly(c,a) {
    const {t,beat,wind,hit,m} = a;
    const dive = m.skill === 'plunge' ? hit : 0, toss = hit-dive;
    const pulse = sin(t*3.15);
    c.save(); c.translate(0,beat*4); c.rotate(-.03+.06*pulse-.32*dive);
    for (let i=-1;i<=1;i++) {
      const angle=.2*sin(t*3+i*1.8) - i*(.1+.54*wind-.15*dive) + .32*toss;
      stinger(c,27*i,38+5*sin(t*3+i),angle,.8,1-.14*dive-.1*wind);
    }
    ribbon(c,-46,39+4*pulse,.17*sin(t*2.2)-.34*toss+.28*wind,-.94,1-.1*pulse-.24*dive);
    ribbon(c,44,36-3*pulse,.23*sin(t*2.2+.8)+.23*toss-.28*wind,1,.96+.1*pulse-.22*dive);
    jellySkirt(c,0,16,0,.93+.07*pulse+.08*wind,.93);
    const xScale = .95+.045*pulse+.08*wind-.08*hit;
    const yScale = .96-.035*pulse-.08*wind+.07*hit;
    cap(c,0,-17,0,xScale,yScale);
    if (a.mouth) {
      c.save();
      c.translate(0,-17);
      c.scale(xScale,yScale);
      jellyMouth(c,-16,40,-.04,.97,a.mouth);
      c.restore();
    }
    jellySmile(c,0,-17,0,xScale,yScale);
    rings(c,0,-58,-.12+.08*pulse+.19*toss,.95+.08*wind,1);
    if (wind && m.skill === 'shards') {
      shimmer(c,-58,-32+3*pulse,t,.6*wind);
      shimmer(c,58,-43+5*pulse,t,.7*wind);
    }
    tiara(c,2,-15-62*yScale,.13*sin(t*2)-.2*dive,.85);
    c.restore();
  }

  // 天穹星龙的星盘、翎尾、龙身、前爪、鬃毛、长须分别摆动。
  const zodiac = layer(212,212,({path,oval,spark,gem,grad}) => {
    const goldRing = grad(-90,98,gold);
    oval(0,0,89,89,null,brown,9);
    oval(0,0,89,89,null,goldRing,6);
    oval(0,0,89,89,null,'#fff9b5',1.8);
    oval(0,0,81,81,null,'#fff184',2);
    for (let i=0;i<24;i++) {
      const angle=i*PI/12, x=cos(angle), y=sin(angle);
      if (!(i%6)) {
        spark(x*89,y*89,15,goldRing,brown);
        gem(x*89,y*89,4);
      } else if (!(i%2)) {
        spark(x*89,y*89,7,white,brass,angle);
      } else {
        const d = new Path2D();
        d.moveTo(x*82,y*82); d.lineTo(x*89,y*89);
        path(d,null,'#ffe37f',2);
      }
    }
  });
  const plume = layer(90,172,({path,grad,spark,gem}) => {
    path('M-42 58 Q20 39 5 -24 L23 -28 Q50 49 -21 79Z',grad(-28,75,sky),ink,3);
    path('M19 -17 Q31 22 4 45 Q18 23 19 -17Z','#adffff');
    path('M11 -12 Q-20 -35 -15 -61 L-6 -51 Q-8 -67 20 -82 Q15 -69 26 -58 L30 -68 Q49 -49 32 -27 L40 -30 L24 -11Z',grad(-82,-12,pearl),ink,2.8);
    path('M15 -16 Q3 -22 -4 -49 L8 -39 Q2 -54 14 -65 Q16 -55 22 -50 Q25 -44 23 -35 L33 -46 Q31 -26 15 -16Z',grad(-65,-17,sky));
    path('M1 -14 L29 -22 L31 -10 L6 -3Z',grad(-22,-2,gold),brass,1.5);
    gem(16,-11,6,sky);
    spark(16,-49,6);
  });
  const coil = layer(182,162,({path,sun,grad,gem,oval}) => {
    path('M-64 -20 C-60 -42 -19 -69 24 -37 L28 -55 L46 -28 L67 -34 L61 -15 L85 -12 L73 3 L88 16 L74 23 C82 47 58 76 25 75 Q-6 78 -22 60 Q-55 77 -70 43Z',sun(23,-20,102,sky),ink,3.2);
    path('M9 -36 C36 -20 63 -4 60 28 C57 59 22 70 -3 59 Q12 49 2 29Z',grad(-35,68,['#91efff','#2482f6','#2947b1','#351774']));
    path('M-52 -32 C-73 -8 -67 46 -35 58 Q-5 70 18 40 C22 20 21 -17 -8 -32Z',grad(-18,62,pearl),ink,2);
    path('M-53 13 Q-24 19 2 5 M-59 26 Q-27 34 14 18 M-48 41 Q-20 48 11 36 M-35 54 Q-22 59 1 48',null,'#3675d1',1.8);
    path('M-7 60 Q33 66 40 25 Q50 -2 30 -23 Q70 -10 63 20 Q67 63 25 72 Q6 76 -7 60Z',grad(-25,72,['#a7ffff','#149bf9','#405bda','#2d197d']));
    path('M44 -9 Q56 -5 59 10 M44 36 Q62 28 67 13 M32 54 Q63 51 72 32 M18 67 Q41 74 57 59',null,'#8bfaff',2.7);
    path('M54 -5 Q57 5 51 11 L41 1 M53 21 Q51 31 43 31 L39 21 M30 42 Q44 48 53 38',null,'#216bda',2.4);
    path('M-39 1 Q-4 16 34 -13 L36 1 Q5 34 -37 17Z',grad(-6,25,gold),brass,2.3);
    gem(0,12,9,sky);
    oval(52,3,2.5,1.2,white);
  });
  const claw = layer(88,72,({path,grad,gem}) => {
    path('M38 -21 Q30 1 22 10 Q16 19 -4 22 Q-21 32 -32 16 Q-43 10 -27 -1 Q-27 -10 -13 -10 L6 -8 L13 -28 L13 -18 L30 -32Z',grad(-23,24,sky),ink);
    path('M5 -14 L27 4 L21 17 L-4 -5Z',grad(-10,15,gold),brass,1.8);
    gem(12,1,5,sky);
    path('M-20 10 Q-30 2 -41 16 Q-25 10 -21 20 M-11 16 Q-24 12 -30 30 Q-20 19 -12 24 M2 17 Q-10 20 -10 32 Q1 22 6 24',grad(8,32,pearl),ink,2);
    path('M-7 -4 Q-13 -6 -20 0 M-1 1 Q-5 0 -12 5',null,'#c8ffff',2);
  });
  const whisker = layer(156,70,({path,grad}) => {
    const curve = 'M-71 -4 Q-35 16 -20 -1 C6 -31 32 17 55 -2 Q75 -20 64 -26 Q86 -25 67 -2 C39 33 12 -16 -16 7 Q-37 25 -71 -4Z';
    path(curve,grad(-23,17,['#ffffff','#ffe775','#ffaa19']),brass,1.5);
    path('M-48 7 Q-34 15 -19 2 C3 -22 25 7 48 4',null,white,1.7);
  });
  const hedge = layer(176,152,({path,grad,sun,spark}) => {
    path('M-56 0 Q-68 -37 -41 -35 L-49 -62 Q-20 -53 -11 -37 Q-17 -56 8 -71 L8 -56 Q29 -64 42 -69 Q42 -53 29 -43 Q55 -53 78 -41 Q62 -35 55 -16 L82 -21 Q84 -4 62 13 L81 21 Q69 38 39 36 L49 50 Q26 56 11 49 L5 67 L-22 48 L-43 60 L-48 42 L-60 44Z',sun(12,-28,94,pearl),ink,3.2);
    path('M-22 -22 Q-4 -50 22 -56 L14 -40 Q33 -51 59 -42 L40 -27 Q64 -25 75 -13 Q56 3 45 -2 L60 16 Q41 22 26 16 L34 39 Q6 42 -6 32Z',grad(-55,43,sky));
    path('M11 -21 Q32 -46 45 -39 Q25 -28 23 -17 Q47 -18 61 -8 Q41 0 30 2 L43 7 Q32 20 11 9Z',grad(-42,20,pearl));
    path('M-30 -44 Q-50 -49 -47 -69 Q-31 -58 -20 -55 L-18 -67 Q-5 -51 -18 -36Z',grad(-68,-36,gold),brass,2);
    path('M0 -32 Q23 -49 24 -68 L30 -59 L57 -71 L50 -57 L65 -60 Q52 -41 32 -43 L22 -24Z',grad(-70,-27,gold),brass,2.4);
    path('M10 -34 Q24 -45 28 -55 L47 -62 M32 -49 Q45 -47 53 -53',null,'#fffcb9',3.1);
    spark(28,-54,5);
  });
  const snout = layer(158,128,({path,grad,sun,spark,eye,oval,gem}) => {
    path('M-62 -4 Q-51 -37 -17 -38 Q-1 -45 21 -26 L39 -29 L33 -18 L58 -22 L44 -3 L60 -8 Q48 17 24 17 L37 32 L12 29 L-5 48 L-41 52 L-54 39Z',sun(-19,-24,82,sky),ink,2.6);
    path('M16 -19 Q45 -38 60 -29 Q55 -22 41 -16 Q49 -15 55 -11 Q39 -1 20 -3Z',grad(-33,-1,lagoon),ink,2.1);
    path('M21 -13 L46 -23 L36 -13Z','#c9ffff');
    path('M-58 7 Q-41 24 -14 12 L9 3 L24 4 L17 11 L40 4 Q39 13 24 19 L34 23 L12 26 L10 40 L0 34 Q-15 52 -38 46Z',grad(6,51,pearl),ink,1.9);
    eye(-50,-5,8.7,fur,-.15);
    eye(-6,-6,13.4,fur,.23);
    path('M-65 -23 Q-53 -28 -39 -8 Q-57 -8 -65 -23 M-23 -10 Q-3 -39 28 -32 L19 -24 L29 -24 Q0 -9 -23 -10Z',grad(-33,-9,pearl),ink,2.2);
    path('M-47 -36 L-36 -43 L-31 -56 L-26 -44 L-8 -51 Q-13 -36 -30 -21Z',grad(-55,-24,gold),brass,2);
    gem(-31,-36,7,sky);
    path('M-61 17 Q-46 1 -28 10 C-7 26 3 16 9 14 Q-5 32 -31 42 Q-53 45 -60 36 L-61 27Z',grad(11,39,['#411337','#921f53','#f55a69']),ink,2);
    path('M-32 19 L-28 35 L-19 22 L-10 30 L-5 20Z',white,ink,1.6);
    path('M-75 10 C-74 1 -57 -5 -42 0 Q-31 5 -25 9 Q-13 17 1 11 Q-6 24 -22 20 Q-29 29 -53 25 Q-76 26 -75 10Z',grad(1,27,pearl),ink,2.4);
    path('M-59 14 Q-54 4 -46 11 L-49 15Z M-69 13 Q-70 7 -64 10 L-63 15Z',ink);
    oval(-59,5,6.8,2.2,white);
    spark(-34,-39,4.6);
  });
  const chin = layer(144,116,({path,grad}) => {
    path('M-61 26 Q-38 43 -11 26 L0 25 Q-7 43 -22 44 L-19 51 Q-40 55 -53 45 L-58 53 Q-67 46 -61 26Z',grad(25,55,pearl),ink,2.2);
    path('M-56 34 Q-41 47 -21 38 Q-33 50 -53 40Z','#65b7ea');
  });
  const orb = layer(84,84,({oval,spark,grad,sun}) => {
    oval(0,0,41,41,sun(0,0,41,['#fffebb','#fff66178','#71faff00']));
    oval(0,0,18,18,sun(-6,-10,30,['#fffed4','#43f7ff','#145ed6','#211379']),ink,2);
    oval(0,0,15,15,null,'#d2ffff',1.4);
    spark(0,0,14,grad(-11,13,gold),brass,.1);
    spark(0,0,8,'#fffdeb');
    oval(-8,-9,5,3,white,null,0,-.52);
    spark(10,10,5);
  });
  function dragon(c,a) {
    const {m,beat,t,wind,hit} = a;
    const dive = m.skill === 'eclipse' ? hit : 0, nova = m.skill === 'nova' ? hit : 0;
    const cast = hit - dive - nova;
    zodiac(c,3,-6,t*.26+.2*wind-.4*hit-.8*nova,.95+.08*wind+.15*nova-.1*dive);
    c.save();
    c.translate(1,beat*4-3*wind+6*nova);
    c.rotate(-.06+.06*sin(2.4*t)-.25*dive);
    plume(c,64,-3+beat*5,.13*sin(3*t)+.2*wind-.21*dive,.94);
    coil(c,5,9,.03*sin(t*3));
    claw(c,-47-9*cast,34-10*wind+4*beat+9*nova,.35+wind*.3,.72);
    c.save();
    c.translate(-20+4*wind-7*hit,-25+beat*1.5+7*wind-6*cast);
    c.rotate(-.12*wind+.16*cast-.13*dive-.13*nova);
    hedge(c,1,1,.045*sin(3*t)+.15*wind,.96);
    snout(c,0,-2);
    // 星龙上下颚较长，围绕嘴角打开下颚，保持鼻尖和胡须的位置。
    c.save();
    c.translate(0,23);
    c.rotate(-.145*a.mouth);
    chin(c,0,-25);
    c.restore();
    whisker(c,17,18+beat*2,.04*sin(4*t)+.08*wind,.92,.87);
    whisker(c,-78,7,-.33-.09*beat,-.22,.76);
    c.restore();
    claw(c,13-19*cast,42-6*beat-13*wind+8*nova,.06-.25*wind+.32*cast);
    const x=-43-21*cast+10*dive, y=52+5*sin(3.3*t)-11*wind-19*cast+7*nova;
    orb(c,x,y,.15*sin(4*t)+hit*.8,1+.27*wind+.32*nova);
    if (wind) shimmer(c,x,y,t,.81*wind);
    c.restore();
  }

  function draw(c,m,time,reduced) {
    const t = reduced ? 0 : time, p = m.progress || 0;
    const wind = reduced ? 0 : m.phase === 'warn' ? p*p*(3-2*p) :
      m.phase === 'attack' ? max(0,1-p*3.4)**2 : 0;
    const hit = !reduced && m.phase === 'attack' ? sin(PI*p) : 0;
    const beat = sin(t*3.6), step = m.phase === 'patrol' ? sin(7*t) : 0;
    const mouth = reduced || !Number.isFinite(m.mouth) ? 0 : Math.min(1,max(0,m.mouth));
    const pose = { t, beat, step, m, wind, hit, mouth };
    if (m.chief === 'sphinx') lion(c,pose);
    else if (m.chief === 'jelly') jelly(c,pose);
    else if (m.chief === 'comet') dragon(c,pose);
  }
  window.StarArt = { draw };
})();
