// node sprout/tests/combat-math.cjs [index.html]
// 只预置已解锁的关卡和装备。使用真实关卡出题，快进画面，检查存档、武器名和画布浮字。
'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('./browser.cjs');
const engine = process.env.SPROUT_WEBKIT;
const url = pathToFileURL(resolve(process.argv[2] || 'index.html')).href;

async function open(browser, gear, levels) {
  const page = await browser.newPage({
    viewport:{width:874, height:358}, hasTouch:true, isMobile:true, offline:!engine,
  });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.route(/^https?:/i, r => { errors.push(r.request().url()); return r.abort(); });
  page.setDefaultTimeout(6000);
  await page.addInitScript(({gear, levels}) => {
    if (!localStorage.getItem('starseed.v1')) localStorage.setItem('starseed.v1', JSON.stringify({
      v:1, facts:{}, levels, gear, owned:[0,22,23,24,37,38], muted:true, auto:true, autoFull:false, rainbow:false,
    }));
    const queue = new Map();
    let seq = 0, now = 0;
    window.requestAnimationFrame = fn => { queue.set(++seq, fn); return seq; };
    window.cancelAnimationFrame = id => queue.delete(id);
    window.step = ms => {
      now += ms;
      for (const [id, fn] of [...queue]) if (queue.delete(id)) fn(now);
    };
    window.formulas = [];
    const paint = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function(value, ...args) {
      if (this.canvas.id === 'world' && /^\d+×\d+(=\d+)?$/.test(value) && !window.formulas.includes(value))
        window.formulas.push(value);
      return paint.call(this, value, ...args);
    };
  }, {gear, levels});
  const tap = id => page.locator('[data-do="' + id + '"]').first().tap();
  const battle = () => page.evaluate(() => JSON.parse(localStorage.getItem('starseed.v1')).checkpoint);
  const name = () => page.locator('#gearName').textContent();
  async function start() {
    await tap('start');
    await page.waitForFunction(() => document.querySelector('[data-do="auto"][aria-pressed=true]'), null, {polling:20});
    await page.evaluate(() => window.step(1));
    assert.equal((await battle()).battle.gear, gear);
  }
  const runTo = until => page.evaluate(until => {
    for (let i = 0; i < 200; i++) {
      window.step(60);
      const cp = JSON.parse(localStorage.getItem('starseed.v1')).checkpoint;
      if (cp.lost) throw Error('自动闯关失败');
      if (until === 'first' && cp.battle.burstSpent) return;
      if (until === 'bonus' && cp.battle.burstSpent && !cp.battle.burstBonus) return;
      if (document.querySelector('.problem')) {
        if (until === 'question') return;
        break;
      }
    }
    throw Error('没有到达预期状态 ' + until);
  }, until);
  async function solve(index, mode) {
    await runTo('question');
    const cp = await battle();
    assert.equal(cp.idx, index);
    const q = cp.qs[index];
    const key = q.options.indexOf(q.answer);
    if (mode === 'miss') await tap('answer:' + (key + 1) % 3);
    if (mode === 'hint') await tap('hint');
    await tap('answer:' + key);
    const solved = await battle();
    assert.equal(solved.result, true);
    assert.equal(solved.firstTry, !mode);
    await tap('continue');
    return q;
  }
  await page.goto(url);
  await tap('skipIntro');
  await start();
  return {page, tap, battle, name, start, runTo, solve, async close() {
    await page.close();
    assert.deepEqual(errors, []);
  }};
}

async function burst(browser, gear, mistake) {
  // 选第三关，每段有三只小怪，第一发的爆风够不到最后一只，可以真正用掉第二发。
  const t = await open(browser, gear, {1:3, 2:3});
  const title = gear === 37 ? '星光爆裂' : '时光爆裂';
  for (let i = 0; i < 3; i++) {
    await t.solve(i, i === 1 && mistake);
    const cp = await t.battle();
    const streak = mistake && i >= 1 ? i - 1 : i + 1;
    assert.equal(cp.streak, streak);
    assert.equal(!!cp.battle.burstBonus, streak === 3);
    assert.equal(await t.name(), title + (streak === 3 ? ' +1' : ''));
  }
  if (!mistake) {
    await t.runTo('first');
    assert.equal((await t.battle()).battle.burstBonus, true);
    await t.page.reload();
    await t.start();
    const resumed = (await t.battle()).battle;
    assert.ok(resumed.burstSpent && resumed.burstBonus);
    assert.equal(await t.name(), title + ' +1');
    await t.runTo('bonus');
    assert.match(await t.page.locator('#notice').textContent(), /加送的爆裂/);
    assert.equal(await t.name(), title);
    await t.solve(3);
    assert.equal((await t.battle()).streak, 4);
    assert.equal((await t.battle()).battle.burstBonus, undefined);
  }
  await t.close();
  console.log(title, mistake ? (mistake === 'miss' ? '答错后改正' : '看提示') + '会重置连对' : '连对三题、首发后续玩、有效命中消耗加送次数通过');
}

async function blade(browser) {
  const t = await open(browser, 24, {});
  const {page} = t;
  const formulas = () => page.evaluate(() => window.formulas);
  await t.solve(0);
  assert.deepEqual(await formulas(), [], '未学过口诀时不能透露当前题');
  const q = await t.solve(1);
  const cp = await t.battle();
  assert.notEqual(q.key, cp.qs[cp.idx].key);
  assert.notEqual(q.a,q.b);
  await t.tap('auto');
  await page.evaluate(() => window.step(1));
  await page.keyboard.press('j');
  await page.evaluate(() => window.step(90));
  const forward = q.a + '×' + q.b;
  assert.deepEqual(await formulas(), [forward]);
  await page.evaluate(() => window.step(110));
  const back = q.b + '×' + q.a + '=' + q.a * q.b;
  assert.deepEqual(await formulas(), [forward, back]);
  assert.equal((await t.battle()).idx, cp.idx);
  await t.close();
  console.log('合金飞轮实战出刃、回扫两拍展示上一道口诀，未展示眼前题目');
}

(async () => {
  const browser = engine ? await webkit.launch(engine === '1' ? {} : { executablePath:engine })
    : await chromium.launch({channel:'chrome'});
  try {
    await burst(browser, 37);
    await burst(browser, 38);
    await burst(browser, 37, 'miss');
    await burst(browser, 38, 'hint');
    await blade(browser);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode=1; });
