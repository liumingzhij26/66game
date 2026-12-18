// node sprout/tests/forge-tabs.cjs index.html。真触点经过浏览器命中测试，不使用自动重试的按钮点击。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('./browser.cjs');
const engine = process.env.SPROUT_WEBKIT;

async function check(browser) {
  const phone = {width:874,height:358};
  const page = await browser.newPage({viewport:phone, hasTouch:true, isMobile:true, deviceScaleFactor:3, offline:!engine});
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    localStorage.setItem('starseed.v1', JSON.stringify({
      v:1,levels:{},facts:{},gold:40,gear:0,owned:[0,9,10],muted:true,autoFull:false,
    }));
    window.tabLog = [];
    document.addEventListener('click', e => {
      const b = e.target.closest('.forge-tabs button');
      if (b) tabLog.push(b.dataset.do);
    }, true);
  });
  const tap = id => page.locator('[data-do="'+id+'"]').first().tap();
  const active = () => page.locator('.forge-tabs [aria-pressed=true]').getAttribute('data-do');
  const other = page.locator('.forge-tabs [aria-pressed=false]');
  const expected = [];
  async function switched(name) {
    expected.push(name);
    await page.waitForFunction(id => document.querySelector('.forge-tabs [aria-pressed=true]')?.dataset.do === id,
      name, {timeout:1200});
    assert.equal(await page.locator(name === 'forge:new' ? '.forge-tile' : '.forge-old').count(),name === 'forge:new' ? 12 : 5);
  }
  async function edge(where) {
    const name = await other.getAttribute('data-do');
    const r = await other.boundingBox();
    const x = where === 'corner' ? 3 : where === 'icon' ? 17 : r.width*.62;
    const y = where === 'corner' ? 2 : r.height/2 + (where === 'top' ? -21 : where === 'bottom' ? 21 : 0);
    const point = [Math.round(r.x+x), Math.round(r.y+y)];
    assert.equal(await page.evaluate(([x,y]) => document.elementFromPoint(x,y)?.closest('button')?.dataset.do, point),
      name, name+' 热区 '+where);
    await page.touchscreen.tap(...point);
    await switched(name);
  }
  await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href);
  await tap('skipIntro');
  await tap('start');
  await page.waitForSelector('.field [data-do=auto][aria-pressed]');
  await tap('pause');
  await tap('armory');
  assert.equal(await active(),'forge:classic');
  await edge('icon');
  assert.match(await page.locator('.forge-equipped').innerText(),/回家可购买/);

  if (!engine) {
    const cdp = await page.context().newCDPSession(page);
    const touch = (type,...touchPoints) => cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});
    for (const dy of [16,-16,0,68]) {
      const before = await active(), name = await other.getAttribute('data-do');
      const r = await other.boundingBox();
      const point = {id:1,x:r.x+r.width/2,y:r.y+r.height/2};
      await touch('Start',point);
      await page.waitForTimeout(70);
      if (dy) await touch('Move',{...point,y:point.y+dy});
      if (dy===68) await touch('Move',point); // 已明显拖离，即便回到原处也不触发。
      await touch(dy ? 'End' : 'Cancel');
      if (Math.abs(dy)===16) await switched(name);
      else assert.equal(await active(),before);
    }
  }
  await tap('forge:try');
  await page.locator('.forge-stage.demonstrating').waitFor();
  await edge('corner');
  assert.equal(await page.locator('.forge-stage canvas').count(),0);
  await tap('close');
  await tap('home');
  await tap('shop');
  for (const [width,height] of [[568,320],[812,270],[390,844],[844,390],[874,358]]) {
    await page.setViewportSize({width,height});
    await page.waitForFunction(([w,h]) => innerWidth===w && innerHeight===h && document.querySelector('#app').clientHeight===h,[width,height]);
    for (const where of ['top','bottom','corner','text']) await edge(where);
  }
  // 交替连点时没有自动重试、重复派发、延迟切回或误买。
  const tabs = await page.locator('.forge-tabs button').evaluateAll(list => list.map(b => {
    const r=b.getBoundingClientRect();
    return {id:b.dataset.do,x:r.x+r.width/2,y:r.y+r.height/2};
  }));
  for (let i=0;i<10;i++) {
    const {id,x,y}=tabs[1-i%2];
    await page.touchscreen.tap(x,y);
    expected.push(id);
  }
  await page.waitForTimeout(320);
  assert.equal(await active(),'forge:new');
  assert.deepEqual(await page.evaluate(()=>tabLog),expected);
  await other.focus();
  await page.keyboard.press('Enter');
  assert.equal(await active(),'forge:classic');
  await other.click();
  assert.equal(await active(),'forge:new');
  const save = await page.evaluate(()=>JSON.parse(localStorage.getItem('starseed.v1')));
  assert.equal(save.gold,40);
  assert.equal(save.gear,0);
  assert.deepEqual(save.owned,[0,9,10]);
  assert.deepEqual(errors,[]);
  console.log('关内武器库和首页商店、标签边角、试招切换、十次连点、键盘鼠标、装备和金币通过');
  if (!engine) console.log('原生触摸上下滑动 16px、触摸取消、拖出再返回通过');
}
(async()=>{
  const browser = engine ? await webkit.launch(engine==='1'?{}:{executablePath:engine}) : await chromium.launch({channel:'chrome'});
  try { await check(browser); } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
