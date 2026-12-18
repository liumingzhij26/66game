// node sprout/tests/cafe.cjs index.html
'use strict';
const { chromium, webkit } = require('./browser.cjs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const wk = process.env.SPROUT_WEBKIT;
async function check(browser) {
  const p = await browser.newPage({viewport:{width:874,height:358},isMobile:true,hasTouch:true,offline:!wk});
  const errors = [], bad = [];
  p.on('pageerror', e=>{console.error(e.message);errors.push(e.message)});
  p.setDefaultTimeout(5000);
  const state = () => p.evaluate(()=>JSON.parse(localStorage.getItem('starseed.v1')));
  const tap = sel => p.locator(sel).first().tap();
  const go = name => tap('[data-do="'+name+'"]');
  const cafe = name => tap('[data-cafe="'+name+'"]');
  const open = async () => {await go('petHome');await tap('[data-play=cafe]')};
  async function layout(label) {
    for (const [width,height] of [[320,568],[390,844],[768,1024],[480,233],[568,240],[812,270],[568,320],[960,540],[874,358]]) {
      await p.setViewportSize({width,height});
      await p.waitForFunction(([w,h])=>innerWidth===w && innerHeight===h && document.querySelector('#app').clientHeight===h,[width,height]);
      const problems = await p.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        const sheet=document.querySelector('.sheet');
        return [sheet,...sheet.querySelectorAll('button:enabled')].filter(el=>{
          const r=el.getBoundingClientRect();
          if (!r.width) return false;
          if (r.top<-1 || r.left<-1 || r.right>innerWidth+1 || r.bottom>innerHeight+1) return true;
          // 按钮的透明伪元素会扩大热区，检查面板和实际文案，热区另用命中测试。
          if (el===sheet && (el.scrollWidth>el.clientWidth+2 || el.scrollHeight>el.clientHeight+2)) return true;
          if (el.dataset.cafe && el.scrollWidth>el.clientWidth+2) return true;
          if ([568,874].includes(innerWidth) && innerWidth>innerHeight &&
              el.matches('[data-cafe],[data-play=cafe],[data-play=invite],.pet-actions button')) {
            for (const dy of [-21,21])
              if (r.height<43.9 || document.elementFromPoint(r.x+r.width/2,r.y+r.height/2+dy)?.closest('button')!==el) return true;
          }
          return el.matches('button') && document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==el;
        }).map(el=>(el.className||el.dataset.cafe)+' '+[el.scrollHeight,el.clientHeight,el.scrollWidth,el.clientWidth].join('/'));
      });
      if(problems.length) bad.push([label,width,height,...problems]);
      if(process.env.SPROUT_SHOTS && [320,480,874].includes(width))
        await p.screenshot({path:process.env.SPROUT_SHOTS+'/'+label+'-'+width+'.jpg',quality:91});
    }
  }
  await p.addInitScript(()=>{
    const key='starseed.v1';
    if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({
      v:1, levels:Object.fromEntries(Array.from({length:27},(_,i)=>[i+1,3])), facts:{},
      kingdom:{cleared:10},stars:6,gold:19,autoFull:false,muted:true,
    }));
  });
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await go('skipIntro');
  await go('petHome');
  await layout('entry');
  await tap('[data-play=cafe]');
  await layout('menu');
  assert.equal(await p.locator('[data-cafe^="pet:"]:enabled').count(),6);
  await cafe('pet:cub');
  await cafe('order:candy');
  await layout('serve');
  await cafe('pick:5');
  assert.match(await p.locator('.cf-hint').innerText(),/要 15 颗，还差 3/);
  assert.equal(await p.locator('.cf-empty').count(),3);
  assert.equal(await p.locator('.cf-tray svg').count(),12);
  assert.equal(await p.locator('[data-cafe=pay]').count(),0);
  await layout('short');
  await cafe('deal');
  await cafe('pick:3');
  assert.match(await p.locator('.cf-hint').innerText(),/还剩 3/);
  assert.deepEqual(await p.locator('.cf-tray b').allTextContents(),['3','3','3']);
  for(let n=0;n<3;n++) await cafe('deal');
  assert.deepEqual(await p.locator('.cf-tray b').allTextContents(),['4','4','4']);
  assert.match(await p.locator('.cf-hint').innerText(),/12 ÷ 3 = 4/);
  await layout('ready');
  await cafe('menu');
  assert.equal((await state()).stars,6);
  await cafe('order:candy');
  await cafe('pick:4');
  await cafe('pay');
  await layout('won');
  const first=await state();
  assert.equal(first.stars,3);
  assert.equal(first.gold,19);
  assert.deepEqual(first.cafe.meals,{cub:1,prince:1,rex:1});
  assert.equal(await p.locator('.player-card b').innerText(),'3');
  await cafe('back');
  assert.equal(await p.locator('.spirit-tile .cf-badge').count(),3);
  await layout('memory');
  await tap('[data-play=invite]');
  assert.match(await p.locator('.cf-question').innerText(),/每只吃 4 颗莓果/);
  await go('close');
  await go('close');
  await p.reload();
  await open();
  assert.deepEqual((await state()).cafe,first.cafe);
  await cafe('order:berry');
  await cafe('deal');
  await cafe('pick:10');
  await cafe('pay');
  assert.equal((await state()).stars,0);
  await cafe('menu');
  await cafe('order:candy');
  await cafe('pick:3');
  assert.ok(await p.locator('[data-cafe=pay]').isDisabled());
  await cafe('another');
  assert.equal(await p.locator('.cf-basket svg').count(),15);
  await go('close');
  await go('close');
  assert.deepEqual((await state()).facts,{});
  assert.equal((await state()).cafe.spent,6);
  await go('settings');
  await go('backup');
  const [picker] = await Promise.all([p.waitForEvent('filechooser'),go('import')]);
  await picker.setFiles({name:'cafe.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(first))});
  await tap('#confirm');
  const restored = await state();
  for (const k of ['stars','gold','cafe','petBonds','facts']) assert.deepEqual(restored[k],first[k]);
  await p.evaluate(()=>localStorage.setItem('starseed.v1',JSON.stringify({v:1,levels:{},facts:{},stars:3,
    post:{orchard:{day:'2026-01-01',pet:'prince'}},autoFull:false,muted:true})));
  await p.reload();
  await go('petHome');
  await tap('[data-play=invite]');
  assert.equal(await p.locator('.cf-basket svg').count(),12);
  await go('close');
  await go('close');
  assert.equal((await state()).stars,3);
  await open();
  assert.equal(await p.locator('[data-cafe^="pet:"]:enabled').count(),1);
  await layout('solo');
  await cafe('order:candy');
  assert.equal(await p.locator('.cf-pets img').count(),1);
  assert.equal(await p.locator('.cf-basket svg').count(),12);
  await cafe('deal');
  assert.equal(await p.locator('.cf-basket svg').count(),11);
  assert.match(await p.locator('.cf-question').innerText(),/平均分成 3 盘/);
  await cafe('pick:4');
  await cafe('pay');
  assert.deepEqual((await state()).cafe,{spent:3,meals:{prince:1},last:{prince:{kind:'candy',groups:3,each:4}}});
  await cafe('back');
  await go('close');
  await go('start');
  await p.locator('.pet-target .cf-badge').waitFor();
  assert.deepEqual(errors,[]);
  assert.deepEqual(bad,[]);
  console.log('食堂 9 种尺寸、两类套餐、手分、直接回答、领取贴纸、取消、余额不足和读档通过。');
}
(async()=>{
  const browser = wk ? await webkit.launch(wk==='1'?{}:{executablePath:wk}) : await chromium.launch();
  try {await check(browser);} finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
