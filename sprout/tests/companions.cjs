// node sprout/tests/companions.cjs index.html。离线实测日期存档、触屏、键盘与 WebAudio。
'use strict';
const { chromium, webkit } = require('./browser.cjs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const engine = process.env.SPROUT_WEBKIT;
async function test(browser) {
  const p = await browser.newPage({
    viewport:{width:960,height:540}, isMobile:true, hasTouch:true, offline:!engine,
  });
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on('pageerror', e=>errors.push(e.message));
  await p.route(/^https?:/i, r=>{ errors.push(r.request().url()); return r.abort(); });
  const ls = () => p.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  const tap = sel => p.locator(sel).first().tap();
  const go = name => tap('[data-do="'+name+'"]');
  const play = name => tap('[data-play="'+name+'"]');
  const listening = () => p.waitForFunction(() => SproutPetSound.playing() && SproutPetSound.mouth()>.06);
  const quiet = async () => assert.equal(await p.evaluate(() => SproutPetSound.playing()),false);
  const count = () => p.locator('.pet-bond img.lit').count();
  const bubble = async (id,key) => {
    const line = await p.evaluate(([id,key])=>SproutCompanions.text(id,key),[id,key]);
    assert.equal(await p.locator('.pet-bubble span').textContent(),line);
  };
  await p.addInitScript(() => {
    const key='starseed.v1';
    if (sessionStorage.getItem('silent')) {
      sessionStorage.removeItem('silent');
      localStorage.setItem(key, JSON.stringify({v:1,levels:{},facts:{},music:false,sfx:false,read:false,autoFull:false}));
    } else if (!localStorage.getItem(key)) {
      localStorage.setItem(key,JSON.stringify({
        v:1, levels:Object.fromEntries(Array.from({length:27},(_,i)=>[i+1,3])),
        facts:{},kingdom:{cleared:10},stars:10,gold:19,autoFull:false,music:false,
      }));
    }
  });
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await go('skipIntro');
  await go('petHome');
  await listening();
  await bubble('prince','greet');
  assert.equal(await p.locator('.spirit-tile:enabled').count(),6);
  for(const [width,height] of [[320,568],[390,844],[768,1024],[568,240],[920,240],[812,270],[568,320],[874,358],[960,540]]) {
    await p.setViewportSize({width,height});
    await p.waitForFunction(([w,h])=>innerWidth===w && innerHeight===h && document.querySelector('#app').clientHeight===h,[width,height]);
    const bad = await p.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const sheet=document.querySelector('.sheet.spirits');
      return [sheet,...sheet.querySelectorAll('.spirit-stage,.spirit-pack,.pet-actions,button:enabled')].filter(el=>{
        const r=el.getBoundingClientRect();
        if (!r.width) return false;
        if (r.top< -1 || r.left< -1 || r.right>innerWidth+1 || r.bottom>innerHeight+1) return true;
        if (!el.matches('button')) return el.scrollWidth>el.clientWidth+2 || el.scrollHeight>el.clientHeight+2;
        return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==el;
      }).map(el=>el.className);
    });
    assert.deepEqual(bad,[],width+'×'+height+' '+bad);
  }
  await play('pet');
  await bubble('prince','pat');
  assert.equal(await count(),1);
  await play('high');
  await p.locator('.paw-target').waitFor();
  assert.equal(await count(),1);
  await play('pet');
  assert.equal(await count(),2);
  await bubble('prince','high');
  await play('chat');
  await tap('[data-reply=a]');
  await play('chat');
  await tap('[data-reply=b]');
  await bubble('prince','b2');
  assert.equal(await count(),4);
  await play('record');
  await quiet();
  assert.match(await p.locator('.pet-record').innerText(),/小火苗[\s\S]*小帆船/);
  await play('story');
  await tap('[data-reply=b]');
  await play('record');
  await tap('.pet-record [data-play=done]');
  assert.equal(await count(),4);
  assert.deepEqual((await ls()).petBonds.prince,{pat:true,high:true,story:'b',story2:'b',next:2});
  for (const id of ['rex','griffin','king','cub','drake']) {
    await tap('.spirit-tile[data-spirit="'+id+'"]');
    await bubble(id,'join');
    await listening();
    assert.equal(await count(),0);
  }
  assert.equal(await p.locator('.spirit-caption h3').textContent(),'寒冰天凤');
  assert.equal(await p.locator('[data-spirit=drake] strong').textContent(),'寒冰天凤');
  const r=await p.locator('.spirit-star').boundingBox();
  await p.mouse.move(r.x+r.width/2,r.y+r.height/2);
  await p.mouse.down();
  await p.mouse.move(r.x+r.width/2+54,r.y+r.height/2,{steps:5});
  await p.mouse.up();
  await bubble('drake','pat');
  assert.equal(await p.locator('.pet-bubble span').textContent(),'呀，羽毛都暖啦！');
  assert.equal(await count(),1);
  await play('voice');
  await quiet();
  await play('repeat');
  await quiet();
  const saved = await ls();
  assert.equal(saved.spirit,'drake','天凤沿用既有存档键');
  assert.equal(saved.petBonds.drake.pat,true);
  assert.equal(saved.petVoice,false);
  assert.equal(saved.stars,10);
  assert.equal(saved.gold,19);
  assert.deepEqual(saved.facts,{});
  await p.reload();
  await go('petHome');
  await bubble('drake','greet');
  assert.equal(await p.locator('.spirit-caption h3').textContent(),'寒冰天凤');
  await quiet();
  assert.equal(await count(),1);
  await tap('[data-spirit=prince]');
  assert.equal(await count(),4);
  await play('voice');
  await listening();
  await go('close');
  await quiet();
  await go('sound');
  await go('petHome');
  await play('pat');
  await quiet();
  assert.equal((await ls()).muted,true);
  await go('close');
  console.log('六只伙伴语音、口型、布局、摸头、击掌、两段故事、重选、独立记忆、重载和静音通过');
  // 旧存档没有灵宠语音字段，之前关掉了所有声音。
  await p.evaluate(()=>sessionStorage.setItem('silent','1'));
  await p.reload();
  await go('petHome');
  await quiet();
  assert.equal(await p.locator('.pet-volume').getAttribute('aria-pressed'),'false');
  await play('voice');
  await listening();
  await go('close');
  await go('start');
  const target = p.locator('.pet-target');
  await target.waitFor();
  const pos=await target.boundingBox();
  await p.touchscreen.tap(pos.x+pos.width/2,pos.y+pos.height/2);
  const caption=p.locator('.pet-caption.called');
  await caption.waitFor();
  await listening();
  assert.equal(await caption.textContent(), await p.evaluate(()=>SproutPetLines.prince.tap));
  await p.waitForTimeout(400);
  await p.keyboard.press('h');
  assert.equal(await caption.textContent(), await p.evaluate(()=>SproutPetLines.prince.tap2));
  await go('pause');
  await quiet();
  assert.equal((await ls()).checkpoint.idx,0);
  await go('spirits');
  await tap('[data-spirit=""]');
  await go('close');
  await go('resume');
  await target.waitFor({state:'hidden'});
  await p.keyboard.press('h');
  await quiet();
  assert.equal((await ls()).spirit,'');
  assert.deepEqual(errors,[]);
  await p.close();
  console.log('全关声音旧档、路上点按、H 键、暂停中断和伙伴休息通过');
}
(async()=>{
  const b = engine ? await webkit.launch({executablePath:engine}) : await chromium.launch({channel:'chrome'});
  try { await test(b); } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
