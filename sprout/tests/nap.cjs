// node sprout/tests/nap.cjs index.html
// 只在新建的浏览器上下文注入当天活动时间；提醒、存档与继续都通过真实操作触发。
'use strict';
const { chromium, webkit } = require('./browser.cjs');
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

const engine = process.env.SPROUT_WEBKIT;
const sizes = [[480,233],[568,320],[874,358],[320,568],[390,844],[1280,720]];

async function check(browser, action) {
  const page = await browser.newPage({
    viewport: {width:874,height:358}, hasTouch:true, isMobile:true, offline:!engine,
  });
  const errors = [];
  page.setDefaultTimeout(5500);
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/i, route => { errors.push(route.request().url()); return route.abort(); });
  await page.clock.setFixedTime(new Date('2026-12-19T12:00:00'));
  await page.addInitScript(still => {
    // 没有系统语音的手机也应有本地晚安对白，独立于自动读题。
    Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],cancel:()=>{}}});
    window.goodnight = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(...args) {
      if (this.buffer?.duration > 50 && args[1] === window.SproutMandarin?.clips[window.SproutNap?.quote]?.[0])
        window.goodnight.push(this.playbackRate.value);
      return start.apply(this,args);
    };
    const key = 'starseed.v1';
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
      v:1,levels:still?{1:3,2:3}:{},spirit:still?'drake':'prince',facts:{},autoFull:false,muted:!still,
      petVoice:true,music:false,sfx:false,read:false,reduced:still,days:{'2026-12-19':900000},
    }));
  },action === 'resume');
  const tap = name => page.locator('[data-do="'+name+'"]').first().tap();
  const game = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  const nap = page.locator('.sheet.nap');
  await page.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
  await tap('skipIntro');
  async function menuFits(selector) {
    for(const [width,height] of [...sizes,[390,510],[540,720],[1024,768],[874,358]]) {
      await page.setViewportSize({width,height});
      await page.waitForFunction(([w,h])=>innerWidth===w && innerHeight===h && document.querySelector('#app').clientHeight===h,[width,height]);
      const layout=await page.locator(selector).evaluate(async el=>{
        await document.fonts.ready;
        await new Promise(requestAnimationFrame);
        return el.scrollHeight === el.clientHeight && el.scrollWidth <= el.clientWidth+1 &&
          [...el.querySelectorAll('button')].every(b=>{
            const r=b.getBoundingClientRect();
            return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
          });
      });
      assert.ok(layout,width+'×'+height+' '+selector+' 不应产生会吞触摸的滚动层');
    }
  }
  await tap('settings');
  if(action==='resume') await menuFits('.sheet.settings');
  await tap('eyeSettings');
  if(action==='resume') await menuFits('.sheet.eye-settings');
  for (const minutes of [15,20,30,0,15]) {
    await tap('alarm:'+minutes);
    assert.equal((await game()).post.alarm, minutes);
    assert.equal(await page.locator('[data-do="alarm:'+minutes+'"]').getAttribute('aria-pressed'),'true');
  }
  await tap('close');
  await tap('close');
  await tap('book');
  await tap('practice:facts');
  assert.equal(await nap.count(),0,'不打断作答');
  const q = (await game()).drill.qs[0];
  await tap('answer:'+q.options.indexOf(q.answer));
  assert.equal(await nap.count(),0,'先看完答题反馈');
  const scored = await game();
  await tap('continue');
  await nap.waitFor();
  assert.match(await nap.innerText(),/六六今天超棒/);
  assert.equal((await game()).post.rested,'2026-12-19');
  await page.waitForFunction(() => {
    const canvas=document.querySelector('.nap canvas');
    return canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data.some(v=>v);
  });
  const partner = await nap.locator('.nap-scene').getAttribute('aria-label');
  assert.ok(partner.includes(action==='resume'?'寒冰天凤':'小龙王子'));
  if (action==='resume') await page.waitForFunction(()=>window.goodnight.length===1);
  assert.deepEqual(await page.evaluate(()=>window.goodnight), action==='resume' ? [Math.fround(1.105)] : []);
  if (process.env.SPROUT_SHOTS && action==='home') {
    await page.waitForTimeout(3300);
    await page.screenshot({path:resolve(process.env.SPROUT_SHOTS,'小芽困啦.jpg'),quality:92});
  }
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    await page.waitForFunction(([w,h])=>innerWidth===w && innerHeight===h,[width,height]);
    const fits = await nap.evaluate(async sheet => {
      await document.fonts.ready;
      return [sheet,...sheet.querySelectorAll('[data-nap]')].every(el=>{
        const r = el.getBoundingClientRect();
        return r.top>=0 && r.bottom<=innerHeight && r.left>=0 && r.right<=innerWidth &&
          el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1 &&
          el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      });
    });
    assert.ok(fits,width+'×'+height+' 提醒卡和操作按钮完整可见');
  }
  await page.setViewportSize({width:874,height:358});
  await page.locator('[data-nap="'+action+'"]').tap();
  await nap.waitFor({state:'hidden'});
  if (action==='home') {
    const saved = await game();
    assert.equal(saved.drill.first,1);
    assert.equal(saved.drill.result,true);
    await page.reload();
    await tap('keepPractice');
    await tap('continue');
  }
  const next = await game();
  assert.equal(await nap.count(),0,'继续后不重复提醒');
  assert.equal(next.drill.idx,1,'从第 2 题继续');
  assert.deepEqual(next.facts,scored.facts);
  assert.equal(next.stars,scored.stars);
  assert.equal(next.post.rested,'2026-12-19');
  assert.deepEqual(errors,[]);
  await page.close();
}
async function checkBoss(browser) {
  const p=await browser.newPage({viewport:{width:874,height:358},hasTouch:true,isMobile:true,offline:!engine});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(12000);
  const day='2026-12-19';
  await p.clock.setFixedTime(new Date(day+'T12:00:00'));
  await p.addInitScript(day=>{
    const key='starseed.v1';
    const save=JSON.parse(localStorage.getItem(key)) || {v:1,levels:{},facts:{},auto:true,
      muted:true,autoFull:false,post:{alarm:15},days:{[day]:899000}};
    // 首次入场让游戏生成关卡，随后把测试档放在最后一只宝箱之后。
    if(save.checkpoint) Object.assign(save.checkpoint,{
      idx:4,first:5,streak:5,earned:10,paid:[2,2,2,2,2],boss:true,wave:0,remaining:3,autoOn:true,
    });
    localStorage.setItem(key,JSON.stringify(save));
    new MutationObserver(()=>{
      if (document.querySelector('.nap')&&!document.querySelector('.victory')) window.interrupted=true;
    }).observe(document,{subtree:true,childList:true});
  },day);
  const tap = id=>p.locator('[data-do="'+id+'"]').first().tap();
  const state = ()=>p.evaluate(()=>JSON.parse(localStorage.getItem('starseed.v1')));
  await p.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await tap('skipIntro');
  await tap('start');
  await p.locator('[data-do="auto"][aria-pressed=true]').waitFor();
  await p.reload();
  await tap('start');
  await p.locator('.boss-meter').waitFor();
  await p.clock.setFixedTime(new Date(day+'T12:00:04'));
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('starseed.v1')).days['2026-12-19']>=900000);
  const mid=await state();
  assert.ok(mid.checkpoint?.boss);
  assert.notEqual(mid.post.rested,day);
  await p.locator('.nap').waitFor({timeout:40000});
  assert.ok(!await p.evaluate(()=>window.interrupted));
  const done=await state();
  assert.equal(done.post.rested,day);
  assert.ok(done.levels[1]>0 && done.gold>0 && !done.checkpoint);
  await p.locator('[data-nap=resume]').tap();
  await p.locator('.victory').waitFor();
  assert.equal((await state()).gold,done.gold);
  assert.deepEqual(errors,[]);
  await p.close();
}
(async () => {
  const browser = engine ? await webkit.launch(engine==='1'?{}:{executablePath:engine}) :
    await chromium.launch({channel:'chrome'});
  try {
    await check(browser,'home');
    await check(browser,'resume');
    await checkBoss(browser);
    console.log('护眼设置、灵宠与语音、连续答题、首领战中到点、结算去重和存档续题通过。');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
