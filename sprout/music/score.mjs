// 《六六，出发啦！》  G 大调，4/4。大写从 C4 起，小写从 C5 起，F 默认升。
// 每格是一个略带摇摆的八分音符，. 延音，- 留空给小芽应答。
export const bpm = 128;
export const eighth = 30 / bpm;
export const bars = 48;
const tune = [
  // A，开头两声同音叫「六六」。
  ['G',    'B B - G d . e .'],
  ['Df',   'd . . B A . - A'],
  ['Em',   'B B - G e . d .'],
  ['Bm',   'B . A . F . - D'],
  ['C',    'E G . A c . B .'],
  ['Gb',   'A G . E D . - G'],
  ['Am',   'A . c B A . G E'],
  ['D',    'F . A . d . - A'],
  // A'，向上多跳一级，然后从属七回到主和弦。
  ['G',    'B B - G d . e d'],
  ['Df',   'd . B A . . - G'],
  ['Em',   'B B - G e . f .'],
  ['G7d',  'g . d . B . - G'],
  ['C',    'c c - G e . d c'],
  ['Bm E7','B . A . G# . B .'],
  ['Am D', 'A c . A F . D .'],
  ['G',    'G . . . - - D G'],
  // B，风把星桥吹上云层。连奏的口风琴和短笛互相模仿。
  ['C',    'e . . d c . B c'],
  ['Bm',   'd . . B . - - d'],
  ['Am',   'c . E G A . B c'],
  ['G',    'B . A . G . - B'],
  ['Em',   'e . . B d . e f'],
  ['Bm',   'd . . A B . d .'],
  ['A7',   'c# . . B A . G E'],
  ['D4 D', 'G . A . F . - A'],
  // C，隔着山谷一问一答。第三小节的答案把旋律抬高。
  ['G',    'B B - G d . - -'],
  ['Gb',   '- - d e d . B G'],
  ['C',    'c c - G e . - -'],
  ['Cs',   '- - e g e . c# A'],
  ['Gd',   'd . - B . - G A'],
  ['Em',   'B d . e . - - B'],
  ['Am',   'A c . e d . c A'],
  ['D',    'F . A . d . - -'],
  // A 再现，低三度合奏，末句换成上行。
  ['G',    'B B - G d . e .'],
  ['Df',   'd . . B A . - A'],
  ['Em',   'B B - G e . d .'],
  ['Bm',   'B . A . F . - D'],
  ['C',    'E G . A c . B .'],
  ['Gb',   'A G . E D . B d'],
  ['Am',   'c . e d c . A G'],
  ['D',    'F A . c d . - A'],
  // 最后八小节。末拍是回到第一小节的弱起。
  ['G',    'B B - G d . e d'],
  ['Df',   'd . B A . - D G'],
  ['Em',   'B B - G e . f .'],
  ['G7d',  'g . d . B . - G'],
  ['C',    'c c - G e . d c'],
  ['Bm E7','B . A . G# . B .'],
  ['Am D', 'A c . A F . A F'],
  ['G',    'G . . . - - D G'],
];
const chords = {
  // 根音、交替低音、扫弦排列
  G:   [43,38,55,59,62,69],   Gb: [47,43,55,59,62,67],  Gd:[38,43,55,59,62,67],
  Df:  [42,38,54,57,62,69],   D: [38,45,54,57,60,62],   D4:[38,45,55,57,60,62],
  Em:  [40,47,55,59,62,64],   Bm:[35,42,54,57,59,62],
  C:   [36,43,55,60,64,67],   Am:[33,40,55,57,60,64],
  G7d: [38,43,53,55,59,62],   A7:[33,40,55,57,61,64],
  E7:  [40,47,56,59,62,64],   Cs:[37,43,55,58,61,64],
};
const key = n => ({C:60,D:62,E:64,F:66,G:67,A:69,B:71,c:72,d:74,e:76,f:78,g:79,a:81,b:83}[n[0]]) +
  Number(n.endsWith('#'));
const padHarmony = [55,57,59,60,62,64,66,67,69,71,72,74,76,78,79,81,83];
const third = n => n === 68 ? 64 : n === 73 ? 69 : padHarmony[padHarmony.indexOf(n)-2];
const down = n => n>76 ? .88 : 1;
function stamp(i) {
  const whole = Math.floor(i);
  return eighth * (whole + (whole%2 ? .105 : 0) + (i-whole)*(whole%2 ? .895 : 1.105));
}
export const seconds = bars * 8 * eighth;

export function arrange() {
  const events = [];
  let seed = 660066;
  const rand = () => (seed = seed*16807%2147483647)/2147483647;
  const add = (voice,n,at,len,amp,pan=0,feel=0) => {
    if (!Number.isFinite(n+len+amp)) throw new Error([voice,n,at,len].join(' '));
    const start = stamp(at) + feel + .006 * (rand()-.5);
    events.push({voice,n,start,len:stamp(at+len)-stamp(at),amp:amp*(.966+.068*rand()),pan,seed:Math.floor(rand()*1e8)});
  };
  function melody(row, t, play) {
    const notes=row.split(' ');
    if(notes.length!==8) throw Error(row);
    notes.forEach((n,i) => {
      if(n==='-' || n==='.') return;
      let j=i+1;
      while(notes[j]==='.') j++;
      play(key(n), t+i, j-i, i);
    });
  }
  for (let bar=0;bar<bars;bar++) {
    const [symbol,row] = tune[bar], t=bar*8, phase=bar%8, part=Math.floor(bar/8);
    const [first, next=first] = symbol.split(' ').map(k=>chords[k]);
    const flying = part===2, echo = part===3 && phase<4;
    const little = echo && phase%2===0;
    const last = bar===47, stop = last || bar===15 || bar===31;
    const strong = [1,4,5].includes(part), swell = flying && phase>=4;
    melody(row,t,(n,at,len,i) => {
      const punch = (i%4===0 ? 1.04 : i%2 ? .89 : 0.99) * down(n);
      const gate = len===1 ? .76 : len-.18;
      if (little || part===1 || (part===3 && phase===4)) {
        add('bar',n,at,len+.8,.265*punch,-.12);
        add('pipe',n,at,gate,.083*punch,.075,.013);
        if (i%4===0) add('bell',n+12,at,3.1,.034,.31,.02);
      } else {
        add('pipe',n,at,gate,.199*punch,echo ? .2 : 0.012);
        add('bar',n,at,1.25,.105*punch,-.14,.008);
        if ((part===0 && phase===0 && i<2) || ((part===4 || part===5) && !(i%2)))
          add('bell',n+12,at,2.45,.024*punch,.38,.01);
      }
      if (part===5 || (part===4 && phase<4) || (flying && i===0)) {
        const h = i===0 && [15,47].includes(bar) ? 62 : third(n);
        add('reed',h,at,gate,.074*punch,-.24,.014);
      }
    });
    // 留白处亮起几颗星星。
    const replies = {
      1:[[6,74],[7,78]],3:[[6,71],[7,74]],5:[[5,71],[6,74]],
      7:[[6,78],[7,81]],9:[[5,69],[6,74],[7,78]],11:[[6,74],[7,71]],
      15:[[3,67],[4,71],[5,74]],17:[[5,66],[6,69],[7,71]],
      19:[[5,62],[6,67],[7,71]],21:[[4,59],[5,62],[6,66],[7,69]],
      24:[[6,67],[7,71]],26:[[6,69],[7,72]],29:[[5,71],[6,74]],
      31:[[5,69],[6,72],[7,74]],33:[[6,69],[7,74]],35:[[5,66],[6,71],[7,74]],
      39:[[6,78],[7,81]],43:[[5,67],[6,71],[7,74]],47:[[3,74],[4,71],[5,67]],
    }[bar]||[];
    replies.forEach(([i,n],k)=>{
      add('bar',n,t+i,1.65,.126,.36,.016);
      if(!flying && !echo) add('bell',n+12,t+i,2.9,k===0 ? 0.042 : 0.03,.39,.021);
    });
    if([0,8,16,32,40].includes(bar)){
      [74,79,83].forEach((k,i)=>add('bell',k,t+i*.34,3.3,.04+i*.009,.46-.13*i));
      add('air',0,t,2.5,.069,.27);
    }
    // 飞行段留出低声部的呼吸，终段由弦乐托起。
    if (flying || part===5 || part===1 && phase===3 || part===4 && phase>3) {
      for(let i=0;i<2;i++){
        if(i && first===next) break;
        (i?next:first).slice(2,5).forEach((k,j)=>add('strings',k,t+4*i,first===next?7.8:3.85,
          (flying ? 0.046 : 0.033),[-.62,.54,.15][j]));
      }
    }
    // 木吉他交替上下扫弦。注意尾拍减弱，不遮住下一小节。
    const strokes = flying && !swell ? [[0,2.6,.5],[5,1.2,.55]]
      : echo ? [[2,.7,.72],[6,.7,.72]]
      : strong ? [[0,1.3,.46],[2,.88,.9],[3,.58,.32],[5,.85,.61],[6,.94,.94],[7,.63,.36]]
      : [[0,1.7,.52],[2,.87,.95],[5,.8,.53],[6,1.06,.92]];
    for (const [i,len,v] of strokes) {
      if (stop && i>=4) continue;
      const c=(i>=4?next:first).slice(2);
      if(i%2) c.reverse();
      c.forEach((k,j) => {
        add('pluck',k,t+i,len,.075*v*(.92+.12*rand()),-.43,j*.009+(i===2 ? 0.009 : 0));
        if(strong && i%2===0) add('pluck',k+(j===3?0:12),t+i,len*.81,.021*v,.55,.022+j*.007);
      });
    }
    // 右边的拨弦在左手扫弦间隙接拍。
    const arp=flying?[2,4,5,4,3,4,5,4]:echo?[0,0,0,0,0,0,0,0]:[0,4,0,3,5,0,0,4];
    arp.forEach((oct,i)=>{
      if (!oct || (stop && i>3)) return;
      const k=(i>3?next:first)[oct];
      add('keys',k+(flying||part===4?12:0),t+i,2.2,flying ? 0.088 : 0.065,.46,.012);
    });
    const bass=(i,n,d,v)=>add('bass',n,t+i,d,v,0,.004);
    bass(0,first[0],flying?3.45:2.75,.232);
    const second=first===next?first[1]:next[0];
    if(!stop) {
      bass(4,second,echo?1.6:2.3,.192);
      if (strong || phase%2===1 || swell) {
        const follow=chords[tune[(bar+1)%bars][0].split(' ')[0]][0];
        bass(7,follow>second?follow-1:follow+2,.69,.122);
      }
      if(strong && phase!==7) bass(3,first[0]+12,.73,.115);
    }
    const drum=(name,i,v,p=0,lag=0)=>add(name,0,t+i,1,v,p,lag);
    if(!echo || phase%2===0) drum('kick',0,.248);
    if(!echo && !stop && (!flying || swell)) drum('kick',4,.196);
    if(strong && phase%2===1 && !stop) drum('kick',3,.105);
    if(!echo && !stop && strong && phase%2===0) drum('kick',5.5,.087);
    for(const i of [2,6]){
      if (stop && i===6 && last) continue;
      if (echo || flying && !swell) drum('wood',i,.093,.21,.013);
      else {
        drum('rim',i,.111,.08,.011);
        drum('clap',i,strong ? 0.103 : 0.069,-.16,.015);
      }
    }
    for(let i=0;i<8;i++) {
      if((echo && i%2===0)||(stop&&i>4)) continue;
      drum('sand',i,(i%2 ? 0.037 : 0.016)*(flying ? 0.71 : 1),-.38,.004);
      if(strong && i%4===2) drum('sand',i,.043,.52,.018);
      if(strong && phase%4===2 && i%2===1) drum('sand',i+.48,.012,.49,.006);
    }
    if (phase===7 && !last) {
      [5,6,6.5,7,7.5].forEach((i,j)=>add('tom', [55,52,52,48,43][j],t+i,.98,
        (j===0 ? 0.082 : 0.088+j*.011)*(part===1 ? 0.72 : 1),.38-.16*j));
    }
  }
  return events;
}
