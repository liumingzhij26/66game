// node sprout/tests/starslice.cjs index.html
// 只写离线浏览器测试档，验证放映室内自由切分不会提交一次答题。
'use strict';
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium,webkit} = require('./browser.cjs');
const engine = process.env.SPROUT_WEBKIT;

async function run(browser) {
  const p = await browser.newPage({
    viewport:{width:874,height:358}, hasTouch:true, isMobile:true, offline:!engine, reducedMotion:'reduce',
  });
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route(/^https?:/i,route=>{errors.push(route.request().url());return route.abort();});
  await p.addInitScript(() => localStorage.setItem('starseed.v1',JSON.stringify({
    v:1,facts:{},levels:Object.fromEntries(Array.from({length:27},(_,i)=>[i+1,3])),
    kingdom:{cleared:10},autoFull:false,muted:true,stars:38,gold:20,reduced:true,
  })));
  const tap = id => p.locator('[data-do="'+id+'"]').first().tap();
  const lab = id => p.locator('[data-lab="'+id+'"]').tap();
  const read = () => p.evaluate(() => {
    const {facts,stars,gold,kingdom,trail} = JSON.parse(localStorage.getItem('starseed.v1'));
    return {facts,stars,gold,kingdom,trail};
  });
  const phase = () => p.locator('.starlab').getAttribute('data-phase');
  const sizes=[[480,233],[568,240],[568,320],[320,568],[390,844],[874,358],[768,768],[1280,720]];
  function shot(name) {
    if (process.env.SPROUT_SHOTS) return p.screenshot({path:resolve(process.env.SPROUT_SHOTS,name+'.jpg'),quality:93});
  }
  async function layout(w,h) {
    await p.setViewportSize({width:w,height:h});
    await p.waitForFunction(([w,h])=>innerWidth===w && innerHeight===h &&
      document.querySelector('#app').clientHeight===h,[w,h]);
    const errors = await p.evaluate(async () => {
      await document.fonts.ready;
      const bad = [];
      const card = document.querySelector('.lab-book').getBoundingClientRect();
      const items = '.lab-board, .lab-actions button, .lab-cut-product, .lab-math, .lab-star, .lab-bracket, .lab-last, .lab-sum';
      for (const el of document.querySelectorAll(items)) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (r.left < card.left || r.right > card.right || r.top < card.top || r.bottom > card.bottom ||
            r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight)
          bad.push(el.dataset.lab || el.className);
        if (el.matches('button') && !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
          bad.push('遮住了'+el.dataset.lab);
      }
      return [...new Set(bad)];
    });
    assert.deepEqual(errors,[],w+'×'+h+' 星阵和按钮');
  }
  async function movie(a,b) {
    await tap('reel:'+b);
    await tap('watch:'+(10*b+a));
    assert.ok(!await p.locator('[data-lab=slice]').isVisible());
    await lab('skip');
    assert.equal(await phase(),'result');
    assert.equal(await p.locator('.lab-star').count(),a*b);
  }
  async function cutCheck(a,b,x) {
    await p.waitForSelector('.starlab[data-cut="done"]');
    const sum = await p.locator('.lab-slice-ui .lab-sum').textContent();
    assert.equal(sum,(x*a)+' + '+(b-x)*a+' = '+a*b);
    assert.equal(await p.locator('.lab-cut-product').textContent(),a+' × '+b+' = '+a+' × ('+x+' + '+(b-x)+')');
    assert.equal(await p.locator('.lab-blue .lab-star').count(),(b-x)*a);
    assert.equal(await p.locator('.lab-star').count(),b*a);
    assert.equal((await p.locator('.lab-coach span').textContent()).includes('凑十最省力'),x===10 || b-x===10);
  }
  await p.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
  await tap('skipIntro');
  await tap('map');
  await tap('kingdom');
  await tap('screening');
  for (const [w,h] of sizes) {
    await p.setViewportSize({width:w,height:h});
    await p.waitForFunction(([w,h])=>innerWidth===w && innerHeight===h &&
      document.querySelector('#app').clientHeight===h,[w,h]);
    const bad = await p.locator('.film-room button').evaluateAll(buttons => buttons.filter(el => {
      const r = el.getBoundingClientRect();
      return r.left<0 || r.right>innerWidth+1 || r.top<0 || r.bottom>innerHeight+1 ||
        ((innerWidth===568 || innerWidth===874) && r.height<43.9) ||
        !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }).map(el=>el.dataset.do));
    assert.deepEqual(bad,[],w+'×'+h+' 片单');
    if(w===568 || w===874) await shot('片单'+w+'x'+h);
  }
  await p.setViewportSize({width:874,height:358});
  await movie(7,14);
  const before = await read();
  await lab('slice');
  assert.equal(await phase(),'slice');
  await shot('光剑瞄准');
  const board = p.locator('.lab-track');
  const bounds = await board.boundingBox();
  const {x,y,width,height} = bounds;
  const tenX = x + width*10/14;
  if (engine) {
    await p.mouse.move(tenX,y);
    await p.mouse.down();
    assert.equal(await p.locator('.lab-lens').innerText(),'10 列 | 4 列');
    await p.mouse.move(tenX,y+height,{steps:8});
    await p.mouse.up();
  } else {
    const cdp = await p.context().newCDPSession(p);
    const swipe = (type,delta) => cdp.send('Input.dispatchTouchEvent',{
      type:'touch'+type,touchPoints:delta==null ? [] : [{x:tenX,y:y+delta}],
    });
    await swipe('Start',0);
    assert.equal(await p.locator('.lab-lens').innerText(),'10 列 | 4 列');
    for (let i=1;i<=5;i++) await swipe('Move',height*i/5);
    await swipe('End');
    await cdp.detach();
  }
  await cutCheck(7,14,10);
  await shot('光剑凑十');
  await lab('again');
  await p.touchscreen.tap(x+width/2,y+height/2);
  await cutCheck(7,14,7);
  assert.equal(await p.locator('.lab-last').textContent(),'70 + 28 = 98');
  await shot('光剑平分');
  await p.keyboard.press('Home');
  for (let i=0;i<3;i++) await p.keyboard.press('ArrowRight');
  await p.keyboard.press('Enter');
  await cutCheck(7,14,4);
  await p.keyboard.press('Escape');
  assert.equal(await phase(),'result');
  assert.equal(await p.locator('.lab-rest .lab-col').count(),4);
  assert.deepEqual(await read(),before);
  await lab('replay');
  await lab('skip');
  await lab('continue');
  assert.deepEqual((await read()).kingdom.seen,[147]);
  await movie(9,19);
  for (const [w,h] of sizes) await layout(w,h);
  await lab('slice');
  for (const [w,h] of sizes) await layout(w,h);
  await lab('prev');
  await lab('next');
  await lab('cut');
  for (const [w,h] of sizes) {
    await layout(w,h);
    await cutCheck(9,19,9);
  }
  for (const at of [1,18]) {
    await lab('again');
    await p.keyboard.press(at===1?'Home':'End');
    await p.keyboard.press('Space');
    await cutCheck(9,19,at);
    await layout(480,233);
  }
  await lab('back');
  await lab('continue');
  await movie(1,10);
  await lab('slice');
  await lab('cut');
  await cutCheck(1,10,5);
  await lab('back');
  assert.equal(await p.locator('.lab-ten .lab-col').count(),10);
  await lab('continue');
  await tap('cutMode:10');
  await tap('reel:14');
  const preCut = await read();
  await tap('cutFilm:144');
  assert.equal(await phase(),'slice');
  await lab('back');
  assert.deepEqual(await read(),preCut,'只打开光剑没有切分，不记观看');
  await tap('cutFilm:144');
  await lab('cut');
  await cutCheck(4,14,7);
  await lab('back');
  const watched = await read();
  assert.ok(watched.kingdom.seen.includes(144));
  assert.deepEqual(watched.facts,preCut.facts);
  assert.equal(watched.stars,preCut.stars);
  assert.equal(watched.gold,preCut.gold);
  await tap('filmMode:14');
  await movie(4,14);
  await lab('continue');
  assert.deepEqual(errors,[]);
  console.log('放映室光剑切分、凑十、平分、整十、旋转、键盘、重播和学习记录隔离通过。');
}
(async () => {
  const browser = engine ? await webkit.launch(engine === '1' ? {} : { executablePath:engine }) :
    await chromium.launch({channel:'chrome'});
  try { await run(browser); } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
