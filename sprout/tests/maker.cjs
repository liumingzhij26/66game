// 亲子造桥只操作页面，不插入存档或修改内部状态。支持 WebKit 和 Chrome。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('./browser.cjs');

async function play(browser) {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, offline: !process.env.SPROUT_WEBKIT,
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/i, route => { errors.push(route.request().url()); return route.abort(); });
  page.setDefaultTimeout(9000);
  const game = name => page.locator('[data-do="' + name + '"]').tap();
  const button = name => page.locator('[data-mk="' + name + '"]');
  const tap = name => button(name).tap();
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  const text = selector => page.locator(selector).innerText();
  const checkPhase = async phase => {
    assert.equal(await page.locator('.maker').getAttribute('data-phase'), phase);
    if (phase === 'pass' || phase === 'answer') {
      assert.equal(await page.locator('.mk-plank,.mk-step').count(), 0);
      assert.equal(await page.locator('.mk-input').count(), Number(phase === 'answer'));
    }
    assert.ok(await page.locator('.maker button').evaluateAll(nodes => nodes.every(node => {
      const b = node.getBoundingClientRect();
      return b.left >= -1 && b.right <= innerWidth + 1 && b.top >= -1 && b.bottom <= innerHeight + 1;
    })), phase + ' 所有按钮应在屏幕内');
  };
  const open = async () => {
    await game('book');
    await game('tab:1');
    await game('maker');
    await checkPhase('build');
  };
  const answer = async n => {
    for (const d of String(n)) await tap('n' + d);
    await tap('submit');
  };
  await page.goto(pathToFileURL(resolve(process.argv[2] || 'sprout/index.html')).href);
  await game('skipIntro');
  await open();
  const initial = await state();
  await tap('plank1');
  assert.equal(await text('.mk-speech strong'), '3 × 2 = 6');
  await tap('count+');
  await tap('size+');
  await tap('sky');
  await tap('mode1');
  const draft = { count:5, size:4, scene:1, mode:1 };
  assert.deepEqual((await state()).draft, draft);
  await tap('send');
  await checkPhase('pass');
  assert.doesNotMatch(await text('.mk-stage'), /[0-9]/);
  await tap('edit');
  assert.equal(await text('.mk-speech strong'), '4 × 5 = 20');
  await tap('send');
  await tap('ready');
  await checkPhase('answer');
  assert.equal(await text('.mk-speech strong'), '? × 5 = 20');
  await answer(3);
  assert.match(await text('.mk-call'), /还剩 5 颗/);
  await page.setViewportSize({ width: 320, height: 568 });
  await answer(4);
  await checkPhase('won');
  await tap('swap');
  assert.match(await text('.mk-heading'), /爸爸/);
  await tap('mode2');
  await tap('send');
  await checkPhase('pass');
  await tap('ready');
  await checkPhase('answer');
  assert.equal(await text('.mk-speech strong'), '4 × ? = 20');
  await answer(5);
  await checkPhase('won');
  await tap('again');
  await tap('mode0');
  await tap('sky');
  for (let i = 0; i < 4; i++) await tap('count+');
  for (let i = 0; i < 5; i++) await tap('size+');
  for (const key of ['count+', 'size+']) assert.ok(await button(key).isDisabled());
  await checkPhase('build');
  assert.equal(await page.locator('.mk-plank i').count(), 81);
  await tap('exit');
  await page.reload();
  await open();
  assert.deepEqual((await state()).draft, { count:9, size:9, scene:2, mode:0 });
  await page.setViewportSize({ width: 568, height: 320 });
  await checkPhase('build');
  await tap('send');
  await tap('ready');
  await checkPhase('answer');
  assert.equal(await text('.mk-speech strong'), '9 × 9 = ?');
  await tap('n8');
  await tap('n0');
  await tap('erase');
  assert.equal(await text('.mk-input'), '8');
  await tap('n1');
  await tap('submit');
  await checkPhase('won');
  await tap('again');
  await page.evaluate(() => {
    for (const op of ['count-', 'size-']) {
      for (let i = 0; i < 10; i++) document.querySelector('[data-mk="' + op + '"]').click();
    }
  });
  assert.equal(await text('.mk-speech strong'), '1 × 1 = 1');
  for (const key of ['count-', 'size-']) assert.ok(await button(key).isDisabled());
  await tap('send');
  await tap('ready');
  await page.keyboard.press('1');
  await page.keyboard.press('Enter');
  await checkPhase('won');
  await tap('exit');
  const end = await state();
  for (const k of ['checkpoint','drill','stars','gold','levels','facts','practice']) assert.deepEqual(end[k], initial[k], k);
  assert.deepEqual(errors, []);
  console.log('亲子造桥的场景、试跳、三种藏数、纠错、轮换、1～9 边界、横竖屏、刷新和存档隔离通过');
}

(async () => {
  const browser = process.env.SPROUT_WEBKIT
    ? await webkit.launch({executablePath:process.env.SPROUT_WEBKIT})
    : await chromium.launch({channel:'chrome'});
  try { await play(browser); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
