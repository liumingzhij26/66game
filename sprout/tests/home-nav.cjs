// node sprout/tests/home-nav.cjs index.html。保留两项续练、长金币余额，检查横竖屏与窗口缩放。
'use strict';
const { chromium, webkit } = require('./browser.cjs');
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const engine = process.env.SPROUT_WEBKIT;
const file = pathToFileURL(resolve(process.argv[2] || 'index.html')).href;
const primary = ['map', 'book', 'petHome', 'shop'];
const extra = ['machines', 'atlas', 'pack'];

async function check(browser) {
  const page = await browser.newPage({
    viewport: {width:402, height:776}, isMobile:true, hasTouch:true,
    offline: !engine, reducedMotion:'reduce',
  });
  const errors = [];
  page.setDefaultTimeout(5000);
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/, r => { errors.push(r.request().url()); return r.abort(); });
  await page.addInitScript(() => {
    localStorage.setItem('starseed.v1', JSON.stringify({
      v:1, muted:true, autoFull:false, levels:{1:3}, facts:{}, gold:100000000,
      drill:{mode:'facts', idx:3}, warmup:{mode:'recall', idx:1},
    }));
  });
  const button = key => page.locator('[data-do="' + key + '"]');
  const tap = key => button(key).tap();
  const resize = async (width,height,layout) => {
    await page.setViewportSize({width,height});
    await page.waitForFunction(([w,h,mode]) =>
      document.querySelector('#app').clientHeight === h && innerWidth === w &&
      document.querySelector('.home-nav')?.dataset.layout === mode, [width,height,layout]);
  };
  const order = selector => page.locator(selector).evaluateAll(list => list.map(el => el.dataset.do));
  const inspect = selector => page.locator(selector).evaluateAll(list => {
    const issues = [];
    const boxes = [];
    for (const el of list) {
      const r = el.getBoundingClientRect();
      const key = el.dataset.do;
      const center = document.elementFromPoint(r.x+r.width/2, r.y+r.height/2);
      if (r.left < -1 || r.right > innerWidth+1 || r.top < -1 || r.bottom > innerHeight+1 ||
          !el.contains(center)) issues.push(key + ' 越界或被遮挡');
      if (el.closest('nav,.more-grid') && (r.width<43.9 || r.height<43.9)) issues.push(key + ' 热区偏小');
      for (const child of el.querySelectorAll('span,.wallet')) {
        const b = child.getBoundingClientRect();
        if (b.left<r.left-1 || b.right>r.right+1 || child.scrollWidth>child.clientWidth+1 ||
            b.height>parseFloat(getComputedStyle(child).fontSize)*1.8) issues.push(key+' 文字挤出或换行');
      }
      if (boxes.some(b => r.left<b.right-.5 && r.right>b.left+.5 && r.top<b.bottom-.5 && r.bottom>b.top+.5))
        issues.push(key+' 与其他按钮重叠');
      boxes.push(r);
    }
    return issues;
  });
  await page.goto(file);
  await tap('skipIntro');
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator('.drill-resume').count(),2);
  const sizes = [
    [320,568,'compact'],[360,640,'compact'],[390,844,'compact'],[430,932,'compact'],
    [568,320,'compact'],[667,375,'compact'],[812,270,'compact'],[844,390,'compact'],
    [874,358,'compact'],[932,430,'compact'],[1024,510,'compact'],
    [540,720,'short'],[1024,768,'short'],[1180,820,'short'],
    [768,1024,'full'],[1280,720,'full'],[1440,900,'full'],[1920,1080,'full'],
  ];
  for (const [w,h,layout] of sizes) {
    await resize(w,h,layout);
    const name = w+'×'+h;
    assert.deepEqual(await order('.home-nav button'), primary.concat(layout==='compact'?['more']:extra), name);
    assert.equal(await page.locator('.home-nav .wallet').count(),1);
    assert.deepEqual(await inspect('.home-nav button,.start-btn,.drill-resume'), [], name);
    if (layout==='compact') {
      await tap('more');
      assert.deepEqual(await order('.more-grid button'),extra);
      assert.deepEqual(await inspect('.more-panel button'),[],name);
      await tap('close');
      assert.equal(await button('more').getAttribute('aria-expanded'),'false');
    }
  }
  // 已在商店挑选的武器和键盘落点不能因转屏而丢失。
  await resize(402,776,'compact');
  await button('shop').focus();
  await page.keyboard.press('Enter');
  await page.locator('.forge-tile[data-do="forge:9"]').tap();
  await resize(1280,720,'full');
  assert.equal(await page.locator('.forge-step[aria-pressed=true]').getAttribute('data-do'),'forge:9');
  assert.equal((await page.locator('.forge-wallet').innerText()).trim(),'100000000');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'shop');
  await resize(402,776,'compact');
  await tap('more');
  await resize(874,358,'compact');
  assert.deepEqual(await order('.more-grid button'),extra);
  await page.touchscreen.tap(20,40);
  assert.equal(await page.locator('.more-panel').count(),0);
  await tap('more');
  await resize(1280,720,'full');
  assert.equal(await page.locator('.more-panel').count(),0);
  for (const id of extra) assert.equal(await button(id).count(),1);
  await button('pack').focus();
  await resize(390,844,'compact');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'more');
  await page.keyboard.press('Enter');
  await page.locator('.more-panel').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.do),'more');
  assert.deepEqual(errors,[]);
  console.log(sizes.length+' 种尺寸、双续练、余额、菜单切换、转屏保留商店与键盘焦点通过');
}
(async()=>{
  const browser = engine ? await webkit.launch(engine==='1' ? {} : {executablePath:engine}) :
    await chromium.launch({channel:'chrome'});
  try { await check(browser); } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
