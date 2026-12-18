// node sprout/tests/dojo.cjs [index.html]
// In a temporary profile, start at the second boss of the final level and keep the previous payout.
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('./browser.cjs');

async function test(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(8000);
  await page.addInitScript(() => {
    const saveKey = 'starseed.v1';
    const data = JSON.parse(localStorage.getItem(saveKey)) || {
      v: 1, levels: Object.fromEntries(Array.from({length:26}, (_, i) => [i + 1, 3])),
      muted: true, facts: {}, reduced: true,
    };
    if (data.checkpoint && !data.checkpoint.boss) {
      Object.assign(data.checkpoint, {
        idx: 4, first: 5, streak: 5, earned: 10, paid: [2,2,2,2,2],
        boss: true, wave: 1, remaining: 5, goldWon: 30,
      });
      delete data.checkpoint.position;
      data.gold = 30;
      data.stars = 10;
    }
    localStorage.setItem(saveKey, JSON.stringify(data));
    const queue = new Map();
    let id = 0, now = 0;
    window.requestAnimationFrame = (fn) => {
      queue.set(++id, fn);
      return id;
    };
    window.cancelAnimationFrame = key => queue.delete(key);
    window.framesUntil = (selector, frames) => {
      for (let i=0; i<frames; i++) {
        if (document.querySelector(selector)) return i;
        now += 75;
        for (const [key, fn] of [...queue]) if (queue.delete(key)) fn(now);
      }
      return -1;
    };
  });
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')));
  const advance = (selector, limit = 140) =>
    page.evaluate(([query, limit]) => window.framesUntil(query, limit), [selector, limit]);
  const until = async (selector, limit) => {
    const n = await advance(selector, limit);
    assert.notEqual(n, -1, '没等到 ' + selector + '，' + (await page.locator('#layer').innerText()).slice(0,100) + errors);
    return n;
  };
  const wait = selector => page.waitForFunction(css => !!document.querySelector(css), selector, {polling:20});
  const tap = id => page.locator('[data-do="' + id + '"]').tap();
  const coach = id => page.locator('[data-coach="' + id + '"]').tap();
  const entry = async () => {
    await tap('dojo');
    await wait('.dojo[data-mode="demo"]');
    return page.locator('.dojo').getAttribute('data-move');
  };
  const path = process.argv[2] || 'sprout/index.html';
  await page.goto(pathToFileURL(resolve(path)).href);
  await tap('skipIntro');
  await tap('start');
  await wait('[data-do="auto"][aria-pressed="false"]');
  await page.reload();
  await tap('start');
  await wait('.boss-meter[data-wave="2"]');
  await wait('[data-do="auto"][aria-pressed="false"]');
  await until('.retry', 220);
  assert.equal(await page.locator('[data-do="dojo"]').count(),1);
  const first = (await read()).checkpoint;
  assert.equal(first.bossLosses,1);
  assert.match(await page.locator('.dojo-tip').innerText(), /这一招/);
  assert.equal(await entry(), first.missedAttack.move);
  await page.locator('.dojo [data-do="close"]').tap();
  await wait('.can-coach');
  assert.deepEqual((await read()).checkpoint, first);
  await tap('retryFlag');
  await wait('[data-do="auto"][aria-pressed="false"]');
  await until('.can-coach', 220);
  const loss = await read();
  assert.equal(loss.gold,30);
  assert.equal(loss.checkpoint.bossLosses,2);
  assert.deepEqual(loss.checkpoint.missedAttack,{move:'dive',combo:0});
  assert.equal(await entry(),'dive');
  await until('.dojo[data-cue="jump"]');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal(await advance('.dojo[data-mode="ready"]',130),-1);
  await coach('resume');
  await until('.dojo[data-mode="ready"]');
  await page.keyboard.press('Escape');
  await wait('.can-coach');
  await entry();
  await page.reload();
  await tap('start');
  await wait('.can-coach');
  assert.deepEqual((await read()).checkpoint,loss.checkpoint);
  await entry();
  const demoTime = await until('.dojo[data-mode="ready"]');
  await coach('try');
  const attemptTime = await until('.dojo[data-mode="miss"]');
  assert.ok(Math.abs(demoTime - attemptTime * 2) < 4, '示范和实战的速度应相差一倍');
  await coach('try');
  await until('.dojo[data-cue="jump"]');
  await coach('jump');
  await until('.dojo[data-mode="clear"]');
  const practice = await read();
  for (const key of ['checkpoint','facts','levels','gold','stars']) assert.deepEqual(practice[key],loss[key]);
  await coach('retry');
  await wait('[data-do="auto"][aria-pressed="false"]');
  const revived = await read();
  assert.equal(revived.checkpoint.wave,1);
  assert.equal(revived.checkpoint.battle.hp,3);
  assert.equal(revived.checkpoint.remaining,5);
  assert.equal(revived.gold,30);
  await tap('auto');
  await until('.boss-meter[data-wave="3"]', 400);
  const next = await read();
  assert.equal(next.gold,60);
  assert.equal(next.checkpoint.bossLosses,undefined);
  assert.equal(next.checkpoint.missedAttack,undefined);
  await tap('pause');
  await tap('home');
  // Reuse the same isolated loss to exercise every possible attack and both touch orientations.
  let i=0;
  for (const [move, combo] of [['charge',0],['throw',1],['dive',2],['quake',2]]) {
    await page.setViewportSize(i++ % 2 ? {width:320,height:568} : {width:568,height:320});
    loss.checkpoint.missedAttack = {move,combo};
    await tap('settings');
    await tap('backup');
    const [picker] = await Promise.all([page.waitForEvent('filechooser'),tap('import')]);
    await picker.setFiles({name:'dojo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(loss))});
    await page.locator('#confirm').tap();
    await tap('start');
    await wait('.can-coach');
    assert.equal(await entry(),move);
    await until('.dojo[data-mode="ready"]');
    await coach('try');
    await until('.dojo[data-cue="jump"]');
    await page.keyboard.press('Space');
    await until('.dojo[data-mode="clear"]');
    await page.locator('.dojo [data-do="close"]').tap();
    await wait('.can-coach');
    assert.equal((await read()).gold,30);
    await tap('home');
  }
  // 5.0 存档会保留连招的前一拍。可用跳跃接锤击，也可用剑反弹后再跳。
  for (const gear of [5, 9]) {
    await page.setViewportSize({width:568,height:320});
    loss.owned = [0, gear];
    loss.gear = loss.checkpoint.battle.gear = gear;
    loss.checkpoint.bossLosses = 1;
    loss.checkpoint.missedAttack = {move:'quake',combo:2,previous:'throw'};
    await tap('settings');
    await tap('backup');
    const [picker] = await Promise.all([page.waitForEvent('filechooser'),tap('import')]);
    await picker.setFiles({name:'dojo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(loss))});
    await page.locator('#confirm').tap();
    await tap('start');
    await wait('.can-coach');
    const before = await read();
    assert.deepEqual(before.checkpoint.missedAttack, loss.checkpoint.missedAttack);
    assert.match(await page.locator('.dojo-tip').innerText(), /第 2 下 · 震地/);
    assert.equal(await entry(),'quake');
    const firstCue = '.dojo[data-cue="jump"][data-beat="1"]';
    const secondCue = '.dojo[data-cue="jump"][data-beat="2"]';
    await until(firstCue);
    await until(secondCue);
    await until('.dojo[data-mode="ready"]');
    await coach('try');
    await until(firstCue);
    if (gear === 5) {
      await coach('attack');
      await until('.dojo[data-cue="done"]');
    } else await coach('jump');
    await until(secondCue);
    if (gear === 9) {
      await page.keyboard.press('j');
      await until('.dojo[data-cue="done"]');
    } else await coach('jump');
    await until('.dojo[data-mode="clear"]');
    await page.locator('.dojo [data-do="close"]').tap();
    await wait('.can-coach');
    const after = await read();
    for (const key of ['checkpoint','facts','levels','gold','stars']) assert.deepEqual(after[key],before[key]);
    await tap('home');
  }
  assert.deepEqual(errors,[]);
  console.log('首领首败陪练通过，含记录致败招式、半速与原速、切后台、退出与重载、四种招式、同波再战和金币防重复。');
}

(async () => {
  const browser = await chromium.launch({ channel:'chrome' });
  try {
    await test(await browser.newPage({ viewport:{ width:844,height:390 }, hasTouch:true,isMobile:true,offline:true }));
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode=1; });
