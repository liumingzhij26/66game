// node sprout/tests/team5.cjs index.html。仅在隔离的离线浏览器上下文里创建存档。
'use strict';
const assert = require('node:assert/strict');
const {chromium,webkit} = require('./browser.cjs');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const engine = process.env.SPROUT_WEBKIT;
async function test(b) {
  const p=await b.newPage({viewport:{width:1200,height:680},reducedMotion:'reduce',offline:!engine});
  p.setDefaultTimeout(9500);
  const errors=[];
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  await p.route(/^https?:/i,r=>{errors.push('不可联网');return r.abort()});
  await p.addInitScript(()=>{
    const Clock=Date;
    const epoch=()=>new Clock('2027-01-0'+(sessionStorage.getItem('testDay') || 3)+'T12:00:00').getTime();
    window.Date=class extends Clock {
      constructor(...args) {super(...(args.length ? args : [epoch()]))}
      static now(){return epoch()}
    };
    const key='starseed.v1', seed=sessionStorage.getItem('seed');
    if(seed){localStorage.setItem(key,seed); sessionStorage.removeItem('seed')}
    let n=0,now=0; const frames=new Map();
    window.requestAnimationFrame=fn=>{frames.set(++n,fn);return n};
    window.cancelAnimationFrame=id=>frames.delete(id);
    window.step5=(selector,limit)=>{
      for(let i=0;i<limit;i++){
        if(selector && document.querySelector(selector))return;
        now+=100;
        for(const [id,fn] of [...frames])if(frames.delete(id))fn(now);
      }
      if(selector)throw Error('没有到达 '+selector+'　'+document.body.innerText.slice(0,150));
    };
  });
  const step=(sel='',n=250)=>p.evaluate(([s,n])=>window.step5(s,n),[sel,n]);
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('starseed.v1')));
  const hit=sel=>p.locator(sel).first().click();
  const act=id=>hit('[data-do="'+id+'"]');
  const ready=()=>p.waitForFunction(()=>!!document.querySelector('[data-do=auto][aria-pressed], .starlab'),null,{polling:25});
  const shot=async name=>{if(process.env.SPROUT_SHOTS)await p.screenshot({path:resolve(process.env.SPROUT_SHOTS,name+'.jpg'),quality:91})};
  const day=n=>p.evaluate(n=>sessionStorage.setItem('testDay',n),n);
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await act('skipIntro');
  const seed=async(n,patch={})=>{
    await p.evaluate(([n,patch])=>sessionStorage.setItem('seed',JSON.stringify({
      v:1,facts:{},muted:true,auto:true,reduced:true,autoFull:false,spirit:'drake',
      levels:Object.fromEntries(Array.from({length:n},(_,i)=>[i+1,3])),...patch
    })),[n,patch]);
    await p.reload();
    if(await p.locator('[data-do=skipIntro]').count())await act('skipIntro');
  };
  await seed(10);
  await act('start');await ready();await step('',1);await shot('pet');
  await step('.rainbow-run');await step('',3);await shot('gates');
  const cp=(await read()).checkpoint,slot=cp.rain.slots[0];
  assert.equal(cp.qs[0].key,'4x6');
  await hit('[data-lane="'+(1-slot.correct)+'"]');await step('.star-rescue');
  const pending=await read();
  assert.equal(pending.checkpoint.idx,1);
  assert.equal(pending.facts['4x6'].miss,1);
  assert.equal(pending.trail.log['4x6'].correct,undefined);
  assert.equal(pending.checkpoint.battle.hp,cp.battle.hp);
  await shot('cross');await step('',160);
  assert.deepEqual((await read()).checkpoint.crossing,pending.checkpoint.crossing,'主线星桥需亲自操作或请小龙接力');
  await act('pause');await step('',130);
  assert.deepEqual((await read()).checkpoint.crossing,pending.checkpoint.crossing);
  await act('home');await act('report');await act('recall');
  assert.match(await p.locator('.recall-list').innerText(),/今天自己改对 · 0 句/);
  await p.reload();await act('start');await ready();await hit('[data-rescue=column]');
  const repaired=await read();
  assert.equal(repaired.trail.bridges['4x6'].island,4);
  assert.ok(repaired.trail.log['4x6'].help);
  assert.equal(repaired.stars,pending.stars);
  await p.reload();await act('start');await ready();
  assert.equal(await p.locator('.star-rescue').getAttribute('data-result'),'manual');
  await step('',22);assert.equal((await read()).checkpoint.crossing,undefined);
  assert.deepEqual((await read()).facts,pending.facts);
  await act('pause');await act('map');await shot('map');
  assert.equal(await p.locator('.island .trail-mark').count(),1);
  await day(4);await p.reload();await act('skipIntro');await act('map');await act('footprints');
  await shot('footprints');await act('transfer:4x6');await hit('[data-story="24"]');
  let d=await read();
  assert.equal(d.trail.bridges['4x6'].flag,'2027-01-04');
  assert.equal(d.recalls['4x6'].retained,'2027-01-04');
  assert.equal(d.facts['4x6'].first,1);
  await act('close');await act('close');await act('home');await act('settings');await act('backup');
  const [chooser]=await Promise.all([p.waitForEvent('filechooser'),act('import')]);
  await chooser.setFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(d))});
  await hit('#confirm');assert.deepEqual((await read()).trail,d.trail);
  console.log('4 × 6 错选、暂停、补列、重载、地图插旗和备份导入通过');
  await seed(10);await act('start');await ready();await step('[data-lane]');
  const slot2=(await read()).checkpoint.rain.slots[0];
  await hit('[data-lane="'+(1-slot2.correct)+'"]');await step('.star-rescue');
  await hit('[data-rescue=pet]');await step('',21);
  d=await read();assert.ok(d.trail.log['4x6'].view);
  assert.equal(d.trail.log['4x6'].help,undefined);assert.deepEqual(d.trail.bridges,{});
  await seed(27,{kingdom:{cleared:9}});
  await act('start');await act('voyage:19');await ready();await step('.starlab');
  await hit('[data-lab=try]');await hit('[data-lab=pick][value="162"]');await shot('adv-cross');
  assert.equal(await p.locator('.sr-col').count(),19);
  await step('',160);
  assert.equal(await p.locator('.star-rescue:not([data-result])').count(),1,'进阶星桥不能超时放行');
  await p.reload();await act('start');await ready();await hit('[data-rescue=jump]');await step('',24);
  assert.match(await p.locator('.lab-product').innerText(),/171/);
  await hit('[data-lab=continue]');
  d=await read();assert.ok(d.trail.bridges['9x19']);assert.deepEqual(d.facts,{});
  await act('pause');await act('kingdom');
  assert.equal(await p.locator('.orbit-stop .trail-mark').count(),1);
  console.log('小龙接力与进阶篇断点、分组、独立记录通过');
  await seed(9,{facts:{'1x4':{total:1,first:1,miss:0,streak:1}}});
  await act('start');await ready();await step('.problem');
  await shot('quiz');
  const beforeAnswer=await read(), q=beforeAnswer.checkpoint.qs[0];
  await act('answer:'+q.options.indexOf(q.answer));
  const resumed=await read();
  assert.equal(resumed.checkpoint.idx,1);
  assert.equal(await p.locator('#layer .sheet, #view[inert]').count(),0);
  await shot('quick');
  // 旧版停在奖励条时，星星和口诀已经记过。恢复时既不能再停一次，也不能再发一次。
  const legacy={...resumed.checkpoint,idx:0,atGate:true,result:true,quick:true,power:beforeAnswer.checkpoint.power};
  await seed(9,{...resumed,checkpoint:legacy});
  await act('start');await ready();
  const restored=await read();
  assert.equal(restored.checkpoint.idx,1);
  assert.equal(restored.checkpoint.atGate,false);
  assert.equal(restored.stars,resumed.stars);
  assert.deepEqual(restored.facts,resumed.facts);
  assert.equal(await p.locator('#layer .sheet, #view[inert]').count(),0);
  await seed(27);await act('report');await act('footprints');await act('track:4x6');await ready();
  d=await read();assert.equal(d.checkpoint.n,11);assert.equal(d.checkpoint.rain.slots[0],null);
  await step('.problem');assert.equal(d.checkpoint.qs[0].key,'4x6');
  assert.deepEqual(errors,[]);
  console.log('已会题目快捷继续、足迹定点练习通过');
}
(async()=>{const b=engine?await webkit.launch():await chromium.launch({channel:'chrome'});try{await test(b)}finally{await b.close()}})()
.catch(e=>{console.error(e);process.exitCode=1});
