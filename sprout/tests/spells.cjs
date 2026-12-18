// node sprout/tests/spells.cjs [index.html]
// 临时离线浏览器，只推进画面帧。测试通过按钮、移动和答题推进，不预写存档。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('./browser.cjs');

async function test(page) {
  const file = process.argv[2] ? resolve(process.argv[2]) : resolve(__dirname, '../index.html');
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (req) => {
    if (/^https?:/i.test(req.url())) errors.push('出现外部请求 ' + req.url());
  });
  page.setDefaultTimeout(5000);
  await page.addInitScript(() => {
    const queue = new Map();
    let seq = 0;
    let now = performance.now();
    window.requestAnimationFrame = (fn) => {
      queue.set(++seq, fn);
      return seq;
    };
    window.cancelAnimationFrame = (id) => queue.delete(id);
    window.runFrames = (ms) => {
      while (ms > 0 && queue.size) {
        const step = Math.min(ms, 100);
        now += step;
        ms -= step;
        for (const id of [...queue.keys()]) {
          const fn = queue.get(id);
          queue.delete(id);
          if (fn) fn(now);
        }
      }
    };
  });
  const advance = (ms) => page.evaluate((ms) => window.runFrames(ms), ms);
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  const checkpoint = async () => (await read()).checkpoint;
  const click = (name) =>
    page.evaluate((name) => {
      const button = document.querySelector('[data-do="' + name + '"]');
      if (!button || button.disabled || button.closest('[inert]')) throw Error('找不到可用按钮 ' + name);
      button.click();
    }, name);
  const wait = (selector) => page.waitForFunction((s) => !!document.querySelector(s), selector, { polling: 20 });
  async function start(action = 'start') {
    await click(action);
    await wait('[data-do="auto"][aria-pressed]');
    await advance(1);
    assert.equal(await page.locator('.life-tray').count(), 1);
    assert.ok((await page.locator('#gearName').textContent()).trim());
    assert.equal(await page.locator('[data-do="attack"]').count(), 1);
  }
  const press = (selector) => page.locator(selector).first().tap();
  const spell = async () => {
    const count = await page.locator('.vault-grid i').count();
    assert.ok(count > 0 && count <= 81);
    const opts = await page
      .locator('[data-solve]')
      .evaluateAll((els) => els.map((el) => +el.lastChild.textContent));
    const i = opts.indexOf(count);
    assert.ok(i >= 0);
    await press('[data-solve="' + ((i + 1) % 3) + '"]');
    await wait('.vault.v-help');
    await press('[data-solve="' + i + '"]');
    await wait('.vault.v-solved');
  };
  await page.goto(pathToFileURL(file).href);
  await click('skipIntro');
  await click('settings');
  await click('challenge');
  await press('[data-difficulty="1"]');
  assert.equal((await read()).expedition.mode, 1);
  await click('close');
  await press('.home-nav [data-do="more"]');
  await press('.more-grid [data-do="atlas"]');
  await press('[data-use="form"]');
  await click('close');
  assert.equal((await read()).expedition.form, 'fire');
  await start();
  await click('auto');
  const solve = async () => {
    await advance(10500);
    await wait('.problem');
    const cp = await checkpoint(),
      q = cp.qs[cp.idx];
    await click('answer:' + q.options.indexOf(q.answer));
    await click('continue');
  };
  await solve();
  await click('auto');
  await advance(2300);
  await press('[data-do=secret]');
  await spell();
  assert.equal((await read()).expedition.gates[1], 1);
  await click('close');
  await page.reload();
  await start();
  assert.equal((await checkpoint()).idx, 1);
  await press('[data-do=secret]');
  await wait('.vault-formula');
  assert.match(await page.locator('.vault-path span').innerText(), /2 \/ 3/);
  await click('close');
  // 第一次出发时只有遇见下一群小怪才亮起魔法。
  await advance(600);
  const before = await read();
  await press('[data-do=nova]');
  await advance(10000);
  assert.deepEqual((await checkpoint()).battle, before.checkpoint.battle);
  await spell();
  await press('[data-next]');
  assert.equal((await checkpoint()).spells, 1);
  assert.deepEqual((await checkpoint()).battle.defeated, [0, 1]);
  assert.deepEqual((await read()).facts, before.facts);
  await page.reload();
  await start();
  assert.equal(await page.locator('[data-do=nova]').count(), 0);
  assert.deepEqual((await checkpoint()).battle.defeated, [0, 1]);
  await click('auto');
  for (let i = 1; i < 5; i++) await solve();
  await wait('.boss-meter');
  await wait('[data-do=auto][aria-pressed=true]');
  await click('auto');
  await press('[data-do=nova]');
  await spell();
  await press('[data-next]');
  assert.equal((await checkpoint()).remaining, 3);
  assert.equal((await checkpoint()).spells, 3);
  assert.equal((await checkpoint()).ward, 5);
  await page.reload();
  await start();
  assert.equal(await page.locator('[data-do=nova]').count(), 0);
  await advance(2300);
  await click('pause');
  const guard = (await checkpoint()).ward;
  assert.ok(guard > 2 && guard < 3.1);
  await advance(3000);
  assert.equal((await checkpoint()).ward, guard);
  await click('resume');
  await click('auto');
  await advance(35000);
  await wait('.victory');
  assert.equal((await read()).gold, 20);
  assert.deepEqual(Object.keys((await read()).expedition.seen).sort(),
    ['hedgehog','squirrel','owl','bladeCat','pinwheelBird','pineHog'].sort());
  assert.equal(
    Object.values((await read()).facts).reduce((s, f) => s + f.total, 0),
    5,
  );
  await click('journal');
  await click('atlas:ice');
  await press('[data-use="form"]');
  assert.equal((await read()).expedition.form, 'ice');
  assert.deepEqual(errors, []);
  console.log('通过真实关卡的秘境入口、战斗暂停、普通魔法清场、首领保护与重载、图鉴收集、难度切换、通关换装。');
}
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    await test(
      await browser.newPage({
        viewport: { width: 844, height: 390 },
        isMobile: true,
        hasTouch: true,
        offline: true,
        reducedMotion: 'reduce',
      }),
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
