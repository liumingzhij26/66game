// 风起九岛。主线的机关印记决定远景，回访只记摆法，不写入答题和奖励。
(() => {
  'use strict';
  const {sin,cos,PI} = Math;
  const tau = 2 * PI;
  const names = ['风车送风','花篮招蜂','星桥加长','花田补水','糖果列车','六六星空','冰湖脚印','矿车换装','城堡晚安'];
  const tasks = [
    ['四架风车，每架送来 3 个桃子。12 个桃子还可以怎样分？','每盘 3 个','每盘 4 个','桃子'],
    ['把花拖到另一篮，看看 8 朵花能装几篮。','每篮 2 朵','每篮 4 朵','花朵'],
    ['每块桥板上有 3 颗星。加一块，会多几颗？','铺 4 块','再铺 1 块','星星'],
    ['一排有 4 朵花，哪一排还没浇够？','看一看','给它浇水','花朵'],
    ['每节车厢有 5 颗糖，换个地方把火车分开。','分成 2 + 3 节','分成 1 + 4 节','糖果'],
    ['每排 6 颗星，六六星藏起一排会怎样？','点亮六排','藏起一排','星星'],
    ['每排 7 块冰砖，两条路用的冰砖一样多吗？','走 5 + 3 排','走 7 + 1 排','冰砖'],
    ['有 24 颗宝石，换一辆小车要多跑几趟？','每车 8 颗','每车 6 颗','宝石'],
    ['每层有 9 盏灯。关掉两层，还有几盏亮着？','全点亮','关掉两层','灯光'],
  ];
  function layout(id,second) {
    const [size,count,cut] = [
      second ? [4,3] : [3,4], second ? [4,2] : [2,4], [3,second ? 5 : 4],
      [4,5], [5,5,second ? 1 : 2], [6,second ? 5 : 6], [7,8,second ? 7 : 5],
      second ? [6,4] : [8,3], [9,second ? 5 : 7],
    ][id-1];
    const groups = Array.from({length:count}, (_,i)=>id===4 && !second && i===2 ? 3 : size);
    const total = groups.reduce((a,b)=>a+b,0);
    let line = size+' × '+count+' = '+total;
    if (cut) line = size+' × '+cut+' ＋ '+size+' × '+(count-cut)+' = '+total;
    if (id===4 && !second) line = '点一排，把没开的花找出来。';
    if (id===8 || id===1 || id===2) line = total+' ÷ '+size+' = '+count+'　'+line;
    if (id===9 && second) line = '63 − 18 = 45　'+line;
    if (id===6 && second) line = '36 − 6 = 30　'+line;
    if (id===3 && second) line = '12 ＋ 3 = 15　'+line;
    return {size,groups,cut,line,total};
  }
  function visit(id,{modal,art,back,sound,tick,last,remember}) {
    if (!tasks[id-1]) return;
    const [question,one,two,unit] = tasks[id-1];
    modal(names[id-1],'<section class="wind-scene"></section>',back,'wind-sheet','breeze');
    const root = document.querySelector('.wind-scene');
    let second = id !== 4 && !!last;
    let baskets;
    let dragged;
    root.dataset.island = id;
    const draw = (focus) => {
      const {size,groups,cut,line} = layout(id,second);
      if (id===2 && baskets) groups.splice(0,groups.length,...baskets);
      const stacks = groups.map((n,i) => {
        const mark = [2,4].includes(id) ? '<i class="wind-blossom"></i>' : id===1 ? '<i class="wind-fruit"></i>' :
          id===5 ? '<i class="wind-sweet"></i>' : id===7 ? '<i class="wind-ice"></i>' :
          art(id===8 ? 'gem' : id===9 ? 'bulb' : 'star');
        const body = '<span>'+mark.repeat(n)+'</span><b>'+n+'</b>';
        const attr = 'class="wind-group'+(cut && i>=cut?' sky-group':'')+(id===3 && i===4?' wind-added':'')+'" data-stack="'+i+'" aria-label="第 '+(i+1)+' 组，'+n+' 个'+unit+'"';
        return id===4 && !second ? '<button type="button" data-row="'+i+'" '+attr+'>'+body+'</button>' :
          '<div '+attr+'>'+body+'</div>';
      }).join('');
      const button = (key,label) => '<button type="button" class="btn small '+(second===!!key?'gold':'')+'" data-way="'+key+'" aria-pressed="'+(second===!!key)+'">'+label+'</button>';
      const summary = baskets && !groups.every(n=>n===size) ? groups.join(' ＋ ')+' = 8　试试让每篮一样多！' : line;
      root.innerHTML = '<p>'+question+'</p><div class="wind-board" style="--cols:'+groups.length+';--size:'+size+'">'+stacks+
        '</div><strong role="status">'+summary+'</strong><div class="row">'+button(0,one)+button(1,two)+'</div>';
      if (focus) root.querySelector('[data-way="'+Number(second)+'"]').focus({preventScroll:true});
    };
    // 不依赖浏览器的拖放 API。手指、手写笔和鼠标共用一套命中逻辑。
    if (id===2) {
      root.onpointerdown = e => {
        const flower=e.target.closest('.wind-blossom');
        if (!flower || dragged || e.button!==0) return;
        e.preventDefault();
        root.setPointerCapture(e.pointerId);
        dragged={flower,from:Number(flower.closest('[data-stack]').dataset.stack),x:e.clientX,y:e.clientY,pointer:e.pointerId};
        flower.classList.add('dragging');
      };
      root.onpointermove = e => {
        if (dragged?.pointer===e.pointerId) dragged.flower.style.transform='translate('+(e.clientX-dragged.x)+'px,'+(e.clientY-dragged.y)+'px) scale(1.35)';
      };
      root.onpointerup = root.onpointercancel = root.onlostpointercapture = e => {
        if (dragged?.pointer!==e.pointerId) return;
        const {flower,from}=dragged;
        dragged=null;
        flower.classList.remove('dragging');
        flower.style.transform='';
        const dest=document.elementFromPoint(e.clientX,e.clientY)?.closest('.wind-group');
        if (e.type!=='pointerup' || !dest || !root.contains(dest)) return;
        const target=Number(dest.dataset.stack);
        if (from===target) return;
        baskets ??= layout(id,second).groups;
        if (baskets[target]>=6 || !baskets[from]) return;
        baskets[from]--; baskets[target]++;
        tick(); sound('flip'); draw();
      };
    }
    root.onclick = e => {
      const button = e.target.closest('button');
      if (!button) return;
      tick();
      if (button.hasAttribute('data-row') && button.dataset.row !== '2') {
        root.querySelector('strong').textContent = '这一排开了 4 朵，找一找只有 3 朵的那排。';
        sound('flip');
        return;
      }
      second = button.hasAttribute('data-row') || button.dataset.way === '1';
      baskets=undefined;
      remember(second);
      sound(second ? 'starlight' : 'flip');
      draw(!e.detail);
    };
    draw(false);
  }

  // 所有图形绘在平台后方的远景层，不参与碰撞。每座岛只绘一次，并随镜头缓慢滑动。
  function landmark(c,id,camera,width,t,stage,index,second) {
    const dot = (x,y,r,color) => {
      c.beginPath(); c.arc(x,y,r,0,tau); c.fillStyle=color; c.fill();
    };
    const line = (x,y,a,b,w,color) => {
      c.beginPath(); c.moveTo(x,y); c.lineTo(a,b); c.strokeStyle=color; c.lineWidth=w; c.stroke();
    };
    const grass='#6cb54a', sunshine='#fff184';
    const x = camera + width*(.656 + .058*cos(camera*.003));
    c.save();
    c.translate(x,276+sin(t*1.4)*3);
    const scale = Math.min(width/1390,1.13);
    c.scale(scale,scale);
    c.lineCap='round';
    c.globalAlpha=.88;
    if (id!==6) {
      c.beginPath(); c.moveTo(-142,-8);
      c.bezierCurveTo(-112,37,-84,11,-49,34); c.lineTo(-35,24); c.lineTo(-12,42);
      c.bezierCurveTo(27,29,97,44,143,-7);
      c.fillStyle=id===7?'#60b6d8':'#956957'; c.fill();
      for (let i=-5;i<=5;i++) {
        const y=8+cos(i*.77)*5;
        dot(23*i,y,11,id===7?'#83e2fc':i%2?'#bb8c72':'#dfaf7a');
        if(i%3) line(23*i,0,23*i,9+6*cos(i*6),5,id===7?'#ebffff':'#51843e');
      }
      c.beginPath();c.ellipse(0,-7,144,17,0,0,tau);c.fillStyle=id===7?'#d7ffff':grass;c.fill();
      c.lineWidth=4;c.strokeStyle=id===7?'#abf3fa':'#b1dc66';c.stroke();
    }
    if (id===1) {
      for (let i=0;i<4;i++) {
        c.save();c.translate(62*i-93,-58-(i%2)*9);
        line(1,4,1,38,29,'#a86d40');
        line(0,5,0,38,24,'#fff0c2');
        line(0,0,0,7,29,'#ca6446');
        line(0,34,0,40,8,'#965535');
        c.rotate(t*1.8+i*.35);
        for(let j=0;j<4;j++) {
          c.rotate(PI/2);line(0,0,0,27,5,'#ab612c');
          line(0,9,0,25,11,'#985333');
          line(0,9,0,25,8,j?'#ffbc49':'#30d5f6');
          line(-2,12,-2,23,2,'#fff4ad');
        }
        dot(0,0,6,'#ffe95a');c.restore();
      }
      if (index===4 || stage===2) {
        for(let k=0;k<4;k++){
          const xx=-360+((t*205+k*103)%610), yy=32+k*16;
          c.beginPath();c.moveTo(xx,yy);c.bezierCurveTo(xx+34,yy-32,xx+92,yy+11,xx+122,yy-20);
          c.strokeStyle='#ecfffee0';c.lineWidth=3;c.stroke();
          dot(xx+130,yy-21,4,sunshine);
        }
      }
      if (stage===2) for(let j=0;j<3;j++) {
        const px=-109+j*112;dot(px,-16,13,'#ff8963');line(px,-28,px+7,-34,5,'#328547');
      }
    } else if (id===2 || id===4) {
      const count=id===2?8:20;
      for(let i=0;i<count;i++){
        const xx=(i%8-3.5)*31, yy=-28-Math.floor(i/8)*21;
        line(xx,yy,xx,-12,3,'#478242');
        for(let k=0;k<5;k++) dot(xx+cos(k*1.257)*7,yy+sin(k*1.257)*7,5,i%2?'#fffbea':'#ff8697');
        dot(xx,yy,5,'#ffae05');
      }
      if(id===2)for(let k=0;k<4;k++){
        const a=-90+k*60+10*sin(t*2+k),b=-60+8*cos(t*3+k);
        dot(a-4,b-6,5,'white');dot(a+4,b-6,5,'white');dot(a,b,7,'#734538');dot(a,b,5,'#fcd451');
      }
    } else if (id===3 || id===5 || id===8) {
      const n=id===8?(second?4:3):id===3&&second===false?4:5;
      const split=second?1:2;
      const carriage=id===8?(second?6:8):id===3?3:5;
      line(-120,-21,120,-21,7,'#875b4e');
      for(let i=0;i<n;i++){
        const xx=(i-(n-1)/2)*216/n+(id===3?0:id===5?(i<split?-1:1)*8*(1-cos(t)):sin(t)*8);
        if (id!==3) for(const side of [-1,1])dot(xx+side*10,-22,6,'#643c3d');
        line(xx-15,-33,xx+15,-33,17,id===3?'#62cdf7':i<split?'#db6a63':'#499bd1');
        for(let j=0;j<carriage;j++)
          dot(xx-10+(j%3)*10,-44-Math.floor(j/3)*9,5,id===8?'#6cffff':sunshine);
      }
    } else if(id===7) {
      for(let j=0;j<8;j++) {
        const xx=(j-3.5)*30,yy=-28+8*cos(j);
        line(xx-10,yy,xx+10,yy,17,j<(second?7:5)?'#aeecff':'#a8feb5');
        dot(xx,yy+(j%2?3:-3),4,'#409fc1');
      }
    } else {
      if(id===9){
        c.fillStyle='#7e72a7';c.fillRect(-64,-120,128,108);
        line(-66,-121,66,-121,10,'#ffe790');
      }
      const amount=id===9?(second===false?63:45):(second?30:36);
      const columns=id===9?9:6;
      for(let i=0;i<amount;i++){
        const xx=(i%columns-(columns-1)/2)*14,yy=-26-15*Math.floor(i/columns);
        dot(xx,yy,6,'#f69d47');dot(xx,yy,4+sin(t*3+i),sunshine);
        if (id===9) dot(xx+sin(t+i)*3,50+(i/9|0)*4,2,'#ffff9b99');
      }
    }
    c.restore();
  }
  window.SproutBreeze = {names,layout,visit,landmark};
})();
