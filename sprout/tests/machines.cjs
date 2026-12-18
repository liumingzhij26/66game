// node sprout/tests/machines.cjs [index.html]
// 触屏操作自由练习，不写入存档。可传 SPROUT_WEBKIT 测试 WebKit。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('./browser.cjs');
async function mouseTest(browser) {
  const p=await browser.newPage({viewport:{width:1024,height:768},offline:!process.env.SPROUT_WEBKIT});
  p.setDefaultTimeout(8000);
  await p.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
  const click = id => p.locator('[data-do="'+id+'"]').click();
  await click('skipIntro');
  if (await p.locator('.home-nav [data-do="more"]').isVisible()) await click('more');
  await click('machines');
  await p.locator('.machine-tile[data-do="machine:3"]').click();
  const move=p.locator('[data-mx="move:2"]');
  await p.evaluate(()=>document.fonts.ready);
  const box=await move.boundingBox();
  await p.mouse.move(box.x+box.width-5,box.y+box.height/2);
  await p.waitForTimeout(250);
  assert.deepEqual(await move.boundingBox(),box);
  assert.equal(await move.evaluate(el=>getComputedStyle(el,'::before').content),'"2"');
  await p.mouse.down();
  await p.mouse.up();
  assert.equal(await p.locator('.mx-vacant').count(),1);
  await p.keyboard.press('1');
  const correct=p.locator('.mx-number[aria-label="选择 15"]');
  await p.keyboard.press(String(1+Number(await correct.getAttribute('data-mx-key'))));
  assert.equal(await p.locator('.machine-host').getAttribute('data-step'),'won');
  await p.close();
  console.log('电脑星桥选路悬停、边缘点击、数字键切换铺法与选择总数通过');
}
async function test(browser) {
  const file = resolve(process.argv[2] || resolve(__dirname, '../index.html'));
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 }, offline: !process.env.SPROUT_WEBKIT,
    isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  });
  const errors = [];
  page.setDefaultTimeout(5000);
  page.on('pageerror', err => errors.push(err.message));
  await page.route(/^https?:/i, route => { errors.push(route.request().url()); return route.abort(); });
  const saved = () => page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('starseed.v1'));
    if (!data) return [{}, 0, {}, null, null, 0, [], 0];
    return ['levels','stars','facts','drill','checkpoint','gold','machines','practice'].map(k=>data[k]);
  });
  const tap = selector => page.locator(selector).first().tap();
  const act = action => tap('[data-do="' + action + '"]');
  const pick = n => tap('.mx-number[aria-label="选择 ' + n + '"]');
  const press = action => tap('[data-mx="' + action + '"]:enabled');
  const move = n => press('move:' + n);
  const room = page.locator('.machine-host');
  const count = async (s, n) => assert.equal(await room.locator(s).count(), n, s);
  const withinScreen = async () => {
    const clipped = await room.evaluate(host => [...host.querySelectorAll(
      'button,.mx-question,.mx-feedback,.mx-castle,.mx-garden,.mx-star,.mx-square,.mx-lake'
    )].filter(el => {
      const {left,top,right,bottom} = el.getBoundingClientRect();
      return left < -1 || top < -1 || right > innerWidth + 1 || bottom > innerHeight + 1;
    }).map(el => el.className));
    assert.deepEqual(clipped, []);
  };
  await page.goto(pathToFileURL(file).href);
  await act('skipIntro');
  await act('more');
  await act('machines');
  const answers = [0, 4, 8, 15, 20, 25, 36, 56, 3, 45];
  const before = await saved();
  for(let id=1;id<=9;id++) {
    await act('machine:' + id);
    assert.equal(Number(await room.getAttribute('data-island')), id);
    await withinScreen();
    switch (id) {
      case 1:
        for (const flags of [2, 10, 14, 15]) await move(flags);
        await count('.mx-fitted', 4);
        break;
      case 2:
        await move(2);
        await count('.mx-pair:last-child.mx-full .mx-petal', 4);
        await move(3);
        await count('.mx-full .mx-petal', 8);
        break;
      case 3:
        await count('.mx-star', 12);
        await move(2);
        await count('.mx-vacant', 1);
        await count('.mx-number', 0);
        await move(1);
        await count('.mx-star', 15);
        await pick(13);
        await count('.mx-number.tried', 1);
        assert.match(await room.innerText(), /少了 2/);
        break;
      case 4:
        await move(1);
        await count('.mx-dry', 1);
        await move(2);
        await count('.mx-wet .mx-petal', 8);
        break;
      case 5:
        await move(4);
        await count('.mx-empty', 1);
        await move(3);
        await count('.mx-blue i', 15);
        break;
      case 6:
        await move(5);
        await count('.mx-off', 1);
        await move(7);
        await count('.mx-extra', 1);
        await move(6);
        await count('.mx-shine', 6);
        break;
      case 7:
        await move(7);
        await count('.mx-blue i', 49);
        await count('.mx-green i', 7);
        await move(5);
        await count('.mx-blue i', 35);
        await count('.mx-green i', 21);
        break;
      case 8:
        for (const flags of [8, 10, 11]) await move(flags);
        await count('.mx-loaded img', 24);
        await count('.mx-cart:not(.mx-loaded):disabled', 1);
        break;
      case 9:
        await move(1);
        await count('.mx-dark', 2);
        await move(2);
        await count('.mx-dark', 18);
    }
    await press('hint');
    for (const [width, height] of [[320,568],[568,300],[844,390]]) {
      await page.setViewportSize({width,height});
      await withinScreen();
    }
    await pick(answers[id]);
    if(id===3) {
      await press('next');
      await move(1);
      assert.match(await room.innerText(), /还剩 1 颗/);
      await move(2);
      await count('.mx-star', 16);
      await pick(16);
      await press('next');
      await move(1);
      await count('.mx-star', 36);
      await pick(36);
    }
    assert.equal(await room.getAttribute('data-active'), 'false');
    await withinScreen();
    await press('back');
  }
  assert.deepEqual(await saved(), before);
  assert.deepEqual(errors, []);
  console.log('通过九岛自由练习、星桥三轮、6×6 补星、7×8 双路线、横竖屏和主线进度隔离。');
}
(async()=>{
  const browser = process.env.SPROUT_WEBKIT ? await webkit.launch({executablePath:process.env.SPROUT_WEBKIT}) :
    await chromium.launch({channel:'chrome'});
  try { await mouseTest(browser); await test(browser); } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
