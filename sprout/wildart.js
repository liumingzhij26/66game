// 岛屿首领的关节动画。面朝左，脚底 y=86。只读战斗时钟，镜像、命中和飞行物交给场地。
(() => {
  'use strict';
  const { sin, cos, PI, max, min } = Math;
  const paths = new Map();
  const ink = '#341934', umber = '#763123', milk = '#fff9db', night = '#210f2c',
    gold = ['#fffdbc','#ffe051','#ff960c','#db5218'],
    jade = ['#dcff84','#82d939','#149b49','#096852'],
    ice = ['#fff','#bcfdff','#43c8fa','#6468db'],
    sky = ['#ddffff','#6addfe','#2072d7','#3e339a'],
    cream = ['#fffff9','#fff4c2','#ffba69'],
    mane = ['#ffc768','#ff7026','#e82120','#9a1634'],
    metal = ['#b6adcf','#6a587c','#382a50','#211937'];
  const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x*x*(3-2*x);
  // 路径常量共享，尺寸变化、呼吸和旋转使用局部坐标，以免逐帧创建路径。
  function brush(c,mouth) {
    function path(d, fill, stroke, width=3) {
      let shape = paths.get(d);
      if (!shape) paths.set(d, shape = new Path2D(d));
      if (fill) { c.fillStyle = fill; c.fill(shape); }
      if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(shape); }
    }
    const line = (d, stroke=ink, width=3) => path(d, null, stroke, width);
    function oval(x,y,rx,ry,fill,stroke,width=3,angle=0) {
      c.beginPath();
      c.ellipse(x,y,rx,ry,angle,0,2*PI);
      c.fillStyle = fill; c.fill();
      if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
    }
    function at(x,y,angle,fn,s=1,v=s) {
      c.save(); c.translate(x,y); c.rotate(angle); c.scale(s,v); fn(); c.restore();
    }
    function grad(g, colors) {
      colors.forEach((color,i) => g.addColorStop(i/(colors.length-1),color));
      return g;
    }
    const band = (a,b,k) => grad(c.createLinearGradient(-4,a,4,b),k);
    const round = (x,y,r,k) => grad(c.createRadialGradient(x,y,1,x,y,r),k);
    const glint = (x,y,r) => at(x,y,.25,() =>
      path('M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10','#fff'),r/10);
    function gem(x,y,size,color=sky) {
      at(x,y,0,()=>{
        path('M-12 0L0-15 12 0 0 15Z',band(-14,14,gold),umber,2);
        path('M-8 0L0-10 8 0 0 10Z',band(-10,10,color),ink,1.5);
        path('M-7 0L0-9 0 1Z','#fff9ae9c');
        glint(-3,-4,4);
      },size);
    }
    function leaf(x,y,angle,s,colors=jade) {
      at(x,y,angle,()=>{
        path('M0 1Q-23-27 5-46Q24-19 0 1Z',band(-46,1,colors),'#134435',2.4);
        path('M0 1Q14-23 5-44Q8-25 0 1','#08593778');
        line('M0-2L4-36M2-16L-7-26','#ecff91',1.8);
        oval(-4,-29,2,4,'#fffab9',null,0,.59);
      },s);
    }
    function eye(x,y,size,color,side,look) {
      at(x,y,side*.04,()=>{
        if (look.blink) line('M-10 2Q0-5 10 2',night,4.5);
        else {
          oval(0,0,10.8,13.6,'#fff',ink,2.8);
          oval(-1.6,1,8.7,12,night);
          oval(-2,6.5,6.6,5.5,color);
          oval(-2,2,5.5,7.7,'#160d20');
          oval(-4.7,-4.4,3.65,4,'#fff');
          oval(1.8,5.2,1.65,1.65,'#fff');
        }
        at(0,-14.5+look.focus*3,side*(.05-look.focus*.19),()=>{
          path('M-13 2Q-4-7 14-3Q8 0 5 3L-9 7Q-14 8-13 2Z',ink,night,1.6);
        },side,1);
      },size);
    }
    function eyes(x,y,gap,size,color,look) {
      for(const side of [-1,1]) {
        eye(x+gap*side,y,side<0 ? .89*size : size,color,side,look);
        oval(x+side*(gap+7),y+11*size,7*size,3*size,'#ff616791');
      }
    }
    function smile(x,y,s,open) {
      // 已经张嘴的出招表情只拉长下腭，平时从微笑逐渐张开。唇形沿头像的局部坐标移动。
      if (mouth && !open) {
        at(x,y,0,()=>{
          path('M-16-3Q-8 0 0-1Q9 1 16-3C14 17-13 17-16-3Z','#66152d',ink,2.5);
          path('M-10 6Q0-1 10 6Q0 15-10 6Z','#ff7481');
          path('M-12-1L-8 4-5 0M5 0L9 4 12-1',milk,milk,.8);
        },s*(.92-.13*mouth),s*(.16+1.04*mouth));
        return;
      }
      at(x,y,0,()=>{
        if (open) {
          path('M-16-5Q-3 0 17-6C15 16-9 19-16-5Z','#751234',ink,2.4);
          path('M-8 6Q-1-1 9 5Q4 13-8 6','#ff6f82');
          path('M-12-3L-8 3-5-2M6-2L10 3 14-4',milk,milk,1);
        } else {
          line('M-14-2Q-6 5 0-1Q8 6 16-3',ink,2.8);
          path('M7 2L10 8 14 0',milk,ink,1.5);
        }
      },s*(1-.18*mouth),s*(1+.35*mouth));
    }
    function paw(x,y,angle,s,k,claws=false) {
      at(x,y,angle,()=>{
        oval(0,0,20,16,round(-7,-9,25,k),ink,3);
        line('M-9 13L-8 8M0 15L1 9',ink,2.2);
        if (claws) for (let i=0;i<3;i++) at(-14+i*11,i===1?10:8,0,()=>
          path('M-4-1Q0-8 4-1L-4 7Z',milk,ink,1.8));
        oval(-8,-9,6,2.3,'#fffccb9a',null,0,-.38);
      },s);
    }
    return { path,line,oval,at,band,round,glint,gem,leaf,eyes,smile,paw };
  }

  // 岩甲缝里长出小叶。投石时将近侧手臂从肩后甩出，跺地时先抬脚再沉下双拳。
  function ape(b,a) {
    const { path,line,oval,at,band,round,glint,gem,leaf,eyes,smile,paw } = b;
    const { wind,hit,beat,skill } = a, rock = skill==='stone';
    const stone = ['#accccd','#6b8693','#45536a','#29314a'];
    function fist() {
      path('M-34-3L-27-24-11-32 12-30 30-16 34 8 25 24 3 32-22 25-35 10Z',
        band(-31,29,stone),ink,3.8);
      path('M-33-3L-26-22-9-30 12-28 22-18 1-22-16-15-28 0Z','#d2f4e7');
      path('M-29 14L-11 4 8 9 23-9 29 6 23 21 4 29-16 24Z','#22355299');
      line('M-14-16L-8-3-14 6-9 25M5-19L12-4 7 10 11 26','#24324c',2.8);
      line('M-8-3L-14 6-11 15M12-4L7 10','#93ff8a',2.2);
      oval(-23,-11,4,2.3,'#fff',null,0,-.6);
      leaf(21,-17,.63,.5); leaf(20,-15,-.38,.37);
    }
    const raise = rock ? 0 : wind*28;
    paw(-28,69-raise,-.13-raise/82,1.13,stone);
    paw(32,68,0,1.16,stone);
    at(-59-(rock?11*hit:0),23-raise*.75+hit*(rock?-22:17)-(rock?44*wind:0),-.13-.46*wind,fist,.88);
    path('M-49-14Q-62-29-79-25Q-64-62-22-59Q50-85 79-28L71-27 86-8 74-9Q68 50 44 65L31 53 17 67 6 58-13 68-23 55Q-62 54-49-14Z',
      round(-16,-54,110,jade),ink,4);
    path('M-44 0Q-35-15 1-15Q45-12 40 19Q34 57-1 60Q-47 52-44 0Z',band(0,63,stone),ink);
    path('M-34 14L-3 26 24 10 19 32-5 46-31 34Z','#a9c8bd');
    gem(-4,35,1.05,jade);
    at(-12,-31+beat*2,-.07*hit,()=>{
      for(const i of [-1,1]) {
        oval(i*48,-2,14,15,band(-20,12,jade),ink);
        oval(i*48,0,8,9,'#d6854c',umber,2);
      }
      path('M-46-7Q-53-26-41-35L-49-40Q-30-56-12-50L3-61 7-54Q43-59 55-30L47-30 57-11 49-10Q43 35 3 37Q-57 38-46-7Z',
        round(-17,-45,81,jade),ink,3.8);
      path('M2-35Q17-45 32-37L27-36Q41-31 44-17L32-26 25-22 14-29Z','#408333');
      path('M-31-39Q-15-50 0-43L-7-35-15-37-28-30-25-36Z','#efff89');
      oval(36,-6,3,2,'#9ede4a'); oval(42,-2,2,1.8,'#cae852');
      leaf(-2,-46,.62+.08*beat,.76); leaf(0,-46,-.95,.7);
      path('M-41-9Q-39-35-7-22Q29-38 33-8Q39 34-9 31Q-50 28-41-9Z',
        round(-16,-11,48,['#ffea9a','#ffbe5f','#da7337']),umber,2.4);
      eyes(-7,-6,19,1.05,'#7be850',a);
      oval(-11,18+2*a.mouth,32,18+2*a.mouth,band(0,37,cream),umber,2.4);
      oval(-12,7,13,7,ink);
      oval(-17,7,2.6,3,night); oval(-8,7,2.6,3,night);
      oval(-12,3,6,1.3,'#946467');
      smile(-11,21,1.03,a.open);
    });
    if (rock && wind && a.held) at(-66,-64+12*(1-wind),-.21,()=>{
      path('M-20-7L-9-19 10-15 21-6 18 9 3 20-12 16-22 8Z',
        band(-18,20,['#ffdea5','#ba7a51','#8c5039','#553448']),ink);
      path('M-18-5L-9-17 7-14 13-9-6-9-17 4Z','#fff2c9');
      path('M-5-6L11-4 15 5-1 14-12 8Z','#ffd79463');
      glint(-10,-10,5);
    },ease(wind*3));
    at(57+wind*7-(rock?hit*37:0),14+beat*2-wind*(rock?9:23)+hit*24,.12+wind*.39-hit*.65,()=>{
      fist(); glint(16,-23,7);
    },1.09);
  }

  function grove(b,a) {
    const { path,line,oval,at,band,round,glint,leaf,eyes,smile } = b;
    const { beat,wind,hit }=a;
    const bark=['#ffde76','#ee9a38','#b15328','#753026'];
    const root=a.skill==='root';
    function frond() {
      path('M0 0Q20-46 86-20L73-14 81-11 47-6 42-17 38-5 23 0 18-9 16 2Z',
        band(-31,5,jade),'#174337',2.8);
      line('M1 0Q27-29 75-20','#eaff8b',2.5);
    }
    for(const side of [-1,1]) at(side*32,14-10*wind,side*(beat*.1-wind*.3+hit*.8),()=>{
      path('M3 7Q31 8 41-23L45-8 61-21Q63 18 15 35Z',band(-17,29,bark),ink,3.5);
      line('M38-3Q40 9 56 6M24 6Q26 19 39 22',umber,2.4);
      leaf(52,-10,.34,.65); leaf(53,-10,1.05,.49);
    },side,1);
    path('M-28-52L34-58Q27 27 65 57L81 72Q51 85 31 72L20 81-37 75-51 81-78 75Q-48 50-28-52Z',
      round(-26,-32,123,bark),ink,4);
    line('M-28-26Q0-15 33-33M-39 20Q-1 52 44 20M-53 48Q-22 64 60 51',umber,3);
    for(let i=-1;i<=1;i++) at(i*(35+12*(root?hit:0)),47+(i===0?10:2),i*(.37+(root ? .41*wind : 0)),()=>{
      path('M-17 3Q-12-10 7-5Q22 0 20 15L12 23 8 17Q1 32-34 23Q-16 15-17 3',
        band(-3,28,bark),ink);
      line('M-19 16Q-8 11-8 1M-3 18L1 12','#ffda6b');
    });
    at(-7,-2,0,()=>{
      path('M-30-12Q-37 13-21 24L-22 31-1 27 8 33 15 26Q36 21 28-20Q-8-9-30-12Z',
        band(-15,30,['#ffe990','#ffba48','#f58230']));
      eyes(0,0,16,.97,'#47eec3',a);
      smile(0,19,1.08,a.open);
    });
    at(2,-56+beat*3+wind*7-hit*6,(beat*.06+wind*.14-hit*.2),()=>{
      for (const i of [-1,1]) {
        at(0,0,-i*.31,frond,i*.89,.9);
        at(0,2,i*.36,frond,i*1.09,1.18);
        at(2,7,i*.96,frond,i*.91,1.04);
      }
      for (const x of [-28,29]) {
        if (x<0 && !root && a.active) continue;
        const lift=x<0 && !root?wind:0;
        at(x-11*lift,14-6*lift,.2,()=>{
          oval(0,0,19,20,round(-8,-9,28,bark),ink);
          for (const h of [-5,5]) oval(h,1,3,3.4,umber);
          oval(2,8,2.9,2.8,umber);
          oval(-7,-12,6,2.5,'#ffe789',null,0,-.4);
        });
      }
      // 珊瑚贝冠和珍珠。
      path('M-9 9Q-37-11-22-20Q-21-33-8-29Q3-42 12-29Q25-30 25-17Q36-9 8 10Z',
        band(-32,10,['#fff7da','#ff90a7','#ed345c']),ink);
      line('M-7 4L-21-18M-3 1L-8-27M5 2L12-26M8 4L23-16','#fff2c6',2.8);
      oval(0,8,12,12,round(-3,4,14,ice),ink,2.4); glint(-3,4,6);
    });
  }

  function lynx(b,a) {
    const { path,line,oval,at,band,round,glint,gem,eyes,smile,paw } = b;
    const { beat,wind,hit }=a, leap = a.skill==='pounce', spring=leap ? hit : 0;
    const coat=['#fff7a7','#ffc229','#ff871b','#d14121'];
    const magenta=['#ffb6ec','#ef2f97','#b81364','#761740'];
    function spot(x,y,s,angle) {
      at(x,y,angle,()=>{
        path('M-6 1Q-8-8 0-8Q9-7 6 3Q5 9-4 7Q-7 5-6 1',ink);
        oval(1,-1,3,3.8,'#da5a1f');
      },s);
    }
    function ribbon() {
      path('M0 0Q22-36 57-12Q78 0 95-23Q98-6 86 2L98 10Q77 23 54 10Q33-7 0 12Z',
        band(-23,17,magenta),ink,3.5);
      line('M11 1Q32-20 59-3Q77 8 90-3','#ffc23b',3.4);
    }
    function dagger() {
      path('M-5-11Q-11-31 0-53Q9-32 5-11Z',band(-53,-10,ice),ink,2.7);
      path('M0-49L4-16 0-24-4-16Z','#ffffff');
      path('M-3 9L-4-6-12-10-13-15Q0-11 13-15L11-10 4-6 2 9Z',band(-15,9,gold),ink,2.7);
      gem(0,-10,.46,magenta);
    }
    at(31,38,-.1+.14*beat+.24*wind,()=>{
      const tail='M0 0C52 31 73-3 51-42Q42-56 53-66';
      line(tail,ink,23); line(tail,band(-63,14,coat),16);
      line('M31 18L28 3M55 2L41-6M56-31L44-25',ink,6);
      line('M47-56Q48-61 53-66',ink,18);
      line('M45-53L46-58',milk,3);
    });
    for (const side of [1,-1]) {
      at(5+side*31+spring*28,51-24*spring,side*.17-spring*1.21,()=>{
        oval(0,0,20,23,band(-16,21,coat),ink);
        spot(6,-2,.83,.4);
        paw(-9,17,-.25,.96,coat,true);
      });
    }
    at(6,27,-.14+spring*.27,()=>{
      oval(0,0,39,41,round(-19,-23,69,coat),ink,3.8);
      oval(-8,3,23,37,band(-18,36,cream),umber,2.4);
      spot(23,-1,1,.26); spot(26,16,.64,.2);
    });
    at(18,4,-.6+.16*beat,ribbon,.95,.79);
    at(16,4,-.18+.21*beat,ribbon,.85,.74);
    at(-42-12*wind-21*hit,23+beat-27*wind,-.09+wind*.72+hit*1.12,()=>{
      oval(0,9,14,22,band(-2,31,coat),ink);
      if (a.skill==='knife' && a.held) {
        for (const dir of [-1,0,1]) at(-7,27,-1.09-wind*.4+dir*.48,dagger,.8);
      }
      paw(-6,29,-.38,1.04,coat,true);
    });
    at(-7,-31+beat*2+wind*5+spring*8,-.05-.16*spring,()=>{
      for (const side of [-1,1]) at(side*39,-25,.45*side,()=>{
        path('M-20 14C-27-22-8-33 16-35Q12-30 15-28L24-28Q12-18 17 9Z',
          band(-34,12,coat),ink,3.8);
        path('M-13 0Q-19-20 6-26Q2-17 9 0Z',band(-23,0,magenta),ink,2.3);
        path('M-15 0L-12-11-5-6-1-14 4-6 9-11 6 2Z',milk);
      },side,1);
      path('M-53-8Q-49-40-12-44L-19-52Q-4-54 8-46L23-51 21-43Q53-32 56-6L65-11 59 6 66 7Q60 18 49 21L54 23Q29 44-1 42Q-38 42-59 22L-53 20Q-65 10-66 3L-56 6Z',
        round(-17,-29,82,coat),ink,3.9);
      path('M-53 7Q-39 16-21 10L-8 4Q3 14 30 13L50 7 47 15 57 13Q35 41-3 39Q-40 38-54 17L-47 18Z',band(8,42,cream));
      spot(4,-31,.83,.3); spot(-14,-32,.73,.12); spot(41,-12,.9,.7);
      spot(49,1,.6,.55); spot(-44,-11,.71,-.23);
      line('M-49 12L-37 14M31 13L50 8M32 18L46 19',ink,3);
      eyes(-7,-3,22,1.11,'#18d1ce',a);
      path('M-17 8Q-11 5-1 8Q-6 20-11 17Z',ink);
      oval(-10,9.8,4,1.5,'#ff929e');
      smile(-9,23,.92,a.open || leap);
      // 耳后的双色羽饰和星扣。
      at(36,-28,.48+.08*beat,()=>{
        path('M0 5Q-19-13-5-40Q5-36 8-22L2-18 10-19Q12-5 0 5Z',
          band(-40,6,magenta),ink,2.4);
        line('M0 1L-4-33','#ffd535',1.8);
        gem(0,5,.97);
      });
    });
    path('M-39 4Q-12 15 27 2L24 18Q-9 28-38 16Z',
      band(2,23,['#93fffa','#12d3cc','#1388a8']),ink,3);
    gem(-11,17+9*a.mouth,1.02,magenta);
    at(36+wind*8-(leap?69:43)*hit,29-22*wind+hit*12+beat*3,.13+wind*.92+hit*.62,()=>{
      oval(0,-3,18,23,band(-21,15,coat),ink);
      spot(-7,-8,.65,.23);
      paw(-6,11,-.15,1.08,coat,true);
    });
  }

  function yak(b,a) {
    const { path,line,oval,at,band,round,glint,gem,eyes,smile,paw } = b;
    const { wind,hit,beat,skill } = a;
    const snow=['#fff','#edfcff','#b7d6ff','#898ede'];
    const blue=['#99ecff','#4667c3','#333270','#23183e'];
    const coral=['#fff69e','#ff5f48','#e6214c','#911b45'];
    function horn() {
      path('M-6 8C17 18 44 4 46-40Q29-18 5-26L-9-18Z',
        band(-34,14,ice),'#203878',3.5);
      path('M16-20Q27-19 40-31L23-12 26-17 10-14Z','#fff');
      path('M21-17Q27-7 19 3L34-10 31-12 40-25Z','#3077d5');
      path('M-2-26L9-26Q22-13 13 11L0 13Z',band(-26,13,gold),umber,2.5);
      glint(14,-15,5);
    }
    function maul() {
      line('M0-57L0 21',ink,15);
      line('M0-57L0 21','#ab5a3c',9);
      path('M-31-71L-19-81 19-81 31-71 31-44 20-35-21-35-31-43Z',
        band(-81,-35,sky),ink,3.5);
      path('M-31-71L-18-81 19-81 31-71 14-65-20-65Z','#ffffff9e');
      for(const i of [-1,1]) at(i*25,-58,0,()=>{
        path('M-4-24L11-22 11 22-4 24Z',band(-24,22,ice),'#203878',2.6);
        path('M-2-19L8-20-2 4Z',milk);
      },i,1);
      gem(0,-57,1.28,ice);
    }
    function pillar() {
      path('M-18 25L-21-60-23-81-8-101 0-92 11-106 24-83 17 24 0 31Z',
        band(-106,29,ice),'#172554',3.8);
      path('M-18-80L-9-96-4-86-8-63-11 16-15-22Z','#fff');
      path('M0-88L11-99 15-77 5-35Z','#c7fcff');
      path('M12-85L20-78 16 19 5 23Z','#397eda');
      path('M-24-48L-1-43 23-48 22-35 1-29-23-35ZM-21 8L0 13 20 8 19 17-1 23-21 18Z',
        band(-48,20,gold),umber,2.6);
      gem(0,-38,.97,sky); glint(-11,-78,7); glint(11,-23,4);
    }
    at(48,22,.26+wind*.4,()=>{
      path('M-7-8Q16 0 24 25L18 40 10 34 7 42-14 24Z',band(-11,44,snow),ink);
      paw(10,28,.55,1,blue);
    });
    for(const side of [-1,1]) paw(9+side*28,70,0,1.02,blue);
    path('M-31-16Q43-65 58 5L70 36 59 31 59 54 48 52 45 64 28 57 23 66 8 60-1 70-19 60-29 64-32 54-47 57-46 43-53 47Q-59 10-31-16Z',
      band(2,69,sky),ink,4);
    path('M-15 21Q5 15 21 26L33 48 21 46 23 56 5 51-8 61-24 48-32 50Z',
      band(17,61,snow),'#2c4686',2.4);
    at(20,9,-.42+.09*beat,()=>{
      path('M0 3Q38-13 76 14L55 16 58 31Q22 13 0 22Z',
        band(-2,31,coral),ink);
      line('M47 6L39 22M54 8L46 24','#ffd651',3.5);
    });
    path('M-44 4Q-2 26 45 6L38 28Q-7 46-46 21Z',band(4,36,coral),ink);
    gem(-8,28,1.04);
    at(1,-29+2*beat-6*wind+6*hit,.025+hit*-.17,()=>{
      for(const side of [-1,1]) {
        at(side*44,-21,side*-.09,horn,side,1);
        oval(side*51,-4,16,9,band(-15,6,blue),ink,3.1,side*-.34);
      }
      path('M-50-21Q-58-36-40-44L-48-51-22-51Q-17-65 10-69L7-59Q37-63 53-39L48-40Q63-21 54-5L64 8 55 9 59 23 46 21 39 36 29 33 19 47 10 39-8 50-22 39-30 42-44 29-55 29-52 16-64 17-56 3-63 1Z',
        round(-17,-44,96,snow),ink,4);
      oval(-5,5,43,35,band(-32,43,blue),'#25326a',2.6);
      eyes(-6,2,20,1.03,'#ffba36',a);
      path('M-47-14Q-50-42-19-45Q13-56 38-35L50-15 31-19 36-8 17-15 10-5 0-16-13-6-11-17-25-12-22-22Z',
        band(-55,-8,snow),'#7a98d8',2.4);
      line('M-30-31Q-23-39-9-38M4-40L16-34','#fff',4.4);
      oval(-10,22+2*a.mouth,31,18+2*a.mouth,band(4,40,['#fff5df','#ffbba7','#ec6e87']),ink);
      oval(-22,18-2*a.mouth,4,5,'#823350'); oval(0,18-2*a.mouth,4.2,5.2,'#823350');
      smile(-11,29,.81,a.open);
      glint(34,-30,7);
    });
    at(-45-15*wind,40-36*wind+9*hit, -.46+wind*.29-hit*1.14,()=>{
      oval(6,3,19,22,band(-15,23,snow),ink);
      at(-5,-1,0,skill==='pillar'? pillar : maul,skill==='pillar' ? .86 : .89);
      paw(-7,0,.27,1.04,blue);
    });
  }

  function shell(b,a) {
    const { path,line,oval,at,band,round,glint,gem,eyes,smile,paw } = b;
    const { wind,hit,beat,skill } = a;
    const sand=['#fff99c','#ffbd48','#ec7520','#ab3e26'];
    const copper=['#ffe17d','#de922f','#a34e1f','#653220'];
    const armor=['#e6fa68','#9dcd2f','#209876','#136558'];
    const roll=skill==='roll', shut=roll ? max(wind,hit) : 0;
    function plate() {
      path('M-27-45Q-6-77 21-63L37-32 23-17Q0-33-24-16L-35-26Z',
        band(-66,-17,armor),ink,3.5);
      path('M-30-36L-22-46-11-41 3-53 19-44 25-50 32-37 21-30 4-41-12-29Z',
        band(-54,-30,gold),umber,2.3);
      line('M-19-47Q-5-64 13-59','#f9ffb1',4);
    }
    function trap() {
      path('M-20 8L-20-21Q1-42 20-21L20 8Z',band(-30,10,metal),ink);
      line('M-11-26L-11 7M0-29L0 6M11-26L11 6',ink,8);
      line('M-11-26L-11 7M0-29L0 6M11-26L11 6',band(-30,6,gold),4);
      path('M-23 1L23 1 23 11-23 11ZM-21-24L21-24 21-18-21-18Z',band(-23,10,gold),ink,2.5);
      gem(0,4,.64,jade);
    }
    // 六片弧形甲沿同一方向闭合，转速由冲撞进度决定。
    function curl(fold) {
      at(0,6,a.reduced || !a.active ? 0 : -4*PI*ease(a.p),()=>{
        oval(0,0,75,75,round(-21,-31,99,copper),ink,4);
        for(let j=0;j<6;j++) at(0,0,PI/3*j,plate,1.19);
        oval(0,0,32,32,band(-32,32,gold),ink,3.5);
        oval(0,0,24,24,round(-7,-15,41,armor),ink);
        gem(0,0,1.32,sky);
      },fold);
    }
    const fold = !roll ? 0 : a.active ? (a.reduced ? 1 : ease((1-a.p)/.18)) : ease((wind-.58)/.3);
    if (fold===1) return curl(1);
    at(43,38,-.26+beat*.11+wind*.52,()=>{
      path('M-15-17Q27 5 54-37Q59 15 12 23L-10 18Z',band(-24,22,sand),ink,3.8);
      line('M14-7L24 17M27-10L37 8M41-19L49-11',umber,3.4);
    });
    paw(24,69-22*shut,.05,1.17,sand,true);
    paw(-29,69-23*shut,-.13,1.08,sand,true);
    at(17,-2+8*shut,.12+shut*.31,()=>{
      oval(0,0,65,70,round(-25,-44,113,copper),ink,4.1);
      for(let i=0;i<4;i++) at(0,0,-.63+i*.92,plate,1.13);
      oval(5,-1,21,27,round(5,-16,38,armor),ink,3.2);
      gem(10,0,1.14);
    });
    path('M-39-20C-19-40 28 4 26 41Q31 69-10 66Q-53 63-54 33Z',
      band(6,66,cream),ink,3.7);
    line('M-50 38Q-20 52 19 32M-40 52Q-18 63 23 48','#d67830',2.4);
    paw(-50-7*hit,42-9*wind,-.16,1,sand,true);
    at(-25+11*shut,-11+beat*2+wind*15,-.07-.14*wind,()=>{
      for(const side of [-1,1]) at(side*30,-34,side*(.55+.39*wind),()=>{
        path('M-8 9Q-24-24 0-42Q23-32 10 7Z',band(-42,8,sand),ink,3.5);
        path('M-5 0Q-17-20 1-34Q13-15 5-5Z','#eb6260',umber,2.1);
      });
      path('M-46 8C-50-21-39-43-9-45C24-50 54-32 48 6C44 36 12 46-23 40L-42 32Z',
        round(-14,-21,65,sand),ink,3.8);
      path('M-47-7Q-37-50-5-51L6-61 19-53Q45-46 49-11L38-7 17-23 0-8-20-20Z',
        band(-55,-8,armor),ink,3.4);
      path('M-39-21L-23-33 0-26 22-38 41-21 18-26 0-13-22-25Z',
        band(-38,-13,gold),umber,2.1);
      gem(0,-34,1);
      eyes(-8,1,21,1.02,'#7eee46',a);
      path('M-7 9Q10 15 9 30Q-4 47-34 36L-61 22Q-41 10-7 9Z',
        band(9,37,cream),umber,2.4);
      oval(-55,20,12,9,band(11,28,metal),ink,2.6,-.16);
      oval(-58,16,5,2.4,'#fffee8');
      smile(-13,25,.88,a.open);
    });
    if (skill==='cage' && a.held && wind) at(-77,33-77*wind,wind*-.18,()=>{
      trap();
      paw(3,17,-.23,.83,sand,true);
    },ease(wind*3));
    at(23-10*hit,28-4*beat-16*wind,-.12+wind*.54-hit*.67,()=>{
      oval(6,3,15,21,band(-15,26,copper),ink);
      paw(0,16,0,1.02,sand,true);
    });
    if (fold) curl(fold);
  }

  // 炉火沿鬃毛向后飘。冲锋时收起锤子，肩膀下降，前后腿交替着地。
  function boar(b,a) {
    const { path,line,oval,at,band,round,glint,gem,eyes,smile,paw } = b;
    const { wind,hit,beat,skill } = a, charge=skill==='rush';
    const iron=['#9682a9','#574260','#372747','#1a152a'];
    const hot=['#fffac7','#fff15d','#ffa10e','#ed2429'];
    const run=charge && a.active && !a.reduced ? sin(a.p*PI*5) : 0;
    function rivet(x,y) {
      oval(x,y,4.3,4.3,band(y-4,y+4,gold),ink,1.9);
      oval(x-1,y-1.8,1.65,1.35,'#fff5dd');
    }
    function torch() {
      path('M-12 9Q-25-12-13-30L-8-21Q-2-29-4-52Q11-45 13-23L18-29Q25-6 13 8Z',
        band(-49,9,mane),ink,3);
      path('M-7 5Q-12-8-5-15L-3-9Q4-16 3-30Q17-7 6 6Z',band(-29,3,hot));
    }
    function hammer() {
      line('M0-45L0 14',ink,13); line('M0-40L0 14','#b54c27',7);
      path('M-25-56L-16-65 17-65 27-56 27-35 17-24-17-24-25-32Z',band(-65,-24,metal),ink,3.1);
      path('M-29-59L-17-65-16-25-27-29ZM29-59L17-65 16-25 27-29Z',band(-64,-25,mane),ink,2.7);
      line('M-22-55L-21-37M22-55L21-37','#ffbf15',3.2);
      path('M0-59L11-44 0-31-11-44Z',band(-58,-32,hot),ink,2.5);
      glint(-5,-48,6);
    }
    const swing=wind*.39-hit*1.02;
    for (const i of [-1,1]) {
      at(9+32*i,51,run*i*.94,()=>{
        oval(1,3,17,19,band(-12,24,mane),ink,3.4);
        paw(-4,22,-.14,.96,iron,true);
      });
    }
    at(3,11+wind*12+hit*6,-.09-(charge?hit*.34:0),()=>{
      for(let i=0;i<4;i++) at(37+i*6,-42+19*i,.85+i*.28+.12*beat,torch,1.09-i*.08);
      path('M-40-18Q-15-47 35-32Q70-30 66 7L61 28 47 23 52 39Q30 59-17 52Q-53 39-40-18Z',
        round(20,-21,84,mane),ink,3.7);
      path('M-40 1Q-21 21 23 4L35 6 30 27 21 38 12 32 5 43-8 32-16 36-19 23-31 27Z',
        band(0,44,metal),ink,3.3);
      gem(-5,26,1,hot);
      at(-14,-23+beat*2,hit*-.12,()=>{
        for(let i=-1;i<=1;i++) at(i*21,-41+7*i*i,i*.4+.16+beat*.05,torch,1.03-i*i*.25);
        for(const side of [-1,1]) at(side*33,-18,side*.92,()=>{
          path('M-17-1Q-14-27 4-40L15-28 8-2Z',band(-41,-3,mane),ink,3.6);
          path('M-8-6Q-5-19 2-29L9-7Z',ink);
        });
        // 铆钉面甲与两枚向外弯的牙。
        path('M-52-11L-40-32-13-42 4-50 30-41 50-21 55 11 44 32 19 43-20 42-50 26Z',
          round(-16,-27,71,metal),ink,4.1);
        path('M-42-29L-14-36 4-45 31-36 45-20 24-28 6-18-12-27Z',band(-45,-19,mane),ink,2.3);
        path('M-47-16L-37 2-18 15-35 20-48 10ZM44-10L32 3 4 15 34 21 49 11Z',
          band(-6,19,mane),ink,2.2);
        gem(1,-35,.82,hot);
        rivet(-40,-17); rivet(38,-18); rivet(43,10);
        eyes(-6,-1,20,1.11,'#ff7546',a);
        for(const side of [-1,1]) at(-7+side*21,24,.09*side,()=>{
          path('M-6 12C16 17 26-3 24-23Q17-5-2-6Z',band(-19,14,cream),ink,3);
        },side,1);
        // 猪面具的鼻盘挡住嘴巴，抬鼻的同时在獠牙之间露出下巴。
        if (a.mouth) {
          oval(-10,34,18,6+10*a.mouth,band(32,49,mane),ink,2.6);
          smile(-10,37-2*a.mouth,.81,false);
        }
        at(0,-6*a.mouth,0,()=>{
          oval(-10,22,26,17,band(6,38,mane),ink,3.6);
          oval(-11,21,20,11,band(10,31,['#ffce85','#ff7b47','#b82326']),umber,2.2);
          for(const x of [-18,-5]) {
            oval(x,21,4,6,ink); oval(x,18,2,1.4,'#844951');
          }
          line('M-23 14Q-16 10-11 12','#ffffae',2.5);
        });
        glint(32,-22,5);
      });
    });
    for(const i of [-1,1]) {
      at(charge ? 50*i+4 : i*(51+14*wind),charge ? 49 : 39-55*wind+14*hit,
        charge ? run*i*1.04 : i*(.55-swing),()=>{
          oval(0,6,18,21,band(-12,19,mane),ink);
          if (charge) paw(-4,19,-.16,1.04,metal,true);
          else {
            at(0,0,0,hammer,.85);
            paw(0,2,.24,1.02,mane);
            rivet(12,4);
          }
      });
    }
  }

  const painters={ ape,grove,lynx,yak,shell,boar };
  function draw(c,m,time,reduced=false) {
    const paint=painters[m.chief];
    if (!paint || typeof Path2D==='undefined') return;
    const t=reduced ? 0 : time, p=m.progress||0;
    const active=m.phase==='attack', ready=m.phase==='warn';
    // 锤子和脚在危险时刻触地，飞刀和石块在弹道开始时脱手。
    // 减弱动态时让每个阶段保留一个固定姿势，仍能分清蓄力和出手。
    const wind=ready ? (reduced ? .8 : ease(p)) : active && !reduced ? 1-ease(p/.27) : 0;
    const release=m.move==='throw';
    const apex=release ? .26 : .58;
    const hit=!active ? 0 : reduced ? 1 : p<apex ? ease(p/apex) : ease((1-p)/(1-apex));
    const beat=reduced ? 0 : sin(t*3.9);
    const focus=ready && !reduced ? p : active || ready ? 1 : 0;
    const held=ready || (!active && m.phase!=='rest');
    const blink=!reduced && !ready && !active && t%4.91>4.78;
    const open=active || (!reduced && ready && p>.84);
    const squish=wind*.067+hit*(release?-.045:.072)-beat*.014;
    c.save();
    c.lineCap=c.lineJoin='round';
    c.translate(0,86);
    c.scale(1+.48*squish,1-squish);
    c.translate(0,-86);
    // 接续半血战斗时尚未开始第一轮蓄力，也要拿出对应的装备。
    let skill=m.skill;
    if (!skill && m.hp*2<=m.maxHp) {
      if (m.chief==='yak') skill='pillar';
      if (m.chief==='boar') skill='rush';
    }
    const level=reduced || !Number.isFinite(m.mouth) ? 0 : min(1,max(0,m.mouth));
    const mouth=m.chief==='boar' ? Math.sqrt(level) : level;
    paint(brush(c,mouth),{ skill, active, reduced, hit, wind, beat, focus, held, blink, open, mouth, p });
    c.restore();
  }
  window.WildArt = Object.freeze({ draw });
})();
