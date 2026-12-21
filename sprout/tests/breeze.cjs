// 新档走到风车，半自动首领及九岛回访。只调整浏览器帧时钟，不改游戏运行状态。
'use strict';
const {chromium, webkit} = require('./browser.cjs');
const assert = require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const engine=process.env.SPROUT_WEBKIT;
async function verify(browser) {
  const p=await browser.newPage({viewport:{width:874,height:358},hasTouch:true,isMobile:true,offline:!engine,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(7000);
  await p.addInitScript(()=>{
    if (!localStorage.getItem('starseed.v1')) localStorage.setItem('starseed.v1',JSON.stringify({
      v:1,levels:{},facts:{'1x1':{first:2,total:2,streak:2,miss:0}},auto:true,muted:true,autoFull:false
    }));
    const queue=new Map();
    let n=0,t=0;
    window.requestAnimationFrame=fn=>{queue.set(++n,fn);return n};
    window.cancelAnimationFrame=id=>queue.delete(id);
    window.framesTo=(sel,limit)=>{
      for(let j=0;j<limit;j++){
        if(sel&&document.querySelector(sel))return;
        t+=115;
        for(const [id,fn] of [...queue])if(queue.delete(id))fn(t);
      }
      if(sel&&!document.querySelector(sel))throw Error(sel+' 未出现 '+document.body.innerText.slice(-164));
    };
  });
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('starseed.v1')));
  const tick=(s='',n=135)=>p.evaluate(([sel,m])=>window.framesTo(sel,m),[s,n]);
  const ready=()=>p.waitForFunction(()=>document.querySelector('[data-do=auto][aria-pressed=true]'),null,{polling:15});
  const tap=sel=>p.evaluate(s=>{
    const b=document.querySelector(s);
    if(!b||b.disabled||b.closest('[inert]'))throw Error(s+' 不可点 '+document.body.innerText.slice(-120));
    b.click();
  },sel);
  const hit=id=>tap('[data-do="'+id+'"]');
  const snap=async id=>{
    if(process.env.SPROUT_SHOTS) await p.screenshot({path:resolve(process.env.SPROUT_SHOTS,id+'.jpg'),mask:[p.locator('.real-photo,.portrait')]});
  };
  const check=async (selector,w,h)=>{
    await p.setViewportSize({width:w,height:h});
    await p.waitForFunction(([width,height])=>innerWidth===width&&innerHeight===height,[w,h],{polling:15});
    await tick('',3);
    const clipped=await p.locator(selector).evaluateAll(list=>list.filter(el=>{
      const r=el.getBoundingClientRect();
      return r.width>0 && (r.y<0||r.bottom>innerHeight+1||r.left<0||r.right>innerWidth+1||
        !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)));
    }).map(b=>b.innerText));
    if (clipped.length) await snap('布局'+w);
    assert.deepEqual(clipped,[],selector+' '+w+'×'+h);
  };
  const file=pathToFileURL(resolve(process.argv[2]||'index.html')).href;
  await p.goto(file);
  await hit('skipIntro');
  await hit('start');
  await ready();
  for (let i=0;i<5;i++) {
    await tick('.problem');
    const before=await saved(),cp=before.checkpoint;
    assert.equal(cp.idx,i);
    const q=cp.qs[i];
    await hit('answer:'+q.options.indexOf(q.answer));
    if(i===0) {
      const after=await saved();
      assert.equal(after.checkpoint.idx,1,'熟题答对的同一次操作应直接放行');
      assert.equal(after.checkpoint.atGate,false);
      assert.equal(after.checkpoint.result,false);
      assert.equal(after.stars,before.stars+2);
      assert.equal(after.facts['1x1'].total,3);
      assert.equal(await p.locator('#layer .sheet, #view[inert], #notice.show').count(),0);
      assert.equal(await p.locator('[data-do=auto]').getAttribute('aria-pressed'),'true');
    } else if(i<4) await hit('continue');
    if(i===3) {
      assert.deepEqual((await saved()).machines,[1]);
      await tick('',6);
      await snap('风车送风');
    }
  }
  for(const [w,h] of [[480,233],[393,700],[568,240],[874,358]]) {
    await check('.wind-finale button',w,h);
    const ok = await p.locator('.wind-finale button').evaluateAll(list => list.length===2 && list.every(el => {
      const r=el.getBoundingClientRect();
      return [-21.5,21.5].every(d=>el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2+d)));
    }));
    assert.ok(ok, '最后一击按钮应能点中上下边缘 '+w);
  }
  // 护眼提醒打断选择时，存档只应记住第五题结果。回家后可重新选全自动。
  const snapshot=await saved();
  const rest=await browser.newPage({viewport:{width:568,height:240},hasTouch:true,isMobile:true,offline:!engine,reducedMotion:'reduce'});
  rest.setDefaultTimeout(7000);
  await rest.clock.setFixedTime(new Date('2026-12-19T12:00:00'));
  await rest.addInitScript(d=>{
    d.post.alarm=15;
    d.post.rested='';
    d.days={'2026-12-19':905000};
    localStorage.setItem('starseed.v1',JSON.stringify(d));
  },snapshot);
  await rest.goto(file);
  const press=k=>rest.locator('[data-do="'+k+'"]').first().tap();
  if (await rest.locator('[data-do=skipIntro]').count()) await press('skipIntro');
  await press('start');await press('myFinish');
  await rest.locator('[data-nap=home]').tap();
  const restState=()=>rest.evaluate(()=>JSON.parse(localStorage.getItem('starseed.v1')).checkpoint);
  assert.equal((await restState()).result,true);
  assert.ok(!(await restState()).finale);
  await press('start');await press('continue');
  await rest.locator('.boss-meter').waitFor();
  assert.ok(!(await restState()).finale);
  await rest.close();
  await hit('myFinish');await ready();
  await tick('',260);
  const before=await saved();
  assert.equal(before.checkpoint.remaining,1);
  assert.equal(before.checkpoint.finale,true);
  assert.equal(before.gold,0);
  await p.reload();await hit('start');await ready();
  await hit('pause');
  await snap('最后一下暂停');
  await check('.pause button',568,240);
  await hit('resume');
  await tick('.boss-meter[data-state=open]');
  assert.match(await p.locator('.battle-call').innerText(),/最后一击/);
  await snap('最后一下');
  await p.keyboard.press('j');
  await tick('.victory');
  assert.equal((await saved()).gold,20);
  assert.equal(await p.locator('.victory button').count(),4);
  for(const [w,h] of [[568,240],[393,714],[874,358]]) {
    await check('.journal-result button',w,h);
    await snap('新伙伴'+w);
  }
  await hit('journal');
  for(const [w,h] of [[568,240],[393,714],[874,358]]) {
    await check('.journal-sheet button',w,h);
    await snap('本关手记'+w);
  }
  await hit('visit:1');await tap('[data-way="1"]');
  assert.match(await p.locator('.wind-scene strong').innerText(),/12 ÷ 4 = 3/);
  await hit('close');await hit('close');
  await hit('takeFriend');await ready();
  assert.equal((await saved()).spirit,'rex');
  assert.equal((await saved()).checkpoint.n,2);
  // 老玩家的九座机关印记可以直接回访。
  await p.addInitScript(()=>{
    const d=JSON.parse(localStorage.getItem('starseed.v1'));
    d.machines=[1,2,3,4,5,6,7,8,9];
    localStorage.setItem('starseed.v1',JSON.stringify(d));
  });
  await p.reload();await hit('more');await hit('machines');await hit('windGallery');
  const initial=await saved();
  for(let id=1;id<=9;id++) {
    await hit('visit:'+id);
    if (id===2) {
      const box=await p.locator('[data-stack="0"] i').first().boundingBox();
      const dest=await p.locator('[data-stack="1"]').boundingBox();
      await p.mouse.move(box.x+box.width/2,box.y+box.height/2);
      await p.mouse.down();
      await p.mouse.move(dest.x+dest.width/2,dest.y+dest.height/2,{steps:4});
      await p.mouse.up();
      assert.match(await p.locator('.wind-scene strong').innerText(), /1 ＋ 3 ＋ 2 ＋ 2/);
    }
    await tap(id===4?'[data-row="2"]':'[data-way="1"]');
    for (const [w,h] of [[480,233],[320,568],[874,358]]) await check('.wind-sheet button',w,h);
    if(id===7) await snap('冰湖脚印');
    await hit('close');
  }
  await p.reload();await hit('more');await hit('machines');await hit('windGallery');
  await hit('visit:7');
  assert.match(await p.locator('.wind-scene strong').innerText(), /7 × 7 ＋ 7 × 1/);
  const final=await saved();
  assert.equal(Object.keys(final.windPaths).length,9);
  for(const key of ['stars','gold','machines','levels','facts','checkpoint'])assert.deepEqual(final[key],initial[key]);
  // 取一份多波首领中途的旧档。已经打过的第一波应从断点补回首通记录。
  await p.addInitScript(save=>{
    const key='starseed.v1';
    const replay=sessionStorage.getItem('replay');
    if (replay) save=JSON.parse(replay);
    save.levels=Object.fromEntries(Array.from({length:9},(_,i)=>[i+1,3]));
    delete save.checkpoint.finale;
    Object.assign(save.checkpoint,{n:10,wave:replay?0:1,remaining:4,goldWon:replay?0:25});
    if (!replay) {delete save.paidWaves; save.gold=25;}
    localStorage.setItem(key,JSON.stringify(save));
  },before);
  await p.reload();await hit('start');await ready();await hit('pause');await hit('home');
  const legacy=await saved();
  assert.equal(legacy.paidWaves[10],1);
  await p.evaluate(()=>sessionStorage.setItem('replay',localStorage.getItem('starseed.v1')));
  await p.reload();await hit('start');await ready();
  await tick('.boss-meter[data-wave="2"]',400);
  assert.equal((await saved()).gold,30,'重复第一波只增加 5 金币');
  await tick('.victory',400);
  assert.equal((await saved()).gold,55,'第二波首次完成增加 25 金币');
  assert.deepEqual((await saved()).paidWaves,{});
  assert.deepEqual(errors,[]);
  console.log('熟题续跑、风车、终结技等待与重载、结算、同行、九岛回访及旧档计分隔离通过');
}
(async()=>{
  const b=engine?await webkit.launch({executablePath:engine}):await chromium.launch({channel:'chrome'});
  try{await verify(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
