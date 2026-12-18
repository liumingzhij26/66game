// 从空档试玩新版的选题、手记、漏掉的秘境及亲子反问。拍图只在指定输出目录时启用，遮住真人照片。
'use strict';
const { chromium, webkit } = require('./browser.cjs');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const shots = process.env.SPROUT_SHOTS;
const engine = process.env.SPROUT_WEBKIT;
// 同一个结算页从横屏转到竖屏，再切换到全屏，检查动画和手势都不会挪走卡片。
async function checkVictory(page) {
  const cdp = !engine && await page.context().newCDPSession(page);
  await page.evaluate(() => document.documentElement.classList.remove('reduced'));
  for (const [width,height] of [[874,358],[402,776],[874,402]]) {
    await page.setViewportSize({width,height});
    await page.waitForFunction(([w,h]) => innerWidth === w && innerHeight === h, [width,height], {polling:25});
    if (cdp) {
      const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
      const x = width/2, y = height/2;
      await touch('touchStart', [{x,y}]);
      for (let i=1;i<=8;i++) await touch('touchMove', [{x:x-16*i,y:y-14*i}]);
      await touch('touchEnd', []);
      const pair = d => [{x:x-d,y,id:1},{x:x+d,y,id:2}];
      await touch('touchStart', pair(35));
      for (const d of [55,80,110,150,110,80,55,25]) await touch('touchMove', pair(d));
      await touch('touchEnd', []);
      await page.touchscreen.tap(25,60);
      await page.touchscreen.tap(25,60);
    }
    const state = await page.evaluate(() => {
      const card = document.querySelector('.result');
      const blocked = (type,count) => {
        const event = new Event(type,{cancelable:true,bubbles:true});
        event.touches = Array(count);
        return !card.dispatchEvent(event);
      };
      const moved = [document.scrollingElement,document.querySelector('.victory'),card].some(el =>
        el.scrollLeft || el.scrollTop || el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight);
      return {moved,scale:visualViewport.scale,drag:blocked('touchmove',1),
        pinch:blocked('touchmove',2),gesture:blocked('gesturestart',2)};
    });
    assert.deepEqual(state,{moved:false,scale:1,drag:true,pinch:true,gesture:true},width+'×'+height+' 结算页');
  }
  await page.evaluate(() => document.documentElement.classList.add('reduced'));
  await page.setViewportSize({width:844,height:390});
}
async function play(browser) {
  const page = await browser.newPage({
    viewport:{width:844,height:390}, timezoneId:'Asia/Shanghai', reducedMotion:'reduce',
    hasTouch:true,isMobile:true,offline:!engine,
  });
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:/i,r=>{errors.push(r.request().url());return r.abort()});
  await page.addInitScript(()=>{
    const queue=new Map();let id=0,now=0;
    window.requestAnimationFrame = fn => {queue.set(++id,fn);return id};
    window.cancelAnimationFrame = key => queue.delete(key);
    window.advance = ms=>{
      while(ms>0 && queue.size){
        const step=Math.min(ms,100);ms-=step;now+=step;
        for(const [k,fn] of [...queue])if(queue.delete(k))fn(now);
      }
    };
  });
  const act=id=>page.locator('[data-do="'+id+'"]').first().tap();
  const mk=id=>page.locator('[data-mk="'+id+'"]').tap();
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('starseed.v1')));
  const tick=ms=>page.evaluate(v=>window.advance(v),ms);
  const wait=sel=>page.waitForFunction(s=>!!document.querySelector(s),sel,{polling:25});
  const snap=async name=>{
    if(!shots)return;
    await page.waitForTimeout(135);
    await page.screenshot({path:resolve(shots,name+'.jpg'),quality:90,mask:[page.locator('.real-photo,.portrait')]});
  };
  const layout=async (id,sel)=>{
    for (const [width,height] of [[568,320],[844,390],[320,568],[390,844],[1280,720]]){
      await page.setViewportSize({width,height});
      await snap(id+width);
      const issue=await page.locator(sel).evaluateAll(list=>list.filter(e=>{
        const r=e.getBoundingClientRect();
        return r.top<-1||r.bottom>innerHeight+1||r.left<-1||r.right>innerWidth+1;
      }).map(e=>e.innerText));
      assert.deepEqual(issue,[],id+' '+width+' 可点击区域');
    }
    await page.setViewportSize({width:844,height:390});
  };
  const file=pathToFileURL(resolve(process.argv[2]||'sprout/index.html')).href;
  await page.goto(file);await act('skipIntro');
  await layout('home','.home-nav button,.start-btn');
  await act('more');
  assert.deepEqual(await page.locator('.more-grid button').evaluateAll(list=>list.map(el=>el.dataset.do).sort()),
    ['atlas','machines','pack']);
  await act('machines');
  assert.equal(await page.locator('.machine-tile').count(),9);
  await layout('isles','.machine-guide button');
  await act('close');
  await act('book');await act('tab:1');
  await layout('drills','.bridge-links button,.modes button');
  await act('maker');await mk('send');await mk('ready');await mk('n7');await mk('submit');
  assert.deepEqual(await page.locator('.mk-trial b').allTextContents(),['3','3','1','0']);
  await snap('family7');
  for (let i=0;i<5;i++)await page.locator(".mk-trial .next-star").tap();
  assert.equal(await page.locator('.mk-trial .lit').count(),12);
  await mk('submit');await mk('reverse');
  assert.equal(await page.locator('.maker').getAttribute('data-phase'),'pass');
  await mk('ready');
  assert.equal(await page.locator('.mk-speech strong').innerText(),'3 × ? = 12');
  await mk('n4');await mk('submit');await mk('exit');
  await act('home');await act('start');await wait('[data-do="auto"][aria-pressed]');await act('auto');
  const answer=async (wrong=false)=>{
    await tick(9800);
    const cp=(await read()).checkpoint,q=cp.qs[cp.idx];
    assert.ok(cp.atGate);
    if(wrong)await act('answer:'+q.options.findIndex(v=>v!==q.answer));
    await act('answer:'+q.options.indexOf(q.answer));
  };
  await answer();await act('continue');await tick(500);await snap('early');
  assert.equal(await page.locator('.nova-btn:visible,.door-btn:visible').count(),0);
  await tick(950);await snap('late');
  assert.equal(await page.locator('.nova-btn:visible').count(),1);
  assert.equal(await page.locator('.door-btn:visible').count(),0);
  await tick(1000);
  assert.equal(await page.locator('.door-btn:visible').count(),1);
  await answer();await snap('challenge');await act('pairUp');await tick(9600);
  const cp=(await read()).checkpoint;
  assert.equal(cp.qs[2].key,'2x3');
  await page.reload();await act('start');await wait('[data-do="singleAgain"]');
  await snap('pair');await act('singleAgain');assert.deepEqual((await read()).checkpoint.qs[2],cp.single);
  await answer(true);await act('cloudPath');await tick(500);
  assert.equal(await page.locator('[data-do="secret"]').count(),1);
  await answer(true);await act('continue');
  await answer(true);await act('continue');
  await wait('[data-do="auto"][aria-pressed]');await tick(28000);
  await wait('.victory');
  assert.equal((await read()).levels[1],2);
  assert.equal((await read()).gold,20);
  assert.deepEqual((await read()).machines,[1]);
  assert.equal(await page.locator('.medal-slot .unlit').count(),1);
  await layout('result','.journal-result button');
  await checkVictory(page);
  await act('journal');await snap('summary');
  assert.equal(await page.locator('.story-line').count(),5);
  await act('lookFriends');await wait('.atlas');await act('close');await wait('.journal-sheet');await act('close');
  await act('journal');await act('detour');await wait('.vault');await act('close');
  await act('home');await act('more');await act('machines');
  assert.equal(await page.locator('.earned-stamp').count(),1);
  assert.deepEqual(errors,[]);
  console.log('九岛入口、亲子补桥和反问、首关选题与切回、结算手记、星章和秘境、窗口布局与结算页防误拖均通过');
}
(async()=>{
  const b = engine ? await webkit.launch({executablePath:engine}) : await chromium.launch({channel:'chrome'});
  try {await play(b);} finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
