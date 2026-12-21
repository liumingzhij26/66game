// node sprout/tests/companions.cjs index.html。离线实测日期存档、触屏、键盘与 WebAudio。
'use strict';
const { chromium, webkit } = require('./browser.cjs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const engine = process.env.SPROUT_WEBKIT;
async function test(browser) {
  const p = await browser.newPage({
    viewport:{width:960,height:540}, isMobile:true, hasTouch:true, offline:!engine, reducedMotion:'no-preference',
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
  assert.equal(await p.locator('.spirit-tile:enabled').count(),7);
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
  const jrLine = async key => {
    await bubble('jr',key);
    await p.waitForFunction(() => SproutPetSound.mouth('jr') > .06 && !SproutPetSound.mouth('prince'));
  };
  await tap('.spirit-tile[data-spirit=jr]');
  await jrLine('join');
  assert.equal(await count(),0);
  await play('voice');
  await play('repeat');
  await quiet();
  await p.waitForTimeout(1250); // 等入场动作结束，单独测静音待机。
  const range = await p.locator('.spirit-star canvas').evaluate(async canvas => {
    const {width:w,height:h} = canvas, c = canvas.getContext('2d');
    const samples = [];
    // 比较支撑脚和抬起的脚的相对高度，整张浮动、眨眼、嘴角火星都不算踢腿。
    for (let i=0;i<16;i++) {
      await new Promise(resolve=>setTimeout(resolve,100));
      const pixels = c.getImageData(0,h/2,w,h/2).data;
      const foot = (from,to) => {
        for (let y=h/2-1;y>=0;y--) {
          for (let x=from;x<to;x++) if (pixels[(y*w+x)*4+3]>150) return y;
        }
      };
      const split = Math.floor(w*2/3);
      const left = foot(0,split), right = foot(split,w);
      if (left!==undefined && right!==undefined) samples.push(left-right);
    }
    return Math.max(...samples)-Math.min(...samples);
  });
  assert.ok(range>6,'酷霸之子静音待机时应主动踢腿，实测两脚高度差变化 '+range+' 像素');
  await quiet();
  await play('voice');
  await jrLine('join');
  await play('pat');
  await jrLine('pat');
  await p.waitForTimeout(350); // 两次摸头之间有 320 ms 防抖。
  await play('pet');
  await jrLine('pat2');
  await p.waitForFunction(() => !SproutPetSound.playing());
  await play('repeat');
  await jrLine('pat2');
  assert.equal(await count(),1);
  await play('high');
  await jrLine('ready');
  await p.locator('.paw-target').waitFor();
  await play('pet');
  await jrLine('high');
  await play('chat');
  await jrLine('ask');
  await tap('[data-reply=a]');
  await jrLine('a');
  assert.equal(await count(),3);
  assert.deepEqual((await ls()).petBonds.jr,{pat:true,high:true,story:'a',next:2});
  for (const id of ['rex','griffin','king','cub','drake']) {
    await tap('.spirit-tile[data-spirit="'+id+'"]');
    await bubble(id,'join');
    await p.waitForFunction(id => SproutPetSound.playing(id) && SproutPetSound.mouth(id)>.06 &&
      SproutPetSound.accent(id)>0 && !SproutPetSound.playing('jr'),id);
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
  console.log('七只伙伴语音、口型、布局、摸头、击掌、两段故事、重选、独立记忆、重载、静音与酷霸之子待机踢腿和重播通过');
  // 旧存档没有灵宠语音字段，之前关掉了所有声音。
  await p.evaluate(()=>sessionStorage.setItem('silent','1'));
  await p.reload();
  await go('petHome');
  await quiet();
  assert.equal(await p.locator('.pet-volume').getAttribute('aria-pressed'),'false');
  // 旧档只开放两位初始伙伴。锁可移到角落，乘号和关卡号要在同一行，不能贴边或压住名字。
  const locked = p.locator('.spirit-tile:disabled');
  assert.equal(await locked.count(),5);
  for (const [id,n] of [['king',13],['cub',19]]) {
    const tile = p.locator('.spirit-tile:disabled[data-spirit='+id+']');
    assert.deepEqual(await tile.locator('span b').allTextContents(),['通关进阶','×'+n]);
    assert.match(await tile.getAttribute('aria-label'),new RegExp('通关进阶 ×'+n+'解锁'));
  }
  for (const [width,height] of [[1353,705],[768,1024],[390,844],[320,568],[320,240],[360,320],[568,240],[568,311],[844,390],[960,540]]) {
    await p.setViewportSize({width,height});
    await p.waitForFunction(([w,h])=>innerWidth===w && innerHeight===h,[width,height]);
    const bad = await locked.evaluateAll(async tiles => {
      await document.fonts.ready;
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const sheet = document.querySelector('.sheet.spirits');
      if (sheet.scrollHeight>sheet.clientHeight+2 || sheet.scrollWidth>sheet.clientWidth+2) return ['灵宠乐园'];
      return tiles.filter(tile=>{
        const card = tile.getBoundingClientRect();
        const label = tile.querySelector('span');
        if (tile.querySelector('strong').getBoundingClientRect().bottom>label.getBoundingClientRect().top+1) return true;
        return [...label.children].some(el=>{
          const box = el.getBoundingClientRect();
          const margin = el.matches('svg') ? 1 : 3;
          return box.width<=0 || box.left<card.left+margin || box.right>card.right-margin ||
            box.top<card.top+1 || box.bottom>card.bottom-1 || el.getClientRects().length!==1;
        });
      }).map(tile=>tile.dataset.spirit);
    });
    assert.deepEqual(bad,[],width+'×'+height+' 锁定条件越界 '+bad);
  }
  console.log('锁定卡片在宽屏、竖屏和短横屏内显示完整，保留进阶 ×13 和 ×19 条件');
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
  // 使用无声输出设备，在无物理音频设备的环境中仍按真实 Web Audio 时钟播放。
  const b = engine ? await webkit.launch({executablePath:engine}) : await chromium.launch({channel:'chrome',args:['--disable-audio-output']});
  try { await test(b); } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
