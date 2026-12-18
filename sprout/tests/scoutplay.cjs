// 真正跑到第一关第三段，检查小怪掉落、快捷换装、暂停武器库和刷新恢复。
'use strict';
const {chromium,webkit} = require('./browser.cjs');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');
const engine = process.env.SPROUT_WEBKIT;

async function play(browser) {
  const page = await browser.newPage({viewport:{width:874,height:358}, hasTouch:true, isMobile:true, offline:!engine});
  page.setDefaultTimeout(6500);
  const errors = [];
  page.on('pageerror',e => errors.push(e.message));
  await page.addInitScript(() => {
    if (!localStorage.getItem('starseed.v1')) localStorage.setItem('starseed.v1',JSON.stringify({
      v:1,auto:true,autoFull:false,muted:true,rainbow:false,levels:{},facts:{}
    }));
    let clock = performance.now(),seq = 0;
    const frames = new Map();
    window.requestAnimationFrame = fn => { frames.set(++seq,fn); return seq; };
    window.cancelAnimationFrame = n => frames.delete(n);
    window.stepUntil = (selector,count) => {
      for(let i=0;i<count;i++) {
        if (selector && document.querySelector(selector)) return;
        clock+=50;
        for(const [id,fn] of [...frames]) if(frames.delete(id)) fn(clock);
      }
      if (selector && !document.querySelector(selector)) throw Error('未到达 '+selector+' '+document.body.innerText.slice(0,140));
    };
  });
  const step = (sel='',count=240) => page.evaluate(([s,n])=>window.stepUntil(s,n),[sel,count]);
  const read = () => page.evaluate(()=>JSON.parse(localStorage.getItem('starseed.v1')));
  const tap = async (id,prefix='') => {
    const selector = prefix+'[data-do="'+id+'"]';
    await page.waitForFunction(s=>document.querySelector(s),selector,{polling:20});
    const {x,y} = await page.locator(selector).first().evaluate(el=>{
      const r = el.getBoundingClientRect();
      return {x:r.x+r.width/2,y:r.y+r.height/2};
    });
    await page.touchscreen.tap(x,y);
  };
  const snap = async (name) => {
    if (!engine && process.env.SPROUT_SHOTS)
      await page.screenshot({path:resolve(process.env.SPROUT_SHOTS,name+'.jpg'),quality:94});
  };
  const start = async () => {
    await tap('start');
    await page.waitForFunction(()=>document.querySelector('[data-do=auto][aria-pressed]'),null,{polling:20});
    await step('',2);
  };
  await page.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
  await tap('skipIntro');
  await start();
  for(let i=0;i<2;i++) {
    await step('.problem');
    const q=(await read()).checkpoint.qs[i];
    await tap('answer:'+q.options.indexOf(q.answer));
    await tap('continue');
  }
  const before = await read();
  assert.equal(before.checkpoint.idx,2);
  await step('',9);
  await snap('scout-field');
  await step('.gear-cycle.has-loot');
  const loot = (await read()).checkpoint.battle;
  assert.deepEqual(loot.loot,[22]);
  assert.equal(loot.newGear,22);
  assert.notEqual(loot.gear,22);
  await step('',5);
  await snap('scout-loot');
  await page.reload();
  await start();
  const restored = (await read()).checkpoint.battle;
  assert.deepEqual((await read()).expedition.seen.bladeCat,{island:1,count:1});
  assert.deepEqual(restored.defeated,loot.defeated);
  assert.equal(restored.newGear,22);
  await tap('cycle');
  assert.equal((await read()).checkpoint.battle.gear,22);
  assert.equal(await page.locator('.gear-cycle.has-loot').count(),0);
  await page.reload();
  await start();
  assert.equal(await page.locator('#gearName').textContent(),'回风弯刀');
  await tap('cycle');
  await tap('pause');
  await tap('armory');
  if (await page.locator('.forge-old').count()) await tap('forge:new');
  await tap('forge:22','.forge-tile');
  await tap('equip:22');
  const after = await read();
  assert.equal(after.checkpoint.battle.gear,22);
  assert.deepEqual(after.owned,before.owned);
  assert.equal(after.gold,before.gold);
  assert.equal(after.gear,before.gear);
  assert.deepEqual(errors,[]);
  console.log('首关击败回旋刃猫，横屏换装、武器库、两次刷新及永久库存隔离通过。');
}
(async()=>{
  const browser = engine ? await webkit.launch({executablePath:engine}) : await chromium.launch({channel:'chrome'});
  try {await play(browser);} finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
