// node sprout/tests/feel.cjs index.html。普通和减少动效都应即时结算，动画不能拦截操作。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('./browser.cjs');
const engine = process.env.SPROUT_WEBKIT;

async function check(browser, reduced) {
  const page = await browser.newPage({
    viewport:{width:844, height:390}, isMobile:true, hasTouch:true, offline:!engine,
    reducedMotion:reduced ? 'reduce' : 'no-preference',
  });
  const errors = [];
  page.setDefaultTimeout(5500);
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/, r => { errors.push(r.request().url()); return r.abort(); });
  await page.addInitScript(reduced => {
    localStorage.setItem('starseed.v1', JSON.stringify({
      v:1, levels:{}, facts:{}, gear:0, owned:[0], muted:true, autoFull:false, gold:150, reduced,
    }));
  }, reduced);
  const tap = id => page.locator('[data-do="' + id + '"]').first().tap();
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  const clickAndMeasure = (id, fx) => page.evaluate(([id, fx]) => {
    const button = document.querySelector('[data-do="' + id + '"]');
    button.click();
    const items = Array.from(document.querySelectorAll(fx));
    return items.map(el => [
      getComputedStyle(el).pointerEvents,
      el.getAttribute('aria-hidden'),
      el.getBoundingClientRect().width > 0,
      el.textContent,
    ]);
  }, [id, fx]);
  await page.goto(pathToFileURL(resolve(process.argv[2] || 'index.html')).href);
  await tap('skipIntro');
  await tap('shop');
  assert.deepEqual(await clickAndMeasure('buy:5', '.coin-flight'), []);
  assert.equal((await saved()).gold, 150, '首件工坊武器免费');
  const tile = page.locator('.forge-tile[data-do="forge:9"]');
  await tile.focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.do), 'forge:9');
  const coins = await clickAndMeasure('buy:9', '.coin-flight');
  assert.deepEqual(coins, reduced ? [] : Array(3).fill(['none','true',true,'']));
  assert.equal((await saved()).gold, 140);
  assert.equal((await saved()).gear, 9);
  await page.locator('.coin-flight').first().waitFor({state:'detached'});
  await tap('close');
  await tap('book');
  await tap('number:4');
  await tap('fact:7');
  const swapped = await page.evaluate(() => {
    const button = document.querySelector('[data-do="swap"]');
    button.focus();
    button.click();
    const grid = document.querySelector('.learn .dot-grid');
    return [grid.children.length, grid.children[0].children.length,
      grid.querySelectorAll('.dot').length, grid.classList.contains('regroup'),
      document.activeElement.dataset.do];
  });
  assert.deepEqual(swapped, [4, 7, 28, !reduced, 'swap']);
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('.learn .dot-row').count(), 7);
  await tap('tab:1');
  await tap('practice:mixed');
  const { qs } = (await saved()).drill;
  for (const [i, q] of qs.slice(0,4).entries()) {
    if (q.kind === 'story') {
      const before = await saved();
      const dishes = (await page.locator('.plates-sheet .plate-dish b').allTextContents()).map(s => parseInt(s,10));
      assert.ok(dishes.length >= 2);
      const same = new Set(dishes).size === 1;
      assert.equal((await page.locator('.plate-stem').textContent()).includes('每盘'),same);
      const ops = await page.locator('.plate-op').allTextContents();
      const right = ops.findIndex(text => text.includes(same ? '×' : '+'));
      assert.notEqual(right,-1);
      await tap('platePick:' + right);
      assert.equal(await page.locator('.number-flight,.coin-flight').count(),0);
      await tap('plateNext');
      const after = await saved();
      assert.deepEqual(after.drill,{...before.drill,plateSeen:i});
      for (const name of ['facts','recalls','stars','gold']) assert.deepEqual(after[name],before[name]);
    }
    const tokens = await clickAndMeasure('answer:' + q.options.indexOf(q.answer), '.number-flight');
    const fly = !reduced && q.kind !== 'missing' && q.answer === q.a * q.b;
    assert.deepEqual(tokens, fly ? [['none','true',true,String(q.answer)]] : []);
    assert.equal((await saved()).drill.earned, (i+1)*2);
    if (i === 0) await page.locator('.number-flight').waitFor({state:'detached'});
    await tap('continue');
    assert.equal(await page.locator('.number-flight,.coin-flight').count(), 0);
  }
  assert.equal((await saved()).drill.idx, 4);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(reduced ? '减少动效' : '完整动效', '购买和焦点、口算与分组、缺失因数、动画中继续和结算去重通过');
}
(async () => {
  const browser = engine ? await webkit.launch({executablePath:engine}) : await chromium.launch({channel:'chrome'});
  try { for (const reduced of [false, true]) await check(browser, reduced); }
  finally { await browser.close(); }
})().catch(e => {console.error(e); process.exitCode = 1;});
