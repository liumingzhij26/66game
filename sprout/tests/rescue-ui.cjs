// node sprout/tests/rescue-ui.cjs
// 用实际触摸、键盘和可推进的画面时钟，独立验证星桥两个入口，无需游戏存档。
'use strict';
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { chromium, webkit } = require('./browser.cjs');
const file = name => resolve(__dirname, '..', name);

async function test(browser, mouse = false) {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: !mouse, hasTouch: !mouse, offline: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(3000);
  await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><main id="root" class="field screen"></main>');
  for (const name of ['style', 'starlab', 'rescue']) await page.addStyleTag({ path: file(name + '.css') });
  await page.addScriptTag({ path: file('rescue.js') });
  const assets = Object.fromEntries(['star', 'dragon', 'meadow', 'kidjump', 'jump'].map(name =>
    [name, 'data:image/webp;base64,' + readFileSync(file('assets/' + name + '.webp')).toString('base64')]));
  await page.evaluate(assets => {
    const queue = new Map();
    let next = 0, time = 0;
    window.requestAnimationFrame = cb => { queue.set(++next, cb); return next; };
    window.cancelAnimationFrame = id => queue.delete(id);
    window.tick = n => {
      for (let i = 0; i < n; i++) {
        time += 100;
        for (const [id, fn] of [...queue]) if (queue.delete(id)) fn(time);
      }
      return window.seen;
    };
    window.start = ({ size = 4, count = 6, choice = 20, resolved, lab = false } = {}) => {
      const root = document.getElementById('root');
      root.className = lab ? 'starlab' : 'field screen';
      window.seen = [];
      window.allow = true;
      window.crossing = StarRescue.mount(root, { size, count, choice }, {
        mode: lab ? 'lab' : 'field', kid: !lab, reduced: true, resolved,
        art: name => assets[name], ready: () => window.allow,
        onResolve: value => seen.push(['记', value]), done: value => seen.push(['走', value]),
      });
    };
  }, assets);

  const start = p => page.evaluate(p => window.start(p), p);
  const tick = n => page.evaluate(n => window.tick(n), n);
  const tap = k => page.locator('[data-rescue=' + k + ']').tap();
  const count = () => page.locator('.sr-col i').count();
  const manual = [['记', true], ['走', true]];
  const relay = [['记', false], ['走', false]];
  const waitForChoice = async (change) => {
    assert.deepEqual(await tick(600), [], '停留一分钟仍需自己修桥或请小龙接力');
    assert.equal(await page.locator('.star-rescue').getAttribute('data-result'), null);
    assert.equal(await page.locator('.sr-guide .sr-status small').innerText(), '点金色按钮，' + change + ' 颗星');
    assert.equal(await page.locator('[data-rescue=jump]').evaluate(el => getComputedStyle(el).animationName), 'none');
  };
  if (mouse) {
    for (const [width,height] of [[1440,900],[1024,768],[844,390]]) {
      await page.setViewportSize({width,height});
      for (const [size,count,choice,selector] of [
        [9,19,162,'.sr-col:first-child i:first-child'],
        [4,6,20,'.sr-span'],
        [4,6,28,'[data-rescue=column]'],
        [4,6,20,'[data-rescue=jump]'],
        [4,6,28,'[data-rescue=pet]'],
      ]) {
        await start({size,count,choice});
        assert.equal(await page.locator('.sr-status small').isVisible(),true);
        await page.mouse.click(7,7);
        assert.deepEqual(await tick(88), [], '点在桥外不能误触');
        assert.match(await page.locator('.sr-status small').innerText(), /点星桥/);
        const target = page.locator(selector);
        const r = await target.boundingBox();
        const x = r.x + r.width / 2, y = r.y + r.height / 2;
        await page.mouse.move(x,y);
        await page.mouse.down();
        await page.waitForTimeout(215);
        assert.deepEqual(await target.boundingBox(), r, '鼠标移入或按下不改变命中区域');
        await page.mouse.up();
        assert.deepEqual(await tick(30), selector === '[data-rescue=pet]' ? relay : manual);
      }
    }
    await start({lab:true});
    await waitForChoice('补上 4');
    await page.keyboard.press('Space');
    assert.deepEqual(await tick(30),manual);
    await start({ choice:28 });
    await waitForChoice('收回 4');
    await page.locator('[data-rescue=pet]').click();
    assert.deepEqual(await tick(30),relay);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('电脑整桥、桥柱、按键、空格、等待引导、主动接力和悬停热区通过');
    return;
  }
  for (const [width, height] of [[844,390], [568,320], [812,270], [650,280], [480,480], [320,568], [390,844], [768,1024], [1366,768]]) {
    await page.setViewportSize({ width, height });
    await start({ size:9, count:19, choice:162 });
    assert.equal(await page.locator('.sr-mint').count(), 9);
    assert.equal(await page.locator('.sr-col:not(.sr-empty) i').count(), 162);
    assert.equal(await page.locator('.sr-status b').innerText(), '9 × 19 = ?');
    assert.equal(await page.locator('.sr-status small').innerText(), '点星桥补上一列');
    await waitForChoice('补上 9');
    const prompt = await page.locator('.sr-status small').boundingBox();
    const span = await page.locator('.sr-span').boundingBox();
    assert.ok(prompt.x >= 0 && prompt.x + prompt.width <= width && prompt.y + prompt.height <= span.y,
        width + '×' + height + ' 引导条超出屏幕或遮住桥面');
    const usable = await page.locator('.star-rescue button,.sr-col i').evaluateAll(nodes => nodes.every(el => {
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0 || r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1)
        return false;
      return !el.matches('button') || el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    }));
    assert.equal(usable, true, width + '×' + height + ' 存在按钮遮挡或空星柱');
    await tap('column');
    assert.equal(await count(), 171);
    assert.equal(await page.locator('.sr-status b').innerText(), '162 + 9 = 171');
    assert.equal(await page.evaluate(() => crossing.jump()), false);
    assert.deepEqual(await tick(30), manual);
  }
  await start({ choice:28 });
  assert.equal(await count(), 28);
  await tap('jump');
  assert.equal(await count(), 24);
  assert.equal(await page.locator('.sr-status b').innerText(), '28 − 4 = 24');
  await page.evaluate(() => crossing.pause(true));
  assert.deepEqual(await tick(100), [['记', true]]);
  await page.evaluate(() => crossing.pause(false));
  assert.deepEqual(await tick(25), manual);

  await start();
  await page.evaluate(() => { crossing.pause(true); crossing.jump(); });
  assert.deepEqual(await tick(80), []);
  await page.evaluate(() => { crossing.pause(false); allow = false; });
  assert.deepEqual(await tick(80), []);
  await page.evaluate(() => { allow = true; });
  assert.deepEqual(await tick(51), []);
  assert.equal(await page.locator('.sr-guide').count(),0, '不可操作期间不累计提示时间');
  await waitForChoice('补上 4');
  await page.locator('.sr-col:first-child i:first-child').tap();
  assert.deepEqual(await tick(30), manual);
  await start({lab:true});
  await waitForChoice('补上 4');
  await tap('pet');
  assert.deepEqual(await tick(30), relay);
  for (const resolved of [false, true]) {
    await start({ resolved });
    assert.deepEqual(await tick(40), [['走', resolved]]);
  }
  await start();
  await page.evaluate(() => crossing.destroy());
  assert.deepEqual(await tick(100), []);
  await start({ lab:true });
  await page.keyboard.press('ArrowUp');
  assert.deepEqual(await tick(30), manual);
  assert.equal(await page.locator('.in-rescue,.star-rescue').count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
  console.log('星桥补列、收列、触控、键盘、接力、暂停、销毁与断点恢复通过');
}
(async () => {
  const browser = process.env.SPROUT_WEBKIT ? await webkit.launch() : await chromium.launch({ channel:'chrome' });
  try { await test(browser); await test(browser, true); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
