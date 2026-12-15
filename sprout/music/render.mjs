// 从项目根目录用 node sprout/music/render.mjs 生成游戏循环与独立试听版。只依赖 Node 和 ffmpeg。
// 乐器由振荡器、噪声和包络合成。相同乐谱每次渲染得到相同的波形。
import { arrange, seconds, eighth } from './score.mjs';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const R=44100, pre=4, tail=4, total=(pre+seconds+tail)*R;
const L=new Float32Array(total), Right=new Float32Array(total), room=new Float32Array(total);
const table=Float64Array.from({length:65536},(_,i)=>Math.sin(i*Math.PI/32768));
const sin=phase=>table[(phase*65536)&65535];
const {exp,min,max}=Math;
const env=(t,d,a,r)=>min(1,t/a)*exp(-max(0,t-d)/r);
const settings = {
  // 声音衰减时间、房间反射比例
  pipe:[.28,.38], reed:[.34,.42], bar:[.5,.29], bell:[1.7,.56], keys:[.64,.36],
  pluck:[.22,.23], bass:[.24,.05], strings:[.85,.54], kick:[.11,.018],
  clap:[.1,.32], sand:[0,.11], wood:[.08,.26], rim:[.14,.2], tom:[.25,.11], air:[.5,.47],
};
function voice({voice:type,n,start,len:d,amp,pan,seed}) {
  const pitch=440*2**((n-69)/12);
  const [release,send]=settings[type],length=Math.floor(R*(release+d));
  const startFrame=Math.round(R*(start+pre));
  const l=amp*Math.sqrt(1-pan),r=amp*Math.sqrt(1+pan);
  let x=0,z=0,p=0;
  for (let j=0;j<length;j++) {
    const i=startFrame+j;
    const t=j/R, u=t*pitch;
    const noise=(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1;
    x+=.32*(noise-x);
    z+=.11*(x-z);
    let y=0;
    switch(type) {
      case 'pipe': {
        // 短笛的气流声、略向上滑入的起音，长音才逐渐产生颤音。
        const vib=min(1,t*5.8);
        p+=pitch/R*(1-.025*exp(-t*61)+.0047*vib*sin(t*5.38)+z*.005);
        const a=env(t,d,.027,.038);
        y=a*(.85+.15*exp(-t*9)+.037*sin(t*5.36))*
          (sin(p)+.145*sin(2*p+.05)+.066*sin(3*p+.24)+.027*sin(4*p)+.014*sin(5*p));
        y+=(.22*exp(-t*24)+.068)*a*(x-z);
        break;
      }
      case 'reed':
        p+=pitch/R*(1+.0038*sin(t*5.8));
        y=env(t,d,.046,.044)*(.72*sin(p)+.144*sin(2*p)+.206*sin(3*p)+.063*sin(5*p)+.17*sin(.996*u));
        break;
      case 'strings':
        y=env(t,d,.16,.145)*(.48*sin(u*.996)+.46*sin(u*1.006+.24)+.23*sin(u*2.005)+.11*sin(2.98*u));
        break;
      case 'bar':
        y=env(t,d,.0035,.068)*(.96*sin(u+.033*exp(-t*40))*exp(-t*5.1)+
          .32*sin(u*3.994)*exp(-t*25)+.11*sin(u*8.93)*exp(-t*51)+.19*z*exp(-t*89));
        break;
      case 'bell':
        y=env(t,d,.006,.3)*(sin(u)*exp(-t*2.64)+.28*sin(2.76*u)*exp(-t*6)+.105*sin(u*5.41)*exp(-t*11));
        break;
      case 'keys':
        y=env(t,d,.009,.094)*exp(-t*2.65)*(.7*sin(u)+.35*sin(u*1.0031)+.18*sin(2.0007*u)+.06*sin(u*3.02));
        break;
      case 'pluck': {
        // 木吉他的拨弦噪声和高泛音比琴箱的共鸣更早消失。
        const a=env(t,d,.0028,.031);
        p=u+.018*(1-exp(-t*106));
        y=a*(.83*sin(p)*exp(-4.8*t)+.43*sin(2.001*p)*exp(-7*t)+.21*sin(3.003*p)*exp(-9*t)
          +.25*sin(4.007*p)*exp(-17*t)+.122*sin(5.01*p)*exp(-15*t)
          +.07*sin(7.01*p)*exp(-30*t)+.048*sin(9.02*p)*exp(-33*t)+.35*(x-z)*exp(-95*t));
        break;
      }
      case 'bass':
        p=u+.021*(1-exp(-t*141));
        y=env(t,d,.009,.03)*(.82*sin(p)*exp(-1.95*t)+.42*sin(p*2)*exp(-3.1*t)
          +.147*sin(p*3+.31)*exp(-6.3*t)+.09*sin(u*4.01)*exp(-10*t)+.1*z*exp(-33*t));
        break;
      case 'kick':
        p=55*t+1.46*(1-exp(-50*t));
        y=env(t,d,.002,.02)*((sin(p)+.16*sin(2*p))*exp(-17*t)+.32*x*exp(-148*t));
        break;
      case 'rim':
        y=env(t,d,.001,.018)*((sin(202*t)+.23*sin(331*t))*exp(-29*t)+(x-z)*1.45*exp(-23*t));
        break;
      case 'wood':
        y=(sin(897*t)+.45*sin(1252*t)+x)*exp(-47*t);
        break;
      case 'clap': {
        const flam=t<.027?exp(-270*(t%.009)):exp(-28*(t-.027));
        y=(x-z)*1.72*flam;
        break;
      }
      case 'tom':
        p=u+1.05*(1-exp(-27*t));
        y=(sin(p)+.33*sin(1.51*p)+.24*x)*exp(-14*t);
        break;
      case 'sand':
        y=(noise-x)*min(1,t*225)*exp(-48*t);
        break;
      case 'air':
        y=env(t,.04,.013,.167)*(noise-x)*(.8+.2*sin(t*21));
        break;
    }
    if (i<0 || i>=total) continue;
    y*=min(1,(length-j)/154,j/24);
    L[i]+=y*l; Right[i]+=y*r; room[i]+=y*amp*send;
  }
}

const score=arrange();
// 保护区给过门尾音和空间反射预热，MP3 解码器的首尾填充不会落入循环内部。
for(const ev of score) {
  if (ev.start>seconds-pre-2) voice({...ev,start:ev.start-seconds});
  voice(ev);
}
// 独立欣赏版有单独的收尾，最后用六个音符摘星星。
for(const [j,n] of [43,55,59,62,67,71].entries())
  voice({voice:j?'pluck':'bass',n,start:seconds+j*.013,len:1.4,amp:j ? 0.115 : 0.236,pan:0,seed:166});
for(const [j,n] of [67,71,74,79,83,86].entries())
  voice({voice:j<3?'bar':'bell',n,start:seconds+j*eighth*.58,len:1.62,amp:.18-j*.017,pan:j*.1-.25,seed:66});

// 四个长度互质的延迟线，用正交矩阵反馈，模拟小木屋。左右声道另有短促的早反射。
const tank=[1499,1877,2081,2371].map(length=>new Float32Array(length));
const wet=new Float64Array(4);
let envelope=0;
const signal=new Float32Array(2*total);
for(let i=0;i<total;i++) {
  for(let k=0;k<4;k++) wet[k]+=.56*(tank[k][i%tank[k].length]-wet[k]);
  const [a,b,c,d]=wet;
  const send=i>=725?room[i-725]:0;
  tank[0][i%1499]=send+.343*(a+b+c+d);
  tank[1][i%1877]=send+.333*(a-b+c-d);
  tank[2][i%2081]=send+.31*(a+b-c-d);
  tank[3][i%2371]=send+.294*(a-b-c+d);
  const l=L[i]+(a+c)*.183+(room[i-513]||0)*.19+(room[i-15349]||0)*.115;
  const r=Right[i]+(b-d)*.18+(room[i-807]||0)*.2+(room[i-16004]||0)*.109;
  envelope=max(Math.abs(l),Math.abs(r),envelope*.99974);
  const scale=1.28/(1+max(0,envelope-.42)*.88);
  signal[i*2]=Math.tanh(l*scale);
  signal[i*2+1]=Math.tanh(r*scale);
}
const start=pre*R*2,end=start+seconds*R*2;
const body=signal.subarray(start,end);
const guard=R*2;
const loop=new Float32Array(end-start+2*guard);
loop.set(body.slice(-guard));loop.set(body,guard);loop.set(body.subarray(0,guard),end-start+guard);
// 两个混响尾音之间平滑过渡。
for(let i=0;i<256;i++){
  const k=guard+end-start-256+i;
  loop[k]+=(body[i%2]-loop[k])*Math.pow(i/256,4);
  loop[k-body.length]=loop[k];
}
const album=signal.slice(start);
for(let i=0;i<720;i++)album[i]*=i/720;
for(let i=0;i<R;i++)album[album.length-i-1]*=i/R;
const dir=mkdtempSync(join(tmpdir(),'liuliu-song-'));
const raw=join(dir,'mix.raw');
try {
  function exportMp3(samples,target,rate,bitrate) {
    writeFileSync(raw,Buffer.from(samples.buffer,samples.byteOffset,samples.byteLength));
    execFileSync('ffmpeg',['-loglevel','error','-y','-f','f32le','-ar',String(R),'-ac','2','-i',raw,
      '-af','volume=-1.2dB','-ar',String(rate),'-c:a','libmp3lame','-b:a',bitrate,'-write_xing','1',
      '-metadata','title=六六，出发啦！','-metadata','album=星芽奇旅 · 九岛机关冒险',
      fileURLToPath(new URL(target,import.meta.url))]);
  }
  exportMp3(loop,'../assets/sunrun.mp3',32000,'112k');
  exportMp3(album,'../../六六，出发啦！.mp3',44100,'192k');
} finally {rmSync(dir,{force:true,recursive:true});}
