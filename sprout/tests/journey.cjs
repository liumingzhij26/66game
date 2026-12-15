// Real-time touch, keyboard, offline layout, and math workshop interactions.
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('./browser.cjs');
const file = pathToFileURL(resolve(process.argv[2] || 'index.html')).href;

async function test(browser) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
    // WebKit's offline mode blocks file: navigation itself. Block remote requests separately below.
    offline: !process.env.SPROUT_WEBKIT,
  });
  await context.route(/^https?:/i, (route) => route.abort());
  const failures = [];
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('request', (req) => {
    if (/^https?:/i.test(req.url())) failures.push(req.url());
  });
  page.on('pageerror', (e) => failures.push(e.message));
  const control = (a) => page.locator('[data-do="' + a + '"]').first();
  const tap = async (a) => control(a).tap();
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  // 旧版点过关闭的手机，升级后也应立即看到横屏提示。
  await page.addInitScript(() => sessionStorage.setItem('starseed.v1.rotateDismissed','1'));
  await page.goto(file);
  await page.locator('#opening .rotate-tip').waitFor({state:'visible'});
  await tap('skipIntro');
  const tip = page.locator('.rotate-tip');
  await tip.waitFor({ state: 'visible' });
  await page.setViewportSize({ width: 844, height: 390 });
  await tip.waitFor({ state: 'hidden' });
  await page.setViewportSize({ width: 390, height: 844 });
  await tip.waitFor({ state: 'visible' });
  await tap('dismissRotate');
  await tip.waitFor({ state: 'hidden' });
  await page.setViewportSize({width:390,height:780});
  assert.equal(await tip.isVisible(),false,'地址栏高度变化不应重复提醒');
  await page.setViewportSize({width:844,height:390});
  await page.waitForFunction(()=>innerWidth>innerHeight && !document.querySelector('#app').classList.contains('rotate-muted'));
  await page.setViewportSize({width:390,height:844});
  await tip.waitFor({state:'visible'});
  await tap('dismissRotate');
  assert.match(await control('report').innerText(), /六六/);
  await tap('report');
  await tap('buddy');
  assert.match(await page.locator('.work-table h2').innerText(), /36/);
  for (const direction of ['width', 'rows']) {
    for (let n = 0; n < 4; n++) await tap('arrange:' + direction + '+');
  }
  assert.equal(await page.locator('.dot').count(), 36);
  await tap('arrange:keep');
  assert.deepEqual((await state()).builds['36'], ['6x6']);
  await tap('arrange:keep');
  assert.equal((await state()).stars, 2);
  await tap('home');
  assert.equal(await tip.isVisible(), false, '回到首页后不应重复提示横屏');
  await page.reload();
  await control('start').waitFor();
  await tip.waitFor({state:'visible'});
  await tap('report');
  await tap('buddyPage');
  assert.match(await control('buddy').innerText(), /已开启|暂时不跟随/);
  assert.equal((await state()).buddy, true);
  await tap('buddy');
  assert.equal((await state()).buddy, false);
  await tap('buddy');
  await tap('close');
  await tap('close');
  await tap('book');
  await tap('number:4');
  await tap('fact:7');
  assert.equal(await page.locator('.dot-row').count(), 7);
  await tap('swap');
  assert.equal(await page.locator('.dot-row').count(), 4);
  assert.equal(await page.locator('.dot').count(), 28);
  await tap('tab:3');
  // All nine targets have two distinct solutions, neither obtainable by just rotating.
  const targets = [12, 4, 6, 8, 9, 16, 18, 24, 36];
  await page.evaluate((targets) => {
    const click = (a) => document.querySelector('[data-do="arrange:' + a + '"]').click();
    function set(name, value) {
      let current = Number(
        document.querySelector('[data-do="arrange:' + name + '-"]').parentElement.querySelector('b')
          .textContent,
      );
      for (let n = 0; n < Math.abs(current - value); n++) click(name + (current > value ? '-' : '+'));
    }
    for (const n of targets) {
      if (!document.querySelector('.work-table h2').textContent.includes(n)) throw Error('wrong target ' + n);
      for (let a = 1; a <= Math.sqrt(n); a++) {
        const b = n / a;
        if (Number.isInteger(b) && b <= 9) {
          set('width', a);
          set('rows', b);
          if (document.querySelectorAll('.dot').length !== n) throw Error('incorrect array');
          if (document.querySelector('[data-do="arrange:keep"]')) click('keep');
        }
      }
      click('next');
    }
  }, targets);
  const results = await state();
  assert.equal(results.stars, 36);
  for (const n of targets) assert.equal(new Set(results.builds[n]).size, 2);
  await tap('home');
  await tap('start');
  await page.waitForSelector('[data-do="auto"][aria-pressed="false"]');
  await page.locator('.field .play-rotate').waitFor({state:'visible'});
  // 竖屏落到救援云，切横屏后单指跳到对岸，再用触屏攻击。
  await tap('right');
  await page.keyboard.down('ArrowRight');
  await page.waitForSelector('.field[data-coach="rescue"]');
  await page.keyboard.up('ArrowRight');
  await page.setViewportSize({ width: 844, height: 390 });
  await tip.waitFor({state:'hidden'});
  await tap('jump');
  await page.waitForSelector('.field[data-coach="attack"]');
  assert.ok((await state()).checkpoint.battle.picked[0] > 0, '落地应该自动拾取第一件装备');
  // A tap is one cast. Keep trying between cooldowns until the second connects.
  for (let i = 0; i < 14 && !(await state()).checkpoint.battle.defeated.includes(0); i++) {
    await tap('attack');
    await page.waitForTimeout(190);
  }
  assert.ok((await state()).checkpoint.battle.defeated.includes(0), '触摸攻击应能击败小怪');
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => Number(document.getElementById('count').textContent) > 0);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.pause');
  await tap('resume');
  await tap('auto');
  await page.waitForSelector('.problem');
  const current = (await state()).checkpoint.qs[0];
  await page.keyboard.press(String(current.options.indexOf(current.answer) + 1));
  await page.waitForSelector('.reward');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#ability:not(:empty)');
  await tap('pause');
  await tap('home');
  assert.deepEqual(failures, []);
  await context.close();
  console.log('通过六六星、9 个工坊谜题、交换因数、触摸、键盘、横竖屏切换、断网资源检查');
}
(async () => {
  const browser = process.env.SPROUT_WEBKIT
    ? await webkit.launch({ executablePath: process.env.SPROUT_WEBKIT })
    : await chromium.launch({ channel: 'chrome' });
  try {
    await test(browser);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
